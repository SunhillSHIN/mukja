'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPatch } from '@/lib/api-client'
import { IconSearch, IconShieldCheck, IconUser } from '@tabler/icons-react'

// ── 타입 ──────────────────────────────────────────────────────────────────────

interface UserItem {
  id: string
  mmmUserId: string
  email: string
  name: string
  department: string | null
  role: 'USER' | 'ADMIN'
  isActive: boolean
  createdAt: string
}

interface UsersResponse {
  ok: boolean
  data: UserItem[]
}

// ── UsersPage ─────────────────────────────────────────────────────────────────

export default function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all')
  const [confirmToggle, setConfirmToggle] = useState<{
    user: UserItem
    action: 'activate' | 'deactivate' | 'makeAdmin' | 'makeUser'
  } | null>(null)

  const queryClient = useQueryClient()

  const { data, isLoading, isError } = useQuery<UsersResponse>({
    queryKey: ['admin-users'],
    queryFn: () => apiGet<UsersResponse>('/api/admin/users'),
  })

  const activeMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiPatch(`/api/admin/users/${id}/active`, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setConfirmToggle(null)
    },
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'USER' | 'ADMIN' }) =>
      apiPatch(`/api/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setConfirmToggle(null)
    },
  })

  const allUsers = data?.data ?? []

  const filtered = allUsers.filter((u) => {
    const matchesSearch =
      !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.department ?? '').toLowerCase().includes(search.toLowerCase())
    const matchesActive =
      filterActive === 'all' ||
      (filterActive === 'active' && u.isActive) ||
      (filterActive === 'inactive' && !u.isActive)
    return matchesSearch && matchesActive
  })

  const totalCount = allUsers.length
  const activeCount = allUsers.filter((u) => u.isActive).length
  const adminCount = allUsers.filter((u) => u.role === 'ADMIN').length

  function handleConfirm() {
    if (!confirmToggle) return
    const { user, action } = confirmToggle
    if (action === 'activate') activeMutation.mutate({ id: user.id, isActive: true })
    else if (action === 'deactivate') activeMutation.mutate({ id: user.id, isActive: false })
    else if (action === 'makeAdmin') roleMutation.mutate({ id: user.id, role: 'ADMIN' })
    else if (action === 'makeUser') roleMutation.mutate({ id: user.id, role: 'USER' })
  }

  const isMutating = activeMutation.isPending || roleMutation.isPending

  const confirmLabels = {
    activate: { title: '계정 활성화', desc: '이 사용자의 계정을 활성화하시겠습니까?', btn: '활성화', danger: false },
    deactivate: { title: '계정 비활성화', desc: '이 사용자는 로그인이 제한됩니다. 비활성화하시겠습니까?', btn: '비활성화', danger: true },
    makeAdmin: { title: '관리자 권한 부여', desc: '이 사용자에게 관리자 권한을 부여하시겠습니까?', btn: '권한 부여', danger: false },
    makeUser: { title: '일반 사용자로 변경', desc: '관리자 권한을 회수하고 일반 사용자로 변경합니다.', btn: '권한 회수', danger: true },
  }

  return (
    <div className="p-6 space-y-5 bg-[#F9FAFB] min-h-full">
      {/* 헤더 */}
      <div>
        <h1 className="text-[22px] font-bold text-[#242E40]">사용자 관리</h1>
        <p className="text-[13px] text-[#667085]">mmm SSO 연동 사용자 목록 및 권한을 관리합니다</p>
      </div>

      {/* 요약 카드 */}
      {!isLoading && !isError && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-[#D9E1E5] rounded-lg p-4">
            <p className="text-[12px] text-[#667085] mb-1">전체 사용자</p>
            <p className="text-[24px] font-bold text-[#242E40]">{totalCount}명</p>
          </div>
          <div className="bg-white border border-[#D9E1E5] rounded-lg p-4">
            <p className="text-[12px] text-[#667085] mb-1">활성 사용자</p>
            <p className="text-[24px] font-bold text-[#40B22C]">{activeCount}명</p>
          </div>
          <div className="bg-white border border-[#D9E1E5] rounded-lg p-4">
            <p className="text-[12px] text-[#667085] mb-1">관리자</p>
            <p className="text-[24px] font-bold text-[#036DB7]">{adminCount}명</p>
          </div>
        </div>
      )}

      {/* 검색 + 필터 */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="이름, 이메일, 팀 검색..."
            className="w-full h-9 pl-9 pr-3 border border-[#D0D5DD] rounded text-[13px] text-[#242E40] bg-white"
          />
        </div>
        <div className="flex rounded border border-[#D0D5DD] overflow-hidden text-[13px]">
          {(['all', 'active', 'inactive'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilterActive(f)}
              className={`px-3 h-9 transition-colors ${
                filterActive === f
                  ? 'bg-[#036DB7] text-white'
                  : 'bg-white text-[#667085] hover:bg-[#F7F9FC]'
              }`}
            >
              {f === 'all' ? '전체' : f === 'active' ? '활성' : '비활성'}
            </button>
          ))}
        </div>
      </div>

      {/* 테이블 */}
      <div className="bg-white border border-[#D9E1E5] rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            불러오는 중…
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#D61D21]">
            데이터를 불러오는데 실패했습니다
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#667085]">
            검색 결과가 없습니다
          </div>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#D9E1E5] bg-[#F7F9FC]">
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">이름</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">이메일</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">팀</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">권한</th>
                <th className="text-left px-4 py-3 text-[12px] font-semibold text-[#667085]">상태</th>
                <th className="text-right px-4 py-3 text-[12px] font-semibold text-[#667085]">작업</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id} className="border-b border-[#D9E1E5] last:border-0 hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 font-medium text-[#242E40]">{user.name}</td>
                  <td className="px-4 py-3 text-[#667085]">{user.email}</td>
                  <td className="px-4 py-3 text-[#667085]">{user.department ?? '-'}</td>
                  <td className="px-4 py-3">
                    {user.role === 'ADMIN' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#EBF4FB] text-[#036DB7] font-semibold">
                        <IconShieldCheck size={11} />
                        관리자
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-[#F7F9FC] text-[#667085] font-medium">
                        <IconUser size={11} />
                        일반
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {user.isActive ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] bg-[#ECFDF3] text-[#40B22C] font-medium">
                        활성
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] bg-[#F7F9FC] text-[#9CA3AF] font-medium">
                        비활성
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* 권한 변경 */}
                      {user.role === 'ADMIN' ? (
                        <button
                          onClick={() => setConfirmToggle({ user, action: 'makeUser' })}
                          className="text-[11px] px-2 py-1 border border-[#D0D5DD] rounded text-[#667085] hover:bg-[#F7F9FC]"
                        >
                          권한 회수
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmToggle({ user, action: 'makeAdmin' })}
                          className="text-[11px] px-2 py-1 border border-[#036DB7] rounded text-[#036DB7] hover:bg-[#EBF4FB]"
                        >
                          관리자 지정
                        </button>
                      )}
                      {/* 활성/비활성 */}
                      {user.isActive ? (
                        <button
                          onClick={() => setConfirmToggle({ user, action: 'deactivate' })}
                          className="text-[11px] px-2 py-1 border border-[#D61D21] rounded text-[#D61D21] hover:bg-[#FFF0F0]"
                        >
                          비활성화
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmToggle({ user, action: 'activate' })}
                          className="text-[11px] px-2 py-1 border border-[#40B22C] rounded text-[#40B22C] hover:bg-[#F0FFF4]"
                        >
                          활성화
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 확인 모달 */}
      {confirmToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 p-6">
            <h3 className="text-[16px] font-bold text-[#242E40] mb-1">
              {confirmLabels[confirmToggle.action].title}
            </h3>
            <p className="text-[13px] text-[#667085] mb-1">
              <span className="font-semibold text-[#242E40]">{confirmToggle.user.name}</span> ({confirmToggle.user.email})
            </p>
            <p className="text-[13px] text-[#667085] mb-5">
              {confirmLabels[confirmToggle.action].desc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmToggle(null)}
                className="px-4 py-2 text-[13px] text-[#667085] border border-[#D0D5DD] rounded hover:bg-[#F9FAFB]"
              >
                취소
              </button>
              <button
                onClick={handleConfirm}
                disabled={isMutating}
                className={`px-4 py-2 text-[13px] text-white rounded disabled:opacity-60 ${
                  confirmLabels[confirmToggle.action].danger
                    ? 'bg-[#D61D21]'
                    : 'bg-[#036DB7]'
                }`}
              >
                {isMutating ? '처리 중…' : confirmLabels[confirmToggle.action].btn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
