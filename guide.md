# 밥묵자 (mukja.musma.net) — guide.md

> 사내 점심 도시락 신청 시스템
> Claude Code 구현 시 이 파일을 참조하여 개발합니다.

---

## 1. 프로젝트 목적 & 배경

### 목적
- 무스마(musma) 임직원 대상 사내 점심 도시락 신청/관리 웹 시스템 구축
- 도시락 업체(정담도시락)에 대한 일별 발주를 자동화
- MG팀의 정산/관리 업무 부담 경감

### 배경
- 현재 사내 도시락 주문이 비공식적/수기로 처리되고 있어 누락/혼선 발생
- 월별 쿠폰 정책(개인당 10개)으로 복지 혜택 일관화 필요
- mmm SSO와 연동하여 별도 회원가입 없이 사용

### 도메인
- `mukja.musma.net`

### 사용자 그룹
- **일반 직원 (USER)**: 도시락 신청, 취소, 내역 조회
- **MG팀 관리자 (ADMIN)**: 메뉴 등록, 공휴일 관리, SMS 설정, 결산 리포트

---

## 2. 핵심 기능 목록

### 🔐 인증
- mmm SSO (내부 OIDC) 로그인
- 로그인 시 사용자 정보 자동 동기화
- 역할 기반 접근 제어 (USER / ADMIN)

### 🍱 도시락 신청
- 영업일 기준 7일 미리 예약 가능 (주말/공휴일 제외)
- 당일 09:00까지 신청/취소 가능
- 메뉴 1개 또는 2개 중 택일 (메뉴 미등록 시에도 신청 가능)
- 동일 날짜 중복 신청 불가 (하루 1개)
- 신청 시 쿠폰 1개 차감, 취소 시 즉시 환불

### 🎟️ 쿠폰 관리
- 매월 1일 자동으로 10개 발급
- 미사용분 다음달 이월 불가 (자동 소멸)
- 신규/기존 직원 모두 10개 균일 지급
- 퇴사자 즉시 사용 차단
- 추가 지급/초과 사용 불가

### ⚠️ 자동 취소 (최소 주문량)
- 09:00 마감 시점에 신청자 3명 미만이면 일괄 자동 취소
- 자동 취소 시 쿠폰 즉시 환불
- 신청자에게 알림 발송

### 📨 SMS 발주
- 매일 09:00에 도시락 업체로 자동 SMS 발송
- 상세 명단 포함형 (메뉴별 수량 + 신청자 명단)
- 발송 이력 저장, 실패 시 재발송 가능

### 🔔 알림 시스템
- 채널: 이메일, Microsoft Teams (개인별 ON/OFF)
- 알림 종류 (5종):
  1. 신청 완료
  2. 마감 임박 (08:30, 신청자 < 3 인 경우)
  3. 자동 취소
  4. 월초 메뉴 등록 알림
  5. 쿠폰 잔여 부족 안내 (3개 이하)

### 🍽️ 메뉴 관리 (관리자)
- MG팀이 매월 메뉴 등록 (이미지 + 메뉴명, 1~2개)
- 모달 UI에서 일자별 업로드
- 정담도시락(jungdamdosirak.co.kr) 메뉴 참조하여 수동 입력

### 📊 결산 리포트 (관리자)
- 월별/부서별/개인별 통계
- 화면 조회 + 엑셀 다운로드
- 자동 취소된 날짜 별도 조회

### 📅 공휴일 관리 (관리자)
- 공휴일 등록 → 해당 날짜 신청 자동 비활성화

---

## 3. 화면 설명 (페이지별)

### 🧑‍💼 사용자 페이지 (3개)

#### 3-1. 메인 페이지 `/`
**목적**: 캘린더 + 메뉴 + 신청을 한 화면에서 처리

**레이아웃 (반응형, 모바일 친화 B안)**

```
┌─────────────────────────────────────┐
│ [상단] 잔여쿠폰: 7/10 | 사용: 3개   │
├─────────────────────────────────────┤
│         월간 캘린더                  │
│   - 신청한 날: 파란 배지            │
│   - 신청 가능: 일반                 │
│   - 마감/공휴일: 회색               │
│   - ⚠️ 신청자 < 3 위험: 노란 표시   │
├─────────────────────────────────────┤
│  [선택한 날 - 11/4 (월)]            │
│  메뉴 A: 김치찌개 도시락 (이미지)   │
│  메뉴 B: 불고기 도시락 (이미지)     │
│                                     │
│  현재 신청자: 5명 ✅ (확정)         │
│  명단: 옥준형, 강병철, 이영희, ...  │
│                                     │
│  [메뉴 A 선택] [메뉴 B 선택]        │
│  → 본인이 신청한 경우: [신청 취소]  │
└─────────────────────────────────────┘
```

