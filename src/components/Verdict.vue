<script setup lang="ts">
import { computed } from "vue";
import type { WeaknessRow } from "../api";
import { type EntryStats, signed, sortedWeakSpots } from "../score";
import { typeColor } from "../types";

const props = defineProps<{ weaknesses: WeaknessRow[]; stats: EntryStats; previous: EntryStats | null }>();
defineEmits<{ score: [] }>();

const names = computed(() => sortedWeakSpots(props.weaknesses, props.stats.weakSpots));
const weakDelta = computed(() => (props.previous ? props.stats.weakSpots.length - props.previous.weakSpots.length : 0));
const scoreDelta = computed(() => (props.previous ? props.stats.score - props.previous.score : 0));
</script>

<template>
  <section aria-live="polite">
    <p class="flex items-center gap-1.5 px-1 pb-2 text-[13px] font-medium text-zinc-500">
      <span>약점 <span class="tabular-nums">{{ names.length }}</span>개</span>
      <span
        v-if="weakDelta"
        class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
        :class="weakDelta < 0 ? 'bg-emerald-100 text-zinc-900 dark:bg-emerald-950 dark:text-zinc-100' : 'bg-red-100 text-zinc-900 dark:bg-red-950 dark:text-zinc-100'"
        >{{ signed(weakDelta) }}</span
      >
    </p>
    <h1 v-if="names.length" class="flex flex-wrap gap-x-5 gap-y-0.5 px-1 text-[2.5rem] leading-[1.12] font-bold tracking-tight">
      <span v-for="t in names" :key="t" class="inline-flex items-center gap-2.5">
        <i class="size-3.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20" :style="{ backgroundColor: typeColor(t) }" />{{ t }}
      </span>
    </h1>
    <h1 v-else class="px-1 text-2xl leading-tight font-bold tracking-tight">뚜렷한 약점이 없어요</h1>
  </section>

  <button
    type="button"
    class="mt-5 flex min-h-11 w-full items-center gap-3 rounded-xl bg-white px-4 text-left ring-1 ring-zinc-200 lg:hidden dark:bg-zinc-900 dark:ring-zinc-800"
    @click="$emit('score')"
  >
    <span class="flex-1">점수</span>
    <span class="font-semibold tabular-nums">{{ stats.score }}</span>
    <span
      v-if="scoreDelta"
      class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
      :class="scoreDelta > 0 ? 'bg-emerald-100 text-zinc-900 dark:bg-emerald-950 dark:text-zinc-100' : 'bg-red-100 text-zinc-900 dark:bg-red-950 dark:text-zinc-100'"
      >{{ signed(scoreDelta) }}</span
    >
    <span class="text-lg leading-none text-zinc-400" aria-hidden="true">›</span>
  </button>
</template>
