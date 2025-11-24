import { promises as fs } from 'fs'
import path from 'path'
import crypto from 'crypto'
import { prisma } from '../db/prisma'

export interface DocumentUploadResult {
  documentId: string
  fileName: string
  fileSize: number
  fileType: string
  hash: string
  uploadDate: Date
  status: 'UPLOADED' | 'PROCESSING' | 'VERIFIED' | 'REJECTED'
}

export interface DocumentVerificationResult {
  documentId: string
  isValid: boolean
  confidence: number // 0-100
  extractedData?: Record<string, unknown>
  issues?: string[]
  reviewRequired: boolean
}

// File upload utilities
export async function generateSecureFileName(originalName: string): Promise<string> {
  const ext = path.extname(originalName)
  const hash = crypto.randomBytes(16).toString('hex')
  const timestamp = Date.now()
  return `${hash}_${timestamp}${ext}`
}

export async function calculateFileHash(filePath: string): Promise<string> {
  const fileBuffer = await fs.readFile(filePath)
  return crypto.createHash('sha256').update(fileBuffer).digest('hex')
}

export async function validateFileType(fileName: string, allowedTypes: string[]): Promise<boolean> {
  const ext = path.extname(fileName).toLowerCase()
  const mimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf'
  }
  
  const mimeType = mimeTypes[ext as keyof typeof mimeTypes]
  return mimeType ? allowedTypes.includes(mimeType) : false
}

export async function validateFileSize(filePath: string, maxSizeMB: number): Promise<boolean> {
  const stats = await fs.stat(filePath)
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  return stats.size <= maxSizeBytes
}

// Document processing pipeline
export class DocumentProcessor {
  private uploadDir: string
  private maxFileSize = 10 * 1024 * 1024 // 10MB
  private allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

  constructor(uploadDir: string = 'uploads/kyc') {
    this.uploadDir = uploadDir
  }

  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true })
    } catch (error) {
      console.error('Failed to create upload directory:', error)
      throw new Error('Failed to initialize document processor')
    }
  }

  async processDocument(
    fileBuffer: Buffer,
    fileName: string,
    documentType: string,
    userId: string
  ): Promise<DocumentUploadResult> {
    try {
      // Generate secure filename
      const secureFileName = await generateSecureFileName(fileName)
      const filePath = path.join(this.uploadDir, secureFileName)

      // Validate file
      if (!await validateFileType(secureFileName, this.allowedTypes)) {
        throw new Error('Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed.')
      }

      if (fileBuffer.length > this.maxFileSize) {
        throw new Error('File too large. Maximum size is 10MB.')
      }

      // Save file
      await fs.writeFile(filePath, fileBuffer)

      // Calculate hash
      const fileHash = await calculateFileHash(filePath)

      // Create database record
      const document = await prisma.complianceDocument.create({
        data: {
          userId,
          documentType: documentType as 'IDENTIFICATION' | 'PROOF_OF_ADDRESS' | 'PROOF_OF_INCOME' | 'BANK_STATEMENT' | 'TAX_RETURN' | 'BUSINESS_LICENSE' | 'INCORPORATION_DOCUMENT' | 'ARTICLES_OF_INCORPORATION' | 'BYLAWS' | 'BOARD_RESOLUTION' | 'POWER_OF_ATTORNEY' | 'TRUST_AGREEMENT' | 'CRYPTO_SOURCE_OF_FUNDS' | 'CRYPTO_TRANSACTION_HISTORY' | 'NFT_OWNERSHIP_PROOF' | 'SMART_CONTRACT_AUDIT',
          documentName: fileName,
          fileUrl: filePath,
          status: 'PENDING',
        },
      })

      // Start async processing
      this.processDocumentAsync(document.id, filePath, documentType)

      return {
        documentId: document.id,
        fileName: secureFileName,
        fileSize: fileBuffer.length,
        fileType: path.extname(fileName),
        hash: fileHash,
        uploadDate: new Date(),
        status: 'UPLOADED'
      }

    } catch (error) {
      console.error('Document processing error:', error)
      throw new Error('Failed to process document')
    }
  }

  private async processDocumentAsync(
    documentId: string,
    filePath: string,
    documentType: string
  ): Promise<void> {
    try {
      // Update status to processing
      await prisma.complianceDocument.update({
        where: { id: documentId },
        data: { status: 'PROCESSING' }
      })

      // Perform document verification
      const verificationResult = await this.verifyDocument(filePath, documentType)

      // Update database with results
      const newStatus = verificationResult.isValid ? 'VERIFIED' : 'REJECTED'
      await prisma.complianceDocument.update({
        where: { id: documentId },
        data: {
          status: newStatus,
          verifiedAt: new Date(),
          // Store verification results in metadata
          metadata: verificationResult
        }
      })

    } catch (error) {
      console.error('Async document processing error:', error)
      
      // Mark as rejected on processing failure
      await prisma.complianceDocument.update({
        where: { id: documentId },
        data: { 
          status: 'REJECTED',
          verifiedAt: new Date()
        }
      })
    }
  }

  private async verifyDocument(filePath: string, documentType: string): Promise<DocumentVerificationResult> {
    // Mock document verification logic
    // In production, you would integrate with:
    // - OCR services (Google Vision, AWS Textract)
    // - Document validation APIs
    // - Anti-fraud systems
    // - Identity verification services

    try {
      const ext = path.extname(filePath).toLowerCase()
      
      if (ext === '.pdf') {
        return await this.verifyPDFDocument(filePath, documentType)
      } else {
        return await this.verifyImageDocument(filePath, documentType)
      }

    } catch (error) {
      console.error('Document verification error:', error)
      return {
        documentId: '',
        isValid: false,
        confidence: 0,
        issues: ['Document verification failed'],
        reviewRequired: true
      }
    }
  }

  private async verifyImageDocument(filePath: string, documentType: string): Promise<DocumentVerificationResult> {
    // Mock image verification
    // In production: use OCR, face detection, document structure analysis
    
    const issues: string[] = []
    let confidence = 80 // Mock confidence score

    // Basic file validation
    const stats = await fs.stat(filePath)
    if (stats.size < 1024) { // Less than 1KB
      issues.push('Image appears to be too small')
      confidence -= 20
    }

    // Document type specific validation
    switch (documentType) {
      case 'PASSPORT':
        // Check for MRZ (Machine Readable Zone)
        // Verify passport-specific fields
        break
      case 'DRIVERS_LICENSE':
      case 'STATE_ID':
        // Check for required ID fields
        // Verify barcodes if present
        break
      case 'UTILITY_BILL':
        // Check for utility company branding
        // Verify address information
        break
    }

    const isValid = issues.length === 0 && confidence >= 70
    const reviewRequired = confidence < 70 || issues.length > 0

    return {
      documentId: '',
      isValid,
      confidence,
      issues,
      reviewRequired
    }
  }

  private async verifyPDFDocument(filePath: string, documentType: string): Promise<DocumentVerificationResult> {
    // Mock PDF verification
    const issues: string[] = []
    const confidence = 75

    // Check PDF metadata and structure
    // Extract text and validate content
    // Verify digital signatures if present

    const isValid = issues.length === 0 && confidence >= 70
    const reviewRequired = confidence < 70 || issues.length > 0

    return {
      documentId: '',
      isValid,
      confidence,
      issues,
      reviewRequired
    }
  }
}

