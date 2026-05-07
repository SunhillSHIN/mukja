'use client'

import { useState, useEffect, useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiGet, apiPost, apiDelete } from '@/lib/api-client'
import { useUserStore } from '@/stores/userStore'
import { WeeklyView } from '@/components/home/WeeklyView'
import { CalendarDay } from '@/components/calendar/MonthCalendar'
import {
  IconClock,
  IconAlertCircle,
  IconTicket,
  IconUsers,
  IconX,
  IconInfoCircle,
  IconToolsKitchen2,
  IconFileText,
  IconChevronLeft,
  IconChevronRight,
  IconCalendarEvent,
} from '@tabler/icons-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface CalendarResponse {
  ok: boolean
  data: CalendarDay[]
}

interface CouponResponse {
  ok: boolean
  data: {
    remaining: number
    total: number
    used: number
  }
}

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function getTodayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fmtDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function formatKorDate(dateStr: string): string {
  const parts = dateStr.split('-')
  const y = parseInt(parts[0])
  const m = parseInt(parts[1])
  const d = parseInt(parts[2])
  const date = new Date(y, m - 1, d)
  const days = ['일', '월', '화', '수', '목', '금', '토']
  return `${m}월 ${d}일 (${days[date.getDay()]})`
}

// ── TimeDeadlineCard ──────────────────────────────────────────────────────────

function TimeDeadlineCard() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!now) return null

  const pad = (n: number) => String(n).padStart(2, '0')
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

  const deadline = new Date(now)
  deadline.setHours(9, 0, 0, 0)
  const diffMs = deadline.getTime() - now.getTime()
  const isPastDeadline = diffMs <= 0
  const isWarning = !isPastDeadline && diffMs < 30 * 60 * 1000

  const diffMin = Math.floor(diffMs / 60000)
  const diffSec = Math.floor((diffMs % 60000) / 1000)
  const countdownStr = `마감까지 ${diffMin}분 ${pad(diffSec)}초`

  return (
    <div
      className="bg-white flex items-center gap-6 px-4"
      style={{ border: '1px solid #D9E1E5', borderRadius: 8, height: 48 }}
    >
      <div className="flex items-center gap-1.5">
        <IconClock size={14} style={{ color: '#667085' }} />
        <span style={{ fontSize: 12, color: '#667085' }}>현재</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: '#242E40' }}>{timeStr}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <IconAlertCircle size={14} style={{ color: isWarning ? '#D61D21' : '#F98E02' }} />
        {isPastDeadline ? (
          <span style={{ fontSize: 14, fontWeight: 600, color: '#667085' }}>오늘 마감 완료</span>
        ) : (
          <span style={{ fontSize: 14, fontWeight: 700, color: isWarning ? '#D61D21' : '#F98E02' }}>
            {countdownStr}
          </span>
        )}
      </div>
    </div>
  )
}

// ── CouponCard ─────────────────────────────────────────────────────────────────

function CouponCard({ remaining, total, used }: { remaining: number; total: number; used: number }) {
  const router = useRouter()
  const pct = total > 0 ? (used / total) * 100 : 0
  const isLow = remaining <= 3 && total > 0
  const now = new Date()
  const monthLabel = `${now.getFullYear()}년 ${now.getMonth() + 1}월`

  return (
    <div className="bg-white" style={{ border: '1px solid #D9E1E5', borderRadius: 8, padding: 16 }}>
      {/* 상단: 아이콘 + 쿠폰 수 + 버튼 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <IconTicket size={22} style={{ color: '#F98E02', flexShrink: 0 }} />
          <div className="min-w-0">
            <p style={{ fontSize: 11, color: '#667085' }}>{monthLabel} 잔여 쿠폰</p>
            <p style={{ fontSize: 26, fontWeight: 700, color: '#242E40', lineHeight: 1.1 }}>
              {remaining}
              <span style={{ fontSize: 13, color: '#667085', fontWeight: 400 }}> / {total}개</span>
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push('/usage')}
          className="shrink-0 hover:bg-[#ECFCFF] transition-colors"
          style={{ fontSize: 12, color: '#036DB7', border: '1px solid #D9E1E5', borderRadius: 6, padding: '6px 12px', whiteSpace: 'nowrap' }}
        >
          사용 이력 &gt;
        </button>
      </div>

      {/* 하단: 프로그레스 바 + 통계 */}
      <div className="mt-3">
        <div className="rounded-full overflow-hidden" style={{ height: 6, backgroundColor: '#F7F9FC' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: isLow ? '#D61D21' : '#036DB7' }} />
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <span style={{ fontSize: 11, color: '#667085' }}>사용 {used}개</span>
          <span style={{ fontSize: 11, color: '#D0D5DD' }}>·</span>
          <span style={{ fontSize: 11, color: '#667085' }}>월말 자동 소멸</span>
        </div>
      </div>
    </div>
  )
}

