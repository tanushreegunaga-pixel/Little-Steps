import 'dotenv/config';
import { initFirebase } from '../src/config/firebase.js';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_SITE_CONTENT,
  VERIFIED_GOVERNMENT_SCHEMES,
  VERIFIED_GOVERNMENT_SCHOLARSHIPS,
  VERIFIED_PRIVATE_SCHOLARSHIPS,
} from '../src/data/verifiedCatalog.js';

/**
 * Seeds verified Classes 1-7 opportunities, eligibility criteria, required documents,
 * announcements, and site content into Cloud Firestore WITHOUT deleting existing records.
 */
async function seedCollection(db, collectionName, items) {
  const now = new Date().toISOString();
  let created = 0;
  let updated = 0;

  for (const item of items) {
    const { requiredDocuments, criteria, ...oppFields } = item;
    const docRef = db.collection(collectionName).doc(item.id);
    const existing = await docRef.get();

    await docRef.set(
      {
        ...oppFields,
        createdAt: existing.exists ? existing.data().createdAt : now,
        updatedAt: now,
      },
      { merge: true }
    );

    if (requiredDocuments) {
      await db.collection('requiredDocuments').doc(item.id).set(
        {
          id: item.id,
          opportunityId: item.id,
          opportunityType: item.type,
          documents: requiredDocuments,
          createdAt: existing.exists ? existing.data().createdAt : now,
          updatedAt: now,
        },
        { merge: true }
      );
    }

    if (criteria) {
      await db.collection('eligibilityCriteria').doc(item.id).set(
        {
          id: item.id,
          opportunityId: item.id,
          opportunityType: item.type,
          ...criteria,
          createdAt: existing.exists ? existing.data().createdAt : now,
          updatedAt: now,
        },
        { merge: true }
      );
    }

    if (existing.exists) updated += 1;
    else created += 1;
  }

  return { created, updated };
}

async function run() {
  const { db } = initFirebase();
  const now = new Date().toISOString();

  const govSchRes = await seedCollection(db, 'governmentScholarships', VERIFIED_GOVERNMENT_SCHOLARSHIPS);
  const privSchRes = await seedCollection(db, 'privateScholarships', VERIFIED_PRIVATE_SCHOLARSHIPS);
  const govSchemeRes = await seedCollection(db, 'governmentSchemes', VERIFIED_GOVERNMENT_SCHEMES);

  for (const ann of INITIAL_ANNOUNCEMENTS) {
    const ref = db.collection('announcements').doc(ann.id);
    const snap = await ref.get();
    await ref.set(
      {
        ...ann,
        createdAt: snap.exists ? snap.data().createdAt : now,
        updatedAt: now,
      },
      { merge: true }
    );

    // Seed matching broadcast notification if missing
    const notifRef = db.collection('notifications').doc(`notif-${ann.id}`);
    const notifSnap = await notifRef.get();
    if (!notifSnap.exists) {
      await notifRef.set({
        id: `notif-${ann.id}`,
        parentId: null,
        title: ann.title,
        titleKn: ann.titleKn || '',
        message: ann.body,
        messageKn: ann.bodyKn || '',
        category: 'announcement',
        officialUrl: ann.officialUrl || '',
        readBy: [],
        createdAt: now,
      });
    }
  }

  await db.collection('siteContent').doc('main').set(
    {
      ...INITIAL_SITE_CONTENT,
      updatedAt: now,
    },
    { merge: true }
  );

  console.log('Seed completed without deleting existing records:');
  console.log('  governmentScholarships:', govSchRes);
  console.log('  privateScholarships:', privSchRes);
  console.log('  governmentSchemes:', govSchemeRes);
  process.exit(0);
}

run().catch((err) => {
  console.error('Database seed failed:', err.message);
  process.exit(1);
});
