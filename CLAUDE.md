# poketry-web

poketry(타입 상성 분석, tyange-cms-api 워크스페이스 멤버)의 GUI. Vite 8 + Vue 3.5 + TypeScript + Tailwind 4, bun.
화면은 다섯이다 — 메인(`/`, `pages/HomePage.vue`), 약점 보완 추천(`/fix/:type`, `pages/FixPage.vue`, 메인의 타입별 방어 줄 `›`로 들어간다), 저장한 엔트리 목록(`/teams`, `SavedPage.vue`), 저장한 엔트리 비교(`/teams/compare?s=id,id`, `ComparePage.vue`), 상성 치트시트(`/teams/cheat?s=id`, `CheatPage.vue` — 상대 타입별로 내보낼 팀원을 `cheat.ts`가 고르고 `cheatImage.ts`가 캔버스 이미지 한 장으로 그려 저장·공유한다).
저장한 엔트리는 서버 없이 localStorage(`poketry.saved`, `savedTeams.ts`, 최대 10개)에만 둔다. 비교는 각 엔트리를 `analyze`로 따로 분석해서 `compare.ts`가 센다.
`vue-router`(history 모드, nginx SPA 폴백 필요)를 쓰고, 팀은 어느 화면에서든 주소 `?ids=6,282,…`(PokeAPI pokemon id)에 둔다.
엔트리·분석 결과·되돌리기/다시 실행은 화면 밖 `src/useTeam.ts` 한 곳에 있다(두 화면이 같이 쓴다). 되돌리기 기록은 VueUse `useManualRefHistory`(`teamHistory.ts`).
아이콘은 `@lucide/vue`(쓰는 것만 import).

- API는 tyange-cms-api `src/poketry_api.rs`. 응답 모양을 바꾸면 `src/api.ts` 타입도 같이 고친다.
  타입별 방어 줄의 순서(약한 순·강한 순)도 서버가 정한다 — 요청의 `sort`(`weak`|`strong`)를 `analyze`에 실어 보낸다.
  분석·추천 로직은 서버에만 둔다(이 저장소는 표시만). 나중에 WASM으로 옮기면 `src/api.ts`의 함수만 바꾸면 된다.
- 로직(`team.ts`·`evolution.ts`·`search.ts`·`sprite.ts`)은 `src/logic.test.ts`(vitest)로 확인한다. 화면 확인은 로컬 cms-api +
  `VITE_API_BASE`로 띄우고 브라우저로 본다(README).
- 회사망 TLS 검사 프록시 때문에 `bun add`가 `SELF_SIGNED_CERT_IN_CHAIN`으로 실패하면 키체인 루트를 PEM으로 뽑아
  `NODE_EXTRA_CA_CERTS`로 넘긴다(tyange-blog CLAUDE.md와 같은 방법).
- 배포: `main` 푸시 → GitHub Actions → `/home/ubuntu/poketry-web`(nginx 정적, SPA 폴백 `index.html`). PR은 빌드만.
- 애니메이션은 `docs/animation.md`가 정본이다(스프링 프리셋·겹치지 않기·기다림 처리). 값은 `src/motion.ts`에서만 고르고, 새 패턴은 그 문서에 같이 올린다.
