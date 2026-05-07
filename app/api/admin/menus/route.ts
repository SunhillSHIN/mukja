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

// GET /api/admin/menus?year=2026&month=05
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = searchParams.get('year');
  const month = searchParams.get('month');

  if (!year || !month) {
    return NextResponse.json(
      { ok: false, error: 'year, month 파라미터가 필요합니다.' },
      { status: 400 },
    );
  }

  const monthStart = new Date(`${year}-${month}-01T00:00:00.000Z`);
  const nextMonth = new Date(Number(year), Number(month), 1); // month는 이미 1-based

  const menus = await prisma.menu.findMany({
    where: { date: { gte: monthStart, lt: nextMonth } },
    orderBy: { date: 'asc' },
  });

  return NextResponse.json({ ok: true, data: menus });
}

// POST /api/admin/menus
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const formData = await req.formData();
  const dateStr = formData.get('date') as string | null;
  const menuNameA = formData.get('menuNameA') as string | null;
  const menuImageAFile = formData.get('menuImageA') as File | null;
  const menuNameB = formData.get('menuNameB') as string | null;
  const menuImageBFile = formData.get('menuImageB') as File | null;

  if (!dateStr || !menuNameA || !menuImageAFile) {
    return NextResponse.json(
      { ok: false, error: 'date, menuNameA, menuImageA는 필수입니다.' },
      { status: 400 },
    );
  }

  const menuImageAPath = await saveImage(menuImageAFile, dateStr, 'A');
  let menuImageBPath: string | undefined;
  if (menuNameB && menuImageBFile) {
    menuImageBPath = await saveImage(menuImageBFile, dateStr, 'B');
  }

  const menu = await prisma.menu.create({
    data: {
      date: new Date(`${dateStr}T00:00:00.000Z`),
      menuNameA,
      menuImageA: menuImageAPath,
      menuNameB: menuNameB ?? null,
      menuImageB: menuImageBPath ?? null,
      createdById: session.user.id,
    },
  });

  return NextResponse.json({ ok: true, data: menu }, { status: 201 });
}
