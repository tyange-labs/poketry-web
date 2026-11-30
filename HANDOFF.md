# poketry-web 핸드오프 (2026-11-30)

다음 세션은 다른 환경에서 이 저장소를 받아 시작한다. 이 파일과 `CLAUDE.md`·`README.md`를 먼저 읽는다.
필요한 내용을 `CLAUDE.md`로 옮겼으면 이 파일은 지워도 된다.

경로·도구에 관한 설명(`~/_dev/…`, `ssh lightsail`, `~/.config/gh-personal`, 회사망 TLS 프록시)은 **사용자의 원래 맥 기준**이다.
새 환경에 그 설정이 없으면 사용자에게 물어본다.
- tyange-cms-api 저장소: `tyange-labs/tyange-cms-api`
- 이 저장소: `tyange-labs/poketry-web`

## 지금 상태

- 운영 주소는 https://poketry.tyange.com 이다. 정적 Vue 앱이 tyange-cms-api의 poketry API(`https://tyange.com/api/cms/poketry/*`)를 부른다.
- 아래 두 PR은 머지됐다(2026-11-30 05:52 UTC, cms-api가 먼저).
  - tyange-cms-api #9: `member_swaps` API
  - poketry-web #1: 팀원별·타입 조합별 교체 추천, 하단 고정 엔트리
- **배포 확인은 아직 하지 못했다.** 맨 먼저 아래 "배포 확인" 순서대로 확인한다.

## 배포 확인

1. gh는 개인 계정 설정으로 쓴다: `export GH_CONFIG_DIR=~/.config/gh-personal`. 기본 설정은 회사 계정이다.
2. (머지는 확인됨) PR 상태를 다시 보려면:
   - `gh pr view 9 -R tyange-labs/tyange-cms-api --json state,mergedAt`
   - `gh pr view 1 -R tyange-labs/poketry-web --json state,mergedAt`
3. 두 저장소 모두 master/main push로 배포가 돈다. 실행 결과는 `gh run list -R tyange-labs/<repo> -L 3`로 본다.
   - cms-api는 Rust 릴리스 빌드라 오래 걸린다.
   - 실패하면 `gh run view <id> --log-failed`로 원인을 본다.
4. 이 맥에서는 회사망 때문에 운영 https에 직접 붙지 못한다. 운영 확인은 서버 안에서 한다.
   - SSH는 1Password 승인이 필요하다. `communication with agent failed`가 나면 사용자에게 `! ssh lightsail 'echo ok'`를 한 번 실행해 달라고 한다.
   - 확인할 것:
     - `ssh lightsail "curl -sI https://poketry.tyange.com/"` → 200
     - 6마리 팀 analyze 응답에 `member_swaps`가 있는지:
       ```sh
       ssh lightsail "curl -s -X POST https://tyange.com/api/cms/poketry/analyze -H 'Content-Type: application/json' -d '{\"ids\":[154,447,...],\"limit\":3}'"
       ```
       (id 여섯 개는 도감 API에서 골라 넣는다)
     - 배포된 JS 번들에 새 문구(예: `내 엔트리`)가 들어 있는지

## 구조 요약

- 화면은 `App.vue` 하나다. 라우터와 상태 라이브러리는 없다. 팀은 주소 `?ids=…`(PokeAPI pokemon id)에 둔다.
- `App.vue`
  - 바꿀 때는 모두 `change(next, changedId)`를 거친다(추가·삭제·교체·비우기). 이 함수가 되돌리기 스택(최근 20개)과 직전 수치(`previous`)를 남긴다.
  - `undo()`가 되돌리기를 한다.
  - `stats`(약점 수·점수)는 analyze 응답으로 계산한다.
- 컴포넌트
  - `EntryBar.vue`: 화면 하단 고정 엔트리.
    - 슬롯 6칸, `약점 N개`(직전 대비 칩, 약점 타입 배지), `점수 S`(직전 대비 칩)를 보여 준다.
    - 바뀐 칸에는 초록 테두리를 친다.
    - 되돌리기·비우기 버튼이 있고, 응답을 기다리는 동안 "계산 중…"을 보인다.
    - × 를 누르면 그 포켓몬을 빼고, 포켓몬을 누르면 진화 계통 대화상자가 열린다.
    - 페이지 본문은 바에 가리지 않게 `pb-48`을 둔다.
  - `MemberSwapList.vue`: 6마리 팀의 교체 추천(`member_swaps`).
    - 팀원마다 타입 조합 3개를 보여 주고 "다른 타입 조합 N개 더 보기"로 나머지를 연다. 조합마다 포켓몬은 4마리까지 보이고 나머지는 "외 N마리"다.
    - "보완"(fills)·"새 약점"(opens) 배지를 단다.
    - 칩은 "리오르 → [그림] 벼리짱" 모양이다. 누르면 엔트리에서 그 팀원을 바꾼다.
  - `SlotPlanView.vue`: 5마리 이하일 때 빈자리 추천(`plan`). 처음엔 6마리를 보이고 "같은 타입 N마리 더 보기"로 나머지를 연다.
  - `WeaknessTable.vue`: 타입별 상성 표. 빨강(약한 정도)이 초록(견디는 정도)보다 큰 줄이 약점이다.
  - 그 밖: `PokemonPicker`, `MonCard`, `TypeBadge`, `PokeSprite`, `EvolutionDialog`/`EvolutionBranch`.
- 로직 모듈(`team.ts`·`evolution.ts`·`search.ts`·`sprite.ts`·`types.ts`)은 `src/logic.test.ts`(vitest, 8개)로 확인한다.

