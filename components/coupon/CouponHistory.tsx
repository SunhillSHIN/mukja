'use client'

import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import { LoadingSpinner } from '@/components/common/LoadingSpinner'
import { cn } from '@/lib/utils'

interface CouponHistoryProps {
  year: number
}

interface MonthlyData {
  month: number       // 1~12
  used: number
  expired?: number    // 소멸
  remaining?: number  // 잔여
}

interface CouponHistoryResponse {
  data: MonthlyData[]
}

export function CouponHistory({ year }: CouponHistoryProps) {
  const currentMonth = new Date().getMonth() + 1 // 1~12

  const { data, isLoading, isError } = useQuery<CouponHistoryResponse>({
    queryKey: ['coupon-history', year],
    queryFn: () =>
      apiGet<CouponHistoryResponse>('/api/coupons/me/history', {
        year: String(year),
      }),
  })

  if (isLoading) return <LoadingSpinner />

  if (isError) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        데이터를 불러오지 못했습니다.
      </p>
    )
  }

  const monthMap = new Map<number, MonthlyData>()
  data?.data?.forEach((item) => monthMap.set(item.month, item))

  return (
    <ul className="space-y-2">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
        const item = monthMap.get(month)
        const used = item?.used ?? 0
        const isCurrent = month === currentMonth

        let subText = ''
        if (item) {
          if (typeof item.expired === 'number') {
            subText = `소멸 ${item.expired}개`
          } else if (typeof item.remaining === 'number') {
            subText = `잔여 ${item.remaining}개`
          }
        }

        return (
          <li
            key={month}
            className={cn(
              'flex items-center justify-between rounded-lg px-4 py-2.5 text-sm',
              isCurrent
                ? 'bg-[#036DB7]/10 font-semibold text-[#036DB7]'
                : 'bg-muted/50 text-foreground',
            )}
          >
            <span>{month}월</span>
            <span>
              {used}개 사용
              {subText && (
                <span className="ml-2 text-xs text-muted-foreground">
                  ({subText})
                </span>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
