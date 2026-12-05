import { doc, getDoc, updateDoc } from 'firebase/firestore';
import type { DocumentData } from 'firebase/firestore';
import { db } from '../config/firebase';
import { BIO_MAX_LENGTH, STORAGE_LIMIT_BYTES } from '../config/limits';
import type { User } from '../types/models';

export function toUser(uid: string, data: DocumentData): User {
  return {
    id: uid,
    displayName: data.displayName,
    email: data.email,
    profilePicture: data.profilePicture,
    joinDate: data.joinDate?.toDate?.() || new Date(),
    totalPosts: data.totalPosts || 0,
    totalLikes: data.totalLikes || 0,
    storageUsed: Math.max(0, data.storageUsed || 0),
    storageLimit: data.storageLimit || STORAGE_LIMIT_BYTES,
    bio: typeof data.bio === 'string' ? data.bio : '',
  };
}

class FirebaseUserService {
  async getUser(userId: string): Promise<User | null> {
    const snapshot = await getDoc(doc(db, 'users', userId));
    return snapshot.exists() ? toUser(snapshot.id, snapshot.data()) : null;
  }

  /** Saves the signed-in user's bio. The profile listener in AuthContext picks up the change. */
  async updateBio(userId: string, bio: string): Promise<void> {
    const clean = bio.replace(/\s+/g, ' ').trim().slice(0, BIO_MAX_LENGTH);
    await updateDoc(doc(db, 'users', userId), { bio: clean });
  }
}

export const userService = new FirebaseUserService();
