import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/sms-config
export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const config = await prisma.smsConfig.findFirst();

  return NextResponse.json({ ok: true, data: config ?? null });
}

// PATCH /api/admin/sms-config
export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { vendorPhone, vendorEmail, sendTime, template } = body as {
    vendorPhone?: string;
    vendorEmail?: string;
    sendTime?: string;
    template?: string;
  };

  if (!vendorPhone || !template) {
    return NextResponse.json(
      { ok: false, error: 'vendorPhone, template은 필수입니다.' },
      { status: 400 },
    );
  }

  const existing = await prisma.smsConfig.findFirst();

  let config;
  if (existing) {
    config = await prisma.smsConfig.update({
      where: { id: existing.id },
      data: {
        vendorPhone,
        vendorEmail: vendorEmail ?? existing.vendorEmail,
        sendTime: sendTime ?? existing.sendTime,
        template,
        updatedById: session.user.id,
      },
    });
  } else {
    config = await prisma.smsConfig.create({
      data: {
        vendorPhone,
        vendorEmail: vendorEmail ?? '',
        sendTime: sendTime ?? '09:00',
        template,
        updatedById: session.user.id,
      },
    });
  }

  return NextResponse.json({ ok: true, data: config });
}
