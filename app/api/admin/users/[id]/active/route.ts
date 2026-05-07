import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// PATCH /api/admin/users/[id]/active
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { isActive } = body as { isActive?: boolean };

  if (typeof isActive !== 'boolean') {
    return NextResponse.json(
      { ok: false, error: 'isActive는 boolean이어야 합니다.' },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: '사용자를 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  // 본인 계정은 비활성화 불가
  if (params.id === session.user.id && !isActive) {
    return NextResponse.json(
      { ok: false, error: '본인 계정은 비활성화할 수 없습니다.' },
      { status: 400 },
    );
  }

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { isActive },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
    },
  });

  return NextResponse.json({ ok: true, data: updated });
}