**기능 요구사항**
- 캘린더는 월간 뷰 (좌우 화살표로 월 이동)
- 캘린더 일자 클릭 → 하단 영역 갱신 (페이지 이동 X)
- 메뉴 미등록 시: "메뉴 미정 (기본 도시락)" 표시 + 신청 가능
- 신청자 명단 공개 (B안 정책)
- 신청 가능 시점:
  - 미래 날짜: 영업일 기준 7일 이내
  - 오늘: 09:00 이전
- 취소 가능 시점: 당일 09:00 이전 (영업일/미래 모두)
- 마감/공휴일/주말은 비활성화 (회색 처리)

**상태 표시**
| 상태 | 캘린더 표시 | 하단 영역 |
|---|---|---|
| 신청 가능 | 일반 | 메뉴 + 신청 버튼 |
| 본인 신청함 | 파란 배지 | 메뉴 + [취소] 버튼 |
| 신청자 < 3 | 노란 ⚠️ | "현재 N명, 3명 미달 시 자동 취소" |
| 마감 | 회색 | "신청 마감되었습니다" |
| 공휴일 | 회색 + "휴" | "공휴일입니다" |
| 주말 | 회색 | "주말은 신청 불가" |

---

#### 3-2. 내 내역 페이지 `/history`
**목적**: 본인 신청 내역 + 쿠폰 사용 이력 통합 조회

**레이아웃**

```
┌─────────────────────────────────────┐
│ [탭] 신청 내역 | 쿠폰 이력          │
├─────────────────────────────────────┤
│ [필터] 2026년 ▼  5월 ▼              │
├─────────────────────────────────────┤
│ [뷰 토글] 캘린더 | 리스트            │
├─────────────────────────────────────┤
│ ─ 리스트 뷰 ─                        │
│ 5/15 (목) 김치찌개 도시락 [완료]    │
│ 5/14 (수) 불고기 도시락   [취소]    │
│ 5/12 (월) 김치찌개 도시락 [자동취소] │
│ ...                                  │
└─────────────────────────────────────┘
```

**기능 요구사항**
- 탭 1: **신청 내역** — 월별 조회, 캘린더/리스트 토글
- 탭 2: **쿠폰 이력** — 월별 사용량 차트 + 상세 리스트
  ```
  ┌───────────────────────────────┐
  │ 2026년 사용량                  │
  │ 1월: 8개 | 2월: 7개 | 3월: 10개 │
  │ 4월: 6개 (소멸 4개)            │
  │ 5월: 3개 (잔여 7개)            │
  │ ...                            │
  └───────────────────────────────┘
  ```
- 신청 내역 상태별 필터 (전체/완료/취소/자동취소)
- 자동 취소 건은 별도 표시 (사유: "최소 주문량 미달")

---

#### 3-3. 알림 설정 페이지 `/notifications`
**목적**: 5종 알림 × 2채널(이메일/Teams) 개인별 설정

**레이아웃**

```
┌─────────────────────────────────────┐
│ 알림 설정                           │
├─────────────────────────────────────┤
│ 📩 신청 완료                        │
│   이메일 [ON ●]  Teams [OFF ○]     │
│                                     │
│ ⏰ 마감 임박 (08:30)                │
│   이메일 [OFF ○]  Teams [ON ●]     │
│                                     │
│ ❌ 자동 취소                        │
│   이메일 [ON ●]  Teams [ON ●]      │
│                                     │
│ 🍽️ 월초 메뉴 등록                   │
│   이메일 [OFF ○]  Teams [ON ●]     │
│                                     │
│ 🎟️ 쿠폰 잔여 부족                   │
│   이메일 [ON ●]  Teams [OFF ○]     │
│                                     │
│           [저장]                    │
└─────────────────────────────────────┘
```

**기능 요구사항**
- 토글 스위치 UI (musma 디자인 가이드 준수)
- 변경 시 즉시 저장 또는 [저장] 버튼 클릭 (UX 단순화 위해 후자 권장)
- 기본값:
  - 신청 완료: 이메일 ON, Teams OFF
  - 마감 임박: 이메일 OFF, Teams ON
  - 자동 취소: 둘 다 ON
  - 메뉴 등록: 이메일 OFF, Teams ON
  - 쿠폰 부족: 이메일 ON, Teams OFF

---

### 👨‍💻 관리자 페이지 `/admin`
**모든 관리 기능을 1페이지에 탭/섹션으로 통합**

#### 4-1. 관리자 대시보드 (탭 구조)

```
┌──────────────────────────────────────────────────────────┐
│ [탭] 대시보드 | 메뉴 관리 | 공휴일 | SMS | 결산 리포트  │
└──────────────────────────────────────────────────────────┘
```

