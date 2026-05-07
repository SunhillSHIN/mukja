'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import {
  IconClipboardList,
  IconTicket,
  IconX,
  IconAlertTriangle,
  IconToolsKitchen2,
} from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

type OrderStatus =
  | 'CONFIRMED'
  | 'CANCELLED_BY_USER'
  | 'CANCELLED_AUTO'

interface OrderItem {
  id: string
  date: string
  menuChoice?: string
  status: OrderStatus
  cancelledAt?: string
}

interface OrdersResponse {
  ok: boolean
  data: OrderItem[]
}

interface CouponResponse {
  ok: boolean
  data: {
    remaining: number
    total: number
  }
}

interface YearlyStatsResponse {
  ok: boolean
  data: {
    year: number
    months: { month: number; count: number; confirmedCount: number; current: boolean }[]
    summary: {
      yearTotal: number
      monthlyAvg: number
      topMonth: { month: number; count: number } | null
    }
  }
}

// ── 상수 ──────────────────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear()
const CURRENT_MONTH = new Date().getMonth() + 1

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()}(${['일', '월', '화', '수', '목', '금', '토'][d.getDay()]})`
}

function getStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'CONFIRMED':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] border border-[#40B22C] text-[#40B22C] font-medium">
          신청
        </span>
      )
    case 'CANCELLED_AUTO':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] bg-[#FCDFD1] text-[#9A0E2A] font-medium">
          자동취소
        </span>
      )
    case 'CANCELLED_BY_USER':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] border border-[#D61D21] text-[#D61D21] font-medium">
          취소
        </span>
      )
    default:
      return null
  }
}

function getCouponChange(status: OrderStatus) {
  if (status === 'CANCELLED_AUTO' || status === 'CANCELLED_BY_USER') {
    return <span className="text-[13px] font-bold text-[#40B22C]">+1</span>
  }
  if (status === 'CONFIRMED') {
    return <span className="text-[13px] font-bold text-[#D61D21]">-1</span>
  }
  return null
}

function getCancelTime(item: OrderItem): string | null {
  if (!item.cancelledAt) return null
  const d = new Date(item.cancelledAt)
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${item.status === 'CANCELLED_AUTO' ? '자동취소' : '취소'}`
}

// ── SummaryCard ───────────────────────────────────────────────────────────────

interface SummaryCardProps {
  icon: React.ElementType
  label: string
  value: string
  color: 'primary' | 'danger' | 'warning'
}

function SummaryCard({ icon: Icon, label, value, color }: SummaryCardProps) {
  const iconColor =
    color === 'primary'
      ? 'text-[#036DB7]'
      : color === 'danger'
      ? 'text-[#D61D21]'
      : 'text-[#F98E02]'

  const valueColor =
    color === 'primary'
      ? 'text-[#242E40]'
      : color === 'danger'
      ? 'text-[#D61D21]'
      : 'text-[#F98E02]'

  return (
    <div className="bg-white border border-[#D9E1E5] rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] text-[#667085]">{label}</span>
        <Icon size={16} className={iconColor} />
      </div>
      <p className={`text-[28px] font-bold leading-none ${valueColor}`}>{value}</p>
    </div>
  )
}

// ── BarChart ──────────────────────────────────────────────────────────────────

const CHART_H = 120 // bar 영역 고정 높이 (px)

