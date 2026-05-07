import { redirect } from 'next/navigation'
import { auth, signOut } from '@/lib/auth'
import { QueryProvider } from '@/components/common/QueryProvider'
import { AdminNav } from '@/components/admin/AdminNav'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/')
  }

  const userName = session.user.name ?? '관리자'

  return (
    <QueryProvider>
      <div className="flex h-screen bg-[#F9FAFB]">
        {/* 좌측 사이드바 */}
        <aside
          className="hidden md:flex md:flex-col shrink-0 bg-[#070A38] text-white"
          style={{ width: 200 }}
        >
          {/* 타이틀 */}
          <div className="px-5 py-5 border-b border-white/10">
            <span className="text-[15px] font-bold text-white">밥묵자 관리</span>
          </div>

          {/* 메뉴 */}
          <AdminNav />
        </aside>

        {/* 우측 영역 */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* 상단 헤더 */}
          <header
            className="flex items-center justify-between px-6 bg-white border-b border-[#D9E1E5] shrink-0"
            style={{ height: 64 }}
          >
            <span
              className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-semibold"
              style={{ background: '#036DB7', color: '#fff' }}
            >
              관리자 모드
            </span>

            <div className="flex items-center gap-3">
              <span className="text-[14px] text-[#242E40] font-medium">{userName}</span>
              <form action={async () => { 'use server'; await signOut({ redirectTo: '/login' }) }}>
                <button
                  type="submit"
                  className="text-[13px] text-[#667085] hover:text-[#242E40] border border-[#D9E1E5] rounded px-3 py-1.5"
                >
                  로그아웃
                </button>
              </form>
            </div>
          </header>

          {/* 메인 컨텐츠 */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </QueryProvider>
  )
}
