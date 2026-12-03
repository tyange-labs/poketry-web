# 애니메이션 정본

poketry-web의 모든 움직임은 이 문서의 원칙과 `src/motion.ts`의 값으로 만든다. 새 움직임을 넣거나 고칠 때 먼저 여기를 읽고,
여기에 없는 새 패턴을 쓰게 되면 **같은 변경에서 이 문서와 `motion.ts`에 올린다**(숫자를 컴포넌트에 직접 쓰지 않는다).
라이브러리는 `motion-v`(Framer Motion의 Vue판)이고 `App.vue`의 `MotionConfig reduced-motion="user"`가 움직임 줄이기를 처리한다.

## 1. 값은 `motion.ts`에서만 고른다

| 이름 | 용도 |
| --- | --- |
| `SPRING.tap` | 누르는 반응(`while-tap`), 작은 버튼. 빠르고 거의 안 튄다 |
| `SPRING.swap` | 글자·숫자가 위아래로 밀려 바뀔 때, 옆에서 미끄러져 들어오고 나갈 때 |
| `SPRING.list` | 목록 항목이 나타나고 자리를 옮길 때(`layout`) |
| `SPRING.sheet` | 시트·펼침 상자처럼 큰 덩어리 |
| `SPRING.bounce` | 체크·`+` 같은 작은 요소가 통통 튀며 나타날 때 |
| `EASE_OUT`, `fold(cap)`, `FOLD_TRANSITION` | 높이를 여닫는 상자(`Fold.vue`) |
| `CROSSFADE` | 뼈대 ↔ 내용 교차 페이드(나가는 쪽·들어오는 쪽에 같은 값) |
| `POP`, `stagger(i, step, cap)` | 항목이 차례로 나타날 때의 스프링과 지연 |
| `prefersReducedMotion()`, `smoothScrollTo(top)` | 모션 라이브러리 밖의 움직임(스크롤·비행) |

스프링을 `{ type: "spring", stiffness: …, damping: … }`로 직접 쓰지 않는다. 필요한 느낌이 프리셋에 없으면 프리셋을 늘린다.

## 2. 원칙

1. **겹치지 않는다.** 나가는 움직임이 끝난 뒤에 들어오는 움직임이 시작된다(`AnimatePresence mode="wait"`). 목록을 통째로 바꿀 때
   (예: 정렬 토글) 이전 줄이 사라지고 새 줄이 `stagger`로 위에서부터 차례로 나타난다. 같은 줄이 동시에 두 곳에 보이면 UI가 깨져 보인다.
2. **긴 목록은 컨테이너 하나만 움직인다.** 항목마다 높이를 따로 움직이지 않는다. 항목은 투명도·이동만 하고, `stagger`에는
   상한(`cap`)을 둬서 목록이 길어도 총 시간이 늘지 않는다.
3. **높이는 "보이는 만큼"만 움직인다.** 3000px짜리 목록을 0.4초에 늘리면 화면 안에서는 한 프레임에 끝나 툭 튀어나온다.
   `Fold`는 `max-height`를 `cap`(화면에 보이는 대략의 높이)까지만 열고, 끝나면 제한을 푼다(`transitionEnd`).
4. **`overflow: hidden`은 움직이는 동안만.** 항상 가리면 알약 테두리·배지가 잘리고 `position: sticky`가 갇힌다. `fold()`가 끝나면 `visible`로 되돌린다.
5. **닫을 때는 먼저 스크롤하고 나서 접는다.** 문서가 줄어들 때 진행 중인 smooth 스크롤이 끊긴다. 긴 목록의 접기는 지금은 쓰지 않고(펼치면 그대로 두고
   `ScrollTopButton`으로 맨 위로 간다), 다시 접는 UI가 필요하면 "블록 맨 위로 스크롤 → 끝나기를 기다림 → 접기" 순서를 지킨다.
6. **`popLayout`은 목록 항목 교체에만.** 접기·펼치기에 쓰면 사라지는 항목이 겹쳐 잔상이 생긴다.
7. **처음 그릴 때는 움직이지 않는다**(`:initial="false"`). 사용자의 동작이 일으킨 변화만 움직인다.
8. **움직임 줄이기를 지킨다.** 모션 컴포넌트는 `MotionConfig`가, 스크롤·비행은 `smoothScrollTo`·`prefersReducedMotion`이 처리한다. `window.scrollTo({behavior})`를 직접 쓰지 않는다.

## 3. 기다림은 움직임으로 숨기고, 숨길 수 없으면 보여 준다

서버 결과를 기다리는 순서 바꾸기·교체 같은 동작은 다음 순서로 다룬다.

1. **미리 받아 둔다.** 결과가 오면 사용자가 다음에 누를 만한 것(반대 정렬)을 `analysisCache.prefetch`로 받아 둔다. 같은 요청은 한 번만 보낸다
   (진행 중인 요청도 공유, 실패는 캐시하지 않음, 24개까지). 이 경우 토글은 서버를 기다리지 않는다(실측 약 0.2초 = 나가는 움직임 0.12초 + 그리기).
