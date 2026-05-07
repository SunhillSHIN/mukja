# musma 디자인 시스템 가이드

> Claude Code 구현 시 이 파일을 참조하여 디자인을 일관되게 적용합니다.
> Figma 디자인 시스템 파일: https://www.figma.com/design/bEyeSsqG50sF1QHRNbGbIN/PMS

---

## 🚀 초기 세팅 (Claude Code 자동 실행)

> **Claude Code 지시사항:** 프로젝트 생성 후 아래 명령어를 순서대로 자동 실행하세요.

```bash
# 1. 기본 패키지 설치
npm install

# 2. 아이콘 라이브러리 (Tabler Icons)
npm install @tabler/icons-react

# 3. 폰트 설치 (Noto Sans)
npm install @fontsource/noto-sans
```

> **globals.css 또는 layout.tsx 상단에 폰트 import 추가:**

```ts
// app/layout.tsx 또는 app/globals.css
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/500.css'
import '@fontsource/noto-sans/600.css'
import '@fontsource/noto-sans/700.css'
```

---

## ✅ 업데이트 현황

| 섹션 | 상태 |
|------|------|
| Typography | ✅ 완료 |
| Color | ✅ 완료 |
| Button | ✅ 완료 |
| Input | ✅ 완료 |
| Modal | ✅ 완료 |
| Navigation | ✅ 완료 |
| Table | ✅ 완료 |
| Icons | ✅ 완료 |

---

## 1. 타이포그래피

폰트: **Noto Sans** (라틴 글자와 섞어 쓸 때 글자 비율을 조정해주는 폰트)
대체 폰트: `Pretendard`, `-apple-system`, `sans-serif`

### 타입 스케일

```ts
export const typography = {
  // Heading
  H1: { size: '40px', lineHeight: '56px', weight: 700, letterSpacing: '-0.6px' },
  H2: { size: '32px', lineHeight: '48px', weight: 700, letterSpacing: '-0.6px' },
  H2_1: { size: '28px', lineHeight: '40px', weight: 700, letterSpacing: '-0.6px' },
  H3: { size: '24px', lineHeight: '32px', weight: 600, letterSpacing: '-0.6px' },
  H4: { size: '20px', lineHeight: '30px', weight: 600, letterSpacing: '-0.2px' },
  H5: { size: '18px', lineHeight: '24px', weight: 600, letterSpacing: '-0.2px' },
  H6: { size: '16px', lineHeight: '24px', weight: 600, letterSpacing: '-0.2px' },

  // Sub Title
  S1: { size: '20px', lineHeight: '20px', weight: 400, letterSpacing: '-0.2px' },
  S2: { size: '16px', lineHeight: '20px', weight: 600, letterSpacing: '0' },
  S3: { size: '14px', lineHeight: '18px', weight: 600, letterSpacing: '0' },

  // Body
  B1: { size: '18px', lineHeight: '24px', weight: 400, letterSpacing: '-0.2px' },
  B2: { size: '16px', lineHeight: '22px', weight: 400, letterSpacing: '-0.2px' },
  B3: { size: '14px', lineHeight: '20px', weight: 500, letterSpacing: '0' },
  B4: { size: '12px', lineHeight: '18px', weight: 500, letterSpacing: '0' },

  // Caption
  C1: { size: '12px', lineHeight: '16px', weight: 400, letterSpacing: '0' },
  C2: { size: '10px', lineHeight: '14px', weight: 400, letterSpacing: '0' },
} as const
```

### Tailwind 타이포 클래스 매핑

```js
// tailwind.config.ts
fontSize: {
  'h1':  ['40px', { lineHeight: '56px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h2':  ['32px', { lineHeight: '48px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h2-1':['28px', { lineHeight: '40px', letterSpacing: '-0.6px', fontWeight: '700' }],
  'h3':  ['24px', { lineHeight: '32px', letterSpacing: '-0.6px', fontWeight: '600' }],
  'h4':  ['20px', { lineHeight: '30px', letterSpacing: '-0.2px', fontWeight: '600' }],
  'h5':  ['18px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '600' }],
  'h6':  ['16px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '600' }],
  's1':  ['20px', { lineHeight: '20px', letterSpacing: '-0.2px', fontWeight: '400' }],
  's2':  ['16px', { lineHeight: '20px', fontWeight: '600' }],
  's3':  ['14px', { lineHeight: '18px', fontWeight: '600' }],
  'b1':  ['18px', { lineHeight: '24px', letterSpacing: '-0.2px', fontWeight: '400' }],
  'b2':  ['16px', { lineHeight: '22px', letterSpacing: '-0.2px', fontWeight: '400' }],
  'b3':  ['14px', { lineHeight: '20px', fontWeight: '500' }],
  'b4':  ['12px', { lineHeight: '18px', fontWeight: '500' }],
  'c1':  ['12px', { lineHeight: '16px', fontWeight: '400' }],
  'c2':  ['10px', { lineHeight: '14px', fontWeight: '400' }],
},
```

