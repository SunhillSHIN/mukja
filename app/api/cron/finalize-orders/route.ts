import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { refundCoupon } from '@/lib/coupon-service';
import { sendSms, buildOrderSmsContent } from '@/lib/sms';
import { formatYearMonth } from '@/lib/date-utils';

const MIN_ORDER_COUNT = 3;

function getCronDate(): string {
  // KST 기준 오늘 날짜
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(Date.now() + kstOffset);
  return kstNow.toISOString().slice(0, 10);
}

// POST /api/cron/finalize-orders
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const todayStr = getCronDate();
  const todayDate = new Date(`${todayStr}T00:00:00.000Z`);

  // ── 멱등성 체크: 오늘 날짜로 SmsLog가 이미 있으면 skip ──
  const existingLog = await prisma.smsLog.findFirst({
    where: { date: todayDate },
  });
  if (existingLog) {
    return NextResponse.json({
      ok: true,
      message: `이미 처리된 날짜입니다. (${todayStr})`,
      skipped: true,
    });
  }

  // ── 오늘 CONFIRMED 주문 조회 ─────────────────────────────
  const confirmedOrders = await prisma.order.findMany({
    where: { date: todayDate, status: 'CONFIRMED' },
    include: { user: { select: { id: true, name: true } } },
  });

  // ── 최소 주문량 미충족 → 전부 CANCELLED_AUTO + 쿠폰 환불 ──
  if (confirmedOrders.length < MIN_ORDER_COUNT) {
    await prisma.$transaction(async (tx) => {
      for (const order of confirmedOrders) {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'CANCELLED_AUTO', cancelledAt: new Date() },
        });

        const yearMonth = formatYearMonth(order.date);
        await refundCoupon(order.user.id, yearMonth, tx);
      }
    });

    return NextResponse.json({
      ok: true,
      message: `최소 주문량 미달 — ${confirmedOrders.length}건 자동 취소 처리됨.`,
      cancelledCount: confirmedOrders.length,
    });
  }

  // ── 최소 주문량 충족 → SMS 발주 ─────────────────────────
  const smsConfig = await prisma.smsConfig.findFirst();
  if (!smsConfig) {
    return NextResponse.json(
      { ok: false, error: 'SMS 설정이 없습니다. 관리자에서 설정 후 재시도하세요.' },
      { status: 500 },
    );
  }

  // 오늘 메뉴 조회
  const menu = await prisma.menu.findUnique({ where: { date: todayDate } });
  const menuNames = {
    A: menu?.menuNameA ?? '메뉴 A',
    B: menu?.menuNameB ?? '메뉴 B',
  };

  const orderList = confirmedOrders.map((o) => ({
    name: o.user.name,
    menuChoice: o.menuChoice,
  }));

  const content = buildOrderSmsContent(todayStr, orderList, menuNames);
  const result = await sendSms(smsConfig.vendorPhone, content);

  const menuACount = orderList.filter((o) => o.menuChoice === 'A').length;
  const menuBCount = orderList.filter((o) => o.menuChoice === 'B').length;

  // SmsLog 저장
  const smsLog = await prisma.smsLog.create({
    data: {
      date: todayDate,
      phone: smsConfig.vendorPhone,
      content,
      totalCount: confirmedOrders.length,
      menuACount,
      menuBCount,
      status: result.success ? 'SUCCESS' : 'FAILED',
      errorMessage: result.error ?? null,
    },
  });

  return NextResponse.json({
    ok: true,
    message: `발주 SMS 발송 완료 (${confirmedOrders.length}건)`,
    smsLogId: smsLog.id,
    smsSent: result.success,
  });
}