##### Tab 1: 대시보드
```
┌─────────────────────────────────────┐
│ 오늘 (5/4 월) 신청 현황              │
│   총 신청: 23명                      │
│   메뉴 A: 15명 / 메뉴 B: 8명         │
│   상태: ✅ 확정 (3명 이상)           │
│                                     │
│ 내일 (5/5 화) 신청 현황              │
│   총 신청: 2명 ⚠️                    │
│   상태: 미달 (08:30 알림 예정)       │
│                                     │
│ 이번달 요약                          │
│   총 신청: 320건                     │
│   자동 취소: 2일                     │
│   사용 쿠폰: 320 / 발급 500         │
│   메뉴 등록률: 90% (18/20일)        │
└─────────────────────────────────────┘
```

##### Tab 2: 메뉴 관리
- 월간 캘린더 뷰 → 일자 클릭 → 모달 오픈
- 모달 내용:
  - 메뉴 A 이름 (필수) + 이미지 업로드 (필수)
  - 메뉴 B 이름 (선택) + 이미지 업로드 (선택)
  - [저장] / [삭제] / [취소]
- 캘린더 일자별 표시:
  - 메뉴 등록됨: 메뉴 A 썸네일
  - 미등록: "+ 등록" 버튼

##### Tab 3: 공휴일 관리
- 연간 캘린더 → 일자 클릭 → 공휴일 토글
- 등록된 공휴일 리스트 (이름 + 날짜 + 삭제 버튼)
- 일괄 등록 (예: 한국 공휴일 자동 가져오기 — Phase 4 고려)

##### Tab 4: SMS 설정
```
┌─────────────────────────────────────┐
│ 도시락 업체 정보                    │
│   업체명: 정담도시락                 │
│   전화번호: 010-XXXX-XXXX           │
│   발송 시각: 09:00                  │
│                                     │
│ SMS 템플릿                          │
│   [밥묵자] {date} 점심 주문         │
│   총 {total}건                      │
│   - 메뉴 A: {countA}건              │
│   - 메뉴 B: {countB}건              │
│   명단: {names}                     │
│                                     │
│        [미리보기] [저장]             │
├─────────────────────────────────────┤
│ 발송 이력                           │
│   5/4 09:00 ✅ 23건 [재발송]        │
│   5/3 09:00 ✅ 18건                 │
│   5/2 09:00 ❌ 실패 [재발송]        │
└─────────────────────────────────────┘
```

##### Tab 5: 결산 리포트
```
┌─────────────────────────────────────┐
│ 기간: 2026년 ▼ 5월 ▼  [엑셀 다운로드] │
├─────────────────────────────────────┤
│ 전체 요약                            │
│   신청 총: 320건                    │
│   사용 쿠폰: 320개                  │
│   미사용 (소멸 예정): 180개         │
│   자동 취소: 2일                    │
│                                     │
│ 부서별                              │
│   PM팀: 80건 / 생산팀: 120건 / ... │
│                                     │
│ 개인별 (상위 정렬)                  │
│   옥준형 (PM팀): 10건               │
│   ...                               │
│                                     │
│ 메뉴별                              │
│   메뉴 A 합계: 200건                │
│   메뉴 B 합계: 120건                │
└─────────────────────────────────────┘
```

---

## 4. 기술스택 & 폴더구조

### 기술스택