function BarChart({ data, currentMonth }: { data: number[]; currentMonth: number }) {
  const maxVal = Math.max(...data, 1)

  return (
    <div className="mt-4 flex gap-2">
      {/* Y축 레이블 */}
      <div
        className="flex flex-col justify-between text-right shrink-0"
        style={{ width: 20, height: CHART_H }}
      >
        {[maxVal, Math.ceil(maxVal / 2), 0].map((v, i) => (
          <span key={i} className="text-[10px] text-[#9CA3AF]">{v}</span>
        ))}
      </div>

      {/* 막대 영역 + X축 레이블 */}
      <div className="flex-1">
        {/* 막대 컨테이너 */}
        <div
          className="flex items-end gap-[3px] border-b border-[#E5E7EB]"
          style={{ height: CHART_H }}
        >
          {data.map((val, idx) => {
            const barH = Math.round((val / maxVal) * (CHART_H - 16)) // 16px: value 레이블 여백
            const isCurrentMonth = idx + 1 === currentMonth
            return (
              <div key={idx} className="flex-1 flex flex-col h-full">
                {/* value 레이블 영역 */}
                <div className="flex-1 flex items-end justify-center">
                  {val > 0 && (
                    <span className="text-[9px] text-[#667085] leading-none mb-0.5">{val}</span>
                  )}
                </div>
                {/* 막대 */}
                <div
                  style={{ height: Math.max(barH, val > 0 ? 4 : 0) }}
                  className={`w-full rounded-sm ${isCurrentMonth ? 'bg-[#036DB7]' : 'bg-[#5FC0E9]'}`}
                />
              </div>
            )
          })}
        </div>

        {/* X축 레이블 */}
        <div className="flex gap-[3px] mt-1">
          {data.map((_, idx) => (
            <div key={idx} className="flex-1 text-center">
              <span
                className={`text-[9px] ${
                  idx + 1 === currentMonth
                    ? 'text-[#036DB7] font-bold'
                    : 'text-[#9CA3AF]'
                }`}
              >
                {idx + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── OrderListItem ─────────────────────────────────────────────────────────────

function OrderListItem({ item }: { item: OrderItem }) {
  const cancelTime = getCancelTime(item)

  return (
    <li className="flex items-center gap-3 py-3 border-b border-[#D9E1E5] last:border-0">
      {/* 아이콘 */}
      <div className="w-10 h-10 bg-[#F7F9FC] rounded flex items-center justify-center shrink-0">
        <IconToolsKitchen2 size={18} className="text-[#036DB7]" />
      </div>

      {/* 내용 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#242E40]">{formatDate(item.date)}</span>
          {getStatusBadge(item.status)}
        </div>
        <p className="text-[12px] text-[#667085] mt-0.5 truncate">
          {item.menuChoice ? `${item.menuChoice} 메뉴` : '도시락'}
        </p>
        {cancelTime && (
          <p className="text-[11px] text-[#9CA3AF] mt-0.5">{cancelTime}</p>
        )}
      </div>

      {/* 쿠폰 변동 */}
      <div className="shrink-0">{getCouponChange(item.status)}</div>
    </li>
  )
}

// ── UsagePage ─────────────────────────────────────────────────────────────────

export default function UsagePage() {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')

  const { data: ordersData, isLoading: ordersLoading } = useQuery<OrdersResponse>({
    queryKey: ['orders-me', selectedYear, selectedMonth],
    queryFn: () =>
      apiGet<OrdersResponse>('/api/orders/me', {
        year: String(selectedYear),
        month: String(selectedMonth),
      }),
  })

  const { data: couponData } = useQuery<CouponResponse>({
    queryKey: ['coupon'],
    queryFn: () => apiGet<CouponResponse>('/api/coupons/me'),
    staleTime: 60_000,
  })

  const { data: statsData } = useQuery<YearlyStatsResponse>({
    queryKey: ['stats-yearly', selectedYear],
    queryFn: () => apiGet<YearlyStatsResponse>('/api/stats/yearly', { year: String(selectedYear) }),
    staleTime: 60_000,
  })

  const orders = ordersData?.data ?? []
  const sortedOrders = [...orders].sort((a, b) => {
    if (sortOrder === 'newest') return new Date(b.date).getTime() - new Date(a.date).getTime()
    return new Date(a.date).getTime() - new Date(b.date).getTime()
  })

  const couponRemaining = couponData?.data?.remaining ?? 0
  const couponTotal = couponData?.data?.total ?? 10

  const confirmedCount = orders.filter((o) => o.status === 'CONFIRMED').length
  const cancelledCount = orders.filter(
    (o) => o.status === 'CANCELLED_AUTO' || o.status === 'CANCELLED_BY_USER'
  ).length

  // 차트 데이터: 실제 API에서 가져온 연간 월별 신청 수
  const statsMonths = statsData?.data?.months
  const chartData = statsMonths
    ? statsMonths.map((m) => m.count)
    : Array(12).fill(0)

  const summary = statsData?.data?.summary
  const totalRequests = summary?.yearTotal ?? chartData.reduce((a, b) => a + b, 0)
  const avgPerMonth = summary?.monthlyAvg?.toFixed(1) ?? '0'
  const topMonth = summary?.topMonth
  const maxMonthLabel = topMonth ? `${topMonth.month}월 (${topMonth.count}건)` : '-'

  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)
  const yearOptions = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2]

  return (
    <div className="p-6 space-y-4 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#242E40]">사용 내역</h1>
          <p className="text-[13px] text-[#667085]">쿠폰 사용 이력 및 통계</p>
        </div>
        {/* 월 선택 */}
        <div className="flex gap-2">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>{m}월</option>
            ))}
          </select>
        </div>
      </div>

      {/* 4개 요약 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          icon={IconClipboardList}
          label="총 신청"
          value={`${confirmedCount}건`}
          color="primary"
        />
        <SummaryCard
          icon={IconTicket}
          label="잔여 쿠폰"
          value={`${couponRemaining} / ${couponTotal}개`}
          color="primary"
        />
        <SummaryCard
          icon={IconX}
          label="취소/자동취소"
          value={`${cancelledCount}건`}
          color="danger"
        />
        <SummaryCard
          icon={IconAlertTriangle}
          label="월말 소멸 예정"
          value={`${couponRemaining}개`}
          color="warning"
        />
      </div>

      {/* 차트 + 리스트 */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* 차트 카드 */}
        <div className="bg-white border border-[#D9E1E5] rounded-lg p-4 lg:flex-1">
          <h2 className="text-[15px] font-bold text-[#242E40]">월별 신청 횟수</h2>
          <p className="text-[12px] text-[#667085]">{selectedYear}년 누적 사용 통계 (단위: 건)</p>

          <BarChart data={chartData} currentMonth={selectedMonth} />

          {/* 통계 바 */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 bg-[#F7F9FC] rounded p-3 mt-3 text-[12px] text-[#667085]">
            <span>연 누적 신청 <b className="text-[#242E40]">{totalRequests}건</b></span>
            <span>월 평균 <b className="text-[#242E40]">{avgPerMonth}건</b></span>
            <span>최다 사용월 <b className="text-[#242E40]">{maxMonthLabel}</b></span>
          </div>
        </div>

        {/* 신청 내역 리스트 */}
        <div className="bg-white border border-[#D9E1E5] rounded-lg p-4 lg:w-[360px]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-[15px] font-bold text-[#242E40]">{selectedMonth}월 신청 내역</span>
              <span className="text-[12px] text-[#667085] ml-2">총 {orders.length}건</span>
            </div>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="h-7 px-2 border border-[#D0D5DD] rounded text-[12px] bg-white text-[#667085]"
            >
              <option value="newest">최신순</option>
              <option value="oldest">오래된순</option>
            </select>
          </div>

          {ordersLoading ? (
            <div className="h-32 flex items-center justify-center">
              <span className="text-[13px] text-[#667085]">불러오는 중…</span>
            </div>
          ) : sortedOrders.length === 0 ? (
            <div className="h-32 flex items-center justify-center">
              <span className="text-[13px] text-[#667085]">신청 내역이 없습니다</span>
            </div>
          ) : (
            <ul className="divide-y divide-[#F7F9FC]">
              {sortedOrders.map((order) => (
                <OrderListItem key={order.id} item={order} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
