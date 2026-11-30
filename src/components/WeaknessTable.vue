<script setup lang="ts">
import { computed } from "vue";
import type { WeaknessRow } from "../api";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; score: number }>();

const BAR_AREA = 76;
const unit = computed(() => Math.floor(BAR_AREA / Math.max(1, ...props.weaknesses.flatMap((w) => [w.weak_weight, w.resist_weight]))));
const cols = computed(() =>
  props.weaknesses.map((w) => {
    const weak = props.weakSpots.includes(w.attack_type);
    const tie = !weak && w.weak_weight > 0 && w.weak_weight === w.resist_weight;
    return { ...w, weak, tie, flag: weak ? "약점" : tie ? "아슬" : "" };
  }),
);
</script>

<template>
  <section class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2" aria-live="polite">
      <div class="flex items-baseline gap-2">
        <span class="text-4xl font-bold tabular-nums">{{ weakSpots.length }}</span>
        <span class="text-base font-semibold">개 약점</span>
        <span v-if="weakSpots.length" class="ml-2 flex flex-wrap items-center gap-x-2 text-sm font-semibold">
          <TypeBadge v-for="t in weakSpots" :key="t" :type="t" /> 공격에 취약해요
        </span>
        <span v-else class="ml-2 text-sm font-semibold">약점이 없는 엔트리예요</span>
      </div>
      <span class="text-xs text-zinc-500">점수 <b class="text-sm tabular-nums text-zinc-900 dark:text-zinc-100">{{ score }}</b> (내성 − 약점)</span>
    </div>

    <div class="mt-4 mb-1 flex flex-wrap items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">방어 분포</h2>
      <span class="flex gap-3 text-xs text-zinc-500">
        <span class="flex items-center gap-1"><i class="size-2.5 rounded-sm bg-red-500" />위: 약한 정도</span>
        <span class="flex items-center gap-1"><i class="size-2.5 rounded-sm bg-emerald-500" />아래: 견디는 정도</span>
      </span>
    </div>
    <div class="overflow-x-auto">
      <ul class="grid min-w-[36rem] grid-cols-18 gap-0.5">
        <li
          v-for="c in cols"
          :key="c.attack_type"
          class="flex min-w-0 flex-col items-center rounded-lg py-1.5"
          :class="c.weak ? 'bg-red-50 dark:bg-red-950/40' : c.tie ? 'bg-amber-50 dark:bg-amber-950/40' : ''"
        >
          <span class="h-3.5 text-[10px] leading-[14px] font-bold">{{ c.flag }}</span>
          <span class="h-4 text-xs leading-4 font-semibold tabular-nums">{{ c.weak_weight || "" }}</span>
          <div class="flex items-end" :style="{ height: `${BAR_AREA + 4}px` }">
            <i class="block w-3.5 rounded-sm bg-red-500" :style="{ height: `${c.weak_weight * unit}px` }" />
          </div>
          <div class="h-px w-full bg-zinc-400" />
          <div class="flex items-start" :style="{ height: `${BAR_AREA + 4}px` }">
            <i class="block w-3.5 rounded-sm bg-emerald-500" :style="{ height: `${c.resist_weight * unit}px` }" />
          </div>
          <span class="h-4 text-xs leading-4 font-semibold tabular-nums">{{ c.resist_weight || "" }}</span>
          <span class="mt-1.5"><TypeBadge :type="c.attack_type" small /></span>
        </li>
      </ul>
    </div>
    <p class="mt-2 text-xs leading-relaxed text-zinc-400">
      위 막대가 아래 막대보다 길면 약점, 같으면 아슬아슬이에요. 2배는 1, 4배는 2, 0.5배는 1, 0.25배는 2, 무효는 3으로 셉니다.
    </p>
  </section>
</template>
