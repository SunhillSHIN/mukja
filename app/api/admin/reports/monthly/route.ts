import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/reports/monthly?year=2026&month=05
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

  const yearMonth = `${year}-${month}`;
  const monthStart = new Date(`${yearMonth}-01T00:00:00.000Z`);
  const nextMonthStart = new Date(Number(year), Number(month), 1);

  // 해당 월의 모든 주문 (user 정보 포함)
  const orders = await prisma.order.findMany({
    where: { date: { gte: monthStart, lt: nextMonthStart } },
    include: { user: { select: { id: true, name: true, department: true } } },
    orderBy: { date: 'asc' },
  });

  const confirmedOrders = orders.filter((o) => o.status === 'CONFIRMED');
  const autoCancelledOrders = orders.filter((o) => o.status === 'CANCELLED_AUTO');

  // 자동 취소된 날짜 수 (distinct date)
  const autoCancelledDates = new Set(
    autoCancelledOrders.map((o) => o.date.toISOString().slice(0, 10)),
  );

  // 전체 요약
  const summary = {
    yearMonth,
    totalOrders: confirmedOrders.length,
    menuACount: confirmedOrders.filter((o) => o.menuChoice === 'A').length,
    menuBCount: confirmedOrders.filter((o) => o.menuChoice === 'B').length,
    autoCancelledDays: autoCancelledDates.size,
    totalCancelled: autoCancelledOrders.length + orders.filter((o) => o.status === 'CANCELLED_BY_USER').length,
  };

  // 부서별 통계
  const deptMap = new Map<
    string,
    { department: string; totalOrders: number; menuACount: number; menuBCount: number }
  >();
  for (const o of confirmedOrders) {
    const dept = o.user.department ?? '미지정';
    const existing = deptMap.get(dept) ?? { department: dept, totalOrders: 0, menuACount: 0, menuBCount: 0 };
    existing.totalOrders++;
    if (o.menuChoice === 'A') existing.menuACount++;
    else existing.menuBCount++;
    deptMap.set(dept, existing);
  }
  const byDepartment = Array.from(deptMap.values()).sort((a, b) =>
    b.totalOrders - a.totalOrders,
  );

  // 개인별 통계
  const userMap = new Map<
    string,
    { userId: string; name: string; department: string; totalOrders: number; menuACount: number; menuBCount: number }
  >();
  for (const o of confirmedOrders) {
    const uid = o.user.id;
    const existing = userMap.get(uid) ?? {
      userId: uid,
      name: o.user.name,
      department: o.user.department ?? '미지정',
      totalOrders: 0,
      menuACount: 0,
      menuBCount: 0,
    };
    existing.totalOrders++;
    if (o.menuChoice === 'A') existing.menuACount++;
    else existing.menuBCount++;
    userMap.set(uid, existing);
  }
  const byUser = Array.from(userMap.values()).sort((a, b) =>
    b.totalOrders - a.totalOrders,
  );

  // 메뉴별 통계 (날짜별로 집계)
  const menuStats = {
    menuA: confirmedOrders.filter((o) => o.menuChoice === 'A').length,
    menuB: confirmedOrders.filter((o) => o.menuChoice === 'B').length,
  };

  return NextResponse.json({
    ok: true,
    data: {
      summary,
      byDepartment,
      byUser,
      menuStats,
    },
  });
}
