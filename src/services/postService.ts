import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  orderBy,
  limit,
  startAfter,
  where,
  updateDoc,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore';
import type { DocumentReference, DocumentSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { STORAGE_LIMIT_BYTES, STORAGE_LIMIT_MB } from '../config/limits';
import { LEGACY_ALBUM_ID } from '../config/albums';
import type { Post, MediaItem } from '../types/models';
import type { PostService } from '../types/services';

/** Thrown when an upload would take the user past their storage quota. */
export class StorageLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageLimitError';
  }
}

class FirebasePostService implements PostService {
  private lastVisible: DocumentSnapshot | null = null;

  async getPosts(limitCount: number, offset: number, albumId: string): Promise<Post[]> {
    try {
      const postsRef = collection(db, 'posts');
      let q;

      if (offset === 0) {
        // First page
        this.lastVisible = null;
        q = query(postsRef, where('albumId', '==', albumId), orderBy('timestamp', 'desc'), limit(limitCount));
      } else if (this.lastVisible) {
        // Subsequent pages
        q = query(
          postsRef,
          where('albumId', '==', albumId),
          orderBy('timestamp', 'desc'),
          startAfter(this.lastVisible),
          limit(limitCount)
        );
      } else {
        return [];
      }

      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        this.lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1];
      }

