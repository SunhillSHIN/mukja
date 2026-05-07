import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { deductCoupon, getRemainingCoupons } from '@/lib/coupon-service';
import { isDeadlinePassed, isBusinessDay, getAvailableDates } from '@/lib/date-utils';

/**
 * POST /api/orders
 * 도시락 신청
 * body: { date: string, menu_choice: 'A' | 'B' }
 */
export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  // isActive 체크
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isActive: true },
  });

  if (!user) {
    return NextResponse.json(
      { ok: false, error: '유저를 찾을 수 없습니다.', status: 404 },
      { status: 404 },
    );
  }

  if (!user.isActive) {
    return NextResponse.json(
      { ok: false, error: '비활성화된 계정입니다.', status: 403 },
      { status: 403 },
    );
  }

  let body: { date?: unknown; menu_choice?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: '잘못된 요청 형식입니다.', status: 400 },
      { status: 400 },
    );
  }

  const { date: dateParam, menu_choice } = body;

  if (!dateParam || typeof dateParam !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'date 파라미터가 필요합니다.', status: 400 },
      { status: 400 },
    );
  }

  if (menu_choice !== 'A' && menu_choice !== 'B') {
    return NextResponse.json(
      { ok: false, error: 'menu_choice는 A 또는 B여야 합니다.', status: 400 },
      { status: 400 },
    );
  }

  // 날짜 파싱 (YYYY-MM-DD → UTC Date)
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

  // 마감(09:00 KST) 체크
  if (isDeadlinePassed(targetDate)) {
    return NextResponse.json(
      { ok: false, error: '신청 마감 시간(09:00)이 지났습니다.', status: 400 },
      { status: 400 },
    );
  }

  // 영업일 7일 이내 체크 (공휴일 DB 조회)
  const allHolidays = await prisma.holiday.findMany({
    select: { date: true },
  });
  const holidayDates = allHolidays.map((h) => new Date(h.date));

  // 영업일 여부 확인
  if (!isBusinessDay(targetDate, holidayDates)) {
    return NextResponse.json(
      { ok: false, error: '영업일이 아닌 날짜입니다.', status: 400 },
      { status: 400 },
    );
  }

  // 7 영업일 이내 여부 확인
  const availableDates = getAvailableDates(holidayDates);
  const availableSet = new Set(
    availableDates.map((d) => d.toISOString().slice(0, 10)),
  );
  if (!availableSet.has(dateParam)) {
    return NextResponse.json(
      { ok: false, error: '신청 가능한 날짜 범위(7 영업일)를 벗어났습니다.', status: 400 },
      { status: 400 },
    );
  }

  // 이미 신청 여부 체크
  const existingOrder = await prisma.order.findUnique({
    where: { userId_date: { userId: user.id, date: targetDate } },
  });

  if (existingOrder) {
    if (existingOrder.status === 'CONFIRMED') {
      return NextResponse.json(
        { ok: false, error: '이미 신청된 날짜입니다.', status: 409 },
        { status: 409 },
      );
    }
    // CANCELLED 상태인 경우 재신청 허용 — 아래 트랜잭션에서 upsert 처리
  }

  // 쿠폰 잔여 체크
  const couponStatus = await getRemainingCoupons(user.id);
  if (couponStatus.remaining <= 0) {
    return NextResponse.json(
      { ok: false, error: '사용 가능한 쿠폰이 없습니다.', status: 400 },
      { status: 400 },
    );
  }

  // 트랜잭션: 쿠폰 차감 + Order 생성(또는 재활성화)
  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      await deductCoupon(user.id, tx);

      if (existingOrder) {
        // 취소된 건 재신청
        return tx.order.update({
          where: { id: existingOrder.id },
          data: {
            menuChoice: menu_choice,
            status: 'CONFIRMED',
            cancelledAt: null,
          },
        });
      }

      return tx.order.create({
        data: {
          userId: user.id,
          date: targetDate,
          menuChoice: menu_choice,
          status: 'CONFIRMED',
        },
      });
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '신청 처리 중 오류가 발생했습니다.';
    return NextResponse.json(
      { ok: false, error: message, status: 500 },
      { status: 500 },
    );
  }

  const updatedCoupon = await getRemainingCoupons(user.id);

  return NextResponse.json(
    {
      ok: true,
      data: {
        order,
        remainingCoupons: updatedCoupon.remaining,
      },
    },
    { status: 201 },
  );
}

/**
 * GET /api/orders
 * 내 전체 신청 목록 (간단 버전)
 */
export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { date: 'desc' },
    select: {
      id: true,
      date: true,
      menuChoice: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ ok: true, data: orders });
}