| 구분 | 사용 기술 |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| State | Zustand + TanStack Query (React Query) |
| Backend | Next.js API Routes |
| DB | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js + mmm SSO (OIDC) |
| 파일 저장 | 사내 서버 로컬 스토리지 또는 S3 호환 (메뉴 이미지) |
| 이메일 | Nodemailer (사내 SMTP) |
| Teams 알림 | Microsoft Graph API (또는 Incoming Webhook) |
| SMS | 사내 SMS 게이트웨이 또는 외부 API (Aligo, 알리고 등) |
| 엑셀 | ExcelJS |
| Cron | Vercel Cron 또는 사내 서버 cron + node-cron |
| 배포 | 사내 서버 (Docker Compose) |
| 디자인 가이드 | musma-design-guide.md (Pretendard, #036DB7 primary, 6px radius 등) |

### 폴더 구조

```
mukja/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx              # 로그인 페이지
│   ├── (user)/
│   │   ├── layout.tsx                  # 사용자 공통 레이아웃 (헤더 + 모바일 하단탭)
│   │   ├── page.tsx                    # 메인 (캘린더 + 메뉴 + 신청)
│   │   ├── history/
│   │   │   └── page.tsx                # 내 내역 (신청 + 쿠폰 탭)
│   │   └── notifications/
│   │       └── page.tsx                # 알림 설정
│   ├── (admin)/
│   │   └── admin/
│   │       ├── layout.tsx              # 관리자 레이아웃
│   │       └── page.tsx                # 통합 대시보드 (5개 탭)
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts
│   │   │   └── me/route.ts
│   │   ├── calendar/
│   │   │   └── route.ts
│   │   ├── orders/
│   │   │   ├── route.ts                # POST 신청 / GET 내 내역
│   │   │   ├── [id]/route.ts           # DELETE 취소
│   │   │   ├── by-date/route.ts        # GET 일자별 상세
│   │   │   └── me/route.ts             # GET 본인 내역
│   │   ├── coupons/
│   │   │   └── me/
│   │   │       ├── route.ts            # GET 잔여
│   │   │       └── history/route.ts    # GET 이력
│   │   ├── menus/
│   │   │   └── route.ts                # GET 사용자용 메뉴 조회
│   │   ├── notifications/
│   │   │   └── settings/route.ts       # GET / PATCH
│   │   ├── admin/
│   │   │   ├── dashboard/route.ts
│   │   │   ├── menus/
│   │   │   │   ├── route.ts            # GET 목록 / POST 등록
│   │   │   │   └── [id]/route.ts       # PATCH 수정 / DELETE
│   │   │   ├── holidays/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── sms-config/route.ts
│   │   │   ├── sms-logs/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/resend/route.ts
│   │   │   ├── reports/
│   │   │   │   ├── monthly/
│   │   │   │   │   ├── route.ts
│   │   │   │   │   └── export/route.ts # 엑셀 다운로드
│   │   │   │   └── auto-cancelled/route.ts
│   │   │   └── users/
│   │   │       ├── route.ts
│   │   │       └── [id]/role/route.ts
│   │   └── cron/
│   │       ├── deadline-reminder/route.ts    # 매일 08:30
│   │       ├── finalize-orders/route.ts       # 매일 09:00
│   │       ├── sync-mmm-users/route.ts        # 매일 새벽
│   │       ├── reset-coupons/route.ts         # 매월 1일
│   │       └── menu-upload-reminder/route.ts  # 매월 25일
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/                              # shadcn/ui 컴포넌트
│   ├── calendar/
│   │   ├── MonthCalendar.tsx
│   │   └── DateCell.tsx
│   ├── order/
│   │   ├── OrderPanel.tsx               # 메인 하단 신청 영역
│   │   ├── MenuCard.tsx
│   │   ├── ApplicantList.tsx
│   │   └── OrderStatusBadge.tsx
│   ├── coupon/
│   │   ├── CouponBadge.tsx              # 잔여쿠폰 표시
│   │   └── CouponHistory.tsx
│   ├── notification/
│   │   └── NotificationToggle.tsx
│   ├── admin/
│   │   ├── AdminTabs.tsx                # 관리자 페이지 탭 컨트롤
│   │   ├── DashboardSummary.tsx
│   │   ├── MenuUploadModal.tsx
│   │   ├── HolidayManager.tsx
│   │   ├── SmsConfigForm.tsx
│   │   ├── SmsLogTable.tsx
│   │   └── ReportTable.tsx
│   └── common/
│       ├── Header.tsx
│       ├── BottomNav.tsx                # 모바일 하단 탭바
│       ├── LoadingSpinner.tsx
│       └── ConfirmDialog.tsx
│
├── lib/
│   ├── prisma.ts                        # Prisma 클라이언트
│   ├── auth.ts                          # NextAuth 설정 + mmm OIDC
│   ├── api-client.ts                    # 클라이언트 측 API 호출
│   ├── sms.ts                           # SMS 발송
│   ├── teams.ts                         # Teams 알림
│   ├── email.ts                         # 이메일 발송
│   ├── excel.ts                         # 엑셀 export
│   ├── date-utils.ts                    # 영업일 계산, 공휴일 체크
│   └── coupon-service.ts                # 쿠폰 발급/차감/환불 로직
│
├── hooks/
│   ├── useOrders.ts
│   ├── useCoupon.ts
│   ├── useMenus.ts
│   └── useNotificationSettings.ts
│
├── stores/
│   └── userStore.ts                     # Zustand
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                          # 초기 데이터
│
├── styles/
│   └── tokens/
│       ├── colors.ts
│       └── typography.ts
│
├── public/
│   └── musma-logo.png
│
├── docker-compose.yml
├── Dockerfile
├── tailwind.config.ts
├── next.config.js
├── package.json
├── .env.example
└── README.md
```

### 환경 변수 (`.env.example`)

```bash
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/mukja"

# NextAuth
NEXTAUTH_URL="https://mukja.musma.net"
NEXTAUTH_SECRET="..."

# mmm SSO (OIDC)
MMM_OIDC_ISSUER="https://sso.musma.net"
MMM_OIDC_CLIENT_ID="..."
MMM_OIDC_CLIENT_SECRET="..."

# SMS
SMS_API_KEY="..."
SMS_API_SECRET="..."
SMS_SENDER_NUMBER="070-XXXX-XXXX"

# Email
SMTP_HOST="smtp.musma.net"
SMTP_PORT="587"
SMTP_USER="..."
SMTP_PASS="..."

# Teams
TEAMS_WEBHOOK_URL="https://..."  # 또는 Microsoft Graph API
MS_GRAPH_TENANT_ID="..."
MS_GRAPH_CLIENT_ID="..."
MS_GRAPH_CLIENT_SECRET="..."

# File Storage
UPLOAD_DIR="/var/uploads/mukja"
PUBLIC_UPLOAD_URL="https://mukja.musma.net/uploads"

# Cron
CRON_SECRET="..."  # cron 엔드포인트 인증용
```

---

## 5. API 설계

### 인증
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/auth/signin` | NextAuth 로그인 (mmm OIDC 리다이렉트) |
| GET | `/api/auth/callback/mmm` | OIDC 콜백 |
| POST | `/api/auth/signout` | 로그아웃 |
| GET | `/api/auth/me` | 현재 사용자 정보 |

### 사용자 — 메인 / 신청
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/calendar?year=2026&month=05` | 월간 캘린더 데이터 (메뉴, 본인 신청 여부, 신청자 수, 공휴일 포함) |
| GET | `/api/orders/by-date?date=2026-05-15` | 특정 날짜 상세 (메뉴, 신청자 수, 명단) |
| POST | `/api/orders` | 신청 — Body: `{ date, menu_choice }` |
| DELETE | `/api/orders/:id` | 취소 (당일 09:00 이전) |
| GET | `/api/coupons/me` | 본인 잔여 쿠폰 |

### 사용자 — 내 내역
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/orders/me?year=2026&month=05` | 월별 신청 내역 |
| GET | `/api/coupons/me/history?year=2026` | 연간 쿠폰 사용 이력 |

### 사용자 — 알림 설정
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/notifications/settings` | 본인 알림 설정 조회 |
| PATCH | `/api/notifications/settings` | 알림 설정 변경 |

### 관리자 — 대시보드 / 메뉴
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/admin/dashboard` | 오늘 현황 + 이번달 요약 |
| GET | `/api/admin/menus?year=2026&month=05` | 월별 메뉴 목록 |
| POST | `/api/admin/menus` | 메뉴 등록 (multipart, 이미지 포함) |
| PATCH | `/api/admin/menus/:id` | 메뉴 수정 |
| DELETE | `/api/admin/menus/:id` | 메뉴 삭제 |

### 관리자 — 공휴일
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/admin/holidays?year=2026` | 연간 공휴일 |
| POST | `/api/admin/holidays` | 공휴일 등록 |
| DELETE | `/api/admin/holidays/:id` | 공휴일 삭제 |

### 관리자 — SMS
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/admin/sms-config` | SMS 설정 조회 |
| PATCH | `/api/admin/sms-config` | SMS 설정 변경 |
| GET | `/api/admin/sms-logs?from=...&to=...` | 발송 이력 |
| POST | `/api/admin/sms-logs/:id/resend` | 재발송 |

### 관리자 — 결산 리포트
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/admin/reports/monthly?year=2026&month=05` | 월별 통계 |
| GET | `/api/admin/reports/monthly/export?year=2026&month=05` | 엑셀 다운로드 (.xlsx) |
| GET | `/api/admin/reports/auto-cancelled?from=...&to=...` | 자동 취소 이력 |

### 관리자 — 사용자
| Method | Endpoint | 설명 |
|---|---|---|
| GET | `/api/admin/users?department=PM팀&active=true` | 사용자 목록 |
| PATCH | `/api/admin/users/:id/role` | 권한 변경 (USER/ADMIN) |

### Cron
> 모든 cron 엔드포인트는 `Authorization: Bearer ${CRON_SECRET}` 헤더 필수

| Schedule | Endpoint | 설명 |
|---|---|---|
| 매일 08:30 | `POST /api/cron/deadline-reminder` | 다음날 신청자 < 3 시 본인에게 알림 |
| 매일 09:00 | `POST /api/cron/finalize-orders` | 자동 취소 + SMS 발송 |
| 매일 03:00 | `POST /api/cron/sync-mmm-users` | mmm 사용자 동기화 (퇴사자 비활성화) |
| 매월 1일 00:00 | `POST /api/cron/reset-coupons` | 신규 월 쿠폰 발급 |
| 매월 25일 09:00 | `POST /api/cron/menu-upload-reminder` | MG에게 메뉴 등록 리마인드 |

---

## 6. DB 스키마 (Prisma)

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─────────────────────────────────────────────
// 사용자 (mmm SSO 동기화)
// ─────────────────────────────────────────────
model User {
  id            String   @id @default(uuid())
  mmmUserId     String   @unique @map("mmm_user_id")
  email         String   @unique
  name          String
  department    String?  // PM팀 / 생산팀 / FS팀 / MG
  role          UserRole @default(USER)
  isActive      Boolean  @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  coupons              MonthlyCoupon[]
  orders               Order[]
  notificationSetting  NotificationSetting?

  @@map("users")
}

enum UserRole {
  USER
  ADMIN
}

// ─────────────────────────────────────────────
// 월별 쿠폰 (매월 1일 발급, 미사용 소멸)
// ─────────────────────────────────────────────
model MonthlyCoupon {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  yearMonth String   @map("year_month") // "2026-05"
  total     Int      @default(10)
  used      Int      @default(0)
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, yearMonth])
  @@map("monthly_coupons")
}

