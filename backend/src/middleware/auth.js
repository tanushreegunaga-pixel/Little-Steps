/**
 * Verifies Firebase ID tokens passed via Authorization: Bearer <token>.
 * Attaches sanitized user context (uid, email, isAdmin) to req.user.
 */
export function createAuthMiddleware({ auth, db }) {
  async function verifyBearerToken(req) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return null;
    }
    const idToken = header.slice(7).trim();
    if (!idToken) {
      return null;
    }
    const decoded = await auth.verifyIdToken(idToken, true);
    let isAdmin = decoded.admin === true;

    if (!isAdmin && db) {
      const adminSnap = await db.collection('admins').doc(decoded.uid).get();
      if (adminSnap.exists && adminSnap.data()?.active === true) {
        isAdmin = true;
      }
    }

    return {
      uid: decoded.uid,
      email: decoded.email || null,
      emailVerified: Boolean(decoded.email_verified),
      isAdmin,
    };
  }

  async function requireAuth(req, res, next) {
    try {
      const user = await verifyBearerToken(req);
      if (!user) {
        return res.status(401).json({
          error: 'Authentication required',
          message: 'Please sign in as a parent or guardian to access this feature.',
        });
      }
      req.user = user;
      return next();
    } catch (err) {
      return res.status(401).json({
        error: 'Invalid or expired session',
        message: 'Your login session has expired or is invalid. Please sign in again.',
      });
    }
  }

  async function optionalAuth(req, res, next) {
    try {
      req.user = await verifyBearerToken(req);
    } catch {
      req.user = null;
    }
    return next();
  }

  function requireAdmin(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Administrator sign-in is required.',
      });
    }
    if (!req.user.isAdmin) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Administrator privileges are required to perform this operation.',
      });
    }
    return next();
  }

  return { requireAuth, optionalAuth, requireAdmin };
}
