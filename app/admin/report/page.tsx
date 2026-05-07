'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/api-client'
import {
  IconClipboardList,
  IconCoin,
  IconTicket,
} from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface ReportSummary {
  yearMonth: string
  totalOrders: number
  menuACount: number
  menuBCount: number
  autoCancelledDays: number
  totalCancelled: number
}

interface DeptStat {
  department: string
  totalOrders: number
  menuACount: number
  menuBCount: number
}

interface UserStat {
  userId: string
  name: string
  department: string
  totalOrders: number
  menuACount: number
  menuBCount: number
}

interface MenuStats {
  menuA: number
  menuB: number
}

interface ReportResponse {
  ok: boolean
  data: {
    summary: ReportSummary
    byDepartment: DeptStat[]
    byUser: UserStat[]
    menuStats: MenuStats
  }
}

// ── 상수 ──────────────────────────────────────────────────────────────────────

const MEAL_PRICE = 9500

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function padMonth(m: number) {
  return String(m).padStart(2, '0')
}

function formatKRW(amount: number) {
  return amount.toLocaleString('ko-KR') + '원'
}

// ── SummaryCard ───────────────────────────────────────────────────────────────

interface SummaryCardProps {
  icon: React.ElementType
  label: string
  value: string
  sub?: string
  iconColor: string
}

function SummaryCard({ icon: Icon, label, value, sub, iconColor }: SummaryCardProps) {
  return (
    <div className="bg-white border border-[#D9E1E5] rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] text-[#667085]">{label}</span>
        <Icon size={16} className={iconColor} />
      </div>
      <p className="text-[26px] font-bold text-[#242E40] leading-none">{value}</p>
      {sub && <p className="text-[12px] text-[#667085] mt-1">{sub}</p>}
    </div>
  )
}

// ── ReportPage ────────────────────────────────────────────────────────────────

const NOW = new Date()
const CURRENT_YEAR = NOW.getFullYear()
const CURRENT_MONTH = NOW.getMonth() + 1

export default function AdminReportPage() {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)

  const yearMonth = `${selectedYear}-${padMonth(selectedMonth)}`

  const { data, isLoading, isError } = useQuery<ReportResponse>({
    queryKey: ['admin-report', yearMonth],
    queryFn: () =>
      apiGet<ReportResponse>('/api/admin/reports/monthly', {
        year: String(selectedYear),
        month: padMonth(selectedMonth),
      }),
  })

  const yearOptions = [CURRENT_YEAR + 1, CURRENT_YEAR, CURRENT_YEAR - 1]
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)

  const summary = data?.data?.summary
  const byDepartment = data?.data?.byDepartment ?? []
  const byUser = data?.data?.byUser ?? []

  const totalCost = (summary?.totalOrders ?? 0) * MEAL_PRICE

  // 미사용 쿠폰: 전체 발급 쿠폰 - 실제 사용 건수(= confirmed)
  // API에 미사용 쿠폰 데이터가 없으므로 totalCancelled를 "취소 건수"로 표시
  const cancelledCount = summary?.totalCancelled ?? 0

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#242E40]">월별 결산</h1>
          <p className="text-[13px] text-[#667085]">월별 도시락 신청 현황 및 비용을 확인합니다</p>
        </div>
        <div className="flex items-center gap-2">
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
          {/* 요약 카드 3개 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryCard
              icon={IconClipboardList}
              label="총 신청건수"
              value={`${summary?.totalOrders ?? 0}건`}
              sub={`A메뉴 ${summary?.menuACount ?? 0}건 / B메뉴 ${summary?.menuBCount ?? 0}건`}
              iconColor="text-[#036DB7]"
            />
            <SummaryCard
              icon={IconCoin}
              label="총 비용 (9,500원 × 건수)"
              value={formatKRW(totalCost)}
              sub={`${summary?.totalOrders ?? 0}건 × 9,500원`}
              iconColor="text-[#F98E02]"
            />
            <SummaryCard
              icon={IconTicket}
              label="취소 건수"
              value={`${cancelledCount}건`}
              sub={`자동취소일수 ${summary?.autoCancelledDays ?? 0}일`}
              iconColor="text-[#D61D21]"
            />
          </div>

          {/* 팀별 신청 현황 */}
          <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D9E1E5]">
              <h2 className="text-[15px] font-bold text-[#242E40]">팀별 신청 현황</h2>
            </div>
            {byDepartment.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-[13px] text-[#667085]">
                해당 월 데이터가 없습니다
              </div>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">팀명</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">A메뉴</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">B메뉴</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">합계</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">비용</th>
                  </tr>
                </thead>
                <tbody>
                  {byDepartment.map((dept) => (
                    <tr key={dept.department} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3 font-medium text-[#242E40]">{dept.department}</td>
                      <td className="px-4 py-3 text-right text-[#667085]">{dept.menuACount}</td>
                      <td className="px-4 py-3 text-right text-[#667085]">{dept.menuBCount}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#242E40]">{dept.totalOrders}건</td>
                      <td className="px-4 py-3 text-right text-[#036DB7] font-medium">
                        {formatKRW(dept.totalOrders * MEAL_PRICE)}
                      </td>
                    </tr>
                  ))}
                  {/* 합계 행 */}
                  <tr className="bg-[#F7F9FC] border-t-2 border-[#D9E1E5]">
                    <td className="px-4 py-3 font-bold text-[#242E40]">합계</td>
                    <td className="px-4 py-3 text-right font-bold text-[#242E40]">
                      {byDepartment.reduce((s, d) => s + d.menuACount, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#242E40]">
                      {byDepartment.reduce((s, d) => s + d.menuBCount, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#242E40]">
                      {summary?.totalOrders ?? 0}건
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#036DB7]">
                      {formatKRW(totalCost)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          {/* 개인별 신청 현황 */}
          <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D9E1E5]">
              <h2 className="text-[15px] font-bold text-[#242E40]">개인별 신청 현황</h2>
              <p className="text-[12px] text-[#667085] mt-0.5">신청 횟수 기준 내림차순</p>
            </div>
            {byUser.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-[13px] text-[#667085]">
                해당 월 데이터가 없습니다
              </div>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">이름</th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">팀</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">A메뉴</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">B메뉴</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">합계</th>
                  </tr>
                </thead>
                <tbody>
                  {byUser.map((u) => (
                    <tr key={u.userId} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3 font-medium text-[#242E40]">{u.name}</td>
                      <td className="px-4 py-3 text-[#667085]">{u.department}</td>
                      <td className="px-4 py-3 text-right text-[#667085]">{u.menuACount}</td>
                      <td className="px-4 py-3 text-right text-[#667085]">{u.menuBCount}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#242E40]">{u.totalOrders}건</td>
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
