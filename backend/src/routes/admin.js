import crypto from 'node:crypto';
import { Router } from 'express';
import { COLLECTION_BY_TYPE, VERIFICATION_STATUSES } from '../config/constants.js';
import { ApiError } from '../middleware/errorHandler.js';
import {
  adminAnnouncementSchema,
  adminOpportunitySchema,
  adminSiteContentSchema,
} from '../validators/schemas.js';

export function createAdminRouter({ db, opportunityService, auditService }) {
  const router = Router();

  router.get('/stats', async (_req, res, next) => {
    try {
      const [govSch, privSch, govSchemes, parents, children, apps, announcements, auditLogs] =
        await Promise.all([
          db.collection('governmentScholarships').get(),
          db.collection('privateScholarships').get(),
          db.collection('governmentSchemes').get(),
          db.collection('parents').get(),
          db.collection('childProfiles').get(),
          db.collection('applications').get(),
          db.collection('announcements').get(),
          db.collection('auditLogs').get(),
        ]);

      const countVerification = (snap) => {
        const counts = { Verified: 0, 'Needs Verification': 0, Expired: 0, 'Temporarily Unavailable': 0 };
        snap.forEach((d) => {
          const st = d.data().verificationStatus;
          if (counts[st] !== undefined) counts[st] += 1;
        });
        return counts;
      };

      res.json({
        stats: {
          governmentScholarshipsCount: govSch.size,
          privateScholarshipsCount: privSch.size,
          governmentSchemesCount: govSchemes.size,
          registeredParentsCount: parents.size,
          childProfilesCount: children.size,
          trackedApplicationsCount: apps.size,
          announcementsCount: announcements.size,
          auditLogsCount: auditLogs.size,
          verificationBreakdown: {
            governmentScholarships: countVerification(govSch),
            privateScholarships: countVerification(privSch),
            governmentSchemes: countVerification(govSchemes),
          },
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/opportunities', async (req, res, next) => {
    try {
      const result = await opportunityService.listOpportunities({
        type: req.query.type || 'all',
        search: req.query.search || '',
        verificationStatus: req.query.verificationStatus || '',
        page: req.query.page || 1,
        limit: req.query.limit || 50,
        includeUnpublished: true,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/opportunities', async (req, res, next) => {
    try {
      const parsed = adminOpportunitySchema.parse(req.body);
      const col = COLLECTION_BY_TYPE[parsed.type];
      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      const { requiredDocuments, criteria, ...opportunityFields } = parsed;
      const oppDoc = {
        id,
        ...opportunityFields,
        createdAt: now,
        updatedAt: now,
      };

      await db.collection(col).doc(id).set(oppDoc);

      if (requiredDocuments && requiredDocuments.length > 0) {
        await db.collection('requiredDocuments').doc(id).set({
          id,
          opportunityId: id,
          opportunityType: parsed.type,
          documents: requiredDocuments,
          createdAt: now,
          updatedAt: now,
        });
      }

      if (criteria) {
        await db.collection('eligibilityCriteria').doc(id).set({
          id,
          opportunityId: id,
          opportunityType: parsed.type,
          ...criteria,
          createdAt: now,
          updatedAt: now,
        });
      }

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'CREATE_OPPORTUNITY',
        targetCollection: col,
        targetId: id,
        summary: `Created ${parsed.type}: ${parsed.title} (${parsed.verificationStatus})`,
        afterSnapshot: { title: parsed.title, verificationStatus: parsed.verificationStatus },
      });

      res.status(201).json({ opportunity: oppDoc });
    } catch (err) {
      next(err);
    }
  });

  router.put('/opportunities/:type/:id', async (req, res, next) => {
    try {
      const { type, id } = req.params;
      const col = COLLECTION_BY_TYPE[type];
      if (!col) throw new ApiError(400, 'Invalid opportunity type.');

      const docRef = db.collection(col).doc(id);
      const existingSnap = await docRef.get();
      if (!existingSnap.exists) {
        throw new ApiError(404, 'Opportunity not found.');
      }

      const parsed = adminOpportunitySchema.parse({ ...req.body, type });
      const now = new Date().toISOString();
      const { requiredDocuments, criteria, ...opportunityFields } = parsed;

      const updatedDoc = {
        ...existingSnap.data(),
        ...opportunityFields,
        id,
        updatedAt: now,
      };

      await docRef.set(updatedDoc);

      if (requiredDocuments) {
        await db.collection('requiredDocuments').doc(id).set({
          id,
          opportunityId: id,
          opportunityType: type,
          documents: requiredDocuments,
          updatedAt: now,
        }, { merge: true });
      }

      if (criteria) {
        await db.collection('eligibilityCriteria').doc(id).set({
          id,
          opportunityId: id,
          opportunityType: type,
          ...criteria,
          updatedAt: now,
        }, { merge: true });
      }

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'UPDATE_OPPORTUNITY',
        targetCollection: col,
        targetId: id,
        summary: `Updated ${type}: ${parsed.title}`,
        beforeSnapshot: {
          title: existingSnap.data().title,
          verificationStatus: existingSnap.data().verificationStatus,
          lastVerifiedDate: existingSnap.data().lastVerifiedDate,
        },
        afterSnapshot: {
          title: parsed.title,
          verificationStatus: parsed.verificationStatus,
          lastVerifiedDate: parsed.lastVerifiedDate,
        },
      });

      res.json({ opportunity: updatedDoc });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/opportunities/:type/:id/verification', async (req, res, next) => {
    try {
      const { type, id } = req.params;
      const col = COLLECTION_BY_TYPE[type];
      if (!col) throw new ApiError(400, 'Invalid opportunity type.');

      const { verificationStatus, lastVerifiedDate, isPublished } = req.body;
      if (!VERIFICATION_STATUSES.includes(verificationStatus)) {
        throw new ApiError(400, `verificationStatus must be one of: ${VERIFICATION_STATUSES.join(', ')}`);
      }

      const docRef = db.collection(col).doc(id);
      const snap = await docRef.get();
      if (!snap.exists) throw new ApiError(404, 'Opportunity not found.');

      const now = new Date().toISOString();
      const verifiedDate = lastVerifiedDate || now.slice(0, 10);
      const patch = {
        verificationStatus,
        lastVerifiedDate: verifiedDate,
        ...(typeof isPublished === 'boolean' ? { isPublished } : {}),
        updatedAt: now,
      };
      await docRef.update(patch);

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'VERIFY_OPPORTUNITY',
        targetCollection: col,
        targetId: id,
        summary: `Changed verification status of "${snap.data().title}" to ${verificationStatus} (checked ${verifiedDate})`,
        beforeSnapshot: { verificationStatus: snap.data().verificationStatus },
        afterSnapshot: { verificationStatus, lastVerifiedDate: verifiedDate },
      });

      res.json({ id, ...snap.data(), ...patch });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/opportunities/:type/:id', async (req, res, next) => {
    try {
      const { type, id } = req.params;
      const col = COLLECTION_BY_TYPE[type];
      if (!col) throw new ApiError(400, 'Invalid opportunity type.');

      const docRef = db.collection(col).doc(id);
      const snap = await docRef.get();
      if (!snap.exists) throw new ApiError(404, 'Opportunity not found.');

      await Promise.all([
        docRef.delete(),
        db.collection('eligibilityCriteria').doc(id).delete(),
        db.collection('requiredDocuments').doc(id).delete(),
      ]);

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'DELETE_OPPORTUNITY',
        targetCollection: col,
        targetId: id,
        summary: `Deleted ${type}: ${snap.data().title}`,
        beforeSnapshot: { title: snap.data().title },
      });

      res.json({ deleted: true, id });
    } catch (err) {
      next(err);
    }
  });

  // Announcements CRUD
  router.get('/announcements', async (_req, res, next) => {
    try {
      const snap = await db.collection('announcements').get();
      const announcements = [];
      snap.forEach((d) => announcements.push({ id: d.id, ...d.data() }));
      announcements.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ announcements });
    } catch (err) {
      next(err);
    }
  });

  router.post('/announcements', async (req, res, next) => {
    try {
      const parsed = adminAnnouncementSchema.parse(req.body);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const doc = { id, ...parsed, createdAt: now, updatedAt: now };

      await db.collection('announcements').doc(id).set(doc);

      // Also broadcast in-app notification if active
      if (parsed.isActive) {
        const notifId = crypto.randomUUID();
        await db.collection('notifications').doc(notifId).set({
          id: notifId,
          parentId: null,
          title: parsed.title,
          titleKn: parsed.titleKn || '',
          message: parsed.body,
          messageKn: parsed.bodyKn || '',
          category: 'announcement',
          officialUrl: parsed.officialUrl || '',
          readBy: [],
          createdAt: now,
        });
      }

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'CREATE_ANNOUNCEMENT',
        targetCollection: 'announcements',
        targetId: id,
        summary: `Published announcement: ${parsed.title}`,
      });

      res.status(201).json({ announcement: doc });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/announcements/:id', async (req, res, next) => {
    try {
      const ref = db.collection('announcements').doc(req.params.id);
      const snap = await ref.get();
      if (!snap.exists) throw new ApiError(404, 'Announcement not found.');
      await ref.delete();

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'DELETE_ANNOUNCEMENT',
        targetCollection: 'announcements',
        targetId: req.params.id,
        summary: `Deleted announcement: ${snap.data().title}`,
      });

      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  // Site Content / FAQs update
  router.put('/site-content', async (req, res, next) => {
    try {
      const parsed = adminSiteContentSchema.parse(req.body);
      const now = new Date().toISOString();
      await db
        .collection('siteContent')
        .doc('main')
        .set({ ...parsed, id: 'main', updatedAt: now }, { merge: true });

      await auditService.logAdminAction({
        actorUid: req.user.uid,
        actorEmail: req.user.email,
        action: 'UPDATE_SITE_CONTENT',
        targetCollection: 'siteContent',
        targetId: 'main',
        summary: 'Updated website FAQs/mission/contact content.',
      });

      const updated = await db.collection('siteContent').doc('main').get();
      res.json({ content: updated.data() });
    } catch (err) {
      next(err);
    }
  });

  // Audit logs
  router.get('/audit-logs', async (_req, res, next) => {
    try {
      const snap = await db.collection('auditLogs').get();
      const logs = [];
      snap.forEach((d) => logs.push({ id: d.id, ...d.data() }));
      logs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ logs: logs.slice(0, 100) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
