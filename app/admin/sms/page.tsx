'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiPatch } from '@/lib/api-client'
import { IconRefresh, IconCheck, IconX, IconDeviceMobile, IconMail, IconFileText, IconClock } from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

type SmsStatus = 'SUCCESS' | 'FAILED'

interface SmsConfig {
  id: string
  vendorPhone: string
  vendorEmail: string
  sendTime: string
  template: string
}

interface SmsLogItem {
  id: string
  date: string
  phone: string
  content: string
  totalCount: number
  menuACount: number
  menuBCount: number
  status: SmsStatus
  errorMessage: string | null
  sentAt: string
}

interface SmsLogsResponse { ok: boolean; data: SmsLogItem[] }
interface SmsConfigResponse { ok: boolean; data: SmsConfig | null }

// ── 유틸 ──────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  const d = new Date(iso)
  const days = ['일', '월', '화', '수', '목', '금', '토']
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${days[d.getUTCDay()]})`
}

function formatDatetime(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function padMonth(m: number) { return String(m).padStart(2, '0') }
function getMonthRange(year: number, month: number) {
  const from = `${year}-${padMonth(month)}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const to = `${year}-${padMonth(month)}-${String(lastDay).padStart(2, '0')}`
  return { from, to }
}

// ── SmsConfigSection ──────────────────────────────────────────────────────────

