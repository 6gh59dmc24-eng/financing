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

    // Fetch user profile from database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        businessName: true,
        userType: true,
        kycStatus: true,
        phone: true,
        address: true,
        riskProfile: true,
        createdAt: true,
        updatedAt: true,
        emailVerified: true,
        businessType: true,
        ein: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Get KYC application info if available
    const latestKyc = await prisma.kycapplication.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        applicationType: true
      }
    })

    // Get document counts for KYC progress
    const documentStats = await prisma.complianceDocument.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true }
    })

    const verifiedDocuments = documentStats.find((d: { status: string }) => d.status === 'VERIFIED')?._count.status || 0
    const totalDocuments = documentStats.reduce((sum: number, d: { _count: { status: number } }) => sum + d._count.status, 0)
    const requiredDocuments = user.userType === 'INDIVIDUAL' ? 3 : 4

    const responseData = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      businessName: user.businessName,
      userType: user.userType,
      kycStatus: user.kycStatus,
      phone: user.phone,
      address: user.address,
      riskProfile: user.riskProfile,
      businessType: user.businessType,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      kycApplication: latestKyc ? {
        id: latestKyc.id,
        status: latestKyc.status,
        submittedAt: latestKyc.submittedAt,
        applicationType: latestKyc.applicationType
      } : null,
      kycProgress: {
        verifiedDocuments,
        totalDocuments,
        requiredDocuments,
        completionPercent: Math.round((verifiedDocuments / requiredDocuments) * 100)
      }
    }

    return NextResponse.json(responseData)

  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user profile' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { firstName, lastName, phone, address, businessType } = body

    // Validate input
    const updateData: Record<string, unknown> = {}
    
    if (firstName !== undefined) updateData.firstName = firstName
    if (lastName !== undefined) updateData.lastName = lastName
    if (phone !== undefined) updateData.phone = phone
    if (address !== undefined) updateData.address = address
    if (businessType !== undefined) updateData.businessType = businessType

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...updateData,
        updatedAt: new Date()
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        businessName: true,
        userType: true,
        phone: true,
        address: true,
        riskProfile: true,
        businessType: true,
        updatedAt: true
      }
    })

    // Log audit trail
    await prisma.complianceAudit.create({
      data: {
        userId: session.user.id,
        action: 'PROFILE_UPDATED',
        entityType: 'USER',
        entityId: session.user.id,
        result: 'SUCCESS',
        metadata: {
          updatedFields: Object.keys(updateData)
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedUser
    })

  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { error: 'Failed to update user profile' },
      { status: 500 }
    )
  }
}