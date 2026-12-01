<script setup lang="ts">
import { computed } from "vue";
import type { Pokemon, WeaknessRow } from "../api";
import { multiplierLabel, net, signed, sortedWeakSpots, STATUS_LABEL, statusOf } from "../score";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; score: number; team: Pokemon[]; back?: boolean }>();
defineEmits<{ close: [] }>();

const sumW = computed(() => props.weaknesses.reduce((a, w) => a + w.weak_weight, 0));
const sumR = computed(() => props.weaknesses.reduce((a, w) => a + w.resist_weight, 0));
const table = computed(() =>
  props.weaknesses
    .map((w, i) => ({ w, i, net: net(w), status: statusOf(w, props.weakSpots) }))
    .sort((a, b) => a.net - b.net || b.w.weak_weight - a.w.weak_weight || a.i - b.i),
);

// 팀원별 배율을 서버가 주면, 가장 심한 약점 하나를 예로 계산해 보여 준다.
const example = computed(() => {
  const type = sortedWeakSpots(props.weaknesses, props.weakSpots)[0];
  const row = props.weaknesses.find((w) => w.attack_type === type);
  if (!row || !row.weak_by?.length) return null;
  const names = new Map(props.team.map((p) => [p.id, p.name]));
  const point = (m: number, weak: boolean) => (weak ? (m >= 4 ? 2 : 1) : m === 0 ? 3 : m <= 0.25 ? 2 : 1);
  return {
    type: row.attack_type,
    weak: row.weak_by.map((c) => ({ name: names.get(c.pokemon_id) ?? "", label: multiplierLabel(c.multiplier), point: point(c.multiplier, true) })),
    resist: (row.resist_by ?? []).map((c) => ({ name: names.get(c.pokemon_id) ?? "", label: multiplierLabel(c.multiplier), point: point(c.multiplier, false) })),
    row,
  };
});
</script>

<template>
  <div>
    <div v-if="back" class="flex min-h-11 items-center justify-between">
      <button type="button" class="-ml-2 flex min-h-11 items-center gap-1 px-2 text-(--accent)" @click="$emit('close')">‹ poketry</button>
      <span class="font-semibold">점수</span>
      <span class="w-16" />
    </div>

    <p class="px-1 pt-2 text-[4rem] leading-none font-bold tracking-tighter tabular-nums">{{ score }}</p>
    <p class="px-1 pt-1.5 text-[15px] text-zinc-600 dark:text-zinc-400">약함 <b class="tabular-nums">{{ sumW }}</b> · 견딤 <b class="tabular-nums">{{ sumR }}</b></p>

    <h3 class="mt-7 mb-1.5 px-4 text-[13px] font-medium text-zinc-500">계산 방법</h3>
    <ol class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
      <li class="flex gap-3 px-4 py-3">
        <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold dark:bg-zinc-800">1</span>
        <div>
          <p>팀원마다 타입별로 점수를 매겨요</p>
          <p class="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">약함 · 2배 1점, 4배 2점</p>
          <p class="text-[13px] text-zinc-600 dark:text-zinc-400">견딤 · ½ 1점, ¼ 2점, 무효 3점</p>
        </div>
      </li>
      <li class="flex gap-3 px-4 py-3">
        <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold dark:bg-zinc-800">2</span>
        <div><p>타입마다 팀원 점수를 더해요</p><p class="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">약함 합과 견딤 합이 나와요</p></div>
      </li>
      <li class="flex gap-3 px-4 py-3">
        <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold dark:bg-zinc-800">3</span>
        <div><p>차 = 견딤 합 − 약함 합</p><p class="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">18개 타입의 차를 모두 더한 것이 점수예요</p></div>
      </li>
      <li class="flex gap-3 px-4 py-3">
        <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold dark:bg-zinc-800">4</span>
        <div><p>견딤이 약함보다 작으면 약점이에요</p><p class="mt-0.5 text-[13px] text-zinc-600 dark:text-zinc-400">같고 약함이 있으면 아슬아슬, 나머지는 안정이에요</p></div>
      </li>
    </ol>

    <template v-if="example">
      <h3 class="mt-7 mb-1.5 flex items-center gap-2 px-4 text-[13px] font-medium text-zinc-500">예: <TypeBadge :type="example.type" size="md" /></h3>
      <ul class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
        <li v-for="(c, i) in example.weak" :key="`w${i}`" class="flex min-h-11 items-center px-4 py-2">
          <span class="flex-1">{{ c.name }} <span class="text-zinc-600 dark:text-zinc-400">{{ c.label }}</span></span><span class="text-[15px] text-zinc-500">약함 {{ c.point }}점</span>
        </li>
        <li v-for="(c, i) in example.resist" :key="`r${i}`" class="flex min-h-11 items-center px-4 py-2">
          <span class="flex-1">{{ c.name }} <span class="text-zinc-600 dark:text-zinc-400">{{ c.label }}</span></span><span class="text-[15px] text-zinc-500">견딤 {{ c.point }}점</span>
        </li>
        <li class="flex min-h-11 items-center px-4 py-2 font-semibold">
          <span class="flex-1">약함 {{ example.row.weak_weight }} · 견딤 {{ example.row.resist_weight }}</span><span class="tabular-nums">차 {{ signed(net(example.row)) }} → {{ STATUS_LABEL[statusOf(example.row, weakSpots)] }}</span>
        </li>
      </ul>
    </template>

    <h3 class="mt-7 mb-1.5 px-4 text-[13px] font-medium text-zinc-500">타입별 점수</h3>
    <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div class="grid grid-cols-[1fr_2.5rem_2.5rem_3.25rem] items-center gap-1 py-1.5 text-xs text-zinc-500">
        <span>타입</span><span class="text-right">약함</span><span class="text-right">견딤</span><span class="text-right">차</span>
      </div>
      <ul>
        <li
          v-for="r in table"
          :key="r.w.attack_type"
          class="grid min-h-10 grid-cols-[1fr_2.5rem_2.5rem_3.25rem] items-center gap-1 border-t border-zinc-100 first:border-t-0 dark:border-zinc-800"
          :class="r.status === 'ok' ? 'text-zinc-500' : ''"
        >
          <span class="flex items-center gap-2">
            <TypeBadge :type="r.w.attack_type" size="lg" />
            <span v-if="r.status !== 'ok'" class="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 dark:text-zinc-100">
              <i class="size-2 rounded-full" :class="r.status === 'weak' ? 'bg-red-600 dark:bg-red-400' : 'bg-amber-600 dark:bg-amber-400'" />{{ STATUS_LABEL[r.status] }}
            </span>
          </span>
          <span class="text-right tabular-nums">{{ r.w.weak_weight }}</span>
          <span class="text-right tabular-nums">{{ r.w.resist_weight }}</span>
          <span class="text-right font-semibold tabular-nums">{{ signed(r.net) }}</span>
        </li>
      </ul>
      <div class="grid min-h-10 grid-cols-[1fr_2.5rem_2.5rem_3.25rem] items-center gap-1 border-t border-zinc-200 font-semibold dark:border-zinc-700">
        <span>합계 = 점수</span><span class="text-right tabular-nums">{{ sumW }}</span><span class="text-right tabular-nums">{{ sumR }}</span><span class="text-right tabular-nums">{{ signed(score) }}</span>
      </div>
    </div>
  </div>
</template>
