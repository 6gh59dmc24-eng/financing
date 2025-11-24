import { NextAuthOptions } from "next-auth"
import { PrismaAdapter } from "@next-auth/prisma-adapter"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { prisma } from "../db/prisma"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          }
        })

        if (!user) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password || ""
        )

        if (!isPasswordValid) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          kycStatus: user.kycStatus,
          riskProfile: user.riskProfile,
          isActive: user.isActive,
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        // Type assertion needed due to Prisma types not including custom fields
        const dbUser = user as unknown as {
          kycStatus: string
          riskProfile: string
          isActive: boolean
        }
        token.kycStatus = dbUser.kycStatus || 'PENDING'
        token.riskProfile = dbUser.riskProfile || 'CONSERVATIVE'
        token.isActive = dbUser.isActive || false
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!
        session.user.kycStatus = token.kycStatus as string
        session.user.riskProfile = token.riskProfile as string
        session.user.isActive = token.isActive as boolean
      }
      return session
    },
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  events: {
    async signIn({ user, account, profile }) {
      // Log successful sign in
      console.log(`User ${user.email} signed in via ${account?.provider}`)
    },
    async signOut({ session, token }) {
      // Log sign out
      console.log(`User ${session?.user?.email} signed out`)
    },
  },
}

// Extend the built-in session types
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      kycStatus: string
      riskProfile: string
      isActive: boolean
    }
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    kycStatus: string
    riskProfile: string
    isActive: boolean
  }
}