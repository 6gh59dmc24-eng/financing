// Core Types for Wealth Management & Business Credit Platform

// User & Authentication Types
export interface UserProfile {
  id: string;
  email: string;
  name?: string;
  image?: string;
  phone?: string;
  dateOfBirth?: Date;
  kycStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  riskProfile: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE' | 'VERY_AGGRESSIVE';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Portfolio Types
export interface PortfolioData {
  id: string;
  name: string;
  portfolioType: 'INDIVIDUAL' | 'JOINT' | 'TRUST' | 'IRA' | 'ROTH_IRA' | 'FOUR01K' | 'BUSINESS';
  riskLevel: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE' | 'VERY_AGGRESSIVE';
  totalValue: number;
  autoRebalance: boolean;
  holdings: Holding[];
  goals: PortfolioGoal[];
  performance: PortfolioPerformance;
}

export interface Holding {
  id: string;
  assetType: AssetType;
  assetId: string;
  assetName: string;
  quantity: number;
  averagePrice: number;
  currentPrice?: number;
  totalValue: number;
  unrealizedGain: number;
  percentage: number;
  purchaseDate?: Date;
  metadata?: AssetMetadata;
}

export interface AssetMetadata {
  symbol?: string;
  name: string;
  description?: string;
  contractAddress?: string;
  blockchain?: string;
  tokenStandard?: string;
  metadataUrl?: string;
  image?: string;
  attributes?: NFTAttribute[];
}

export interface NFTAttribute {
  trait_type: string;
  value: string | number;
}

export type AssetType = 
  | 'STOCK' 
  | 'ETF' 
  | 'MUTUAL_FUND' 
  | 'BOND' 
  | 'CRYPTO' 
  | 'NFT' 
  | 'COMMODITY' 
  | 'REAL_ESTATE' 
  | 'CASH';

// Crypto Types
export interface CryptoHolding extends Holding {
  assetType: 'CRYPTO';
  blockchain: string;
  walletAddress?: string;
  stakingRewards?: StakingRewards;
  yieldFarming?: YieldFarming;
}

export interface StakingRewards {
  stakedAmount: number;
  rewardRate: number;
  nextRewardDate: Date;
  totalRewards: number;
}

export interface YieldFarming {
  protocol: string;
  apy: number;
  tvl: number;
  positions: FarmingPosition[];
}

export interface FarmingPosition {
  token0: string;
  token1: string;
  lpTokens: number;
  value: number;
}

// NFT Types
export interface NFTHolding extends Holding {
  assetType: 'NFT';
  collection: NFTCollection;
  rarity?: number;
  utility?: NFTUtility;
}

export interface NFTCollection {
  contractAddress: string;
  name: string;
  description: string;
  image: string;
  floorPrice: number;
  totalSupply: number;
  blockchain: string;
  openseaUrl?: string;
  rarity?: number; // Global ranking
}

export interface NFTUtility {
  stakingRewards?: number;
  governance?: boolean;
  access?: string[];
  passiveIncome?: number;
}

// Business Credit Types
export interface BusinessProfile {
  id: string;
  businessName: string;
  businessType: 'LLC' | 'CORP' | 'SOLE_PROPRIETORSHIP' | 'PARTNERSHIP' | 'NON_PROFIT';
  ein?: string;
  businessAddress: Address;
  businessPhone?: string;
  businessEmail?: string;
  website?: string;
  yearsInBusiness: number;
  annualRevenue?: number;
  employeeCount?: number;
  industry: string;
  creditScore?: number;
  isVerified: boolean;
  bankAccounts: BusinessBankAccount[];
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface BusinessBankAccount {
  id: string;
  institutionName: string;
  accountType: 'CHECKING' | 'SAVINGS' | 'MONEY_MARKET';
  balance: number;
  lastSync: Date;
  plaidAccountId?: string;
}

// Credit Application Types
export interface CreditApplication {
  id: string;
  applicationType: CreditType;
  requestedAmount: number;
  approvedAmount?: number;
  interestRate?: number;
  term?: number; // months
  status: ApplicationStatus;
  purpose?: string;
  collateral?: string;
  personalGuarantee: boolean;
  documents: Document[];
  timeline: ApplicationTimeline;
}

export interface Document {
  id: string;
  name: string;
  type: DocumentType;
  url: string;
  uploadDate: Date;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface ApplicationTimeline {
  submitted: Date;
  underReview?: Date;
  decision?: Date;
  funded?: Date;
  completed?: Date;
}

export type CreditType = 
  | 'SBA_LOAN'
  | 'LINE_OF_CREDIT'
  | 'INVOICE_FACTORING'
  | 'EQUIPMENT_FINANCING'
  | 'WORKING_CAPITAL'
  | 'BUSINESS_CREDIT_CARD'
  | 'MERCHANT_CASH_ADVANCE'
  | 'REVENUE_BASED_FINANCING';

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'FUNDED'
  | 'PAID_OFF'
  | 'DEFAULTED';

// Payment Types
export interface Payment {
  id: string;
  creditApplicationId: string;
  amount: number;
  dueDate: Date;
  paidDate?: Date;
  status: PaymentStatus;
  principalAmount: number;
  interestAmount: number;
  remainingBalance: number;
  stripePaymentIntentId?: string;
}

export type PaymentStatus = 'PENDING' | 'PAID' | 'LATE' | 'PARTIAL' | 'DEFAULTED';

// Transaction Types
export interface Transaction {
  id: string;
  transactionType: TransactionType;
  assetType: AssetType;
  assetId?: string;
  assetName?: string;
  quantity: number;
  price: number;
  totalAmount: number;
  fees: number;
  netAmount: number;
  description?: string;
  transactionDate: Date;
  status: TransactionStatus;
  metadata?: TransactionMetadata;
}

export type TransactionType =
  | 'BUY'
  | 'SELL'
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'TRANSFER'
  | 'DIVIDEND'
  | 'INTEREST'
  | 'FEE'
  | 'REBALANCE'
  | 'AUTO_INVESTMENT';

export type TransactionStatus = 'PENDING' | 'EXECUTED' | 'FAILED' | 'CANCELLED';

export interface TransactionMetadata {
  orderId?: string;
  exchangeId?: string;
  walletAddress?: string;
  txHash?: string;
  blockNumber?: number;
  gasUsed?: number;
  gasPrice?: number;
}

// Subscription Types
export interface Subscription {
  id: string;
  planType: SubscriptionPlan;
  status: SubscriptionStatus;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  trialEnd?: Date;
  stripeSubscriptionId?: string;
  features: SubscriptionFeature[];
}

export interface SubscriptionFeature {
  name: string;
  included: boolean;
  limit?: number;
  used?: number;
}

export type SubscriptionPlan = 'FREE' | 'BASIC' | 'PREMIUM' | 'PROFESSIONAL' | 'ENTERPRISE';

export type SubscriptionStatus = 
  | 'ACTIVE'
  | 'CANCELLED'
  | 'PAST_DUE'
  | 'UNPAID'
  | 'INCOMPLETE';

// Goal Planning Types
export interface PortfolioGoal {
  id: string;
  name: string;
  description?: string;
  goalType: GoalType;
  targetAmount: number;
  targetDate: Date;
  currentAmount: number;
  progress: number; // percentage
  priority: GoalPriority;
  isActive: boolean;
}

export type GoalType =
  | 'RETIREMENT'
  | 'HOME_PURCHASE'
  | 'EDUCATION'
  | 'EMERGENCY_FUND'
  | 'BUSINESS_INVESTMENT'
  | 'WEALTH_TRANSFER'
  | 'CUSTOM';

export type GoalPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

// Risk Assessment Types
export interface RiskAssessment {
  id: string;
  userId: string;
  riskScore: number; // 0-100
  riskProfile: RiskProfile;
  questions: RiskQuestion[];
  answers: RiskAnswer[];
  assessmentDate: Date;
  recommendations: RiskRecommendation[];
}

export interface RiskQuestion {
  id: string;
  question: string;
  category: RiskCategory;
  weight: number;
  options: RiskOption[];
}

export interface RiskOption {
  value: string;
  label: string;
  riskPoints: number;
}

export interface RiskAnswer {
  questionId: string;
  selectedOption: string;
  riskPoints: number;
}

export interface RiskRecommendation {
  category: string;
  recommendation: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  actionItems: string[];
}

export type RiskProfile = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE' | 'VERY_AGGRESSIVE';
export type RiskCategory = 'TIME_HORIZON' | 'LIQUIDITY_NEEDS' | 'INVESTMENT_EXPERIENCE' | 'VOLATILITY_TOLERANCE';

// Analytics Types
export interface PortfolioPerformance {
  totalReturn: number;
  totalReturnPercent: number;
  annualizedReturn: number;
  sharpeRatio: number;
  maxDrawdown: number;
  volatility: number;
  beta: number;
  alpha: number;
  timeWeightedReturn: number;
  moneyWeightedReturn: number;
  benchmarkComparison: BenchmarkComparison;
  monthlyReturns: MonthlyReturn[];
}

export interface BenchmarkComparison {
  benchmarkName: string;
  portfolioReturn: number;
  benchmarkReturn: number;
  outperformance: number;
  trackingError: number;
  informationRatio: number;
}

export interface MonthlyReturn {
  month: string;
  portfolioReturn: number;
  benchmarkReturn: number;
}

// Compliance Types
export interface ComplianceRecord {
  id: string;
  userId: string;
  recordType: ComplianceType;
  status: ComplianceStatus;
  description: string;
  documents: Document[];
  verifiedBy?: string;
  verifiedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
}

export type ComplianceType = 'KYC' | 'AML' | 'TAX_REPORTING' | 'SEC_FILING' | 'GDPR';
export type ComplianceStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  priority: NotificationPriority;
  metadata?: NotificationMetadata;
  createdAt: Date;
}

export interface NotificationMetadata {
  actionUrl?: string;
  actionText?: string;
  entityType?: string;
  entityId?: string;
  alertConditions?: AlertCondition[];
}

export interface AlertCondition {
  metric: string;
  operator: 'GREATER_THAN' | 'LESS_THAN' | 'EQUALS' | 'PERCENT_CHANGE';
  threshold: number;
  timeframe: string;
}

export type NotificationType =
  | 'PAYMENT_DUE'
  | 'PAYMENT_RECEIVED'
  | 'PORTFOLIO_UPDATE'
  | 'MARKET_ALERT'
  | 'SYSTEM_MAINTENANCE'
  | 'SECURITY_ALERT'
  | 'KYC_UPDATE'
  | 'CREDIT_APPLICATION_UPDATE';

export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ApiMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiMeta {
  pagination?: PaginationInfo;
  total?: number;
  page?: number;
  limit?: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Webhook Types
export interface WebhookEvent {
  id: string;
  type: WebhookEventType;
  data: unknown;
  signature: string;
  timestamp: Date;
  processed: boolean;
}

export type WebhookEventType =
  | 'STRIPE_PAYMENT_SUCCEEDED'
  | 'STRIPE_SUBSCRIPTION_UPDATED'
  | 'PLAID_TRANSACTION_SYNC'
  | 'COINBASE_WEBHOOK'
  | 'OPENSEA_SALE';

// Chart Data Types
export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string;
  borderColor?: string;
  fill?: boolean;
}