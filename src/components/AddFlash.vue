<script setup lang="ts">
import { m } from "motion-v";
import { FLASH_MS, flashes } from "../flash";
import PokeSprite from "./PokeSprite.vue";

// 알약에서 포켓몬을 넣으면 이미지가 또렷하게 보였다가 위로 살짝 떠오르며 사라진다.
const seconds = FLASH_MS / 1000;
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
    <m.span
      v-for="f in flashes"
      :key="f.key"
      class="absolute size-20"
      :style="{ left: `${f.x - 40}px`, top: `${f.y - 84}px` }"
      :initial="{ opacity: 0, y: 6, scale: 0.94 }"
      :animate="{ opacity: [0, 1, 1, 0], y: [6, 0, 0, -10], scale: [0.94, 1, 1, 1.04] }"
      :transition="{ duration: seconds, times: [0, 0.14, 0.5, 1], ease: 'easeOut' }"
    >
      <PokeSprite :pokemon="f.pokemon" :size="80" class="drop-shadow-sm" />
    </m.span>
  </div>
</template>
