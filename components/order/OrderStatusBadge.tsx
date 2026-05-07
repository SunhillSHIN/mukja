'use client'

import { Badge } from '@/components/ui/badge'

interface OrderStatusBadgeProps {
  status: 'CONFIRMED' | 'CANCELLED_BY_USER' | 'CANCELLED_AUTO'
}

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  if (status === 'CONFIRMED') {
    return (
      <Badge
        className="bg-[#036DB7] text-white hover:bg-[#036DB7]/90"
      >
        완료
      </Badge>
    )
  }

  if (status === 'CANCELLED_BY_USER') {
    return (
      <Badge variant="secondary">
        취소
      </Badge>
    )
  }

  // CANCELLED_AUTO
  return (
    <Badge variant="destructive" className="bg-red-500 text-white hover:bg-red-500/90">
      자동취소
    </Badge>
  )
}