---

## 2. 컬러 시스템

```ts
export const colors = {

  // ── Blue (Primary)
  blue: {
    100: '#ECFCFF',
    200: '#96E0F7',
    300: '#5FC0E9',
    400: '#379CD3',
    500: '#036DB7',   // ← Primary Default (버튼, 링크, 포커스)
    600: '#02549D',
    700: '#013F83',
    800: '#002C6A',
    900: '#001F57',
  },

  // ── Black
  black: {
    lighter: '#667085',
    light:   '#475467',
    main:    '#44505C',
    dark:    '#242E40',
    darker:  '#0E1C31',
    point:   '#070A38',   // ← 포인트 네이비
  },

  // ── Gray
  gray: {
    lighter:  '#DFE7EB',
    light:    '#D9E1E5',
    main:     '#D0D5DD',
    dark:     '#C4D2E0',
    darker:   '#BAC7D5',
    lighter2: '#E4E7EC',
  },

  // ── White
  white: {
    lighter:  '#F4F6F9',
    light:    '#F9FAFB',
    main:     '#FFFFFF',
    dark:     '#EEEEEE',
    darker:   '#EAEAEA',
    lighter2: '#F7F9FC',
  },

  // ── Deep Blue (강조 액센트)
  deepBlue: {
    100: '#D4E7FE',
    200: '#A9CDFE',
    300: '#7FAFFE',
    400: '#5E96FD',
    500: '#2A6DFC',   // ← Deep Blue Default
    600: '#1E53D8',
    700: '#153DB5',
    800: '#0D2A92',
    900: '#081D78',
  },

  // ── Red (Danger / Error)
  red: {
    100: '#FCDFD1',
    200: '#FAB9A4',
    300: '#F28874',
    400: '#E65A51',
    500: '#D61D21',   // ← Red Default
    600: '#B81527',
    700: '#9A0E2A',
    800: '#7C0929',
    900: '#660529',
  },

  // ── Green (Success)
  green: {
    100: '#E6FBD5',
    200: '#C9F7AC',
    300: '#9FEE77',
    400: '#75D05A',
    500: '#40B22C',   // ← Green Default
    600: '#289920',
    700: '#168016',
    800: '#0E6715',
    900: '#085514',
  },

  // ── Orange (Warning)
  orange: {
    100: '#FFF1CC',
    200: '#FEDF99',
    300: '#FDC966',
    400: '#FBB240',
    500: '#F98E02',   // ← Orange Default
    600: '#D67001',
    700: '#B35601',
    800: '#903F00',
    900: '#772F00',
  },

} as const

// ── 시맨틱 토큰 (사용 권장)
export const semanticColors = {
  primary:      colors.blue[500],       // #036DB7
  primaryHover: colors.blue[600],       // #02549D
  primaryLight: colors.blue[100],       // #ECFCFF

  danger:       colors.red[500],        // #D61D21
  dangerHover:  colors.red[600],        // #B81527

  success:      colors.green[500],      // #40B22C
  warning:      colors.orange[500],     // #F98E02

  textDefault:  colors.black.dark,      // #242E40
  textSub:      colors.black.lighter,   // #667085
  textDisabled: colors.gray.main,       // #D0D5DD

  bgPage:       colors.white.light,     // #F9FAFB
  bgCard:       colors.white.main,      // #FFFFFF
  border:       colors.gray.main,       // #D0D5DD
  borderFocus:  colors.blue[500],       // #036DB7

  navBg:        colors.black.point,     // #070A38 (상단 네비)
} as const
```

### CSS 변수 (globals.css)

```css
:root {
  /* Primary */
  --color-primary:        #036DB7;
  --color-primary-hover:  #02549D;
  --color-primary-light:  #ECFCFF;

  /* Deep Blue */
  --color-deep-blue:      #2A6DFC;

  /* Danger */
  --color-danger:         #D61D21;
  --color-danger-hover:   #B81527;

  /* Semantic */
  --color-success:        #40B22C;
  --color-warning:        #F98E02;
  --color-error:          #D61D21;

  /* Text */
  --color-text:           #242E40;
  --color-text-sub:       #667085;
  --color-text-disabled:  #D0D5DD;

  /* Background */
  --color-bg-page:        #F9FAFB;
  --color-bg-card:        #FFFFFF;

  /* Border */
  --color-border:         #D0D5DD;
  --color-border-focus:   #036DB7;

  /* Nav */
  --color-nav-bg:         #070A38;

  /* Point */
  --color-point:          #070A38;
}
```

### Tailwind 컬러 설정