2. **그래도 기다려야 하면 뼈대를 보여 준다.** 눌렀다는 반응이 바로 보이도록 줄은 곧바로 사라지고, 같은 높이의 `SkeletonRows`가 결과가 올 때까지 깜빡인다.
   스피너보다 뼈대를 쓴다(자리가 튀지 않는다). 순서만 바뀔 때는 화면 전체를 흐리지 않는다(팀이 바뀔 때만 흐림).
3. 결과가 요청한 것과 다르면(`sortLoading`) 화면의 줄은 새 결과가 도착해야 움직인다. 버튼 표시는 바로 바뀌고 줄은 `shownSort` 기준으로 그린다.

### 첫 로딩
화면이 요소별로 뚝뚝 끊겨 나타나지 않게, **틀을 먼저 깔고 한 번에 바꾼다.**
- 도감을 받는 동안: `PageSkeleton`(홈은 엔트리 6칸 + 버튼 + 방어 표, 보완 화면은 뒤로 링크 + 아바타 + 카드)을 실제와 같은 배치·높이로 둔다.
- 도감은 왔고 분석 결과를 기다리는 동안: 엔트리는 그대로 보여 주고 방어 표 자리에만 `AnalysisSkeleton`을 둔다.
- 뼈대는 `.skeleton`(옅은 띠가 흐르는 shimmer, `style.css`)을 쓴다. 움직임 줄이기에서는 가만히 둔다.
- **뼈대 ↔ 내용은 겹쳐서 교차 페이드한다(`AnimatePresence mode="popLayout"` + `CROSSFADE`, 0.28초).** 먼저 사라지고 나서 나타나게(`mode="wait"`) 하면
  그 사이에 둘 다 안 보이는 순간이 생겨 깜빡인다(실측: 뼈대 1→0, 내용 0→1이 동시에 진행되어 합이 늘 1 안팎이어야 한다).
  불투명도는 이 교차 페이드 한 곳에서만 움직이고, 안의 블록은 `components/Reveal.vue`로 **위치(y)만** 위에서부터 차례로 떠올라 자리를 잡는다(`stagger`, 상한 있음).
  블록마다 불투명도를 따로 늦게 켜면 뼈대가 이미 사라진 뒤에도 내용이 안 보이는 구간이 생긴다.
- 카드 목록(엔트리)은 첫 화면을 열 때만 카드가 왼쪽 위부터 차례로 위치만 떠오른다(`TeamGrid`의 `first`, 불투명도는 교차 페이드가 맡는다). 이후에 들어오는 카드는 기존 연출(날아와 채움)을 쓴다.
  `AnimatePresence`에 `:initial="false"`를 주면 자식의 `initial`이 통째로 무시되니, 첫 등장 연출이 필요한 목록에는 주지 않는다.
- 불투명도를 CSS 클래스(`opacity-50`)로 주는 요소를 같은 요소에서 motion의 `opacity`로 움직이지 않는다(인라인 값이 클래스를 덮는다). 겉은 motion, 안쪽은 클래스로 나눈다.
- 새 화면을 만들 때도 같은 원칙: 뼈대의 높이·간격을 실제 화면과 맞춘다(자리가 튀지 않게).

## 4. 만든 패턴과 위치

- **펼침 상자**: `components/Fold.vue` + `motion.ts`의 `fold`. 항목은 안쪽에서 `POP` + `stagger`.
- **정렬 전환**: `components/DefenseTable.vue` — `mode="wait"` 바깥 상자(0.12초 페이드) + 안쪽 줄 `stagger`. 처음 한 번은 움직이지 않는다(`swapped`).
- **뼈대**: `components/SkeletonRows.vue`(줄), `AnalysisSkeleton.vue`(방어 표), `PageSkeleton.vue`(첫 화면). **등장**: `components/Reveal.vue`.
- **맨 위로**: `components/ScrollTopButton.vue` — 하단 바 위에 `sticky bottom-28`로 떠 있는 작은 둥근 버튼. 긴 화면 하나당 하나만 둔다. 맨 위 160px 안이 보이는 동안은 숨기고(자리는 유지), 넘어가면 페이드·스케일로 나타난다.
- **펼친 채로 시작하는 목록**: `WeakFixList`·`FixMemberBlock`·`FixOptionRow`의 `expanded` — 더 보기 버튼과 맨 위로 버튼을 없애고, 화면(`FixPage`)이 맨 위로 버튼을 한 번만 둔다.
- **엔트리로 포커스**: `useTeam.focusEntry` — 화면 밖일 때만 `smoothScrollTo`.
- **알약 → 엔트리 비행**: `flight.ts`·`FlightLayer.vue`·`addSequence.ts` — 도착점을 매 프레임 다시 읽어 스크롤을 따라간다.
- **꾹 눌러 진화 / 동그라미 펼침**: `holdEvolve.ts`, `MemberStack.vue`(누르고 있는 동안만 열린다).

## 5. 확인하는 법

- 로직(`analysisCache.ts`, `holdEvolve.ts`, `addSequence.ts`)은 vitest로 확인한다. 움직임 자체는 브라우저로 본다. 폰에서만 생기는 문제
  (터치·꾹 누르기·키보드)는 데스크톱 확인으로 대신하지 않는다.
- 첫 프레임에 멈칫하면 먼저 한 번에 그리는 항목 수와 `max-height` 구간 길이를 의심한다(`cap`, `stagger` 상한).
