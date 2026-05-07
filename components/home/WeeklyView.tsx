'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import {
  IconChevronLeft,
  IconChevronRight,
  IconUsers,
  IconToolsKitchen2,
} from '@tabler/icons-react'
import { CalendarDay } from '@/components/calendar/MonthCalendar'

interface WeeklyViewProps {
  className?: string
  calendarData: CalendarDay[]
  selectedDate: string
  onSelectDate: (date: string) => void
}

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

function getWeekStart(dateStr: string): Date {
  const d = new Date(dateStr)
  const day = d.getDay()
  const diff = d.getDate() - day
  return new Date(d.getFullYear(), d.getMonth(), diff)
}

function formatDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, days: number): Date {
  const nd = new Date(d)
  nd.setDate(nd.getDate() + days)
  return nd
}

export function WeeklyView({ className, calendarData, selectedDate, onSelectDate }: WeeklyViewProps) {
  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStart(selectedDate))

  const today = new Date()
  const todayStr = formatDateStr(today)

  const dataMap = new Map<string, CalendarDay>()
  for (const d of calendarData) {
    dataMap.set(d.date, d)
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const weekLabel = (() => {
    const start = weekDays[1] // 월
    const end = weekDays[5]   // 금
    return `${start.getMonth() + 1}월 ${start.getDate()}일 - ${end.getMonth() + 1}월 ${end.getDate()}일`
  })()

  const handlePrev = () => setWeekStart(prev => addDays(prev, -7))
  const handleNext = () => setWeekStart(prev => addDays(prev, 7))
  const handleToday = () => setWeekStart(getWeekStart(todayStr))

  return (
    <div className={cn('bg-white border border-[#D9E1E5] rounded-lg p-4', className)}>
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-[14px] font-bold text-[#242E40]">주간뷰 {weekLabel}</span>
        <div className="flex gap-1.5">
          <button
            onClick={handlePrev}
            className="h-7 px-2.5 border border-[#D0D5DD] rounded text-[12px] text-[#667085] hover:bg-[#F7F9FC] flex items-center"
          >
            <IconChevronLeft size={14} />
          </button>
          <button
            onClick={handleToday}
            className="h-7 px-2.5 border border-[#D0D5DD] rounded text-[12px] text-[#667085] hover:bg-[#F7F9FC]"
          >
            오늘
          </button>
          <button
            onClick={handleNext}
            className="h-7 px-2.5 border border-[#D0D5DD] rounded text-[12px] text-[#667085] hover:bg-[#F7F9FC] flex items-center"
          >
            <IconChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* 7개 열 */}
      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((d, idx) => {
          const dateStr = formatDateStr(d)
          const data = dataMap.get(dateStr)
          const isSelected = dateStr === selectedDate
          const isToday = dateStr === todayStr
          const isSun = idx === 0
          const isSat = idx === 6

          const dateNumColor = isSun || isSat
            ? 'text-[#EF4444]'
            : 'text-[#242E40]'

          return (
            <div
              key={dateStr}
              onClick={() => data?.isAvailable && onSelectDate(dateStr)}
              className={cn(
                'flex flex-col items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-colors',
                isSelected ? 'bg-[#ECFCFF]' : 'hover:bg-[#F7F9FC]',
                !data?.isAvailable && 'cursor-default'
              )}
            >
              {/* 요일 */}
              <span className={cn('text-[11px] font-medium', isSun || isSat ? 'text-[#EF4444]' : 'text-[#667085]')}>
                {DAY_LABELS[idx]}
              </span>

              {/* 날짜 */}
              <span
                className={cn(
                  'text-[13px] font-semibold w-7 h-7 flex items-center justify-center rounded-full',
                  isToday ? 'bg-[#036DB7] text-white' : dateNumColor,
                )}
              >
                {d.getDate()}
              </span>

              {/* 도시락 아이콘 */}
              <div className="w-12 h-12 bg-[#F7F9FC] rounded flex items-center justify-center">
                {data?.hasMenu ? (
                  <IconToolsKitchen2 size={20} className="text-[#036DB7]" />
                ) : (
                  <IconToolsKitchen2 size={20} className="text-[#D0D5DD]" />
                )}
              </div>

              {/* 메뉴명 */}
              <span className="text-[11px] font-bold text-[#242E40] text-center leading-tight min-h-[28px] line-clamp-2">
                {data?.hasMenu ? '도시락' : ''}
              </span>

              {/* 신청자 수 */}
              {data?.isAvailable && (
                <div className={cn(
                  'flex items-center gap-0.5 text-[11px]',
                  data.isUnderMinimum ? 'text-[#F98E02]' : 'text-[#667085]'
                )}>
                  <IconUsers size={11} />
                  <span>{data.orderCount} / 28명</span>
                </div>
              )}

              {/* 상태 배지 / 버튼 */}
              {!data || (!data.isAvailable && !data.isWeekend && !data.isHoliday) ? (
                <span className="text-[10px] text-[#9CA3AF]">기간 외</span>
              ) : data.isWeekend || data.isHoliday ? (
                <span className="text-[10px] text-[#9CA3AF]">운영 X</span>
              ) : data.myOrder ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] bg-[#40B22C] text-white font-medium">
                  신청완료
                </span>
              ) : data.hasMenu ? (
                <button
                  onClick={(e) => { e.stopPropagation(); onSelectDate(dateStr) }}
                  className="text-[10px] border border-[#036DB7] text-[#036DB7] rounded px-2 py-0.5 hover:bg-[#ECFCFF] transition-colors"
                >
                  + 신청
                </button>
              ) : (
                <span className="text-[10px] text-[#9CA3AF]">메뉴 미정</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
