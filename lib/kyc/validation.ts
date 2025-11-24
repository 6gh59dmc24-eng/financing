import { z } from 'zod'
import { validateSSN, validatePhone } from '../auth/utils'

// Personal Information Schemas
export const personalInfoSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  middleName: z.string().optional(),
  dateOfBirth: z.string().refine((date) => {
    const birthDate = new Date(date)
    const today = new Date()
    const age = today.getFullYear() - birthDate.getFullYear()
    return age >= 18 && age <= 120
  }, 'Must be at least 18 years old'),
  ssn: z.string().refine(validateSSN, 'Invalid SSN format'),
  phone: z.string().refine(validatePhone, 'Invalid phone number'),
  email: z.string().email('Invalid email address'),
})

export const addressSchema = z.object({
  street: z.string().min(5, 'Street address must be at least 5 characters'),
  city: z.string().min(2, 'City must be at least 2 characters'),
  state: z.string().length(2, 'State must be 2 characters'),
  zipCode: z.string().regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code format'),
  country: z.string().default('US'),
})

export const kycPersonalSchema = z.object({
  personalInfo: personalInfoSchema,
  address: addressSchema,
  occupation: z.string().min(2, 'Occupation is required'),
  employerName: z.string().optional(),
  employerAddress: addressSchema.optional(),
  annualIncome: z.number().min(0, 'Annual income must be positive'),
  sourceOfFunds: z.enum([
    'SALARY',
    'BUSINESS_INCOME',
    'INVESTMENT_RETURNS',
    'INHERITANCE',
    'GIFT',
    'RETIREMENT',
    'OTHER'
  ]),
  investmentExperience: z.enum([
    'BEGINNER',
    'INTERMEDIATE',
    'ADVANCED',
    'EXPERT'
  ]),
  riskTolerance: z.enum([
    'CONSERVATIVE',
    'MODERATE',
    'AGGRESSIVE',
    'VERY_AGGRESSIVE'
  ]),
  investmentGoals: z.array(z.enum([
    'RETIREMENT',
    'WEALTH_BUILDING',
    'INCOME_GENERATION',
    'CAPITAL_PRESERVATION',
    'EDUCATION',
    'HOME_PURCHASE',
    'BUSINESS_INVESTMENT'
  ])),
  taxResidency: z.array(z.string()).min(1, 'At least one tax residency required'),
})

// Business Information Schemas
export const businessInfoSchema = z.object({
  businessName: z.string().min(2, 'Business name is required'),
  businessType: z.enum(['LLC', 'CORP', 'SOLE_PROPRIETORSHIP', 'PARTNERSHIP', 'NON_PROFIT']),
  ein: z.string().regex(/^\d{2}-?\d{7}$/, 'Invalid EIN format'),
  businessAddress: addressSchema,
  businessPhone: z.string().refine(validatePhone, 'Invalid business phone number'),
  businessEmail: z.string().email('Invalid business email'),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
  dateFounded: z.string().refine((date) => {
    const foundedDate = new Date(date)
    const today = new Date()
    return foundedDate <= today
  }, 'Date founded cannot be in the future'),
  yearsInBusiness: z.number().min(0, 'Years in business must be positive'),
  annualRevenue: z.number().min(0, 'Annual revenue must be positive'),
  employeeCount: z.number().min(0, 'Employee count must be positive'),
  industry: z.string().min(2, 'Industry is required'),
  businessDescription: z.string().min(10, 'Business description must be at least 10 characters'),
  ownershipStructure: z.string().optional(),
  beneficialOwners: z.array(z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    ownershipPercentage: z.number().min(0).max(100),
    dateOfBirth: z.string(),
    ssn: z.string().refine(validateSSN),
    address: addressSchema,
  })).min(1, 'At least one beneficial owner required'),
})

