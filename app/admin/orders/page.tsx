'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import { IconDownload, IconList } from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface OrderItem {
  id: string
  date: string // ISO
  userId: string
  userName: string
  department: string | null
  email: string
  employeeNumber: string | null
  menuChoice: 'A' | 'B'
  status: 'CONFIRMED' | 'CANCELLED_BY_USER' | 'CANCELLED_AUTO'
  cancelledAt: string | null
  createdAt: string
}

interface OrdersResponse {
  ok: boolean
  data: OrderItem[]
}

// ── 상수 ──────────────────────────────────────────────────────────────────────

const NOW = new Date()
const CURRENT_YEAR = NOW.getFullYear()
const CURRENT_MONTH = NOW.getMonth() + 1

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토']

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function padMonth(m: number) {
  return String(m).padStart(2, '0')
}

function padDay(d: number) {
  return String(d).padStart(2, '0')
}

/** UTC 날짜 기준으로 "5월 6일 (수)" 형식 반환 */
function formatDateKR(isoDate: string): string {
  const d = new Date(isoDate)
  const month = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  const dow = DAY_NAMES[d.getUTCDay()]
  return `${month}월 ${day}일 (${dow})`
}

/** 월의 첫날 (YYYY-MM-DD) */
function firstDayOfMonth(year: number, month: number): string {
  return `${year}-${padMonth(month)}-01`
}

/** 월의 마지막날 (YYYY-MM-DD) */
function lastDayOfMonth(year: number, month: number): string {
  const last = new Date(year, month, 0).getDate()
  return `${year}-${padMonth(month)}-${padDay(last)}`
}

// ── StatusBadge ───────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderItem['status'] }) {
  if (status === 'CONFIRMED') {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
        style={{ color: '#40B22C', background: '#ECFDF3' }}
      >
        확정
      </span>
    )
  }
  if (status === 'CANCELLED_BY_USER') {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
        style={{ color: '#667085', background: '#F2F4F7' }}
      >
        본인취소
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold"
      style={{ color: '#F98E02', background: '#FFF8EC' }}
    >
      자동취소
    </span>
  )
}

// ── AdminOrdersPage ───────────────────────────────────────────────────────────

