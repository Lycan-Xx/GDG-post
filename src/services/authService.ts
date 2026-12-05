import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import type { DocumentData } from 'firebase/firestore';
import { auth, googleProvider, db } from '../config/firebase';
import { STORAGE_LIMIT_BYTES } from '../config/limits';
import type { User } from '../types/models';
import type { AuthService } from '../types/services';

function toUser(uid: string, data: DocumentData): User {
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
  };
}

class FirebaseAuthService implements AuthService {
  private currentUserCache: User | null = null;
  // One in-flight profile creation per uid, shared by the sign-in call and the auth listener
  private pendingProfiles = new Map<string, Promise<User>>();

  /** Returns the user's profile, creating the Firestore document on first sign-in. */
  private ensureUserProfile(firebaseUser: FirebaseUser): Promise<User> {
    const pending = this.pendingProfiles.get(firebaseUser.uid);
    if (pending) return pending;

    const work = (async () => {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        return toUser(firebaseUser.uid, userDoc.data());
      }

      const user: User = {
        id: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Anonymous',
        email: firebaseUser.email || '',
        profilePicture:
          firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
        joinDate: new Date(),
        totalPosts: 0,
        totalLikes: 0,
        storageUsed: 0,
        storageLimit: STORAGE_LIMIT_BYTES,
      };
      await setDoc(userDocRef, { ...user, joinDate: serverTimestamp() });
      return user;
    })().finally(() => this.pendingProfiles.delete(firebaseUser.uid));

    this.pendingProfiles.set(firebaseUser.uid, work);
    return work;
  }

  async signInWithGoogle(): Promise<User> {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = await this.ensureUserProfile(result.user);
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

  /**
   * Reports the signed-in user's profile, and keeps reporting it as it changes
   * (e.g. storageUsed after an upload or delete), so the UI never shows stale usage.
   */
  onAuthStateChange(callback: (user: User | null) => void): () => void {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      unsubscribeProfile?.();
      unsubscribeProfile = null;

      if (!firebaseUser) {
        this.currentUserCache = null;
        callback(null);
        return;
      }

      unsubscribeProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snapshot) => {
          if (snapshot.exists()) {
            const user = toUser(firebaseUser.uid, snapshot.data());
            this.currentUserCache = user;
            callback(user);
            return;
          }
          // Brand-new account: the profile document doesn't exist yet. Create it
          // (or wait for signInWithGoogle to) instead of reporting "signed out";
          // this snapshot listener fires again once the document is written.
          this.ensureUserProfile(firebaseUser).catch((error) => {
            console.error('Error creating user profile:', error);
            callback(null);
          });
        },
        (error) => {
          console.error('Error fetching user data:', error);
          callback(null);
        }
      );
    });

    return () => {
      unsubscribeProfile?.();
      unsubscribeAuth();
    };
  }
}

export const authService = new FirebaseAuthService();
