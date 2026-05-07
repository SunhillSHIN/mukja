'use client'

import { useState } from 'react'
import { apiPost, apiDelete } from '@/lib/api-client'
import { MenuCard } from '@/components/order/MenuCard'
import { ApplicantList } from '@/components/order/ApplicantList'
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
import { CalendarDay } from '@/components/calendar/MonthCalendar'

interface OrderPanelProps {
  date: string
  calendarDay: CalendarDay | null
  onOrderSuccess: (remaining: number) => void
  onCancelSuccess: (remaining: number) => void
}

interface OrderResponse {
  couponRemaining: number
}

interface CancelResponse {
  couponRemaining: number
}

// 메뉴 정보는 calendarDay 확장 데이터로 받지 않으므로 임시 기본값 사용
// 실제로는 API 응답에서 menus 필드를 받아야 함
function getMenuLabel(choice: 'A' | 'B') {
  return choice === 'A' ? 'A 메뉴' : 'B 메뉴'
}

export function OrderPanel({
  date,
  calendarDay,
  onOrderSuccess,
  onCancelSuccess,
}: OrderPanelProps) {
  const [menuChoice, setMenuChoice] = useState<'A' | 'B'>('A')
  const [isOrdering, setIsOrdering] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  // 날짜 미선택
  if (!date) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        날짜를 선택해 주세요
      </div>
    )
  }

  // calendarDay 없음 (데이터 로딩 중 or 없는 날)
  if (!calendarDay) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        날짜를 선택해 주세요
      </div>
    )
  }

  const { isWeekend, isHoliday, holidayName, isAvailable, hasMenu, myOrder, orderCount, isUnderMinimum } = calendarDay

  // 주말
  if (isWeekend) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        주말은 신청할 수 없습니다
      </div>
    )
  }

  // 공휴일
  if (isHoliday) {
    return (
      <div className="flex items-center justify-center h-32 text-sm text-gray-400">
        공휴일입니다{holidayName ? ` — ${holidayName}` : ''}
      </div>
    )
  }

  // 마감 (isAvailable=false & 주말/공휴일 아님)
  if (!isAvailable) {
    return (
      <div className="flex flex-col items-center justify-center h-32 gap-1">
        <p className="text-sm text-gray-500 font-medium">신청 마감</p>
        <p className="text-xs text-gray-400">09:00 이후 변경 불가</p>
      </div>
    )
  }

  // 신청하기 핸들러
  const handleOrder = async () => {
    setIsOrdering(true)
    try {
      const res = await apiPost<OrderResponse>('/api/orders', {
        date,
        menu_choice: menuChoice,
      })
      onOrderSuccess(res.couponRemaining)
    } catch (err) {
      console.error('신청 실패:', err)
    } finally {
      setIsOrdering(false)
    }
  }

  // 취소 확인 핸들러
  const handleCancelConfirm = async () => {
    if (!myOrder) return
    setIsCancelling(true)
    try {
      const res = await apiDelete<CancelResponse>(`/api/orders/${myOrder.id}`)
      setCancelDialogOpen(false)
      onCancelSuccess(res.couponRemaining)
    } catch (err) {
      console.error('취소 실패:', err)
    } finally {
      setIsCancelling(false)
    }
  }

  // 표시용 날짜 레이블
  const [, mm, dd] = date.split('-')
  const dateLabel = `${parseInt(mm)}월 ${parseInt(dd)}일`

  return (
    <div className="flex flex-col gap-4">
      {/* 날짜 헤더 */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-800">{dateLabel}</h2>
      </div>

      {/* 메뉴 선택 */}
      {myOrder ? (
        // 이미 신청한 경우: 선택한 메뉴 표시
        <div className="rounded-lg bg-[#036DB7]/5 border border-[#036DB7]/20 px-4 py-3 text-sm">
          <span className="text-gray-600">신청 메뉴:</span>{' '}
          <span className="font-semibold text-[#036DB7]">
            {getMenuLabel(myOrder.menuChoice)}
          </span>
        </div>
      ) : hasMenu ? (
        // 메뉴 있음: MenuCard 선택
        <div className="grid grid-cols-2 gap-3">
          <MenuCard
            menuName="A 메뉴"
            menuImage=""
            isSelected={menuChoice === 'A'}
            onSelect={() => setMenuChoice('A')}
            disabled={false}
          />
          <MenuCard
            menuName="B 메뉴"
            menuImage=""
            isSelected={menuChoice === 'B'}
            onSelect={() => setMenuChoice('B')}
            disabled={false}
          />
        </div>
      ) : (
        // 메뉴 미정
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-5 text-center">
          <p className="text-sm text-gray-500">메뉴 미정 (기본 도시락)</p>
        </div>
      )}

      {/* 신청자 목록 */}
      <ApplicantList
        names={[]}
        total={orderCount}
        isUnderMinimum={isUnderMinimum}
      />

      {/* 액션 버튼 */}
      {myOrder ? (
        // 신청 취소 버튼
        <>
          <Button
            variant="destructive"
            className="w-full h-10 rounded-[6px] bg-red-500 text-white hover:bg-red-600"
            onClick={() => setCancelDialogOpen(true)}
            disabled={isCancelling}
          >
            신청 취소
          </Button>

          {/* 취소 확인 다이얼로그 */}
          <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
            <DialogContent showCloseButton={false}>
              <DialogHeader>
                <DialogTitle>신청을 취소할까요?</DialogTitle>
                <DialogDescription>
                  {dateLabel} 도시락 신청을 취소합니다. 쿠폰이 반환됩니다.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  돌아가기
                </DialogClose>
                <Button
                  variant="destructive"
                  className="bg-red-500 text-white hover:bg-red-600"
                  onClick={handleCancelConfirm}
                  disabled={isCancelling}
                >
                  {isCancelling ? '취소 중…' : '취소 확인'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : (
        // 신청하기 버튼
        <Button
          className="w-full h-10 rounded-[6px] bg-[#036DB7] text-white hover:bg-[#025a9a]"
          onClick={handleOrder}
          disabled={isOrdering}
        >
          {isOrdering ? '신청 중…' : '신청하기'}
        </Button>
      )}
    </div>
  )
}
