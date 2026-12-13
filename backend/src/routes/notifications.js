import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';

export function createNotificationsRouter(db) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const snap = await db.collection('notifications').get();
      const notifications = [];
      snap.forEach((doc) => {
        const data = doc.data();
        if (data.parentId === uid || data.parentId === null) {
          const isRead =
            data.parentId === uid
              ? Boolean(data.isRead)
              : Array.isArray(data.readBy) && data.readBy.includes(uid);
          notifications.push({ id: doc.id, ...data, isRead });
        }
      });
      notifications.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ notifications });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/read-all', async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const snap = await db.collection('notifications').get();
      const batch = db.batch();
      let count = 0;

      snap.forEach((doc) => {
        const data = doc.data();
        if (data.parentId === uid && !data.isRead) {
          batch.update(doc.ref, { isRead: true });
          count += 1;
        } else if (data.parentId === null) {
          const readBy = Array.isArray(data.readBy) ? data.readBy : [];
          if (!readBy.includes(uid)) {
            batch.update(doc.ref, { readBy: [...readBy, uid] });
            count += 1;
          }
        }
      });

      if (count > 0) await batch.commit();
      res.json({ updatedCount: count });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/read', async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const docRef = db.collection('notifications').doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'Notification not found.');
      }
      const data = snap.data();
      if (data.parentId !== null && data.parentId !== uid) {
        throw new ApiError(403, 'Access denied.');
      }

      if (data.parentId === uid) {
        await docRef.update({ isRead: true });
      } else {
        const readBy = Array.isArray(data.readBy) ? data.readBy : [];
        if (!readBy.includes(uid)) {
          await docRef.update({ readBy: [...readBy, uid] });
        }
      }

      res.json({ id: snap.id, isRead: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
