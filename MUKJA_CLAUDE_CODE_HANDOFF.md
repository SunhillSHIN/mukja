# 밥묵자 (mukja.musma.net) — Claude Code 구현 핸드오프

> 이 문서는 사내 점심 도시락 신청 시스템 **밥묵자**의 Figma 기획·디자인을 Claude Code에 전달하기 위한 종합 핸드오프 문서입니다.
> 이 파일 하나로 구현이 가능하도록 설계 / DB / API / 디자인 토큰 / 화면 스펙 / 인터랙션을 모두 포함합니다.

---

## 0. 빠른 시작 (Claude Code TL;DR)

- 도메인: `mukja.musma.net`
- 도시락 업체: 정담도시락 (회당 9,500원, SMS 발주)
- 사용자: musma 임직원 약 50명
- 인증: mmm SSO (OIDC)
- 운영팀: MG (경영관리)
- Figma: https://www.figma.com/design/tPx0nGjftkE5fEyPkWEcrv

**기술 스택 (고정)**:
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- PostgreSQL + Prisma
- NextAuth.js (mmm SSO 어댑터)
- Docker Compose 배포 (사내 서버)

**Phase 우선순위**: P0 사용자 핵심(신청/취소/캘린더) → P1 사용자 보조(사용내역/알람) → P2 관리자(메뉴 업로드/대시보드) → P3 자동화(SMS/스케줄러)

---

## 1. 프로젝트 목적 & 배경

### 왜 만드는가
- 매일 점심마다 누가 도시락 시킬지 슬랙/카톡으로 묻는 것이 비효율
- MG팀이 매일 수기로 인원 집계 → 정담도시락에 SMS 발주 → 쿠폰/결제 정산 — 모두 수작업
- 신청자 수 미달이면 정담도시락 운영이 곤란해짐 → **3명 미달 시 자동취소** 정책 필요

### 핵심 가치
- 직원: 캘린더에서 클릭 한 번으로 신청/취소 + 알람 자동 수신
- MG팀: 자동 발주(SMS) + 결제 정산 자동화 + 메뉴만 업로드하면 끝
- 회사: 매월 쿠폰 10개 자동 지급 → 미사용분은 월말 소멸 (이월 X)

---

## 2. 핵심 정책 (절대 변경 금지)

### 2.1 쿠폰 정책
- 매월 1일 00:00 자동 발급 **10개**
- 1개 = 1회 점심 신청 = 9,500원 상당
- 월말 23:59 미사용분 **자동 소멸 (이월 X)**
- 신청 시 -1, 취소·자동취소 시 +1 환불

### 2.2 신청·취소 정책
- 영업일 기준 **7일 미리** 예약 가능 (오늘부터 다음 영업일 7일까지)
- **당일 09:00**까지 신청 / 취소 가능
- 09:00 이후는 신청 / 취소 불가 (확정 상태)
- 주말 / 공휴일은 운영 X (회색으로 표시, 신청 불가)

### 2.3 자동취소 정책 (중요)
- 신청자 **3명 미만**으로 09:00이 되면 → **자동취소**
- 자동취소된 신청자에게는 쿠폰 +1 환불
- 자동취소 알림 발송 (이메일 + Teams)

### 2.4 발주 정책
- 매일 **09:00** 시스템이 SMS 자동 발송 → 정담도시락
- SMS 형식: "5/12(화) 도시락 5개, 메뉴: 생선구이"
- SMS 발송 후 신청 상태 → **확정**으로 자동 변경

### 2.5 메뉴 정책
- 메뉴는 매일 **1개**만 (선택지 없음)
- MG팀이 매월 초 한 번에 한 달 메뉴 일괄 업로드 (Excel 또는 폼)
- 메뉴 변경은 MG만 가능, 발주 후(09:00 이후)는 변경 불가

### 2.6 알람 정책
- **5종 알람** × **2채널** (이메일 / Teams)
- 사용자가 알람별로 채널 ON/OFF 가능 (변경사항 자동 저장)
- 채널 자동 매칭: 이메일은 SSO 등록 주소, Teams는 본인 채팅창 (Microsoft Graph API)

| # | 알람 종류 | 발송 시점 | 기본 이메일 | 기본 Teams |
|---|---|---|---|---|
| 1 | 신청 완료 | 신청 직후 (실시간) | ON | OFF |
| 2 | 마감 임박 | 매일 08:30 (마감 30분 전) | OFF | ON |
| 3 | 자동 취소 | 매일 09:00 | ON | ON |
| 4 | 월초 메뉴 등록 | 매월 1일 (메뉴 등록 시) | OFF | ON |
| 5 | 쿠폰 잔여 부족 | 잔여 5개 이하 (실시간) | ON | OFF |

---

## 3. 사용자 / 권한 / 팀

### 3.1 사용자 구분
| 역할 | 권한 |
|---|---|
| 일반 직원 | 본인 신청 / 취소 / 알람 설정 / 사용 내역 조회 |
| MG팀 (운영자) | 일반 권한 + 메뉴 업로드 / 공휴일 관리 / 전체 신청 현황 / SMS 재전송 / 결산 |

### 3.2 회사 팀 구분 (정확히 4팀)
- **PM팀**, **생산팀**, **FS팀**, **MG (경영관리)**
- ⚠️ 제조팀, WMS팀은 **존재하지 않음** — 코드 / 더미 데이터 / 문서 어디에도 사용 금지

