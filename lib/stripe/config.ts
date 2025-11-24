import Stripe from 'stripe'

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not defined in environment variables')
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  typescript: true,
})

export const STRIPE_CONFIG = {
  publishableKey: process.env.STRIPE_PUBLISHABLE_KEY!,
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
  currency: 'usd',
}

export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: 'Free',
    price: 0,
    features: [
      'Basic portfolio tracking',
      'Up to 2 accounts',
      'Email support',
      'Basic reports'
    ],
    limits: {
      portfolios: 1,
      accounts: 2,
      transactions: 100,
      apiCalls: 1000
    }
  },
  BASIC: {
    name: 'Basic',
    price: 29,
    features: [
      'Everything in Free',
      'Unlimited portfolios',
      'Up to 10 accounts',
      'Crypto tracking',
      'Priority support',
      'Advanced reports'
    ],
    limits: {
      portfolios: -1, // unlimited
      accounts: 10,
      transactions: 10000,
      apiCalls: 10000
    }
  },
  PREMIUM: {
    name: 'Premium',
    price: 99,
    features: [
      'Everything in Basic',
      'NFT portfolio tracking',
      'Business credit applications',
      'Goal-based planning',
      'Estate planning tools',
      'Phone support'
    ],
    limits: {
      portfolios: -1,
      accounts: 50,
      transactions: -1,
      apiCalls: 50000
    }
  },
  PROFESSIONAL: {
    name: 'Professional',
    price: 299,
    features: [
      'Everything in Premium',
      'Unlimited accounts',
      'White-label options',
      'API access',
      'Dedicated account manager',
      'Custom integrations'
    ],
    limits: {
      portfolios: -1,
      accounts: -1,
      transactions: -1,
      apiCalls: -1
    }
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 999,
    features: [
      'Everything in Professional',
      'Custom pricing',
      'SLA guarantees',
      '24/7 phone support',
      'On-premise deployment',
      'Custom feature development'
    ],
    limits: {
      portfolios: -1,
      accounts: -1,
      transactions: -1,
      apiCalls: -1
    }
  }
}

export type SubscriptionPlanKey = keyof typeof SUBSCRIPTION_PLANS