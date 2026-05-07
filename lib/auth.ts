import NextAuth, { type NextAuthConfig, type DefaultSession } from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { formatYearMonth } from '@/lib/date-utils'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: 'USER' | 'ADMIN'
      groups: string[]
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    sub: string
    dbUserId?: string
    role?: 'USER' | 'ADMIN'
  }
}

// mmm SSO 로그인 시 DB 유저 동기화
async function syncMmmUser(profile: Record<string, unknown>) {
  const email = String(profile.email ?? '')
  const sub = String(profile.sub ?? '')
  if (!email) return null

  const yearMonth = formatYearMonth(new Date())

  const user = await prisma.user.upsert({
    where: { mmmUserId: sub },
    update: {
      email,
      name: String(profile.name ?? profile.preferred_username ?? email),
      department: (profile.department as string) ?? undefined,
      jobGrade: (profile.job_grade as string) ?? undefined,
      employeeNumber: (profile.employee_number as string) ?? undefined,
      isActive: true,
    },
    create: {
      mmmUserId: sub,
      email,
      name: String(profile.name ?? profile.preferred_username ?? email),
      department: (profile.department as string) ?? null,
      jobGrade: (profile.job_grade as string) ?? null,
      employeeNumber: (profile.employee_number as string) ?? null,
      role: 'USER',
      isActive: true,
    },
  })

  // 당월 쿠폰 없으면 생성
  await prisma.monthlyCoupon.upsert({
    where: { userId_yearMonth: { userId: user.id, yearMonth } },
    update: {},
    create: { userId: user.id, yearMonth, total: 10, used: 0 },
  })

  return user
}

export const authConfig: NextAuthConfig = {
  providers: [
    // ── mmm SSO (OIDC) — primary ──────────────────────────────────────────
    {
      id: 'mmm',
      name: 'mmm SSO',
      type: 'oidc' as const,
      issuer: process.env.MMM_OIDC_ISSUER,
      clientId: process.env.MMM_CLIENT_ID,
      clientSecret: process.env.MMM_CLIENT_SECRET,
      checks: ['pkce', 'state'] as const,
    },

    // ── Credentials — dev / 비상용 ────────────────────────────────────────
    Credentials({
      credentials: {
        email: { label: '이메일', type: 'email' },
        password: { label: '비밀번호', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
          select: { id: true, name: true, email: true, role: true, isActive: true, passwordHash: true },
        })

        if (!user || !user.isActive || !user.passwordHash) return null

        const ok = await bcrypt.compare(credentials.password as string, user.passwordHash)
        if (!ok) return null

        return { id: user.id, name: user.name, email: user.email, role: user.role }
      },
    }),
  ],

  session: { strategy: 'jwt' },

  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'mmm' && profile) {
        const dbUser = await syncMmmUser(profile as Record<string, unknown>)
        if (!dbUser) return false
        user.id = dbUser.id
        user.name = dbUser.name
        ;(user as { role?: string }).role = dbUser.role
        return true
      }

      // Credentials 로그인: 쿠폰 초기화
      try {
        const yearMonth = formatYearMonth(new Date())
        await prisma.monthlyCoupon.upsert({
          where: { userId_yearMonth: { userId: user.id!, yearMonth } },
          update: {},
          create: { userId: user.id!, yearMonth, total: 10, used: 0 },
        })
      } catch {
        // 쿠폰 생성 실패해도 로그인 허용
      }
      return true
    },

    async jwt({ token, user }) {
      if (user) {
        token.dbUserId = user.id
        token.role = (user as { role?: 'USER' | 'ADMIN' }).role ?? 'USER'
      }
      return token
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.dbUserId ?? token.sub
        session.user.role = token.role ?? 'USER'
        session.user.groups = []
      }
      return session
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)
