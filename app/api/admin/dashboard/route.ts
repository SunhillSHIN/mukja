import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const now = new Date();
  // KST 기준 오늘/내일 날짜 계산
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(now.getTime() + kstOffset);

  const todayStr = kstNow.toISOString().slice(0, 10);
  const tomorrowDate = new Date(kstNow);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().slice(0, 10);

  // 이번달 yearMonth
  const year = kstNow.getUTCFullYear();
  const month = String(kstNow.getUTCMonth() + 1).padStart(2, '0');
  const yearMonth = `${year}-${month}`;
  const monthStart = new Date(`${yearMonth}-01T00:00:00.000Z`);
  const nextMonthStart = new Date(
    year,
    kstNow.getUTCMonth() + 1,
    1,
  );

  // 오늘/내일 신청 현황
  async function getDayStats(dateStr: string) {
    const date = new Date(`${dateStr}T00:00:00.000Z`);
    const orders = await prisma.order.findMany({
      where: { date, status: 'CONFIRMED' },
      select: { menuChoice: true },
    });
    const totalCount = orders.length;
    const menuACount = orders.filter((o) => o.menuChoice === 'A').length;
    const menuBCount = orders.filter((o) => o.menuChoice === 'B').length;

    let status: 'confirmed' | 'at-risk' | 'cancelled';
    if (totalCount === 0) {
      status = 'cancelled';
    } else if (totalCount < 3) {
      status = 'at-risk';
    } else {
      status = 'confirmed';
    }

    return { totalCount, menuACount, menuBCount, status };
  }

  const [todayStats, tomorrowStats] = await Promise.all([
    getDayStats(todayStr),
    getDayStats(tomorrowStr),
  ]);

  // 이번달 요약
  const [totalOrders, autoCancelledOrders, monthlyCoupons, menuCount] =
    await Promise.all([
      prisma.order.count({
        where: {
          date: { gte: monthStart, lt: nextMonthStart },
          status: 'CONFIRMED',
        },
      }),
      // 자동 취소된 날 수 (distinct date)
      prisma.order.findMany({
        where: {
          date: { gte: monthStart, lt: nextMonthStart },
          status: 'CANCELLED_AUTO',
        },
        select: { date: true },
        distinct: ['date'],
      }),
      // 사용된 쿠폰 / 발급된 쿠폰
      prisma.monthlyCoupon.aggregate({
        where: { yearMonth },
        _sum: { used: true, total: true },
      }),
      // 메뉴 등록된 날 수
      prisma.menu.count({
        where: {
          date: { gte: monthStart, lt: nextMonthStart },
        },
      }),
    ]);

  const monthlySummary = {
    totalOrders,
    autoCancelledDays: autoCancelledOrders.length,
    usedCoupons: monthlyCoupons._sum.used ?? 0,
    issuedCoupons: monthlyCoupons._sum.total ?? 0,
    menuRegisteredDays: menuCount,
  };

  return NextResponse.json({
    ok: true,
    data: {
      today: { date: todayStr, ...todayStats },
      tomorrow: { date: tomorrowStr, ...tomorrowStats },
      monthlySummary,
    },
  });
}
