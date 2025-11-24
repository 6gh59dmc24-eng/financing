import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import {
  personalInfoSchema,
  addressSchema,
  businessInfoSchema,
  cryptoKycSchema,
  riskAssessmentSchema
} from '@/lib/kyc/validation'
import { AMlScreeningService } from '@/lib/kyc/document-handler'
import { prisma } from '@/lib/db/prisma'

// Define application data types
interface KYCApplicationData {
  personalInfo?: Record<string, unknown>
  address?: Record<string, unknown>
  businessInfo?: Record<string, unknown>
  cryptoInfo?: Record<string, unknown>
  riskAssessment?: Record<string, unknown>
  amlResults?: Record<string, unknown>
  missingDocuments?: string[]
  canProceed?: boolean
}

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { 
      personalInfo, 
      address, 
      businessInfo, 
      cryptoInfo, 
      riskAssessment,
      userType // 'INDIVIDUAL' | 'BUSINESS'
    } = body

    // Validate input based on user type
    if (userType === 'INDIVIDUAL') {
      // Validate individual information
      const personalInfoResult = personalInfoSchema.safeParse(personalInfo)
      if (!personalInfoResult.success) {
        return NextResponse.json({
          error: 'Invalid personal information',
          details: personalInfoResult.error.flatten()
        }, { status: 400 })
      }

      const addressResult = addressSchema.safeParse(address)
      if (!addressResult.success) {
        return NextResponse.json({
          error: 'Invalid address information',
          details: addressResult.error.flatten()
        }, { status: 400 })
      }

      if (cryptoInfo) {
        const cryptoResult = cryptoKycSchema.safeParse(cryptoInfo)
        if (!cryptoResult.success) {
          return NextResponse.json({
            error: 'Invalid cryptocurrency information',
            details: cryptoResult.error.flatten()
          }, { status: 400 })
        }
      }

    } else if (userType === 'BUSINESS') {
      // Validate business information
      const businessResult = businessInfoSchema.safeParse(businessInfo)
      if (!businessResult.success) {
        return NextResponse.json({
          error: 'Invalid business information',
          details: businessResult.error.flatten()
        }, { status: 400 })
      }

      const addressResult = addressSchema.safeParse(address)
      if (!addressResult.success) {
        return NextResponse.json({
          error: 'Invalid address information',
          details: addressResult.error.flatten()
        }, { status: 400 })
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid user type' },
        { status: 400 }
      )
    }

    // Validate risk assessment
    const riskResult = riskAssessmentSchema.safeParse(riskAssessment)
    if (!riskResult.success) {
      return NextResponse.json({
        error: 'Invalid risk assessment',
        details: riskResult.error.flatten()
      }, { status: 400 })
    }

    // Define proper types for AML screening
    interface IndividualAMLData {
      firstName: string
      lastName: string
      dateOfBirth?: string
      ssn?: string
      address?: {
        street: string
        city: string
        state: string
        zipCode: string
        country: string
      }
    }

    interface BusinessAMLData {
      businessName?: string
      ein?: string
      address?: {
        street: string
        city: string
        state: string
        zipCode: string
        country: string
      }
    }

    // Create AML screening data based on user type
    const amlIndividualData: IndividualAMLData = {
      firstName: personalInfo.firstName,
      lastName: personalInfo.lastName,
      dateOfBirth: personalInfo.dateOfBirth,
      ssn: personalInfo.ssn,
      address: address
    }

    const amlBusinessData: BusinessAMLData = {
      businessName: businessInfo.businessName,
      ein: businessInfo.ein,
      address: address
    }

    // Check if minimum required documents are uploaded
    const requiredDocs = userType === 'INDIVIDUAL'
      ? ['IDENTIFICATION', 'PROOF_OF_ADDRESS', 'PROOF_OF_INCOME']
      : ['BUSINESS_LICENSE', 'PROOF_OF_ADDRESS', 'TAX_RETURN']

    const userDocuments = await prisma.complianceDocument.findMany({
      where: {
        userId: session.user.id,
        status: 'VERIFIED'
      }
    })

    const uploadedDocTypes = userDocuments.map((doc: { documentType: string }) => doc.documentType)
    const missingDocs = requiredDocs.filter(doc => !uploadedDocTypes.includes(doc))

    // Update user profile with KYC information
    const userUpdateData: {
      kycStatus: string
      riskProfile: string
      updatedAt: Date
      firstName?: string
      lastName?: string
      dateOfBirth?: Date
      ssn?: string
      phone?: string
      address?: {
        street: string
        city: string
        state: string
        zipCode: string
        country: string
      }
      userType?: string
      businessName?: string
      ein?: string
      businessType?: string
      cryptoActivities?: {
        hasCryptoWallet: boolean
        walletAddresses: string[]
        cryptoIncome: number
        tradingFrequency: string
        cryptoSource: string
      }
    } = {
      kycStatus: 'PENDING_REVIEW',
      riskProfile: riskAssessment.riskLevel,
      updatedAt: new Date()
    }

    if (userType === 'INDIVIDUAL') {
      userUpdateData.firstName = personalInfo.firstName
      userUpdateData.lastName = personalInfo.lastName
      userUpdateData.dateOfBirth = new Date(personalInfo.dateOfBirth)
      userUpdateData.ssn = personalInfo.ssn
      userUpdateData.phone = personalInfo.phone
      userUpdateData.address = address
      userUpdateData.userType = 'INDIVIDUAL'
    } else {
      userUpdateData.businessName = businessInfo.businessName
      userUpdateData.ein = businessInfo.ein
      userUpdateData.businessType = businessInfo.businessType
      userUpdateData.address = address
      userUpdateData.userType = 'BUSINESS'
    }

    // Add crypto information if provided
    if (cryptoInfo && userType === 'INDIVIDUAL') {
      userUpdateData.cryptoActivities = {
        hasCryptoWallet: cryptoInfo.hasCryptoWallet,
        walletAddresses: cryptoInfo.walletAddresses || [],
        cryptoIncome: cryptoInfo.annualCryptoIncome,
        tradingFrequency: cryptoInfo.tradingFrequency,
        cryptoSource: cryptoInfo.sourceOfCrypto
      }
    }

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: userUpdateData
    })

    // Create KYC application record
    const kycApplication = await prisma.kycapplication.create({
      data: {
        userId: session.user.id,
        status: 'PENDING',
        applicationType: userType as 'INDIVIDUAL' | 'BUSINESS',
        riskLevel: riskAssessment.riskLevel,
        applicationData: {
          personalInfo,
          address,
          businessInfo: businessInfo || null,
          cryptoInfo: cryptoInfo || null,
          riskAssessment
        },
        submittedAt: new Date()
      }
    })

    // Trigger AML screening
    const amlService = new AMlScreeningService()
    let amlResult
    
    if (userType === 'INDIVIDUAL') {
      const subjectData = {
        firstName: personalInfo.firstName,
        lastName: personalInfo.lastName,
        dateOfBirth: personalInfo.dateOfBirth,
        ssn: personalInfo.ssn,
        address: address
      }
      amlResult = await amlService.performScreening(
        session.user.id,
        subjectData,
        'INITIAL'
      )
    } else {
      const subjectData = {
        firstName: '', // Required field for business screening
        lastName: '', // Required field for business screening
        businessName: businessInfo.businessName,
        ein: businessInfo.ein,
        address: address
      }
      amlResult = await amlService.performScreening(
        session.user.id,
        subjectData,
        'INITIAL'
      )
    }

    // Log audit trail
    await prisma.complianceAudit.create({
      data: {
        userId: session.user.id,
        action: 'KYC_SUBMITTED',
        entityType: 'USER',
        entityId: session.user.id,
        result: 'SUCCESS',
        metadata: {
          userType,
          kycApplicationId: kycApplication.id,
          amlScreeningId: amlResult.screeningId,
          missingDocuments: missingDocs,
          riskLevel: riskAssessment.riskLevel
        }
      }
    })

    // Determine next steps
    let nextStep = 'DOCUMENT_REVIEW'
    const canProceed = missingDocs.length === 0 && amlResult.status === 'CLEAR'

    if (amlResult.status === 'MATCH') {
      nextStep = 'MANUAL_REVIEW_REQUIRED'
    } else if (missingDocs.length > 0) {
      nextStep = 'DOCUMENT_UPLOAD_REQUIRED'
    } else if (canProceed) {
      nextStep = 'ACCOUNT_ACTIVATION'
    }

    // Update KYC application status
    await prisma.kycapplication.update({
      where: { id: kycApplication.id },
      data: {
        status: canProceed ? 'APPROVED' : 'PENDING',
        nextReviewDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        applicationData: {
          personalInfo,
          address,
          businessInfo: businessInfo || null,
          cryptoInfo: cryptoInfo || null,
          riskAssessment,
          amlResults: amlResult.results,
          missingDocuments: missingDocs,
          canProceed
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        kycApplicationId: kycApplication.id,
        status: nextStep,
        amlStatus: amlResult.status,
        missingDocuments: missingDocs,
        message: canProceed
          ? 'KYC application submitted successfully. Your account will be activated shortly.'
          : `KYC application submitted. ${missingDocs.length} document(s) required for processing.`,
        nextStep: {
          step: nextStep,
          description: getNextStepDescription(nextStep, missingDocs),
          estimatedTime: nextStep === 'ACCOUNT_ACTIVATION' ? '24 hours' :
                        nextStep === 'DOCUMENT_REVIEW' ? '2-3 business days' :
                        nextStep === 'MANUAL_REVIEW_REQUIRED' ? '5-7 business days' :
                        'ASAP'
        }
      }
    })

  } catch (error) {
    console.error('KYC submission error:', error)
    return NextResponse.json(
      { error: 'Failed to submit KYC application' },
      { status: 500 }
    )
  }
}

