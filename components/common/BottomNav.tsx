'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconCalendar, IconClipboardList, IconBell } from '@tabler/icons-react';

const TAB_ITEMS = [
  { href: '/', label: '신청', icon: IconCalendar },
  { href: '/usage', label: '사용 내역', icon: IconClipboardList },
  { href: '/alarm', label: '알람 설정', icon: IconBell },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="flex bg-white"
      style={{ height: 64, borderTop: '1px solid #D9E1E5' }}
    >
      {TAB_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors"
            style={{
              color: isActive ? '#036DB7' : '#9CA3AF',
              fontWeight: isActive ? 700 : 500,
            }}
          >
            <Icon size={22} />
            <span style={{ fontSize: 10 }}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
