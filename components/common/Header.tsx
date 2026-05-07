'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CouponBadge } from '@/components/coupon/CouponBadge';
import { cn } from '@/lib/utils';

interface HeaderProps {
  userName: string;
  department?: string;
  couponRemaining: number;
  couponTotal?: number;
}

const NAV_LINKS = [
  { href: '/', label: '메인' },
  { href: '/history', label: '내 내역' },
  { href: '/notifications', label: '알림설정' },
];

export function Header({
  userName,
  department,
  couponRemaining,
  couponTotal = 10,
}: HeaderProps) {
  const pathname = usePathname();

  return (
    <header className="fixed top-0 z-50 w-full h-[50px] bg-navy flex items-center px-4">
      {/* 로고 */}
      <Link
        href="/"
        className="text-white font-bold text-lg tracking-tight mr-8 shrink-0"
      >
        밥묵자
      </Link>

      {/* PC 네비 링크 */}
      <nav className="hidden md:flex items-center gap-1 flex-1">
        {NAV_LINKS.map(({ href, label }) => {
          const isActive =
            href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'px-3 py-1.5 rounded text-sm transition-colors',
                isActive
                  ? 'text-white font-semibold bg-navy-light'
                  : 'text-white/70 hover:text-white hover:bg-navy-light',
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {/* 우측: 쿠폰 배지 + 사용자 드롭다운 */}
      <div className="ml-auto flex items-center gap-3">
        <CouponBadge remaining={couponRemaining} total={couponTotal} />

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1.5 text-white text-sm hover:opacity-80 transition-opacity">
            {/* PC: 이름 표시 */}
            <span className="hidden md:inline">{userName}</span>
            {/* 아바타 이니셜 */}
            <span className="h-7 w-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-semibold">
              {userName.charAt(0)}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="text-sm font-semibold">{userName}</div>
                {department && (
                  <div className="text-xs text-muted-foreground">{department}</div>
                )}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 cursor-pointer"
              onClick={() => signOut({ callbackUrl: '/login' })}
            >
              로그아웃
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