      const posts: Post[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          userId: data.userId,
          userName: data.userName,
          userProfilePicture: data.userProfilePicture,
          description: data.description,
          media: data.media,
          likes: data.likes || 0,
          likedBy: data.likedBy || [],
          timestamp: data.timestamp?.toDate() || new Date(),
          albumId: data.albumId ?? LEGACY_ALBUM_ID,
        });
      });

      return posts;
    } catch (error) {
      console.error('Error getting posts:', error);
      throw error;
    }
  }

  async createPost(post: Omit<Post, 'id' | 'timestamp'>): Promise<Post> {
    const userRef = doc(db, 'users', post.userId);

    // Read every new file up front so the quota is charged for the real bytes uploaded.
    const blobs = new Map<string, Blob>();
    for (const mediaItem of post.media) {
      if (mediaItem.url.startsWith('blob:')) {
        const response = await fetch(mediaItem.url);
        blobs.set(mediaItem.id, await response.blob());
      }
    }
    const totalMediaSize = post.media.reduce(
      (sum, media) => sum + (blobs.get(media.id)?.size ?? media.fileSize),
      0
    );

    // Reserve the space atomically before uploading, so two uploads running at
    // the same time can't both pass the check and push the user past the limit.
    await runTransaction(db, async (tx) => {
      const userDoc = await tx.get(userRef);
      if (!userDoc.exists()) {
        throw new Error('User not found');
      }
      const currentStorageUsed = Math.max(0, userDoc.data().storageUsed || 0);
      if (currentStorageUsed + totalMediaSize > STORAGE_LIMIT_BYTES) {
        const remainingMB = (Math.max(0, STORAGE_LIMIT_BYTES - currentStorageUsed) / (1024 * 1024)).toFixed(2);
        throw new StorageLimitError(
          `Storage limit exceeded. You have ${remainingMB}MB remaining out of ${STORAGE_LIMIT_MB}MB.`
        );
      }
      tx.update(userRef, { storageUsed: currentStorageUsed + totalMediaSize });
    });

    const uploadedPaths: string[] = [];
    try {
      const uploadedMedia: MediaItem[] = [];

      for (const mediaItem of post.media) {
        const blob = blobs.get(mediaItem.id);
        let url = mediaItem.url;
        let fileSize = mediaItem.fileSize;

        if (blob) {
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
          const fileExtension = blob.type.split('/')[1] || 'bin';
          const path = `posts/${post.userId}/${fileName}.${fileExtension}`;
          const storageRef = ref(storage, path);

          await uploadBytes(storageRef, blob, { contentType: blob.type });
          uploadedPaths.push(path);
          url = await getDownloadURL(storageRef);
          fileSize = blob.size;
        }

        // Clean media item - Firestore rejects undefined values
        const cleanMediaItem: MediaItem = {
          id: mediaItem.id,
          type: mediaItem.type,
          url,
          fileSize,
        };
        if (mediaItem.thumbnailUrl) {
          cleanMediaItem.thumbnailUrl = mediaItem.thumbnailUrl;
        }
        if (mediaItem.duration !== undefined && mediaItem.duration !== null) {
          cleanMediaItem.duration = mediaItem.duration;
        }
        uploadedMedia.push(cleanMediaItem);
      }

      const postData = {
        userId: post.userId,
        userName: post.userName,
        userProfilePicture: post.userProfilePicture,
        description: post.description,
        media: uploadedMedia,
        likes: 0,
        likedBy: [],
        timestamp: serverTimestamp(),
        albumId: post.albumId,
      };

      const docRef = await addDoc(collection(db, 'posts'), postData);
      await updateDoc(userRef, { totalPosts: increment(1) });

      return {
        id: docRef.id,
        ...postData,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('Error creating post:', error);
      // Undo the reservation and remove any files that made it up, so failed
      // uploads don't eat into the user's quota.
      await Promise.allSettled(uploadedPaths.map((path) => deleteObject(ref(storage, path))));
      await this.releaseStorage(userRef, totalMediaSize).catch((releaseError) =>
        console.error('Error releasing reserved storage:', releaseError)
      );
      throw error;
    }
  }

  /** Lowers the user's storageUsed by `bytes`, never below zero. */
  private async releaseStorage(userRef: DocumentReference, bytes: number): Promise<void> {
    await runTransaction(db, async (tx) => {
      const userDoc = await tx.get(userRef);
      if (!userDoc.exists()) return;
      const current = userDoc.data().storageUsed || 0;
      tx.update(userRef, { storageUsed: Math.max(0, current - bytes) });
    });
  }

  async deletePost(postId: string): Promise<void> {
    try {
      const postRef = doc(db, 'posts', postId);
      const postDoc = await getDoc(postRef);

      if (!postDoc.exists()) {
        throw new Error('Post not found');
      }

      const postData = postDoc.data();

      // Calculate total media size to free up storage
      const totalMediaSize = postData.media.reduce((sum: number, media: any) => sum + (media.fileSize || 0), 0);

      // Delete media files from Storage
      for (const mediaItem of postData.media) {
        try {
          // Extract storage path from URL
          const url = new URL(mediaItem.url);
          const pathMatch = url.pathname.match(/\/o\/(.+)$/);
          if (pathMatch) {
            const storagePath = decodeURIComponent(pathMatch[1]);
            const storageRef = ref(storage, storagePath);
            await deleteObject(storageRef);
          }
        } catch (error) {
          console.error('Error deleting media file:', error);
        }
      }

      // Delete post document
      await deleteDoc(postRef);

      // Update user's post count and free the storage (clamped at zero)
      const userRef = doc(db, 'users', postData.userId);
      await updateDoc(userRef, { totalPosts: increment(-1) });
      await this.releaseStorage(userRef, totalMediaSize);
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  }

  async likePost(postId: string, userId: string): Promise<void> {
    try {
      const postRef = doc(db, 'posts', postId);
      const postDoc = await getDoc(postRef);

      if (!postDoc.exists()) {
        throw new Error('Post not found');
      }

      const postData = postDoc.data();
      const hasLiked = postData.likedBy?.includes(userId);

      if (hasLiked) {
        // Unlike
        await updateDoc(postRef, {
          likedBy: arrayRemove(userId),
          likes: increment(-1),
        });
      } else {
        // Like
        await updateDoc(postRef, {
          likedBy: arrayUnion(userId),
          likes: increment(1),
        });
      }
    } catch (error) {
      console.error('Error liking post:', error);
      throw error;
    }
  }

  async getPost(postId: string): Promise<Post | null> {
    const snapshot = await getDoc(doc(db, 'posts', postId));
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    return {
      id: snapshot.id,
      userId: data.userId,
      userName: data.userName,
      userProfilePicture: data.userProfilePicture,
      description: data.description,
      media: data.media,
      likes: data.likes || 0,
      likedBy: data.likedBy || [],
      timestamp: data.timestamp?.toDate() || new Date(),
      albumId: data.albumId ?? LEGACY_ALBUM_ID,
    };
  }

  async getUserPosts(userId: string): Promise<Post[]> {
    try {
      const postsRef = collection(db, 'posts');
      const q = query(
        postsRef,
        where('userId', '==', userId),
        orderBy('timestamp', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          userId: data.userId,
          userName: data.userName,
          userProfilePicture: data.userProfilePicture,
          description: data.description,
          media: data.media,
          likes: data.likes || 0,
          likedBy: data.likedBy || [],
          timestamp: data.timestamp?.toDate() || new Date(),
          albumId: data.albumId ?? LEGACY_ALBUM_ID,
        });
      });

      return posts;
    } catch (error) {
      console.error('Error getting user posts:', error);
      throw error;
    }
  }
}

export const postService = new FirebasePostService();
