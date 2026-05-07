'use client'

import Image from 'next/image'
import { IconCheck } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

interface MenuCardProps {
  menuName: string
  menuImage: string // URL
  isSelected: boolean
  onSelect: () => void
  disabled: boolean
}

export function MenuCard({
  menuName,
  menuImage,
  isSelected,
  onSelect,
  disabled,
}: MenuCardProps) {
  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        'relative flex flex-col items-center gap-2 rounded-lg border-2 p-3 transition-all text-left w-full',
        isSelected
          ? 'border-[#036DB7] bg-[#036DB7]/5'
          : 'border-gray-200 bg-white hover:border-gray-300',
        disabled && 'opacity-50 cursor-not-allowed grayscale'
      )}
    >
      {/* 이미지 영역 */}
      <div className="relative w-full aspect-square rounded-md overflow-hidden bg-gray-100 flex items-center justify-center">
        {menuImage ? (
          <Image
            src={menuImage}
            alt={menuName}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 40vw, 200px"
          />
        ) : (
          <span className="text-4xl select-none">🍱</span>
        )}

        {/* 선택됨: 체크 오버레이 */}
        {isSelected && (
          <div className="absolute inset-0 bg-[#036DB7]/20 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-[#036DB7] flex items-center justify-center shadow-md">
              <IconCheck size={16} className="text-white" stroke={3} />
            </div>
          </div>
        )}
      </div>

      {/* 메뉴명 */}
      <span
        className={cn(
          'text-sm font-medium text-center leading-tight',
          isSelected ? 'text-[#036DB7]' : 'text-gray-700'
        )}
      >
        {menuName}
      </span>
    </button>
  )
}
