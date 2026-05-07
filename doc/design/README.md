# 밥묵자 (mukja) — Claude Code 핸드오프 패키지

이 폴더에 포함된 자료를 Claude Code 작업 폴더의 `docs/design/` 에 그대로 넣고 다음과 같이 지시하세요:

> docs/design/MUKJA_CLAUDE_CODE_HANDOFF.md 와 docs/design/design-reference.html 을 참고해서
> Phase 1 (사용자 핵심 기능)부터 구현해주세요.
> 디자인 토큰(색상/사이즈/라디우스)은 핸드오프 문서 5장과 design-reference.html 의 :root CSS 변수를 정확히 따르고,
> 화면 구조는 design-reference.html 의 PC / Mobile / 로그인 뷰를 그대로 재현해주세요.

---

## 📁 포함 파일

| 파일 | 설명 |
|---|---|
| `MUKJA_CLAUDE_CODE_HANDOFF.md` | 정책/DB/API/디자인 토큰 모두 담긴 핸드오프 문서 (v1.0) |
| `planning.md` | 의사결정 히스토리 |
| `design-reference.html` | **단일 파일 인터랙티브 디자인 레퍼런스** — 브라우저로 열면 PC/Mobile/로그인 토글로 모든 화면 확인 가능 |

---

## 🎨 design-reference.html 사용법

브라우저에서 열고 우측 상단 토글로:
- **PC** : 1440 폭 기준 사이드바 + 신청/사용 내역/알람 페이지
- **Mobile** : 375 폭 기준 헤더 + 하단 탭바
- **로그인** : mmm SSO 진입 화면

확인 가능한 인터랙션:
- 캘린더 셀 클릭 / 더블클릭 → 디테일 패널 + 신청 확인 모달
- 신청하기 → 토스트 + 캘린더 상태 전환
- 알람 토글 → 자동저장 토스트
- 모바일 하단 탭 → 신청 / 사용 내역 / 알람 전환

---

## 🛠️ 권장 구현 순서 (Phase 별)

핸드오프 문서 13장 참고. 요약하면:

1. **Phase 0** : Next.js 14 + Tailwind + Prisma 셋업, 디자인 토큰 적용, 공통 레이아웃
2. **Phase 1** : 메인(/) 신청 페이지 + 쿠폰 + 캘린더 + 신청 API
3. **Phase 2** : 사용 내역(/usage) + 알람(/alarm) 페이지
4. **Phase 3** : Cron (쿠폰 발급 / 자동취소 / SMS / 알람)
5. **Phase 4** : 관리자 페이지

---

**작성일**: 2026-05-06  
**작성자**: 신성일 (Sunhill) / Claude 협업  
