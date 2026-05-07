'use client';

import Image from 'next/image';

interface MobileHeaderProps {
  userName: string;
  department?: string;
}

function getInitial(name: string): string {
  return name.slice(0, 1);
}

export function MobileHeader({ userName }: MobileHeaderProps) {
  return (
    <header
      className="flex items-center justify-between w-full bg-white px-4"
      style={{ height: 56, borderBottom: '1px solid #D9E1E5' }}
    >
      {/* 좌: 로고 */}
      <div className="flex items-center gap-2">
        <Image src="/bob2.png" alt="밥묵자" width={26} height={26} />
        <span style={{ fontSize: 14, color: '#036DB7', fontWeight: 700 }}>밥묵자</span>
      </div>

      {/* 우: 이름 + 아바타 */}
      <div className="flex items-center gap-2">
        <span style={{ fontSize: 13, color: '#242E40', fontWeight: 500 }}>{userName}</span>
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
      </div>
    </header>
  );
}
