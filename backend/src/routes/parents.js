import { Router } from 'express';
import { parentProfileSchema } from '../validators/schemas.js';
import { runEligibilityCheck } from '../services/eligibilityEngine.js';

export function createParentsRouter({ db, auth, opportunityService }) {
  const router = Router();

  router.get('/me', async (req, res, next) => {
    try {
      const docRef = db.collection('parents').doc(req.user.uid);
      const snap = await docRef.get();
      if (!snap.exists) {
        const now = new Date().toISOString();
        const initialProfile = {
          uid: req.user.uid,
          email: req.user.email || '',
          fullName: req.user.email ? req.user.email.split('@')[0] : 'Parent',
          phone: '',
          preferredLanguage: 'en',
          state: 'Karnataka',
          district: '',
          createdAt: now,
          updatedAt: now,
        };
        await docRef.set(initialProfile);
        return res.json({ profile: initialProfile, isAdmin: req.user.isAdmin });
      }
      return res.json({
        profile: { uid: snap.id, ...snap.data() },
        isAdmin: req.user.isAdmin,
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/me', async (req, res, next) => {
    try {
      const data = parentProfileSchema.parse(req.body);
      const docRef = db.collection('parents').doc(req.user.uid);
      const existing = await docRef.get();
      const now = new Date().toISOString();

      const updated = {
        ...(existing.exists ? existing.data() : { uid: req.user.uid, email: req.user.email || '', createdAt: now }),
        ...data,
        uid: req.user.uid,
        email: req.user.email || existing.data()?.email || '',
        updatedAt: now,
      };
      await docRef.set(updated, { merge: true });
      res.json({ profile: updated, isAdmin: req.user.isAdmin });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me/dashboard', async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const [parentSnap, childrenSnap, savedSnap, appsSnap, checklistsSnap, notifSnap, catalog] =
        await Promise.all([
          db.collection('parents').doc(uid).get(),
          db.collection('childProfiles').where('parentId', '==', uid).get(),
          db.collection('savedOpportunities').where('parentId', '==', uid).get(),
          db.collection('applications').where('parentId', '==', uid).get(),
          db.collection('documentChecklists').where('parentId', '==', uid).get(),
          db.collection('notifications').get(),
          opportunityService.loadCatalogForEligibility(),
        ]);

      const children = [];
      childrenSnap.forEach((d) => children.push({ id: d.id, ...d.data() }));

      const saved = [];
      savedSnap.forEach((d) => saved.push({ id: d.id, ...d.data() }));

      const applications = [];
      appsSnap.forEach((d) => applications.push({ id: d.id, ...d.data() }));

      const checklists = [];
      checklistsSnap.forEach((d) => checklists.push({ id: d.id, ...d.data() }));

      const notifications = [];
      notifSnap.forEach((d) => {
        const data = d.data();
        if (data.parentId === uid || data.parentId === null) {
          const isRead =
            data.parentId === uid
              ? Boolean(data.isRead)
              : Array.isArray(data.readBy) && data.readBy.includes(uid);
          notifications.push({ id: d.id, ...data, isRead });
        }
      });
      notifications.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

      // Generate personalized recommendations for the first child or aggregate across children
      const recommendationsByChild = children.map((child) => {
        const evalRes = runEligibilityCheck({
          ...catalog,
          input: child,
        });
        return {
          childId: child.id,
          childName: child.displayName,
          classLevel: child.classLevel,
          eligibleScholarships: evalRes.eligibleScholarships.slice(0, 6),
          eligibleSchemes: evalRes.eligibleSchemes.slice(0, 6),
          missingCount: evalRes.missingInformation.length,
        };
      });

      res.json({
        profile: parentSnap.exists ? { uid: parentSnap.id, ...parentSnap.data() } : null,
        isAdmin: req.user.isAdmin,
        children,
        saved,
        applications,
        checklists,
        notifications,
        recommendationsByChild,
      });
    } catch (err) {
      next(err);
    }
  });

  // Complete parent account deletion (cascade deletes child profiles & personal records)
  router.delete('/me', async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const ownedCollections = [
        'childProfiles',
        'savedOpportunities',
        'applications',
        'applicationHistory',
        'documentChecklists',
      ];

      for (const col of ownedCollections) {
        const snap = await db.collection(col).where('parentId', '==', uid).get();
        const batch = db.batch();
        snap.forEach((doc) => batch.delete(doc.ref));
        if (!snap.empty) {
          await batch.commit();
        }
      }

      // Delete parent-specific notifications
      const notifSnap = await db.collection('notifications').where('parentId', '==', uid).get();
      if (!notifSnap.empty) {
        const nBatch = db.batch();
        notifSnap.forEach((doc) => nBatch.delete(doc.ref));
        await nBatch.commit();
      }

      await db.collection('parents').doc(uid).delete();

      // Delete Firebase Auth user when auth.deleteUser is available
      if (auth && typeof auth.deleteUser === 'function') {
        await auth.deleteUser(uid);
      }

      res.json({
        deleted: true,
        message: 'Your parent account and all associated child profiles and tracking records have been permanently deleted.',
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