### 3.3 인증 (mmm SSO)
- `NextAuth.js` + custom OIDC provider (mmm)
- 세션에 다음 정보 포함: `userId`, `email`, `name`, `team`, `role` (`USER` | `MG`)
- 미인증 사용자는 자동으로 SSO 로그인 페이지로 redirect

---

## 4. 화면 구조 (Figma 기준)

Figma 파일: `tPx0nGjftkE5fEyPkWEcrv`
페이지: **"01. 사용자 화면"** (관리자 화면은 Phase 2에서 작업 예정)

### 4.1 라우팅 구조

```
/                       → 메인 (신청)
/usage                  → 사용 내역
/alarm                  → 알람 설정
/admin                  → MG팀 관리자 대시보드 (Phase 2)
  /admin/menu           → 메뉴 업로드
  /admin/holiday        → 공휴일 관리
  /admin/sms            → SMS 발송 이력
  /admin/report         → 월별 결산
```

### 4.2 사용자 화면 6개 (PC + Mobile)

| # | 화면 | 경로 | PC | Mobile |
|---|---|---|---|---|
| 1 | 메인 (신청) | `/` | 1440 × 1480 | 375 × 1248 |
| 2 | 사용 내역 | `/usage` | 1440 × 1080 | 375 × 1166 |
| 3 | 알람 설정 | `/alarm` | 1440 × 1280 | 375 × 1011 |

---

## 5. 디자인 시스템 (musma 가이드 정확 적용)

> ⚠️ 본 디자인은 `musma-design-guide.md`를 기준으로 한다. 임의로 색상 / 사이즈를 변경하지 않는다.

### 5.1 폰트
- **Noto Sans KR** (Google Fonts) — Regular(400) / Medium(500) / Bold(700)
- 대체: Pretendard, -apple-system, sans-serif
- ⚠️ Noto Sans KR은 **Semi Bold(600)가 없으므로 weight 600은 자동으로 Bold(700)로 매핑**된다. 디자인 가이드의 `weight: 600` 텍스트는 코드에서 `font-bold`로 구현.

### 5.2 컬러 토큰 (Tailwind config 추천)

```ts
// tailwind.config.ts
colors: {
  // Primary
  primary: {
    DEFAULT: '#036DB7',
    hover:   '#02549D',
    light:   '#ECFCFF',
    300:     '#5FC0E9',  // 차트 비활성 막대
  },
  // Brand point
  navy:    '#070A38',     // 사이드바 로고 색

  // Text
  textMain:    '#242E40',  // Black/dark
  textSub:     '#667085',  // Black/lighter
  textLight:   '#475467',  // Black/light

  // Border & Background
  border:        '#D0D5DD',  // Gray/main
  borderLight:   '#D9E1E5',  // Gray/light
  borderLighter: '#DFE7EB',
  bgPage:    '#F9FAFB',  // White/light (페이지 배경)
  bgCard:    '#FFFFFF',  // White/main (카드 배경)
  bgSubtle:  '#F7F9FC',  // White/lighter2 (sidebar 활성, hover)

  // Semantic
  danger:    '#D61D21',
  success:   '#40B22C',
  warning:   '#F98E02',
  warningBg: '#FFF1CC',
  cancelBg:    '#FCDFD1',
  cancelText:  '#9A0E2A',
}
```

### 5.3 타이포 스케일

```ts
fontSize: {
  'h1':   ['40px', { lineHeight: '56px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h2':   ['32px', { lineHeight: '48px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h2-1': ['28px', { lineHeight: '40px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h3':   ['24px', { lineHeight: '32px', letterSpacing: '-0.6px', fontWeight: '700' }],  // 가이드 600 → Noto에서 Bold
  'h4':   ['20px', { lineHeight: '30px', letterSpacing: '-0.2px', fontWeight: '700' }],
  'h5':   ['18px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '700' }],
  'h6':   ['16px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '700' }],
  'b2':   ['16px', { lineHeight: '22px', letterSpacing: '-0.2px', fontWeight: '400' }],
  'b3':   ['14px', { lineHeight: '20px', fontWeight: '500' }],
  'b4':   ['12px', { lineHeight: '18px', fontWeight: '500' }],
  'c1':   ['12px', { lineHeight: '16px', fontWeight: '400' }],
  'c2':   ['10px', { lineHeight: '14px', fontWeight: '400' }],
}
```

### 5.4 보더 라디우스

```ts
borderRadius: {
  btn:   '6px',   // 버튼 (기본 4px도 사용)
  input: '4px',   // 인풋
  card:  '8px',   // 카드, 모달
  pill:  '9999px',// 태그
}
```

### 5.5 컴포넌트 스펙

#### 사이드바 (PC)
- 너비 **224px**, 높이 full
- 배경 `bgCard (#FFFFFF)`, 우측 1px `borderLight` 보더
- 상단 **64px**: musma 로고 + "BOB" 강조 + 접기 버튼 (border-bottom)
- 메뉴 아이템: 높이 **46px**, padding `16px`, gap `10px`, 아이콘 18px
- **활성 메뉴**: bg `bgSubtle` + border-left **2px primary** + text bold + textMain
- **비활성 메뉴**: text `textSub` medium

#### 상단 네비 (PC)
- 너비 full, 높이 **80px**
- 배경 `bgCard`, 하단 1px `borderLight`
- 좌: Breadcrumb (홈 아이콘 → 밥묵자 → 현재 페이지)
- 우: PM팀 / 옥준형 책임 + 아바타(32px primary 원) + 로그아웃(danger 12px)

#### 모바일 헤더
- 너비 375px, 높이 **56px**
- 배경 `bgCard`, 하단 1px `borderLight`
- 좌: 도시락 아이콘 + musma BOB
- 우: 사용자 이름 + 아바타(32px)

