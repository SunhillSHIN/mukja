# 밥묵자 (mukja) — processing.md

> Claude Code가 관리하는 구현 진행 상황 파일입니다.
> 기획/의사결정 히스토리는 `planning.md` 참조.

---

## 📅 2026-05-04 — Phase 1 구현 세션

### 구현 완료 내역

#### ✅ 프로젝트 초기 세팅
- Next.js 14 (App Router) + TypeScript 생성
- Tailwind CSS + shadcn/ui (Radix → base-ui 기반) 초기화
- 주요 패키지 설치:
  - `next-auth@beta` (v5), `@prisma/client`, `prisma`
  - `zustand`, `@tanstack/react-query`
  - `nodemailer`, `exceljs`
- `types.d.ts` — CSS 모듈 타입 선언 추가

#### ✅ DB 스키마 (prisma/schema.prisma)
모델 8개 구현:
- `User` — mmm SSO 동기화, isActive/role
- `MonthlyCoupon` — 월별 10개, yearMonth 기준
- `Menu` — 일자별 메뉴 A/B (이미지 포함)
- `Order` — 신청 (CONFIRMED / CANCELLED_BY_USER / CANCELLED_AUTO)
- `Holiday` — 관리자 등록 공휴일
- `NotificationSetting` — 5종 × 2채널 개인 설정
- `SmsConfig` — SMS 발주 설정 (단일 row)
- `SmsLog` / `NotificationLog` — 발송 이력

#### ✅ lib/ 핵심 파일
| 파일 | 역할 |
|---|---|
| `lib/prisma.ts` | Prisma 클라이언트 싱글톤 (hot reload 안전) |
| `lib/auth.ts` | NextAuth v5 + mmm OIDC (groups → role 매핑, 신규 유저 쿠폰 발급) |
| `lib/date-utils.ts` | 영업일 계산 (getAvailableDates, isDeadlinePassed KST 09:00) |
| `lib/coupon-service.ts` | 쿠폰 차감/환불/발급 (Prisma.TransactionClient 사용) |
| `lib/api-client.ts` | 클라이언트 fetch 헬퍼 (apiGet/Post/Patch/Delete) |
| `lib/sms.ts` | SMS 발송 stub (SMS_GATEWAY_URL 환경변수로 실발송 전환) |
| `lib/query-client.ts` | TanStack Query 클라이언트 싱글톤 |

#### ✅ API 라우트 (app/api/)

**사용자 API (10개)**
| 경로 | 메서드 | 설명 |
|---|---|---|
| `/api/auth/[...nextauth]` | GET/POST | NextAuth handlers |
| `/api/auth/me` | GET | 현재 유저 + 잔여 쿠폰 |
| `/api/calendar` | GET | 월별 캘린더 (메뉴, 신청현황, 가용 여부) |
| `/api/orders` | POST/GET | 신청 (트랜잭션: 쿠폰차감+Order생성) |
| `/api/orders/[id]` | DELETE | 취소 (트랜잭션: 상태변경+쿠폰환불) |
| `/api/orders/by-date` | GET | 날짜별 상세 (명단 포함) |
| `/api/orders/me` | GET | 월별 본인 내역 |
| `/api/coupons/me` | GET | 당월 잔여 쿠폰 |
| `/api/coupons/me/history` | GET | 연도별 쿠폰 이력 |
| `/api/notifications/settings` | GET/PATCH | 알림 설정 조회/저장 |

**관리자 API (12개)**
| 경로 | 설명 |
|---|---|
| `/api/admin/dashboard` | 오늘/내일 현황 + 이번달 요약 |
| `/api/admin/menus` | 메뉴 목록/등록 (multipart, 이미지 저장) |
| `/api/admin/menus/[id]` | 메뉴 수정/삭제 |
| `/api/admin/holidays` | 공휴일 목록/등록 |
| `/api/admin/holidays/[id]` | 공휴일 삭제 |
| `/api/admin/sms-config` | SMS 설정 조회/저장 |
| `/api/admin/sms-logs` | 발송 이력 |
| `/api/admin/sms-logs/[id]/resend` | 재발송 |
| `/api/admin/reports/monthly` | 결산 통계 |
| `/api/admin/reports/monthly/export` | 엑셀 다운로드 (ExcelJS) |
| `/api/admin/users` | 사용자 목록 |
| `/api/admin/users/[id]/role` | 권한 변경 |

