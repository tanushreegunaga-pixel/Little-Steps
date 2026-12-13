export const ALLOWED_CLASSES = [1, 2, 3, 4, 5, 6, 7];

export const VERIFICATION_STATUSES = [
  'Verified',
  'Needs Verification',
  'Expired',
  'Temporarily Unavailable',
];

export const APPLICATION_STATUSES = [
  'Not Started',
  'Preparing Documents',
  'Ready to Apply',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
];

export const OPPORTUNITY_TYPES = {
  GOVERNMENT_SCHOLARSHIP: 'government_scholarship',
  PRIVATE_SCHOLARSHIP: 'private_scholarship',
  GOVERNMENT_SCHEME: 'government_scheme',
};

export const COLLECTION_BY_TYPE = {
  government_scholarship: 'governmentScholarships',
  private_scholarship: 'privateScholarships',
  government_scheme: 'governmentSchemes',
};

export const SCHOOL_TYPES = [
  'government',
  'government_aided',
  'private_unaided',
  'other',
];

export const STUDENT_CATEGORIES = [
  'general',
  'sc',
  'st',
  'obc',
  'minority',
  'ews',
  'prefer_not_to_say',
];

export const INCOME_RANGES = [
  { id: 'under_1_lakh', label: 'Below ₹1,00,000', maxAmount: 100000 },
  { id: '1_to_2_lakh', label: '₹1,00,000 – ₹2,00,000', maxAmount: 200000 },
  { id: '2_to_2_5_lakh', label: '₹2,00,001 – ₹2,50,000', maxAmount: 250000 },
  { id: '2_5_to_6_lakh', label: '₹2,50,001 – ₹6,00,000', maxAmount: 600000 },
  { id: 'above_6_lakh', label: 'Above ₹6,00,000', maxAmount: 99999999 },
];

export const INDIAN_STATES = [
  'All India',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];
