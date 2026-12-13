import 'dotenv/config';
import { initFirebase } from '../src/config/firebase.js';

/**
 * Grants administrator privileges to an existing Firebase Auth account.
 * Usage: node scripts/setAdminClaim.js <email-or-uid>
 */
async function run() {
  const target = process.argv[2];
  if (!target) {
    console.error('Usage: node scripts/setAdminClaim.js <user-email-or-uid>');
    process.exit(1);
  }

  const { auth, db } = initFirebase();
  const userRecord = target.includes('@')
    ? await auth.getUserByEmail(target)
    : await auth.getUser(target);

  await auth.setCustomUserClaims(userRecord.uid, {
    ...(userRecord.customClaims || {}),
    admin: true,
  });

  const now = new Date().toISOString();
  await db.collection('admins').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email: userRecord.email || '',
      displayName: userRecord.displayName || 'Administrator',
      role: 'admin',
      active: true,
      updatedAt: now,
      createdAt: now,
    },
    { merge: true }
  );

  console.log(`Granted admin role to ${userRecord.email || userRecord.uid} (UID: ${userRecord.uid}).`);
  console.log('Note: The user must sign out and sign back in for the new ID token claim to take effect.');
  process.exit(0);
}

run().catch((err) => {
  console.error('Failed to assign admin role:', err.message);
  process.exit(1);
});
