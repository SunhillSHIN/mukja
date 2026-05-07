import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/users?active=true
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const activeParam = searchParams.get('active');

  const where: { isActive?: boolean } = {};
  if (activeParam === 'true') where.isActive = true;
  else if (activeParam === 'false') where.isActive = false;

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      mmmUserId: true,
      email: true,
      name: true,
      department: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ ok: true, data: users });
}
