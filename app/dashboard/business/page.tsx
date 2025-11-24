'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import { 
  Building2,
  CreditCard,
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  Activity,
  Shield,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'

interface CreditSummary {
  totalCreditAvailable: number
  totalCreditUsed: number
  creditUtilizationPercent: number
  availableCredit: number
}

interface LoanApplication {
  id: string
  type: 'SBA_LOAN' | 'LINE_OF_CREDIT' | 'INVOICE_FACTORING' | 'MERCHANT_CASH_ADVANCE'
  amount: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FUNDED'
  submittedDate: string
  expectedFunding?: string
}

interface BusinessMetrics {
  monthlyRevenue: number
  revenueChange: number
  revenueChangePercent: number
  cashFlow: number
  activeLoans: number
  totalDebt: number
}

interface KYCStatus {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PENDING_REVIEW'
  verifiedDocuments: number
  requiredDocuments: number
}

export default function BusinessDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [creditSummary, setCreditSummary] = useState<CreditSummary | null>(null)
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([])
  const [businessMetrics, setBusinessMetrics] = useState<BusinessMetrics | null>(null)
  const [kycStatus, setKycStatus] = useState<KYCStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (status === 'authenticated') {
      fetchDashboardData()
    }
  }, [status, router])

  const fetchDashboardData = async () => {
    try {
      // Fetch credit summary
      const creditResponse = await fetch('/api/credit/summary')
      if (creditResponse.ok) {
        const creditData = await creditResponse.json()
        setCreditSummary(creditData)
      }

      // Fetch loan applications
      const loansResponse = await fetch('/api/loans/applications')
      if (loansResponse.ok) {
        const loansData = await loansResponse.json()
        setLoanApplications(loansData)
      }

      // Fetch business metrics
      const metricsResponse = await fetch('/api/business/metrics')
      if (metricsResponse.ok) {
        const metricsData = await metricsResponse.json()
        setBusinessMetrics(metricsData)
      }

      // Fetch KYC status
      const kycResponse = await fetch('/api/kyc/status')
      if (kycResponse.ok) {
        const kycData = await kycResponse.json()
        setKycStatus(kycData)
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatPercentage = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`
  }

  const getLoanTypeLabel = (type: string) => {
    switch (type) {
      case 'SBA_LOAN':
        return 'SBA Loan'
      case 'LINE_OF_CREDIT':
        return 'Line of Credit'
      case 'INVOICE_FACTORING':
        return 'Invoice Factoring'
      case 'MERCHANT_CASH_ADVANCE':
        return 'Cash Advance'
      default:
        return type
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'FUNDED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'PENDING':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'REJECTED':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'FUNDED':
        return 'text-green-600'
      case 'PENDING':
        return 'text-yellow-600'
      case 'REJECTED':
        return 'text-red-600'
      default:
        return 'text-gray-600'
    }
  }

  const getCreditUtilizationColor = (percent: number) => {
    if (percent >= 80) return 'text-red-600'
    if (percent >= 60) return 'text-yellow-600'
    return 'text-green-600'
  }

  if (status === 'loading' || loading) {
    return (
      <DashboardLayout userType="BUSINESS">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </DashboardLayout>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  return (
    <DashboardLayout userType="BUSINESS">
      <div className="space-y-6">
        {/* KYC Status Banner */}
        {kycStatus && kycStatus.status !== 'APPROVED' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <div className="flex">
              <Shield className="h-5 w-5 text-yellow-400" />
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Business Verification Required
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    Complete your business KYC verification to access credit products and features.
                    {kycStatus.verifiedDocuments}/{kycStatus.requiredDocuments} documents verified.
                  </p>
                </div>
                <div className="mt-4">
                  <button
                    onClick={() => router.push('/kyc')}
                    className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-md text-sm font-medium hover:bg-yellow-200"
                  >
                    Complete Verification
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Business Overview Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CreditCard className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Credit Available
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {creditSummary ? formatCurrency(creditSummary.totalCreditAvailable) : '--'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className={getCreditUtilizationColor(creditSummary?.creditUtilizationPercent || 0)}>
                  {creditSummary ? `${creditSummary.creditUtilizationPercent.toFixed(1)}%` : '--'} utilized
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <DollarSign className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Available Credit
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {creditSummary ? formatCurrency(creditSummary.availableCredit) : '--'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-gray-500">
                  ready to use
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <TrendingUp className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Monthly Revenue
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {businessMetrics ? formatCurrency(businessMetrics.monthlyRevenue) : '--'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className={`font-medium ${businessMetrics && businessMetrics.revenueChangePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {businessMetrics ? formatPercentage(businessMetrics.revenueChangePercent) : '--'}
                </span>
                <span className="text-gray-500"> vs last month</span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Active Loans
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {businessMetrics?.activeLoans || 0}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-gray-500">
                  {businessMetrics ? formatCurrency(businessMetrics.totalDebt) : '--'} total debt
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Credit Utilization Chart */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Credit Utilization
              </h3>
              <div className="mt-5">
                {creditSummary ? (
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm font-medium text-gray-900">
                        <span>Used</span>
                        <span>{formatCurrency(creditSummary.totalCreditUsed)}</span>
                      </div>
                      <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${creditSummary.creditUtilizationPercent >= 80 ? 'bg-red-600' : creditSummary.creditUtilizationPercent >= 60 ? 'bg-yellow-600' : 'bg-green-600'}`}
                          style={{ width: `${Math.min(creditSummary.creditUtilizationPercent, 100)}%` }}
                        />
                      </div>
                      <div className="mt-1 text-sm text-gray-500">
                        {creditSummary.creditUtilizationPercent.toFixed(1)}% of {formatCurrency(creditSummary.totalCreditAvailable)} available
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Available Credit</span>
                        <span className="font-medium text-gray-900">{formatCurrency(creditSummary.availableCredit)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No credit data yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Apply for business credit products to get started.
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={() => router.push('/dashboard/credit/apply')}
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Apply for Credit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Loan Applications */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Loan Applications
              </h3>
              <div className="mt-5">
                {loanApplications.length > 0 ? (
                  <div className="flow-root">
                    <ul className="-mb-8">
                      {loanApplications.slice(0, 5).map((application, index) => (
                        <li key={application.id}>
                          <div className="relative pb-8">
                            {index !== loanApplications.length - 1 && (
                              <span
                                className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                                aria-hidden="true"
                              />
                            )}
                            <div className="relative flex space-x-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                                {getStatusIcon(application.status)}
                              </div>
                              <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                <div>
                                  <p className="text-sm text-gray-500">
                                    {getLoanTypeLabel(application.type)}
                                  </p>
                                  <p className="text-xs text-gray-400">
                                    Applied {new Date(application.submittedDate).toLocaleDateString()}
                                  </p>
                                </div>
                                <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                  <div className="font-medium text-gray-900">
                                    {formatCurrency(application.amount)}
                                  </div>
                                  <div className={`flex items-center ${getStatusColor(application.status)}`}>
                                    {getStatusIcon(application.status)}
                                    <span className="ml-1">{application.status}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <FileText className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No applications yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Start by applying for your first business credit product.
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={() => router.push('/dashboard/credit/apply')}
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Apply Now
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Quick Actions
            </h3>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
              <button
                onClick={() => router.push('/dashboard/credit/apply')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Plus className="h-4 w-4 mr-2" />
                Apply for Credit
              </button>
              <button
                onClick={() => router.push('/dashboard/invoices')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <FileText className="h-4 w-4 mr-2" />
                Upload Invoices
              </button>
              <button
                onClick={() => router.push('/dashboard/analytics')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                View Analytics
              </button>
              <button
                onClick={() => router.push('/dashboard/documents')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Shield className="h-4 w-4 mr-2" />
                Manage Documents
              </button>
            </div>
          </div>
        </div>

        {/* Business Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Credit Score Range
              </h3>
              <div className="mt-5">
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-900">650-750</div>
                  <div className="text-sm text-gray-500">Estimated Range</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Next Payment Due
              </h3>
              <div className="mt-5">
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-900">
                    {businessMetrics?.activeLoans ? '15' : '--'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {businessMetrics?.activeLoans ? 'days' : 'No payments due'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Account Health
              </h3>
              <div className="mt-5">
                <div className="text-center">
                  <div className="flex items-center justify-center">
                    <CheckCircle className="h-8 w-8 text-green-500" />
                    <span className="ml-2 text-lg font-semibold text-green-600">Good</span>
                  </div>
                  <div className="text-sm text-gray-500">All payments on time</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}