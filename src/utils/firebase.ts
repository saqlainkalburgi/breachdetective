import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import type { FirebaseClientConfig } from '../types';

let cachedApp: FirebaseApp | null = null;

function ensureFirebaseApp(config: FirebaseClientConfig): FirebaseApp {
  if (cachedApp) return cachedApp;
  const existing = getApps()[0];
  cachedApp = existing || initializeApp(config);
  return cachedApp;
}

export async function signInWithFirebaseGoogle(config: FirebaseClientConfig): Promise<string> {
  const app = ensureFirebaseApp(config);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user.getIdToken();
}

export async function signOutFirebase(config: FirebaseClientConfig | null): Promise<void> {
  if (!config) return;
  try {
    const app = ensureFirebaseApp(config);
    const auth = getAuth(app);
    await signOut(auth);
  } catch {
    // Ignore if Firebase wasn't initialized
  }
}
