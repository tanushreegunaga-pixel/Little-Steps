import test from 'node:test';
import assert from 'node:assert/strict';
import { runEligibilityCheck } from '../src/services/eligibilityEngine.js';
import {
  VERIFIED_GOVERNMENT_SCHEMES,
  VERIFIED_GOVERNMENT_SCHOLARSHIPS,
  VERIFIED_PRIVATE_SCHOLARSHIPS,
} from '../src/data/verifiedCatalog.js';

function buildCatalogMaps() {
  const opportunities = [
    ...VERIFIED_GOVERNMENT_SCHOLARSHIPS,
    ...VERIFIED_PRIVATE_SCHOLARSHIPS,
    ...VERIFIED_GOVERNMENT_SCHEMES,
  ];
  const criteriaMap = new Map();
  const docsMap = new Map();
  for (const item of opportunities) {
    criteriaMap.set(item.id, item.criteria);
    docsMap.set(item.id, item.requiredDocuments);
  }
  return { opportunities, criteriaMap, docsMap };
}

test('Eligibility checker returns Class 3 Karnataka Govt school SC student matches and disclaimer', () => {
  const catalog = buildCatalogMaps();
  const result = runEligibilityCheck({
    ...catalog,
    input: {
      classLevel: 3,
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      schoolType: 'government',
      gender: 'female',
      category: 'sc',
      annualIncomeRange: '1_to_2_lakh',
      previousYearPercentage: 78,
      parentOccupationGroup: 'none',
      hasCrisisCircumstance: false,
      isCovidOrphan: false,
      hasPhilatelyAccountOrClub: false,
    },
  });

  assert.ok(result.disclaimer.includes('Preliminary guidance only'));
  const eligibleSchIds = result.eligibleScholarships.map((s) => s.opportunityId);
  const eligibleSchemeIds = result.eligibleSchemes.map((s) => s.opportunityId);

  // Karnataka SSP SC/ST should match
  assert.ok(eligibleSchIds.includes('gov-sch-ka-ssp-sc-st'));
  // Kind Circle (>=75% & <6L) should match
  assert.ok(eligibleSchIds.includes('priv-sch-kind-circle-meritorious'));
  // Deen Dayal SPARSH (Classes 6-7 only) must NOT be in eligible for Class 3
  assert.ok(!eligibleSchIds.includes('gov-sch-deen-dayal-sparsh'));
  // PM POSHAN, Samagra Shiksha, Ksheera Bhagya, Vidya Vikas must match
  assert.ok(eligibleSchemeIds.includes('gov-scheme-pm-poshan'));
  assert.ok(eligibleSchemeIds.includes('gov-scheme-ka-ksheera-bhagya'));
  assert.ok(eligibleSchemeIds.includes('gov-scheme-ka-vidya-vikas'));
});

test('Eligibility checker flags missing fields when income or category are omitted', () => {
  const catalog = buildCatalogMaps();
  const result = runEligibilityCheck({
    ...catalog,
    input: {
      classLevel: 6,
      state: 'Karnataka',
      schoolType: 'private_unaided',
    },
  });

  assert.ok(result.missingInformation.length > 0);
  const ssp = result.missingInformation.find((i) => i.opportunityId === 'gov-sch-ka-ssp-sc-st');
  assert.ok(ssp);
  assert.ok(ssp.missingFields.includes('annualIncomeRange'));
  assert.ok(ssp.missingFields.includes('category'));
});

test('Every verified opportunity in catalog includes at least one class in 1..7', () => {
  const { opportunities } = buildCatalogMaps();
  for (const opp of opportunities) {
    assert.ok(Array.isArray(opp.eligibleClasses) && opp.eligibleClasses.length > 0);
    for (const c of opp.eligibleClasses) {
      assert.ok(c >= 1 && c <= 7, `Invalid class ${c} on ${opp.id}`);
    }
    assert.ok(opp.officialUrl.startsWith('https://'));
    assert.ok(opp.sourceUrl.startsWith('https://'));
  }
});