#### 모바일 하단 탭바
- 너비 375px, 높이 **64px**
- 배경 `bgCard`, 상단 1px `borderLight`
- 3개 탭: 신청 / 사용 내역 / 알람
- 활성: `primary (#036DB7)` Bold
- 비활성: `#9CA3AF` Medium
- 아이콘 22px + 텍스트 10px (Tabler Icons 사용)

#### 버튼
| 사이즈 | 높이 | Padding | Radius | Font |
|---|---|---|---|---|
| XS | 24px | 8px | 4px | b4 (12/500) |
| S  | 32px | 12px | 2px | b3 (14/500) |
| M  | 40px | 16px | 4px | b3 (14/500) |
| L  | 48px | 16px | 4px | b2 (16/500) |

타입: `filled` (기본 navy `#070A38`, danger `#D61D21`), `outline`, `grayline`, `text`, `disabled (#D0D5DD bg + white text)`

#### 인풋
- 높이 **32px**, padding `0 12px`
- 보더 1px `border` → focus / hover **`primary`**
- 라디우스 4px
- 에러 시 보더 + 텍스트 모두 `danger`

#### 태그 (Tag/Badge)
- 높이 16~20px, padding `0 8px`, radius **9999px (pill)**
- 폰트 10~12px Bold
- 색상별:
  - **신청** (성공): bg `success`, text white
  - **확정** (발주 후): bg `warning`, text white
  - **완료**: bg `#9EA6B2`, text white
  - **취소 / 자동취소**: bg `cancelBg`, text `cancelText`
  - **신청 가능**: outline `primary` text

#### 토글 (Toggle Switch)
- 너비 40px (PC) / 36px (Mobile), 높이 22px / 20px
- 배경: ON `primary`, OFF `#D1D5DB`
- 노브: 18px / 16px 흰색 원, 라디우스 9px, drop-shadow

### 5.6 아이콘 라이브러리
- **Tabler Icons React** (`@tabler/icons-react`)
- 사이즈: 12 / 14 / 16 / 18 / 20 / 22 / 24 (px)
- stroke-width: 2

```bash
npm install @tabler/icons-react
```

자주 쓰는 아이콘:
- `IconBox` (도시락 로고)
- `IconClock` (시계)
- `IconAlertCircle` (마감)
- `IconAlertTriangle` (warning)
- `IconUsers` (신청자 수)
- `IconTicket` (쿠폰)
- `IconCalendar` (캘린더)
- `IconFileText` (식단표)
- `IconChevronLeft/Right/Down` (네비)
- `IconHome` (breadcrumb 시작)
- `IconLayoutSidebar` (사이드바 토글)
- `IconLayoutGrid` (대시보드)
- `IconClipboardList` (사용 내역)
- `IconBell` (알람)
- `IconMail` (이메일 채널)
- `IconBrandTeams` (Teams 채널)
- `IconCircleCheck` (성공 / 자동저장 안내)

---

## 6. 화면 상세 스펙

### 6.1 메인 페이지 `/` (신청)

#### 레이아웃 구조 (PC)
```
┌─────────┬───────────────────────────────────────────┐
│         │  Top Nav (80px, breadcrumb: 밥묵자 › 신청)  │
│ Sidebar ├───────────────────────────────────────────┤
│ (224px) │  Page Header + 시간/마감 카드               │
│         │  Coupon Card (1160 × 100)                 │
│         │  ┌────────────────┬───────────────┐        │
│         │  │ Calendar (760) │ Detail (384)  │        │
│         │  │  + 월간/주간    │  선택 날짜 정보 │        │
│         │  │   토글 + 식단표  │  신청 / 취소 버튼│        │
│         │  └────────────────┴───────────────┘        │
│         │  Weekly View Card (1160 × 380)            │
│         │   ← 1주 7칸 가로, 메뉴+신청자 수+상태       │
└─────────┴───────────────────────────────────────────┘
```

#### 시간/마감 카드
- 좌: 현재 시각 (예: `08:42:15`) — 1초마다 업데이트
- 우: 마감까지 남은 시간 (예: `17분 45초`) — 09:00까지 카운트다운, **마감 후 (09:01~)는 빈 상태**

#### 쿠폰 카드 (Coupon Card)
- 좌측: 티켓 아이콘 + "2026년 5월 잔여 쿠폰" + `7 / 10개`
- 가운데: 진행바 (사용/발급 비율) + "사용 3개" / "월말 자동 소멸"
- 우측: "사용 이력" 버튼 → `/usage`로 이동

#### 캘린더 카드 — 월간 뷰
- 헤더 좌측: ‹ 2026년 5월 › (월 이동)
- 헤더 우측: **[월간 | 주간 토글]** + **[식단표 버튼]**
  - 토글은 segmented control (활성: 흰배경 + primary 텍스트)
- 요일 헤더 (일~토): 일/토는 danger 색
- 날짜 그리드: 6주 × 7일, 셀 높이 84px
- 셀 내부:
  - 오늘 날짜는 **22~24px primary 원형 배지** 안에 흰 글자
  - 신청한 날짜는 셀 안에 **태그**(신청/확정/완료) 표시
  - 선택된 날짜는 셀 배경 `primaryLight (#ECFCFF)`
  - 공휴일은 빨간 글자 + 공휴일명 (9px)
  - 신청 불가 날짜 (오늘+7일 이후)는 회색 처리
- 범례: 신청 / 확정 / 완료 (각각 태그 + 설명)

