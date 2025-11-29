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
  DocumentSnapshot,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import type { Post, MediaItem } from '../types/models';
import type { PostService } from '../types/services';

class FirebasePostService implements PostService {
  private lastVisible: DocumentSnapshot | null = null;

  async getPosts(limitCount: number, offset: number): Promise<Post[]> {
    try {
      const postsRef = collection(db, 'posts');
      let q;

      if (offset === 0) {
        // First page
        this.lastVisible = null;
        q = query(postsRef, orderBy('timestamp', 'desc'), limit(limitCount));
      } else if (this.lastVisible) {
        // Subsequent pages
        q = query(
          postsRef,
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
        });
      });

      return posts;
    } catch (error) {
      console.error('Error getting posts:', error);
      throw error;
    }
  }

  async createPost(post: Omit<Post, 'id' | 'timestamp'>): Promise<Post> {
    try {
      // Calculate total media size
      const totalMediaSize = post.media.reduce((sum, media) => sum + media.fileSize, 0);

      // Check storage limit (50MB)
      const STORAGE_LIMIT = 50 * 1024 * 1024; // 50MB in bytes
      const userRef = doc(db, 'users', post.userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        throw new Error('User not found');
      }

      const userData = userDoc.data();
      const currentStorageUsed = userData.storageUsed || 0;

      // Check if user has enough storage
      if (currentStorageUsed + totalMediaSize > STORAGE_LIMIT) {
        const remainingStorage = STORAGE_LIMIT - currentStorageUsed;
        const remainingMB = (remainingStorage / (1024 * 1024)).toFixed(2);
        throw new Error(
          `Storage limit exceeded. You have ${remainingMB}MB remaining out of 50MB.`
        );
      }

      // Upload media files to Firebase Storage
      const uploadedMedia: MediaItem[] = [];

      for (const mediaItem of post.media) {
        // If the media URL is a blob URL, upload it
        if (mediaItem.url.startsWith('blob:')) {
          const response = await fetch(mediaItem.url);
          const blob = await response.blob();
          
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
          const fileExtension = blob.type.split('/')[1];
          const storageRef = ref(storage, `posts/${post.userId}/${fileName}.${fileExtension}`);
          
          await uploadBytes(storageRef, blob);
          const downloadURL = await getDownloadURL(storageRef);

          // Clean media item - remove undefined values for Firestore
          const cleanMediaItem: any = {
            id: mediaItem.id,
            type: mediaItem.type,
            url: downloadURL,
            fileSize: mediaItem.fileSize,
          };

          // Only add optional fields if they have values
          if (mediaItem.thumbnailUrl) {
            cleanMediaItem.thumbnailUrl = mediaItem.thumbnailUrl;
          }
          if (mediaItem.duration !== undefined && mediaItem.duration !== null) {
            cleanMediaItem.duration = mediaItem.duration;
          }

          uploadedMedia.push(cleanMediaItem);
        } else {
          // Clean existing media item
          const cleanMediaItem: any = {
            id: mediaItem.id,
            type: mediaItem.type,
            url: mediaItem.url,
            fileSize: mediaItem.fileSize,
          };

          if (mediaItem.thumbnailUrl) {
            cleanMediaItem.thumbnailUrl = mediaItem.thumbnailUrl;
          }
          if (mediaItem.duration !== undefined && mediaItem.duration !== null) {
            cleanMediaItem.duration = mediaItem.duration;
          }

          uploadedMedia.push(cleanMediaItem);
        }
      }

      // Create post document in Firestore - clean data
      const postData = {
        userId: post.userId,
        userName: post.userName,
        userProfilePicture: post.userProfilePicture,
        description: post.description,
        media: uploadedMedia,
        likes: 0,
        likedBy: [],
        timestamp: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'posts'), postData);

      // Update user's total posts count and storage used
      await updateDoc(userRef, {
        totalPosts: increment(1),
        storageUsed: increment(totalMediaSize),
      });
      });

      // Return the created post
      const newPost: Post = {
        id: docRef.id,
        userId: post.userId,
        userName: post.userName,
        userProfilePicture: post.userProfilePicture,
        description: post.description,
        media: uploadedMedia,
        likes: 0,
        likedBy: [],
        timestamp: new Date(),
      };

      return newPost;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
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
          const pathMatch = url.pathname.match(/\/o\/(.+?)\?/);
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

      // Update user's total posts count and storage used
      const userRef = doc(db, 'users', postData.userId);
      await updateDoc(userRef, {
        totalPosts: increment(-1),
        storageUsed: increment(-totalMediaSize),
      });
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
