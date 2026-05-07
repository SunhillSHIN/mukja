import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const MIN_ORDER_COUNT = 3;

// POST /api/cron/deadline-reminder
// 매일 08:30 KST 실행
// 내일 날짜 CONFIRMED 주문이 최소 기준 미달이면 신청자들에게 Teams 알림 발송 (stub)
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  // KST 기준 내일 날짜 계산
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(Date.now() + kstOffset);
  const tomorrowKST = new Date(kstNow);
  tomorrowKST.setUTCDate(tomorrowKST.getUTCDate() + 1);
  const tomorrowStr = tomorrowKST.toISOString().slice(0, 10);
  const tomorrowDate = new Date(`${tomorrowStr}T00:00:00.000Z`);

  // 내일 CONFIRMED 주문 조회
  const confirmedOrders = await prisma.order.findMany({
    where: { date: tomorrowDate, status: 'CONFIRMED' },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  if (confirmedOrders.length >= MIN_ORDER_COUNT) {
    // 최소 기준 충족 — 알림 불필요
    return NextResponse.json({
      ok: true,
      message: `내일(${tomorrowStr}) 주문 ${confirmedOrders.length}건 — 기준 충족, 알림 없음.`,
      notifiedCount: 0,
    });
  }

  // 기준 미달 — 신청자들에게 Teams 알림 (stub)
  console.log(
    `[cron/deadline-reminder] 내일(${tomorrowStr}) 주문 ${confirmedOrders.length}건 — 마감 임박 알림 발송 (stub)`,
  );

  for (const order of confirmedOrders) {
    // TODO: Teams webhook 또는 Graph API로 실제 알림 발송
    console.log(
      `[cron/deadline-reminder] stub 알림 → ${order.user.name} (${order.user.email})`,
    );
  }

  return NextResponse.json({
    ok: true,
    message: `내일(${tomorrowStr}) 마감 임박 알림 발송 완료 (stub)`,
    notifiedCount: confirmedOrders.length,
  });
}
