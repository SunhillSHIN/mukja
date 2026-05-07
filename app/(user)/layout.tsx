import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopNavWrapper } from '@/components/layout/TopNavWrapper';
import { MobileHeader } from '@/components/layout/MobileHeader';
import { BottomNav } from '@/components/common/BottomNav';
import { QueryProvider } from '@/components/common/QueryProvider';

export default async function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const userName = session.user.name ?? '사용자';
  const department = (session.user as { department?: string }).department;
  const isAdmin = session.user.role === 'ADMIN';

  return (
    <QueryProvider>
      <div className="flex h-screen bg-[#F9FAFB]">
        {/* PC 사이드바 */}
        <div className="hidden md:flex md:flex-shrink-0">
          <Sidebar />
        </div>

        <div className="flex flex-col flex-1 overflow-hidden">
          {/* PC 상단 네비 */}
          <div className="hidden md:flex">
            <TopNavWrapper userName={userName} department={department} isAdmin={isAdmin} />
          </div>

          {/* 모바일 헤더 */}
          <div className="flex md:hidden">
            <MobileHeader userName={userName} department={department} />
          </div>

          {/* 메인 컨텐츠 */}
          <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
            {children}
          </main>

          {/* 모바일 하단 탭 */}
          <div className="fixed bottom-0 left-0 right-0 md:hidden z-50">
            <BottomNav />
          </div>
        </div>
      </div>
    </QueryProvider>
  );
}
