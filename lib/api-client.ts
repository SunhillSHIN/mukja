// ── 에러 클래스 ───────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ── 내부 헬퍼 ─────────────────────────────────────────────

async function request<T>(
  url: string,
  options: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  let body: unknown;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }

  if (!res.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof (body as Record<string, unknown>).message === 'string'
        ? (body as { message: string }).message
        : `HTTP ${res.status}`;
    throw new ApiError(res.status, message, body);
  }

  return body as T;
}

// ── 공개 API ──────────────────────────────────────────────

/**
 * GET 요청. params가 있으면 URLSearchParams로 쿼리스트링 추가.
 */
export async function apiGet<T>(
  url: string,
  params?: Record<string, string>,
): Promise<T> {
  const fullUrl = params
    ? `${url}?${new URLSearchParams(params).toString()}`
    : url;

  return request<T>(fullUrl, { method: 'GET' });
}

/**
 * POST 요청. body는 JSON으로 직렬화.
 */
export async function apiPost<T>(
  url: string,
  body: unknown,
): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * PATCH 요청. body는 JSON으로 직렬화.
 */
export async function apiPatch<T>(
  url: string,
  body: unknown,
): Promise<T> {
  return request<T>(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

/**
 * DELETE 요청.
 */
export async function apiDelete<T>(url: string): Promise<T> {
  return request<T>(url, { method: 'DELETE' });
}
