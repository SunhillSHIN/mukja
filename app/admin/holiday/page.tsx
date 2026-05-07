'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiDelete, apiPost } from '@/lib/api-client'
import { IconPlus, IconTrash } from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface HolidayItem {
  id: string
  date: string
  name: string
  createdById: string
  createdAt: string
}

interface HolidaysResponse {
  ok: boolean
  data: HolidayItem[]
}

interface AddHolidayResponse {
  ok: boolean
  data: HolidayItem
}

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso)
  const days = ['일', '월', '화', '수', '목', '금', '토']
  const month = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  return `${month}월 ${day}일 (${days[d.getUTCDay()]})`
}

// ── HolidayDialog ─────────────────────────────────────────────────────────────

interface HolidayDialogProps {
  onClose: () => void
  onSuccess: () => void
}

function HolidayDialog({ onClose, onSuccess }: HolidayDialogProps) {
  const [date, setDate] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: (body: { date: string; name: string }) =>
      apiPost<AddHolidayResponse>('/api/admin/holidays', body),
    onSuccess: () => {
      onSuccess()
      onClose()
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!date || !name.trim()) {
      setError('날짜와 이름은 필수입니다.')
      return
    }
    mutation.mutate({ date, name: name.trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D9E1E5]">
          <h2 className="text-[16px] font-bold text-[#242E40]">공휴일 추가</h2>
          <button onClick={onClose} className="text-[#667085] hover:text-[#242E40] text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <div className="text-[13px] text-[#D61D21] bg-[#FFF0F0] border border-[#FFC5C5] rounded px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">날짜 *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">공휴일 이름 *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 광복절"
              className="w-full h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[13px] text-[#667085] border border-[#D0D5DD] rounded hover:bg-[#F9FAFB]"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-4 py-2 text-[13px] text-white rounded disabled:opacity-60"
              style={{ background: '#036DB7' }}
            >
              {mutation.isPending ? '추가 중…' : '추가'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── HolidayPage ───────────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear()

export default function AdminHolidayPage() {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [showDialog, setShowDialog] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const queryClient = useQueryClient()

  const { data, isLoading, isError } = useQuery<HolidaysResponse>({
    queryKey: ['admin-holidays', selectedYear],
    queryFn: () =>
      apiGet<HolidaysResponse>('/api/admin/holidays', { year: String(selectedYear) }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/holidays/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-holidays', selectedYear] })
      setDeleteConfirm(null)
    },
  })

  const holidays = data?.data ?? []
  const yearOptions = [CURRENT_YEAR + 1, CURRENT_YEAR, CURRENT_YEAR - 1]

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#242E40]">공휴일 관리</h1>
          <p className="text-[13px] text-[#667085]">도시락 신청을 제한할 공휴일을 등록합니다</p>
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
          <button
            onClick={() => setShowDialog(true)}
            className="flex items-center gap-1.5 h-9 px-4 text-[13px] text-white rounded"
            style={{ background: '#036DB7' }}
          >
            <IconPlus size={15} />
            공휴일 추가
          </button>
        </div>
      </div>

      {/* 테이블 카드 */}
      <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            불러오는 중…
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#D61D21]">
            데이터를 불러오는데 실패했습니다
          </div>
        ) : holidays.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            {selectedYear}년에 등록된 공휴일이 없습니다
          </div>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">날짜</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">이름</th>
                <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">작업</th>
              </tr>
            </thead>
            <tbody>
              {holidays.map((h) => (
                <tr key={h.id} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 font-medium text-[#242E40]">{formatDate(h.date)}</td>
                  <td className="px-4 py-3 text-[#242E40]">{h.name}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setDeleteConfirm(h.id)}
                      className="flex items-center gap-1 text-[12px] text-[#D61D21] border border-[#D61D21] rounded px-2 py-1 hover:bg-[#FFF0F0] ml-auto"
                    >
                      <IconTrash size={13} />
                      삭제
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 삭제 확인 */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6">
            <h3 className="text-[16px] font-bold text-[#242E40] mb-2">공휴일 삭제</h3>
            <p className="text-[13px] text-[#667085] mb-5">이 공휴일을 삭제하시겠습니까?</p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-[13px] text-[#667085] border border-[#D0D5DD] rounded hover:bg-[#F9FAFB]"
              >
                취소
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm)}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-[13px] text-white rounded bg-[#D61D21] disabled:opacity-60"
              >
                {deleteMutation.isPending ? '삭제 중…' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 추가 다이얼로그 */}
      {showDialog && (
        <HolidayDialog
          onClose={() => setShowDialog(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['admin-holidays', selectedYear] })}
        />
      )}
    </div>
  )
}
