'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { IconTrash, IconPlus, IconCalendarOff } from '@tabler/icons-react'

interface Holiday {
  id: string
  date: string
  name: string
}

interface Props {
  year: number
}

async function fetchHolidays(year: number): Promise<Holiday[]> {
  const res = await fetch(`/api/admin/holidays?year=${year}`)
  if (!res.ok) throw new Error('공휴일 조회 실패')
  return res.json()
}

async function addHoliday(data: { date: string; name: string }): Promise<Holiday> {
  const res = await fetch('/api/admin/holidays', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('공휴일 추가 실패')
  return res.json()
}

async function deleteHoliday(id: string): Promise<void> {
  const res = await fetch(`/api/admin/holidays/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('공휴일 삭제 실패')
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
}

export default function HolidayManager({ year }: Props) {
  const queryClient = useQueryClient()
  const [newDate, setNewDate] = useState('')
  const [newName, setNewName] = useState('')

  const { data: holidays = [], isLoading } = useQuery({
    queryKey: ['admin-holidays', year],
    queryFn: () => fetchHolidays(year),
  })

  const addMutation = useMutation({
    mutationFn: addHoliday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-holidays', year] })
      setNewDate('')
      setNewName('')
    },
    onError: () => alert('공휴일 추가에 실패했습니다.'),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteHoliday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-holidays', year] })
    },
    onError: () => alert('공휴일 삭제에 실패했습니다.'),
  })

  const handleAdd = () => {
    if (!newDate || !newName.trim()) {
      alert('날짜와 이름을 모두 입력해주세요.')
      return
    }
    addMutation.mutate({ date: newDate, name: newName.trim() })
  }

  const handleDelete = (id: string) => {
    if (!confirm('이 공휴일을 삭제하시겠습니까?')) return
    deleteMutation.mutate(id)
  }

  return (
    <div className="space-y-4">
      {/* 추가 폼 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-[#0D2240] flex items-center gap-2">
            <IconPlus size={16} className="text-[#036DB7]" />
            공휴일 추가
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 space-y-1">
              <Label htmlFor="holidayDate" className="text-xs text-gray-500">날짜</Label>
              <Input
                id="holidayDate"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="holidayName" className="text-xs text-gray-500">이름</Label>
              <Input
                id="holidayName"
                placeholder="예: 삼일절"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleAdd}
                disabled={addMutation.isPending}
                className="w-full sm:w-auto bg-[#036DB7] hover:bg-[#025a9a] text-white"
              >
                {addMutation.isPending ? '추가 중...' : '추가'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 목록 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-[#0D2240] flex items-center gap-2">
            <IconCalendarOff size={16} className="text-[#036DB7]" />
            {year}년 공휴일 목록
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 text-center text-sm text-gray-400">불러오는 중...</div>
          ) : holidays.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">
              등록된 공휴일이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {holidays
                .slice()
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between py-3 gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-sm font-medium text-[#0D2240] shrink-0">
                        {formatDate(h.date)}
                      </span>
                      <span className="text-sm text-gray-500 truncate">{h.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(h.id)}
                      disabled={deleteMutation.isPending}
                      className="text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <IconTrash size={16} />
                      <span className="sr-only">삭제</span>
                    </Button>
                  </li>
                ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
