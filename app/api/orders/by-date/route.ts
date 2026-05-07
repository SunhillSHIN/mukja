import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/orders/by-date?date=2026-05-15
 * 특정 날짜의 CONFIRMED 신청 현황 + 메뉴 + 본인 신청 여부
 */
export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const dateParam = req.nextUrl.searchParams.get('date');

  if (!dateParam) {
    return NextResponse.json(
      { ok: false, error: 'date 파라미터가 필요합니다.', status: 400 },
      { status: 400 },
    );
  }

  const dateParts = dateParam.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateParts) {
    return NextResponse.json(
      { ok: false, error: '날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)', status: 400 },
      { status: 400 },
    );
  }

  const targetDate = new Date(
    Date.UTC(
      parseInt(dateParts[1], 10),
      parseInt(dateParts[2], 10) - 1,
      parseInt(dateParts[3], 10),
    ),
  );

  const [orders, menu] = await Promise.all([
    prisma.order.findMany({
      where: {
        date: targetDate,
        status: 'CONFIRMED',
      },
      include: {
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.menu.findUnique({
      where: { date: targetDate },
    }),
  ]);

  const myOrder = orders.find((o) => o.userId === session.user.id) ?? null;

  return NextResponse.json({
    ok: true,
    data: {
      date: dateParam,
      count: orders.length,
      names: orders.map((o) => o.user.name),
      menu: menu
        ? {
            nameA: menu.menuNameA,
            imageA: menu.menuImageA,
            nameB: menu.menuNameB ?? null,
            imageB: menu.menuImageB ?? null,
          }
        : null,
      myOrder: myOrder
        ? { id: myOrder.id, menuChoice: myOrder.menuChoice }
        : null,
    },
  });
}
