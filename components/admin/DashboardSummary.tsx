'use client'

import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type OrderStatus = 'confirmed' | 'at-risk' | 'cancelled'

interface DayData {
  date: string
  totalCount: number
  menuACount: number
  menuBCount: number
  status: OrderStatus
}

interface MonthlyData {
  totalOrders: number
  autoCancelledDays: number
  usedCoupons: number
  issuedCoupons: number
  menuRegisteredDays: number
}

export interface DashboardData {
  today: DayData
  tomorrow: DayData
  monthly: MonthlyData
}

interface Props {
  data: DashboardData
}

const statusConfig: Record<OrderStatus, { label: string; bg: string; badge: string }> = {
  confirmed: {
    label: '확정',
    bg: 'bg-white',
    badge: 'bg-green-100 text-green-700',
  },
  'at-risk': {
    label: '위험',
    bg: 'bg-yellow-50 border-yellow-200',
    badge: 'bg-yellow-100 text-yellow-700',
  },
  cancelled: {
    label: '취소',
    bg: 'bg-red-50 border-red-200',
    badge: 'bg-red-100 text-red-700',
  },
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

function DayCard({ data, label }: { data: DayData; label: string }) {
  const cfg = statusConfig[data.status]
  return (
    <Card className={cn('border', cfg.bg)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-gray-500">{label}</CardTitle>
          <span
            className={cn(
              'text-xs font-semibold px-2 py-0.5 rounded-full',
              cfg.badge
            )}
          >
            {cfg.label}
          </span>
        </div>
        <p className="text-base font-bold text-[#0D2240]">{formatDate(data.date)}</p>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold text-[#036DB7]">{data.totalCount}</span>
          <span className="text-sm text-gray-500">건</span>
        </div>
        <div className="flex gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#036DB7] inline-block" />
            <span>메뉴A: <strong>{data.menuACount}</strong>건</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#0D2240] inline-block" />
            <span>메뉴B: <strong>{data.menuBCount}</strong>건</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardSummary({ data }: Props) {
  const { today, tomorrow, monthly } = data

  const monthlyStat = [
    { label: '총 주문', value: monthly.totalOrders, unit: '건' },
    { label: '자동취소일', value: monthly.autoCancelledDays, unit: '일' },
    { label: '쿠폰 사용', value: monthly.usedCoupons, unit: '건' },
    { label: '쿠폰 발급', value: monthly.issuedCoupons, unit: '건' },
    { label: '메뉴 등록일', value: monthly.menuRegisteredDays, unit: '일' },
  ]

  return (
    <div className="space-y-4">
      {/* 오늘/내일 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DayCard data={today} label="오늘 신청 현황" />
        <DayCard data={tomorrow} label="내일 신청 현황" />
      </div>

      {/* 이번달 요약 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-gray-500">이번달 요약</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {monthlyStat.map((s) => (
              <div
                key={s.label}
                className="flex flex-col items-center bg-gray-50 rounded-lg py-3 px-2"
              >
                <span className="text-2xl font-bold text-[#036DB7]">{s.value}</span>
                <span className="text-xs text-gray-400 mt-0.5">{s.unit}</span>
                <span className="text-xs font-medium text-gray-600 mt-1 text-center leading-tight">
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
