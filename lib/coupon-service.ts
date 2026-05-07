import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { formatYearMonth } from '@/lib/date-utils';

// PrismaTransaction 타입 — interactive transaction 클라이언트
export type PrismaTransaction = Prisma.TransactionClient;

// ── 조회 ──────────────────────────────────────────────────

/**
 * 당월 쿠폰 조회. 없으면 null 반환.
 */
export async function getCurrentCoupon(userId: string, yearMonth: string) {
  return prisma.monthlyCoupon.findUnique({
    where: { userId_yearMonth: { userId, yearMonth } },
  });
}

/**
 * 잔여 쿠폰 현황 반환
 */
export async function getRemainingCoupons(
  userId: string,
): Promise<{ used: number; total: number; remaining: number }> {
  const yearMonth = formatYearMonth(new Date());
  const coupon = await getCurrentCoupon(userId, yearMonth);

  if (!coupon) {
    return { used: 0, total: 0, remaining: 0 };
  }

  return {
    used: coupon.used,
    total: coupon.total,
    remaining: coupon.total - coupon.used,
  };
}

// ── 차감 / 환불 ────────────────────────────────────────────

/**
 * 트랜잭션 내 쿠폰 1개 차감.
 * 잔여 쿠폰이 없으면 Error를 throw한다.
 */
export async function deductCoupon(
  userId: string,
  tx: PrismaTransaction,
): Promise<void> {
  const yearMonth = formatYearMonth(new Date());

  const coupon = await tx.monthlyCoupon.findUnique({
    where: { userId_yearMonth: { userId, yearMonth } },
  });

  if (!coupon) {
    throw new Error('이번 달 쿠폰이 존재하지 않습니다.');
  }

  if (coupon.used >= coupon.total) {
    throw new Error('사용 가능한 쿠폰이 없습니다.');
  }

  await tx.monthlyCoupon.update({
    where: { userId_yearMonth: { userId, yearMonth } },
    data: { used: { increment: 1 } },
  });
}

/**
 * 트랜잭션 내 쿠폰 1개 환불.
 * used가 0이면 환불하지 않는다 (방어).
 */
export async function refundCoupon(
  userId: string,
  yearMonth: string,
  tx: PrismaTransaction,
): Promise<void> {
  const coupon = await tx.monthlyCoupon.findUnique({
    where: { userId_yearMonth: { userId, yearMonth } },
  });

  if (!coupon || coupon.used <= 0) return;

  await tx.monthlyCoupon.update({
    where: { userId_yearMonth: { userId, yearMonth } },
    data: { used: { decrement: 1 } },
  });
}

// ── 발급 (cron용) ──────────────────────────────────────────

/**
 * 전체 활성 유저에게 당월 쿠폰 10개 발급.
 * 이미 존재하는 경우 스킵(upsert의 update는 no-op).
 * 반환값: { created: number } — 신규 생성된 쿠폰 수
 */
export async function issueMonthlyCoups(
  yearMonth: string,
): Promise<{ created: number }> {
  const activeUsers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  let created = 0;

  // createMany + skipDuplicates 사용으로 한 번에 처리
  const result = await prisma.monthlyCoupon.createMany({
    data: activeUsers.map((u: { id: string }) => ({
      userId: u.id,
      yearMonth,
      total: 10,
      used: 0,
    })),
    skipDuplicates: true,
  });

  created = result.count;

  return { created };
}
