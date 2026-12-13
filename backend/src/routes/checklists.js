import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';
import { checklistUpdateSchema } from '../validators/schemas.js';

export function createChecklistsRouter({ db, opportunityService }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const snap = await db.collection('documentChecklists').where('parentId', '==', req.user.uid).get();
      const checklists = [];
      snap.forEach((doc) => checklists.push({ id: doc.id, ...doc.data() }));
      checklists.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      res.json({ checklists });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:opportunityType/:opportunityId', async (req, res, next) => {
    try {
      const { opportunityType, opportunityId } = req.params;
      const childId = String(req.query.childId || 'general');
      const docId = `${req.user.uid}_${childId}_${opportunityId}`;

      const snap = await db.collection('documentChecklists').doc(docId).get();
      if (snap.exists) {
        return res.json({ checklist: { id: snap.id, ...snap.data() } });
      }

      const opp = await opportunityService.getOpportunityById(opportunityType, opportunityId, false);
      if (!opp) {
        throw new ApiError(404, 'Opportunity not found.');
      }

      const items = (opp.requiredDocuments || []).map((doc) => ({
        docKey: doc.docKey,
        name: doc.name,
        nameKn: doc.nameKn || '',
        status: 'pending',
        updatedAt: null,
      }));

      return res.json({
        checklist: {
          id: docId,
          parentId: req.user.uid,
          childId,
          opportunityId,
          opportunityType,
          opportunityTitle: opp.title,
          items,
          completionPercentage: 0,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/:opportunityType/:opportunityId', async (req, res, next) => {
    try {
      const { opportunityType, opportunityId } = req.params;
      const parsed = checklistUpdateSchema.parse(req.body);
      const opp = await opportunityService.getOpportunityById(opportunityType, opportunityId, false);
      if (!opp) {
        throw new ApiError(404, 'Opportunity not found.');
      }

      if (parsed.childId && parsed.childId !== 'general') {
        const childSnap = await db.collection('childProfiles').doc(parsed.childId).get();
        if (!childSnap.exists || childSnap.data().parentId !== req.user.uid) {
          throw new ApiError(403, 'Selected child profile does not belong to you.');
        }
      }

      const now = new Date().toISOString();
      const docId = `${req.user.uid}_${parsed.childId}_${opportunityId}`;
      const existingSnap = await db.collection('documentChecklists').doc(docId).get();

      const items = parsed.items.map((item) => ({
        ...item,
        updatedAt: now,
      }));
      const availableCount = items.filter((i) => i.status === 'available').length;
      const completionPercentage = Math.round((availableCount / items.length) * 100);

      const record = {
        id: docId,
        parentId: req.user.uid,
        childId: parsed.childId,
        opportunityId,
        opportunityType,
        opportunityTitle: opp.title,
        items,
        completionPercentage,
        createdAt: existingSnap.exists ? existingSnap.data().createdAt : now,
        updatedAt: now,
      };

      await db.collection('documentChecklists').doc(docId).set(record);
      res.json({ checklist: record });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