#### 캘린더 카드 — 주간 뷰 (메인 PC 전용 카드)
- 1주 × 7일 가로 큰 셀 (각 셀 너비 ≈ 160px, 높이 280px)
- 셀 헤더: 요일 + 큰 날짜 (border-bottom)
- 셀 본문:
  - **메뉴 이미지 박스** (56×56px, gray 배경, bowl icon)
  - 메뉴 이름 (12px Bold)
  - **신청자 수** (예: `7 / 28명`) — 3명 미달 시 warning 색
  - 상태:
    - 이미 신청 → "신청완료" 태그
    - 신청 가능 → "+ 신청" outline 버튼 (primary)
    - 7일 외 / 주말 → 회색 "기간 외" 또는 "운영 X"

#### 우측 디테일 패널 (선택 날짜 정보)
- 날짜 헤더 ("선택한 날짜" + `5월 12일 (화)` 24px Bold)
- **현재 신청자 박스** (warningBg 배경, 8px radius)
  - "현재 신청자 옥준형(나)" + `1 / 3명`
  - "3명 미달 시 09:00 자동 취소 (2명 부족)" warning 텍스트
- 오늘 메뉴 카드 (bgSubtle): 이미지 + 메뉴명 + 부재료
- **신청 취소 버튼** (Filled Danger M)
- 안내: "당일 09:00까지 신청 / 취소 가능합니다"
- 팁: "캘린더에서 더블클릭하면 빠르게 신청할 수 있어요"

#### 모바일 차이점
- 사이드바 / 상단 네비 X → 헤더 56px (좌:로고, 우:이름+아바타)
- 캘린더 셀 높이 60px (PC 84px 대비 컴팩트)
- 월간 / 주간 토글은 **풀너비 가로 segmented control** (캘린더 헤더 아래 별도 줄)
- 디테일 패널은 캘린더 아래 320px 높이로 스택
- 주간 뷰 카드는 모바일에서 미포함 (필요 시 토글로 전환)
- 하단 탭바 64px

### 6.2 사용 내역 페이지 `/usage`

#### 레이아웃 (PC, breadcrumb: 밥묵자 › 사용 내역)
- 페이지 헤더 + 우측 월 선택 드롭다운 (`2026년 5월`)
- 4개 요약 카드 (1160 × 110): 총 신청 / 잔여 쿠폰 / 취소·자동취소 / 월말 소멸 예정
- 하단 그리드 (1160 × 720):
  - 좌: 차트 카드 (784 × 720) — **12개월 막대차트** + 통계 요약
  - 우: 리스트 카드 (360 × 720) — 5건 신청 내역

#### 차트 카드
- 차트 타이틀 + "2026년 누적 사용 통계 (단위: 건)"
- Y축: 0 / 2 / 4 / 6 / 8 / 10 (5단계)
- 12개월 막대 (1~12월), max 10
- **현재 월(5월) 강조**: 색상 `primary`, 글자 Bold
- 다른 월: 색상 `primary300 (#5FC0E9)`
- 데이터가 없는 월 (6~12월): 막대 없음, X축 라벨만 회색
- 차트 하단 통계 바 (`bgSubtle`): 연 누적 / 월 평균 / 최다 사용월

#### 리스트 카드 (5건)
- 헤더: "5월 신청 내역" + "총 5건" + 정렬 드롭다운 (최신순)
- 아이템 구조: [메뉴 아이콘 박스] [날짜 + 태그 + 메뉴 + 시간] [쿠폰 변동 ±1]
- 데이터 예시 (5월):
  | 날짜 | 메뉴 | 상태 | 쿠폰 |
  |---|---|---|---|
  | 5/13 (수) | 치킨마요 덮밥 | 자동취소 | +1 |
  | 5/12 (화) | 생선구이 도시락 | 신청 | -1 |
  | 5/11 (월) | 비빔밥 | 신청 | -1 |
  | 5/7 (목) | 닭갈비 도시락 | 신청 | -1 |
  | 5/4 (월) | 김치찌개 도시락 | 확정 | -1 |

#### 모바일 차이점
- 4개 요약 카드를 **2 × 2 그리드**로 (343 너비)
- 차트는 미니 12개월 막대차트 (높이 250px, BAR_W 18px)
- 리스트는 풀너비 카드, 아이템 높이 86px

### 6.3 알람 설정 페이지 `/alarm`

#### 레이아웃 (PC, breadcrumb: 밥묵자 › 알람 설정)
- 페이지 헤더 ("알람 설정" + 부제)
- 안내 카드 (`primaryLight` 배경, 64px): "알람 채널은 자동으로 매칭됩니다 / 이메일은 mmm SSO 등록 주소, Teams는 본인 채팅창"
- 일괄 설정 카드 (1160 × 80): "모든 알람을 한 번에 켜거나 끄세요" + [모두 OFF] [모두 ON] 버튼
- **5종 알람 카드** (각 1160 × 88)
- 하단 저장 안내 바 (1160 × 64): "변경사항이 자동 저장됩니다" + [기본값 복원] 버튼

#### 알람 카드 구조 (각 88px)
```
[아이콘박스 48×48] [라벨 + 설명 (380×50)] [Email 토글 (180×40)] [Teams 토글 (180×40)]
```

- 라벨 (15px Bold) + 설명 (12px Medium textSub)
- 채널 토글:
  - **활성**: bg `primaryLight` + border 1px `primary` + 아이콘/텍스트 `primary` + 토글 ON
  - **비활성**: bg `bgSubtle` + border 1px `borderLighter` + 아이콘/텍스트 `textSub/textMain` + 토글 OFF