function getNextStepDescription(step: string, missingDocs: string[]): string {
  switch (step) {
    case 'ACCOUNT_ACTIVATION':
      return 'Your KYC review is complete. Your account will be activated within 24 hours.'
    
    case 'DOCUMENT_REVIEW':
      return 'Your documents are being reviewed by our compliance team.'
    
    case 'DOCUMENT_UPLOAD_REQUIRED':
      return `Please upload the following missing documents: ${missingDocs.join(', ')}`
    
    case 'MANUAL_REVIEW_REQUIRED':
      return 'Additional verification is required. Our team will contact you if needed.'
    
    default:
      return 'Your application is being processed.'
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current KYC application status
    const kycApplication = await prisma.kycapplication.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })

    if (!kycApplication) {
      return NextResponse.json({
        data: {
          hasApplication: false,
          message: 'No KYC application found'
        }
      })
    }

    // Get latest AML screening results
    const latestAML = await prisma.amlscreening.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })

    // Get user's documents
    const documents = await prisma.complianceDocument.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      data: {
        application: {
          id: kycApplication.id,
          status: kycApplication.status,
          submittedAt: kycApplication.submittedAt,
          applicationType: kycApplication.applicationType,
          riskLevel: kycApplication.riskLevel,
          nextReviewDate: kycApplication.nextReviewDate
        },
        amlScreening: latestAML ? {
          status: latestAML.status,
          screeningType: latestAML.screeningType,
          checkedAt: latestAML.checkedAt,
          result: latestAML.result
        } : null,
        documents: documents.map((doc: { 
          id: string
          documentType: string
          documentName: string
          status: string
          createdAt: Date
          verifiedAt: Date | null
        }) => ({
          id: doc.id,
          documentType: doc.documentType,
          documentName: doc.documentName,
          status: doc.status,
          uploadedAt: doc.createdAt,
          verifiedAt: doc.verifiedAt
        })),
        missingDocuments: (kycApplication.applicationData as KYCApplicationData)?.missingDocuments || [],
        canProceed: (kycApplication.applicationData as KYCApplicationData)?.canProceed || false
      }
    })

  } catch (error) {
    console.error('Get KYC status error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch KYC status' },
      { status: 500 }
    )
  }
}