// Utility functions for Wealth Management & Business Credit Platform

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Currency formatting utilities
export function formatCurrency(
  amount: number,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount)
}

export function formatPercentage(
  value: number,
  decimals: number = 2,
  locale: string = 'en-US'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100)
}

// Date utilities
export function formatDate(
  date: Date | string,
  locale: string = 'en-US',
  options?: Intl.DateTimeFormatOptions
): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  })
}

export function timeAgo(date: Date | string): string {
  const now = new Date()
  const past = typeof date === 'string' ? new Date(date) : date
  const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)}mo ago`
  return `${Math.floor(diffInSeconds / 31536000)}y ago`
}

// Number formatting utilities
export function formatNumber(
  value: number,
  locale: string = 'en-US',
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function abbreviateNumber(value: number): string {
  if (value === 0) return '0'
  
  const units = ['', 'K', 'M', 'B', 'T']
  let unitIndex = 0
  
  while (value >= 1000 && unitIndex < units.length - 1) {
    value /= 1000
    unitIndex++
  }
  
  const decimals = value < 10 ? 2 : value < 100 ? 1 : 0
  return `${value.toFixed(decimals)}${units[unitIndex]}`
}

// Validation utilities
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10
}

export function isValidSSN(ssn: string): boolean {
  const ssnRegex = /^\d{3}-?\d{2}-?\d{4}$/
  return ssnRegex.test(ssn)
}

export function isValidEIN(ein: string): boolean {
  const einRegex = /^\d{2}-?\d{7}$/
  return einRegex.test(ein)
}

// Crypto utilities
export function shortenAddress(address: string, chars: number = 4): string {
  if (!address) return ''
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`
}

export function isValidCryptoAddress(address: string, type: string = 'ethereum'): boolean {
  if (type === 'ethereum') {
    return /^0x[a-fA-F0-9]{40}$/.test(address)
  }
  // Add more crypto address validation as needed
  return false
}

// Array utilities
export function groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const group = String(item[key])
    groups[group] = groups[group] || []
    groups[group].push(item)
    return groups
  }, {} as Record<string, T[]>)
}

export function sortBy<T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = a[key]
    const bVal = b[key]
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1
    if (aVal > bVal) return direction === 'asc' ? 1 : -1
    return 0
  })
}

// Risk calculation utilities
export function calculatePortfolioRisk(holdings: Array<{
  percentage: number
  assetType: string
}>): {
  overallRisk: number
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH'
  recommendations: string[]
} {
  const assetRiskScores = {
    CASH: 1,
    BOND: 2,
    STOCK: 4,
    ETF: 3,
    MUTUAL_FUND: 3,
    CRYPTO: 6,
    NFT: 7,
    COMMODITY: 5,
    REAL_ESTATE: 4,
  }
  
  let weightedRisk = 0
  const recommendations: string[] = []
  
  holdings.forEach(holding => {
    const riskScore = assetRiskScores[holding.assetType as keyof typeof assetRiskScores] || 4
    weightedRisk += (riskScore * holding.percentage) / 100
  })
  
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH'
  if (weightedRisk <= 2) riskLevel = 'LOW'
  else if (weightedRisk <= 3.5) riskLevel = 'MEDIUM'
  else if (weightedRisk <= 5) riskLevel = 'HIGH'
  else riskLevel = 'VERY_HIGH'
  
  // Generate recommendations based on risk level
  if (riskLevel === 'HIGH' || riskLevel === 'VERY_HIGH') {
    recommendations.push('Consider rebalancing to include more stable assets')
    recommendations.push('Review your risk tolerance and investment horizon')
  }
  
  if (weightedRisk > 4) {
    recommendations.push('Cryptocurrency and NFT allocation is high - consider diversification')
  }
  
  return {
    overallRisk: Math.round(weightedRisk * 100) / 100,
    riskLevel,
    recommendations,
  }
}

// Business credit scoring (simplified version)
export function calculateCreditScore(factors: {
  yearsInBusiness: number
  annualRevenue: number
  employeeCount: number
  paymentHistory?: number
  debtToIncome?: number
}): {
  score: number
  rating: 'POOR' | 'FAIR' | 'GOOD' | 'EXCELLENT'
  recommendations: string[]
} {
  let score = 300 // Base score
  
  // Years in business (max 150 points)
  score += Math.min(factors.yearsInBusiness * 15, 150)
  
  // Annual revenue (max 200 points)
  if (factors.annualRevenue) {
    if (factors.annualRevenue >= 1000000) score += 200
    else if (factors.annualRevenue >= 500000) score += 150
    else if (factors.annualRevenue >= 100000) score += 100
    else if (factors.annualRevenue >= 50000) score += 50
  }
  
  // Employee count (max 100 points)
  if (factors.employeeCount >= 50) score += 100
  else if (factors.employeeCount >= 20) score += 75
  else if (factors.employeeCount >= 10) score += 50
  else if (factors.employeeCount >= 5) score += 25
  
  // Payment history (max 150 points)
  if (factors.paymentHistory !== undefined) {
    score += factors.paymentHistory * 1.5
  }
  
  // Cap at 850
  score = Math.min(score, 850)
  
  let rating: 'POOR' | 'FAIR' | 'GOOD' | 'EXCELLENT'
  if (score < 580) rating = 'POOR'
  else if (score < 670) rating = 'FAIR'
  else if (score < 740) rating = 'GOOD'
  else rating = 'EXCELLENT'
  
  const recommendations: string[] = []
  
  if (factors.yearsInBusiness < 2) {
    recommendations.push('Build more business history to improve creditworthiness')
  }
  
  if (factors.annualRevenue < 100000) {
    recommendations.push('Focus on revenue growth to qualify for better rates')
  }
  
  if (factors.employeeCount < 5) {
    recommendations.push('Consider hiring employees or expanding operations')
  }
  
  return { score: Math.round(score), rating, recommendations }
}

// Error handling utilities
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return 'An unknown error occurred'
}

// API response utilities
export function createApiResponse<T>(
  data: T,
  success: boolean = true,
  message?: string
) {
  return {
    success,
    data,
    message,
    timestamp: new Date().toISOString(),
  }
}

export function createErrorResponse(
  error: string,
  code?: string,
  details?: Record<string, unknown>
) {
  return {
    success: false,
    error: {
      message: error,
      code,
      details,
    },
    timestamp: new Date().toISOString(),
  }
}