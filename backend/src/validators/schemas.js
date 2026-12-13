import { z } from 'zod';
import {
  ALLOWED_CLASSES,
  APPLICATION_STATUSES,
  SCHOOL_TYPES,
  STUDENT_CATEGORIES,
  VERIFICATION_STATUSES,
} from '../config/constants.js';

const classNumberSchema = z
  .number({ invalid_type_error: 'Class must be a number between 1 and 7' })
  .int()
  .min(1, 'Only Classes 1 to 7 are supported on Little Steps')
  .max(7, 'Only Classes 1 to 7 are supported on Little Steps');

const safeUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid http/https URL')
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
    message: 'URL must start with https:// or http://',
  });

// Explicitly block sensitive identity/banking fields before Zod strips unknown keys
function assertNoSensitiveKeys(obj, ctx) {
  if (!obj || typeof obj !== 'object') return;
  const forbiddenKeys = ['aadhaar', 'aadhaarnumber', 'aadhar', 'bankpassword', 'pin', 'otp', 'cvv'];
  for (const k of Object.keys(obj)) {
    if (forbiddenKeys.some((bad) => k.toLowerCase().includes(bad))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [k],
        message: 'Sensitive identifiers such as Aadhaar numbers, OTPs, or banking credentials must not be submitted.',
      });
    }
  }
}

export const parentProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid phone number')
      .optional()
      .or(z.literal('')),
    preferredLanguage: z.enum(['en', 'kn']).default('en'),
    state: z.string().trim().max(80).optional().or(z.literal('')),
    district: z.string().trim().max(80).optional().or(z.literal('')),
  })
  .passthrough()
  .superRefine(assertNoSensitiveKeys)
  .transform(({ fullName, phone, preferredLanguage, state, district }) => ({
    fullName,
    phone,
    preferredLanguage,
    state,
    district,
  }));

export const childProfileSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Child display name is required').max(80),
    classLevel: classNumberSchema,
    state: z.string().trim().min(2, 'State is required').max(80),
    district: z.string().trim().max(80).optional().or(z.literal('')),
    schoolType: z.enum(SCHOOL_TYPES),
    gender: z.enum(['female', 'male', 'other', 'prefer_not_to_say']).default('prefer_not_to_say'),
    category: z.enum(STUDENT_CATEGORIES).default('prefer_not_to_say'),
    annualIncomeRange: z.string().trim().max(40).optional().or(z.literal('')),
    previousYearPercentage: z.number().min(0).max(100).nullable().optional(),
    parentOccupationGroup: z
      .enum(['none', 'construction_worker', 'unclean_occupation', 'beedi_mine_cine_worker', 'other'])
      .default('none'),
    hasCrisisCircumstance: z.boolean().default(false),
    isCovidOrphan: z.boolean().default(false),
    hasPhilatelyAccountOrClub: z.boolean().default(false),
  })
  .passthrough()
  .superRefine(assertNoSensitiveKeys)
  .transform(
    ({
      displayName,
      classLevel,
      state,
      district,
      schoolType,
      gender,
      category,
      annualIncomeRange,
      previousYearPercentage,
      parentOccupationGroup,
      hasCrisisCircumstance,
      isCovidOrphan,
      hasPhilatelyAccountOrClub,
    }) => ({
      displayName,
      classLevel,
      state,
      district,
      schoolType,
      gender,
      category,
      annualIncomeRange,
      previousYearPercentage,
      parentOccupationGroup,
      hasCrisisCircumstance,
      isCovidOrphan,
      hasPhilatelyAccountOrClub,
    })
  );

export const eligibilityCheckSchema = z
  .object({
    childId: z.string().trim().optional(),
    classLevel: classNumberSchema,
    state: z.string().trim().min(2, 'State is required').max(80),
    district: z.string().trim().max(80).optional().or(z.literal('')),
    schoolType: z.enum(SCHOOL_TYPES),
    gender: z.enum(['female', 'male', 'other', 'prefer_not_to_say']).optional(),
    category: z.enum(STUDENT_CATEGORIES).optional(),
    annualIncomeRange: z.string().trim().max(40).optional().or(z.literal('')),
    previousYearPercentage: z.number().min(0).max(100).nullable().optional(),
    parentOccupationGroup: z
      .enum(['none', 'construction_worker', 'unclean_occupation', 'beedi_mine_cine_worker', 'other'])
      .optional(),
    hasCrisisCircumstance: z.boolean().optional(),
    isCovidOrphan: z.boolean().optional(),
    hasPhilatelyAccountOrClub: z.boolean().optional(),
  })
  .passthrough()
  .superRefine(assertNoSensitiveKeys);

export const savedOpportunitySchema = z.object({
  opportunityId: z.string().trim().min(1),
  opportunityType: z.enum(['government_scholarship', 'private_scholarship', 'government_scheme']),
});