// ── DetailPanel ───────────────────────────────────────────────────────────────

function DetailPanel({
  date,
  calendarDay,
  onOrderSuccess,
  onCancelSuccess,
}: {
  date: string
  calendarDay: CalendarDay | null
  onOrderSuccess: () => void
  onCancelSuccess: () => void
}) {
  const [isOrdering, setIsOrdering] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  const parts = date.split('-')
  const mm = parseInt(parts[1])
  const dd = parseInt(parts[2])
  const shortLabel = `${mm}월 ${dd}일`
  const dateLabel = formatKorDate(date)

  // 미래 날짜 여부 (신청 오픈 전 판단용)
  const todayStr = getTodayStr()
  const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]))
  const todayParts = todayStr.split('-')
  const todayObj = new Date(parseInt(todayParts[0]), parseInt(todayParts[1]) - 1, parseInt(todayParts[2]))
  const isFutureDate = dateObj > todayObj

  const handleOrder = async () => {
    setIsOrdering(true)
    try {
      await apiPost('/api/orders', { date, menu_choice: 'A' })
      onOrderSuccess()
      toast.success(`${shortLabel} 점심 신청 완료`, { description: '쿠폰 1개가 사용되었습니다.' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '신청에 실패했습니다.'
      toast.error(msg)
    } finally {
      setIsOrdering(false)
    }
  }

  const handleCancelConfirm = async () => {
    if (!calendarDay?.myOrder) return
    setIsCancelling(true)
    try {
      await apiDelete(`/api/orders/${calendarDay.myOrder.id}`)
      setCancelDialogOpen(false)
      onCancelSuccess()
      toast.success('취소 완료 (쿠폰 +1)')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '취소에 실패했습니다.'
      toast.error(msg)
    } finally {
      setIsCancelling(false)
    }
  }

  if (!calendarDay) {
    return (
      <div className="bg-white flex items-center justify-center" style={{ border: '1px solid #D9E1E5', borderRadius: 8, padding: 20, minHeight: 200 }}>
        <span style={{ fontSize: 13, color: '#667085' }}>날짜를 선택해 주세요</span>
      </div>
    )
  }

  const { isWeekend, isHoliday, holidayName, isAvailable, hasMenu, myOrder, orderCount } = calendarDay
  const underMinimum = orderCount < 3
  const shortage = 3 - orderCount

  // 신청 오픈 전 (미래 + 신청불가 + 평일)
  const isBeyondWindow = !isAvailable && isFutureDate && !isWeekend && !isHoliday

  return (
    <div className="bg-white" style={{ border: '1px solid #D9E1E5', borderRadius: 8, padding: 20 }}>
      <p style={{ fontSize: 12, color: '#667085' }}>선택한 날짜</p>
      <p style={{ fontSize: 24, fontWeight: 700, color: '#242E40', marginTop: 2 }}>{dateLabel}</p>

      {(isWeekend || isHoliday) ? (
        <div className="flex items-center justify-center" style={{ marginTop: 16, borderRadius: 8, backgroundColor: '#F7F9FC', height: 80 }}>
          <span style={{ fontSize: 13, color: '#667085' }}>
            {isHoliday ? `공휴일${holidayName ? ` — ${holidayName}` : ''}` : '주말은 운영하지 않습니다'}
          </span>
        </div>
      ) : isBeyondWindow ? (
        <div className="flex flex-col items-center justify-center gap-2" style={{ marginTop: 16, borderRadius: 8, backgroundColor: '#F7F9FC', height: 80 }}>
          <IconCalendarEvent size={20} style={{ color: '#9CA3AF' }} />
          <span style={{ fontSize: 13, color: '#667085' }}>신청 오픈 전입니다</span>
        </div>
      ) : !isAvailable ? (
        <div className="flex flex-col items-center justify-center gap-1" style={{ marginTop: 16, borderRadius: 8, backgroundColor: '#F7F9FC', height: 80 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#667085' }}>신청 마감</span>
          <span style={{ fontSize: 11, color: '#9CA3AF' }}>09:00 이후 변경 불가</span>
        </div>
      ) : (
        <>
          {/* 신청자 박스 */}
          <div style={{ marginTop: 12, backgroundColor: '#FFF1CC', borderRadius: 8, padding: 12 }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <IconUsers size={14} style={{ color: '#F98E02' }} />
                <span style={{ fontSize: 13, color: '#242E40' }}>현재 신청자</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#242E40' }}>{orderCount} / 3명</span>
            </div>
            {underMinimum && (
              <p style={{ fontSize: 12, color: '#F98E02', marginTop: 6 }}>
                ⚠ 3명 미달 시 09:00 자동 취소 ({shortage}명 부족)
              </p>
            )}
          </div>

          {/* 메뉴 카드 */}
          {hasMenu ? (
            <div className="flex items-center gap-3" style={{ marginTop: 12, backgroundColor: '#F7F9FC', borderRadius: 8, padding: 12 }}>
              <div className="flex items-center justify-center shrink-0" style={{ width: 56, height: 56, backgroundColor: '#FFFFFF', borderRadius: 6, border: '1px solid #D9E1E5' }}>
                <IconToolsKitchen2 size={24} style={{ color: '#036DB7' }} />
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#242E40' }}>{calendarDay.menu?.nameA ?? '도시락'}</p>
                <p style={{ fontSize: 12, color: '#667085', marginTop: 2 }}>메뉴 A</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center" style={{ marginTop: 12, backgroundColor: '#F7F9FC', borderRadius: 8, padding: 12 }}>
              <p style={{ fontSize: 13, color: '#667085' }}>메뉴 미등록</p>
            </div>
          )}

          {/* 신청/취소 버튼 */}
          {myOrder ? (
            <>
              <button
                onClick={() => setCancelDialogOpen(true)}
                disabled={isCancelling}
                className="flex items-center justify-center gap-1.5 w-full transition-colors disabled:opacity-60"
                style={{ marginTop: 12, height: 48, borderRadius: 6, backgroundColor: '#D61D21', color: '#FFFFFF', fontSize: 14, fontWeight: 600 }}
              >
                <IconX size={14} />
                신청 취소
              </button>

              <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent showCloseButton={false}>
                  <DialogHeader>
                    <DialogTitle>신청을 취소할까요?</DialogTitle>
                    <DialogDescription>{shortLabel} 도시락 신청을 취소합니다. 쿠폰이 반환됩니다.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>돌아가기</DialogClose>
                    <Button variant="destructive" style={{ backgroundColor: '#D61D21', color: '#FFFFFF' }} onClick={handleCancelConfirm} disabled={isCancelling}>
                      {isCancelling ? '취소 중…' : '취소 확인'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <button
              onClick={handleOrder}
              disabled={isOrdering}
              className="w-full transition-colors disabled:opacity-60 hover:bg-[#02549D]"
              style={{ marginTop: 12, height: 48, borderRadius: 6, backgroundColor: '#036DB7', color: '#FFFFFF', fontSize: 14, fontWeight: 600 }}
            >
              {isOrdering ? '신청 중…' : '신청하기'}
            </button>
          )}

          <p style={{ marginTop: 12, fontSize: 12, color: '#667085', textAlign: 'center' }}>
            당일 09:00까지 신청/취소 가능합니다
          </p>
          <div className="flex items-center justify-center gap-1.5" style={{ marginTop: 8 }}>
            <IconInfoCircle size={13} style={{ color: '#036DB7' }} />
            <p style={{ fontSize: 11, color: '#036DB7' }}>캘린더에서 더블클릭하면 빠르게 신청할 수 있어요</p>
          </div>
        </>
      )}
    </div>
  )
}

// ── MenuModal (식단표) ─────────────────────────────────────────────────────────

function MenuModal({ year, month, calendarData, onClose }: { year: number; month: number; calendarData: CalendarDay[]; onClose: () => void }) {
  const menuDays = calendarData.filter(d => d.hasMenu && d.menu)
  const dayLabels = ['일', '월', '화', '수', '목', '금', '토']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <div className="bg-white rounded-lg overflow-hidden flex flex-col" style={{ width: 460, maxHeight: '80vh' }}>
        <div className="flex items-center justify-between px-5" style={{ height: 52, borderBottom: '1px solid #D9E1E5', flexShrink: 0 }}>
          <div className="flex items-center gap-2">
            <IconFileText size={16} style={{ color: '#036DB7' }} />
            <span style={{ fontSize: 15, fontWeight: 600, color: '#242E40' }}>{year}년 {month}월 식단표</span>
          </div>
          <button onClick={onClose} className="hover:bg-[#F7F9FC] rounded p-1 transition-colors">
            <IconX size={18} style={{ color: '#667085' }} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 flex flex-col gap-2">
          {menuDays.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12">
              <IconToolsKitchen2 size={32} style={{ color: '#D0D5DD' }} />
              <p style={{ fontSize: 13, color: '#9CA3AF' }}>등록된 메뉴가 없습니다</p>
            </div>
          ) : menuDays.map(d => {
            const dateObj = new Date(d.date + 'T00:00:00')
            const dayLabel = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일 (${dayLabels[dateObj.getDay()]})`
            return (
              <div key={d.date} className="flex items-start gap-3 rounded-lg p-3" style={{ backgroundColor: '#F7F9FC', border: '1px solid #DFE7EB' }}>
                <div style={{ width: 88, minWidth: 88, fontSize: 12, color: '#667085', fontWeight: 500, paddingTop: 1 }}>
                  {dayLabel}
                </div>
                <div className="flex flex-col gap-0.5">
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#242E40' }}>A. {d.menu!.nameA}</span>
                  {d.menu!.nameB && <span style={{ fontSize: 12, color: '#667085' }}>B. {d.menu!.nameB}</span>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="px-4 py-3 flex justify-end" style={{ borderTop: '1px solid #D9E1E5', flexShrink: 0 }}>
          <button onClick={onClose} className="hover:bg-[#F7F9FC] transition-colors" style={{ height: 36, padding: '0 16px', border: '1px solid #D0D5DD', borderRadius: 6, fontSize: 13, color: '#667085' }}>
            닫기
          </button>
        </div>
      </div>
    </div>
  )
}

// ── CalendarBody ──────────────────────────────────────────────────────────────

interface CalendarBodyProps {
  year: number
  month: number
  calendarData: CalendarDay[]
  selectedDate: string
  onSelectDate: (date: string) => void
  onDoubleClickDate?: (date: string) => void
}

const MIN_ORDER = 3

function CalendarBody({ year, month, calendarData, selectedDate, onSelectDate, onDoubleClickDate }: CalendarBodyProps) {
  const todayStr = getTodayStr()
  const todayParts = todayStr.split('-')
  const todayObj = new Date(parseInt(todayParts[0]), parseInt(todayParts[1]) - 1, parseInt(todayParts[2]))

  const dataMap = new Map<string, CalendarDay>()
  for (const d of calendarData) dataMap.set(d.date, d)

  const firstDow = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()
  const prevMonthLastDate = new Date(year, month - 1, 0).getDate()

  type Cell = { day: number; currentMonth: boolean; year: number; month: number }
  const cells: Cell[] = [
    ...Array.from({ length: firstDow }, (_, i) => ({
      day: prevMonthLastDate - (firstDow - 1 - i),
      currentMonth: false,
      year: month === 1 ? year - 1 : year,
      month: month === 1 ? 12 : month - 1,
    })),
    ...Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, currentMonth: true, year, month })),
  ]
  const remainder = cells.length % 7
  if (remainder !== 0) {
    const nextM = month === 12 ? 1 : month + 1
    const nextY = month === 12 ? year + 1 : year
    for (let i = 1; i <= 7 - remainder; i++) cells.push({ day: i, currentMonth: false, year: nextY, month: nextM })
  }

  const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

  return (
    <div>
      {/* 요일 헤더 */}
      <div className="grid grid-cols-7" style={{ borderBottom: '1px solid #D9E1E5' }}>
        {DAY_LABELS.map((label, idx) => (
          <div key={label} className="text-center py-2" style={{ fontSize: 11, fontWeight: 500, color: idx === 0 || idx === 6 ? '#EF4444' : '#667085' }}>
            {label}
          </div>
        ))}
      </div>

      {/* 날짜 그리드 */}
      <div className="grid grid-cols-7" style={{ borderTop: '1px solid #D9E1E5' }}>
        {cells.map((cell, idx) => {
          const colIdx = idx % 7

          // 이전/다음 달 셀 — 회색으로만 표시
          if (!cell.currentMonth) {
            return (
              <div
                key={`other-${idx}`}
                className="border-r border-b"
                style={{ minHeight: 96, padding: '8px 6px', backgroundColor: '#FAFAFA', borderColor: '#F0F0F0' }}
              >
                <span style={{ fontSize: 12, color: '#D0D5DD' }}>{cell.day}</span>
              </div>
            )
          }

          const dateStr = fmtDate(year, month, cell.day)
          const data = dataMap.get(dateStr)
          const isToday = dateStr === todayStr
          const isSelected = dateStr === selectedDate
          const isSunSat = colIdx === 0 || colIdx === 6
          const isWeekendOrHoliday = data?.isWeekend || data?.isHoliday

          const cellDateObj = new Date(year, month - 1, cell.day)
          const isFuture = cellDateObj > todayObj

          // 날짜 숫자 색상
          let numColor = '#242E40'
          if (isWeekendOrHoliday) numColor = '#D0D5DD'
          else if (isSunSat) numColor = '#EF4444'
          else if (!data?.isAvailable && !isFuture) numColor = '#9CA3AF'

          // 상태 배지
          type Badge = { label: string; bg: string; color: string; border?: boolean }
          let badge: Badge | null = null
          if (!isWeekendOrHoliday && data) {
            if (data.myOrder && !data.isAvailable && !isFuture) {
              badge = { label: '완료', bg: '#F3F4F6', color: '#9CA3AF' }
            } else if (data.myOrder && data.isAvailable) {
              badge = { label: '신청', bg: '#40B22C', color: '#FFFFFF' }
            } else if (data.isAvailable && data.hasMenu) {
              badge = { label: '신청가능', bg: 'transparent', color: '#036DB7', border: true }
            } else if (!data.isAvailable && isFuture) {
              badge = { label: '오픈 전', bg: 'transparent', color: '#9CA3AF', border: true }
            }
          }

          return (
            <button
              key={dateStr}
              onClick={() => onSelectDate(dateStr)}
              onDoubleClick={() => {
                if (data?.isAvailable && !data?.myOrder && onDoubleClickDate) onDoubleClickDate(dateStr)
              }}
              className="flex flex-col text-left border-r border-b transition-colors"
              style={{
                minHeight: 96,
                padding: '6px 6px 4px',
                borderColor: '#F0F0F0',
                backgroundColor: isSelected ? '#ECFCFF' : isToday && !isSelected ? '#F0F9FF' : undefined,
              }}
              onMouseEnter={e => { if (!isSelected) e.currentTarget.style.backgroundColor = '#F7F9FC' }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = isSelected ? '#ECFCFF' : isToday ? '#F0F9FF' : '' }}
            >
              {/* 날짜 + 배지 */}
              <div className="flex items-start justify-between w-full gap-1">
                <span
                  className="flex items-center justify-center rounded-full flex-shrink-0"
                  style={{
                    width: 24, height: 24,
                    fontSize: 12, fontWeight: isToday ? 700 : 500,
                    backgroundColor: isToday ? '#036DB7' : 'transparent',
                    color: isToday ? '#FFFFFF' : numColor,
                  }}
                >
                  {cell.day}
                </span>
                {badge && (
                  <span
                    className="text-[9px] font-semibold leading-tight flex-shrink-0"
                    style={{
                      padding: '1px 5px', borderRadius: 9999, marginTop: 2,
                      backgroundColor: badge.bg,
                      color: badge.color,
                      border: badge.border ? `1px solid ${badge.color}` : 'none',
                    }}
                  >
                    {badge.label}
                  </span>
                )}
              </div>

              {/* 공휴일 이름 */}
              {data?.isHoliday && data.holidayName && (
                <span className="truncate w-full mt-0.5 leading-tight" style={{ fontSize: 9, color: '#EF4444' }}>
                  {data.holidayName}
                </span>
              )}

              {/* 메뉴명 */}
              {!isWeekendOrHoliday && data?.hasMenu && data.menu && (
                <span className="leading-tight mt-1 line-clamp-2" style={{ fontSize: 10, color: '#374151' }}>
                  {data.menu.nameA}
                </span>
              )}

              {/* 신청자 수 / 상태 */}
              {!isWeekendOrHoliday && data && (
                <div className="mt-auto pt-1">
                  {data.isAvailable ? (
                    <div className="flex items-center gap-0.5" style={{ fontSize: 9, color: data.isUnderMinimum ? '#F98E02' : '#9CA3AF' }}>
                      <IconUsers size={9} />
                      <span>{data.orderCount}/{MIN_ORDER}</span>
                      {data.isUnderMinimum && <span> ⚠</span>}
                    </div>
                  ) : !isFuture && data.orderCount > 0 ? (
                    <div className="flex items-center gap-0.5" style={{ fontSize: 9, color: '#D0D5DD' }}>
                      <IconUsers size={9} />
                      <span>{data.orderCount}명</span>
                    </div>
                  ) : null}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── CalendarSection ───────────────────────────────────────────────────────────

interface CalendarSectionProps {
  year: number
  month: number
  calendarData: CalendarDay[]
  selectedDate: string
  onSelectDate: (date: string) => void
  onMonthChange: (year: number, month: number) => void
  isLoading: boolean
  isError: boolean
  onDoubleClickDate?: (date: string) => void
}

function CalendarSection({ year, month, calendarData, selectedDate, onSelectDate, onMonthChange, isLoading, isError, onDoubleClickDate }: CalendarSectionProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [menuModalOpen, setMenuModalOpen] = useState(false)

  const handlePrev = () => { if (month === 1) onMonthChange(year - 1, 12); else onMonthChange(year, month - 1) }
  const handleNext = () => { if (month === 12) onMonthChange(year + 1, 1); else onMonthChange(year, month + 1) }

  const LEGEND = [
    { label: '신청', bg: '#40B22C', color: '#FFFFFF', border: false },
    { label: '신청가능', bg: 'transparent', color: '#036DB7', border: true },
    { label: '완료', bg: '#F3F4F6', color: '#9CA3AF', border: false },
    { label: '미달', icon: '⚠', color: '#F98E02' },
    { label: '오픈 전', bg: 'transparent', color: '#9CA3AF', border: true },
  ]

  return (
    <div className="flex-1 bg-white overflow-hidden" style={{ border: '1px solid #D9E1E5', borderRadius: 8 }}>
      {/* 헤더 */}
      <div className="flex items-center justify-between px-4" style={{ height: 52, borderBottom: '1px solid #D9E1E5' }}>
        <div className="flex items-center gap-2">
          <button onClick={handlePrev} className="p-1 rounded hover:bg-[#F7F9FC] transition-colors">
            <IconChevronLeft size={16} style={{ color: '#667085' }} />
          </button>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#242E40' }}>{year}년 {month}월</span>
          <button onClick={handleNext} className="p-1 rounded hover:bg-[#F7F9FC] transition-colors">
            <IconChevronRight size={16} style={{ color: '#667085' }} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-md p-0.5" style={{ backgroundColor: '#F7F9FC' }}>
            {(['month', 'week'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className="rounded transition-colors"
                style={{
                  padding: '4px 12px', fontSize: 12,
                  backgroundColor: viewMode === mode ? '#FFFFFF' : 'transparent',
                  color: viewMode === mode ? '#036DB7' : '#667085',
                  fontWeight: viewMode === mode ? 600 : 400,
                  boxShadow: viewMode === mode ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                }}
              >
                {mode === 'month' ? '월간' : '주간'}
              </button>
            ))}
          </div>

          <button
            onClick={() => setMenuModalOpen(true)}
            className="flex items-center gap-1 hover:bg-[#ECFCFF] transition-colors"
            style={{ height: 28, padding: '0 10px', border: '1px solid #D0D5DD', borderRadius: 4, fontSize: 12, color: '#667085' }}
          >
            <IconFileText size={14} />
            식단표
          </button>
        </div>
      </div>

      {/* 바디 */}
      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <span style={{ fontSize: 13, color: '#667085' }}>불러오는 중…</span>
        </div>
      ) : isError ? (
        <div className="h-64 flex items-center justify-center">
          <span style={{ fontSize: 13, color: '#D61D21' }}>캘린더를 불러오지 못했습니다</span>
        </div>
      ) : viewMode === 'month' ? (
        <CalendarBody
          year={year} month={month} calendarData={calendarData}
          selectedDate={selectedDate} onSelectDate={onSelectDate} onDoubleClickDate={onDoubleClickDate}
        />
      ) : (
        <div className="p-3">
          <WeeklyView calendarData={calendarData} selectedDate={selectedDate} onSelectDate={onSelectDate} />
        </div>
      )}

      {/* 범례 */}
      {viewMode === 'month' && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4" style={{ minHeight: 36, borderTop: '1px solid #D9E1E5', backgroundColor: '#F9FAFB', paddingTop: 6, paddingBottom: 6 }}>
          {LEGEND.map(item => (
            <div key={item.label} className="flex items-center gap-1">
              {'icon' in item ? (
                <span style={{ fontSize: 10, color: item.color }}>{item.icon}</span>
              ) : (
                <span style={{
                  padding: '1px 5px', borderRadius: 9999, fontSize: 9, fontWeight: 600,
                  backgroundColor: item.bg, color: item.color,
                  border: item.border ? `1px solid ${item.color}` : 'none',
                }}>
                  {item.label}
                </span>
              )}
              <span style={{ fontSize: 10, color: '#9CA3AF' }}>{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* 식단표 모달 */}
      {menuModalOpen && (
        <MenuModal year={year} month={month} calendarData={calendarData} onClose={() => setMenuModalOpen(false)} />
      )}
    </div>
  )
}

// ── HomePage ──────────────────────────────────────────────────────────────────

export default function HomePage() {
  const today = new Date()
  const todayStr = getTodayStr()

  const [selectedYear, setSelectedYear] = useState(today.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)

  const queryClient = useQueryClient()
  const setCouponRemaining = useUserStore((s) => s.setCouponRemaining)

  const { data: calendarData, isLoading: calendarLoading, isError: calendarError } = useQuery<CalendarResponse>({
    queryKey: ['calendar', selectedYear, selectedMonth],
    queryFn: () => apiGet<CalendarResponse>('/api/calendar', { year: String(selectedYear), month: String(selectedMonth) }),
    staleTime: 30_000,
  })

  const { data: couponData } = useQuery<CouponResponse>({
    queryKey: ['coupon'],
    queryFn: () => apiGet<CouponResponse>('/api/coupons/me'),
    staleTime: 60_000,
  })

  useEffect(() => {
    if (couponData?.data) setCouponRemaining(couponData.data.remaining)
  }, [couponData, setCouponRemaining])

  const days = calendarData?.data ?? []
  const selectedCalendarDay = days.find((d) => d.date === selectedDate) ?? null

  const handleMonthChange = (year: number, month: number) => {
    setSelectedYear(year)
    setSelectedMonth(month)
  }

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['calendar'] })
    queryClient.invalidateQueries({ queryKey: ['coupon'] })
  }, [queryClient])

  return (
    <div className="p-6 space-y-4 min-h-full" style={{ backgroundColor: '#F9FAFB' }}>
      {/* 타이틀 + 시간 카드 */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#242E40' }}>점심 신청</h1>
          <p style={{ fontSize: 13, color: '#667085', marginTop: 2 }}>
            {today.getFullYear()}년 {today.getMonth() + 1}월 {today.getDate()}일 · 내일 메뉴를 미리 신청하세요
          </p>
        </div>
        <div className="hidden md:block"><TimeDeadlineCard /></div>
      </div>
      <div className="md:hidden"><TimeDeadlineCard /></div>

      {/* 캘린더 + 디테일 패널 + 쿠폰 카드 */}
      <div className="flex flex-col lg:flex-row gap-4">
        <CalendarSection
          year={selectedYear} month={selectedMonth} calendarData={days}
          selectedDate={selectedDate} onSelectDate={setSelectedDate}
          onMonthChange={handleMonthChange} isLoading={calendarLoading} isError={calendarError}
          onDoubleClickDate={async (date) => {
            try {
              await apiPost('/api/orders', { date, menu_choice: 'A' })
              invalidate()
              toast.success(`${date.slice(5).replace('-', '월 ')}일 신청 완료`)
            } catch (err: unknown) {
              toast.error(err instanceof Error ? err.message : '신청 실패')
            }
          }}
        />
        <div className="w-full lg:w-[360px] shrink-0 flex flex-col gap-4">
          <DetailPanel date={selectedDate} calendarDay={selectedCalendarDay} onOrderSuccess={invalidate} onCancelSuccess={invalidate} />
          <CouponCard remaining={couponData?.data?.remaining ?? 0} total={couponData?.data?.total ?? 10} used={couponData?.data?.used ?? 0} />
        </div>
      </div>
    </div>
  )
}
