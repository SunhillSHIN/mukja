import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/orders?from=YYYY-MM-DD&to=YYYY-MM-DD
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

  const fromDate = new Date(from + 'T00:00:00.000Z');
  const toDate = new Date(to + 'T23:59:59.999Z');

  const orders = await prisma.order.findMany({
    where: { date: { gte: fromDate, lte: toDate } },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          department: true,
          email: true,
          employeeNumber: true,
        },
      },
    },
    orderBy: [{ date: 'asc' }, { user: { name: 'asc' } }],
  });

  const data = orders.map((o) => ({
    id: o.id,
    date: o.date.toISOString(),
    userId: o.user.id,
    userName: o.user.name,
    department: o.user.department,
    email: o.user.email,
    employeeNumber: o.user.employeeNumber,
    menuChoice: o.menuChoice,
    status: o.status,
    cancelledAt: o.cancelledAt,
    createdAt: o.createdAt,
  }));

  return NextResponse.json({ ok: true, data });
}