// AML Screening Integration
export class AMlScreeningService {
  async performScreening(
    userId: string,
    subjectData: {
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
      businessName?: string
      ein?: string
    },
    screeningType: 'INITIAL' | 'PERIODIC' | 'ENHANCED_DUE_DILIGENCE' | 'TRANSACTION_MONITORING'
  ) {
    try {
      // Create screening record
      const screening = await prisma.amlscreening.create({
        data: {
          userId,
          screeningType,
          status: 'PROCESSING',
          result: subjectData,
        }
      })

      // Mock AML screening
      // In production, integrate with services like:
      // - ComplyAdvantage
      // - Refinitiv World-Check
      // - Dow Jones Risk & Compliance
      // - LexisNexis Risk Solutions
      
      const mockResults = this.mockAmlScreening(subjectData)

      // Update screening record
      await prisma.amlscreening.update({
        where: { id: screening.id },
        data: {
          status: mockResults.status,
          result: mockResults,
          checkedAt: new Date(),
        }
      })

      return {
        screeningId: screening.id,
        status: mockResults.status,
        results: mockResults
      }

    } catch (error) {
      console.error('AML screening error:', error)
      throw new Error('AML screening failed')
    }
  }

  private mockAmlScreening(data: {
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
    businessName?: string
    ein?: string
  }) {
    // Mock AML screening results
    // In production, this would be real screening against databases
    
    const matches = Math.random() > 0.95 // 5% chance of finding a match
    const riskLevel = matches ? 'HIGH' : Math.random() > 0.7 ? 'MEDIUM' : 'LOW'

    return {
      status: matches ? 'MATCH' : 'CLEAR',
      riskLevel,
      matches: matches ? [
        {
          source: 'OFAC SDN List',
          matchType: 'Name Match',
          confidence: 95,
          details: 'Partial name match found'
        }
      ] : [],
      screeningDate: new Date(),
      nextReview: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    }
  }
}

// Document management utilities
export async function getUserDocuments(userId: string) {
  return prisma.complianceDocument.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  })
}

export async function updateDocumentStatus(
  documentId: string,
  status: 'PENDING' | 'VERIFIED' | 'REJECTED',
  verifiedBy?: string,
  notes?: string
) {
  return prisma.complianceDocument.update({
    where: { id: documentId },
    data: {
      status,
      verifiedBy,
      verifiedAt: verifiedBy ? new Date() : null,
      // Store notes in metadata
      metadata: { notes }
    }
  })
}

// Cleanup utilities
export async function cleanupExpiredDocuments(daysOld: number = 30) {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - daysOld)

  const expiredDocuments = await prisma.complianceDocument.findMany({
    where: {
      createdAt: { lt: cutoffDate },
      status: { in: ['PENDING', 'REJECTED'] }
    }
  })

  // Delete files from filesystem
  for (const doc of expiredDocuments) {
    try {
      await fs.unlink(doc.fileUrl)
    } catch (error) {
      console.error(`Failed to delete file ${doc.fileUrl}:`, error)
    }
  }

  // Delete database records
  await prisma.complianceDocument.deleteMany({
    where: {
      id: { in: expiredDocuments.map((d: { id: string }) => d.id) }
    }
  })

  return expiredDocuments.length
}