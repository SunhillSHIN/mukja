'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  IconCalendar,
  IconClipboardList,
  IconBell,
  IconLayoutSidebarLeftCollapse,
} from '@tabler/icons-react';

const NAV_ITEMS = [
  { href: '/', label: '신청', icon: IconCalendar },
  { href: '/usage', label: '사용 내역', icon: IconClipboardList },
  { href: '/alarm', label: '알람 설정', icon: IconBell },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="flex flex-col bg-white"
      style={{ width: 224, minHeight: '100vh', borderRight: '1px solid #D9E1E5' }}
    >
      {/* 로고 영역 */}
      <div
        className="flex items-center justify-between px-4"
        style={{ height: 64, borderBottom: '1px solid #D9E1E5' }}
      >
        <div className="flex items-center gap-2">
          <Image src="/bob2.png" alt="밥묵자" width={30} height={30} />
          <span style={{ fontSize: 14, color: '#036DB7', fontWeight: 700 }}>밥묵자</span>
        </div>
        <button
          className="p-1 rounded transition-colors hover:bg-[#F7F9FC]"
          aria-label="사이드바 접기"
        >
          <IconLayoutSidebarLeftCollapse size={16} style={{ color: '#667085' }} />
        </button>
      </div>

      {/* 메뉴 */}
      <nav className="flex flex-col py-2 flex-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/' ? pathname === '/' : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-[10px] transition-colors',
                isActive
                  ? 'bg-[#F7F9FC] font-semibold'
                  : 'hover:bg-[#F7F9FC]',
              )}
              style={{
                height: 46,
                paddingLeft: 16,
                paddingRight: 16,
                borderLeft: isActive ? '2px solid #036DB7' : '2px solid transparent',
                color: isActive ? '#242E40' : '#667085',
                fontSize: 14,
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