- 토글 변경 즉시 자동 저장 (debounce 300ms)

#### 5종 알람 데이터
| # | 라벨 | 설명 | 기본 ON 채널 |
|---|---|---|---|
| 1 | 신청 완료 | 신청한 직후 (실시간) | Email |
| 2 | 마감 임박 | 매일 08:30 (마감 30분 전) | Teams |
| 3 | 자동 취소 | 매일 09:00 (3명 미달 시) | Email + Teams |
| 4 | 월초 메뉴 등록 | 매월 초 (1일경) | Teams |
| 5 | 쿠폰 잔여 부족 | 월말 잔여 5개 이하 (실시간) | Email |

#### 모바일 차이점
- 알람 카드 110px (가로 풀너비 343, 세로 2단 구조)
- 상단: 아이콘 + 라벨/설명
- 하단: Email 토글 + Teams 토글을 가로 2등분 (각 151.5px)

---

## 7. 폴더 구조

```
mukja/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (user)/
│   │   ├── layout.tsx          ← 사이드바 + 상단 네비 (PC) / 헤더 + 하단 탭 (Mobile)
│   │   ├── page.tsx            ← / 메인 신청
│   │   ├── usage/page.tsx      ← /usage 사용 내역
│   │   └── alarm/page.tsx      ← /alarm 알람 설정
│   ├── admin/                  ← Phase 2 (MG 전용)
│   │   ├── layout.tsx
│   │   ├── menu/page.tsx
│   │   ├── holiday/page.tsx
│   │   ├── sms/page.tsx
│   │   └── report/page.tsx
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── orders/route.ts             ← GET/POST/DELETE 신청
│   │   ├── orders/[id]/route.ts
│   │   ├── coupons/route.ts            ← 쿠폰 잔량
│   │   ├── menus/route.ts              ← 메뉴 조회
│   │   ├── alarms/route.ts             ← 알람 설정 조회/수정
│   │   ├── usage/route.ts              ← 사용 내역
│   │   ├── stats/route.ts              ← 통계 (12개월)
│   │   └── admin/                      ← Phase 2
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx               ← PC 사이드바 (224px)
│   │   ├── TopNav.tsx                ← PC 상단 네비 (80px)
│   │   ├── MobileHeader.tsx          ← Mobile 헤더 (56px)
│   │   └── MobileBottomNav.tsx       ← Mobile 하단 탭바 (64px)
│   ├── calendar/
│   │   ├── MonthCalendar.tsx
│   │   ├── WeekCalendar.tsx          ← 주간 뷰 (7칸 가로)
│   │   ├── ViewToggle.tsx            ← 월간 | 주간 segmented
│   │   └── DayCell.tsx
│   ├── coupon/
│   │   └── CouponCard.tsx
│   ├── order/
│   │   ├── OrderDetailPanel.tsx      ← 우측 디테일 패널
│   │   ├── ApplyButton.tsx
│   │   └── CancelButton.tsx
│   ├── usage/
│   │   ├── SummaryCards.tsx          ← 4개 요약
│   │   ├── MonthlyChart.tsx          ← 12개월 막대차트
│   │   └── UsageList.tsx
│   ├── alarm/
│   │   ├── AlarmCard.tsx
│   │   └── ChannelToggle.tsx         ← Email/Teams 토글
│   └── ui/                           ← shadcn 기반
│       ├── button.tsx
│       ├── input.tsx
│       ├── tag.tsx
│       ├── toggle.tsx
│       └── modal.tsx
├── lib/
│   ├── auth.ts                       ← NextAuth 설정
│   ├── prisma.ts
│   ├── date-utils.ts                 ← 영업일 계산, 마감 시간 계산
│   ├── coupon.ts                     ← 쿠폰 발급 / 환불 로직
│   ├── notification/
│   │   ├── email.ts                  ← Nodemailer / 사내 SMTP
│   │   ├── teams.ts                  ← Microsoft Graph API
│   │   └── sms.ts                    ← SMS 발주 (정담도시락)
│   └── scheduler/
│       ├── auto-cancel.ts            ← 매일 09:00 자동취소
│       ├── send-order-sms.ts         ← 매일 09:00 발주 SMS
│       ├── send-deadline-alert.ts    ← 매일 08:30 마감 임박 알람
│       └── monthly-coupon-issue.ts   ← 매월 1일 쿠폰 10개 발급
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── docker-compose.yml
├── Dockerfile
├── tailwind.config.ts
└── package.json
```

---

## 8. DB 스키마 (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  USER
  MG
}

enum Team {
  PM       // PM팀
  PROD     // 생산팀
  FS       // FS팀
  MG       // 경영관리
}

enum OrderStatus {
  APPLIED      // 신청 (발주 전)
  CONFIRMED    // 확정 (발주 후, 09:00 이후)
  COMPLETED    // 완료 (배달 후)
  CANCELED     // 사용자 취소
  AUTO_CANCELED // 3명 미달 자동취소
}

enum AlarmType {
  ORDER_APPLIED    // 신청 완료
  DEADLINE_NEAR    // 마감 임박
  AUTO_CANCEL      // 자동 취소
  MENU_REGISTERED  // 월초 메뉴 등록
  COUPON_LOW       // 쿠폰 잔여 부족
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique          // SSO 등록 주소 (이메일 발송용)
  name      String                    // 한글 이름
  position  String?                   // 책임 / 주임 등
  team      Team
  role      UserRole @default(USER)
  teamsId   String?                   // Microsoft Graph user ID (Teams 발송용)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  orders        Order[]
  coupons       Coupon[]
  alarmSettings AlarmSetting[]
}

