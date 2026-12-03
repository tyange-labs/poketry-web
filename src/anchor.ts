import { prefersReducedMotion, smoothScrollTo } from "./motion";

/** 보완 화면에서 "이 타입에 약한 팀원 한 명"의 추천 블록을 가리키는 id. 위의 동그라미가 여기로 이동한다. */
export const memberAnchor = (weakType: string, pokemonId: number) => `fix-${weakType}-${pokemonId}`;

/** 해당 id의 요소로 부드럽게 스크롤하고(움직임 줄이기면 바로), 도착했음을 알리려 배경을 한 번 옅게 비춘다. */
export function goToAnchor(id: string, offset = 72) {
  const el = document.getElementById(id);
  if (!el) return;
  smoothScrollTo(window.scrollY + el.getBoundingClientRect().top - offset);
  if (!prefersReducedMotion()) {
    el.animate([{ backgroundColor: "color-mix(in srgb, var(--accent, #2563eb) 14%, transparent)" }, { backgroundColor: "transparent" }], { duration: 1100, delay: 250, easing: "ease-out" });
  }
}
