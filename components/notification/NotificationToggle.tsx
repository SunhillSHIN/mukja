'use client'

import { Switch } from '@/components/ui/switch'

interface NotificationToggleProps {
  label: string
  description?: string
  emailEnabled: boolean
  teamsEnabled: boolean
  onEmailChange: (v: boolean) => void
  onTeamsChange: (v: boolean) => void
}

export function NotificationToggle({
  label,
  description,
  emailEnabled,
  teamsEnabled,
  onEmailChange,
  onTeamsChange,
}: NotificationToggleProps) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3">
      {/* 라벨 */}
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>

      {/* 토글 행 */}
      <div className="flex items-center gap-6">
        {/* 이메일 */}
        <label className="flex items-center gap-2 cursor-pointer">
          <span className="text-xs text-muted-foreground">이메일</span>
          <Switch
            checked={emailEnabled}
            onCheckedChange={onEmailChange}
          />
        </label>

        {/* Teams */}
        <label className="flex items-center gap-2 cursor-pointer">
          <span className="text-xs text-muted-foreground">Teams</span>
          <Switch
            checked={teamsEnabled}
            onCheckedChange={onTeamsChange}
          />
        </label>
      </div>
    </div>
  )
}
