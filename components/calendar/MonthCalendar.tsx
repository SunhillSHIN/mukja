'use client'

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

export interface CalendarDay {
  date: string
  isWeekend: boolean
  isHoliday: boolean
  holidayName?: string | null
  isAvailable: boolean
  hasMenu: boolean
  menu?: {
    nameA: string
    imageA: string
    nameB?: string | null
    imageB?: string | null
  } | null
  myOrder: { id: string; menuChoice: 'A' | 'B' } | null
  orderCount: number
  isUnderMinimum: boolean
}

interface MonthCalendarProps {
  year: number
  month: number
  calendarData: CalendarDay[]
  selectedDate: string | null
  onSelectDate: (date: string) => void
  onMonthChange: (year: number, month: number) => void
}

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

function formatDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function MonthCalendar({
  year,
  month,
  calendarData,
  selectedDate,
  onSelectDate,
  onMonthChange,
}: MonthCalendarProps) {
  const today = new Date()
  const todayStr = formatDateStr(today.getFullYear(), today.getMonth() + 1, today.getDate())

  const dataMap = new Map<string, CalendarDay>()
  for (const d of calendarData) {
    dataMap.set(d.date, d)
  }

  const firstDay = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0)
  const startDow = firstDay.getDay()
  const daysInMonth = lastDay.getDate()

  const handlePrev = () => {
    if (month === 1) onMonthChange(year - 1, 12)
    else onMonthChange(year, month - 1)
  }

  const handleNext = () => {
    if (month === 12) onMonthChange(year + 1, 1)
    else onMonthChange(year, month + 1)
  }

  const cells: (number | null)[] = [
    ...Array(startDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div className="bg-white rounded-lg overflow-hidden" style={{ border: '1px solid #D9E1E5' }}>
      <div
        className="flex items-center justify-between px-4"
        style={{ height: 48, borderBottom: '1px solid #D9E1E5' }}
      >
        <button
          onClick={handlePrev}
          className="p-1.5 rounded-md hover:bg-[#F7F9FC] transition-colors"
          aria-label="이전 달"
        >
          <IconChevronLeft size={16} style={{ color: '#667085' }} />
        </button>
        <span style={{ fontSize: 14, fontWeight: 600, color: '#242E40' }}>
          {year}년 {month}월
        </span>
        <button
          onClick={handleNext}
          className="p-1.5 rounded-md hover:bg-[#F7F9FC] transition-colors"
          aria-label="다음 달"
        >
          <IconChevronRight size={16} style={{ color: '#667085' }} />
        </button>
      </div>

      <div className="grid grid-cols-7" style={{ borderBottom: '1px solid #D9E1E5' }}>
        {DAY_LABELS.map((label, idx) => (
          <div
            key={label}
            className={cn('py-2 text-center text-xs font-medium')}
            style={{ color: idx === 0 ? '#EF4444' : '#667085' }}
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-14" />
          }

          const dateStr = formatDateStr(year, month, day)
          const data = dataMap.get(dateStr)
          const isToday = dateStr === todayStr
          const isSelected = dateStr === selectedDate
          const colIdx = idx % 7

          let numColor = '#374151'
          if (data?.isWeekend || data?.isHoliday) numColor = '#9CA3AF'
          else if (colIdx === 0) numColor = '#EF4444'

          return (
            <button
              key={dateStr}
              onClick={() => onSelectDate(dateStr)}
              className={cn(
                'relative flex flex-col items-center justify-start pt-1.5 pb-1 h-14 text-xs transition-colors',
                !isSelected && 'hover:bg-[#F7F9FC]',
              )}
              style={{ backgroundColor: isSelected ? '#ECFCFF' : undefined }}
            >
              <span
                className={cn(
                  'relative flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium transition-all',
                )}
                style={{
                  backgroundColor: isSelected ? '#036DB7' : data?.myOrder ? '#036DB7' : 'transparent',
                  color: isSelected || data?.myOrder ? '#FFFFFF' : isToday ? '#036DB7' : numColor,
                  fontWeight: isToday ? 700 : 500,
                  outline: isToday && !isSelected && !data?.myOrder ? '2px solid #036DB7' : undefined,
                  outlineOffset: 1,
                }}
              >
                {day}
              </span>

              {data?.isHoliday && data.holidayName && (
                <span
                  className="leading-tight truncate max-w-full px-0.5"
                  style={{ fontSize: 9, color: '#EF4444' }}
                >
                  {data.holidayName.slice(0, 3)}
                </span>
              )}

              <div className="flex items-center gap-0.5 mt-auto mb-0.5 h-3">
                {isToday && !data?.myOrder && (
                  <span className="w-1 h-1 rounded-full" style={{ backgroundColor: '#036DB7' }} />
                )}
                {data?.isUnderMinimum && data.isAvailable && (
                  <span className="text-[9px] leading-none">⚠</span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