// ─────────────────────────────────────────────
// 메뉴 (일자별, 1~2개)
// ─────────────────────────────────────────────
model Menu {
  id          String   @id @default(uuid())
  date        DateTime @unique @db.Date
  menuNameA   String   @map("menu_name_a")
  menuImageA  String   @map("menu_image_a")
  menuNameB   String?  @map("menu_name_b")
  menuImageB  String?  @map("menu_image_b")
  createdById String   @map("created_by")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@map("menus")
}

// ─────────────────────────────────────────────
// 도시락 신청
// ─────────────────────────────────────────────
model Order {
  id           String      @id @default(uuid())
  userId       String      @map("user_id")
  date         DateTime    @db.Date
  menuChoice   MenuChoice  @map("menu_choice")
  status       OrderStatus @default(CONFIRMED)
  cancelledAt  DateTime?   @map("cancelled_at")
  createdAt    DateTime    @default(now()) @map("created_at")
  updatedAt    DateTime    @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, date])  // 하루 1개만 신청 가능
  @@index([date, status])    // 일자별 조회 최적화
  @@map("orders")
}

enum MenuChoice {
  A
  B
}

enum OrderStatus {
  CONFIRMED          // 신청 완료
  CANCELLED_BY_USER  // 사용자 취소
  CANCELLED_AUTO     // 자동 취소 (3명 미달)
}

