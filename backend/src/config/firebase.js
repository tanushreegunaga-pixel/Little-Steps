import admin from 'firebase-admin';

let cachedServices = null;

/**
 * Initializes Firebase Admin SDK using environment configuration or local emulators.
 * Fails loudly when required Firebase credentials are missing so the app never
 * silently fakes database or authentication operations.
 */
export function initFirebase() {
  if (cachedServices) {
    return cachedServices;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const useEmulator = Boolean(
    process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST
  );

  if (!admin.apps.length) {
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: projectId || undefined,
      });
    } else if (projectId && clientEmail && privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    } else if (useEmulator && projectId) {
      admin.initializeApp({ projectId });
    } else {
      throw new Error(
        'Firebase Admin configuration is missing. Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in backend/.env (see backend/.env.example).'
      );
    }
  }

  const db = admin.firestore();
  db.settings({ ignoreUndefinedProperties: true });
  const auth = admin.auth();

  cachedServices = { admin, db, auth };
  return cachedServices;
}
