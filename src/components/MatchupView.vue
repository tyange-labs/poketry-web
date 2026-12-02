<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { MatchupRow, Matchups, Pokemon } from "../api";
import AnimatedNumber from "./AnimatedNumber.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ matchups: Matchups; team: Pokemon[] }>();

const names = computed(() => new Map(props.team.map((p) => [p.id, p.name])));
const nameList = (ids: number[]) => ids.map((id) => names.value.get(id) ?? "").filter(Boolean).join(", ");

const pct = (n: number) => (props.matchups.total_weight ? Math.round((n / props.matchups.total_weight) * 100) : 0);
const parts = computed(() => [
  { key: "advantage", label: "유리", n: props.matchups.advantage_weight, bar: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  { key: "even", label: "보통", n: props.matchups.even_weight, bar: "bg-zinc-300 dark:bg-zinc-600", text: "text-zinc-500" },
  { key: "danger", label: "위험", n: props.matchups.danger_weight, bar: "bg-red-500", text: "text-red-700 dark:text-red-400" },
]);

const dangerNote = (r: MatchupRow) => `약한 팀원 ${r.threatened.length}명: ${nameList(r.threatened)} · ${r.we_hit ? "우리도 효과적으로 칠 수 있어요" : "우리는 효과적으로 못 쳐요"}`;
const advantageNote = (r: MatchupRow) => (r.resists.length ? `받아 내는 팀원: ${nameList(r.resists)}` : "맞아도 약한 팀원이 없어요");
</script>

<template>
  <section aria-label="상대 조합별 상성">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">상대 조합별 상성</h2>
    <div class="space-y-3">
      <div class="rounded-xl bg-white p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <div class="flex h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" role="img" :aria-label="`도감 ${matchups.total_weight}마리 중 유리 ${pct(matchups.advantage_weight)}%, 보통 ${pct(matchups.even_weight)}%, 위험 ${pct(matchups.danger_weight)}%`">
          <m.div
            v-for="p in parts"
            :key="p.key"
            :class="p.bar"
            :initial="{ width: '0%' }"
            :animate="{ width: `${pct(p.n)}%` }"
            :transition="{ type: 'spring', stiffness: 120, damping: 22 }"
          />
        </div>
        <ul class="mt-3 grid grid-cols-3 gap-2 text-center">
          <li v-for="p in parts" :key="p.key" class="rounded-lg bg-zinc-50 px-2 py-2 dark:bg-zinc-800/60">
            <p class="text-[12px] text-zinc-500">{{ p.label }}</p>
            <p class="text-[17px] font-semibold tabular-nums" :class="p.text"><AnimatedNumber :value="pct(p.n)" />%</p>
            <p class="text-[11px] tabular-nums text-zinc-400">{{ p.n }}마리</p>
          </li>
        </ul>
        <p class="mt-3 text-[12px] leading-relaxed text-zinc-500">
          도감의 타입 조합마다 따져요. <b class="font-medium">위험</b>은 그 상대의 같은 타입 기술에 팀의 절반 이상이 약한 경우, <b class="font-medium">유리</b>는 우리가 효과적으로 칠 수 있고 맞아도 약한 팀원이 없는 경우예요.
        </p>
      </div>

      <div v-if="matchups.danger.length" class="rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <h3 class="px-4 pt-3 text-[13px] font-medium text-red-700 dark:text-red-400">조심할 상대</h3>
        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="r in matchups.danger"
            :key="r.types.join('/')"
            layout
            :initial="{ opacity: 0, x: -10 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 10 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
            class="px-4 py-2.5"
          >
            <div class="flex items-center gap-2">
              <span class="flex flex-1 flex-wrap items-center gap-x-2"><TypeBadge v-for="t in r.types" :key="t" :type="t" /></span>
              <span class="shrink-0 text-[12px] tabular-nums text-zinc-500">도감 {{ r.weight }}마리</span>
            </div>
            <p class="mt-1 text-[12px] text-zinc-600 dark:text-zinc-400">{{ dangerNote(r) }}</p>
          </m.li>
        </AnimatePresence>
      </div>

      <div v-if="matchups.advantage.length" class="rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <h3 class="px-4 pt-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-400">유리한 상대</h3>
        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="r in matchups.advantage"
            :key="r.types.join('/')"
            layout
            :initial="{ opacity: 0, x: -10 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 10 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
            class="px-4 py-2.5"
          >
            <div class="flex items-center gap-2">
              <span class="flex flex-1 flex-wrap items-center gap-x-2"><TypeBadge v-for="t in r.types" :key="t" :type="t" /></span>
              <span class="shrink-0 text-[12px] tabular-nums text-zinc-500">도감 {{ r.weight }}마리</span>
            </div>
            <p class="mt-1 text-[12px] text-zinc-600 dark:text-zinc-400">{{ advantageNote(r) }}</p>
          </m.li>
        </AnimatePresence>
      </div>
    </div>
  </section>
</template>