// ─────────────────────────────────────────────
// 공휴일
// ─────────────────────────────────────────────
model Holiday {
  id          String   @id @default(uuid())
  date        DateTime @unique @db.Date
  name        String
  createdById String   @map("created_by")
  createdAt   DateTime @default(now()) @map("created_at")

  @@map("holidays")
}

// ─────────────────────────────────────────────
// 알림 설정 (개인별)
// ─────────────────────────────────────────────
model NotificationSetting {
  id     String @id @default(uuid())
  userId String @unique @map("user_id")

  orderCompletedEmail    Boolean @default(true)  @map("order_completed_email")
  orderCompletedTeams    Boolean @default(false) @map("order_completed_teams")
  deadlineReminderEmail  Boolean @default(false) @map("deadline_reminder_email")
  deadlineReminderTeams  Boolean @default(true)  @map("deadline_reminder_teams")
  autoCancelledEmail     Boolean @default(true)  @map("auto_cancelled_email")
  autoCancelledTeams     Boolean @default(true)  @map("auto_cancelled_teams")
  menuUploadedEmail      Boolean @default(false) @map("menu_uploaded_email")
  menuUploadedTeams      Boolean @default(true)  @map("menu_uploaded_teams")
  couponLowEmail         Boolean @default(true)  @map("coupon_low_email")
  couponLowTeams         Boolean @default(false) @map("coupon_low_teams")

  updatedAt DateTime @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("notification_settings")
}

// ─────────────────────────────────────────────
// SMS 설정 (단일 row)
// ─────────────────────────────────────────────
model SmsConfig {
  id           String   @id @default(uuid())
  vendorPhone  String   @map("vendor_phone")
  sendTime     String   @default("09:00") @map("send_time") // "HH:MM"
  template     String   @db.Text
  updatedById  String   @map("updated_by")
  updatedAt    DateTime @updatedAt @map("updated_at")

  @@map("sms_config")
}