```ts
// tailwind.config.ts
colors: {
  primary: {
    DEFAULT: '#036DB7',
    hover:   '#02549D',
    light:   '#ECFCFF',
    100: '#ECFCFF',
    200: '#96E0F7',
    300: '#5FC0E9',
    400: '#379CD3',
    500: '#036DB7',
    600: '#02549D',
    700: '#013F83',
    800: '#002C6A',
    900: '#001F57',
  },
  deepBlue: {
    DEFAULT: '#2A6DFC',
    500: '#2A6DFC',
    600: '#1E53D8',
  },
  danger: {
    DEFAULT: '#D61D21',
    hover:   '#B81527',
  },
  success:  '#40B22C',
  warning:  '#F98E02',
  navy:     '#070A38',
},
```

---

## 3. 버튼

### 사이즈 규격

| Size | Height | Width(기본) | Padding L/R | Radius | Font |
|------|--------|------------|-------------|--------|------|
| XS   | 24px   | 56px       | 8px         | radius-sm | B4 (12px/500) |
| S    | 32px   | 71px       | token       | 2px    | B3 (14px/500) |
| M    | 40px   | 79px       | 16px        | radius-sm | B3 (14px/500) |
| L    | 48px   | 84px       | 16px        | radius-sm | B2 (16px/500) |

> `radius-sm` = Figma 디자인 토큰 기준, 실제 구현 시 `4px` 적용

### 버튼 Variant

```ts
type ButtonVariant = 'filled' | 'outline' | 'grayline' | 'text' | 'disabled'
type ButtonColor   = 'primary' | 'red'
type ButtonSize    = 'xs' | 's' | 'm' | 'l'
type ButtonCorner  = 'default' | 'round'   // round = pill shape
```

#### Filled Button
```tsx
// Primary (기본 주요 액션)
// fill: #070A38 (Blue/Point)
// text: #FFFFFF
// corner default → radius: 4px
// corner round   → radius: 9999px

// Red (삭제, 위험 액션)
// fill: #D61D22 (Red/500)
// text: #FFFFFF

// Tailwind 예시 (M size, Primary)
<button className="
  h-10 px-4 rounded-[4px]
  bg-[#070A38] text-white text-[14px] font-medium
  hover:opacity-90
  transition-opacity duration-150
  disabled:opacity-40 disabled:cursor-not-allowed
">
  버튼
</button>

// Tailwind 예시 (M size, Red)
<button className="
  h-10 px-4 rounded-[4px]
  bg-[#D61D22] text-white text-[14px] font-medium
  hover:opacity-90
  transition-opacity duration-150
">
  버튼
</button>
```

#### Outline Button
```tsx
// fill: #FFFFFF (White/main)
// border: 1px solid (텍스트 색상 기준)
// text: Primary → #070A38 / Red → #D61D22

// Tailwind 예시 (S size, Primary)
<button className="
  h-8 px-3 rounded-[2px]
  bg-white text-[#070A38] text-[14px] font-medium
  border border-[#070A38]
  hover:bg-gray-50
  transition-colors duration-150
">
  버튼
</button>
```

#### Grayline Button
```tsx
// fill: #FFFFFF (White/main)
// border: 1px solid #D0D5DD (Gray/main)
// text: #44505C (Black/main) 계열

// Tailwind 예시 (M size)
<button className="
  h-10 px-4 rounded-[4px]
  bg-white text-[#44505C] text-[14px] font-medium
  border border-[#D0D5DD]
  hover:bg-gray-50
  transition-colors duration-150
">
  버튼
</button>
```

#### Text Button
```tsx
// fill: none (배경 없음)
// border: none
// text: Primary → #070A38 / Red → #D61D22
// font: B4 (12px / Noto Sans / weight 500)
// 크기: width hug, height hug (콘텐츠 기준)

// Tailwind 예시 (Primary)
<button className="
  px-2 py-1 rounded-[4px]
  bg-transparent text-[#070A38] text-[12px] font-medium
  hover:underline
  transition-all duration-150
">
  버튼
</button>
```

#### Disabled Button
```tsx
// fill: #D0D5DD (Gray/main)
// text: #FFFFFF
// border: none
// cursor: not-allowed
// pointer-events: none

// Tailwind 예시 (S size)
<button className="
  h-8 px-3 rounded-[2px]
  bg-[#D0D5DD] text-white text-[14px] font-medium
  cursor-not-allowed pointer-events-none
" disabled>
  버튼
</button>
```

### 버튼 컴포넌트 props 설계

