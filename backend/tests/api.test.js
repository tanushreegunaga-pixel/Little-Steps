import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createInMemoryDb, createMockAuth } from './inMemoryFirestore.js';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_SITE_CONTENT,
  VERIFIED_GOVERNMENT_SCHEMES,
  VERIFIED_GOVERNMENT_SCHOLARSHIPS,
  VERIFIED_PRIVATE_SCHOLARSHIPS,
} from '../src/data/verifiedCatalog.js';

async function setupSeededTestApp() {
  const db = createInMemoryDb();
  const auth = createMockAuth({
    'parent-a-token': { uid: 'parent-a', email: 'parenta@example.com', email_verified: true },
    'parent-b-token': { uid: 'parent-b', email: 'parentb@example.com', email_verified: true },
    'admin-token': { uid: 'admin-1', email: 'admin@littlesteps.org.in', email_verified: true, admin: true },
  });

  const seed = async (col, list) => {
    for (const item of list) {
      const { criteria, requiredDocuments, ...rest } = item;
      await db.collection(col).doc(item.id).set(rest);
      if (criteria) await db.collection('eligibilityCriteria').doc(item.id).set(criteria);
      if (requiredDocuments) {
        await db.collection('requiredDocuments').doc(item.id).set({ documents: requiredDocuments });
      }
    }
  };

  await seed('governmentScholarships', VERIFIED_GOVERNMENT_SCHOLARSHIPS);
  await seed('privateScholarships', VERIFIED_PRIVATE_SCHOLARSHIPS);
  await seed('governmentSchemes', VERIFIED_GOVERNMENT_SCHEMES);
  for (const a of INITIAL_ANNOUNCEMENTS) await db.collection('announcements').doc(a.id).set(a);
  await db.collection('siteContent').doc('main').set(INITIAL_SITE_CONTENT);

  const app = createApp({ db, auth });
  return { app, db, auth };
}

test('Public catalog search, filtering, and Class 1-7 validation', async () => {
  const { app } = await setupSeededTestApp();

  const res = await request(app).get('/api/opportunities?type=government_scholarship&state=Karnataka');
  assert.equal(res.status, 200);
  assert.ok(res.body.items.length >= 4);

  const privRes = await request(app).get('/api/opportunities?type=private_scholarship');
  assert.equal(privRes.status, 200);
  assert.ok(privRes.body.items.some((i) => i.id === 'priv-sch-hdfc-parivartan-ecss'));

  const badElig = await request(app).post('/api/eligibility/check').send({
    classLevel: 10,
    state: 'Karnataka',
    schoolType: 'government',
  });
  assert.equal(badElig.status, 400);
});

test('Parent isolation, child CRUD, saved, checklist, tracker, and account deletion', async () => {
  const { app, auth } = await setupSeededTestApp();

  // Unauthenticated access rejected
  const unauthRes = await request(app).get('/api/children');
  assert.equal(unauthRes.status, 401);

  // Parent A creates child in Class 5
  const createChild = await request(app)
    .post('/api/children')
    .set('Authorization', 'Bearer parent-a-token')
    .send({
      displayName: 'Aarav',
      classLevel: 5,
      state: 'Karnataka',
      district: 'Mysuru',
      schoolType: 'government',
      category: 'sc',
      annualIncomeRange: '1_to_2_lakh',
    });
  assert.equal(createChild.status, 201);
  const childId = createChild.body.child.id;

  // Reject sensitive Aadhaar field submission
  const rejectSensitive = await request(app)
    .post('/api/children')
    .set('Authorization', 'Bearer parent-a-token')
    .send({
      displayName: 'Test',
      classLevel: 4,
      state: 'Karnataka',
      schoolType: 'government',
      aadhaarNumber: '123456789012',
    });
  assert.equal(rejectSensitive.status, 400);

  // Parent B cannot read or delete Parent A's child
  const crossRead = await request(app)
    .get(`/api/children/${childId}`)
    .set('Authorization', 'Bearer parent-b-token');
  assert.equal(crossRead.status, 403);

  const crossDelete = await request(app)
    .delete(`/api/children/${childId}`)
    .set('Authorization', 'Bearer parent-b-token');
  assert.equal(crossDelete.status, 403);

  // Save opportunity & update document checklist
  const saveRes = await request(app)
    .post('/api/saved')
    .set('Authorization', 'Bearer parent-a-token')
    .send({ opportunityId: 'gov-sch-ka-ssp-sc-st', opportunityType: 'government_scholarship' });
  assert.equal(saveRes.status, 201);

  const checklistRes = await request(app)
    .put('/api/checklists/government_scholarship/gov-sch-ka-ssp-sc-st')
    .set('Authorization', 'Bearer parent-a-token')
    .send({
      childId,
      items: [
        { docKey: 'sats_id', name: 'School SATS ID', status: 'available' },
        { docKey: 'caste_income_rd', name: 'RD Number', status: 'pending' },
      ],
    });
  assert.equal(checklistRes.status, 200);
  assert.equal(checklistRes.body.checklist.completionPercentage, 50);

  // Application tracker create + update + history
  const appCreate = await request(app)
    .post('/api/applications')
    .set('Authorization', 'Bearer parent-a-token')
    .send({
      childId,
      opportunityId: 'gov-sch-ka-ssp-sc-st',
      opportunityType: 'government_scholarship',
      status: 'Preparing Documents',
      notes: 'Waiting for SATS ID from school.',
    });
  assert.equal(appCreate.status, 201);
  const appId = appCreate.body.application.id;

  const appUpdate = await request(app)
    .put(`/api/applications/${appId}`)
    .set('Authorization', 'Bearer parent-a-token')
    .send({ status: 'Submitted', referenceNumber: 'SSP-2026-1001' });
  assert.equal(appUpdate.status, 200);
  assert.equal(appUpdate.body.application.status, 'Submitted');

  const histRes = await request(app)
    .get(`/api/applications/${appId}/history`)
    .set('Authorization', 'Bearer parent-a-token');
  assert.equal(histRes.status, 200);
  assert.equal(histRes.body.history.length, 2);

  // Parent A deletes account -> cascades & calls auth.deleteUser
  const delAcc = await request(app)
    .delete('/api/parents/me')
    .set('Authorization', 'Bearer parent-a-token');
  assert.equal(delAcc.status, 200);
  assert.ok(auth.deletedUsers.includes('parent-a'));
});

test('Role-based authorization: ordinary parents blocked from admin routes, admin succeeds & logs audit', async () => {
  const { app } = await setupSeededTestApp();

  const parentStats = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', 'Bearer parent-a-token');
  assert.equal(parentStats.status, 403);

  const adminStats = await request(app)
    .get('/api/admin/stats')
    .set('Authorization', 'Bearer admin-token');
  assert.equal(adminStats.status, 200);
  assert.ok(adminStats.body.stats.governmentScholarshipsCount >= 8);

  const verifyPatch = await request(app)
    .patch('/api/admin/opportunities/private_scholarship/priv-sch-aditya-birla-capital-1-8/verification')
    .set('Authorization', 'Bearer admin-token')
    .send({ verificationStatus: 'Verified', lastVerifiedDate: '2026-12-13' });
  assert.equal(verifyPatch.status, 200);
  assert.equal(verifyPatch.body.verificationStatus, 'Verified');

  const auditRes = await request(app)
    .get('/api/admin/audit-logs')
    .set('Authorization', 'Bearer admin-token');
  assert.equal(auditRes.status, 200);
  assert.equal(auditRes.body.logs.length, 1);
  assert.equal(auditRes.body.logs[0].action, 'VERIFY_OPPORTUNITY');
});
