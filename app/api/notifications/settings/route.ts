import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// 기본 알림 설정 값 (NotificationSetting 스키마와 동일)
const DEFAULT_SETTINGS = {
  orderCompletedEmail: true,
  orderCompletedTeams: false,
  deadlineReminderEmail: false,
  deadlineReminderTeams: true,
  autoCancelledEmail: true,
  autoCancelledTeams: true,
  menuUploadedEmail: false,
  menuUploadedTeams: true,
  couponLowEmail: true,
  couponLowTeams: false,
};

type NotificationSettingPatch = Partial<typeof DEFAULT_SETTINGS>;

/**
 * GET /api/notifications/settings
 * 본인 알림 설정 조회 (없으면 default 반환)
 */
export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  const setting = await prisma.notificationSetting.findUnique({
    where: { userId: session.user.id },
  });

  if (!setting) {
    return NextResponse.json({
      ok: true,
      data: { ...DEFAULT_SETTINGS, isDefault: true },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, userId: _userId, updatedAt: _updatedAt, ...rest } = setting;

  return NextResponse.json({
    ok: true,
    data: { ...rest, isDefault: false },
  });
}

/**
 * PATCH /api/notifications/settings
 * 알림 설정 저장/업서트
 * body: 5종 × 2채널 boolean 객체 (부분 업데이트 가능)
 */
export async function PATCH(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { ok: false, error: '로그인이 필요합니다.', status: 401 },
      { status: 401 },
    );
  }

  let body: NotificationSettingPatch;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: '잘못된 요청 형식입니다.', status: 400 },
      { status: 400 },
    );
  }

  // 허용된 키만 추출
  const allowedKeys = Object.keys(DEFAULT_SETTINGS) as (keyof typeof DEFAULT_SETTINGS)[];
  const patch: NotificationSettingPatch = {};

  for (const key of allowedKeys) {
    if (key in body) {
      if (typeof body[key] !== 'boolean') {
        return NextResponse.json(
          { ok: false, error: `${key} 값은 boolean이어야 합니다.`, status: 400 },
          { status: 400 },
        );
      }
      patch[key] = body[key];
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { ok: false, error: '변경할 설정 값이 없습니다.', status: 400 },
      { status: 400 },
    );
  }

  const setting = await prisma.notificationSetting.upsert({
    where: { userId: session.user.id },
    update: patch,
    create: {
      userId: session.user.id,
      ...DEFAULT_SETTINGS,
      ...patch,
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, userId: _userId, updatedAt: _updatedAt, ...rest } = setting;

  return NextResponse.json({
    ok: true,
    data: { ...rest, isDefault: false },
  });
}
