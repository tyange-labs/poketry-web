<script setup lang="ts">
import { computed } from "vue";
import type { WeaknessRow } from "../api";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; score: number }>();
const max = computed(() => Math.max(1, ...props.weaknesses.flatMap((w) => [w.weak_weight, w.resist_weight])));
</script>

<template>
  <section>
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">공격 타입별 상성</h2>
      <span class="text-xs text-zinc-400">점수 {{ score }} (내성 − 약점)</span>
    </div>
    <ul class="space-y-1">
      <li
        v-for="w in weaknesses"
        :key="w.attack_type"
        class="grid grid-cols-[1fr_4rem_1fr] items-center gap-2 rounded-lg px-1 py-0.5"
        :class="weakSpots.includes(w.attack_type) ? 'bg-red-50 dark:bg-red-950/40' : ''"
      >
        <div class="flex items-center justify-end gap-1.5">
          <span v-if="w.weak_weight" class="text-xs text-red-600 tabular-nums dark:text-red-400">{{ w.weak_weight }}</span>
          <div class="h-2.5 w-full max-w-32 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div class="ml-auto h-full rounded-full bg-red-500" :style="{ width: `${(w.weak_weight / max) * 100}%` }" />
          </div>
        </div>
        <div class="flex justify-center"><TypeBadge :type="w.attack_type" /></div>
        <div class="flex items-center gap-1.5">
          <div class="h-2.5 w-full max-w-32 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div class="h-full rounded-full bg-emerald-500" :style="{ width: `${(w.resist_weight / max) * 100}%` }" />
          </div>
          <span v-if="w.resist_weight" class="text-xs text-emerald-600 tabular-nums dark:text-emerald-400">{{ w.resist_weight }}</span>
        </div>
      </li>
    </ul>
    <p class="mt-2 text-xs leading-relaxed text-zinc-400">
      왼쪽 빨강은 그 타입에 약한 정도, 오른쪽 초록은 견디는 정도예요. 2배는 1, 4배는 2, 0.5배는 1, 0.25배는 2, 무효는 3으로 셉니다.
      빨강이 초록보다 큰 타입(<span class="text-red-500">붉은 줄</span>)이 엔트리의 약점이에요.
    </p>
  </section>
</template>
