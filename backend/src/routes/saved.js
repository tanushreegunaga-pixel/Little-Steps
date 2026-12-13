import crypto from 'node:crypto';
import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';
import { savedOpportunitySchema } from '../validators/schemas.js';

export function createSavedRouter({ db, opportunityService }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const snap = await db.collection('savedOpportunities').where('parentId', '==', req.user.uid).get();
      const saved = [];
      snap.forEach((doc) => saved.push({ id: doc.id, ...doc.data() }));
      saved.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ saved });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const { opportunityId, opportunityType } = savedOpportunitySchema.parse(req.body);
      const opp = await opportunityService.getOpportunityById(opportunityType, opportunityId, false);
      if (!opp) {
        throw new ApiError(404, 'Opportunity not found.');
      }

      // Prevent duplicate saves
      const existingSnap = await db
        .collection('savedOpportunities')
        .where('parentId', '==', req.user.uid)
        .get();
      let duplicate = null;
      existingSnap.forEach((d) => {
        const data = d.data();
        if (data.opportunityId === opportunityId && data.opportunityType === opportunityType) {
          duplicate = { id: d.id, ...data };
        }
      });
      if (duplicate) {
        return res.status(200).json({ saved: duplicate, alreadySaved: true });
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const record = {
        id,
        parentId: req.user.uid,
        opportunityId,
        opportunityType,
        titleSnapshot: opp.title,
        titleKnSnapshot: opp.titleKn || '',
        providerSnapshot: opp.provider,
        deadlineSnapshot: opp.deadline || '',
        deadlineNoteSnapshot: opp.deadlineNote || '',
        officialUrlSnapshot: opp.officialUrl,
        verificationStatusSnapshot: opp.verificationStatus,
        createdAt: now,
        updatedAt: now,
      };
      await db.collection('savedOpportunities').doc(id).set(record);
      return res.status(201).json({ saved: record });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const docRef = db.collection('savedOpportunities').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Saved record not found.');
      }
      if (snap.data().parentId !== req.user.uid) {
        throw new ApiError(403, 'You can only remove your own saved opportunities.');
      }
      await docRef.delete();
      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
