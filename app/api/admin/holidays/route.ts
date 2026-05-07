import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/holidays?year=2026
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = searchParams.get('year');

  if (!year) {
    return NextResponse.json(
      { ok: false, error: 'year 파라미터가 필요합니다.' },
      { status: 400 },
    );
  }

  const yearStart = new Date(`${year}-01-01T00:00:00.000Z`);
  const yearEnd = new Date(`${Number(year) + 1}-01-01T00:00:00.000Z`);

  const holidays = await prisma.holiday.findMany({
    where: { date: { gte: yearStart, lt: yearEnd } },
    orderBy: { date: 'asc' },
  });

  return NextResponse.json({ ok: true, data: holidays });
}

// POST /api/admin/holidays
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { date, name } = body as { date?: string; name?: string };

  if (!date || !name) {
    return NextResponse.json(
      { ok: false, error: 'date, name은 필수입니다.' },
      { status: 400 },
    );
  }

  const holiday = await prisma.holiday.create({
    data: {
      date: new Date(`${date}T00:00:00.000Z`),
      name,
      createdById: session.user.id,
    },
  });

  return NextResponse.json({ ok: true, data: holiday }, { status: 201 });
}