export default function AdminOrdersPage() {
  const [tab, setTab] = useState<'monthly' | 'range'>('monthly')

  // 월별 필터
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)

  // 기간별 필터
  const [fromDate, setFromDate] = useState(() => firstDayOfMonth(CURRENT_YEAR, CURRENT_MONTH))
  const [toDate, setToDate] = useState(() => lastDayOfMonth(CURRENT_YEAR, CURRENT_MONTH))

  const yearOptions = [CURRENT_YEAR + 1, CURRENT_YEAR, CURRENT_YEAR - 1]
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)

  // 실제 쿼리에 사용할 from/to 계산
  const queryFrom =
    tab === 'monthly' ? firstDayOfMonth(selectedYear, selectedMonth) : fromDate
  const queryTo =
    tab === 'monthly' ? lastDayOfMonth(selectedYear, selectedMonth) : toDate

  const { data, isLoading, isError } = useQuery<OrdersResponse>({
    queryKey: ['admin-orders', queryFrom, queryTo],
    queryFn: () =>
      apiGet<OrdersResponse>('/api/admin/orders', {
        from: queryFrom,
        to: queryTo,
      }),
    enabled: !!queryFrom && !!queryTo,
  })

  const orders = data?.data ?? []
  const totalCount = orders.length
  const confirmedCount = orders.filter((o) => o.status === 'CONFIRMED').length
  const cancelledCount = orders.filter(
    (o) => o.status === 'CANCELLED_BY_USER' || o.status === 'CANCELLED_AUTO',
  ).length

  function handleExport() {
    const params = new URLSearchParams({ from: queryFrom, to: queryTo })
    window.location.href = `/api/admin/orders/export?${params.toString()}`
  }

  /** 기간별 모드에서 from 변경 시 93일 제한 적용 */
  function handleFromChange(value: string) {
    setFromDate(value)
    // to가 from보다 이전이거나 93일 초과 시 to를 조정
    if (value) {
      const fromMs = new Date(value).getTime()
      const toMs = new Date(toDate).getTime()
      const maxTo = fromMs + 93 * 24 * 60 * 60 * 1000
      if (toMs < fromMs || toMs > maxTo) {
        const adjusted = new Date(Math.min(maxTo, fromMs + 30 * 24 * 60 * 60 * 1000))
        setToDate(adjusted.toISOString().slice(0, 10))
      }
    }
  }

  /** 기간별 모드에서 to 변경 시 93일 제한 적용 */
  function handleToChange(value: string) {
    if (!value) { setToDate(value); return }
    const fromMs = new Date(fromDate).getTime()
    const toMs = new Date(value).getTime()
    const maxTo = fromMs + 93 * 24 * 60 * 60 * 1000
    if (toMs > maxTo) {
      setToDate(new Date(maxTo).toISOString().slice(0, 10))
    } else {
      setToDate(value)
    }
  }

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <IconList size={22} className="text-[#036DB7]" />
          <div>
            <h1 className="text-[22px] font-bold text-[#242E40]">전체 주문 내역</h1>
            <p className="text-[13px] text-[#667085]">
              전체 임직원의 도시락 신청 내역을 조회하고 엑셀로 다운로드합니다
            </p>
          </div>
        </div>
      </div>

      {/* 필터 바 */}
      <div className="bg-white border border-[#D9E1E5] rounded-xl p-4 flex flex-wrap items-center gap-3">
        {/* 탭 토글 */}
        <div className="flex rounded-lg border border-[#D0D5DD] overflow-hidden">
          <button
            onClick={() => setTab('monthly')}
            className={`px-4 py-2 text-[13px] font-medium transition-colors ${
              tab === 'monthly'
                ? 'bg-[#036DB7] text-white'
                : 'bg-white text-[#667085] hover:bg-[#F9FAFB]'
            }`}
          >
            월별
          </button>
          <button
            onClick={() => setTab('range')}
            className={`px-4 py-2 text-[13px] font-medium transition-colors border-l border-[#D0D5DD] ${
              tab === 'range'
                ? 'bg-[#036DB7] text-white'
                : 'bg-white text-[#667085] hover:bg-[#F9FAFB]'
            }`}
          >
            기간별
          </button>
        </div>

        {/* 월별 필터 */}
        {tab === 'monthly' && (
          <>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}월
                </option>
              ))}
            </select>
          </>
        )}

        {/* 기간별 필터 */}
        {tab === 'range' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleFromChange(e.target.value)}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            />
            <span className="text-[13px] text-[#667085]">~</span>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max={
                fromDate
                  ? new Date(new Date(fromDate).getTime() + 93 * 24 * 60 * 60 * 1000)
                      .toISOString()
                      .slice(0, 10)
                  : undefined
              }
              onChange={(e) => handleToChange(e.target.value)}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            />
            <span className="text-[11px] text-[#667085]">최대 93일</span>
          </div>
        )}

        {/* 엑셀 다운로드 버튼 */}
        <button
          onClick={handleExport}
          className="ml-auto flex items-center gap-1.5 h-9 px-4 bg-[#036DB7] hover:bg-[#025a9a] text-white text-[13px] font-medium rounded transition-colors"
        >
          <IconDownload size={15} />
          엑셀 다운로드
        </button>
      </div>

      {/* 로딩 / 에러 / 데이터 */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
          불러오는 중…
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center h-40 text-[13px] text-[#D61D21]">
          데이터를 불러오는데 실패했습니다
        </div>
      ) : (
        <>
          {/* 요약 행 */}
          <div className="flex items-center gap-4 text-[13px] text-[#667085]">
            <span>
              총{' '}
              <strong className="text-[#242E40] font-semibold">{totalCount}건</strong>
            </span>
            <span className="text-[#D0D5DD]">|</span>
            <span>
              확정{' '}
              <strong className="font-semibold" style={{ color: '#40B22C' }}>
                {confirmedCount}건
              </strong>
            </span>
            <span className="text-[#D0D5DD]">|</span>
            <span>
              취소{' '}
              <strong className="text-[#667085] font-semibold">{cancelledCount}건</strong>
            </span>
          </div>

          {/* 테이블 */}
          <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
            {orders.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-[13px] text-[#667085]">
                해당 기간 데이터가 없습니다
              </div>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      날짜
                    </th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      이름
                    </th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      부서
                    </th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      이메일
                    </th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      메뉴
                    </th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">
                      상태
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]"
                    >
                      <td className="px-4 py-3 text-[#242E40] whitespace-nowrap">
                        {formatDateKR(order.date)}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#242E40]">
                        {order.userName}
                      </td>
                      <td className="px-4 py-3 text-[#667085]">
                        {order.department ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-[#667085]">{order.email}</td>
                      <td className="px-4 py-3 text-[#242E40]">
                        {order.menuChoice === 'A' ? 'A메뉴' : 'B메뉴'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  )
}
