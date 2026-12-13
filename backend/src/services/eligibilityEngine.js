import { INCOME_RANGES, OPPORTUNITY_TYPES } from '../config/constants.js';

function resolveIncomeAmount(annualIncomeRange) {
  if (!annualIncomeRange) return null;
  const match = INCOME_RANGES.find((r) => r.id === annualIncomeRange);
  return match ? match.maxAmount : null;
}

/**
 * Evaluates a single opportunity + its eligibility criteria against parent-supplied
 * student criteria. Returns:
 * - status: 'eligible' | 'missing_info' | 'not_eligible'
 * - reasons: human-readable explanations (en + kn keys/strings)
 * - missingFields: array of missing information field names
 */
export function evaluateOpportunity(opportunity, criteria, docs, input) {
  const reasons = [];
  const failureReasons = [];
  const missingFields = [];

  if (!criteria) {
    return {
      status: 'missing_info',
      reasons: ['Detailed structured criteria are not yet available; please review official portal guidelines.'],
      failureReasons: [],
      missingFields: ['official_criteria_review'],
    };
  }

  // 1. Verification status guard
  if (opportunity.verificationStatus === 'Expired') {
    failureReasons.push('This opportunity is currently marked as Expired.');
  } else if (opportunity.verificationStatus === 'Temporarily Unavailable') {
    failureReasons.push('This opportunity is currently marked as Temporarily Unavailable.');
  } else if (opportunity.verificationStatus === 'Needs Verification') {
    reasons.push('Marked "Needs Verification": confirm current cycle dates on the official portal before applying.');
  }

  // 2. Class check (Strictly 1-7)
  if (Array.isArray(criteria.allowedClasses) && criteria.allowedClasses.length > 0) {
    if (criteria.allowedClasses.includes(input.classLevel)) {
      reasons.push(`Eligible for Class ${input.classLevel}.`);
    } else {
      failureReasons.push(
        `Applicable only to Classes ${criteria.allowedClasses.join(', ')} (student is in Class ${input.classLevel}).`
      );
    }
  }

  // 3. State check
  if (Array.isArray(criteria.allowedStates) && criteria.allowedStates.length > 0) {
    const isNational = criteria.allowedStates.includes('All India');
    if (isNational) {
      reasons.push('Open nationwide across India.');
    } else if (criteria.allowedStates.includes(input.state)) {
      reasons.push(`Available for residents/students in ${input.state}.`);
    } else {
      failureReasons.push(`Restricted to ${criteria.allowedStates.join(', ')} (selected state: ${input.state}).`);
    }
  }

  // 4. School type check
  if (Array.isArray(criteria.allowedSchoolTypes) && criteria.allowedSchoolTypes.length > 0) {
    if (criteria.allowedSchoolTypes.includes(input.schoolType)) {
      reasons.push(`Applies to ${input.schoolType.replace('_', ' ')} schools.`);
    } else {
      failureReasons.push(
        `Requires enrolment in ${criteria.allowedSchoolTypes.map((s) => s.replace('_', ' ')).join(' or ')} school.`
      );
    }
  }

  // 5. Family income check (only when opportunity requires an income threshold)
  if (typeof criteria.maxAnnualIncome === 'number') {
    const studentIncomeMax = resolveIncomeAmount(input.annualIncomeRange);
    if (studentIncomeMax === null) {
      missingFields.push('annualIncomeRange');
    } else if (studentIncomeMax <= criteria.maxAnnualIncome) {
      reasons.push(`Family income range meets the limit (up to ₹${criteria.maxAnnualIncome.toLocaleString('en-IN')}/year).`);
    } else {
      failureReasons.push(
        `Annual family income must not exceed ₹${criteria.maxAnnualIncome.toLocaleString('en-IN')}.`
      );
    }
  }

  // 6. Category check
  if (Array.isArray(criteria.allowedCategories) && criteria.allowedCategories.length > 0) {
    if (!input.category || input.category === 'prefer_not_to_say') {
      missingFields.push('category');
    } else if (criteria.allowedCategories.includes(input.category)) {
      reasons.push(`Matches eligible community/category (${input.category.toUpperCase()}).`);
    } else {
      failureReasons.push(
        `Targeted at ${criteria.allowedCategories.map((c) => c.toUpperCase()).join(', ')} category students.`
      );
    }
  }

  // 7. Gender check
  if (Array.isArray(criteria.allowedGenders) && criteria.allowedGenders.length > 0) {
    if (!input.gender || input.gender === 'prefer_not_to_say') {
      missingFields.push('gender');
    } else if (criteria.allowedGenders.includes(input.gender)) {
      reasons.push(`Matches gender eligibility (${input.gender}).`);
    } else {
      failureReasons.push(`Open specifically to ${criteria.allowedGenders.join('/')} students.`);
    }
  }

  // 8. Previous year marks check (Class 1 is often exempt; check if classLevel > 1)
  if (typeof criteria.minPreviousPercentage === 'number' && input.classLevel > 1) {
    if (input.previousYearPercentage === null || input.previousYearPercentage === undefined) {
      missingFields.push('previousYearPercentage');
    } else if (input.previousYearPercentage >= criteria.minPreviousPercentage) {
      reasons.push(`Previous class marks (${input.previousYearPercentage}%) meet the ${criteria.minPreviousPercentage}% threshold.`);
    } else {
      failureReasons.push(
        `Requires at least ${criteria.minPreviousPercentage}% in the previous class (entered: ${input.previousYearPercentage}%).`
      );
    }
  }

  // 9. Special occupational or circumstance conditions
  if (criteria.requiredOccupationGroup) {
    if (!input.parentOccupationGroup) {
      missingFields.push('parentOccupationGroup');
    } else if (input.parentOccupationGroup === criteria.requiredOccupationGroup) {
      reasons.push(`Parent occupation group matches (${criteria.requiredOccupationGroup.replace(/_/g, ' ')}).`);
    } else {
      failureReasons.push(
        `Restricted to wards of registered ${criteria.requiredOccupationGroup.replace(/_/g, ' ')} workers.`
      );
    }
  }

  if (criteria.requiresCrisisCircumstance) {
    if (input.hasCrisisCircumstance === undefined) {
      missingFields.push('hasCrisisCircumstance');
    } else if (input.hasCrisisCircumstance) {
      reasons.push('Personal/family financial crisis preference criteria met.');
    } else {
      reasons.push('Note: Priority is given to students facing a recent family/financial crisis.');
    }
  }

  if (criteria.requiresCovidOrphan) {
    if (input.isCovidOrphan === undefined) {
      missingFields.push('isCovidOrphan');
    } else if (!input.isCovidOrphan) {
      failureReasons.push('Specifically for children who lost parent(s)/legal guardian to COVID-19.');
    } else {
      reasons.push('Meets PM CARES for Children COVID-19 bereavement criterion.');
    }
  }

  if (criteria.requiresPhilately) {
    if (input.hasPhilatelyAccountOrClub === undefined) {
      missingFields.push('hasPhilatelyAccountOrClub');
    } else if (!input.hasPhilatelyAccountOrClub) {
      failureReasons.push('Requires membership in a school Philately Club or an active Philatelic Deposit Account.');
    } else {
      reasons.push('Meets Philately Club / Philatelic Deposit Account requirement.');
    }
  }

  const basePayload = {
    opportunityId: opportunity.id,
    opportunityType: opportunity.type,
    title: opportunity.title,
    titleKn: opportunity.titleKn || '',
    provider: opportunity.provider,
    governmentLevel: opportunity.governmentLevel,
    eligibleClasses: opportunity.eligibleClasses,
    benefits: opportunity.benefits,
    benefitsKn: opportunity.benefitsKn || '',
    deadline: opportunity.deadline || '',
    deadlineNote: opportunity.deadlineNote || '',
    officialUrl: opportunity.officialUrl,
    sourceUrl: opportunity.sourceUrl,
    verificationStatus: opportunity.verificationStatus,
    lastVerifiedDate: opportunity.lastVerifiedDate,
    requiredDocuments: docs || [],
  };

  if (failureReasons.length > 0) {
    return {
      ...basePayload,
      status: 'not_eligible',
      reasons: failureReasons,
      missingFields: [],
    };
  }

  if (missingFields.length > 0) {
    return {
      ...basePayload,
      status: 'missing_info',
      reasons: [
        ...reasons,
        `Additional details needed to confirm preliminary match: ${missingFields.join(', ')}.`,
      ],
      missingFields,
    };
  }

  return {
    ...basePayload,
    status: 'eligible',
    reasons,
    missingFields: [],
  };
}

