'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { IconRefresh } from '@tabler/icons-react'

interface SmsLog {
  id: string
  date: string
  sentAt: string
  count: number
  status: 'SUCCESS' | 'FAILED' | 'PENDING'
}

function getMonthRange() {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
  return { from, to }
}

async function fetchLogs(from: string, to: string): Promise<SmsLog[]> {
  const res = await fetch(`/api/admin/sms-logs?from=${from}&to=${to}`)
  if (!res.ok) throw new Error('SMS 로그 조회 실패')
  return res.json()
}

async function resendSms(id: string): Promise<void> {
  const res = await fetch(`/api/admin/sms-logs/${id}/resend`, { method: 'POST' })
  if (!res.ok) throw new Error('재발송 실패')
}

const statusLabel: Record<SmsLog['status'], string> = {
  SUCCESS: '성공',
  FAILED: '실패',
  PENDING: '대기',
}

const statusStyle: Record<SmsLog['status'], string> = {
  SUCCESS: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
}

export default function SmsLogTable() {
  const queryClient = useQueryClient()
  const { from, to } = getMonthRange()

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-sms-logs', from, to],
    queryFn: () => fetchLogs(from, to),
  })

  const resendMutation = useMutation({
    mutationFn: resendSms,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-sms-logs', from, to] })
    },
    onError: () => alert('재발송에 실패했습니다.'),
  })

  const handleResend = (id: string) => {
    if (!confirm('SMS를 재발송하시겠습니까?')) return
    resendMutation.mutate(id)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-[#0D2240]">
          이번달 SMS 발송 내역
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-gray-400">불러오는 중...</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">발송 내역이 없습니다.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left py-3 px-4 font-medium text-gray-500 whitespace-nowrap">날짜</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 whitespace-nowrap">발송시각</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500 whitespace-nowrap">건수</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500 whitespace-nowrap">상태</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-500 whitespace-nowrap">재발송</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className={cn(log.status === 'FAILED' && 'bg-red-50')}
                  >
                    <td className="py-3 px-4 text-gray-700 whitespace-nowrap">{log.date}</td>
                    <td className="py-3 px-4 text-gray-500 whitespace-nowrap">{log.sentAt}</td>
                    <td className="py-3 px-4 text-right font-medium text-gray-700 whitespace-nowrap">
                      {log.count.toLocaleString()}건
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-block text-xs font-semibold px-2 py-0.5 rounded-full',
                          statusStyle[log.status]
                        )}
                      >
                        {statusLabel[log.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {log.status === 'FAILED' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResend(log.id)}
                          disabled={resendMutation.isPending}
                          className="text-red-600 hover:text-red-700 hover:bg-red-100 h-7 text-xs gap-1"
                        >
                          <IconRefresh size={12} />
                          재발송
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
