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

    // Mock asset allocation data
    const mockData = [
      { type: 'Stocks', value: 75000, percentage: 60.0, color: '#3B82F6' },
      { type: 'Bonds', value: 25000, percentage: 20.0, color: '#10B981' },
      { type: 'Crypto', value: 12500, percentage: 10.0, color: '#F59E0B' },
      { type: 'Real Estate', value: 12500, percentage: 10.0, color: '#8B5CF6' }
    ]

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Asset allocation error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch asset allocation' },
      { status: 500 }
    )
  }
}