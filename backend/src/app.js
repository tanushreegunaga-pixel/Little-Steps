import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuditService } from './services/auditService.js';
import { createOpportunityService } from './services/opportunityService.js';
import { createPublicContentRouter } from './routes/publicContent.js';
import { createOpportunitiesRouter } from './routes/opportunities.js';
import { createParentsRouter } from './routes/parents.js';
import { createChildrenRouter } from './routes/children.js';
import { createSavedRouter } from './routes/saved.js';
import { createApplicationsRouter } from './routes/applications.js';
import { createChecklistsRouter } from './routes/checklists.js';
import { createNotificationsRouter } from './routes/notifications.js';
import { createAdminRouter } from './routes/admin.js';

export function createApp({ db, auth, frontendUrl = 'http://localhost:5173' }) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: frontendUrl.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '512kb' }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests',
      message: 'Please wait a moment before sending more requests.',
    },
  });
  app.use('/api', limiter);

  const { requireAuth, optionalAuth, requireAdmin } = createAuthMiddleware({ auth, db });
  const opportunityService = createOpportunityService(db);
  const auditService = createAuditService(db);

  // Public routes
  app.use('/api', createPublicContentRouter(db));
  app.use('/api', createOpportunitiesRouter({ db, opportunityService, optionalAuth }));

  // Authenticated parent routes
  app.use('/api/parents', requireAuth, createParentsRouter({ db, auth, opportunityService }));
  app.use('/api/children', requireAuth, createChildrenRouter(db));
  app.use('/api/saved', requireAuth, createSavedRouter({ db, opportunityService }));
  app.use('/api/applications', requireAuth, createApplicationsRouter({ db, opportunityService }));
  app.use('/api/checklists', requireAuth, createChecklistsRouter({ db, opportunityService }));
  app.use('/api/notifications', requireAuth, createNotificationsRouter(db));

  // Admin-only routes
  app.use(
    '/api/admin',
    requireAuth,
    requireAdmin,
    createAdminRouter({ db, opportunityService, auditService })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
