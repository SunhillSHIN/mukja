import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { refundCoupon } from '@/lib/coupon-service';
import { isDeadlinePassed, formatYearMonth } from '@/lib/date-utils';

/**
 * DELETE /api/orders/[id]
 * 도시락 신청 취소
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const { id } = params;

  // Order 조회 + 본인 확인
  const order = await prisma.order.findUnique({
    where: { id },
  });

  if (!order) {
    return NextResponse.json(
      { ok: false, error: '신청 내역을 찾을 수 없습니다.', status: 404 },
      { status: 404 },
    );
  }

  if (order.userId !== session.user.id) {
    return NextResponse.json(
      { ok: false, error: '본인의 신청만 취소할 수 있습니다.', status: 403 },
      { status: 403 },
    );
  }

  if (order.status !== 'CONFIRMED') {
    return NextResponse.json(
      { ok: false, error: '이미 취소된 신청입니다.', status: 400 },
      { status: 400 },
    );
  }

  // 마감(09:00 KST) 이후 취소 불가
  const orderDate = new Date(order.date);
  if (isDeadlinePassed(orderDate)) {
    return NextResponse.json(
      { ok: false, error: '마감 시간(09:00) 이후에는 취소할 수 없습니다.', status: 400 },
      { status: 400 },
    );
  }

  // 쿠폰 환불에 필요한 yearMonth (신청 날짜 기준)
  const yearMonth = formatYearMonth(orderDate);

  // 트랜잭션: Order CANCELLED_BY_USER + cancelledAt + 쿠폰 환불
  let cancelledOrder;
  try {
    cancelledOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: {
          status: 'CANCELLED_BY_USER',
          cancelledAt: new Date(),
        },
      });

      await refundCoupon(session.user.id, yearMonth, tx);

      return updated;
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '취소 처리 중 오류가 발생했습니다.';
    return NextResponse.json(
      { ok: false, error: message, status: 500 },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, data: cancelledOrder });
}
