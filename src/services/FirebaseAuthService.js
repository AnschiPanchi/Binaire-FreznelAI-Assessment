import 'dotenv/config';
import { getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

/**
 * OOP wrapper around Firebase Authentication (`firebase/auth`).
 * Supports Sign Up, Sign In, and Sign Out strictly via Firebase.
 */
export class FirebaseAuthService {
  constructor(config = {}) {
    this.app = null;
    this.auth = null;
    this.currentUser = null;

    const resolved = {
      apiKey: config.apiKey ?? process.env.FIREBASE_API_KEY ?? '',
      authDomain: config.authDomain ?? process.env.FIREBASE_AUTH_DOMAIN ?? '',
      projectId: config.projectId ?? process.env.FIREBASE_PROJECT_ID ?? '',
      storageBucket: config.storageBucket ?? process.env.FIREBASE_STORAGE_BUCKET,
      messagingSenderId: config.messagingSenderId ?? process.env.FIREBASE_MESSAGING_SENDER_ID,
      appId: config.appId ?? process.env.FIREBASE_APP_ID,
    };

    if (this.isValidConfig(resolved)) {
      this.initialize(resolved);
    }
  }

  isValidConfig(cfg) {
    return Boolean(
      cfg.apiKey &&
        cfg.authDomain &&
        cfg.projectId &&
        !cfg.apiKey.includes('your_api_key')
    );
  }

  isConfigured() {
    return this.auth !== null;
  }

  initialize(cfg) {
    const existing = getApps()[0];
    this.app = existing ?? initializeApp(cfg);
    this.auth = getAuth(this.app);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  async signUp(email, password) {
    if (!this.auth) {
      return {
        success: false,
        error: 'Firebase is not configured. Set FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, and FIREBASE_PROJECT_ID in .env',
      };
    }

    try {
      const cred = await createUserWithEmailAndPassword(this.auth, email.trim(), password);
      this.currentUser = {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
      };
      return { success: true, user: this.currentUser };
    } catch (err) {
      return { success: false, error: this.formatFirebaseError(err) };
    }
  }

  async signIn(email, password) {
    if (!this.auth) {
      return {
        success: false,
        error: 'Firebase is not configured. Set FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, and FIREBASE_PROJECT_ID in .env',
      };
    }

    try {
      const cred = await signInWithEmailAndPassword(this.auth, email.trim(), password);
      this.currentUser = {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
      };
      return { success: true, user: this.currentUser };
    } catch (err) {
      return { success: false, error: this.formatFirebaseError(err) };
    }
  }

  async signOutUser() {
    if (this.auth) {
      await signOut(this.auth);
    }
    this.currentUser = null;
  }

  formatFirebaseError(err) {
    if (err && typeof err === 'object' && 'code' in err) {
      const code = String(err.code);
      switch (code) {
        case 'auth/email-already-in-use':
          return 'Email is already registered. Switch to Sign In.';
        case 'auth/invalid-email':
          return 'Invalid email address format.';
        case 'auth/weak-password':
          return 'Password must be at least 6 characters.';
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          return 'Invalid email or password.';
        case 'auth/network-request-failed':
          return 'Network error: Unable to reach Firebase Auth.';
        default:
          return `Firebase Auth error (${code})`;
      }
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  }
}
