import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/sms-logs?from=2026-05-01&to=2026-05-31
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  if (!from || !to) {
    return NextResponse.json(
      { ok: false, error: 'from, to 파라미터가 필요합니다.' },
      { status: 400 },
    );
  }

  const fromDate = new Date(`${from}T00:00:00.000Z`);
  const toDate = new Date(`${to}T23:59:59.999Z`);

  const logs = await prisma.smsLog.findMany({
    where: { date: { gte: fromDate, lte: toDate } },
    orderBy: { sentAt: 'desc' },
  });

  return NextResponse.json({ ok: true, data: logs });
}