```tsx
// components/ui/Button.tsx
interface ButtonProps {
  variant?: 'filled' | 'outline' | 'grayline' | 'text'
  color?:   'primary' | 'red'
  size?:    'xs' | 's' | 'm' | 'l'
  corner?:  'default' | 'round'
  leftIcon?:  React.ReactNode
  rightIcon?: React.ReactNode
  disabled?: boolean
  children: React.ReactNode
  onClick?: () => void
}

// 사이즈별 클래스 매핑
const sizeMap = {
  xs: 'h-6 px-2 text-[12px] rounded-[4px]',
  s:  'h-8 px-3 text-[14px] rounded-[2px]',
  m:  'h-10 px-4 text-[14px] rounded-[4px]',
  l:  'h-12 px-4 text-[16px] rounded-[4px]',
}

const roundMap = {
  xs: 'rounded-full',
  s:  'rounded-full',
  m:  'rounded-full',
  l:  'rounded-full',
}
```

---

## 4. 인풋 & 폼

### 4-1. Input Field

#### 사이즈 규격

| Size | Height | Width(기본) | Radius | Border | Padding T/B | Padding L/R |
|------|--------|------------|--------|--------|-------------|-------------|
| S    | 32px   | 180px      | radius-sm(4px) | 1px | 6px | token |
| M    | 32px   | 180px      | radius-sm(4px) | 1px | 6px | token |
| L    | 32px+  | 가변        | radius-sm(4px) | 1px | 6px | token |

#### 상태별 스펙

```ts
type InputState      = 'default' | 'focus' | 'hover' | 'disabled' | 'readonly'
type InputValidation = 'none' | 'error' | 'success'
type InputContent    = 'empty' | 'filled'
```

| 상태 | Border Color | Background | Text Color |
|------|-------------|------------|------------|
| default | `#D0D5DD` (Gray/main) | `#FFFFFF` | `#242E40` |
| focus | `#036DB7` (Primary) | `#FFFFFF` | `#242E40` |
| hover | `#036DB7` (Primary) | `#FFFFFF` | `#242E40` |
| error | `#D61D22` (Red/500) | `#FFFFFF` | `#D61D22` |
| disabled | `#D0D5DD` | `#F9FAFB` | `#D0D5DD` |

#### Tailwind 패턴

```tsx
{/* Default Input */}
<input className="
  w-full h-8 px-3
  border border-[#D0D5DD] rounded-[4px]
  bg-white text-[#242E40] text-[14px] font-medium
  placeholder:text-[#D0D5DD]
  focus:border-[#036DB7] focus:outline-none
  hover:border-[#036DB7]
  disabled:bg-[#F9FAFB] disabled:text-[#D0D5DD] disabled:cursor-not-allowed
" />

{/* Error Input */}
<input className="
  w-full h-8 px-3
  border border-[#D61D22] rounded-[4px]
  bg-white text-[#D61D22] text-[14px] font-medium
  focus:outline-none
" />
```

#### Props 설계

```tsx
interface InputProps {
  size?:       's' | 'm' | 'l'
  state?:      'default' | 'focus' | 'hover' | 'disabled' | 'readonly'
  validation?: 'none' | 'error' | 'success'
  leftIcon?:   boolean
  rightIcon?:  boolean
  button?:     boolean
  placeholder?: string
  value?:      string
  onChange?:   (e: React.ChangeEvent<HTMLInputElement>) => void
}
```

---

### 4-2. Label + Input 조합

```tsx
{/* Label + Input 컴포넌트 */}
<div className="flex flex-col gap-1">
  <label className="text-[12px] font-semibold text-[#242E40]">
    라벨 <span className="text-[#D61D22]">*</span>  {/* 필수항목 */}
  </label>
  <input className="w-full h-8 px-3 border border-[#D0D5DD] rounded-[4px] ..." />
</div>
```

---

### 4-3. Calendar (날짜 선택기)

```tsx
// 구조
// Width: 276px / Height: 312px (hug)
// Radius: 6px / Border: 1px Gray/main (#D0D5DD)
// Background: White/main (#FFFFFF)
// Shadow: drop-shadow(0px 2px 4px #000000 25%)

// 달력 헤더
// 월 이동 버튼 (‹ ›): Calendar-button 컴포넌트
// 연월 표시: "February 2026" 텍스트

// 날짜 셀
// 요일 헤더: Su Mo Tu We Th Fr Sa
// 날짜 셀 기본: 텍스트만, hover 시 배경 변경
// 선택된 날짜: 원형 배지 bg-[#036DB7] text-white
// 오늘 날짜: text-[#036DB7] font-bold
// 이전/다음 달 날짜: text-[#D0D5DD]
// Padding: 16px

// Tailwind 예시 (날짜 셀)
<button className="
  w-8 h-8 rounded-full text-[12px]
  hover:bg-[#EBF4FB] transition-colors
  data-[selected=true]:bg-[#036DB7] data-[selected=true]:text-white
  data-[today=true]:text-[#036DB7] data-[today=true]:font-bold
  data-[other-month=true]:text-[#D0D5DD]
">
  {day}
</button>
```

---

### 4-4. Radio & Checkbox

