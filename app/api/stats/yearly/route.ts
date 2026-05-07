import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/stats/yearly?year=2026
 * 연간 월별 신청 횟수 (사용 내역 차트용)
 */
export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.' },
      { status: 401 },
    );
  }

  const { searchParams } = req.nextUrl;
  const yearParam = searchParams.get('year');
  const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();

  if (isNaN(year)) {
    return NextResponse.json(
      { ok: false, error: '유효하지 않은 year 값입니다.' },
      { status: 400 },
    );
  }

  const firstDay = new Date(Date.UTC(year, 0, 1));
  const lastDay = new Date(Date.UTC(year, 11, 31));

  const orders = await prisma.order.findMany({
    where: {
      userId: session.user.id,
      date: { gte: firstDay, lte: lastDay },
      status: { in: ['CONFIRMED', 'CANCELLED_BY_USER', 'CANCELLED_AUTO'] },
    },
    select: { date: true, status: true },
  });

  // 월별 카운트 (1~12)
  const monthlyCounts = Array(12).fill(0);
  const confirmedByMonth = Array(12).fill(0);

  for (const order of orders) {
    const month = new Date(order.date).getUTCMonth(); // 0-indexed
    monthlyCounts[month]++;
    if (order.status === 'CONFIRMED') {
      confirmedByMonth[month]++;
    }
  }

  const currentMonth = new Date().getMonth() + 1; // 1-indexed

  const data = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    count: monthlyCounts[i],
    confirmedCount: confirmedByMonth[i],
    current: i + 1 === currentMonth,
  }));

  const nonZero = data.filter((d) => d.count > 0);
  const yearTotal = data.reduce((sum, d) => sum + d.count, 0);
  const monthlyAvg = nonZero.length > 0 ? yearTotal / nonZero.length : 0;
  const topMonthIdx = monthlyCounts.indexOf(Math.max(...monthlyCounts));

  return NextResponse.json({
    ok: true,
    data: {
      year,
      months: data,
      summary: {
        yearTotal,
        monthlyAvg: parseFloat(monthlyAvg.toFixed(1)),
        topMonth:
          monthlyCounts[topMonthIdx] > 0
            ? { month: topMonthIdx + 1, count: monthlyCounts[topMonthIdx] }
            : null,
      },
    },
  });
}
