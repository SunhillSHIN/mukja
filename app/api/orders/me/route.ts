import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/orders/me?year=2026&month=05
 * 해당 월 본인 신청 내역 전체 (status 포함)
 */
export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const { searchParams } = req.nextUrl;
  const yearParam = searchParams.get('year');
  const monthParam = searchParams.get('month');

  if (!yearParam || !monthParam) {
    return NextResponse.json(
      { ok: false, error: 'year, month 파라미터가 필요합니다.', status: 400 },
      { status: 400 },
    );
  }

  const year = parseInt(yearParam, 10);
  const month = parseInt(monthParam, 10);

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json(
      { ok: false, error: '유효하지 않은 year/month 값입니다.', status: 400 },
      { status: 400 },
    );
  }

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));

  const orders = await prisma.order.findMany({
    where: {
      userId: session.user.id,
      date: { gte: firstDay, lte: lastDay },
    },
    orderBy: { date: 'asc' },
    select: {
      id: true,
      date: true,
      menuChoice: true,
      status: true,
      cancelledAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ ok: true, data: orders });
}
