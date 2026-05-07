import { NextRequest, NextResponse } from 'next/server';

// POST /api/cron/sync-mmm-users
// 매일 03:00 KST 실행
// mmm public API에서 사용자 목록을 가져와 DB 동기화
// NOTE: mmm access_token 발급 방법이 확정되면 실제 구현으로 교체할 것
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  // stub — mmm access token 확정 전
  console.log('[cron/sync-mmm-users] stub: mmm access token TBD');

  return NextResponse.json({
    ok: true,
    message: 'stub - mmm access token TBD',
  });
}