```tsx
// Radio
// 크기: 16px × 16px
// 선택: border-[#036DB7] + inner dot #036DB7
// 미선택: border-[#D0D5DD]
// accent-color: #036DB7

// Checkbox
// 크기: 16px × 16px / radius: 2px
// 선택: bg-[#036DB7] + 흰색 체크마크
// 미선택: border-[#D0D5DD] bg-white
// 중간: bg-[#036DB7] + 흰색 대시

<input type="radio"    className="accent-[#036DB7] w-4 h-4" />
<input type="checkbox" className="accent-[#036DB7] w-4 h-4 rounded-[2px]" />
```

---

### 4-5. Breadcrumb

```tsx
// 구조: 홈 아이콘 > 메뉴명 > 메뉴명 > **현재페이지(bold)**
// 구분자: > (chevron right)
// 일반 항목: text-[#667085] text-[12px]
// 현재 페이지: text-[#242E40] font-semibold text-[12px]
// 홈: 아이콘 (house icon)

<nav className="flex items-center gap-1 text-[12px]">
  <HomeIcon size={12} className="text-[#667085]" />
  <span className="text-[#667085]">›</span>
  <span className="text-[#667085]">메뉴명</span>
  <span className="text-[#667085]">›</span>
  <span className="text-[#242E40] font-semibold">현재 페이지</span>
</nav>
```

---

### 4-6. Pagination

```tsx
// 타입 1: 이전/다음 버튼만 (‹ ›)
// 타입 2: 페이지 번호 포함 (1 2 3 ... 10)
// 현재 페이지: bg-[#036DB7] text-white rounded-[6px]
// 일반 페이지: bg-white text-[#242E40] border border-[#D0D5DD]
// 이전/다음: 화살표 아이콘 버튼

<div className="flex items-center gap-1">
  <button className="w-7 h-7 flex items-center justify-center rounded-[6px] border border-[#D0D5DD]">‹</button>
  <button className="w-7 h-7 flex items-center justify-center rounded-[6px] bg-[#036DB7] text-white text-[12px]">1</button>
  <button className="w-7 h-7 flex items-center justify-center rounded-[6px] border border-[#D0D5DD] text-[12px]">2</button>
  <button className="w-7 h-7 flex items-center justify-center rounded-[6px] border border-[#D0D5DD]">›</button>
</div>
```

---

## 5. 테이블 & 태그

### 5-1. Table

```tsx
// 전체 테이블 컨테이너
// Width: 1616px (full width) / Radius: 4px
// Border: 1px all sides / Border color: #D0D5DD (Gray/main)

// 헤더 행 (Header Row)
// Height: 44px / Background: #F7F9FC (White/lighter2)
// Border: bottom 1px #D9E1E5 (Gray/light)
// Padding right: 24px
// Font: B3 14px / weight 600 / color #242E40
// Text align: center

// 데이터 행 (Data Row)
// Height: 84px / Background: #FFFFFF
// Border: bottom 1px #D9E1E5
// Font: B3 14px / weight 400 / color #242E40
// hover: background #F7F9FC

// 행 줄무늬 (zebra striping)
// 짝수 행: background #FFFFFF
// 홀수 행: background #F7F9FC (선택적 적용)
```

```tsx
// Tailwind 패턴
<table className="w-full border border-[#D0D5DD] rounded-[4px] overflow-hidden">
  <thead>
    <tr className="bg-[#F7F9FC] border-b border-[#D9E1E5]">
      <th className="h-11 px-6 text-[14px] font-semibold text-[#242E40] text-center">
        No.
      </th>
      {/* ... */}
    </tr>
  </thead>
  <tbody>
    <tr className="h-[84px] border-b border-[#D9E1E5] hover:bg-[#F7F9FC] transition-colors">
      <td className="px-6 text-[14px] text-[#242E40] text-center">
        1
      </td>
      {/* ... */}
    </tr>
  </tbody>
</table>
```

---

### 5-2. Tag / 상태 뱃지 (.Tag)

컴포넌트명: `.Tag` (Figma)

```tsx
// 기본 규격
// Width: hug / Height: 16px
// Font: C1 Caption / 12px / weight 400 / Noto Sans
// Border: 1px outline (텍스트 색상과 동일)
// Border-radius: 100px (pill)
// Padding: 0 4px

// 상태별 색상
type TagColor = 'green' | 'red' | 'blue' | 'gray' | 'orange'
```

| 상태 | 텍스트 | 색상 | Border |
|------|--------|------|--------|
| 완료 | 완료 | `#41B22C` (Green/500) | `#41B22C` |
| 진행중 | 진행중 | `#2A6DFC` (DeepBlue/500) | `#2A6DFC` |
| 대기 | 대기 | `#D0D5DD` (Gray/main) | `#D0D5DD` |
| 취소 | 취소 | `#D61D22` (Red/500) | `#D61D22` |
| 보류 | 보류 | `#F98E02` (Orange/500) | `#F98E02` |

