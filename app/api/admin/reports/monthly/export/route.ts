import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ExcelJS from 'exceljs';

// GET /api/admin/reports/monthly/export?year=2026&month=05
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const year = searchParams.get('year');
  const month = searchParams.get('month');

  if (!year || !month) {
    return NextResponse.json(
      { ok: false, error: 'year, month 파라미터가 필요합니다.' },
      { status: 400 },
    );
  }

  const yearMonth = `${year}-${month}`;
  const monthStart = new Date(`${yearMonth}-01T00:00:00.000Z`);
  const nextMonthStart = new Date(Number(year), Number(month), 1);

  const orders = await prisma.order.findMany({
    where: { date: { gte: monthStart, lt: nextMonthStart } },
    include: { user: { select: { id: true, name: true, department: true } } },
    orderBy: { date: 'asc' },
  });

  const confirmed = orders.filter((o) => o.status === 'CONFIRMED');
  const autoCancelledDates = new Set(
    orders
      .filter((o) => o.status === 'CANCELLED_AUTO')
      .map((o) => o.date.toISOString().slice(0, 10)),
  );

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

  // ── 시트 1: 전체 요약 ────────────────────────────────────
  const summarySheet = workbook.addWorksheet('전체요약');
  summarySheet.columns = [
    { header: '항목', key: 'label', width: 24 },
    { header: '값', key: 'value', width: 16 },
  ];
  styleHeader(summarySheet.getRow(1));

  const menuACount = confirmed.filter((o) => o.menuChoice === 'A').length;
  const menuBCount = confirmed.filter((o) => o.menuChoice === 'B').length;

  summarySheet.addRows([
    { label: '월', value: yearMonth },
    { label: '총 주문 수 (확정)', value: confirmed.length },
    { label: '메뉴 A 주문 수', value: menuACount },
    { label: '메뉴 B 주문 수', value: menuBCount },
    { label: '자동 취소된 날 수', value: autoCancelledDates.size },
  ]);

  // ── 시트 2: 부서별 ───────────────────────────────────────
  const deptSheet = workbook.addWorksheet('부서별');
  deptSheet.columns = [
    { header: '부서', key: 'department', width: 20 },
    { header: '총 주문', key: 'totalOrders', width: 12 },
    { header: '메뉴 A', key: 'menuA', width: 12 },
    { header: '메뉴 B', key: 'menuB', width: 12 },
  ];
  styleHeader(deptSheet.getRow(1));

  const deptMap = new Map<
    string,
    { totalOrders: number; menuA: number; menuB: number }
  >();
  for (const o of confirmed) {
    const dept = o.user.department ?? '미지정';
    const cur = deptMap.get(dept) ?? { totalOrders: 0, menuA: 0, menuB: 0 };
    cur.totalOrders++;
    if (o.menuChoice === 'A') cur.menuA++;
    else cur.menuB++;
    deptMap.set(dept, cur);
  }
  for (const [department, stats] of deptMap.entries()) {
    deptSheet.addRow({ department, ...stats });
  }

  // ── 시트 3: 개인별 ───────────────────────────────────────
  const userSheet = workbook.addWorksheet('개인별');
  userSheet.columns = [
    { header: '이름', key: 'name', width: 16 },
    { header: '부서', key: 'department', width: 20 },
    { header: '총 주문', key: 'totalOrders', width: 12 },
    { header: '메뉴 A', key: 'menuA', width: 12 },
    { header: '메뉴 B', key: 'menuB', width: 12 },
  ];
  styleHeader(userSheet.getRow(1));

  const userMap = new Map<
    string,
    { name: string; department: string; totalOrders: number; menuA: number; menuB: number }
  >();
  for (const o of confirmed) {
    const uid = o.user.id;
    const cur = userMap.get(uid) ?? {
      name: o.user.name,
      department: o.user.department ?? '미지정',
      totalOrders: 0,
      menuA: 0,
      menuB: 0,
    };
    cur.totalOrders++;
    if (o.menuChoice === 'A') cur.menuA++;
    else cur.menuB++;
    userMap.set(uid, cur);
  }
  for (const stats of userMap.values()) {
    userSheet.addRow(stats);
  }

  // ── 버퍼로 직렬화 후 Response 반환 ──────────────────────
  const buffer = await workbook.xlsx.writeBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename=mukja-report-${yearMonth}.xlsx`,
    },
  });
}
