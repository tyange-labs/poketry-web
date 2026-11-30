# poketry-web

poketry(타입 상성 분석, tyange-cms-api 워크스페이스 멤버)의 GUI. Vite 8 + Vue 3.5 + TypeScript + Tailwind 4, bun.
라우터·상태 라이브러리 없이 한 화면(`App.vue`)이고, 팀은 주소 `?ids=6,282,…`(PokeAPI pokemon id)에 둔다.

- API는 tyange-cms-api `src/poketry_api.rs`. 응답 모양을 바꾸면 `src/api.ts` 타입도 같이 고친다.
  분석·추천 로직은 서버에만 둔다(이 저장소는 표시만). 나중에 WASM으로 옮기면 `src/api.ts`의 함수만 바꾸면 된다.
- 로직(`team.ts`·`evolution.ts`·`search.ts`·`sprite.ts`)은 `src/logic.test.ts`(vitest)로 확인한다. 화면 확인은 로컬 cms-api +
  `VITE_API_BASE`로 띄우고 브라우저로 본다(README).
- 회사망 TLS 검사 프록시 때문에 `bun add`가 `SELF_SIGNED_CERT_IN_CHAIN`으로 실패하면 키체인 루트를 PEM으로 뽑아
  `NODE_EXTRA_CA_CERTS`로 넘긴다(tyange-blog CLAUDE.md와 같은 방법).
- 배포: `main` 푸시 → GitHub Actions → `/home/ubuntu/poketry-web`(nginx 정적, SPA 폴백 `index.html`). PR은 빌드만.
