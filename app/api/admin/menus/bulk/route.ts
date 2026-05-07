import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface BulkMenuItem {
  date: string;
  menuNameA: string;
  menuNameB?: string;
}

// POST /api/admin/menus/bulk
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  let body: { menus?: BulkMenuItem[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: '유효하지 않은 JSON 형식입니다.' },
      { status: 400 },
    );
  }

  const { menus } = body;

  if (!Array.isArray(menus) || menus.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'menus 배열이 비어있거나 유효하지 않습니다.' },
      { status: 400 },
    );
  }

  const results = await Promise.all(
    menus.map(async ({ date, menuNameA, menuNameB }) => {
      const parsedDate = new Date(date + 'T00:00:00.000Z');

      const existing = await prisma.menu.findUnique({ where: { date: parsedDate } });

      return prisma.menu.upsert({
        where: { date: parsedDate },
        update: {
          menuNameA,
          menuNameB: menuNameB || null,
          menuImageA: existing?.menuImageA || '',
          menuImageB: null,
        },
        create: {
          date: parsedDate,
          menuNameA,
          menuImageA: '',
          menuNameB: menuNameB || null,
          menuImageB: null,
          createdById: session.user.id,
        },
      });
    }),
  );

  return NextResponse.json({ ok: true, data: { count: results.length } });
}
