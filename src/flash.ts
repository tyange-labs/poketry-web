import { ref } from "vue";
import type { Pokemon } from "./api";

// 알약에서 포켓몬을 넣는 순간, 알약이 사라지거나 다시 그려져도 이어지게 화면 맨 위에서 따로 그린다.
export interface Flash {
  key: number;
  pokemon: Pick<Pokemon, "id" | "species_id" | "name">;
  x: number;
  y: number;
  fading: boolean;
}

export const FLASH_MS = 800;
const SHOW_MS = 120;

export const flashes = ref<Flash[]>([]);
let seq = 0;

export function pushFlash(pokemon: Flash["pokemon"], rect: { left: number; top: number; width: number }) {
  const key = ++seq;
  flashes.value = [...flashes.value, { key, pokemon, x: rect.left + rect.width / 2, y: rect.top, fading: false }];
  // 이미지가 또렷하게 보이는 시간을 잠깐 둔 뒤에 투명도를 내려야 "보였다가 사라진다"로 읽힌다.
  setTimeout(() => {
    flashes.value = flashes.value.map((f) => (f.key === key ? { ...f, fading: true } : f));
  }, SHOW_MS);
  setTimeout(() => {
    flashes.value = flashes.value.filter((f) => f.key !== key);
  }, SHOW_MS + FLASH_MS + 150);
}
