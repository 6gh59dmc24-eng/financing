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

    // Mock loan applications data
    const mockData = [
      {
        id: '1',
        type: 'SBA_LOAN',
        amount: 250000,
        status: 'PENDING',
        submittedDate: '2024-11-20T10:00:00Z',
        expectedFunding: '2024-12-01T00:00:00Z'
      },
      {
        id: '2',
        type: 'LINE_OF_CREDIT',
        amount: 100000,
        status: 'APPROVED',
        submittedDate: '2024-11-15T14:30:00Z',
        expectedFunding: '2024-11-25T00:00:00Z'
      },
      {
        id: '3',
        type: 'INVOICE_FACTORING',
        amount: 50000,
        status: 'FUNDED',
        submittedDate: '2024-11-10T09:15:00Z'
      }
    ]

    return NextResponse.json(mockData)

  } catch (error) {
    console.error('Loan applications error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch loan applications' },
      { status: 500 }
    )
  }
}