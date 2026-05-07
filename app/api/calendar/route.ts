import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isDeadlinePassed, getAvailableDates } from '@/lib/date-utils';

/**
 * GET /api/calendar?year=2026&month=05
 * 해당 월 전체 날짜에 대한 캘린더 데이터 반환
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

  // 해당 월의 첫날 ~ 마지막 날 (UTC 기준 날짜 범위)
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));

  // 배치 조회: 공휴일, 메뉴, 신청 데이터
  const [holidays, menus, orders] = await Promise.all([
    prisma.holiday.findMany({
      where: {
        date: { gte: firstDay, lte: lastDay },
      },
    }),
    prisma.menu.findMany({
      where: {
        date: { gte: firstDay, lte: lastDay },
      },
    }),
    prisma.order.findMany({
      where: {
        date: { gte: firstDay, lte: lastDay },
        status: 'CONFIRMED',
      },
      include: {
        user: { select: { id: true } },
      },
    }),
  ]);

  // 전체 공휴일 목록 (isAvailable 체크용, 오늘 포함 7 영업일)
  const allHolidays = await prisma.holiday.findMany({
    select: { date: true },
  });
  const holidayDates = allHolidays.map((h) => new Date(h.date));

  // 신청 가능한 날짜 집합 (영업일 7일 이내)
  const availableDates = getAvailableDates(holidayDates);
  const availableSet = new Set(
    availableDates.map((d) => d.toISOString().slice(0, 10)),
  );

  // 공휴일 Map: dateStr -> name
  const holidayMap = new Map(
    holidays.map((h) => [
      new Date(h.date).toISOString().slice(0, 10),
      h.name,
    ]),
  );

  // 메뉴 Map: dateStr -> menu
  const menuMap = new Map(
    menus.map((m) => [
      new Date(m.date).toISOString().slice(0, 10),
      m,
    ]),
  );

  // 신청 Map: dateStr -> Order[]
  const ordersByDate = new Map<string, typeof orders>();
  for (const order of orders) {
    const dateStr = new Date(order.date).toISOString().slice(0, 10);
    if (!ordersByDate.has(dateStr)) ordersByDate.set(dateStr, []);
    ordersByDate.get(dateStr)!.push(order);
  }

  // 날짜별 결과 조합
  const result = [];
  const totalDays = lastDay.getUTCDate();

  for (let day = 1; day <= totalDays; day++) {
    const dateUTC = new Date(Date.UTC(year, month - 1, day));
    const dateStr = dateUTC.toISOString().slice(0, 10);
    const dayOfWeek = dateUTC.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const holidayName = holidayMap.get(dateStr);
    const isHoliday = holidayName !== undefined;

    // 신청 가능 여부: availableSet에 포함 + 마감 전
    const isAvailable =
      availableSet.has(dateStr) && !isDeadlinePassed(dateUTC);

    const menu = menuMap.get(dateStr) ?? null;
    const dayOrders = ordersByDate.get(dateStr) ?? [];
    const orderCount = dayOrders.length;

    const myOrder =
      dayOrders.find((o) => o.userId === session.user.id) ?? null;

    result.push({
      date: dateStr,
      isWeekend,
      isHoliday,
      holidayName: holidayName ?? null,
      isAvailable,
      hasMenu: menu !== null,
      menu: menu
        ? {
            nameA: menu.menuNameA,
            imageA: menu.menuImageA,
            nameB: menu.menuNameB ?? null,
            imageB: menu.menuImageB ?? null,
          }
        : null,
      orderCount,
      myOrder: myOrder
        ? { id: myOrder.id, menuChoice: myOrder.menuChoice }
        : null,
      isUnderMinimum: orderCount < 3,
    });
  }

  return NextResponse.json({ ok: true, data: result });
}
