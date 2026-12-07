# poketry-web

포켓몬 레전드 Z-A 엔트리의 타입 약점을 찾고 보완할 포켓몬을 추천하는 화면. https://poketry.tyange.com

분석은 [tyange-cms-api](https://github.com/tyange-labs/tyange-cms-api)의 poketry API가 한다
(`GET /poketry/pokedex`, `GET /poketry/evolutions`, `POST /poketry/analyze`). 이 저장소는 정적 화면만 있다.

## 개발

```sh
bun install
bun run dev        # http://localhost:5173, 기본 API는 운영(https://tyange.com/api/cms)
VITE_API_BASE=http://localhost:18083 bun run dev   # 로컬 cms-api에 붙이기
bun run test
bun run build
```

로컬 cms-api는 그 저장소에서 `MCP_LOCAL_PORT=18083 scripts/mcp-local.sh serve`로 띄운다(poketry API는 인증이 없다).
cms-api CORS가 `http://localhost:5173`을 허용하므로 Vite 기본 포트를 쓴다.

## 배포

`main`에 푸시하면 GitHub Actions가 테스트·빌드 후 `dist/`를 서버의 `/home/ubuntu/poketry-web`에 SCP로 올린다.
PR에서는 빌드만 한다. nginx가 그 폴더를 `poketry.tyange.com`으로 정적 제공한다.

- secrets: org 시크릿 `HOST`, `USERNAME`, `SSH_PRIVATE_KEY`(tyange-labs 저장소들이 같이 쓴다)
- vars(선택): `API_BASE`, `DEPLOY_PATH`

## 이미지

스프라이트는 [PokeAPI/sprites](https://github.com/PokeAPI/sprites)의 `sprites/pokemon/{id}.png`를 바로 불러온다.
poketry의 `id`가 PokeAPI pokemon id라 그대로 쓴다. 그림이 없는 폼(예: 10301 메가지가르데)은 같은 종(`species_id`) 그림으로 대신한다.
비상업 개인 도구다.
