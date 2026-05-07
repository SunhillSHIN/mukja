'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface SmsConfig {
  vendorPhone: string
  sendTime: string
  template: string
}

const DEFAULT_TEMPLATE =
  '[밥묵자] {date} 점심 주문\n총 {total}건\n- 메뉴 A({menuNameA}): {countA}건\n- 메뉴 B({menuNameB}): {countB}건\n명단: {names}'

const MOCK_DATA = {
  date: '2026-05-04(월)',
  total: 12,
  menuNameA: '제육볶음 정식',
  menuNameB: '된장찌개 정식',
  countA: 7,
  countB: 5,
  names: '홍길동, 김철수, 이영희 외 9명',
}

function renderTemplate(template: string): string {
  return template
    .replace('{date}', MOCK_DATA.date)
    .replace('{total}', String(MOCK_DATA.total))
    .replace('{menuNameA}', MOCK_DATA.menuNameA)
    .replace('{menuNameB}', MOCK_DATA.menuNameB)
    .replace('{countA}', String(MOCK_DATA.countA))
    .replace('{countB}', String(MOCK_DATA.countB))
    .replace('{names}', MOCK_DATA.names)
}

async function fetchConfig(): Promise<SmsConfig> {
  const res = await fetch('/api/admin/sms-config')
  if (!res.ok) throw new Error('SMS 설정 조회 실패')
  return res.json()
}

async function saveConfig(data: SmsConfig): Promise<SmsConfig> {
  const res = await fetch('/api/admin/sms-config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('SMS 설정 저장 실패')
  return res.json()
}

export default function SmsConfigForm() {
  const [vendorPhone, setVendorPhone] = useState('')
  const [sendTime, setSendTime] = useState('09:00')
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE)
  const [preview, setPreview] = useState('')
  const [saved, setSaved] = useState(false)

  const { data } = useQuery({
    queryKey: ['admin-sms-config'],
    queryFn: fetchConfig,
  })

  useEffect(() => {
    if (data) {
      setVendorPhone(data.vendorPhone ?? '')
      setSendTime(data.sendTime ?? '09:00')
      setTemplate(data.template ?? DEFAULT_TEMPLATE)
    }
  }, [data])

  const mutation = useMutation({
    mutationFn: saveConfig,
    onSuccess: () => {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    },
    onError: () => alert('설정 저장에 실패했습니다.'),
  })

  const handlePreview = () => {
    setPreview(renderTemplate(template))
  }

  const handleSave = () => {
    mutation.mutate({ vendorPhone, sendTime, template })
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-[#0D2240]">SMS 발송 설정</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* 업체 전화번호 */}
        <div className="space-y-1.5">
          <Label htmlFor="vendorPhone">도시락 업체 전화번호</Label>
          <Input
            id="vendorPhone"
            type="tel"
            placeholder="010-0000-0000"
            value={vendorPhone}
            onChange={(e) => setVendorPhone(e.target.value)}
          />
        </div>

        {/* 발송 시각 */}
        <div className="space-y-1.5">
          <Label htmlFor="sendTime">발송 시각</Label>
          <Input
            id="sendTime"
            type="time"
            value={sendTime}
            onChange={(e) => setSendTime(e.target.value)}
            className="w-36"
          />
        </div>

        {/* 템플릿 */}
        <div className="space-y-1.5">
          <Label htmlFor="smsTemplate">SMS 템플릿</Label>
          <p className="text-xs text-gray-400">
            사용 가능한 변수: {'{date}'} {'{total}'} {'{menuNameA}'} {'{menuNameB}'} {'{countA}'} {'{countB}'} {'{names}'}
          </p>
          <textarea
            id="smsTemplate"
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            rows={6}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
          />
        </div>

        {/* 미리보기 버튼 */}
        <Button
          variant="outline"
          onClick={handlePreview}
          className="w-full sm:w-auto border-[#036DB7] text-[#036DB7] hover:bg-blue-50"
        >
          미리보기
        </Button>

        {/* 미리보기 결과 */}
        {preview && (
          <div className="bg-gray-800 text-green-400 rounded-lg p-4 text-sm font-mono whitespace-pre-wrap">
            <p className="text-gray-400 text-xs mb-2">--- 미리보기 (가상 데이터) ---</p>
            {preview}
          </div>
        )}

        {/* 저장 버튼 */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={mutation.isPending}
            className="bg-[#036DB7] hover:bg-[#025a9a] text-white"
          >
            {mutation.isPending ? '저장 중...' : saved ? '저장됨 ✓' : '저장'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
