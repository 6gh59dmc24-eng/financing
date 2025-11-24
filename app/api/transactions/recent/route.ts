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

    // Mock recent transactions data
    const mockData = [
      {
        id: '1',
        type: 'BUY',
        asset: 'AAPL',
        amount: 10,
        value: 1750.00,
        date: '2024-11-23T10:30:00Z',
        status: 'COMPLETED'
      },
      {
        id: '2',
        type: 'SELL',
        asset: 'TSLA',
        amount: 5,
        value: 2800.00,
        date: '2024-11-22T14:15:00Z',
        status: 'COMPLETED'
      },
      {
        id: '3',
        type: 'DIVIDEND',
        asset: 'MSFT',
        amount: 0,
        value: 45.50,
        date: '2024-11-22T09:00:00Z',
        status: 'COMPLETED'
      },
      {
        id: '4',
        type: 'BUY',
        asset: 'BTC',
        amount: 0.1,
        value: 6500.00,
        date: '2024-11-21T16:45:00Z',
        status: 'PENDING'
      }
    ]

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Recent transactions error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch recent transactions' },
      { status: 500 }
    )
  }
}