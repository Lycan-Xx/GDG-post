import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../config/firebase';
import type { User } from '../types/models';
import type { AuthService } from '../types/services';

const STORAGE_LIMIT_MB = 50;
const STORAGE_LIMIT = STORAGE_LIMIT_MB * 1024 * 1024; // 50MB in bytes

class FirebaseAuthService implements AuthService {
  private currentUserCache: User | null = null;

  async signInWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;

      // Check if user document exists in Firestore
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      let user: User;

      if (!userDoc.exists()) {
        // Create new user document
        user = {
          id: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Anonymous',
          email: firebaseUser.email || '',
          profilePicture: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
          joinDate: new Date(),
          totalPosts: 0,
          totalLikes: 0,
          storageUsed: 0,
          storageLimit: STORAGE_LIMIT,
        };

        await setDoc(userDocRef, {
          ...user,
          joinDate: serverTimestamp(),
        });
      } else {
        // Get existing user data
        const userData = userDoc.data();
        user = {
          id: firebaseUser.uid,
          displayName: userData.displayName,
          email: userData.email,
          profilePicture: userData.profilePicture,
          joinDate: userData.joinDate?.toDate() || new Date(),
          totalPosts: userData.totalPosts || 0,
          totalLikes: userData.totalLikes || 0,
          storageUsed: userData.storageUsed || 0,
          storageLimit: userData.storageLimit || STORAGE_LIMIT,
        };
      }

      this.currentUserCache = user;
      return user;
    } catch (error) {
      console.error('Error signing in with Google:', error);
      throw error;
    }
  }

  async signOut(): Promise<void> {
    try {
      await firebaseSignOut(auth);
      this.currentUserCache = null;
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  }

  getCurrentUser(): User | null {
    return this.currentUserCache;
  }

  // Helper method to set up auth state listener
  onAuthStateChange(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const userData = userDoc.data();
            const user: User = {
              id: firebaseUser.uid,
              displayName: userData.displayName,
              email: userData.email,
              profilePicture: userData.profilePicture,
              joinDate: userData.joinDate?.toDate() || new Date(),
              totalPosts: userData.totalPosts || 0,
              totalLikes: userData.totalLikes || 0,
              storageUsed: userData.storageUsed || 0,
              storageLimit: userData.storageLimit || STORAGE_LIMIT,
            };
            this.currentUserCache = user;
            callback(user);
          } else {
            callback(null);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          callback(null);
        }
      } else {
        this.currentUserCache = null;
        callback(null);
      }
    });
  }
}

export const authService = new FirebaseAuthService();
