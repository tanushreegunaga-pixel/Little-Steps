import crypto from 'node:crypto';
import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';
import { childProfileSchema } from '../validators/schemas.js';

export function createChildrenRouter(db) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const snap = await db.collection('childProfiles').where('parentId', '==', req.user.uid).get();
      const children = [];
      snap.forEach((doc) => children.push({ id: doc.id, ...doc.data() }));
      children.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ children });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const data = childProfileSchema.parse(req.body);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const child = {
        id,
        parentId: req.user.uid,
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      await db.collection('childProfiles').doc(id).set(child);
      res.status(201).json({ child });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const snap = await db.collection('childProfiles').doc(req.params.id).get();
      if (!snap.exists) {
        throw new ApiError(404, 'Child profile not found.');
      }
      if (snap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'Access denied to this child profile.');
      }
      res.json({ child: { id: snap.id, ...snap.data() } });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const docRef = db.collection('childProfiles').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Child profile not found.');
      }
      if (snap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'You can only edit your own child profiles.');
      }
      const data = childProfileSchema.parse(req.body);
      const updated = {
        ...snap.data(),
        ...data,
        id: snap.id,
        parentId: req.user.uid,
        updatedAt: new Date().toISOString(),
      };
      await docRef.set(updated);
      res.json({ child: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const docRef = db.collection('childProfiles').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Child profile not found.');
      }
      if (snap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'You can only delete your own child profiles.');
      }

      // Clean up child-specific applications and checklists
      const [appsSnap, checklistsSnap] = await Promise.all([
        db.collection('applications').where('childId', '==', req.params.id).get(),
        db.collection('documentChecklists').where('childId', '==', req.params.id).get(),
      ]);
      const batch = db.batch();
      appsSnap.forEach((d) => {
        if (d.data().parentId === req.user.uid) batch.delete(d.ref);
      });
      checklistsSnap.forEach((d) => {
        if (d.data().parentId === req.user.uid) batch.delete(d.ref);
      });
      batch.delete(docRef);
      await batch.commit();

      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
