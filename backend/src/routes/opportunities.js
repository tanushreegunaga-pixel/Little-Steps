import { Router } from 'express';
import { ApiError } from '../middleware/errorHandler.js';
import { eligibilityCheckSchema } from '../validators/schemas.js';
import { runEligibilityCheck } from '../services/eligibilityEngine.js';

export function createOpportunitiesRouter({ db, opportunityService, optionalAuth }) {
  const router = Router();

  router.get('/opportunities', async (req, res, next) => {
    try {
      const {
        type = 'all',
        search = '',
        classLevel = '',
        state = '',
        provider = '',
        category = '',
        governmentLevel = '',
        verificationStatus = '',
        sortBy = 'verified_first',
        page = '1',
        limit = '20',
      } = req.query;

      const result = await opportunityService.listOpportunities({
        type,
        search,
        classLevel,
        state,
        provider,
        category,
        governmentLevel,
        verificationStatus,
        sortBy,
        page,
        limit,
        includeUnpublished: false,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/opportunities/suggestions', async (req, res, next) => {
    try {
      const suggestions = await opportunityService.getSuggestions(req.query.q || '');
      res.json({ suggestions });
    } catch (err) {
      next(err);
    }
  });

  router.get('/opportunities/:type/:id', async (req, res, next) => {
    try {
      const { type, id } = req.params;
      const item = await opportunityService.getOpportunityById(type, id, false);
      if (!item) {
        throw new ApiError(404, 'Scholarship or scheme not found.');
      }
      res.json({ opportunity: item });
    } catch (err) {
      next(err);
    }
  });

  router.post('/eligibility/check', optionalAuth, async (req, res, next) => {
    try {
      const parsed = eligibilityCheckSchema.parse(req.body);
      let input = parsed;

      // If parent passes childId, verify ownership before reading child profile
      if (parsed.childId) {
        if (!req.user) {
          throw new ApiError(401, 'Sign in required to check eligibility using a saved child profile.');
        }
        const childSnap = await db.collection('childProfiles').doc(parsed.childId).get();
        if (!childSnap.exists || childSnap.data().parentId !== req.user.uid) {
          throw new ApiError(403, 'You do not have permission to access this child profile.');
        }
        const c = childSnap.data();
        input = {
          ...parsed,
          classLevel: c.classLevel,
          state: c.state,
          district: c.district || '',
          schoolType: c.schoolType,
          gender: c.gender,
          category: c.category,
          annualIncomeRange: c.annualIncomeRange,
          previousYearPercentage: c.previousYearPercentage,
          parentOccupationGroup: c.parentOccupationGroup,
          hasCrisisCircumstance: c.hasCrisisCircumstance,
          isCovidOrphan: c.isCovidOrphan,
          hasPhilatelyAccountOrClub: c.hasPhilatelyAccountOrClub,
        };
      }

      const catalog = await opportunityService.loadCatalogForEligibility();
      const evaluation = runEligibilityCheck({ ...catalog, input });
      res.json(evaluation);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
