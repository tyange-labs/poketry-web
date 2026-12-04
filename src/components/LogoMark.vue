<script setup lang="ts">
import { typeColor } from "../types";

// 엔트리 여섯 칸을 타입 색 점 여섯 개로 둥글게 놓은 로고. 포켓볼 대신 이 앱이 하는 일(팀 + 타입)을 그린다.
const TYPES = ["불꽃", "전기", "풀", "물", "에스퍼", "페어리"];
const dots = TYPES.map((t, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return { x: 16 + 10 * Math.cos(a), y: 16 + 10 * Math.sin(a), color: typeColor(t) };
});
</script>

<template>
  <svg viewBox="0 0 32 32" aria-hidden="true" class="size-8 shrink-0">
    <circle v-for="(d, i) in dots" :key="i" :cx="d.x" :cy="d.y" r="4.4" :fill="d.color" />
    <circle cx="16" cy="16" r="3" fill="currentColor" />
  </svg>
</template>
