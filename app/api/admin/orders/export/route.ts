import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ExcelJS from 'exceljs';

// GET /api/admin/orders/export?from=YYYY-MM-DD&to=YYYY-MM-DD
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

  // ── ExcelJS 워크북 생성 ──────────────────────────────────
  const workbook = new ExcelJS.Workbook();
  workbook.creator = '밥묵자';
  workbook.created = new Date();

  // 헤더 스타일 헬퍼
  function styleHeader(row: ExcelJS.Row) {
    row.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9E1F2' },
      };
      cell.border = {
        bottom: { style: 'thin' },
      };
    });
  }

  // ── 시트: 신청 내역 ──────────────────────────────────────
  const sheet = workbook.addWorksheet('신청 내역');
  sheet.columns = [
    { header: '날짜', key: 'date', width: 14 },
    { header: '이름', key: 'userName', width: 14 },
    { header: '부서', key: 'department', width: 20 },
    { header: '이메일', key: 'email', width: 28 },
    { header: '사번', key: 'employeeNumber', width: 14 },
    { header: '메뉴', key: 'menu', width: 10 },
    { header: '상태', key: 'status', width: 12 },
  ];
  styleHeader(sheet.getRow(1));

  for (const o of orders) {
    const menuLabel = o.menuChoice === 'A' ? 'A메뉴' : 'B메뉴';
    const statusLabel =
      o.status === 'CONFIRMED'
        ? '확정'
        : o.status === 'CANCELLED_BY_USER'
          ? '본인취소'
          : '자동취소';

    sheet.addRow({
      date: o.date.toISOString().slice(0, 10),
      userName: o.user.name,
      department: o.user.department ?? '미지정',
      email: o.user.email,
      employeeNumber: o.user.employeeNumber ?? '-',
      menu: menuLabel,
      status: statusLabel,
    });
  }

  // ── 버퍼로 직렬화 후 Response 반환 ──────────────────────
  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename=mukja-orders-${from}-${to}.xlsx`,
    },
  });
}
