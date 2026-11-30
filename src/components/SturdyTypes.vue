<script setup lang="ts">
import { computed } from "vue";
import type { WeaknessRow } from "../api";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ weaknesses: WeaknessRow[] }>();
const MIN = 3;
const PIPS = 4;
const rows = computed(() =>
  props.weaknesses
    .filter((w) => w.resist_weight >= MIN)
    .sort((a, b) => b.resist_weight - a.resist_weight)
    .map((w) => ({ type: w.attack_type, r: w.resist_weight })),
);
</script>

<template>
  <section class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">든든한 타입</h2>
      <span class="text-xs text-zinc-400">견딤 {{ MIN }} 이상</span>
    </div>
    <ul v-if="rows.length" class="space-y-1.5">
      <li
        v-for="row in rows"
        :key="row.type"
        class="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 dark:border-zinc-800"
      >
        <TypeBadge :type="row.type" />
        <span class="flex items-center gap-2">
          <span class="flex gap-0.5" aria-hidden="true">
            <i
              v-for="n in PIPS"
              :key="n"
              class="size-2 rounded-xs border-[1.5px] border-emerald-500"
              :class="n <= row.r ? 'bg-emerald-500' : ''"
            />
          </span>
          <span class="text-xs font-semibold tabular-nums">견딤 {{ row.r }}</span>
        </span>
      </li>
    </ul>
    <p v-else class="text-sm text-zinc-400">아직 두드러지게 든든한 타입이 없어요.</p>
    <p class="mt-2 text-xs text-zinc-400">나머지 타입은 평범해요. 약점이 아니면 숫자만 봐도 충분해요.</p>
  </section>
</template>
