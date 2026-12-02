<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { WeaknessRow } from "../api";
import { type EntryStats, signed, sortedWeakSpots } from "../score";
import { typeColor } from "../types";
import AnimatedNumber from "./AnimatedNumber.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; stats: EntryStats; previous: EntryStats | null }>();
defineEmits<{ score: [] }>();

const names = computed(() => sortedWeakSpots(props.weaknesses, props.stats.weakSpots));
const weakDelta = computed(() => (props.previous ? props.stats.weakSpots.length - props.previous.weakSpots.length : 0));
const scoreDelta = computed(() => (props.previous ? props.stats.score - props.previous.score : 0));
</script>

<template>
  <!-- 약점이 있을 때만 보여 준다. 약점이 없는 경우를 따로 말하지 않는다 -->
  <section v-if="names.length" aria-live="polite">
    <p class="flex items-center gap-1.5 px-1 pb-2 text-[13px] font-medium text-zinc-500">
      <span>약점 <AnimatedNumber :value="names.length" />개</span>
      <AnimatePresence :initial="false">
        <m.span
          v-if="weakDelta"
          :key="`wd${weakDelta}`"
          class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
          :class="weakDelta < 0 ? 'bg-emerald-100 text-zinc-900 dark:bg-emerald-950 dark:text-zinc-100' : 'bg-red-100 text-zinc-900 dark:bg-red-950 dark:text-zinc-100'"
          :initial="{ scale: 0.4, opacity: 0 }"
          :animate="{ scale: 1, opacity: 1 }"
          :exit="{ scale: 0.4, opacity: 0 }"
          :transition="{ type: 'spring', stiffness: 620, damping: 18 }"
          >{{ signed(weakDelta) }}</m.span
        >
      </AnimatePresence>
    </p>
    <!-- 약점이 생기고 사라질 때 이름이 튀어나오고 접히며 나머지가 자리를 옮긴다 -->
    <AnimatePresence as="h1" mode="popLayout" :initial="false" class="flex flex-wrap gap-x-5 gap-y-0.5 px-1 text-[2.5rem] leading-[1.12] font-bold tracking-tight">
      <m.span
        v-for="t in names"
        :key="t"
        layout
        :initial="{ opacity: 0, scale: 0.8, y: 8 }"
        :animate="{ opacity: 1, scale: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.8 }"
        :transition="{ type: 'spring', stiffness: 420, damping: 30 }"
        class="inline-flex items-center gap-2.5"
      >
        <i class="size-3.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20" :style="{ backgroundColor: typeColor(t) }" />{{ t }}
      </m.span>
    </AnimatePresence>
  </section>

  <m.button
    type="button"
    :while-tap="{ scale: 0.98 }"
    :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
    :class="names.length ? 'mt-5' : ''"
    class="flex min-h-11 w-full items-center gap-3 rounded-xl bg-white px-4 text-left ring-1 ring-zinc-200 lg:hidden dark:bg-zinc-900 dark:ring-zinc-800"
    @click="$emit('score')"
  >
    <span class="flex-1">점수</span>
    <span class="font-semibold tabular-nums"><AnimatedNumber :value="stats.score" /></span>
    <AnimatePresence :initial="false">
      <m.span
        v-if="scoreDelta"
        :key="`sd${scoreDelta}`"
        class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
        :class="scoreDelta > 0 ? 'bg-emerald-100 text-zinc-900 dark:bg-emerald-950 dark:text-zinc-100' : 'bg-red-100 text-zinc-900 dark:bg-red-950 dark:text-zinc-100'"
        :initial="{ scale: 0.4, opacity: 0 }"
        :animate="{ scale: 1, opacity: 1 }"
        :exit="{ scale: 0.4, opacity: 0 }"
        :transition="{ type: 'spring', stiffness: 620, damping: 18 }"
        >{{ signed(scoreDelta) }}</m.span
      >
    </AnimatePresence>
    <span class="text-lg leading-none text-zinc-400" aria-hidden="true">›</span>
  </m.button>
</template>
