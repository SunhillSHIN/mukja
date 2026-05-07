import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';

const UPLOAD_DIR =
  process.env.UPLOAD_DIR ??
  path.join(process.cwd(), 'public', 'uploads', 'menus');

async function saveImage(
  file: File,
  dateStr: string,
  slot: 'A' | 'B',
): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const filename = `${dateStr}-${slot}.${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(filepath, Buffer.from(arrayBuffer));

  return `/uploads/menus/${filename}`;
}

// PATCH /api/admin/menus/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const existing = await prisma.menu.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ ok: false, error: '메뉴를 찾을 수 없습니다.' }, { status: 404 });
  }

  const formData = await req.formData();
  const dateStr = (formData.get('date') as string | null) ??
    existing.date.toISOString().slice(0, 10);
  const menuNameA = (formData.get('menuNameA') as string | null) ?? existing.menuNameA;
  const menuImageAFile = formData.get('menuImageA') as File | null;
  const menuNameB = (formData.get('menuNameB') as string | null) ?? existing.menuNameB;
  const menuImageBFile = formData.get('menuImageB') as File | null;

  let menuImageA = existing.menuImageA;
  if (menuImageAFile && menuImageAFile.size > 0) {
    menuImageA = await saveImage(menuImageAFile, dateStr, 'A');
  }

  let menuImageB = existing.menuImageB;
  if (menuImageBFile && menuImageBFile.size > 0) {
    menuImageB = await saveImage(menuImageBFile, dateStr, 'B');
  }

  const updated = await prisma.menu.update({
    where: { id: params.id },
    data: {
      date: new Date(`${dateStr}T00:00:00.000Z`),
      menuNameA,
      menuImageA,
      menuNameB: menuNameB ?? null,
      menuImageB: menuImageB ?? null,
    },
  });

  return NextResponse.json({ ok: true, data: updated });
}

// DELETE /api/admin/menus/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const existing = await prisma.menu.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ ok: false, error: '메뉴를 찾을 수 없습니다.' }, { status: 404 });
  }

  await prisma.menu.delete({ where: { id: params.id } });

  // 이미지 파일 삭제 시도 (실패해도 무시)
  async function tryDeleteFile(urlPath: string | null) {
    if (!urlPath) return;
    const filename = path.basename(urlPath);
    try {
      await fs.unlink(path.join(UPLOAD_DIR, filename));
    } catch {
      // 파일이 없거나 삭제 실패 시 무시
    }
  }

  await Promise.all([
    tryDeleteFile(existing.menuImageA),
    tryDeleteFile(existing.menuImageB),
  ]);

  return NextResponse.json({ ok: true, data: { id: params.id } });
}