// ─────────────────────────────────────────────
// SMS 발송 이력
// ─────────────────────────────────────────────
model SmsLog {
  id           String     @id @default(uuid())
  date         DateTime   @db.Date
  phone        String
  content      String     @db.Text
  totalCount   Int        @map("total_count")
  menuACount   Int        @map("menu_a_count")
  menuBCount   Int        @map("menu_b_count")
  status       SmsStatus
  errorMessage String?    @map("error_message") @db.Text
  sentAt       DateTime   @default(now()) @map("sent_at")

  @@index([date])
  @@map("sms_logs")
}

enum SmsStatus {
  SUCCESS
  FAILED
}

// ─────────────────────────────────────────────
// 알림 발송 이력 (디버깅용)
// ─────────────────────────────────────────────
model NotificationLog {
  id      String              @id @default(uuid())
  userId  String              @map("user_id")
  type    NotificationType
  channel NotificationChannel
  status  NotificationStatus
  sentAt  DateTime            @default(now()) @map("sent_at")

  @@index([userId, sentAt])
  @@map("notification_logs")
}

enum NotificationType {
  ORDER_COMPLETED
  DEADLINE_REMINDER
  AUTO_CANCELLED
  MENU_UPLOADED
  COUPON_LOW
}

enum NotificationChannel {
  EMAIL
  TEAMS
}

enum NotificationStatus {
  SUCCESS
  FAILED
}
```

---

## 7. 엣지케이스 & 예외처리

| # | 상황 | 처리 |
|---|---|---|
| E1 | 09:00 직전 동시 신청 (race condition) | DB 트랜잭션 사용. 쿠폰 차감 + 마감 시각 검증을 한 번의 SERIALIZABLE 트랜잭션으로 처리 |
| E2 | 메뉴 미등록 상태에서 신청 | `Menu` row 없어도 신청 허용. 화면에는 "메뉴 미정 (기본 도시락)" 표시 |
| E3 | 본인 취소 후 다른 신청자도 취소 → 09:00 시점 3명 미달 | `finalize-orders` cron이 09:00에 일괄 자동 취소 처리. 쿠폰 환불 + 알림 발송 |
| E4 | mmm SSO 동기화 실패 | DB 기존 사용자 정보 그대로 사용. 관리자에게 Teams 에러 알림 |
| E5 | SMS 발송 실패 | `SmsLog`에 status=FAILED 기록. 관리자에게 즉시 Teams 알림 + 재발송 버튼 제공 |
| E6 | 09:00 이후 시스템 장애로 자동 취소 미실행 | 관리자가 수동 재실행 가능한 admin endpoint 제공. SMS 취소 통보는 수동 |
| E7 | 09:00 이후 휴가/외근으로 못 먹음 | 쿠폰 복구 안 됨 (정책). 사용자에게 "당일 09:00 이후 취소 불가" 안내 |
| E8 | 동일 날짜 중복 신청 시도 | `@@unique([userId, date])` 제약으로 차단. UI에서 미리 막고 서버에서도 검증 |
| E9 | 퇴사자 잔여 쿠폰 처리 | `isActive = false` 변경 즉시 신청 차단. 잔여 쿠폰 데이터는 보존 (정산용) |
| E10 | 관리자 권한 회수 | `role` USER로 변경. 기존 메뉴 등록 이력은 `createdById`로 보존 |
| E11 | 영업일 7일 미리 예약 — 공휴일이 중간에 끼면? | 영업일 기준 카운트. 예: 월요일 시작 → 다음주 화요일까지 (주말+1공휴일이면 더 미래) |
| E12 | 메뉴 이미지 업로드 실패 | 임시 파일 정리 + 사용자에게 명확한 에러 메시지 |
| E13 | 신청자 명단에 본인만 있을 때 표시 | "본인 외 0명" 표시 (조용한 상태) |
| E14 | mmm SSO 토큰 만료 | NextAuth가 자동 refresh, 실패 시 로그인 페이지 리다이렉트 |
| E15 | 한 사용자가 09:00 직전에 신청 → 처리 중 09:00 도달 | 트랜잭션 내에서 `NOW() < 09:00` 검증. 실패 시 롤백 + "마감되었습니다" 응답 |
| E16 | 09:00 cron 작업 도중 실패 | 멱등성 보장 — 재실행해도 중복 처리되지 않도록 `status` 기준 필터링 |

### 트랜잭션 처리 규칙
- **신청**: `쿠폰 잔여 확인 → 차감 → Order 생성` 을 트랜잭션으로 묶기
- **취소**: `Order 상태 변경 → 쿠폰 환불` 을 트랜잭션으로 묶기
- **자동 취소(cron)**: 일자별로 `대상 Order 일괄 업데이트 → 쿠폰 일괄 환불 → 알림 큐잉` 을 트랜잭션으로 묶기

### 보안 규칙
- 모든 사용자 API: 로그인 필수 (NextAuth session 검증)
- 관리자 API: `role === 'ADMIN'` 체크 미들웨어
- Cron API: `Authorization: Bearer ${CRON_SECRET}` 헤더 필수
- 파일 업로드: 메뉴 이미지만 허용 (jpg/png/webp), 최대 5MB

---

## 8. 구현 우선순위 (Phase별)

### Phase 1: MVP 핵심 (2~3주)
> 도시락 신청과 발주가 동작하는 최소 시스템

- [ ] 프로젝트 초기 세팅 (Next.js 14 + TS + Tailwind + Prisma)
- [ ] DB 스키마 + 마이그레이션
- [ ] mmm SSO 연동 (NextAuth)
- [ ] 메인 페이지 (캘린더 + 메뉴 + 신청/취소)
- [ ] 쿠폰 발급/차감/환불 로직
- [ ] 내 내역 페이지 (신청 + 쿠폰)
- [ ] 관리자 메뉴 업로드
- [ ] 09:00 SMS 발송 cron
- [ ] musma 디자인 가이드 적용

### Phase 2: 운영 안정화 (1~2주)
> 자동화/알림 추가로 운영 부담 경감

- [ ] 자동 취소 로직 (3명 미달, 09:00 cron)
- [ ] 알림 설정 페이지
- [ ] 이메일/Teams 알림 발송 (5종)
- [ ] 마감 임박 알림 (08:30 cron)
- [ ] 공휴일 관리 페이지
- [ ] mmm 사용자 동기화 cron
- [ ] 월초 쿠폰 발급 cron

### Phase 3: 관리/리포트 (1주)
> MG팀 정산 업무 지원

- [ ] 결산 리포트 페이지
- [ ] 엑셀 다운로드
- [ ] SMS 발송 이력 + 재발송
- [ ] 관리자 대시보드 통계

### Phase 4: 개선 (TBD)
- [ ] 정담도시락 메뉴 선택 옵션 협의 결과 반영 (TBD)
- [ ] 한국 공휴일 자동 가져오기 (공공데이터 API)
- [ ] PWA 설정 (모바일 홈화면 추가)
- [ ] 사용자 피드백 기반 UX 개선

---

## 9. 디자인 가이드 적용 (musma)

> 모든 화면은 `musma-design-guide.md` 의 토큰을 사용한다.

### 핵심 적용 사항
- **폰트**: Pretendard (Noto Sans KR fallback)
- **Primary 컬러**: `#036DB7` (Mcas Blue)
- **상단 네비**: `#0D2240` (Navy Dark)
- **Border radius**: 버튼 6px / 인풋 4px / 모달 8px / 카드 8px
- **반응형**:
  - 모바일: 하단 탭 네비 (54px)
  - PC: 상단 네비 (50px) + 좌측 사이드바 없이 단순 헤더
