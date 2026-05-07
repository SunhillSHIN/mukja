import { NextRequest, NextResponse } from 'next/server';
import { issueMonthlyCoups } from '@/lib/coupon-service';
import { formatYearMonth } from '@/lib/date-utils';

// POST /api/cron/reset-coupons
// 매월 1일 00:00 KST 실행
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const yearMonth = formatYearMonth(new Date());
  const result = await issueMonthlyCoups(yearMonth);

  return NextResponse.json({
    ok: true,
    message: `${yearMonth} 월별 쿠폰 발급 완료`,
    created: result.created,
  });
}
