// 모든 움직임의 공통 값(정본 설명은 docs/animation.md).
// 원칙: 긴 목록은 "컨테이너 하나"의 높이만 움직이고, 안의 항목은 투명도·이동만 조금씩 늦게 시작한다.
// (항목마다 높이를 따로 움직이면 아래가 줄마다 흔들려 어색하다.)

/** 빠르게 시작해서 천천히 잦아드는 곡선(ease-out-expo 계열). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * 열린 높이 만큼이 아니라 "화면에 보이는 만큼(cap)"만 움직인다.
 * 3000px짜리 목록을 0.4초에 늘리면 화면 안에서는 한 프레임에 끝나 버려서 툭 튀어나온 것처럼 보인다.
 * 그래서 max-height를 cap까지만 천천히 열고, 끝나면 제한을 푼다(그 아래는 어차피 화면 밖).
 * 움직이는 동안만 overflow를 가린다. 항상 가리면 알약 테두리·진화 배지가 잘리고 sticky가 갇힌다.
 */
export const fold = (cap: number) => ({
  hidden: { maxHeight: 0, opacity: 0, overflow: "hidden" },
  shown: { maxHeight: cap, opacity: 1, overflow: "hidden", transitionEnd: { maxHeight: "none", overflow: "visible" } },
  // 닫을 때는 cap에서 시작해(밖은 잘라 두고) 0으로 줄인다.
  leave: { maxHeight: [cap, 0], opacity: 0, overflow: "hidden" },
});

export const FOLD_TRANSITION = {
  maxHeight: { duration: 0.5, ease: [0.32, 0.72, 0, 1] },
  opacity: { duration: 0.28, ease: "easeOut" },
} as const;

/**
 * 스프링 프리셋. 화면의 모든 스프링은 여기서 고른다(숫자를 직접 쓰지 않는다).
 * - tap: 눌렀을 때 줄었다 돌아오는 반응. 빠르고 거의 튀지 않는다.
 * - swap: 글자·숫자가 위아래로 밀려 바뀔 때, 가로로 미끄러져 들어오고 나갈 때.
 * - list: 목록 항목이 나타나고 자리를 옮길 때(layout).
 * - sheet: 시트·펼침 상자처럼 덩어리가 크게 움직일 때. 느리고 단단하다.
 * - bounce: 체크·+ 같은 작은 요소가 통통 튀며 나타날 때.
 */
export const SPRING = {
  tap: { type: "spring", stiffness: 600, damping: 30 },
  swap: { type: "spring", stiffness: 500, damping: 32 },
  list: { type: "spring", stiffness: 420, damping: 34 },
  sheet: { type: "spring", stiffness: 380, damping: 38 },
  bounce: { type: "spring", stiffness: 600, damping: 22 },
} as const;

/** 뼈대 ↔ 내용 교차 페이드. 나가는 쪽과 들어오는 쪽이 같은 시간 동안 겹쳐서 둘 다 안 보이는 순간(깜빡임)이 없다. */
export const CROSSFADE = { duration: 0.28, ease: "easeOut" } as const;

/** 항목이 나타날 때의 가벼운 스프링. */
export const POP = { type: "spring", stiffness: 380, damping: 32 } as const;

/** 움직임 줄이기 설정(OS)을 켠 사용자인가. 스크롤·비행처럼 모션 라이브러리 밖의 움직임에서 확인한다. */
export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 부드럽게 스크롤한다. 움직임 줄이기면 바로 이동한다. */
export const smoothScrollTo = (top: number) => window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? "auto" : "smooth" });

/** 줄마다 조금씩 늦게 시작한다. 첫 줄은 바로, 상한이 있어 목록이 길어도 총 시간이 늘지 않는다. */
export const stagger = (i: number, step = 0.05, cap = 6) => Math.min(Math.max(i, 0), cap) * step;
