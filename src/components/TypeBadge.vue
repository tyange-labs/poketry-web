<script setup lang="ts">
import { computed } from "vue";
import { typeColor } from "../types";

// small = 작은 목록, md = 기본, lg = 한 줄 설명, xl = 묶음 제목
const props = defineProps<{ type: string; small?: boolean; size?: "sm" | "md" | "lg" | "xl" }>();
const color = computed(() => typeColor(props.type));
const size = computed(() => props.size ?? (props.small ? "sm" : "md"));

const TEXT = {
  sm: "gap-1 text-[11px] text-zinc-600 dark:text-zinc-300",
  md: "gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300",
  lg: "gap-1.5 text-[17px] text-zinc-900 dark:text-zinc-100",
  xl: "gap-2 text-[1.75rem] leading-tight font-bold tracking-tight",
} as const;
const DOT = { sm: "size-1.5", md: "size-2", lg: "size-3", xl: "size-4" } as const;
</script>

<template>
  <!-- 타입은 색 점 하나와 이름만. 색은 약점/안정 같은 상태에 아껴 쓴다. -->
  <span class="inline-flex items-center whitespace-nowrap" :class="TEXT[size]">
    <i class="inline-block shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20" :class="DOT[size]" :style="{ backgroundColor: color }" />{{ type }}
  </span>
</template>
