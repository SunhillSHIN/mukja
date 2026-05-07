'use client'

import { cn } from '@/lib/utils'

interface ApplicantListProps {
  names: string[]
  total: number
  isUnderMinimum: boolean
}

const MAX_VISIBLE = 5

export function ApplicantList({ names, total, isUnderMinimum }: ApplicantListProps) {
  const visible = names.slice(0, MAX_VISIBLE)
  const overflow = names.length - MAX_VISIBLE

  return (
    <div className="flex flex-col gap-2">
      {/* 헤더 */}
      <p className="text-sm font-medium text-gray-700">
        현재 <span className="text-[#036DB7] font-semibold">{total}명</span> 신청
      </p>

      {/* 미달 경고 */}
      {isUnderMinimum && (
        <div className="flex items-start gap-1.5 rounded-md bg-yellow-50 border border-yellow-200 px-3 py-2 text-xs text-yellow-800">
          <span className="mt-px">⚠️</span>
          <span>
            현재 {total}명 — <strong>3명 미달 시 09:00에 자동 취소</strong>됩니다
          </span>
        </div>
      )}

      {/* 이름 뱃지 목록 */}
      {names.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {visible.map((name) => (
            <span
              key={name}
              className={cn(
                'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                'bg-gray-100 text-gray-700'
              )}
            >
              {name}
            </span>
          ))}
          {overflow > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-500">
              +{overflow}명
            </span>
          )}
        </div>
      )}
    </div>
  )
}
