<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { Contribution, Pokemon, WeaknessRow } from "../api";
import { multiplierLabel, sortedWeakSpots } from "../score";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; team: Pokemon[] }>();

const rows = computed(() => {
  const byType = new Map(props.weaknesses.map((w) => [w.attack_type, w]));
  const names = new Map(props.team.map((p) => [p.id, p.name]));
  const chips = (list?: Contribution[]) =>
    (list ?? []).map((c) => ({ key: c.pokemon_id, name: names.get(c.pokemon_id) ?? "", label: multiplierLabel(c.multiplier), big: c.multiplier >= 4 || (c.multiplier > 0 && c.multiplier <= 0.25) || c.multiplier === 0 }));
  return sortedWeakSpots(props.weaknesses, props.weakSpots).flatMap((type) => {
    const row = byType.get(type);
    return row ? [{ type, row, weakBy: chips(row.weak_by), resistBy: chips(row.resist_by) }] : [];
  });
});
</script>

<template>
  <section v-if="rows.length">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">왜 약한가요</h2>
    <AnimatePresence as="div" mode="popLayout" :initial="false" class="space-y-3">
      <m.div
        v-for="r in rows"
        :key="r.type"
        layout
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.96 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 34 }"
        class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
        <div class="flex min-h-11 items-center px-4 py-2 font-semibold"><TypeBadge :type="r.type" size="lg" class="font-semibold" /></div>
        <div class="flex items-start gap-3 px-4 py-2.5">
          <span class="w-14 shrink-0 pt-1 text-[13px] text-zinc-600 dark:text-zinc-400"><span class="text-red-600 dark:text-red-400" aria-hidden="true">▼</span> 약함<template v-if="!r.weakBy.length"><b class="ml-1 tabular-nums">{{ r.row.weak_weight }}</b></template></span>
          <span class="flex flex-wrap gap-1.5">
            <span
              v-for="c in r.weakBy"
              :key="c.key"
              class="inline-flex h-7 items-center gap-1.5 rounded-full bg-red-50 px-2.5 text-[13px] ring-1 ring-red-200 dark:bg-red-950/50 dark:ring-red-900"
              :class="c.big ? 'font-semibold' : 'font-medium'"
              >{{ c.name }} <b class="tabular-nums">{{ c.label }}</b></span
            >
          </span>
        </div>
        <div class="flex items-start gap-3 px-4 py-2.5">
          <span class="w-14 shrink-0 pt-1 text-[13px] text-zinc-600 dark:text-zinc-400"><span class="text-emerald-600 dark:text-emerald-400" aria-hidden="true">▲</span> 견딤<template v-if="!r.resistBy.length"><b class="ml-1 tabular-nums">{{ r.row.resist_weight }}</b></template></span>
          <span class="flex flex-wrap gap-1.5">
            <span
              v-for="c in r.resistBy"
              :key="c.key"
              class="inline-flex h-7 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 text-[13px] ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:ring-emerald-900"
              :class="c.big ? 'font-semibold' : 'font-medium'"
              >{{ c.name }} <b class="tabular-nums">{{ c.label }}</b></span
            >
          </span>
        </div>
      </m.div>
    </AnimatePresence>
  </section>
</template>
