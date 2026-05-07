import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendSms } from '@/lib/sms';

// POST /api/admin/sms-logs/[id]/resend
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const original = await prisma.smsLog.findUnique({ where: { id: params.id } });
  if (!original) {
    return NextResponse.json(
      { ok: false, error: 'SMS 발송 이력을 찾을 수 없습니다.' },
      { status: 404 },
    );
  }

  // 재발송 실행
  const result = await sendSms(original.phone, original.content);

  // 새 SmsLog 생성
  const newLog = await prisma.smsLog.create({
    data: {
      date: original.date,
      phone: original.phone,
      content: original.content,
      totalCount: original.totalCount,
      menuACount: original.menuACount,
      menuBCount: original.menuBCount,
      status: result.success ? 'SUCCESS' : 'FAILED',
      errorMessage: result.error ?? null,
    },
  });

  return NextResponse.json({ ok: true, data: newLog });
}