**Cron API (4개)**
| 경로 | 스케줄 | 설명 |
|---|---|---|
| `/api/cron/finalize-orders` | 매일 09:00 | 자동취소 + SMS 발주 (멱등성 보장) |
| `/api/cron/reset-coupons` | 매월 1일 00:00 | 쿠폰 발급 |
| `/api/cron/sync-mmm-users` | 매일 03:00 | mmm 동기화 (stub, access token TBD) |
| `/api/cron/deadline-reminder` | 매일 08:30 | 마감 임박 알림 stub |

#### ✅ 공통 컴포넌트 + 레이아웃
| 파일 | 역할 |
|---|---|
| `components/common/Header.tsx` | Navy 헤더 50px, 로고/네비/쿠폰배지/드롭다운 |
| `components/common/BottomNav.tsx` | 모바일 하단 탭 54px (md:hidden) |
| `components/common/ConfirmDialog.tsx` | 확인 모달 (default/danger variant) |
| `components/common/LoadingSpinner.tsx` | 로딩 스피너 |
| `components/common/SessionProviderWrapper.tsx` | next-auth SessionProvider 래퍼 |
| `components/common/QueryProvider.tsx` | TanStack Query Provider 래퍼 |
| `components/coupon/CouponBadge.tsx` | 잔여 쿠폰 배지 (≤3개 주황색 경고) |
| `stores/userStore.ts` | Zustand: couponRemaining 전역 상태 |

#### ✅ 페이지 구현

**사용자 페이지 (3개)**
| 파일 | 설명 |
|---|---|
| `app/(auth)/login/page.tsx` | mmm SSO 로그인 카드 |
| `app/(user)/page.tsx` | 메인 (캘린더 + 메뉴 + 신청/취소, 모바일 스택 / PC 2열) |
| `app/(user)/history/page.tsx` | 신청 내역 + 쿠폰 이력 (탭) |
| `app/(user)/notifications/page.tsx` | 5종 알림 설정 (이메일/Teams 토글) |

**관리자 페이지 (1개, 5탭)**
| 파일 | 설명 |
|---|---|
| `app/(admin)/admin/page.tsx` | 대시보드 / 메뉴 관리 / 공휴일 / SMS / 결산 (5탭) |

**관련 컴포넌트**
- `components/calendar/MonthCalendar.tsx` — 월간 캘린더 (신청상태/경고/공휴일 표시)
- `components/order/MenuCard.tsx` / `OrderPanel.tsx` / `ApplicantList.tsx` / `OrderStatusBadge.tsx`
- `components/coupon/CouponHistory.tsx`
- `components/notification/NotificationToggle.tsx`
- `components/admin/DashboardSummary.tsx` / `MenuUploadModal.tsx` / `HolidayManager.tsx` / `SmsConfigForm.tsx` / `SmsLogTable.tsx` / `ReportTable.tsx`

#### ✅ TypeScript
- `npx tsc --noEmit` — 오류 0개 (2026-05-04 기준)
- Prisma client 생성 완료 (`npx prisma generate`)

---

## 🔧 로컬 개발 시작 방법

```bash
# 1. 환경 변수 설정
cp .env .env.local
# DATABASE_URL, MMM_CLIENT_ID/SECRET, NEXTAUTH_SECRET 등 입력

# 2. DB 마이그레이션 (PostgreSQL 실행 후)
npx prisma migrate dev --name init

# 3. 개발 서버 실행
npm run dev
# → http://localhost:3030 (PORT=3030 .env.local 설정 필요)
```

---

## 📅 2026-05-05~06 — 디자인 반영 + Phase 2 구현 세션

### 구현 완료 내역

#### ✅ 디자인 토큰 정확 적용 (MUKJA_CLAUDE_CODE_HANDOFF.md §5 기준)
- `app/globals.css` — Google Fonts import, `@theme inline` (Tailwind v4 CSS var 매핑), `:root` 디자인 토큰 전체 적용
- `tailwind.config.ts` — 이미 정확히 반영되어 있었음 (변경 없음)
- `body` 폰트: Noto Sans KR + Pretendard fallback

