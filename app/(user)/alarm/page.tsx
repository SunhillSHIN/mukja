'use client'

import { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet, apiPatch } from '@/lib/api-client'
import {
  IconInfoCircle,
  IconMailForward,
  IconClock,
  IconX,
  IconToolsKitchen2,
  IconTicket,
  IconMail,
  IconBrandTeams,
  IconCircleCheck,
} from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface FlatSettings {
  orderCompletedEmail: boolean
  orderCompletedTeams: boolean
  deadlineReminderEmail: boolean
  deadlineReminderTeams: boolean
  autoCancelledEmail: boolean
  autoCancelledTeams: boolean
  menuUploadedEmail: boolean
  menuUploadedTeams: boolean
  couponLowEmail: boolean
  couponLowTeams: boolean
}

interface ApiResponse {
  ok: boolean
  data: FlatSettings
}

// ── 상수 ──────────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS: FlatSettings = {
  orderCompletedEmail: true,
  orderCompletedTeams: false,
  deadlineReminderEmail: false,
  deadlineReminderTeams: true,
  autoCancelledEmail: true,
  autoCancelledTeams: true,
  menuUploadedEmail: false,
  menuUploadedTeams: true,
  couponLowEmail: true,
  couponLowTeams: false,
}

const ALARM_ITEMS: {
  emailKey: keyof FlatSettings
  teamsKey: keyof FlatSettings
  label: string
  desc: string
  icon: React.ElementType
  iconBg: string
  iconColor: string
}[] = [
  {
    emailKey: 'orderCompletedEmail',
    teamsKey: 'orderCompletedTeams',
    label: '신청 완료',
    desc: '신청한 직후 (실시간)',
    icon: IconMailForward,
    iconBg: '#EBF4FB',
    iconColor: '#036DB7',
  },
  {
    emailKey: 'deadlineReminderEmail',
    teamsKey: 'deadlineReminderTeams',
    label: '마감 임박',
    desc: '매일 08:30 (마감 30분 전)',
    icon: IconClock,
    iconBg: '#FFF1CC',
    iconColor: '#F98E02',
  },
  {
    emailKey: 'autoCancelledEmail',
    teamsKey: 'autoCancelledTeams',
    label: '자동 취소',
    desc: '매일 09:00 (3명 미달 시)',
    icon: IconX,
    iconBg: '#FCDFD1',
    iconColor: '#D61D21',
  },
  {
    emailKey: 'menuUploadedEmail',
    teamsKey: 'menuUploadedTeams',
    label: '월초 메뉴 등록',
    desc: '매월 초 (1일경)',
    icon: IconToolsKitchen2,
    iconBg: '#E6FBD5',
    iconColor: '#40B22C',
  },
  {
    emailKey: 'couponLowEmail',
    teamsKey: 'couponLowTeams',
    label: '쿠폰 잔여 부족',
    desc: '월말 잔여 5개 이하 (실시간)',
    icon: IconTicket,
    iconBg: '#ECFCFF',
    iconColor: '#036DB7',
  },
]

// ── Toggle Switch ──────────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex w-10 h-[22px] rounded-full transition-colors shrink-0 ${
        checked ? 'bg-[#036DB7]' : 'bg-[#D1D5DB]'
      }`}
    >
      <span
        className={`absolute top-[2px] w-[18px] h-[18px] bg-white rounded-full shadow transition-transform ${
          checked ? 'translate-x-[20px]' : 'translate-x-[2px]'
        }`}
      />
    </button>
  )
}

// ── ToggleBox ──────────────────────────────────────────────────────────────────

interface ToggleBoxProps {
  type: 'email' | 'teams'
  active: boolean
  onChange: (v: boolean) => void
}

function ToggleBox({ type, active, onChange }: ToggleBoxProps) {
  const Icon = type === 'email' ? IconMail : IconBrandTeams
  const label = type === 'email' ? '이메일' : 'Teams'

  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3 py-2 border transition-colors min-w-[110px] ${
        active
          ? 'bg-[#ECFCFF] border-[#036DB7]'
          : 'bg-[#F7F9FC] border-[#DFE7EB]'
      }`}
    >
      <Icon size={14} className={active ? 'text-[#036DB7]' : 'text-[#9CA3AF]'} />
      <span className={`text-[12px] flex-1 ${active ? 'text-[#036DB7] font-medium' : 'text-[#9CA3AF]'}`}>
        {label}
      </span>
      <ToggleSwitch checked={active} onChange={onChange} />
    </div>
  )
}

// ── AlarmCard ──────────────────────────────────────────────────────────────────

interface AlarmCardProps {
  item: typeof ALARM_ITEMS[0]
  settings: FlatSettings
  onToggle: (key: keyof FlatSettings, value: boolean) => void
}