model Menu {
  id          String   @id @default(cuid())
  date        DateTime @unique @db.Date    // 메뉴는 날짜당 1개
  name        String                       // 메뉴명 (예: "생선구이 도시락")
  description String?                      // 부재료 (예: "밥, 고등어구이, ...")
  imageUrl    String?

  createdBy   String                       // userId (MG)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  orders      Order[]
}

model Order {
  id          String      @id @default(cuid())
  userId      String
  menuId      String
  orderDate   DateTime    @db.Date         // 점심 날짜
  status      OrderStatus @default(APPLIED)
  appliedAt   DateTime    @default(now())
  canceledAt  DateTime?
  confirmedAt DateTime?                    // SMS 발주 완료 시각

  user User @relation(fields: [userId], references: [id])
  menu Menu @relation(fields: [menuId], references: [id])

  @@unique([userId, orderDate])  // 같은 날에 한 번만 신청 가능
  @@index([orderDate])
  @@index([status])
}

model Coupon {
  id           String    @id @default(cuid())
  userId       String
  yearMonth    String                   // "2026-05"
  totalIssued  Int       @default(10)
  usedCount    Int       @default(0)
  refundedCount Int      @default(0)
  expiredCount Int       @default(0)
  expiresAt    DateTime                 // 해당 월 말 23:59:59

  user User @relation(fields: [userId], references: [id])

  @@unique([userId, yearMonth])
  @@index([yearMonth])
}

model AlarmSetting {
  id        String    @id @default(cuid())
  userId    String
  type      AlarmType
  email     Boolean   @default(false)
  teams     Boolean   @default(false)
  updatedAt DateTime  @updatedAt

  user User @relation(fields: [userId], references: [id])

  @@unique([userId, type])
}

model Holiday {
  id      String   @id @default(cuid())
  date    DateTime @unique @db.Date
  name    String                     // "어린이날", "근로자의날" 등
  createdBy String
  createdAt DateTime @default(now())
}

model SmsLog {
  id        String   @id @default(cuid())
  orderDate DateTime @db.Date          // 어느 날 발주분인지
  recipient String                     // 정담도시락 번호
  content   String                     // SMS 내용
  orderCount Int                       // 발주 인원수
  menuName  String
  sentAt    DateTime @default(now())
  success   Boolean
  errorMsg  String?

  @@index([orderDate])
}

