import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('시드 데이터 삽입 시작...');

  // ── 공휴일 (2026년) ────────────────────────────────────────────────────
  const holidays = [
    { date: '2026-01-01', name: '신정' },
    { date: '2026-01-28', name: '설날 연휴' },
    { date: '2026-01-29', name: '설날' },
    { date: '2026-01-30', name: '설날 연휴' },
    { date: '2026-03-01', name: '삼일절' },
    { date: '2026-05-01', name: '근로자의날' },
    { date: '2026-05-05', name: '어린이날' },
    { date: '2026-05-25', name: '부처님오신날' },
    { date: '2026-06-06', name: '현충일' },
    { date: '2026-08-15', name: '광복절' },
    { date: '2026-09-24', name: '추석 연휴' },
    { date: '2026-09-25', name: '추석' },
    { date: '2026-09-26', name: '추석 연휴' },
    { date: '2026-10-03', name: '개천절' },
    { date: '2026-10-09', name: '한글날' },
    { date: '2026-12-25', name: '크리스마스' },
  ];

  for (const h of holidays) {
    await prisma.holiday.upsert({
      where: { date: new Date(`${h.date}T00:00:00.000Z`) },
      update: { name: h.name },
      create: {
        date: new Date(`${h.date}T00:00:00.000Z`),
        name: h.name,
        createdById: 'seed',
      },
    });
  }
  console.log(`공휴일 ${holidays.length}개 삽입 완료`);

  // ── 메뉴 (2026년 5월 영업일) ────────────────────────────────────────────
  const may2026Menus = [
    { date: '2026-05-04', nameA: '김치찌개 도시락', desc: '밥, 김치찌개, 계란말이, 시금치' },
    { date: '2026-05-06', nameA: '된장찌개 도시락', desc: '밥, 된장찌개, 조림감자, 콩나물' },
    { date: '2026-05-07', nameA: '닭갈비 도시락',   desc: '밥, 닭갈비, 깍두기, 미역국' },
    { date: '2026-05-08', nameA: '제육볶음 도시락', desc: '밥, 제육볶음, 두부, 깻잎' },
    { date: '2026-05-11', nameA: '비빔밥',           desc: '밥, 나물, 고추장, 계란후라이' },
    { date: '2026-05-12', nameA: '생선구이 도시락',  desc: '밥, 고등어구이, 두부조림, 시금치, 김치' },
    { date: '2026-05-13', nameA: '치킨마요 덮밥',   desc: '밥, 치킨, 마요, 단무지' },
    { date: '2026-05-14', nameA: '불고기 도시락',   desc: '밥, 불고기, 잡채, 계란찜' },
    { date: '2026-05-15', nameA: '오징어볶음 도시락', desc: '밥, 오징어볶음, 콩나물, 깍두기' },
    { date: '2026-05-18', nameA: '삼겹살 덮밥',     desc: '밥, 삼겹살, 쌈장, 상추' },
    { date: '2026-05-19', nameA: '순두부찌개 도시락', desc: '밥, 순두부찌개, 계란, 깻잎' },
    { date: '2026-05-20', nameA: '참치마요 덮밥',   desc: '밥, 참치, 마요, 김, 단무지' },
    { date: '2026-05-21', nameA: '갈치조림 도시락', desc: '밥, 갈치조림, 무, 시금치' },
    { date: '2026-05-22', nameA: '소불고기 덮밥',   desc: '밥, 소불고기, 양파, 버섯' },
    { date: '2026-05-26', nameA: '돈가스 도시락',   desc: '밥, 돈가스, 소스, 양배추' },
    { date: '2026-05-27', nameA: '김치찜 도시락',   desc: '밥, 김치찜, 두부, 콩나물' },
    { date: '2026-05-28', nameA: '어묵볶음 도시락', desc: '밥, 어묵볶음, 계란말이, 시금치' },
    { date: '2026-05-29', nameA: '낙지볶음 도시락', desc: '밥, 낙지볶음, 콩나물, 깍두기' },
  ];

  for (const m of may2026Menus) {
    await prisma.menu.upsert({
      where: { date: new Date(`${m.date}T00:00:00.000Z`) },
      update: { menuNameA: m.nameA },
      create: {
        date: new Date(`${m.date}T00:00:00.000Z`),
        menuNameA: m.nameA,
        menuImageA: '/images/default-meal.png',
        createdById: 'seed',
      },
    });
  }
  console.log(`메뉴 ${may2026Menus.length}개 삽입 완료`);

  console.log('시드 완료!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
