// 한글 같은 조합 입력 중에 버튼을 누르면, 브라우저(특히 macOS)가 그 첫 누름을 "조합 확정"에 써 버려
// pointerdown·mousedown이 버튼까지 오지 않고 pointerup만 온다(그래서 click도 없다). 사용자 눈에는 "첫 클릭이 헛돈다".
// 로그로 확인한 순서: compositionend → pointerup(down 없음) → (click 없음). 두 번째 누름은 정상.
// 이 도우미는 "조합이 막 끝난 직후, down 없이 온 up"을 클릭으로 처리하고, 이어서 올 수 있는 click은 한 번 무시한다.
export function createImeSafeTap(now: () => number = () => performance.now(), windowMs = 800) {
  let lastCompositionEnd = -Infinity;
  let downOn: unknown = null;
  let ignoreClickUntil = -Infinity;

  return {
    /** 입력칸의 compositionend에서 부른다. */
    compositionEnded() {
      lastCompositionEnd = now();
    },
    down(target: unknown) {
      downOn = target;
    },
    up(target: unknown, run: () => void) {
      const swallowed = downOn !== target && now() - lastCompositionEnd < windowMs;
      downOn = null;
      if (swallowed) {
        ignoreClickUntil = now() + 400;
        run();
      }
    },
    click(run: () => void) {
      if (now() < ignoreClickUntil) return;
      run();
    },
  };
}
