import { ref } from "vue";
import type { Pokemon } from "./api";

// 알약에서 고른 포켓몬의 이미지가 엔트리 칸으로 날아가는 연출의 입력과 상태.
export interface AddOrigin {
  pokemon: Pick<Pokemon, "id" | "species_id" | "name">;
  /** 알약의 화면 위치 */
  rect: { left: number; top: number; width: number; height: number };
  /** 짧게 눌러 넣은 경우(꾹 눌러 이미 이미지가 떠 있던 경우가 아니라서 살며시 나타난다) */
  tapped: boolean;
}

export interface Flight {
  key: number;
  origin: AddOrigin;
  /** 도착할 칸의 위치. 날아가는 동안 매 프레임 다시 읽어서 스크롤이나 재배치를 따라간다 */
  target: () => { left: number; top: number; width: number; height: number } | null;
  done: () => void;
}

export const flights = ref<Flight[]>([]);
let seq = 0;

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 이미지가 도착하면 끝나는 약속. 움직임 줄이기 설정이면 바로 끝난다. */
export function playFlight(origin: AddOrigin, target: Flight["target"]): Promise<void> {
  if (reduced()) return Promise.resolve();
  return new Promise((resolve) => {
    const key = ++seq;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      flights.value = flights.value.filter((f) => f.key !== key);
      resolve();
    };
    flights.value = [...flights.value, { key, origin, target, done }];
    setTimeout(done, 2000); // 화면이 없거나 끊겨도 순서가 멈추지 않게
  });
}
