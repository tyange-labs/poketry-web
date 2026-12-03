// 목록 펼침/접힘에 쓰는 공통 모션 값.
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

/** 항목이 나타날 때의 가벼운 스프링. */
export const POP = { type: "spring", stiffness: 380, damping: 32 } as const;

/** 줄마다 조금씩 늦게 시작한다. 첫 줄은 바로, 상한이 있어 목록이 길어도 총 시간이 늘지 않는다. */
export const stagger = (i: number, step = 0.05, cap = 6) => Math.min(Math.max(i, 0), cap) * step;
