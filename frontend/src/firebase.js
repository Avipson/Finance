import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
};

const isConfigured = Boolean(firebaseConfig.apiKey);

let app;
let auth;
let provider;

if (isConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
}

export const firebaseEnabled = isConfigured;

export async function signInWithGoogle() {
  if (!firebaseEnabled) {
    throw new Error('Google login is not configured.');
  }
  const result = await signInWithPopup(auth, provider);
  const token = await result.user.getIdToken();
  return { user: result.user, token };
}

export async function signOutFromGoogle() {
  if (!firebaseEnabled) {
    return;
  }
  await signOut(auth);
}

export function listenToAuthChanges(callback) {
  if (!firebaseEnabled) {
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function getCurrentIdToken() {
  if (!firebaseEnabled || !auth.currentUser) {
    return null;
  }
  return auth.currentUser.getIdToken();
}

export { auth };
