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

    // Mock business metrics data
    const mockData = {
      monthlyRevenue: 175000,
      revenueChange: 15000,
      revenueChangePercent: 9.4,
      cashFlow: 45000,
      activeLoans: 2,
      totalDebt: 150000
    }

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Business metrics error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch business metrics' },
      { status: 500 }
    )
  }
}