export const applicationCreateSchema = z.object({
  childId: z.string().trim().min(1, 'Please select a child profile'),
  opportunityId: z.string().trim().min(1, 'Please select a scholarship or scheme'),
  opportunityType: z.enum(['government_scholarship', 'private_scholarship', 'government_scheme']),
  referenceNumber: z.string().trim().max(80).optional().or(z.literal('')),
  status: z.enum(APPLICATION_STATUSES).default('Not Started'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const applicationUpdateSchema = z.object({
  referenceNumber: z.string().trim().max(80).optional().or(z.literal('')),
  status: z.enum(APPLICATION_STATUSES).optional(),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const checklistUpdateSchema = z.object({
  childId: z.string().trim().optional().default('general'),
  items: z
    .array(
      z.object({
        docKey: z.string().trim().min(1).max(80),
        name: z.string().trim().min(1).max(200),
        nameKn: z.string().trim().max(250).optional().default(''),
        status: z.enum(['pending', 'available']),
      })
    )
    .min(1),
});

export const adminOpportunitySchema = z.object({
  type: z.enum(['government_scholarship', 'private_scholarship', 'government_scheme']),
  title: z.string().trim().min(3).max(200),
  titleKn: z.string().trim().max(250).optional().default(''),
  description: z.string().trim().min(10).max(3000),
  descriptionKn: z.string().trim().max(3500).optional().default(''),
  governmentLevel: z.enum(['Central', 'State', 'Private']).default('Central'),
  department: z.string().trim().min(2).max(200),
  provider: z.string().trim().min(2).max(200),
  providerType: z.string().trim().max(100).optional().default('Government'),
  eligibleClasses: z
    .array(z.number().int().min(1).max(7))
    .min(1, 'Must include at least one class between Class 1 and Class 7')
    .refine((arr) => arr.every((c) => ALLOWED_CLASSES.includes(c)), {
      message: 'Only Classes 1–7 are permitted',
    }),
  fullClassRangeNote: z.string().trim().max(200).optional().default(''),
  applicability: z.enum(['National', 'State']).default('National'),
  stateCoverage: z.array(z.string().trim()).min(1),
  eligibilitySummary: z.string().trim().min(5).max(1500),
  eligibilitySummaryKn: z.string().trim().max(2000).optional().default(''),
  incomeCriteriaText: z.string().trim().max(300).optional().default(''),
  benefits: z.string().trim().min(3).max(1500),
  benefitsKn: z.string().trim().max(2000).optional().default(''),
  startDate: z.string().trim().max(60).optional().default(''),
  deadline: z.string().trim().max(60).optional().default(''),
  deadlineNote: z.string().trim().max(300).optional().default(''),
  applicationInstructions: z.string().trim().min(5).max(3000),
  applicationInstructionsKn: z.string().trim().max(3500).optional().default(''),
  commonMistakes: z.array(z.string().trim()).optional().default([]),
  commonMistakesKn: z.array(z.string().trim()).optional().default([]),
  officialUrl: safeUrlSchema,
  sourceUrl: safeUrlSchema,
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  lastVerifiedDate: z.string().trim().min(4).max(40),
  isPublished: z.boolean().default(true),
  requiredDocuments: z
    .array(
      z.object({
        docKey: z.string().trim().min(1),
        name: z.string().trim().min(1),
        nameKn: z.string().trim().optional().default(''),
        description: z.string().trim().optional().default(''),
        descriptionKn: z.string().trim().optional().default(''),
        isMandatory: z.boolean().default(true),
      })
    )
    .optional()
    .default([]),
  criteria: z
    .object({
      allowedClasses: z.array(z.number().int().min(1).max(7)).min(1),
      allowedStates: z.array(z.string().trim()).min(1),
      allowedSchoolTypes: z.array(z.enum(SCHOOL_TYPES)).optional().default([]),
      maxAnnualIncome: z.number().nonnegative().nullable().optional().default(null),
      allowedCategories: z.array(z.enum(STUDENT_CATEGORIES)).optional().default([]),
      allowedGenders: z.array(z.enum(['female', 'male', 'other', 'prefer_not_to_say'])).optional().default([]),
      minPreviousPercentage: z.number().min(0).max(100).nullable().optional().default(null),
      requiredOccupationGroup: z.string().trim().nullable().optional().default(null),
      requiresCrisisCircumstance: z.boolean().optional().default(false),
      requiresCovidOrphan: z.boolean().optional().default(false),
      requiresPhilately: z.boolean().optional().default(false),
    })
    .optional(),
});

export const adminAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(200),
  titleKn: z.string().trim().max(250).optional().default(''),
  body: z.string().trim().min(5).max(1500),
  bodyKn: z.string().trim().max(2000).optional().default(''),
  severity: z.enum(['info', 'important', 'deadline']).default('info'),
  officialUrl: safeUrlSchema.optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export const adminSiteContentSchema = z.object({
  faqs: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        question: z.string().trim().min(3),
        questionKn: z.string().trim().optional().default(''),
        answer: z.string().trim().min(3),
        answerKn: z.string().trim().optional().default(''),
      })
    )
    .optional(),
  aboutMission: z.string().trim().max(3000).optional(),
  aboutMissionKn: z.string().trim().max(3500).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactHelplineNote: z.string().trim().max(500).optional(),
});