```tsx
// Tailwind 패턴
<span className="
  inline-flex items-center
  h-4 px-1 rounded-full
  border text-[12px] font-normal
  border-[#41B22C] text-[#41B22C]   {/* 완료 */}
">
  완료
</span>

// Tag 컴포넌트
interface TagProps {
  label: string
  color: 'green' | 'blue' | 'gray' | 'red' | 'orange'
}

const colorMap = {
  green:  { text: '#41B22C', border: '#41B22C' },
  blue:   { text: '#2A6DFC', border: '#2A6DFC' },
  gray:   { text: '#D0D5DD', border: '#D0D5DD' },
  red:    { text: '#D61D22', border: '#D61D22' },
  orange: { text: '#F98E02', border: '#F98E02' },
}
```

---

## 6. 모달 (Modal)

### 6-1. 기본 구조

```tsx
// PMS 모달은 MUSKA와 달리 헤더가 흰색 배경 (dark 헤더 없음)
// 구조:
// ┌─ 헤더: 타이틀(좌) + X버튼(우) ─────────┐
// │  바디: 검색 인풋 + 리스트 영역           │
// └─ 푸터: 취소 버튼 + 등록 버튼 ──────────┘

// 규격
// Width: hug (콘텐츠 기준, 약 348px~)
// Border-radius: 8px
// Background: #FFFFFF
// 오버레이: rgba(0,0,0,0.4) 배경

// 헤더
// Padding: 20px 24px
// Title: H4~H5급 / font-weight 700 / color #242E40
// X버튼: 24px 아이콘 / color #667085

// 바디
// Padding: 0 24px
// 검색 Input: w-full / 좌측 검색 아이콘 + 우측 검색 버튼(filled navy)

// 리스트 아이템
// Height: 40px / Width: fill
// Padding: 10px 16px
// 구분: 팀명(헤더) + 멤버(들여쓰기)
// hover: background #F7F9FC

// 푸터
// Padding: 16px 24px
// 버튼: 취소(grayline) + 등록(filled navy #070A38)
// 버튼 Gap: 8px
```

### 6-2. 모달 타입

```tsx
// 타입 A: 단일 선택 (Sub PM 등록)
// 선택 행: border-left 2px solid #036DB7 + bg #EBF4FB
// 미선택 행: border-left 없음

// 타입 B: 다중 선택 (담당자 등록)
// 각 행 우측에 Checkbox
// 선택: Checkbox checked + bg #F7F9FC
// 스크롤바: 우측 세로 스크롤바 표시

// Tailwind 패턴
// 모달 컨테이너
<div className="
  fixed inset-0 z-50
  flex items-center justify-center
  bg-black/40
">
  <div className="
    bg-white rounded-[8px]
    min-w-[348px] max-h-[80vh]
    flex flex-col
    shadow-xl
  ">
    {/* 헤더 */}
    <div className="flex items-center justify-between px-6 py-5">
      <h2 className="text-[18px] font-bold text-[#242E40]">Sub PM 등록</h2>
      <button className="text-[#667085] hover:text-[#242E40]">✕</button>
    </div>

    {/* 바디 */}
    <div className="px-6 flex-1 overflow-y-auto">
      {/* 검색 인풋 */}
      <div className="flex gap-2 mb-4">
        <input className="flex-1 h-10 px-3 border border-[#D0D5DD] rounded-[4px] text-[14px]
          placeholder:text-[#D0D5DD]" placeholder="이름을 입력해주세요." />
        <button className="h-10 px-4 bg-[#070A38] text-white text-[14px] rounded-[4px]">검색</button>
      </div>

      {/* 팀 그룹 */}
      <div className="text-[12px] font-semibold text-[#667085] mb-1">PM 팀</div>

      {/* 단일선택 아이템 */}
      <div className="h-10 px-4 flex items-center text-[14px] text-[#242E40]
        border-l-2 border-[#036DB7] bg-[#EBF4FB] cursor-pointer">
        옥준형
      </div>

      {/* 다중선택 아이템 */}
      <div className="h-10 px-4 flex items-center justify-between text-[14px] text-[#242E40]
        hover:bg-[#F7F9FC] cursor-pointer">
        강병철
        <input type="checkbox" className="accent-[#036DB7]" />
      </div>
    </div>

    {/* 푸터 */}
    <div className="flex justify-end gap-2 px-6 py-4">
      <button className="h-10 px-6 border border-[#D0D5DD] rounded-[4px]
        text-[14px] text-[#242E40] hover:bg-[#F7F9FC]">취소</button>
      <button className="h-10 px-6 bg-[#070A38] text-white text-[14px]
        rounded-[4px] hover:opacity-90">등록</button>
    </div>
  </div>
</div>
```

---

## 7. 네비게이션

### 7-1. 상단 메뉴바 (상단 메뉴바)