// Document Upload Schemas
export const documentUploadSchema = z.object({
  documentType: z.enum([
    'PASSPORT',
    'DRIVERS_LICENSE',
    'STATE_ID',
    'UTILITY_BILL',
    'BANK_STATEMENT',
    'TAX_RETURN',
    'BUSINESS_LICENSE',
    'ARTICLES_OF_INCORPORATION',
    'EIN_LETTER',
    'BANK_STATEMENT_BUSINESS',
    'FINANCIAL_STATEMENT',
    'OTHER'
  ]),
  documentName: z.string().min(1, 'Document name is required'),
  fileSize: z.number().max(10 * 1024 * 1024, 'File size must be less than 10MB'),
  fileType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
})

// Risk Assessment Schemas
export const riskAssessmentSchema = z.object({
  investmentExperience: z.enum(['NONE', 'BASIC', 'INTERMEDIATE', 'ADVANCED']),
  riskCapacity: z.enum(['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH']),
  investmentTimeHorizon: z.enum(['LESS_THAN_1_YEAR', '1_3_YEARS', '3_5_YEARS', '5_10_YEARS', 'MORE_THAN_10_YEARS']),
  liquidityNeeds: z.enum(['HIGH', 'MODERATE', 'LOW']),
  financialGoals: z.array(z.string()),
  currentInvestments: z.array(z.object({
    assetType: z.string(),
    value: z.number(),
  })),
  incomeStability: z.enum(['VERY_STABLE', 'STABLE', 'MODERATE', 'UNSTABLE', 'VERY_UNSTABLE']),
  emergencyFund: z.enum(['NONE', 'LESS_THAN_3_MONTHS', '3_6_MONTHS', '6_12_MONTHS', 'MORE_THAN_12_MONTHS']),
})

// AML Screening Schemas
export const amlScreeningSchema = z.object({
  screeningType: z.enum(['INITIAL', 'PERIODIC', 'ENHANCED_DUE_DILIGENCE', 'TRANSACTION_MONITORING']),
  subjectType: z.enum(['INDIVIDUAL', 'BUSINESS', 'BENEFICIAL_OWNER']),
  subjectData: z.object({
    firstName: z.string(),
    lastName: z.string(),
    dateOfBirth: z.string().optional(),
    ssn: z.string().optional(),
    address: addressSchema.optional(),
    businessName: z.string().optional(),
    ein: z.string().optional(),
  }),
})

// Crypto-specific KYC
export const cryptoKycSchema = z.object({
  cryptoExperience: z.enum(['NONE', 'BASIC', 'INTERMEDIATE', 'ADVANCED']),
  cryptoSources: z.array(z.enum([
    'SALARY',
    'BUSINESS_INCOME',
    'INVESTMENT_RETURNS',
    'MINING',
    'STAKING',
    'GIFT',
    'INHERITANCE',
    'EXCHANGE_TRADING',
    'OTHER'
  ])),
  cryptoUsage: z.enum(['INVESTMENT', 'PAYMENTS', 'TRADING', 'STAKING', 'DEFI', 'OTHER']),
  walletTypes: z.array(z.enum(['EXCHANGE', 'SOFTWARE', 'HARDWARE', 'PAPER', 'MULTI_SIG'])),
  annualCryptoVolume: z.enum(['LESS_THAN_10K', '10K_50K', '50K_100K', '100K_500K', 'MORE_THAN_500K']),
  politicallyExposedPerson: z.boolean(),
  cryptocurrencyExperience: z.string().optional(),
})

// Validation Functions
export function validatePersonalInfo(data: unknown) {
  return kycPersonalSchema.safeParse(data)
}

export function validateBusinessInfo(data: unknown) {
  return businessInfoSchema.safeParse(data)
}

export function validateDocumentUpload(data: unknown) {
  return documentUploadSchema.safeParse(data)
}

export function validateRiskAssessment(data: unknown) {
  return riskAssessmentSchema.safeParse(data)
}

export function validateAmlScreening(data: unknown) {
  return amlScreeningSchema.safeParse(data)
}

export function validateCryptoKyc(data: unknown) {
  return cryptoKycSchema.safeParse(data)
}

