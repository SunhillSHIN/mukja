import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// DELETE /api/admin/holidays/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const existing = await prisma.holiday.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json(
      { ok: false, error: '공휴일을 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  await prisma.holiday.delete({ where: { id: params.id } });

  return NextResponse.json({ ok: true, data: { id: params.id } });
}
