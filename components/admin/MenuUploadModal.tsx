'use client'

import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface Menu {
  id: string
  menuNameA: string
  menuImageA: string
  menuNameB?: string
  menuImageB?: string
}

interface Props {
  date: string
  existingMenu: Menu | null
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

function ImageField({
  label,
  required,
  name,
  preview,
  onChange,
}: {
  label: string
  required?: boolean
  name: string
  preview: string
  onChange: (file: File | null) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    if (file && file.size > MAX_SIZE) {
      alert('이미지 파일은 5MB 이하만 가능합니다.')
      e.target.value = ''
      return
    }
    onChange(file)
  }

  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </Label>
      <div
        className="border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center p-4 cursor-pointer hover:border-[#036DB7] transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="preview" className="max-h-32 object-contain rounded" />
        ) : (
          <div className="text-center text-gray-400 text-sm">
            <p>클릭하여 이미지 선택</p>
            <p className="text-xs mt-1">jpg / png / webp · 5MB 이하</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept={ACCEPT}
        className="hidden"
        onChange={handleChange}
      />
    </div>
  )
}

export default function MenuUploadModal({
  date,
  existingMenu,
  open,
  onClose,
  onSuccess,
}: Props) {
  const [menuNameA, setMenuNameA] = useState(existingMenu?.menuNameA ?? '')
  const [menuNameB, setMenuNameB] = useState(existingMenu?.menuNameB ?? '')
  const [imageFileA, setImageFileA] = useState<File | null>(null)
  const [imageFileB, setImageFileB] = useState<File | null>(null)
  const [previewA, setPreviewA] = useState(existingMenu?.menuImageA ?? '')
  const [previewB, setPreviewB] = useState(existingMenu?.menuImageB ?? '')
  const [loading, setLoading] = useState(false)

  const handleImageA = (file: File | null) => {
    setImageFileA(file)
    setPreviewA(file ? URL.createObjectURL(file) : existingMenu?.menuImageA ?? '')
  }

  const handleImageB = (file: File | null) => {
    setImageFileB(file)
    setPreviewB(file ? URL.createObjectURL(file) : existingMenu?.menuImageB ?? '')
  }

  const handleSave = async () => {
    if (!menuNameA.trim()) {
      alert('메뉴 A 이름은 필수입니다.')
      return
    }
    if (!existingMenu && !imageFileA) {
      alert('메뉴 A 이미지는 필수입니다.')
      return
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('date', date)
      formData.append('menuNameA', menuNameA)
      if (imageFileA) formData.append('menuImageA', imageFileA)
      if (menuNameB.trim()) formData.append('menuNameB', menuNameB)
      if (imageFileB) formData.append('menuImageB', imageFileB)

      const res = existingMenu
        ? await fetch(`/api/admin/menus/${existingMenu.id}`, { method: 'PATCH', body: formData })
        : await fetch('/api/admin/menus', { method: 'POST', body: formData })

      if (!res.ok) throw new Error('저장 실패')
      onSuccess()
      onClose()
    } catch {
      alert('저장 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!existingMenu) return
    if (!confirm('메뉴를 삭제하시겠습니까?')) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/menus/${existingMenu.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('삭제 실패')
      onSuccess()
      onClose()
    } catch {
      alert('삭제 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const dateLabel = new Date(date).toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md w-full max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#0D2240]">
            {dateLabel} 메뉴 {existingMenu ? '수정' : '등록'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 메뉴 A */}
          <div className="space-y-3 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm font-semibold text-[#036DB7]">메뉴 A</p>
            <div className="space-y-1.5">
              <Label htmlFor="menuNameA">
                이름 <span className="text-red-500">*</span>
              </Label>
              <Input
                id="menuNameA"
                placeholder="예: 제육볶음 정식"
                value={menuNameA}
                onChange={(e) => setMenuNameA(e.target.value)}
              />
            </div>
            <ImageField
              label="이미지"
              required={!existingMenu}
              name="menuImageA"
              preview={previewA}
              onChange={handleImageA}
            />
          </div>

          {/* 메뉴 B */}
          <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm font-semibold text-gray-500">메뉴 B (선택)</p>
            <div className="space-y-1.5">
              <Label htmlFor="menuNameB">이름</Label>
              <Input
                id="menuNameB"
                placeholder="예: 된장찌개 정식"
                value={menuNameB}
                onChange={(e) => setMenuNameB(e.target.value)}
              />
            </div>
            <ImageField
              label="이미지"
              name="menuImageB"
              preview={previewB}
              onChange={handleImageB}
            />
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 bg-transparent border-0 p-0 mt-2">
          {existingMenu && (
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              삭제
            </Button>
          )}
          <div className="flex gap-2 w-full sm:w-auto sm:ml-auto">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="flex-1 sm:flex-none"
            >
              취소
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              className="flex-1 sm:flex-none bg-[#036DB7] hover:bg-[#025a9a] text-white"
            >
              {loading ? '저장 중...' : '저장'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
