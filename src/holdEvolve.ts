// 알약을 짧게 누르면 첫 단계를 넣고, 꾹 누르고 있으면 진화 단계가 차례로 바뀐다.
// 손을 뗀 순간의 단계가 그대로 들어간다. 단계 사이를 건너는 중에 떼면 건너기 전 단계가 들어간다.

export type HoldPhase = "idle" | "press" | "hold";

export interface HoldState {
  phase: HoldPhase;
  /** 지금 보이는(안정된) 단계. 진화하는 중이면 건너기 전 단계 */
  stage: number;
  /** stage → stage+1 이미지 교차 페이드가 진행 중 */
  evolving: boolean;
}

export interface HoldOptions {
  /** 이 계통의 단계 수. 1이면 진화 없음 */
  stages: number;
  /** 이 시간 넘게 누르고 있으면 길게 누름으로 본다 */
  holdDelay?: number;
  /** 한 번 진화하는 교차 페이드 시간 */
  stepMs?: number;
  /** 한 단계가 안정된 뒤 다음 진화를 시작하기까지 기다리는 시간 */
  pauseMs?: number;
  /** 손을 뗐을 때. tapped는 길게 누르기 전에 뗀 경우 */
  onCommit: (stage: number, tapped: boolean) => void;
  onChange?: (state: HoldState) => void;
}

export interface HoldEvolve {
  readonly state: HoldState;
  down(): boolean;
  up(): void;
  cancel(): void;
  dispose(): void;
}

const IDLE: HoldState = { phase: "idle", stage: 0, evolving: false };
const KICK_MS = 80; // 보이기 시작한 뒤 한 프레임 이상 지나야 CSS 전환이 걸린다

export function createHoldEvolve(opts: HoldOptions): HoldEvolve {
  const holdDelay = opts.holdDelay ?? 350;
  const stepMs = opts.stepMs ?? 1300;
  const pauseMs = opts.pauseMs ?? 350;
  let state: HoldState = IDLE;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  function set(next: HoldState) {
    state = next;
    opts.onChange?.(state);
  }
  function later(fn: () => void, ms: number) {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  }
  function clear() {
    timers.forEach(clearTimeout);
    timers.clear();
  }
  function scheduleStep(wait: number) {
    if (state.stage >= opts.stages - 1) return;
    later(() => {
      set({ ...state, evolving: true });
      later(() => {
        set({ phase: "hold", stage: state.stage + 1, evolving: false });
        scheduleStep(pauseMs);
      }, stepMs);
    }, wait);
  }

  return {
    get state() {
      return state;
    },
    down() {
      if (state.phase !== "idle") return false;
      clear();
      set({ phase: "press", stage: 0, evolving: false });
      later(() => {
        set({ phase: "hold", stage: 0, evolving: false });
        scheduleStep(KICK_MS);
      }, holdDelay);
      return true;
    },
    up() {
      if (state.phase === "idle") return;
      clear();
      const { phase, stage } = state;
      set(IDLE);
      opts.onCommit(stage, phase === "press");
    },
    cancel() {
      clear();
      if (state.phase !== "idle") set(IDLE);
    },
    dispose() {
      clear();
    },
  };
}
