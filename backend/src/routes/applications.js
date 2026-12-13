import crypto from 'node:crypto';
import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';
import { applicationCreateSchema, applicationUpdateSchema } from '../validators/schemas.js';

export function createApplicationsRouter({ db, opportunityService }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const snap = await db.collection('applications').where('parentId', '==', req.user.uid).get();
      const applications = [];
      snap.forEach((doc) => applications.push({ id: doc.id, ...doc.data() }));
      applications.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      res.json({
        applications,
        trackingNotice:
          'Application statuses are updated manually by parents/guardians for personal tracking. Little Steps does not automatically fetch status from external official portals.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const parsed = applicationCreateSchema.parse(req.body);

      const childSnap = await db.collection('childProfiles').doc(parsed.childId).get();
      if (!childSnap.exists || childSnap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'Selected child profile does not belong to your account.');
      }

      const opp = await opportunityService.getOpportunityById(
        parsed.opportunityType,
        parsed.opportunityId,
        false
      );
      if (!opp) {
        throw new ApiError(404, 'Selected scholarship or scheme not found.');
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const appRecord = {
        id,
        parentId: req.user.uid,
        childId: parsed.childId,
        childNameSnapshot: childSnap.data().displayName,
        childClassSnapshot: childSnap.data().classLevel,
        opportunityId: parsed.opportunityId,
        opportunityType: parsed.opportunityType,
        opportunityTitleSnapshot: opp.title,
        opportunityTitleKnSnapshot: opp.titleKn || '',
        officialUrlSnapshot: opp.officialUrl,
        referenceNumber: parsed.referenceNumber || '',
        status: parsed.status,
        notes: parsed.notes || '',
        isManualTracking: true,
        appliedAt: parsed.status === 'Submitted' ? now : null,
        createdAt: now,
        updatedAt: now,
      };

      const histId = crypto.randomUUID();
      const historyEntry = {
        id: histId,
        applicationId: id,
        parentId: req.user.uid,
        previousStatus: null,
        newStatus: parsed.status,
        note: parsed.notes || 'Application tracker created manually by parent.',
        changedByUid: req.user.uid,
        createdAt: now,
      };

      await Promise.all([
        db.collection('applications').doc(id).set(appRecord),
        db.collection('applicationHistory').doc(histId).set(historyEntry),
      ]);

      res.status(201).json({ application: appRecord });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const docRef = db.collection('applications').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Application tracker entry not found.');
      }
      const existing = snap.data();
      if (existing.parentId !== req.user.uid) {
        throw new ApiError(403, 'You can only update your own application tracker entries.');
      }

      const parsed = applicationUpdateSchema.parse(req.body);
      const now = new Date().toISOString();
      const nextStatus = parsed.status || existing.status;

      const updated = {
        ...existing,
        referenceNumber:
          parsed.referenceNumber !== undefined ? parsed.referenceNumber : existing.referenceNumber,
        status: nextStatus,
        notes: parsed.notes !== undefined ? parsed.notes : existing.notes,
        appliedAt:
          nextStatus === 'Submitted' && !existing.appliedAt ? now : existing.appliedAt || null,
        updatedAt: now,
      };

      await docRef.set(updated);

      if (parsed.status && parsed.status !== existing.status) {
        const histId = crypto.randomUUID();
        await db
          .collection('applicationHistory')
          .doc(histId)
          .set({
            id: histId,
            applicationId: snap.id,
            parentId: req.user.uid,
            previousStatus: existing.status,
            newStatus: nextStatus,
            note: parsed.notes || `Status manually updated to ${nextStatus}.`,
            changedByUid: req.user.uid,
            createdAt: now,
          });
      }

      res.json({ application: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/history', async (req, res, next) => {
    try {
      const appSnap = await db.collection('applications').doc(req.params.id).get();
      if (!appSnap.exists) {
        throw new ApiError(404, 'Application not found.');
      }
      if (appSnap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'Access denied.');
      }
      const histSnap = await db
        .collection('applicationHistory')
        .where('applicationId', '==', req.params.id)
        .get();
      const history = [];
      histSnap.forEach((d) => {
        if (d.data().parentId === req.user.uid) {
          history.push({ id: d.id, ...d.data() });
        }
      });
      history.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ history });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const docRef = db.collection('applications').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Application tracker entry not found.');
      }
      if (snap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'You can only delete your own application tracker entries.');
      }

      const histSnap = await db
        .collection('applicationHistory')
        .where('applicationId', '==', req.params.id)
        .get();
      const batch = db.batch();
      histSnap.forEach((d) => {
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