export function runEligibilityCheck({ opportunities, criteriaMap, docsMap, input }) {
  const eligibleScholarships = [];
  const eligibleSchemes = [];
  const notEligible = [];
  const missingInformation = [];

  for (const opp of opportunities) {
    if (!opp.isPublished) continue;
    const criteria = criteriaMap.get(opp.id);
    const docs = docsMap.get(opp.id) || [];
    const evaluation = evaluateOpportunity(opp, criteria, docs, input);

    if (evaluation.status === 'eligible') {
      if (opp.type === OPPORTUNITY_TYPES.GOVERNMENT_SCHEME) {
        eligibleSchemes.push(evaluation);
      } else {
        eligibleScholarships.push(evaluation);
      }
    } else if (evaluation.status === 'missing_info') {
      missingInformation.push(evaluation);
    } else {
      notEligible.push(evaluation);
    }
  }

  return {
    disclaimer:
      'Preliminary guidance only: Little Steps checks your entered details against published criteria. Final eligibility, document verification, and award approval are determined solely by the relevant government department or scholarship provider.',
    disclaimerKn:
      'ಪ್ರಾಥಮಿಕ ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ: ನೀವು ನಮೂದಿಸಿದ ವಿವರಗಳನ್ನು ಪ್ರಕಟಿತ ಮಾನದಂಡಗಳೊಂದಿಗೆ ಹೋಲಿಸಲಾಗುತ್ತದೆ. ಅಂತಿಮ ಅರ್ಹತೆ ಮತ್ತು ಮಂಜೂರಾತಿಯನ್ನು ಸಂಬಂಧಿತ ಇಲಾಖೆ ಅಥವಾ ಸಂಸ್ಥೆಯು ಮಾತ್ರ ನಿರ್ಧರಿಸುತ್ತದೆ.',
    checkedInput: {
      classLevel: input.classLevel,
      state: input.state,
      district: input.district || '',
      schoolType: input.schoolType,
    },
    summary: {
      eligibleScholarshipsCount: eligibleScholarships.length,
      eligibleSchemesCount: eligibleSchemes.length,
      missingInformationCount: missingInformation.length,
      notEligibleCount: notEligible.length,
    },
    eligibleScholarships,
    eligibleSchemes,
    missingInformation,
    notEligible,
  };
}
