import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Mock credit summary data for business users
    const mockData = {
      totalCreditAvailable: 500000,
      totalCreditUsed: 150000,
      creditUtilizationPercent: 30.0,
      availableCredit: 350000
    }

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Credit summary error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch credit summary' },
      { status: 500 }
    )
  }
}