// Compliance Validation
export function validateComplianceRequirements(
  personalInfo: z.infer<typeof kycPersonalSchema>,
  documents: Array<{ type: string; status: string }>
) {
  const errors: string[] = []

  // Check minimum document requirements
  const requiredDocuments = ['PASSPORT', 'UTILITY_BILL', 'TAX_RETURN']
  const providedTypes = documents.map(d => d.type)
  
  for (const reqDoc of requiredDocuments) {
    if (!providedTypes.includes(reqDoc)) {
      errors.push(`${reqDoc} is required for compliance`)
    }
  }

  // Check document status
  const invalidDocuments = documents.filter(d => d.status === 'REJECTED')
  if (invalidDocuments.length > 0) {
    errors.push('One or more documents have been rejected')
  }

  // Age verification
  const birthDate = new Date(personalInfo.personalInfo.dateOfBirth)
  const today = new Date()
  const age = today.getFullYear() - birthDate.getFullYear()
  if (age < 18) {
    errors.push('Must be at least 18 years old')
  }

  // Income verification for high-value accounts
  if (personalInfo.annualIncome > 1000000 && documents.length < 3) {
    errors.push('Additional documentation required for high-income accounts')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

// Risk Scoring
export function calculateRiskScore(
  riskAssessment: z.infer<typeof riskAssessmentSchema>,
  personalInfo: z.infer<typeof kycPersonalSchema>
): {
  riskScore: number // 0-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH'
  recommendations: string[]
} {
  let score = 0
  const recommendations: string[] = []

  // Investment experience scoring
  const experienceScores = {
    'NONE': 20,
    'BASIC': 15,
    'INTERMEDIATE': 10,
    'ADVANCED': 5
  }
  score += experienceScores[riskAssessment.investmentExperience]

  // Risk capacity scoring
  const capacityScores = {
    'VERY_LOW': 5,
    'LOW': 10,
    'MODERATE': 15,
    'HIGH': 20,
    'VERY_HIGH': 25
  }
  score += capacityScores[riskAssessment.riskCapacity]

  // Time horizon scoring (longer = lower risk)
  const horizonScores = {
    'LESS_THAN_1_YEAR': 25,
    '1_3_YEARS': 20,
    '3_5_YEARS': 15,
    '5_10_YEARS': 10,
    'MORE_THAN_10_YEARS': 5
  }
  score += horizonScores[riskAssessment.investmentTimeHorizon]

  // Emergency fund scoring
  const emergencyScores = {
    'NONE': 25,
    'LESS_THAN_3_MONTHS': 20,
    '3_6_MONTHS': 10,
    '6_12_MONTHS': 5,
    'MORE_THAN_12_MONTHS': 0
  }
  score += emergencyScores[riskAssessment.emergencyFund]

  // Income stability scoring
  const stabilityScores = {
    'VERY_STABLE': 0,
    'STABLE': 5,
    'MODERATE': 10,
    'UNSTABLE': 15,
    'VERY_UNSTABLE': 20
  }
  score += stabilityScores[riskAssessment.incomeStability]

  // Age adjustment
  const age = new Date().getFullYear() - new Date(personalInfo.personalInfo.dateOfBirth).getFullYear()
  if (age < 25) score += 10
  else if (age < 35) score += 5
  else if (age > 65) score += 10

  // Cap score at 100
  score = Math.min(score, 100)

  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH'
  if (score <= 25) riskLevel = 'LOW'
  else if (score <= 50) riskLevel = 'MEDIUM'
  else if (score <= 75) riskLevel = 'HIGH'
  else riskLevel = 'VERY_HIGH'

  // Generate recommendations
  if (score > 75) {
    recommendations.push('Consider conservative investment strategies')
    recommendations.push('Focus on capital preservation over growth')
    recommendations.push('Regular portfolio reviews recommended')
  } else if (score > 50) {
    recommendations.push('Moderate diversification strategy recommended')
    recommendations.push('Balanced approach between growth and stability')
  } else {
    recommendations.push('Aggressive growth strategy suitable')
    recommendations.push('Higher risk tolerance supports growth investments')
  }

  if (riskAssessment.emergencyFund === 'NONE' || riskAssessment.emergencyFund === 'LESS_THAN_3_MONTHS') {
    recommendations.push('Build emergency fund before aggressive investing')
  }

  return {
    riskScore: score,
    riskLevel,
    recommendations
  }
}