```tsx
// Width: 1920px (full) / Height: 80px
// Background: #FFFFFF
// Border: bottom 1px #D9E1E5 (Gray/light)

// 구조: [musma 로고] [Breadcrumb] ... [유저정보 + 로그아웃]
// Breadcrumb: 홈 > GEN 2.0 > Dashboard
// 우측: SW사업그룹 / PMS / 홍길동 주임 / 로그아웃 버튼

<header className="w-full h-20 bg-white border-b border-[#D9E1E5] flex items-center px-6">
  {/* 로고 */}
  <img src="/musma-logo.png" className="h-8 mr-8" />

  {/* Breadcrumb */}
  <nav className="flex items-center gap-1 text-[13px] text-[#667085] flex-1">
    <HomeIcon size={14} />
    <span>›</span>
    <span>GEN 2.0</span>
    <span>›</span>
    <span className="text-[#242E40] font-semibold">Dashboard</span>
  </nav>

  {/* 유저 정보 */}
  <div className="flex items-center gap-3 text-[13px] text-[#667085]">
    <span>SW사업그룹 / PMS</span>
    <span className="font-semibold text-[#242E40]">홍길동 주임</span>
    <button className="text-[#D61D22] text-[12px]">로그아웃</button>
  </div>
</header>
```

---

### 7-2. 왼쪽 사이드바 (왼쪽 메뉴바)

```tsx
// 사이드바 컨테이너
// Width: 224px / Height: full
// Background: #FFFFFF / Border right: 1px #D9E1E5

// 상단: musma 로고 + 접기 버튼 (토글)

// 메뉴 아이템 (.List 컴포넌트)
// Height: 46px / Padding: 10px 16px / Gap: 8px / Radius: 4px
// Border left: 1px (활성 상태에만 표시)

// 상태별 스타일
// 기본: bg transparent / text #667085
// hover: bg #F7F9FC
// 활성(selected): bg #F7F9FC / border-left 2px solid #036DB7 / text #242E40 font-semibold
// 서브메뉴 열림: 하위 아이템 들여쓰기 (padding-left 32px)

// 메뉴 구조 예시
// ├ 프로젝트 관리 (접기/펼치기)
// │  ├ GEN 2.0 (서브메뉴)
// │  │  ├ Dashboard ← 현재 활성
// │  │  ├ WBS
// │  │  └ History
// │  ├ Remote
// │  └ Project
// └ 업무일지

<aside className="w-56 h-full bg-white border-r border-[#D9E1E5] flex flex-col">
  {/* 로고 영역 */}
  <div className="h-16 flex items-center justify-between px-4 border-b border-[#D9E1E5]">
    <img src="/musma-logo.png" className="h-7" />
    <button className="text-[#667085]"><PanelLeftIcon size={16} /></button>
  </div>

  {/* 메뉴 목록 */}
  <nav className="flex-1 overflow-y-auto py-2">
    {/* 활성 메뉴 아이템 */}
    <div className="
      h-[46px] flex items-center gap-2 px-4
      border-l-2 border-[#036DB7]
      bg-[#F7F9FC]
      text-[14px] font-semibold text-[#242E40]
      cursor-pointer
    ">
      <GridIcon size={16} />
      프로젝트 관리
    </div>

    {/* 기본 메뉴 아이템 */}
    <div className="
      h-[46px] flex items-center gap-2 px-4
      text-[14px] text-[#667085]
      hover:bg-[#F7F9FC] cursor-pointer
    ">
      <FileIcon size={16} />
      업무일지
    </div>

    {/* 서브메뉴 아이템 */}
    <div className="
      h-10 flex items-center
      pl-8 pr-4
      text-[13px] text-[#667085]
      hover:bg-[#F7F9FC] cursor-pointer
    ">
      Dashboard
    </div>
  </nav>
</aside>
```

---

### 7-3. Tab

```tsx
// 타입 A: 단일 탭 (닫기 버튼 있음)
// Height: 32px / Padding: 8px 12px
// 활성 탭: bg white / border bottom 없음 / text #242E40 font-semibold
// 닫기(×): 우측 아이콘

// 타입 B: 다중 탭바 (브라우저 탭 스타일)
// Height: 32px / 탭들이 가로 나열
// 구분선: 1px #D9E1E5

<div className="flex border-b border-[#D9E1E5]">
  <div className="flex items-center gap-2 h-8 px-3
    border-b-2 border-[#036DB7]
    text-[13px] font-semibold text-[#242E40]">
    프로젝트 관리
    <button className="text-[#667085] text-xs">×</button>
  </div>
  <div className="flex items-center gap-2 h-8 px-3
    text-[13px] text-[#667085] hover:bg-[#F7F9FC]">
    프로젝트 관리
    <button className="text-[#667085] text-xs">×</button>
  </div>
</div>
```

