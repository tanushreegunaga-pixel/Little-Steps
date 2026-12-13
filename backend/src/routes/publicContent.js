import { Router } from 'express';

export function createPublicContentRouter(db) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'little-steps-api',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/announcements', async (_req, res, next) => {
    try {
      const snap = await db.collection('announcements').get();
      const announcements = [];
      snap.forEach((doc) => {
        const data = doc.data();
        if (data.isActive) {
          announcements.push({ id: doc.id, ...data });
        }
      });
      announcements.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      res.json({ announcements });
    } catch (err) {
      next(err);
    }
  });

  router.get('/site-content', async (_req, res, next) => {
    try {
      const doc = await db.collection('siteContent').doc('main').get();
      res.json({
        content: doc.exists
          ? { id: doc.id, ...doc.data() }
          : {
              id: 'main',
              faqs: [],
              aboutMission: '',
              aboutMissionKn: '',
              contactEmail: 'support@littlesteps.org.in',
              contactHelplineNote: '',
            },
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
