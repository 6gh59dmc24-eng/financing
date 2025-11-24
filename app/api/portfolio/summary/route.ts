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

    // Mock portfolio data - in production, this would fetch from database
    const mockData = {
      totalValue: 125000,
      dayChange: 1250,
      dayChangePercent: 1.01,
      investedAmount: 100000,
      totalReturn: 25000,
      totalReturnPercent: 25.0
    }

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Portfolio summary error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch portfolio summary' },
      { status: 500 }
    )
  }
}