model NotificationLog {
  id        String    @id @default(cuid())
  userId    String
  type      AlarmType
  channel   String                       // "email" | "teams"
  payload   Json
  sentAt    DateTime  @default(now())
  success   Boolean
  errorMsg  String?

  @@index([userId, type])
  @@index([sentAt])
}
```

---

## 9. API 설계

### 9.1 인증
- 모든 API는 `getServerSession()`으로 사용자 검증
- MG 전용 API는 `role === 'MG'` 추가 검증

### 9.2 일반 사용자 API

#### `GET /api/menus?from=YYYY-MM-DD&to=YYYY-MM-DD`
- 기간 내 모든 메뉴 + 신청자 수 + 본인 신청 여부 반환
- 응답:
```json
{
  "menus": [
    {
      "date": "2026-05-12",
      "name": "생선구이 도시락",
      "description": "밥, 고등어구이, 두부조림",
      "imageUrl": "...",
      "appliedCount": 1,
      "myOrderId": "ord_abc",
      "myOrderStatus": "APPLIED",
      "deadlinePassed": false,
      "isHoliday": false
    }
  ]
}
```

#### `POST /api/orders`
- Body: `{ orderDate: "2026-05-12" }`
- 검증:
  - 영업일 7일 이내인가
  - 당일 09:00 이전인가
  - 잔여 쿠폰이 1개 이상인가
  - 같은 날 이미 신청한 적 없는가
  - 메뉴가 등록되어 있는가
- 처리: Order 생성 + Coupon `usedCount += 1` + "신청 완료" 알람 발송
- 응답: 생성된 Order

#### `DELETE /api/orders/:id`
- 검증:
  - 본인 신청건인가
  - 당일 09:00 이전인가 (Confirmed면 거부)
- 처리: status `CANCELED` + Coupon `usedCount -= 1`, `refundedCount += 1`

#### `GET /api/coupons/current`
- 응답: 이번 달 쿠폰 정보
```json
{
  "yearMonth": "2026-05",
  "totalIssued": 10,
  "usedCount": 3,
  "remaining": 7,
  "expiresAt": "2026-05-31T23:59:59Z"
}
```

#### `GET /api/usage?yearMonth=2026-05`
- 응답: 해당 월의 신청 내역 + 통계
```json
{
  "summary": {
    "totalOrders": 5,
    "remaining": 7,
    "canceled": 2,
    "expiringSoon": 7
  },
  "orders": [
    {
      "id": "ord_xxx",
      "orderDate": "2026-05-13",
      "menuName": "치킨마요 덮밥",
      "status": "AUTO_CANCELED",
      "appliedAt": "2026-05-04T10:13:02Z",
      "canceledAt": "2026-05-13T09:00:00Z",
      "couponDelta": 1     // +1 환불
    }
  ]
}
```

#### `GET /api/stats/yearly?year=2026`
- 응답: 12개월 신청 횟수 (사용 내역 차트용)
```json
{
  "year": 2026,
  "data": [
    { "month": 1, "count": 8 },
    { "month": 2, "count": 7 },
    { "month": 3, "count": 10 },
    { "month": 4, "count": 6 },
    { "month": 5, "count": 3, "current": true },
    { "month": 6, "count": 0 }
    // ...
  ],
  "summary": {
    "yearTotal": 34,
    "monthlyAvg": 6.8,
    "topMonth": { "month": 3, "count": 10 }
  }
}
```

#### `GET /api/alarms`
- 응답: 5종 알람 × 2채널 ON/OFF 상태
```json
{
  "settings": [
    { "type": "ORDER_APPLIED",   "email": true,  "teams": false },
    { "type": "DEADLINE_NEAR",   "email": false, "teams": true  },
    { "type": "AUTO_CANCEL",     "email": true,  "teams": true  },
    { "type": "MENU_REGISTERED", "email": false, "teams": true  },
    { "type": "COUPON_LOW",      "email": true,  "teams": false }
  ]
}
```

#### `PATCH /api/alarms`
- Body: `{ type: "ORDER_APPLIED", email: false, teams: true }`
- 단건 수정 (자동 저장 debounce 300ms)

#### `POST /api/alarms/bulk`
- Body: `{ allOn: true }` 또는 `{ allOff: true }` 또는 `{ reset: true }` (기본값 복원)

### 9.3 관리자 API (Phase 2)
- `POST /api/admin/menus/bulk` (Excel 업로드)
- `GET /api/admin/orders/today` (오늘 신청자 명단)
- `POST /api/admin/sms/resend` (SMS 재전송)
- `GET /api/admin/report?yearMonth=2026-05` (월별 결산)

---

## 10. 스케줄러 (Cron Jobs)

`node-cron` 또는 사내 cron 사용. 모든 작업은 KST 기준.

| Cron 표현식 | 작업 | 처리 |
|---|---|---|
| `0 0 1 * *` (매월 1일 00:00) | 쿠폰 발급 | 모든 USER에게 Coupon 10개 생성, 만료일 = 해당 월말 |
| `30 8 * * 1-5` (월~금 08:30) | 마감 임박 알람 | 오늘 신청 안 한 사용자 중 알람 ON인 사람에게 |
| `0 9 * * 1-5` (월~금 09:00) | **자동취소 + 발주 SMS** | 1) 3명 미달 → AUTO_CANCEL + 환불 + 알람 / 2) 3명 이상 → CONFIRMED + SMS 발송 + 알람 |
| `59 23 L * *` (매월 말일 23:59) | 쿠폰 소멸 | 미사용 쿠폰 expiredCount 증가 |

---

## 11. 엣지 케이스 & 예외처리

### 11.1 시간 관련
- ⚠️ 현재 시각은 항상 **서버 시각** 기준 (클라이언트 시각 신뢰 X)
- 09:00 직전 신청은 09:00:00.000 까지 허용, 09:00:00.001부터 거부
- 마감까지 카운트다운은 클라이언트가 1초마다 갱신 (단, 신청 가능 여부는 항상 서버 검증)

### 11.2 동시성
- 같은 사용자가 동일 날짜에 두 번 신청하는 경우 → DB unique constraint(`userId, orderDate`)로 차단
- 자동취소 cron이 돌아가는 09:00 ~ 09:01 동안의 사용자 취소 요청 → 트랜잭션으로 처리, 자동취소가 이미 처리됐으면 사용자에게 "이미 처리되었습니다" 응답

### 11.3 쿠폰
- 쿠폰 부족 시 신청 거부 (잔여 0)
- 자동취소 환불 시 이미 월이 바뀌었다면? → 환불은 **취소 처리된 시점의 월**에 +1 (단, 새 달의 쿠폰은 이미 발급됨)
- 월말 자정 직전 신청은 다음 달 쿠폰을 사용해야 함 → 시점 판단 명확히

### 11.4 메뉴
- MG가 메뉴를 등록하지 않은 날은 신청 불가 (UI에 "메뉴 미등록" 표시)
- MG가 메뉴를 발주 후(09:00 이후) 변경 시도 → 거부 (이미 SMS 발송됨)
- 사용자가 신청한 후 MG가 메뉴 변경(09:00 전) → 변경 가능, 알림 추가 발송 권장

### 11.5 공휴일
- Holiday 테이블에 등록된 날짜는 캘린더에서 빨간 글자 + 공휴일명 표시 + 신청 불가
- 5/1 근로자의 날, 5/5 어린이날 등 미리 시드

### 11.6 알람
- Teams API 실패 시 → 이메일 fallback 정책? → **현재는 fallback 없음**, NotificationLog에 실패 기록만 남김
- 동일 알람이 중복 발송되는 것 방지 → NotificationLog로 이미 보낸 건 skip

### 11.7 SMS 발주
- SMS 전송 실패 시 → MG에게 알림 + Admin > SMS 페이지에서 수동 재전송 가능
- 09:00 발주 SMS 전송 후 사용자가 취소 시도 → 거부 ("이미 발주 완료")

### 11.8 신규 직원
- 회원 첫 로그인 시 자동으로 그달 잔여 쿠폰만큼 발급 (예: 5월 15일 입사 → 5월 쿠폰 10개 발급)
- 알람 설정은 기본값(위 표 참조)으로 자동 생성

---

## 12. 인터랙션 노트

### 12.1 캘린더
- 셀 단일 클릭 → 우측 디테일 패널에 정보 표시
- 셀 더블 클릭 → 즉시 신청 (확인 토스트만 표시, 모달 X)
- 우/좌 키보드 화살표 → 다음/이전 날짜 선택 (선택사항)

### 12.2 자동 저장
- 알람 토글 변경 시 **debounce 300ms** 후 PATCH API
- 저장 중 토글 비활성화, 저장 완료 시 화면 우측 하단 "저장됨" 토스트 (1초 후 사라짐)

### 12.3 모바일 전용
- 캘린더 셀 좌우 스와이프 → 월 이동
- 하단 탭 클릭 → 페이지 전환 (Next.js Link)

### 12.4 토스트 알림
- 신청 완료 → "5월 12일 점심 신청 완료" (success 색)
- 취소 완료 → "신청 취소 (쿠폰 +1)"  
- 에러 → "신청에 실패했습니다. 다시 시도해주세요" (danger 색)

---

## 13. Phase 우선순위

### Phase 0 — 인프라 셋업 (1일)
- Next.js 14 프로젝트 + Tailwind + Prisma 초기화
- Docker Compose (PostgreSQL + App)
- mmm SSO NextAuth 어댑터 연결
- Tailwind config (위 5.2~5.3 적용)
- 공통 레이아웃: 사이드바 / 상단 네비 / 모바일 헤더 / 하단 탭바
- Tabler Icons 설치

### Phase 1 — 사용자 핵심 (1주)
- 메인 페이지 (캘린더 월간 + 디테일 패널)
- 신청 / 취소 API + 쿠폰 차감/환불
- 쿠폰 카드 + 시간/마감 카드
- 영업일 / 공휴일 / 마감 시간 유틸리티

### Phase 2 — 사용자 보조 (3일)
- 사용 내역 페이지 (4 카드 + 12개월 차트 + 5건 리스트)
- 알람 설정 페이지 (5종 × 2채널 토글, 자동 저장)
- 주간 뷰 (메인 페이지 캘린더 카드 토글)

### Phase 3 — 자동화 (3일)
- 매월 1일 쿠폰 발급 cron
- 매일 08:30 마감 임박 알람 cron
- 매일 09:00 자동취소 + 발주 SMS + 알람 cron
- 매월 말일 23:59 쿠폰 소멸 cron
- 이메일 / Teams / SMS 통합 (NotificationLog)

### Phase 4 — 관리자 페이지 (1주, 추후)
- 메뉴 일괄 업로드 (Excel)
- 공휴일 관리
- SMS 발송 이력 + 재전송
- 월별 결산 (총 발주, 총 비용, 미사용 쿠폰 환산액)

---

## 14. 작업 시작 시 주의사항

1. **이 문서의 정책(2장)은 절대 변경하지 않는다.** 변경이 필요하면 사용자(Sunhill)에게 먼저 확인.
2. **musma 디자인 토큰을 정확히 재현한다.** 색상 코드, 사이즈, 보더 라디우스를 임의로 조정하지 않는다.
3. **Tabler Icons만 사용한다.** Heroicons / Lucide 등 다른 라이브러리 혼용 금지.
4. **Noto Sans KR + Pretendard fallback** 폰트 체인을 모든 페이지에 적용한다.
5. **MARS 팀 4팀 (PM / 생산 / FS / MG)만 사용한다.** 제조팀, WMS팀은 존재하지 않는다.
6. 진행 상황을 **`processing.md`** 파일에 누적 기록한다 (Phase 별, 완료된 화면, 발생한 이슈).
7. 코드 작성 중 막히는 부분은 `TODO` 주석으로 명시하고 일단 진행.
8. 단위 테스트는 Phase 3 cron 부분만 필수, 나머지는 선택.

---

## 15. 핵심 더미 데이터

```ts
// prisma/seed.ts
const TEAMS = ['PM', 'PROD', 'FS', 'MG'] as const