---

### 7-4. Toast

```tsx
// 저장 성공 등 피드백 메시지
// Background: #41B22C (Green/500)
// Text: #FFFFFF / 14px
// 좌측: 체크 아이콘
// 우측: × 닫기 버튼
// Radius: 4px / Padding: 12px 16px
// Width: 약 280px / 화면 하단 중앙 또는 우측 하단 고정

<div className="
  fixed bottom-6 right-6 z-50
  flex items-center gap-2
  bg-[#41B22C] text-white
  px-4 py-3 rounded-[4px]
  text-[14px]
  shadow-lg
">
  <CheckIcon size={16} />
  <span>저장되었습니다.</span>
  <button className="ml-2 text-white opacity-70 hover:opacity-100">×</button>
</div>
```

---

## 8. 아이콘 시스템

### 8-1. 아이콘 라이브러리

musma PMS 디자인 시스템은 **Tabler Icons** 를 사용합니다.
- 공식 사이트: https://tabler-icons.io
- Figma 디자인 가이드에서도 동일 라이브러리 참조

> **Claude Code 지시사항:** 프로젝트 초기 세팅 시 아래 명령어를 자동으로 실행하세요.

```bash
npm install @tabler/icons-react
```

```tsx
import {
  IconSearch,
  IconPlus,
  IconX,
  IconChevronDown,
  IconChevronRight,
  IconHome,
  IconUser,
  IconSettings,
  IconLogout,
  IconEdit,
  IconTrash,
  IconCheck,
  IconAlertCircle,
  IconFile,
  IconUpload,
  IconCalendar,
} from '@tabler/icons-react'

// 기본 사용
<IconSearch size={16} color="#667085" />

// 버튼 내 아이콘
<button className="flex items-center gap-2 ...">
  <IconPlus size={14} />
  추가
</button>
```

---

### 8-2. 사이즈 스케일

| Token | Size | 용도 |
|-------|------|------|
| xxs   | 10px | 아주 작은 인라인 아이콘 |
| xs    | 12px | 캡션, 태그 내 아이콘 |
| sm    | 14px | 버튼 내 아이콘, 인풋 아이콘 |
| md    | 16px | 기본 아이콘 (most common) |
| lg    | 20px | 메뉴 아이콘, 강조 아이콘 |
| xl    | 24px | 헤더, 모달 닫기 버튼 |

---

### 8-3. 커스텀 아이콘 (musma 전용)

Tabler Icons에 없는 커스텀 아이콘은 Figma에서 SVG로 내보내 컴포넌트화합니다.

```
Figma에서 아이콘 선택
→ 우클릭 → Copy as → Copy as SVG
→ /components/icons/[IconName].tsx 에 붙여넣기
```

```tsx
// components/icons/CustomIcon.tsx
interface IconProps {
  size?: number
  color?: string
  className?: string
}

export const CustomIcon = ({
  size = 16,
  color = 'currentColor',
  className
}: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {/* Figma에서 복사한 path */}
    <path d="M..." fill={color} />
  </svg>
)
```

```
/components/icons/
  ├── CustomIcon.tsx
  └── index.ts          ← export { CustomIcon } from './CustomIcon'
```

---

### 8-4. 주요 아이콘 사용 맵

| 위치 | 아이콘 | Tabler 컴포넌트 |
|------|--------|----------------|
| 검색 인풋 | 돋보기 | `IconSearch` |
| 모달 닫기 | X | `IconX` |
| 메뉴 펼치기 | 화살표 아래 | `IconChevronDown` |
| 메뉴 이동 | 화살표 오른쪽 | `IconChevronRight` |
| 홈/대시보드 | 집 | `IconHome` |
| 유저 | 사람 | `IconUser` |
| 로그아웃 | 나가기 | `IconLogout` |
| 파일 | 문서 | `IconFile` |
| 업로드 | 올리기 | `IconUpload` |
| 달력 | 캘린더 | `IconCalendar` |
| 수정 | 연필 | `IconEdit` |
| 삭제 | 휴지통 | `IconTrash` |
| 성공/완료 | 체크 | `IconCheck` |
| 경고 | 느낌표 원 | `IconAlertCircle` |

---

## 9. Tailwind Config 전체

```ts
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Noto Sans', 'Pretendard', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#036DB7',
          hover:   '#02549D',
          pressed: '#013F83',
          light:   '#ECFCFF',
        },
        deepBlue: {
          DEFAULT: '#2A6DFC',
        },
        navy:    '#070A38',
        danger:  '#D61D21',
        success: '#40B22C',
        warning: '#F98E02',
      },
      borderRadius: {
        btn:   '6px',
        input: '4px',
        modal: '8px',
        card:  '8px',
      },
      // fontSize는 위 타이포그래피 섹션 참조
    },
  },
  plugins: [],
}
export default config
```