#### ✅ 로그인 페이지 (app/(auth)/login/page.tsx) 전면 재작성
- musma BOB 브랜딩: `IconToolsKitchen2` (28px, #036DB7) + #ECFCFF 원형 배경
- 로고: "musma" (#667085 normal) + "BOB" (#036DB7 bold), 22px
- 흰색 카드, #F9FAFB 배경, 패딩 40px 32px, border-radius 8px
- 오류 박스: #FFF0F0 배경, #FFC5C5 테두리, #D61D21 텍스트
- 로그인 버튼: 높이 48px, #036DB7 → hover #02549D

#### ✅ 메인 페이지 (app/(user)/page.tsx) 전면 재구현
- PC: 캘린더 + 우측 DetailPanel (384px), 하단 WeeklyView 표시
- Mobile: 세로 스택 (캘린더 → DetailPanel)
- 캘린더 셀 높이: 60px (mobile) / 84px (PC) — Tailwind 반응형 클래스
- 일/토요일 색상: #D61D21 (danger) 통일 (이전엔 토=파란색)
- 더블클릭 빠른 신청 기능
- 3명 미달 ⚠ 경고 인디케이터
- TimeDeadlineCard: 실시간 시계 + 마감 카운트다운 (09:00 기준)
- CouponCard: 잔여/사용/전체 + 진행 바 + 사용 이력 버튼

#### ✅ 주간 뷰 (components/home/WeeklyView.tsx)
- 7열 카드 — 요일/날짜/메뉴아이콘/메뉴명/신청자수/상태배지
- 일/토 색상 #EF4444 통일 (이전 토=파란색 버그 수정)
- 선택 날짜 #ECFCFF 하이라이트, hover #F7F9FC

#### ✅ 사용 내역 페이지 (app/(user)/usage/page.tsx) — Phase 2
- 4개 요약 카드: 이번달 신청수/쿠폰사용/취소/잔여쿠폰
- 12개월 SVG 막대 그래프 (외부 라이브러리 없음)
- 월별 주문 리스트 + 상태 배지 (CONFIRMED/CANCELLED_BY_USER/CANCELLED_AUTO)
- 연도/월 필터 + 쿠폰 사용 내역 탭
- API: `/api/orders/me`, `/api/coupons/me`, `/api/stats/yearly`

#### ✅ 알람 설정 페이지 (app/(user)/alarm/page.tsx) — Phase 2
- 5종 알림 × 이메일/Teams 토글 (마감임박/신청완료/취소완료/자동취소/결과확정)
- 변경 시 자동 저장 (debounce) + toast 피드백
- API: `/api/notifications/settings`

#### ✅ 관리자 페이지 확장 — Phase 4 일부
- `app/admin/users/page.tsx` — 사용자 관리 (검색/필터/역할변경/활성화 토글, 확인 모달)
- `app/api/admin/users/[id]/active/route.ts` — PATCH 엔드포인트 (자기 자신 비활성화 방지)
- `components/admin/AdminNav.tsx` — 사용자 관리 메뉴 추가

#### ✅ 레이아웃 컴포넌트 (모두 이전 세션에서 구현 완료)
- `Sidebar.tsx` — 224px, musmaBOB 로고, 3개 메뉴 (신청/사용내역/알람설정), active border-left 2px #036DB7
- `TopNav.tsx` — 80px, 브레드크럼, 유저명+아바타+로그아웃
- `MobileHeader.tsx` — 56px, 로고 좌측, 이름+아바타 우측
- `BottomNav.tsx` — 64px, 3탭, active #036DB7 / inactive #9CA3AF

#### ✅ 빌드 검증 (2026-05-06)
- `npx tsc --noEmit` — 오류 0개
- `npm run build` — 35개 페이지 성공, 오류/경고 없음

---

## ⏳ Phase 2 작업 예정 (운영 안정화)

- [ ] mmm SSO OIDC client_id/secret 발급 후 연동 테스트
- [ ] SMS 게이트웨이 선정 후 lib/sms.ts 실 구현
- [ ] Teams 알림 (webhook 또는 Graph API)
- [ ] 이메일 알림 (Nodemailer)
- [ ] cron 스케줄러 설정 (사내 서버 cron 또는 vercel cron)
- [ ] mmm 사용자 동기화 배치 (`/api/cron/sync-mmm-users`) 실 구현
- [ ] Docker Compose 설정

## ⏳ TBD (외부 협의 필요)
- 정담도시락 SMS 수신 번호
- mmm SSO client_id = `mukja`, allowedRoles: `['admin', 'member']` 발급 요청 필요
- SMS 게이트웨이 종류 결정
- Teams 알림 권한 발급
