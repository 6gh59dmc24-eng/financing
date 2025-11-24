'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const getUserProfile = async () => {
    try {
      const response = await fetch('/api/user/profile')
      if (response.ok) {
        const userProfile = await response.json()
        
        // Redirect based on user type
        if (userProfile.userType === 'BUSINESS') {
          router.push('/dashboard/business')
        } else {
          router.push('/dashboard/individual')
        }
      } else {
        // Default to individual if profile fetch fails
        router.push('/dashboard/individual')
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
      // Default to individual on error
      router.push('/dashboard/individual')
    }
  }

  useEffect(() => {
    if (status === 'loading') return // Still loading

    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (status === 'authenticated' && session?.user?.id) {
      // Get user profile to determine user type
      getUserProfile()
    }
  }, [status, session, router])

  // Show loading while determining user type
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading your dashboard...</p>
      </div>
    </div>
  )
}