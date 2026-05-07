'use client'

import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiDelete } from '@/lib/api-client'
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconPhoto,
  IconChevronDown,
  IconChevronUp,
  IconDownload,
  IconUpload,
  IconTableImport,
} from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface MenuItem {
  id: string
  date: string
  menuNameA: string
  menuImageA: string
  menuNameB: string | null
  menuImageB: string | null
  createdById: string
  createdAt: string
  updatedAt: string
}

interface MenusResponse {
  ok: boolean
  data: MenuItem[]
}

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso)
  const days = ['일', '월', '화', '수', '목', '금', '토']
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${days[d.getUTCDay()]})`
}

function padMonth(m: number) {
  return String(m).padStart(2, '0')
}

// ── MenuDialog ────────────────────────────────────────────────────────────────

interface MenuDialogProps {
  mode: 'add' | 'edit'
  initialData?: MenuItem | null
  yearMonth: string // "2026-05"
  onClose: () => void
  onSuccess: () => void
}

function MenuDialog({ mode, initialData, yearMonth, onClose, onSuccess }: MenuDialogProps) {
  const [year, month] = yearMonth.split('-')
  const defaultDate = initialData
    ? new Date(initialData.date).toISOString().slice(0, 10)
    : `${year}-${month}-01`

  const [date, setDate] = useState(defaultDate)
  const [menuNameA, setMenuNameA] = useState(initialData?.menuNameA ?? '')
  const [menuNameB, setMenuNameB] = useState(initialData?.menuNameB ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileARef = useRef<HTMLInputElement>(null)
  const fileBRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!date || !menuNameA) {
      setError('날짜와 메뉴A명은 필수입니다.')
      return
    }

    const fileA = fileARef.current?.files?.[0]
    if (mode === 'add' && !fileA) {
      setError('메뉴A 이미지는 필수입니다.')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('date', date)
      formData.append('menuNameA', menuNameA)
      if (fileA) formData.append('menuImageA', fileA)
      if (menuNameB) formData.append('menuNameB', menuNameB)
      const fileB = fileBRef.current?.files?.[0]
      if (fileB) formData.append('menuImageB', fileB)

      const url = mode === 'edit' && initialData
        ? `/api/admin/menus/${initialData.id}`
        : '/api/admin/menus'
      const method = mode === 'edit' ? 'PATCH' : 'POST'

      const res = await fetch(url, { method, body: formData })
      const json = await res.json()
      if (!json.ok) throw new Error(json.error ?? '오류가 발생했습니다.')
      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D9E1E5]">
          <h2 className="text-[16px] font-bold text-[#242E40]">
            {mode === 'add' ? '메뉴 추가' : '메뉴 수정'}
          </h2>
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
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">메뉴A명 *</label>
            <input
              type="text"
              value={menuNameA}
              onChange={(e) => setMenuNameA(e.target.value)}
              placeholder="예: 김치찌개"
              className="w-full h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">
              메뉴A 이미지 {mode === 'add' ? '*' : '(변경 시 선택)'}
            </label>
            {mode === 'edit' && initialData?.menuImageA && (
              <div className="mb-2 flex items-center gap-2 text-[12px] text-[#667085]">
                <IconPhoto size={14} />
                <span>현재: {initialData.menuImageA.split('/').pop()}</span>
              </div>
            )}
            <input
              ref={fileARef}
              type="file"
              accept="image/*"
              className="w-full text-[13px] text-[#667085] file:mr-3 file:py-1 file:px-3 file:rounded file:border file:border-[#D0D5DD] file:text-[12px] file:bg-white file:text-[#242E40] file:cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">메뉴B명 (선택)</label>
            <input
              type="text"
              value={menuNameB}
              onChange={(e) => setMenuNameB(e.target.value)}
              placeholder="예: 된장찌개"
              className="w-full h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#242E40] mb-1">메뉴B 이미지 (선택)</label>
            <input
              ref={fileBRef}
              type="file"
              accept="image/*"
              className="w-full text-[13px] text-[#667085] file:mr-3 file:py-1 file:px-3 file:rounded file:border file:border-[#D0D5DD] file:text-[12px] file:bg-white file:text-[#242E40] file:cursor-pointer"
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
              disabled={submitting}
              className="px-4 py-2 text-[13px] text-white rounded disabled:opacity-60"
              style={{ background: '#036DB7' }}
            >
              {submitting ? '저장 중…' : mode === 'add' ? '추가' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── BulkImportSection ─────────────────────────────────────────────────────────

interface ParsedRow {
  date: string
  menuNameA: string
  menuNameB: string
}

function parseCsv(text: string): ParsedRow[] {
  // Strip BOM if present
  const clean = text.replace(/^﻿/, '')
  const lines = clean.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (lines.length < 2) return []
  // Skip header row
  return lines.slice(1).map((line) => {
    const cols = line.split(',')
    return {
      date: (cols[0] ?? '').trim(),
      menuNameA: (cols[1] ?? '').trim(),
      menuNameB: (cols[2] ?? '').trim(),
    }
  }).filter((row) => row.date && row.menuNameA)
}

interface BulkImportSectionProps {
  onSuccess: () => void
}

function BulkImportSection({ onSuccess }: BulkImportSectionProps) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [parseError, setParseError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function handleDownloadTemplate() {
    const bom = '﻿'
    const content = bom + '날짜,메뉴A,메뉴B\n2026-05-07,된장찌개 도시락,비빔밥\n'
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '메뉴_일괄등록_템플릿.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setParseError('')
    setSuccessMsg('')
    setRows([])

    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      const parsed = parseCsv(text)
      if (parsed.length === 0) {
        setParseError('파싱된 데이터가 없습니다. CSV 형식(날짜,메뉴A,메뉴B)을 확인하세요.')
      } else {
        setRows(parsed)
      }
    }
    reader.onerror = () => setParseError('파일을 읽는 중 오류가 발생했습니다.')
    reader.readAsText(file, 'UTF-8')
  }

  async function handleSubmit() {
    if (rows.length === 0) return
    setSubmitting(true)
    setParseError('')
    setSuccessMsg('')
    try {
      const res = await fetch('/api/admin/menus/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menus: rows.map((r) => ({
            date: r.date,
            menuNameA: r.menuNameA,
            menuNameB: r.menuNameB || undefined,
          })),
        }),
      })
      const json = await res.json()
      if (!json.ok) throw new Error(json.error ?? '오류가 발생했습니다.')
      setSuccessMsg(`${json.data.count}건 등록 완료`)
      setRows([])
      if (fileRef.current) fileRef.current.value = ''
      onSuccess()
    } catch (err) {
      setParseError(err instanceof Error ? err.message : '오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
      {/* 헤더 (토글) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#F7F9FC] transition-colors"
      >
        <div className="flex items-center gap-2">
          <IconTableImport size={17} className="text-[#036DB7]" />
          <span className="text-[14px] font-semibold text-[#242E40]">Excel 일괄 등록</span>
          <span className="text-[12px] text-[#667085]">CSV 파일로 여러 날짜의 메뉴를 한 번에 등록합니다</span>
        </div>
        {open ? (
          <IconChevronUp size={16} className="text-[#667085]" />
        ) : (
          <IconChevronDown size={16} className="text-[#667085]" />
        )}
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-4 border-t border-[#D9E1E5]">
          {/* 템플릿 다운로드 */}
          <div className="flex items-center gap-3 pt-4">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 h-8 px-3 text-[12px] text-[#036DB7] border border-[#036DB7] rounded hover:bg-[#EBF4FB]"
            >
              <IconDownload size={13} />
              템플릿 다운로드
            </button>
            <span className="text-[12px] text-[#667085]">양식에 맞게 작성 후 업로드하세요 (날짜: YYYY-MM-DD 형식)</span>
          </div>

          {/* 파일 입력 */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 h-8 px-3 text-[12px] text-white rounded cursor-pointer" style={{ background: '#036DB7' }}>
              <IconUpload size={13} />
              파일 선택
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {rows.length > 0 && (
              <span className="text-[12px] text-[#036DB7] font-medium">{rows.length}행 파싱됨</span>
            )}
          </div>

          {/* 오류 메시지 */}
          {parseError && (
            <div className="text-[13px] text-[#D61D21] bg-[#FFF0F0] border border-[#FFC5C5] rounded px-3 py-2">
              {parseError}
            </div>
          )}

          {/* 성공 메시지 */}
          {successMsg && (
            <div className="text-[13px] text-[#027A48] bg-[#F0FDF4] border border-[#A7F3D0] rounded px-3 py-2">
              {successMsg}
            </div>
          )}

          {/* 미리보기 테이블 */}
          {rows.length > 0 && (
            <div className="rounded-lg border border-[#D9E1E5] overflow-hidden">
              <div className="px-4 py-2 bg-[#F7F9FC] text-[12px] font-semibold text-[#667085] border-b border-[#D9E1E5]">
                미리보기 ({rows.length}건)
              </div>
              <div className="max-h-52 overflow-y-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="bg-[#F7F9FC] border-b border-[#D9E1E5]">
                      <th className="text-left px-4 py-2 font-semibold text-[#667085]">날짜</th>
                      <th className="text-left px-4 py-2 font-semibold text-[#667085]">메뉴A</th>
                      <th className="text-left px-4 py-2 font-semibold text-[#667085]">메뉴B</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, idx) => (
                      <tr key={idx} className="border-b border-[#D9E1E5] last:border-0">
                        <td className="px-4 py-2 text-[#242E40]">{row.date}</td>
                        <td className="px-4 py-2 text-[#242E40]">{row.menuNameA}</td>
                        <td className="px-4 py-2 text-[#667085]">{row.menuNameB || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 제출 버튼 */}
          {rows.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-1.5 h-9 px-4 text-[13px] text-white rounded disabled:opacity-60"
                style={{ background: '#036DB7' }}
              >
                <IconTableImport size={14} />
                {submitting ? '등록 중…' : `${rows.length}건 일괄 등록`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── MenuPage ──────────────────────────────────────────────────────────────────

const NOW = new Date()
const CURRENT_YEAR = NOW.getFullYear()
const CURRENT_MONTH = NOW.getMonth() + 1

export default function AdminMenuPage() {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)
  const [dialogMode, setDialogMode] = useState<'add' | 'edit' | null>(null)
  const [editTarget, setEditTarget] = useState<MenuItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const queryClient = useQueryClient()
  const yearMonth = `${selectedYear}-${padMonth(selectedMonth)}`

  const { data, isLoading, isError } = useQuery<MenusResponse>({
    queryKey: ['admin-menus', yearMonth],
    queryFn: () =>
      apiGet<MenusResponse>('/api/admin/menus', {
        year: String(selectedYear),
        month: padMonth(selectedMonth),
      }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/menus/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-menus', yearMonth] })
      setDeleteConfirm(null)
    },
  })

  const menus = data?.data ?? []

  const yearOptions = [CURRENT_YEAR + 1, CURRENT_YEAR, CURRENT_YEAR - 1]
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)

  function openAdd() {
    setEditTarget(null)
    setDialogMode('add')
  }

  function openEdit(menu: MenuItem) {
    setEditTarget(menu)
    setDialogMode('edit')
  }

  function handleDialogSuccess() {
    queryClient.invalidateQueries({ queryKey: ['admin-menus', yearMonth] })
  }

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#242E40]">메뉴 관리</h1>
          <p className="text-[13px] text-[#667085]">월별 도시락 메뉴를 등록·수정합니다</p>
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
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 h-9 px-4 text-[13px] text-white rounded"
            style={{ background: '#036DB7' }}
          >
            <IconPlus size={15} />
            메뉴 추가
          </button>
        </div>
      </div>

      {/* Excel 일괄 등록 */}
      <BulkImportSection
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['admin-menus', yearMonth] })}
      />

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
        ) : menus.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            {selectedYear}년 {selectedMonth}월에 등록된 메뉴가 없습니다
          </div>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">날짜</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">메뉴A</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">메뉴B</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">이미지</th>
                <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">작업</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((menu) => (
                <tr key={menu.id} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 font-medium text-[#242E40]">{formatDate(menu.date)}</td>
                  <td className="px-4 py-3 text-[#242E40]">{menu.menuNameA}</td>
                  <td className="px-4 py-3 text-[#667085]">{menu.menuNameB ?? '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {menu.menuImageA && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={menu.menuImageA}
                          alt="A"
                          className="w-8 h-8 object-cover rounded border border-[#D9E1E5]"
                        />
                      )}
                      {menu.menuImageB && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={menu.menuImageB}
                          alt="B"
                          className="w-8 h-8 object-cover rounded border border-[#D9E1E5]"
                        />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(menu)}
                        className="flex items-center gap-1 text-[12px] text-[#036DB7] border border-[#036DB7] rounded px-2 py-1 hover:bg-[#EBF4FB]"
                      >
                        <IconEdit size={13} />
                        수정
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(menu.id)}
                        className="flex items-center gap-1 text-[12px] text-[#D61D21] border border-[#D61D21] rounded px-2 py-1 hover:bg-[#FFF0F0]"
                      >
                        <IconTrash size={13} />
                        삭제
                      </button>
                    </div>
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
            <h3 className="text-[16px] font-bold text-[#242E40] mb-2">메뉴 삭제</h3>
            <p className="text-[13px] text-[#667085] mb-5">이 메뉴를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.</p>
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

      {/* 추가/수정 다이얼로그 */}
      {dialogMode && (
        <MenuDialog
          mode={dialogMode}
          initialData={editTarget}
          yearMonth={yearMonth}
          onClose={() => setDialogMode(null)}
          onSuccess={handleDialogSuccess}
        />
      )}
    </div>
  )
}
