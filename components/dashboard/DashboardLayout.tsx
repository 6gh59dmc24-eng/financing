'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Home, 
  BarChart3, 
  CreditCard, 
  FileText,
  Settings,
  User,
  Bell,
  Menu,
  X,
  Building2,
  UserCircle
} from 'lucide-react'

interface DashboardLayoutProps {
  children: React.ReactNode
  userType: 'INDIVIDUAL' | 'BUSINESS'
}

interface UserProfile {
  id: string
  firstName?: string
  lastName?: string
  businessName?: string
  email: string
  userType: 'INDIVIDUAL' | 'BUSINESS'
  kycStatus: string
}

interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  userTypes: ('INDIVIDUAL' | 'BUSINESS')[]
}

const navItems: NavItem[] = [
  { 
    name: 'Dashboard', 
    href: '/dashboard', 
    icon: Home, 
    userTypes: ['INDIVIDUAL', 'BUSINESS'] 
  },
  { 
    name: 'Portfolio', 
    href: '/dashboard/portfolio', 
    icon: BarChart3, 
    userTypes: ['INDIVIDUAL'] 
  },
  { 
    name: 'Business Credit', 
    href: '/dashboard/credit', 
    icon: CreditCard, 
    userTypes: ['BUSINESS'] 
  },
  { 
    name: 'Transactions', 
    href: '/dashboard/transactions', 
    icon: FileText, 
    userTypes: ['INDIVIDUAL', 'BUSINESS'] 
  },
  { 
    name: 'Settings', 
    href: '/dashboard/settings', 
    icon: Settings, 
    userTypes: ['INDIVIDUAL', 'BUSINESS'] 
  },
]

const userTypeLabels = {
  INDIVIDUAL: 'Individual',
  BUSINESS: 'Business'
}

const userTypeIcons = {
  INDIVIDUAL: User,
  BUSINESS: Building2
}

export default function DashboardLayout({ children, userType }: DashboardLayoutProps) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)

  const fetchUserProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/user/profile')
      if (response.ok) {
        const data = await response.json()
        setUserProfile(data)
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (status === 'authenticated' && session?.user?.id) {
      // Fetch user profile to get user type
      fetchUserProfile()
    }
  }, [status, session, router, fetchUserProfile])

  const filteredNavItems = navItems.filter(item => 
    item.userTypes.includes(userType)
  )

  const UserTypeIcon = userTypeIcons[userType]

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                type="button"
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
              <div className="flex-shrink-0 flex items-center px-4">
                <h1 className="text-xl font-bold text-gray-900">WealthFlow</h1>
              </div>
              <nav className="mt-5 px-2 space-y-1">
                {filteredNavItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className="text-gray-600 hover:bg-gray-50 hover:text-gray-900 group flex items-center px-2 py-2 text-base font-medium rounded-md"
                    >
                      <Icon className="mr-4 h-6 w-6" />
                      {item.name}
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Static sidebar for desktop */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <div className="flex-1 flex flex-col min-h-0 bg-white border-r border-gray-200">
          <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
            <div className="flex items-center flex-shrink-0 px-4">
              <h1 className="text-xl font-bold text-gray-900">WealthFlow</h1>
            </div>
            <nav className="mt-5 flex-1 px-2 space-y-1">
              {filteredNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="text-gray-600 hover:bg-gray-50 hover:text-gray-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md"
                  >
                    <Icon className="mr-3 h-6 w-6" />
                    {item.name}
                  </Link>
                )
              })}
            </nav>
          </div>
          <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
            <div className="flex items-center">
              <UserTypeIcon className="h-8 w-8 text-gray-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">{userTypeLabels[userType]} Account</p>
                <p className="text-xs text-gray-500">{session.user?.email}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64 flex flex-col flex-1">
        {/* Top navigation */}
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
          <button
            type="button"
            className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 px-4 flex justify-between items-center">
            <div className="flex-1 flex">
              <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
                {userType === 'INDIVIDUAL' ? 'Personal Dashboard' : 'Business Dashboard'}
              </h2>
            </div>
            <div className="ml-4 flex items-center md:ml-6">
              <button
                type="button"
                className="bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <Bell className="h-6 w-6" />
              </button>
              <div className="ml-3 relative">
                <div className="flex items-center">
                  <UserCircle className="h-8 w-8 text-gray-400" />
                  <div className="ml-2 hidden md:block">
                    <div className="text-sm font-medium text-gray-700">
                      {userProfile?.firstName || userProfile?.businessName || session.user?.name || 'User'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {userType === 'INDIVIDUAL' ? 'Individual' : 'Business'} Account
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}