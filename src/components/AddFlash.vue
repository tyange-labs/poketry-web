<script setup lang="ts">
import { FLASH_MS, flashes } from "../flash";
import PokeSprite from "./PokeSprite.vue";

// 알약에서 포켓몬을 넣으면 이미지가 보였다가 서서히 사라진다.
const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
    <span
      v-for="f in flashes"
      :key="f.key"
      class="absolute size-24 -translate-x-1/2 -translate-y-full"
      :style="{
        left: `${f.x}px`,
        top: `${f.y - 4}px`,
        opacity: f.fading ? 0 : 1,
        transition: reduced ? 'none' : `opacity ${FLASH_MS}ms ease-out`,
      }"
    >
      <PokeSprite :pokemon="f.pokemon" :size="96" class="drop-shadow-md" />
    </span>
  </div>
</template>