function SmsConfigSection() {
  const queryClient = useQueryClient()

  const { data: configData, isLoading } = useQuery<SmsConfigResponse>({
    queryKey: ['sms-config'],
    queryFn: () => apiGet<SmsConfigResponse>('/api/admin/sms-config'),
  })

  const [vendorPhone, setVendorPhone] = useState('')
  const [vendorEmail, setVendorEmail] = useState('')
  const [sendTime, setSendTime] = useState('09:00')
  const [template, setTemplate] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const cfg = configData?.data
    if (cfg) {
      setVendorPhone(cfg.vendorPhone)
      setVendorEmail(cfg.vendorEmail ?? '')
      setSendTime(cfg.sendTime)
      setTemplate(cfg.template)
    }
  }, [configData])

  const saveMutation = useMutation({
    mutationFn: () =>
      apiPatch('/api/admin/sms-config', { vendorPhone, vendorEmail, sendTime, template }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sms-config'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    },
  })

  const fieldCls = 'w-full h-10 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white outline-none focus:border-[#036DB7] transition-colors'
  const labelCls = 'block text-[12px] font-semibold text-[#667085] mb-1'

  return (
    <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#D9E1E5]">
        <h2 className="text-[15px] font-bold text-[#242E40]">SMS / 이메일 설정</h2>
        <p className="text-[12px] text-[#667085] mt-0.5">발주처 연락처와 발송 메시지 템플릿을 설정합니다</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-24 text-[13px] text-[#667085]">불러오는 중…</div>
      ) : (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>
                <span className="inline-flex items-center gap-1"><IconDeviceMobile size={12} />발주처 전화번호</span>
              </label>
              <input
                type="tel"
                value={vendorPhone}
                onChange={(e) => setVendorPhone(e.target.value)}
                placeholder="010-0000-0000"
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                <span className="inline-flex items-center gap-1"><IconMail size={12} />발주처 이메일</span>
              </label>
              <input
                type="email"
                value={vendorEmail}
                onChange={(e) => setVendorEmail(e.target.value)}
                placeholder="vendor@example.com"
                className={fieldCls}
              />
            </div>
          </div>

          <div style={{ maxWidth: 200 }}>
            <label className={labelCls}>
              <span className="inline-flex items-center gap-1"><IconClock size={12} />SMS 발송 시간</span>
            </label>
            <input
              type="time"
              value={sendTime}
              onChange={(e) => setSendTime(e.target.value)}
              className={fieldCls}
            />
          </div>

          <div>
            <label className={labelCls}>
              <span className="inline-flex items-center gap-1"><IconFileText size={12} />메시지 템플릿</span>
            </label>
            <p className="text-[11px] text-[#9CA3AF] mb-1.5">
              변수: {'{{date}}'} (날짜), {'{{totalCount}}'} (총 수량), {'{{menuACount}}'} (A메뉴), {'{{menuBCount}}'} (B메뉴)
            </p>
            <textarea
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              rows={4}
              placeholder={'[밥묵자] {{date}} 도시락 발주\n총 {{totalCount}}개 (A: {{menuACount}}, B: {{menuBCount}})'}
              className="w-full px-3 py-2 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white outline-none focus:border-[#036DB7] transition-colors resize-none"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !vendorPhone || !template}
              className="h-9 px-5 rounded text-[13px] font-semibold text-white transition-colors disabled:opacity-60"
              style={{ backgroundColor: '#036DB7' }}
            >
              {saveMutation.isPending ? '저장 중…' : '설정 저장'}
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-[13px] text-[#40B22C]">
                <IconCheck size={14} />저장되었습니다
              </span>
            )}
            {saveMutation.isError && (
              <span className="text-[13px] text-[#D61D21]">저장 실패</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── AdminSmsPage ──────────────────────────────────────────────────────────────

const NOW = new Date()
const CURRENT_YEAR = NOW.getFullYear()
const CURRENT_MONTH = NOW.getMonth() + 1

export default function AdminSmsPage() {
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH)
  const [resendingId, setResendingId] = useState<string | null>(null)
  const [resendResult, setResendResult] = useState<{ id: string; ok: boolean } | null>(null)

  const queryClient = useQueryClient()
  const { from, to } = getMonthRange(selectedYear, selectedMonth)

  const { data, isLoading, isError } = useQuery<SmsLogsResponse>({
    queryKey: ['admin-sms-logs', from, to],
    queryFn: () => apiGet<SmsLogsResponse>('/api/admin/sms-logs', { from, to }),
  })

  const resendMutation = useMutation({
    mutationFn: (id: string) => apiPost(`/api/admin/sms-logs/${id}/resend`, {}),
    onSuccess: (_, id) => {
      setResendResult({ id, ok: true })
      setResendingId(null)
      queryClient.invalidateQueries({ queryKey: ['admin-sms-logs', from, to] })
      setTimeout(() => setResendResult(null), 3000)
    },
    onError: (_, id) => {
      setResendResult({ id, ok: false })
      setResendingId(null)
      setTimeout(() => setResendResult(null), 3000)
    },
  })

  const logs = data?.data ?? []
  const yearOptions = [CURRENT_YEAR + 1, CURRENT_YEAR, CURRENT_YEAR - 1]
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1)
  const successCount = logs.filter((l) => l.status === 'SUCCESS').length
  const failedCount = logs.filter((l) => l.status === 'FAILED').length

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      <div>
        <h1 className="text-[22px] font-bold text-[#242E40]">SMS 설정</h1>
        <p className="text-[13px] text-[#667085]">발주처 연락처와 SMS 발송 이력을 관리합니다</p>
      </div>

      <SmsConfigSection />

      <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D9E1E5] flex-wrap gap-3">
          <h2 className="text-[15px] font-bold text-[#242E40]">SMS 발송 이력</h2>
          <div className="flex items-center gap-2">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            >
              {yearOptions.map((y) => <option key={y} value={y}>{y}년</option>)}
            </select>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="h-9 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
            >
              {monthOptions.map((m) => <option key={m} value={m}>{m}월</option>)}
            </select>
          </div>
        </div>

        {!isLoading && !isError && (
          <div className="grid grid-cols-3 gap-3 p-4 border-b border-[#D9E1E5]">
            <div className="bg-[#F9FAFB] border border-[#D9E1E5] rounded-lg p-3">
              <p className="text-[11px] text-[#667085] mb-0.5">총 발송</p>
              <p className="text-[20px] font-bold text-[#242E40]">{logs.length}건</p>
            </div>
            <div className="bg-[#F9FAFB] border border-[#D9E1E5] rounded-lg p-3">
              <p className="text-[11px] text-[#667085] mb-0.5">성공</p>
              <p className="text-[20px] font-bold text-[#40B22C]">{successCount}건</p>
            </div>
            <div className="bg-[#F9FAFB] border border-[#D9E1E5] rounded-lg p-3">
              <p className="text-[11px] text-[#667085] mb-0.5">실패</p>
              <p className="text-[20px] font-bold text-[#D61D21]">{failedCount}건</p>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">불러오는 중…</div>
        ) : isError ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#D61D21]">데이터를 불러오는데 실패했습니다</div>
        ) : logs.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            {selectedYear}년 {selectedMonth}월에 발송된 SMS가 없습니다
          </div>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">발송일시</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">메뉴 날짜</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">수량</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">상태</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">내용 미리보기</th>
                <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">작업</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 text-[#667085] whitespace-nowrap">{formatDatetime(log.sentAt)}</td>
                  <td className="px-4 py-3 font-medium text-[#242E40]">{formatDate(log.date)}</td>
                  <td className="px-4 py-3 text-[#242E40]">
                    <span>총 {log.totalCount}</span>
                    <span className="text-[#667085] ml-1">(A:{log.menuACount} / B:{log.menuBCount})</span>
                  </td>
                  <td className="px-4 py-3">
                    {log.status === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#ECFDF3] text-[#40B22C] font-medium">
                        <IconCheck size={11} />성공
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#FFF0F0] text-[#D61D21] font-medium">
                        <IconX size={11} />실패
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <p className="text-[12px] text-[#667085] truncate">{log.content}</p>
                    {log.errorMessage && (
                      <p className="text-[11px] text-[#D61D21] truncate mt-0.5">{log.errorMessage}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {log.status === 'FAILED' && (
                      <button
                        onClick={() => {
                          setResendingId(log.id)
                          resendMutation.mutate(log.id)
                        }}
                        disabled={resendMutation.isPending && resendingId === log.id}
                        className="flex items-center gap-1 text-[12px] text-[#036DB7] border border-[#036DB7] rounded px-2 py-1 hover:bg-[#EBF4FB] disabled:opacity-60 ml-auto"
                      >
                        <IconRefresh size={13} />재발송
                      </button>
                    )}
                    {resendResult?.id === log.id && (
                      <span className={`text-[11px] ${resendResult.ok ? 'text-[#40B22C]' : 'text-[#D61D21]'}`}>
                        {resendResult.ok ? '재발송 성공' : '재발송 실패'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
