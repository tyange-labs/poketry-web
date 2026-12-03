// 접을 때 그 묶음의 맨 위가 화면 위로 지나가 있으면, 먼저 맨 위까지 부드럽게 스크롤해 올린 뒤(그동안 내용은 그대로)
// 거기서 접는다. 접히면서 문서가 짧아지면 스크롤이 끊기므로, 스크롤이 멈춘 다음에 접는다.
function scrollSettled(): Promise<void> {
  return new Promise((resolve) => {
    let last = window.scrollY;
    let still = 0;
    let moved = false;
    const started = performance.now();
    const tick = () => {
      const moving = Math.abs(window.scrollY - last) >= 0.5;
      if (moving) moved = true;
      still = moving ? 0 : still + 1;
      last = window.scrollY;
      const waited = performance.now() - started;
      // 스크롤이 시작된 뒤 멈추면 끝. 시작도 안 하면(이미 맨 위 근처) 잠깐만 기다린다.
      if ((moved && still >= 4) || (!moved && waited > 150) || waited > 1200) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** 접기 버튼의 클릭에서 부른다. `closing`이면 묶음 맨 위로 올라간 뒤 `toggle`을 부른다. */
export async function toggleAndFollow(ev: Event, closing: boolean, toggle: () => void) {
  const box = (ev.currentTarget as HTMLElement | null)?.closest("[data-fold-box]");
  if (closing && box && box.getBoundingClientRect().top < 0) {
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    await scrollSettled();
  }
  toggle();
}

/** 펼친 뒤의 "접기"는 긴 목록 아래까지 내려가지 않아도 되도록 화면 아래(하단 버튼 위)에 작은 알약으로 띄워 둔다. */
export const stickyClose =
  "sticky bottom-28 z-10 mx-auto flex w-fit! px-6 bg-white text-zinc-700! shadow-md ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-200! dark:ring-zinc-600";
