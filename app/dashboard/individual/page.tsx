'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PieChart, 
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Activity,
  Shield,
  Clock,
  CheckCircle
} from 'lucide-react'

interface PortfolioSummary {
  totalValue: number
  dayChange: number
  dayChangePercent: number
  investedAmount: number
  totalReturn: number
  totalReturnPercent: number
}

interface AssetAllocation {
  type: string
  value: number
  percentage: number
  color: string
}

interface RecentTransaction {
  id: string
  type: 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAWAL'
  asset: string
  amount: number
  value: number
  date: string
  status: 'COMPLETED' | 'PENDING' | 'FAILED'
}

interface KYCStatus {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PENDING_REVIEW'
  verifiedDocuments: number
  requiredDocuments: number
}

export default function IndividualDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null)
  const [assetAllocation, setAssetAllocation] = useState<AssetAllocation[]>([])
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([])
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
      // Fetch portfolio data
      const portfolioResponse = await fetch('/api/portfolio/summary')
      if (portfolioResponse.ok) {
        const portfolioData = await portfolioResponse.json()
        setPortfolio(portfolioData)
      }

      // Fetch asset allocation
      const allocationResponse = await fetch('/api/portfolio/allocation')
      if (allocationResponse.ok) {
        const allocationData = await allocationResponse.json()
        setAssetAllocation(allocationData)
      }

      // Fetch recent transactions
      const transactionsResponse = await fetch('/api/transactions/recent')
      if (transactionsResponse.ok) {
        const transactionsData = await transactionsResponse.json()
        setRecentTransactions(transactionsData)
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'PENDING':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'FAILED':
        return <ArrowDownRight className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'BUY':
        return <ArrowUpRight className="h-4 w-4 text-green-500" />
      case 'SELL':
        return <ArrowDownRight className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-blue-500" />
    }
  }

  if (status === 'loading' || loading) {
    return (
      <DashboardLayout userType="INDIVIDUAL">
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
    <DashboardLayout userType="INDIVIDUAL">
      <div className="space-y-6">
        {/* KYC Status Banner */}
        {kycStatus && kycStatus.status !== 'APPROVED' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <div className="flex">
              <Shield className="h-5 w-5 text-yellow-400" />
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Account Verification Required
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    Complete your KYC verification to unlock full platform features.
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

        {/* Portfolio Overview Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <DollarSign className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Portfolio Value
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {portfolio ? formatCurrency(portfolio.totalValue) : '--'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className={`font-medium ${portfolio && portfolio.dayChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {portfolio ? formatPercentage(portfolio.dayChangePercent) : '--'}
                </span>
                <span className="text-gray-500"> today</span>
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
                      Total Return
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {portfolio ? formatCurrency(portfolio.totalReturn) : '--'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className={`font-medium ${portfolio && portfolio.totalReturn >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {portfolio ? formatPercentage(portfolio.totalReturnPercent) : '--'}
                </span>
                <span className="text-gray-500"> all time</span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <PieChart className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Assets
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {assetAllocation.length}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-gray-500">
                  {assetAllocation.length > 0 ? 'diversified' : 'no assets'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Shield className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Account Status
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {kycStatus?.status === 'APPROVED' ? 'Verified' : 'Pending'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className={`font-medium ${kycStatus?.status === 'APPROVED' ? 'text-green-600' : 'text-yellow-600'}`}>
                  {kycStatus?.status === 'APPROVED' ? 'Active' : 'Verification Required'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Asset Allocation */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Asset Allocation
              </h3>
              <div className="mt-5">
                {assetAllocation.length > 0 ? (
                  <div className="space-y-4">
                    {assetAllocation.map((asset, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div
                            className="w-4 h-4 rounded-full mr-3"
                            style={{ backgroundColor: asset.color }}
                          />
                          <span className="text-sm font-medium text-gray-900">
                            {asset.type}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">
                            {formatCurrency(asset.value)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {asset.percentage.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <PieChart className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No assets yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Start building your portfolio by adding your first investment.
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={() => router.push('/dashboard/portfolio/add')}
                        className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Investment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Recent Transactions
              </h3>
              <div className="mt-5">
                {recentTransactions.length > 0 ? (
                  <div className="flow-root">
                    <ul className="-mb-8">
                      {recentTransactions.slice(0, 5).map((transaction, index) => (
                        <li key={transaction.id}>
                          <div className="relative pb-8">
                            {index !== recentTransactions.length - 1 && (
                              <span
                                className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                                aria-hidden="true"
                              />
                            )}
                            <div className="relative flex space-x-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                                {getTransactionIcon(transaction.type)}
                              </div>
                              <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                <div>
                                  <p className="text-sm text-gray-500">
                                    {transaction.type} {transaction.asset}
                                  </p>
                                </div>
                                <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                  <div className="font-medium text-gray-900">
                                    {formatCurrency(transaction.value)}
                                  </div>
                                  <div className="flex items-center">
                                    {getStatusIcon(transaction.status)}
                                    <span className="ml-1">{transaction.status}</span>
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
                    <Activity className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No transactions yet</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Your transaction history will appear here once you start investing.
                    </p>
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
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <button
                onClick={() => router.push('/dashboard/portfolio/add')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Investment
              </button>
              <button
                onClick={() => router.push('/dashboard/goals')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                Set Goals
              </button>
              <button
                onClick={() => router.push('/dashboard/analytics')}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <PieChart className="h-4 w-4 mr-2" />
                View Analytics
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}