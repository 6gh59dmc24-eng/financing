import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { DocumentProcessor } from '@/lib/kyc/document-handler'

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

    const formData = await request.formData()
    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as string

    if (!file || !documentType) {
      return NextResponse.json(
        { error: 'File and document type are required' },
        { status: 400 }
      )
    }

    // Validate document type
    const allowedTypes = [
      'PASSPORT', 'DRIVERS_LICENSE', 'STATE_ID', 'UTILITY_BILL',
      'BANK_STATEMENT', 'TAX_RETURN', 'PAY_STUB', 'BUSINESS_LICENSE',
      'INCORPORATION_DOCUMENT', 'CRYPTO_SOURCE_OF_FUNDS',
      'CRYPTO_TRANSACTION_HISTORY', 'NFT_OWNERSHIP_PROOF'
    ]

    if (!allowedTypes.includes(documentType)) {
      return NextResponse.json(
        { error: 'Invalid document type' },
        { status: 400 }
      )
    }

    // Process document
    const documentProcessor = new DocumentProcessor()
    await documentProcessor.initialize()

    const fileBuffer = Buffer.from(await file.arrayBuffer())
    const result = await documentProcessor.processDocument(
      fileBuffer,
      file.name,
      documentType,
      session.user.id
    )

    // Log audit trail
    await fetch('/api/compliance/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'DOCUMENT_UPLOADED',
        entityType: 'USER',
        entityId: session.user.id,
        metadata: {
          documentId: result.documentId,
          documentType,
          fileName: file.name,
          fileSize: result.fileSize
        }
      })
    }).catch(console.error)

    return NextResponse.json({
      success: true,
      data: {
        documentId: result.documentId,
        status: result.status,
        message: 'Document uploaded successfully. Processing may take a few minutes.'
      }
    })

  } catch (error) {
    console.error('Document upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload document' },
      { status: 500 }
    )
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

    const { searchParams } = new URL(request.url)
    const documentId = searchParams.get('documentId')

    if (documentId) {
      // Get specific document status
      const response = await fetch(`${process.env.NEXTAUTH_URL}/api/compliance/document/${documentId}`, {
        headers: { 
          'Cookie': request.headers.get('cookie') || '',
          'Authorization': `Bearer ${request.headers.get('authorization')?.replace('Bearer ', '')}`
        }
      })

      const document = await response.json()
      
      return NextResponse.json({ data: document })
    } else {
      // Get all user documents
      const response = await fetch(`${process.env.NEXTAUTH_URL}/api/compliance/user/${session.user.id}/documents`, {
        headers: { 
          'Cookie': request.headers.get('cookie') || '',
          'Authorization': `Bearer ${request.headers.get('authorization')?.replace('Bearer ', '')}`
        }
      })

      const documents = await response.json()
      
      return NextResponse.json({ data: documents })
    }

  } catch (error) {
    console.error('Get documents error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    )
  }
}