'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconHome, IconLayoutDashboard } from '@tabler/icons-react';

const PAGE_NAMES: Record<string, string> = {
  '/': '신청',
  '/usage': '사용 내역',
  '/alarm': '알람 설정',
};

interface TopNavProps {
  userName: string;
  department?: string;
  isAdmin?: boolean;
  onSignOut: () => void;
}

function getInitial(name: string): string {
  return name.slice(0, 1);
}

export function TopNav({ userName, department, isAdmin, onSignOut }: TopNavProps) {
  const pathname = usePathname();

  let pageName = '신청';
  for (const [path, name] of Object.entries(PAGE_NAMES)) {
    if (path === '/') {
      if (pathname === '/') pageName = name;
    } else if (pathname.startsWith(path)) {
      pageName = name;
    }
  }

  return (
    <header
      className="flex items-center justify-between w-full bg-white px-6"
      style={{ height: 80, borderBottom: '1px solid #D9E1E5' }}
    >
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5" style={{ fontSize: 14 }}>
        <IconHome size={12} style={{ color: '#667085' }} />
        <span style={{ color: '#667085' }}>&gt;</span>
        <span style={{ color: '#667085' }}>밥묵자</span>
        <span style={{ color: '#667085' }}>&gt;</span>
        <span style={{ color: '#242E40', fontWeight: 600 }}>{pageName}</span>
      </nav>

      {/* 우측 사용자 정보 */}
      <div className="flex items-center gap-3">
        {/* 관리자 대시보드 링크 */}
        {isAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-[12px] font-medium transition-colors"
            style={{ backgroundColor: '#036DB7', color: '#FFFFFF' }}
          >
            <IconLayoutDashboard size={13} />
            관리자 대시보드
          </Link>
        )}

        <div className="flex items-center gap-1" style={{ fontSize: 14 }}>
          {department && (
            <span style={{ color: '#667085' }}>{department}&nbsp;/&nbsp;</span>
          )}
          <span style={{ color: '#242E40', fontWeight: 700 }}>{userName}</span>
        </div>

        {/* 아바타 */}
        <div
          className="flex items-center justify-center rounded-full select-none"
          style={{
            width: 32,
            height: 32,
            backgroundColor: '#036DB7',
            color: '#FFFFFF',
            fontSize: 12,
            fontWeight: 700,
          }}
          aria-hidden="true"
        >
          {getInitial(userName)}
        </div>

        {/* 로그아웃 */}
        <button
          onClick={onSignOut}
          className="hover:underline transition-colors"
          style={{ fontSize: 12, color: '#D61D21' }}
        >
          로그아웃
        </button>
      </div>
    </header>
  );
}
