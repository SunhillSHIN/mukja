// SMS 발송 모듈
// 실제 게이트웨이 연동은 TBD — 현재는 stub 구현.
// 환경변수 SMS_GATEWAY_URL, SMS_API_KEY가 세팅되면 실제 발송으로 전환 가능.

export interface SmsSendResult {
  success: boolean;
  error?: string;
}

/**
 * SMS 발송 (stub).
 * SMS_GATEWAY_URL 환경변수가 있으면 실제 POST 요청, 없으면 콘솔 출력.
 */
export async function sendSms(
  phone: string,
  content: string,
): Promise<SmsSendResult> {
  const gatewayUrl = process.env.SMS_GATEWAY_URL;
  const apiKey = process.env.SMS_API_KEY;
  const senderPhone = process.env.SMS_SENDER_PHONE;

  // 게이트웨이 미설정 시 stub (개발/테스트용)
  if (!gatewayUrl) {
    console.log('[SMS stub] to:', phone);
    console.log('[SMS stub] content:\n', content);
    return { success: true };
  }

  try {
    const res = await fetch(gatewayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey ?? ''}`,
      },
      body: JSON.stringify({
        to: phone,
        from: senderPhone,
        content,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      return {
        success: false,
        error: `Gateway responded ${res.status}: ${errorText}`,
      };
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * 주문 SMS 본문 생성.
 *
 * 예시 출력:
 * [밥묵자] 2026-05-04 점심 주문
 * 총 5건
 * - 메뉴 A(김치찌개): 3건
 * - 메뉴 B(불고기): 2건
 * 명단: 홍길동, 김철수, 이영희, ...
 */
export function buildOrderSmsContent(
  date: string,
  orders: { name: string; menuChoice: string }[],
  menuNames: { A: string; B: string },
): string {
  const total = orders.length;
  const aCount = orders.filter((o) => o.menuChoice === 'A').length;
  const bCount = orders.filter((o) => o.menuChoice === 'B').length;

  const nameList = orders.map((o) => o.name).join(', ');

  const lines: string[] = [
    `[밥묵자] ${date} 점심 주문`,
    `총 ${total}건`,
  ];

  if (aCount > 0) {
    lines.push(`- 메뉴 A(${menuNames.A}): ${aCount}건`);
  }
  if (bCount > 0) {
    lines.push(`- 메뉴 B(${menuNames.B}): ${bCount}건`);
  }

  lines.push(`명단: ${nameList}`);

  return lines.join('\n');
}
