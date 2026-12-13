import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !String(firebaseConfig.apiKey).startsWith('your-')
);

let authInstance = null;

if (isFirebaseConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
}

export const auth = authInstance;

function ensureAuthConfigured() {
  if (!authInstance) {
    throw new Error(
      'Firebase Authentication is not configured yet. Please add VITE_FIREBASE_* keys to frontend/.env (see frontend/.env.example).'
    );
  }
  return authInstance;
}

export async function registerParent({ email, password, fullName }) {
  const a = ensureAuthConfigured();
  const cred = await createUserWithEmailAndPassword(a, email, password);
  if (fullName) {
    await updateProfile(cred.user, { displayName: fullName });
  }
  return cred.user;
}

export async function loginParent({ email, password }) {
  const a = ensureAuthConfigured();
  const cred = await signInWithEmailAndPassword(a, email, password);
  return cred.user;
}

export async function logoutParent() {
  if (!authInstance) return;
  await signOut(authInstance);
}

export async function requestPasswordReset(email) {
  const a = ensureAuthConfigured();
  await sendPasswordResetEmail(a, email);
}

export async function completePasswordReset(oobCode, newPassword) {
  const a = ensureAuthConfigured();
  await confirmPasswordReset(a, oobCode, newPassword);
}

export function subscribeAuthState(callback) {
  if (!authInstance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
}
