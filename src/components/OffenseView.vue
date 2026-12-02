<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { MoveRec, Offense } from "../api";
import AnimatedNumber from "./AnimatedNumber.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ offense: Offense }>();

const percent = computed(() => (props.offense.total_weight ? Math.round((props.offense.hit_weight / props.offense.total_weight) * 100) : 0));

const classLabel = (c: MoveRec["class"]) => (c === "physical" ? "물리" : c === "special" ? "특수" : "변화");
const how = (m: MoveRec) => (m.machine ? m.machine.toUpperCase() : m.level ? `Lv.${m.level}` : "");
</script>

<template>
  <section aria-label="공격 범위">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">공격 범위</h2>
    <div class="space-y-3">
      <div class="rounded-xl bg-white p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <div class="flex items-baseline justify-between">
          <p class="text-[15px] font-semibold">도감의 <AnimatedNumber :value="percent" />%를 효과적으로 쳐요</p>
          <p class="text-[13px] tabular-nums text-zinc-500"><AnimatedNumber :value="offense.hit_weight" />/{{ offense.total_weight }}마리</p>
        </div>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" role="img" :aria-label="`도감 ${offense.total_weight}마리 중 ${offense.hit_weight}마리`">
          <m.div
            class="h-full rounded-full bg-(--accent)"
            :initial="{ width: '0%' }"
            :animate="{ width: `${percent}%` }"
            :transition="{ type: 'spring', stiffness: 120, damping: 22 }"
          />
        </div>
        <template v-if="offense.uncovered.length">
          <p class="mt-3 text-[13px] text-zinc-600 dark:text-zinc-400">잘 못 치는 상대</p>
          <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-1.5 flex flex-wrap gap-1.5">
            <m.li
              v-for="u in offense.uncovered"
              :key="u.types.join('/')"
              layout
              :initial="{ opacity: 0, scale: 0.85 }"
              :animate="{ opacity: 1, scale: 1 }"
              :exit="{ opacity: 0, scale: 0.85 }"
              :transition="{ type: 'spring', stiffness: 420, damping: 32 }"
              class="inline-flex h-7 items-center gap-1.5 rounded-full bg-zinc-50 px-2.5 text-[13px] ring-1 ring-zinc-200 dark:bg-zinc-800/60 dark:ring-zinc-700"
            >
              <TypeBadge v-for="t in u.types" :key="t" :type="t" small />
              <b class="tabular-nums text-zinc-500">{{ u.weight }}</b>
            </m.li>
          </AnimatePresence>
        </template>
      </div>

      <m.div
        v-for="mem in offense.members"
        :key="mem.pokemon.id"
        layout
        :initial="{ opacity: 0, y: 10 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ type: 'spring', stiffness: 380, damping: 34 }"
        class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
        <div class="flex min-h-11 items-center justify-between px-4 py-2">
          <span class="font-semibold">{{ mem.pokemon.name }}</span>
          <span class="text-[13px] tabular-nums text-zinc-500">혼자서 <AnimatedNumber :value="mem.hit_weight" />마리</span>
        </div>
        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="mv in mem.moves"
            :key="mv.id"
            layout
            :initial="{ opacity: 0, x: -10 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 10 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
            class="flex min-h-11 items-center gap-2.5 px-4 py-2"
          >
            <TypeBadge :type="mv.type" small />
            <span class="min-w-0 flex-1 truncate text-[15px] font-medium">{{ mv.name }}</span>
            <span class="shrink-0 text-[12px] tabular-nums text-zinc-500">{{ classLabel(mv.class) }} {{ mv.power ?? "-" }}<template v-if="how(mv)"> · {{ how(mv) }}</template></span>
            <b class="w-12 shrink-0 text-right text-[13px] tabular-nums text-emerald-700 dark:text-emerald-400" :title="`이 기술로 새로 치는 포켓몬 ${mv.gain}마리`">+<AnimatedNumber :value="mv.gain" /></b>
          </m.li>
        </AnimatePresence>
      </m.div>
      <p class="px-4 text-[12px] leading-relaxed text-zinc-500">"효과적"은 2배 이상이에요. +숫자는 앞의 기술들에 더해 새로 효과적으로 치게 되는 도감 속 포켓몬 수예요.</p>
    </div>
  </section>
</template>
