import { reactive, ref } from "vue";

// 알약으로 포켓몬을 넣을 때의 연출 순서를 한곳에서 관리한다.
//
//   0       손을 뗌: 팀과 분석 요청은 바로 반영하되, 화면은 아직 그대로(gate가 열려 있다)
//           집어 든 알약은 사라지고(taken), 엔트리 칸은 빈자리로 남는다(pending)
//   fly     이미지가 알약에서 엔트리 칸으로 날아간다
//   land    칸이 채워진다(pending → landed). 칸이 튀어 오르는 동안 잠깐 숨을 고른다(settle)
//   release gate를 닫는다 → 그때서야 새 분석 결과가 화면에 반영되어 목록이 차례로 재배치된다
//
// 한 번에 한 가지만 움직이게 하려는 것이라, 단계 사이에 겹침이 없도록 순서를 이 함수가 정한다.

export interface AddSteps {
  /** 팀을 바꾼다(분석 요청도 함께 시작된다) */
  apply: () => void | Promise<void>;
  /** 이미지가 알약에서 칸으로 날아가는 연출. 도착하면 끝난다 */
  fly: () => Promise<void>;
  /** 칸이 채워지는 순간 */
  land?: () => void;
}

export interface AddChoreographyOptions {
  /** 도착한 뒤 목록을 재배치하기까지 숨을 고르는 시간(ms) */
  settleMs: number;
  wait?: (ms: number) => Promise<void>;
}

export function createAddChoreography(opts: AddChoreographyOptions) {
  const wait = opts.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  /** 열려 있는 연출 수. 0일 때만 새 분석 결과를 화면에 반영한다 */
  const gate = ref(0);
  /** 날아가는 중인 포켓몬: 엔트리 칸은 빈자리처럼 보인다 */
  const pending = reactive(new Set<number>());
  /** 집어 든 포켓몬: 옛 목록에서는 이미 사라진 것처럼 보인다 */
  const taken = reactive(new Set<number>());
  /** 날아와서 채워진 포켓몬: 칸이 튀어 오르며 나타난다 */
  const landed = reactive(new Set<number>());

  async function run(id: number, steps: AddSteps) {
    gate.value += 1;
    pending.add(id);
    taken.add(id);
    try {
      await steps.apply();
      await steps.fly();
      landed.add(id);
      pending.delete(id);
      steps.land?.();
      await wait(opts.settleMs);
    } finally {
      pending.delete(id);
      gate.value -= 1;
    }
  }

  return { gate, pending, taken, landed, run };
}
