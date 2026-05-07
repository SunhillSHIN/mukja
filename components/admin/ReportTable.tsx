'use client'

import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { IconDownload } from '@tabler/icons-react'

interface ReportSummary {
  totalOrders: number
  totalDays: number
  avgPerDay: number
  topMenu: string
}

interface DeptRow {
  dept: string
  total: number
  menuA: number
  menuB: number
}

interface PersonRow {
  name: string
  dept: string
  total: number
  menuA: number
  menuB: number
}

interface MenuRow {
  menuName: string
  count: number
  ratio: number
}

interface MonthlyReport {
  summary: ReportSummary
  byDept: DeptRow[]
  byPerson: PersonRow[]
  byMenu: MenuRow[]
}

interface Props {
  year: number
  month: number
}

async function fetchReport(year: number, month: number): Promise<MonthlyReport> {
  const res = await fetch(`/api/admin/reports/monthly?year=${year}&month=${month}`)
  if (!res.ok) throw new Error('리포트 조회 실패')
  return res.json()
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold text-[#0D2240] mb-2 flex items-center gap-2">
      <span className="w-1 h-4 bg-[#036DB7] rounded-full inline-block" />
      {children}
    </h3>
  )
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      className={`py-2.5 px-3 text-xs font-medium text-gray-500 bg-gray-50 whitespace-nowrap ${right ? 'text-right' : 'text-left'}`}
    >
      {children}
    </th>
  )
}

function Td({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <td className={`py-2.5 px-3 text-sm text-gray-700 whitespace-nowrap ${right ? 'text-right' : ''}`}>
      {children}
    </td>
  )
}

export default function ReportTable({ year, month }: Props) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-report', year, month],
    queryFn: () => fetchReport(year, month),
  })

  const handleExport = () => {
    const url = `/api/admin/reports/monthly/export?year=${year}&month=${month}`
    const a = document.createElement('a')
    a.href = url
    a.download = `밥묵자_결산_${year}${String(month).padStart(2, '0')}.xlsx`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  if (isLoading) {
    return <div className="py-16 text-center text-sm text-gray-400">리포트를 불러오는 중...</div>
  }

  if (isError || !data) {
    return (
      <div className="py-16 text-center text-sm text-red-400">
        리포트 데이터를 불러올 수 없습니다.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <p className="text-base font-bold text-[#0D2240]">
          {year}년 {month}월 결산 리포트
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          className="gap-2 border-[#036DB7] text-[#036DB7] hover:bg-blue-50"
        >
          <IconDownload size={16} />
          엑셀 다운로드
        </Button>
      </div>

      {/* 전체 요약 */}
      <Card>
        <CardHeader className="pb-2">
          <SectionTitle>전체 요약</SectionTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: '총 주문', value: data.summary.totalOrders, unit: '건' },
              { label: '운영일수', value: data.summary.totalDays, unit: '일' },
              { label: '일평균', value: data.summary.avgPerDay.toFixed(1), unit: '건' },
              { label: '인기메뉴', value: data.summary.topMenu, unit: '' },
            ].map((s) => (
              <div
                key={s.label}
                className="flex flex-col items-center bg-blue-50 rounded-lg py-3 px-2"
              >
                <span className="text-xl font-bold text-[#036DB7]">
                  {s.value}
                  {s.unit && <span className="text-sm font-normal ml-0.5">{s.unit}</span>}
                </span>
                <span className="text-xs text-gray-500 mt-1">{s.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 부서별 */}
      <Card>
        <CardHeader className="pb-2">
          <SectionTitle>부서별 현황</SectionTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <Th>부서</Th>
                <Th right>총계</Th>
                <Th right>메뉴A</Th>
                <Th right>메뉴B</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.byDept.map((row) => (
                <tr key={row.dept} className="hover:bg-gray-50">
                  <Td>{row.dept}</Td>
                  <Td right>{row.total.toLocaleString()}</Td>
                  <Td right>{row.menuA.toLocaleString()}</Td>
                  <Td right>{row.menuB.toLocaleString()}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 개인별 */}
      <Card>
        <CardHeader className="pb-2">
          <SectionTitle>개인별 현황 (주문 많은 순)</SectionTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <Th>순위</Th>
                <Th>이름</Th>
                <Th>부서</Th>
                <Th right>총계</Th>
                <Th right>메뉴A</Th>
                <Th right>메뉴B</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.byPerson.map((row, i) => (
                <tr key={`${row.name}-${row.dept}`} className="hover:bg-gray-50">
                  <Td>
                    <span
                      className={
                        i < 3
                          ? 'font-bold text-[#036DB7]'
                          : 'text-gray-400'
                      }
                    >
                      {i + 1}
                    </span>
                  </Td>
                  <Td>{row.name}</Td>
                  <Td>{row.dept}</Td>
                  <Td right>{row.total.toLocaleString()}</Td>
                  <Td right>{row.menuA.toLocaleString()}</Td>
                  <Td right>{row.menuB.toLocaleString()}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* 메뉴별 */}
      <Card>
        <CardHeader className="pb-2">
          <SectionTitle>메뉴별 현황</SectionTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <Th>메뉴명</Th>
                <Th right>건수</Th>
                <Th right>비율</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.byMenu.map((row) => (
                <tr key={row.menuName} className="hover:bg-gray-50">
                  <Td>{row.menuName}</Td>
                  <Td right>{row.count.toLocaleString()}건</Td>
                  <Td right>
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-[#036DB7] rounded-full"
                          style={{ width: `${row.ratio}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-gray-500 text-xs w-10 text-right">
                        {row.ratio.toFixed(1)}%
                      </span>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
