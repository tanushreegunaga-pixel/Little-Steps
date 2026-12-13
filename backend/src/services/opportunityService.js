import { COLLECTION_BY_TYPE } from '../config/constants.js';

export function createOpportunityService(db) {
  async function loadAllFromCollection(collectionName, includeUnpublished = false) {
    const snap = await db.collection(collectionName).get();
    const items = [];
    snap.forEach((doc) => {
      const data = doc.data();
      if (includeUnpublished || data.isPublished) {
        items.push({ id: doc.id, ...data });
      }
    });
    return items;
  }

  async function listOpportunities({
    type = 'all',
    search = '',
    classLevel = null,
    state = '',
    provider = '',
    category = '',
    governmentLevel = '',
    verificationStatus = '',
    sortBy = 'verified_first',
    page = 1,
    limit = 20,
    includeUnpublished = false,
  }) {
    const collectionsToQuery =
      type && type !== 'all' && COLLECTION_BY_TYPE[type]
        ? [COLLECTION_BY_TYPE[type]]
        : Object.values(COLLECTION_BY_TYPE);

    const batches = await Promise.all(
      collectionsToQuery.map((col) => loadAllFromCollection(col, includeUnpublished))
    );
    let items = batches.flat();

    // Load criteria if category filtering is requested
    let criteriaMap = null;
    if (category) {
      const critSnap = await db.collection('eligibilityCriteria').get();
      criteriaMap = new Map();
      critSnap.forEach((d) => criteriaMap.set(d.id, d.data()));
    }

    const q = search.trim().toLowerCase();
    items = items.filter((item) => {
      if (q) {
        const haystack = [
          item.title,
          item.titleKn,
          item.description,
          item.provider,
          item.department,
          ...(item.stateCoverage || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (classLevel !== null && classLevel !== undefined && classLevel !== '') {
        const cls = Number(classLevel);
        if (!Array.isArray(item.eligibleClasses) || !item.eligibleClasses.includes(cls)) {
          return false;
        }
      }

      if (state && state !== 'All') {
        const states = item.stateCoverage || [];
        if (!states.includes('All India') && !states.includes(state)) {
          return false;
        }
      }

      if (provider) {
        const p = provider.toLowerCase();
        if (
          !(item.provider || '').toLowerCase().includes(p) &&
          !(item.department || '').toLowerCase().includes(p)
        ) {
          return false;
        }
      }

      if (governmentLevel && governmentLevel !== 'All') {
        if (item.governmentLevel !== governmentLevel) return false;
      }

      if (verificationStatus && verificationStatus !== 'All') {
        if (item.verificationStatus !== verificationStatus) return false;
      }

      if (category && category !== 'All' && criteriaMap) {
        const crit = criteriaMap.get(item.id);
        const allowed = crit?.allowedCategories || [];
        // If opportunity has no category restriction (open to all), keep it unless user specifically filters strict
        if (allowed.length > 0 && !allowed.includes(category.toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    // Sorting
    const statusWeight = {
      Verified: 0,
      'Needs Verification': 1,
      'Temporarily Unavailable': 2,
      Expired: 3,
    };

    items.sort((a, b) => {
      if (sortBy === 'title_asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (sortBy === 'recent_verified') {
        return (b.lastVerifiedDate || '').localeCompare(a.lastVerifiedDate || '');
      }
      if (sortBy === 'deadline_asc') {
        const da = a.deadline || '9999-12-31';
        const dbDate = b.deadline || '9999-12-31';
        return da.localeCompare(dbDate);
      }
      const wa = statusWeight[a.verificationStatus] ?? 4;
      const wb = statusWeight[b.verificationStatus] ?? 4;
      if (wa !== wb) return wa - wb;
      return (a.title || '').localeCompare(b.title || '');
    });

    const total = items.length;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const start = (safePage - 1) * safeLimit;
    const paginated = items.slice(start, start + safeLimit);

    return {
      items: paginated,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  }

  async function getSuggestions(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q || q.length < 2) return [];

    const { items } = await listOpportunities({ search: q, limit: 8 });
    return items.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      titleKn: item.titleKn || '',
      provider: item.provider,
      verificationStatus: item.verificationStatus,
    }));
  }

  async function getOpportunityById(type, id, includeUnpublished = false) {
    const col = COLLECTION_BY_TYPE[type];
    if (!col) return null;

    const doc = await db.collection(col).doc(id).get();
    if (!doc.exists) return null;
    const data = doc.data();
    if (!includeUnpublished && !data.isPublished) return null;

    const [critSnap, docsSnap] = await Promise.all([
      db.collection('eligibilityCriteria').doc(id).get(),
      db.collection('requiredDocuments').doc(id).get(),
    ]);

    return {
      id: doc.id,
      ...data,
      criteria: critSnap.exists ? critSnap.data() : null,
      requiredDocuments: docsSnap.exists ? docsSnap.data().documents || [] : [],
    };
  }

  async function loadCatalogForEligibility() {
    const [govSch, privSch, govSchemes, critSnap, docsSnap] = await Promise.all([
      loadAllFromCollection('governmentScholarships', false),
      loadAllFromCollection('privateScholarships', false),
      loadAllFromCollection('governmentSchemes', false),
      db.collection('eligibilityCriteria').get(),
      db.collection('requiredDocuments').get(),
    ]);

    const criteriaMap = new Map();
    critSnap.forEach((d) => criteriaMap.set(d.id, d.data()));

    const docsMap = new Map();
    docsSnap.forEach((d) => docsMap.set(d.id, d.data().documents || []));

    return {
      opportunities: [...govSch, ...privSch, ...govSchemes],
      criteriaMap,
      docsMap,
    };
  }

  return {
    listOpportunities,
    getSuggestions,
    getOpportunityById,
    loadCatalogForEligibility,
  };
}
