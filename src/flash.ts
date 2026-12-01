import { ref } from "vue";
import type { Pokemon } from "./api";

// 알약에서 포켓몬을 넣는 순간, 알약이 사라지거나 다시 그려져도 이어지게 화면 맨 위에서 따로 그린다.
export interface Flash {
  key: number;
  pokemon: Pick<Pokemon, "id" | "species_id" | "name">;
  x: number;
  y: number;
}

/** 이미지가 보이기 시작해서 완전히 사라질 때까지 */
export const FLASH_MS = 1100;

export const flashes = ref<Flash[]>([]);
let seq = 0;

export function pushFlash(pokemon: Flash["pokemon"], rect: { left: number; top: number; width: number }) {
  const key = ++seq;
  flashes.value = [...flashes.value, { key, pokemon, x: rect.left + rect.width / 2, y: rect.top }];
  setTimeout(() => {
    flashes.value = flashes.value.filter((f) => f.key !== key);
  }, FLASH_MS + 150);
}
