import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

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

    // Get user's latest KYC application
    const latestKyc = await prisma.kycapplication.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })

    // Get document counts
    const documentStats = await prisma.complianceDocument.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true }
    })

    const verifiedDocuments = documentStats.find((d: { status: string }) => d.status === 'VERIFIED')?._count.status || 0
    const requiredDocuments = 3 // Minimum required documents for KYC

    // Get user profile to determine type
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { userType: true, kycStatus: true }
    })

    const responseData = {
      status: user?.kycStatus || 'NOT_STARTED',
      verifiedDocuments,
      requiredDocuments,
      applicationType: latestKyc?.applicationType || user?.userType,
      submittedAt: latestKyc?.submittedAt
    }

    return NextResponse.json(responseData)

  } catch (error) {
    console.error('KYC status error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch KYC status' },
      { status: 500 }
    )
  }
}