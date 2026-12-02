<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, ref } from "vue";
import type { WeaknessRow } from "../api";
import { STATUS_LABEL, statusOf, type Status } from "../score";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; score: number }>();
defineEmits<{ score: [] }>();

const ORDER: Record<Status, number> = { weak: 0, tie: 1, ok: 2 };
const rows = computed(() =>
  props.weaknesses
    .map((w, i) => ({ w, i, status: statusOf(w, props.weakSpots) }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.w.weak_count - a.w.weak_count || a.w.points - b.w.points || a.i - b.i),
);
// 약점인 팀원이 한 명이라도 있는 타입만 먼저 보여 주고, 나머지는 접어 둔다.
const shown = computed(() => rows.value.filter((r) => r.w.weak_count > 0));
const rest = computed(() => rows.value.filter((r) => r.w.weak_count === 0));
const showRest = ref(false);

const num = (n: number) => (n > 0 ? String(n) : "–");
const dot: Record<Status, string> = { weak: "bg-red-600 dark:bg-red-400", tie: "bg-amber-600 dark:bg-amber-400", ok: "" };
</script>

<template>
  <section aria-label="타입별 방어">
    <h2 class="mb-1.5 flex items-baseline justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>타입별 방어</span>
      <span class="font-normal">팀원 수</span>
    </h2>
    <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div class="grid grid-cols-[1fr_3.25rem_2.5rem_2.5rem] items-center gap-1 py-1.5 text-xs text-zinc-500">
        <span>공격 타입</span><span class="text-right">약점</span><span class="text-right">반감</span><span class="text-right">무효</span>
      </div>
      <AnimatePresence as="ul" mode="popLayout" :initial="false">
        <m.li
          v-for="r in shown"
          :key="r.w.attack_type"
          layout
          :initial="{ opacity: 0, x: -8 }"
          :animate="{ opacity: 1, x: 0 }"
          :exit="{ opacity: 0, x: 8 }"
          :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
          class="grid min-h-10 grid-cols-[1fr_3.25rem_2.5rem_2.5rem] items-center gap-1 border-t border-zinc-100 dark:border-zinc-800"
        >
          <span class="flex items-center gap-2">
            <TypeBadge :type="r.w.attack_type" size="lg" />
            <span v-if="r.status !== 'ok'" class="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 dark:text-zinc-100">
              <i class="size-2 rounded-full" :class="dot[r.status]" />{{ STATUS_LABEL[r.status] }}
            </span>
          </span>
          <span class="text-right tabular-nums" :class="r.status === 'weak' ? 'font-semibold text-red-700 dark:text-red-400' : 'font-medium'">
            {{ r.w.weak_count }}<small v-if="r.w.weak4_count" class="ml-0.5 text-[10px] font-normal text-zinc-500">·4배{{ r.w.weak4_count }}</small>
          </span>
          <span class="text-right tabular-nums text-zinc-600 dark:text-zinc-400">{{ num(r.w.resist_count) }}</span>
          <span class="text-right tabular-nums text-zinc-600 dark:text-zinc-400">{{ num(r.w.immune_count) }}</span>
        </m.li>
      </AnimatePresence>

      <AnimatePresence :initial="false">
        <m.ul
          v-if="showRest"
          key="rest"
          class="overflow-hidden"
          :initial="{ height: 0, opacity: 0 }"
          :animate="{ height: 'auto', opacity: 1 }"
          :exit="{ height: 0, opacity: 0 }"
          :transition="{ type: 'spring', stiffness: 380, damping: 38 }"
        >
          <li
            v-for="r in rest"
            :key="r.w.attack_type"
            class="grid min-h-10 grid-cols-[1fr_3.25rem_2.5rem_2.5rem] items-center gap-1 border-t border-zinc-100 text-zinc-500 dark:border-zinc-800"
          >
            <span><TypeBadge :type="r.w.attack_type" size="lg" /></span>
            <span class="text-right tabular-nums">–</span>
            <span class="text-right tabular-nums">{{ num(r.w.resist_count) }}</span>
            <span class="text-right tabular-nums">{{ num(r.w.immune_count) }}</span>
          </li>
        </m.ul>
      </AnimatePresence>

      <m.button
        v-if="rest.length"
        type="button"
        class="min-h-11 w-full border-t border-zinc-100 text-center text-xs text-zinc-500 dark:border-zinc-800"
        :while-tap="{ scale: 0.97 }"
        :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
        @click="showRest = !showRest"
      >
        {{ showRest ? "약점이 없는 타입 접기" : `약점이 없는 타입 ${rest.length}개 보기` }}
      </m.button>
    </div>

    <m.button
      type="button"
      class="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl bg-white px-4 text-left ring-1 ring-zinc-200 lg:hidden dark:bg-zinc-900 dark:ring-zinc-800"
      :while-tap="{ scale: 0.98 }"
      :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
      @click="$emit('score')"
    >
      <span class="flex-1 text-[15px] text-zinc-600 dark:text-zinc-400">점수 보기</span>
      <span class="font-semibold tabular-nums">{{ score }}</span>
      <span class="text-lg leading-none text-zinc-400" aria-hidden="true">›</span>
    </m.button>
  </section>
</template>