const sampleUsers = [
  { email: 'sunhill@musma.net', name: '신성일', position: '책임', team: 'PM', role: 'USER' },
  { email: 'admin@musma.net',   name: '관리자',  position: '주임', team: 'MG', role: 'MG' },
  // ... 약 50명
]

const sampleHolidays = [
  { date: '2026-05-01', name: '근로자의날' },
  { date: '2026-05-05', name: '어린이날' },
  // ...
]

const sampleMenus = [
  { date: '2026-05-04', name: '김치찌개 도시락', description: '밥, 김치찌개, 계란말이, 시금치' },
  { date: '2026-05-07', name: '닭갈비 도시락', description: '밥, 닭갈비, 깍두기, 미역국' },
  { date: '2026-05-11', name: '비빔밥', description: '밥, 나물, 고추장, 계란후라이' },
  { date: '2026-05-12', name: '생선구이 도시락', description: '밥, 고등어구이, 두부조림, 시금치, 김치' },
  { date: '2026-05-13', name: '치킨마요 덮밥', description: '밥, 치킨, 마요, 단무지' },
  // ...
]
```

---

## 16. 참고 자료

- Figma 디자인: https://www.figma.com/design/tPx0nGjftkE5fEyPkWEcrv (페이지: 01. 사용자 화면)
- musma 디자인 시스템 가이드: 본 문서 5장 또는 별도 `musma-design-guide.md` 참조
- 정담도시락 SMS 발주 형식: MG팀 확인 필요
- mmm SSO 엔드포인트: 사내 IT팀 확인 필요
- Microsoft Graph API (Teams): https://learn.microsoft.com/en-us/graph/

---

**문서 버전**: v1.0 (2026-05-05)
**작성자**: 신성일 (Sunhill) / Claude 협업
**다음 갱신 시점**: Phase 1 완료 후 화면별 피드백 반영
