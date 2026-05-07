'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  IconToolsKitchen2,
  IconCalendarOff,
  IconMessage,
  IconReportMoney,
  IconUsers,
  IconClipboardList,
  IconCalendar,
} from '@tabler/icons-react'

const NAV_ITEMS = [
  { href: '/admin/menu', label: '메뉴 관리', icon: IconToolsKitchen2 },
  { href: '/admin/holiday', label: '공휴일 관리', icon: IconCalendarOff },
  { href: '/admin/users', label: '사용자 관리', icon: IconUsers },
  { href: '/admin/orders', label: '사용 내역', icon: IconClipboardList },
  { href: '/admin/report', label: '월별 결산', icon: IconReportMoney },
  { href: '/admin/sms', label: 'SMS 설정', icon: IconMessage },
]

export function AdminNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-1 p-3 flex-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded text-[13px] font-medium transition-colors ${
              active
                ? 'bg-[#036DB7] text-white'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            <Icon size={16} />
            {label}
          </Link>
        )
      })}

      {/* 구분선 */}
      <div className="my-2 border-t border-white/10" />

      {/* 도시락 신청 (사용자 모드) */}
      <Link
        href="/"
        className="flex items-center gap-3 px-3 py-2.5 rounded text-[13px] font-medium transition-colors text-white/60 hover:text-white hover:bg-white/10"
      >
        <IconCalendar size={16} />
        내 도시락 신청
      </Link>
    </nav>
  )
}
