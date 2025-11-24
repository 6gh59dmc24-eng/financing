import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db/prisma'
import { createUser, validateEmail, validatePassword, validatePhone, checkRateLimit, recordFailedAttempt, resetAccountLockout } from '@/lib/auth/utils'
import { generateEmailVerificationToken } from '@/lib/auth/utils'
import { createApiResponse, createErrorResponse } from '@/lib/utils'

const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  phone: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validation = signupSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        createErrorResponse('Invalid input data', 'VALIDATION_ERROR', validation.error.format()),
        { status: 400 }
      )
    }

    const { email, password, name, phone } = validation.data

    // Rate limiting check
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown'
    if (!checkRateLimit(`signup:${clientIP}`)) {
      return NextResponse.json(
        createErrorResponse('Too many signup attempts. Please try again later.'),
        { status: 429 }
      )
    }

    // Validate email format
    if (!validateEmail(email)) {
      return NextResponse.json(
        createErrorResponse('Invalid email address'),
        { status: 400 }
      )
    }

    // Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        createErrorResponse('Password does not meet requirements', 'WEAK_PASSWORD', passwordValidation),
        { status: 400 }
      )
    }

    // Validate phone if provided
    if (phone && !validatePhone(phone)) {
      return NextResponse.json(
        createErrorResponse('Invalid phone number'),
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    })

    if (existingUser) {
      return NextResponse.json(
        createErrorResponse('User with this email already exists'),
        { status: 409 }
      )
    }

    // Create new user
    const newUser = await createUser({
      email,
      password,
      name,
      phone,
    })

    // Generate email verification token
    const verificationToken = generateEmailVerificationToken(newUser.id)

    // In a real implementation, you would send this token via email
    // For now, we'll just return it in the response for testing purposes
    // await sendVerificationEmail(email, verificationToken)

    // Log the user creation for audit purposes
    await prisma.auditLog.create({
      data: {
        userId: newUser.id,
        action: 'USER_SIGNUP',
        resource: 'users',
        resourceId: newUser.id,
        newValues: {
          email: newUser.email,
          name: newUser.name,
          createdAt: newUser.createdAt,
        },
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    // Reset account lockout for successful signup
    resetAccountLockout(email)

    // Return success response (without sensitive data)
    const userResponse = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      kycStatus: newUser.kycStatus,
      riskProfile: newUser.riskProfile,
      createdAt: newUser.createdAt,
    }

    return NextResponse.json(
      createApiResponse(
        {
          user: userResponse,
          message: 'Account created successfully. Please check your email to verify your account.',
          // Include verification token for testing (remove in production)
          verificationToken,
        },
        true,
        'Account created successfully'
      ),
      { status: 201 }
    )

  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json(
      createErrorResponse('Internal server error', 'INTERNAL_ERROR'),
      { status: 500 }
    )
  }
}

// GET endpoint to check email availability
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json(
        createErrorResponse('Email parameter is required'),
        { status: 400 }
      )
    }

    if (!validateEmail(email)) {
      return NextResponse.json(
        createErrorResponse('Invalid email address'),
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    })

    return NextResponse.json(
      createApiResponse({
        available: !existingUser,
        email,
      })
    )

  } catch (error) {
    console.error('Email availability check error:', error)
    return NextResponse.json(
      createErrorResponse('Internal server error', 'INTERNAL_ERROR'),
      { status: 500 }
    )
  }
}