## API (tyange-cms-api `src/poketry_api.rs`)

- 세 엔드포인트 모두 인증이 없다. 응답은 `{ success, data, message }` 봉투에 담긴다.
- `GET /poketry/pokedex` → `{pokemon: [{id, species_id, name, types, capture_rate, …}]}`
- `GET /poketry/evolutions` → `{chains: [EvolutionNode]}`
  - 두 GET 모두 하루 캐시다.
  - `EvolutionNode`는 재귀 구조다: `{species_id, name, in_dex, evolves_to: [EvolutionNode]}`
- `POST /poketry/analyze`
  - 요청: `{ids | names, limit 1~50}`. 앱은 `ids`와 `limit: 50`을 보낸다.
  - 같은 id가 두 번 들어 있거나 빈 목록이면 400이다.
  - 응답 공통: `weakness`(`weak_weight`·`resist_weight`), `weak_spots`
  - 5마리 이하면 `plan` = `{slots: [{picks, covers, spot_increase_if_removed}], spot_count, score}`
  - 6마리면 `member_swaps` = `[{remove, options: [{types, pokemon, spot_count, score, fills, opens}]}]`, 그리고 `fixes`(하위 호환용이고 앱은 쓰지 않는다)
- 약점 판정은 `weak_weight > resist_weight`이다. 점수는 Σ(resist − weak)다.
  - 가중치: 2×→1, 4×→2, 0.5×→1, 0.25×→2, 무효→3
- **분석·추천 로직은 서버에만 둔다.** 응답 모양을 바꾸려면 cms-api에서 고치고 `src/api.ts` 타입도 같이 고친다.
- poketry 라이브러리(`tyange-cms-api/poketry/`)는 사용자가 Rust 학습용으로 직접 쓰는 코드다. 그곳에 로직을 더하지 않는다. 필요한 계산은 cms-api `src/poketry_api.rs` 층에서 한다.
- cms-api를 고치면 푸시 전에 로컬에서 `cargo test`를 돌린다. CI는 테스트를 하지 않는다.
  - `generate_token_test`는 `.env`가 없으면 늘 실패한다. master에서도 실패하니 무시한다.

## 로컬에서 화면 확인하기

1. cms-api 띄우기 (`~/_dev/tyange-cms-api`에서):
   ```sh
   MCP_LOCAL_DIR=<스크래치>/poketrytest MCP_LOCAL_PORT=18083 scripts/mcp-local.sh serve
   ```
2. 앱 띄우기 (`~/_dev/poketry-web`에서):
   ```sh
   VITE_API_BASE=http://localhost:18083 bunx vite --port 5173
   ```
   - cms-api CORS는 5173만 허용한다.
3. 화면은 Playwright로 확인한다.
   - 스크래치 폴더에 `bun add playwright-core`를 하고 `chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })`로 시스템 Chrome을 쓴다.
   - PC와 390px 모바일 둘 다 본다. 가로 넘침은 `document.documentElement.scrollWidth > innerWidth`로 확인한다.
   - Chrome을 CLI headless로 찍은 스크린샷은 쓰지 않는다. 가로 넘침과 "?" 그림이 실제로 없는데도 생긴 것처럼 나온다.
4. 확인에 쓴 팀: 메가니움, 리오르, 악비르, 전룡, 아쿠스타, 리자몽
   - 약점은 얼음·비행·페어리다.
   - 리오르 → 벼리짱으로 바꾸면 약점 3→0, 점수 13→27이 된다.
5. `bun add`가 `SELF_SIGNED_CERT_IN_CHAIN`으로 실패하면 회사망 TLS 프록시 때문이다. 키체인 루트를 PEM으로 뽑아 `NODE_EXTRA_CA_CERTS=<pem>`으로 넘긴다.

## 작업 규칙 (사용자 지시)

- 응답은 한글로 한다. 화면 문구는 "구멍"이 아니라 **"약점"**, "메움"이 아니라 **"보완"**이라고 쓴다.
- 브랜치를 따서 PR을 연다. **PR 머지는 사용자가 한다.** 직접 머지하지 않는다.
  - 머지된 PR의 브랜치에 푸시하지 않는다. 푸시 전에 PR 상태를 확인한다.
- `.DS_Store`는 커밋하지 않는다. 저장소에 Python을 두지 않는다.
- 사용자 이메일이나 개인정보를 외부 요청에 넣지 않는다.
- 배포 구성
  - 서버 nginx는 `/etc/nginx/sites-available/poketry.tyange.com`이다.
    - `try_files $uri /index.html`이고 `index.html`은 `no-cache`다.
    - `/assets/`는 1년 immutable 캐시다.
    - 172.26.12.137:443에서 받고 인증서는 letsencrypt다.
  - 배포 키는 서버 `authorized_keys`에 "poketry-web deploy"로 들어 있고, 저장소 secrets로 쓴다.

## 다음에 해 볼 만한 것 (아직 정하지 않음)

- 상성 표 제목을 더 알기 쉽게 바꾸기
- 응답이 오기 전에 약점·점수를 미리 보여 주기. 다만 서버만 계산한다는 원칙과 부딪치니 사용자와 먼저 정해야 한다.
- 5마리 이하 빈자리 추천에도 "누르면 엔트리에 추가"와 그 결과 미리보기 붙이기
- 팀 저장·공유. 지금은 주소 `?ids=`가 곧 공유 링크다.