function AlarmCard({ item, settings, onToggle }: AlarmCardProps) {
  const Icon = item.icon
  return (
    <div className="bg-white border border-[#D9E1E5] rounded-lg p-4 flex items-center gap-4">
      {/* 아이콘 박스 */}
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: item.iconBg }}
      >
        <Icon size={22} style={{ color: item.iconColor }} />
      </div>

      {/* 텍스트 */}
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-bold text-[#242E40]">{item.label}</p>
        <p className="text-[12px] text-[#667085] mt-0.5">{item.desc}</p>
      </div>

      {/* 토글 박스들 */}
      <div className="flex gap-2 shrink-0">
        <ToggleBox
          type="email"
          active={settings[item.emailKey]}
          onChange={(v) => onToggle(item.emailKey, v)}
        />
        <ToggleBox
          type="teams"
          active={settings[item.teamsKey]}
          onChange={(v) => onToggle(item.teamsKey, v)}
        />
      </div>
    </div>
  )
}

// ── AlarmPage ─────────────────────────────────────────────────────────────────

export default function AlarmPage() {
  const [settings, setSettings] = useState<FlatSettings>(DEFAULT_SETTINGS)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { data: response } = useQuery<ApiResponse>({
    queryKey: ['notification-settings'],
    queryFn: () => apiGet<ApiResponse>('/api/notifications/settings'),
  })

  useEffect(() => {
    if (response?.data) {
      setSettings(response.data)
    }
  }, [response])

  const saveSettings = async (newSettings: FlatSettings) => {
    try {
      await apiPatch('/api/notifications/settings', newSettings)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2500)
    } catch {
      // silent
    }
  }

  const handleToggle = (key: keyof FlatSettings, value: boolean) => {
    const newSettings = { ...settings, [key]: value }
    setSettings(newSettings)

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => saveSettings(newSettings), 300)
  }

  const handleAllOn = () => {
    const allOn = Object.fromEntries(
      Object.keys(settings).map((k) => [k, true])
    ) as unknown as FlatSettings
    setSettings(allOn)
    saveSettings(allOn)
  }

  const handleAllOff = () => {
    const allOff = Object.fromEntries(
      Object.keys(settings).map((k) => [k, false])
    ) as unknown as FlatSettings
    setSettings(allOff)
    saveSettings(allOff)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    saveSettings(DEFAULT_SETTINGS)
  }

  return (
    <div className="p-6 space-y-4 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div>
        <h1 className="text-[24px] font-bold text-[#242E40]">알람 설정</h1>
        <p className="text-[13px] text-[#667085]">
          이메일 / Microsoft Teams 채널별로 알람을 받는 종류를 선택할 수 있습니다
        </p>
      </div>

      {/* 안내 배너 */}
      <div className="bg-[#ECFCFF] border border-[#96E0F7] rounded-lg p-3 flex items-start gap-2">
        <IconInfoCircle size={16} className="text-[#036DB7] shrink-0 mt-0.5" />
        <div>
          <p className="text-[13px] font-semibold text-[#036DB7]">알람 채널은 자동으로 매칭됩니다</p>
          <p className="text-[12px] text-[#036DB7]/80 mt-0.5">
            이메일은 mmm SSO 등록 주소, Teams는 본인 채팅창으로 발송됩니다
          </p>
        </div>
      </div>

      {/* 일괄 설정 */}
      <div className="bg-white border border-[#D9E1E5] rounded-lg p-4 flex items-center justify-between">
        <div>
          <p className="text-[14px] font-semibold text-[#242E40]">일괄 설정</p>
          <p className="text-[12px] text-[#667085]">모든 알람을 한 번에 켜거나 끄세요</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleAllOff}
            className="h-8 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] hover:bg-[#F7F9FC] transition-colors"
          >
            모두 OFF
          </button>
          <button
            onClick={handleAllOn}
            className="h-8 px-3 bg-[#036DB7] text-white rounded text-[13px] hover:bg-[#025a9a] transition-colors"
          >
            모두 ON
          </button>
        </div>
      </div>

      {/* 알람 카드 5개 */}
      <div className="space-y-3">
        {ALARM_ITEMS.map((item) => (
          <AlarmCard
            key={item.emailKey}
            item={item}
            settings={settings}
            onToggle={handleToggle}
          />
        ))}
      </div>

      {/* 하단 바 */}
      <div className="bg-white border border-[#D9E1E5] rounded-lg p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13px] text-[#667085]">
          <IconCircleCheck size={16} className="text-[#40B22C]" />
          {saveStatus === 'saved' ? '저장되었습니다' : '변경사항이 자동 저장됩니다'}
        </div>
        <button
          onClick={handleReset}
          className="h-8 px-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] hover:bg-[#F7F9FC] transition-colors"
        >
          기본값 복원
        </button>
      </div>
    </div>
  )
}
