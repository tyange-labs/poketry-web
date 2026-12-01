// 알약을 짧게 누르면 첫 단계를 넣고, 꾹 누르고 있으면 진화가 차례로 진행된다.
// 화면에 보이는 진행도(0 = 기본형, 1 = 첫 진화형, …)는 호출한 쪽의 스프링이 연속적으로 따라간다.
// 이 모듈은 "언제 어느 단계를 목표로 삼을지"와 "손을 뗄 때 무엇을 넣을지"만 정한다.

export type HoldPhase = "idle" | "press" | "hold";

export interface HoldState {
  phase: HoldPhase;
  /** ✕ 위에 올려 진화를 취소한 상태. 기본형으로 돌아가 있고 진화가 멈춘다 */
  reverted: boolean;
}

export interface HoldOptions {
  /** 이 계통의 단계 수. 1이면 진화 없음 */
  stages: number;
  /** 이 시간 넘게 누르고 있으면 길게 누름으로 본다 */
  holdDelay?: number;
  /** 다음 진화를 목표로 삼는 간격 */
  stepMs?: number;
  /** 취소 자리에서 벗어난 뒤 진화를 다시 시작하기까지 기다리는 시간 */
  resumeMs?: number;
  /** 목표 단계를 알린다. 부드럽게 따라가는 건 호출한 쪽이 맡는다 */
  drive: (target: number) => void;
  /** 화면에 지금 보이는 진행도(실수) */
  getProgress: () => number;
  /** 손을 뗐을 때. tapped는 길게 누르기 전에 뗀 경우 */
  onCommit: (stage: number, tapped: boolean) => void;
  onChange?: (state: HoldState) => void;
}

export interface HoldEvolve {
  readonly state: HoldState;
  down(): boolean;
  up(): void;
  /** 진화를 취소하고 기본형으로 되돌린다(길게 누르는 중에만) */
  revert(): void;
  /** 취소 자리에서 벗어나면 기본형부터 다시 진화를 이어 간다 */
  resume(): void;
  cancel(): void;
  dispose(): void;
}

const IDLE: HoldState = { phase: "idle", reverted: false };
const KICK_MS = 80; // 이미지가 보이기 시작한 뒤 바로 첫 진화를 향해 움직이기 시작한다

export function createHoldEvolve(opts: HoldOptions): HoldEvolve {
  const holdDelay = opts.holdDelay ?? 350;
  const stepMs = opts.stepMs ?? 1800;
  const resumeMs = opts.resumeMs ?? 450;
  let state: HoldState = IDLE;
  let step = 0;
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
  function advance(wait: number) {
    if (step >= opts.stages - 1) return;
    later(() => {
      step += 1;
      opts.drive(step);
      advance(stepMs);
    }, wait);
  }

  return {
    get state() {
      return state;
    },
    down() {
      if (state.phase !== "idle") return false;
      clear();
      step = 0;
      set({ phase: "press", reverted: false });
      later(() => {
        set({ phase: "hold", reverted: false });
        advance(KICK_MS);
      }, holdDelay);
      return true;
    },
    up() {
      if (state.phase === "idle") return;
      clear();
      const { phase } = state;
      // 보이는 이미지가 곧 넣는 포켓몬이다: 가장 가까운 단계를 고른다
      const stage = phase === "press" ? 0 : Math.min(opts.stages - 1, Math.max(0, Math.round(opts.getProgress())));
      step = 0;
      set(IDLE);
      opts.onCommit(stage, phase === "press");
    },
    revert() {
      if (state.phase !== "hold" || state.reverted) return;
      clear();
      step = 0;
      set({ phase: "hold", reverted: true });
      opts.drive(0);
    },
    resume() {
      if (state.phase !== "hold" || !state.reverted) return;
      set({ phase: "hold", reverted: false });
      advance(resumeMs);
    },
    cancel() {
      clear();
      step = 0;
      if (state.phase !== "idle") set(IDLE);
    },
    dispose() {
      clear();
    },
  };
}
