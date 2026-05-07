import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getRemainingCoupons } from '@/lib/coupon-service';

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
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
  });

  if (!user) {
    return NextResponse.json(
      { ok: false, error: '유저를 찾을 수 없습니다.', status: 404 },
      { status: 404 },
    );
  }

  const coupon = await getRemainingCoupons(user.id);

  return NextResponse.json({
    ok: true,
    data: {
      ...user,
      coupon,
    },
  });
}
