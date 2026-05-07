import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/coupons/me/history?year=2026
 * 해당 연도 월별 쿠폰 사용 내역
 */
export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const yearParam = req.nextUrl.searchParams.get('year');

  if (!yearParam) {
    return NextResponse.json(
      { ok: false, error: 'year 파라미터가 필요합니다.', status: 400 },
      { status: 400 },
    );
  }

  const year = parseInt(yearParam, 10);
  if (isNaN(year)) {
    return NextResponse.json(
      { ok: false, error: '유효하지 않은 year 값입니다.', status: 400 },
      { status: 400 },
    );
  }

  // yearMonth가 "2026-01" ~ "2026-12" 범위인 레코드 조회
  const coupons = await prisma.monthlyCoupon.findMany({
    where: {
      userId: session.user.id,
      yearMonth: {
        gte: `${year}-01`,
        lte: `${year}-12`,
      },
    },
    orderBy: { yearMonth: 'asc' },
    select: {
      id: true,
      yearMonth: true,
      total: true,
      used: true,
    },
  });

  const data = coupons.map((c) => ({
    ...c,
    remaining: c.total - c.used,
  }));

  return NextResponse.json({ ok: true, data });
}