- **모바일 우선 (mobile-first)**: sm 기본 → lg/xl PC 확장

### 컴포넌트 매핑
| 컴포넌트 | 디자인 가이드 참조 |
|---|---|
| 버튼 | Section 4 (Primary / Outline / Danger) |
| 인풋 | Section 5 |
| 모달 | Section 6 (Header `#0D2240`, body 흰색) |
| 캘린더 | Section 5 - Date Picker 패턴 활용 |
| 상태 뱃지 | Section 12 (세차 필요/완료 패턴 → 신청/취소/자동취소로 매핑) |
| 카드 | Section 11 |
| 테이블 (관리자 리포트) | Section 11 |

---

## 10. 외부 의존성 / TBD 항목

> 이 항목들은 외부 협의가 필요하며, 협의 완료 후 본 문서를 업데이트한다.

### 정담도시락 협의 사항
- [ ] 메뉴 데이터를 API/엑셀 등으로 받을 수 있는지
- [ ] 일자별 메뉴가 1개인지 / 2개 옵션인지 (택일 가능 여부)
- [ ] SMS 수신 번호 + 발주 마감 시각 (현재 09:00 가정)

### mmm SSO 협의 사항
- [ ] OIDC issuer URL, client_id/secret 발급
- [ ] 제공되는 사용자 클레임 필드 (이름, 이메일, 부서, 사번 등)
- [ ] 퇴사자 정보 동기화 방식 (실시간 / 배치)

### 사내 인프라
- [ ] SMS 게이트웨이 종류 및 API 키
- [ ] Microsoft Graph API 권한 (Teams 알림)
- [ ] 사내 SMTP 정보
- [ ] 배포 서버 사양 + Docker 환경

---

## 11. 참고 링크
- 도시락 업체: https://jungdamdosirak.co.kr/
- musma 디자인 시스템: 별첨 `musma-design-guide.md`
- 기획 히스토리: `planning.md`
- 구현 진행 상황: `processing.md` (Claude Code가 작성)
