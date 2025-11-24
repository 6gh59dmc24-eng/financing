import bcrypt from 'bcryptjs'
import { sign, verify, JwtPayload } from 'jsonwebtoken'
import { prisma } from '../db/prisma'

// Use any for JWT payload since it can vary
interface TokenPayload extends JwtPayload {
  userId: string
  type?: string
}

// Simple User type for now
interface SimpleUser {
  id: string
  email: string
  password?: string
  name?: string
  phone?: string
  kycStatus: string
  riskProfile: string
  isActive: boolean
  createdAt: Date
}

// Password utilities
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

// JWT token utilities
export function generateAccessToken(userId: string): string {
  return sign(
    { userId },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '15m' }
  )
}

export function generateRefreshToken(userId: string): string {
  return sign(
    { userId, type: 'refresh' },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '7d' }
  )
}

export function generateEmailVerificationToken(userId: string): string {
  return sign(
    { userId, type: 'email_verification' },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '24h' }
  )
}

export function generatePasswordResetToken(userId: string): string {
  return sign(
    { userId, type: 'password_reset' },
    process.env.NEXTAUTH_SECRET!,
    { expiresIn: '1h' }
  )
}

export function verifyToken(token: string): { userId: string; type: string } | null {
  try {
    const decoded = verify(token, process.env.NEXTAUTH_SECRET!) as TokenPayload
    return {
      userId: decoded.userId,
      type: decoded.type || 'access'
    }
  } catch (error) {
    return null
  }
}

// User validation utilities
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePassword(password: string): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long')
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number')
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

export function validatePhone(phone: string): boolean {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10
}

export function validateSSN(ssn: string): boolean {
  const ssnRegex = /^\d{3}-?\d{2}-?\d{4}$/
  return ssnRegex.test(ssn)
}

// User creation utilities
export async function createUser(data: {
  email: string
  password: string
  name?: string
  phone?: string
}): Promise<SimpleUser> {
  const hashedPassword = await hashPassword(data.password)
  
  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      password: hashedPassword,
      name: data.name,
      phone: data.phone,
    },
  })
  
  return user as SimpleUser
}

// User authentication
export async function authenticateUser(email: string, password: string): Promise<SimpleUser | null> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() }
  })
  
  if (!user || !user.password) {
    return null
  }
  
  const isValidPassword = await verifyPassword(password, user.password)
  if (!isValidPassword) {
    return null
  }
  
  return user as SimpleUser
}

// Rate limiting utilities
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

export function checkRateLimit(
  identifier: string,
  limit: number = 5,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): boolean {
  const now = Date.now()
  const record = rateLimitMap.get(identifier)
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs })
    return true
  }
  
  if (record.count >= limit) {
    return false
  }
  
  record.count++
  return true
}

// Security utilities
export function generateSecureRandomString(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '')
}

export function validateKYCData(data: {
  name: string
  dateOfBirth: Date
  ssn: string
  address: {
    street: string
    city: string
    state: string
    zipCode: string
  }
}): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (!data.name || data.name.length < 2) {
    errors.push('Full name is required')
  }
  
  if (!data.dateOfBirth || data.dateOfBirth > new Date()) {
    errors.push('Valid date of birth is required')
  }
  
  if (!validateSSN(data.ssn)) {
    errors.push('Valid SSN is required')
  }
  
  if (!data.address.street || data.address.street.length < 5) {
    errors.push('Valid street address is required')
  }
  
  if (!data.address.city || data.address.city.length < 2) {
    errors.push('City is required')
  }
  
  if (!data.address.state || data.address.state.length !== 2) {
    errors.push('Valid state (2 letters) is required')
  }
  
  if (!data.address.zipCode || !/^\d{5}(-\d{4})?$/.test(data.address.zipCode)) {
    errors.push('Valid ZIP code is required')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

// Session utilities
export function generateSessionData(user: SimpleUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    kycStatus: user.kycStatus,
    riskProfile: user.riskProfile,
    isActive: user.isActive,
    createdAt: user.createdAt,
  }
}

// Account lockout utilities
const accountLockoutMap = new Map<string, { failedAttempts: number; lockedUntil: number | null }>()

export function checkAccountLockout(email: string): {
  isLocked: boolean
  lockedUntil: number | null
  remainingAttempts: number
} {
  const record = accountLockoutMap.get(email) || { failedAttempts: 0, lockedUntil: null }
  const now = Date.now()
  
  if (record.lockedUntil && now < record.lockedUntil) {
    return {
      isLocked: true,
      lockedUntil: record.lockedUntil,
      remainingAttempts: 0
    }
  }
  
  if (record.lockedUntil && now >= record.lockedUntil) {
    // Reset lockout
    accountLockoutMap.set(email, { failedAttempts: 0, lockedUntil: null })
  }
  
  return {
    isLocked: false,
    lockedUntil: null,
    remainingAttempts: Math.max(0, 5 - record.failedAttempts)
  }
}

export function recordFailedAttempt(email: string): void {
  const record = accountLockoutMap.get(email) || { failedAttempts: 0, lockedUntil: null }
  record.failedAttempts++
  
  // Lock account after 5 failed attempts for 30 minutes
  if (record.failedAttempts >= 5) {
    record.lockedUntil = Date.now() + (30 * 60 * 1000) // 30 minutes
  }
  
  accountLockoutMap.set(email, record)
}

export function resetAccountLockout(email: string): void {
  accountLockoutMap.set(email, { failedAttempts: 0, lockedUntil: null })
}