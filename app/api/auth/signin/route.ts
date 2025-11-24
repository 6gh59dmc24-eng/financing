import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db/prisma'
import { authenticateUser, validateEmail, checkRateLimit, checkAccountLockout, recordFailedAttempt, resetAccountLockout, generateAccessToken, generateRefreshToken, generateSessionData } from '@/lib/auth/utils'
import { createApiResponse, createErrorResponse } from '@/lib/utils'

const signinSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validation = signinSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        createErrorResponse('Invalid input data', 'VALIDATION_ERROR', validation.error.format()),
        { status: 400 }
      )
    }

    const { email, password } = validation.data

    // Rate limiting check
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown'
    if (!checkRateLimit(`signin:${clientIP}`)) {
      return NextResponse.json(
        createErrorResponse('Too many login attempts. Please try again later.'),
        { status: 429 }
      )
    }

    // Check account lockout status
    const lockoutStatus = checkAccountLockout(email)
    if (lockoutStatus.isLocked) {
      return NextResponse.json(
        createErrorResponse(
          `Account is temporarily locked. Try again at ${new Date(lockoutStatus.lockedUntil!).toLocaleTimeString()}`,
          'ACCOUNT_LOCKED',
          { lockedUntil: lockoutStatus.lockedUntil }
        ),
        { status: 423 }
      )
    }

    // Validate email format
    if (!validateEmail(email)) {
      recordFailedAttempt(email)
      return NextResponse.json(
        createErrorResponse('Invalid email address'),
        { status: 400 }
      )
    }

    // Authenticate user
    const user = await authenticateUser(email, password)

    if (!user) {
      recordFailedAttempt(email)
      const updatedLockoutStatus = checkAccountLockout(email)
      
      return NextResponse.json(
        createErrorResponse(
          'Invalid email or password',
          'INVALID_CREDENTIALS',
          { remainingAttempts: updatedLockoutStatus.remainingAttempts }
        ),
        { status: 401 }
      )
    }

    // Check if user is active
    if (!user.isActive) {
      return NextResponse.json(
        createErrorResponse('Account is deactivated. Please contact support.'),
        { status: 403 }
      )
    }

    // Check KYC status for additional security
    if (user.kycStatus === 'REJECTED') {
      return NextResponse.json(
        createErrorResponse('Account verification was rejected. Please contact support.'),
        { status: 403 }
      )
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id)
    const refreshToken = generateRefreshToken(user.id)

    // Reset account lockout on successful login
    resetAccountLockout(email)

    // Update last login time
    await prisma.user.update({
      where: { id: user.id },
      data: { updatedAt: new Date() },
    })

    // Log successful login for audit purposes
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'USER_SIGNIN',
        resource: 'users',
        resourceId: user.id,
        newValues: {
          email: user.email,
          lastLoginAt: new Date(),
        },
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    // Generate session data
    const sessionData = generateSessionData(user)

    // Set secure HTTP-only cookies for tokens
    const response = NextResponse.json(
      createApiResponse(
        {
          user: sessionData,
          message: 'Signed in successfully',
        },
        true,
        'Authentication successful'
      ),
      { status: 200 }
    )

    // Set access token cookie (15 minutes)
    response.cookies.set('access-token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60, // 15 minutes
      path: '/',
    })

    // Set refresh token cookie (7 days)
    response.cookies.set('refresh-token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    return response

  } catch (error) {
    console.error('Signin error:', error)
    return NextResponse.json(
      createErrorResponse('Internal server error', 'INTERNAL_ERROR'),
      { status: 500 }
    )
  }
}

// GET endpoint to check if user is already signed in
export async function GET(request: NextRequest) {
  try {
    const accessToken = request.cookies.get('access-token')?.value

    if (!accessToken) {
      return NextResponse.json(
        createErrorResponse('No authentication token found'),
        { status: 401 }
      )
    }

    // In a real implementation, you would verify the token and fetch the user
    // For now, we'll return a success response indicating the token exists
    return NextResponse.json(
      createApiResponse({
        authenticated: true,
        message: 'User is authenticated',
      })
    )

  } catch (error) {
    console.error('Auth check error:', error)
    return NextResponse.json(
      createErrorResponse('Authentication check failed'),
      { status: 401 }
    )
  }
}