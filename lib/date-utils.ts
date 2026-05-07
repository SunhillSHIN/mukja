// KST offset: UTC+9
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** UTC Date를 KST Date로 변환 (연산 편의용) */
export function toKSTDate(date: Date): Date {
  return new Date(date.getTime() + KST_OFFSET_MS);
}

/** 두 Date가 같은 날짜인지 비교 (UTC 기준 날짜 문자열로) */
function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

/**
 * 주어진 날짜가 영업일(월~금, 공휴일 제외)인지 확인
 */
export function isBusinessDay(date: Date, holidays: Date[]): boolean {
  const day = date.getUTCDay(); // 0=일, 6=토
  if (day === 0 || day === 6) return false;
  return !holidays.some((h) => isSameDay(h, date));
}

/**
 * from 기준으로 영업일 count개의 날짜 배열을 반환
 * (from 자체는 포함하지 않고, from 다음 영업일부터 count개)
 */
export function getBusinessDays(
  from: Date,
  count: number,
  holidays: Date[],
): Date[] {
  const result: Date[] = [];
  const cursor = new Date(from);

  while (result.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const candidate = new Date(cursor);
    if (isBusinessDay(candidate, holidays)) {
      result.push(candidate);
    }
  }

  return result;
}

/**
 * 당일 09:00 KST 기준으로 마감 여부 확인
 * date가 오늘 날짜이고 현재 시각이 09:00 KST 이후이면 true
 */
export function isDeadlinePassed(date: Date): boolean {
  const nowKST = toKSTDate(new Date());
  const dateKST = toKSTDate(date);

  // 오늘보다 이전 날짜면 무조건 마감
  const todayStr = nowKST.toISOString().slice(0, 10);
  const targetStr = dateKST.toISOString().slice(0, 10);

  if (targetStr < todayStr) return true;
  if (targetStr > todayStr) return false;

  // 오늘과 같은 날짜: 09:00 KST(= 00:00 UTC) 기준
  const cutoffHour = 9;
  const nowHourKST = nowKST.getUTCHours();
  const nowMinKST = nowKST.getUTCMinutes();

  return nowHourKST > cutoffHour || (nowHourKST === cutoffHour && nowMinKST >= 0);
}

/**
 * 오늘부터 영업일 7일간의 날짜 배열 반환
 */
export function getAvailableDates(holidays: Date[]): Date[] {
  // 오늘 00:00 UTC 기준
  const todayUTC = new Date();
  todayUTC.setUTCHours(0, 0, 0, 0);

  return getBusinessDays(todayUTC, 7, holidays);
}

/**
 * Date → "2026-05" 형식 문자열
 */
export function formatYearMonth(date: Date): string {
  const kst = toKSTDate(date);
  const year = kst.getUTCFullYear();
  const month = String(kst.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}
