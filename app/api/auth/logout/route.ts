import { NextRequest, NextResponse } from 'next/server'
import { createApiResponse, createErrorResponse } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown'
    
    // Create response
    const response = NextResponse.json(
      createApiResponse(
        {
          message: 'Logged out successfully',
        },
        true,
        'Logout successful'
      ),
      { status: 200 }
    )

    // Clear authentication cookies
    response.cookies.set('access-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/',
    })

    response.cookies.set('refresh-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/',
    })

    // In a real implementation, you would also:
    // 1. Extract user ID from the access token
    // 2. Log the logout event for audit purposes
    // 3. Optionally invalidate the refresh token in database

    return response

  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      createErrorResponse('Internal server error', 'INTERNAL_ERROR'),
      { status: 500 }
    )
  }
}