import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getRemainingCoupons } from '@/lib/coupon-service';

/**
 * GET /api/coupons/me
 * 당월 잔여 쿠폰 조회
 */
export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const coupon = await getRemainingCoupons(session.user.id);

  return NextResponse.json({ ok: true, data: coupon });
}
