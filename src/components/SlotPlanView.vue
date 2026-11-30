<script setup lang="ts">
import { reactive, watch } from "vue";
import type { Pokemon, SlotPlan } from "../api";
import MonCard from "./MonCard.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ plan: SlotPlan; teamIds: number[] }>();
defineEmits<{ pick: [id: number]; info: [pokemon: Pokemon] }>();

const FIRST_PICKS = 6;
const open = reactive(new Set<number>());
watch(
  () => props.plan,
  () => open.clear(),
);
function toggle(i: number) {
  if (open.has(i)) open.delete(i);
  else open.add(i);
}
</script>

<template>
  <section>
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">빈자리 추천</h2>
      <span class="text-xs text-zinc-400">다 채우면 약점 {{ plan.spot_count }}개 · 점수 {{ plan.score }}</span>
    </div>
    <ol class="space-y-3">
      <li
        v-for="(slot, i) in plan.slots"
        :key="i"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs font-semibold text-zinc-400">자리 {{ i + 1 }}</span>
          <TypeBadge v-for="t in slot.slot_types" :key="t" :type="t" />
        </div>
        <p class="mt-1.5 text-xs leading-relaxed text-zinc-500">
          <template v-if="slot.covers.length">
            지금 약점 중
            <span v-for="t in slot.covers" :key="t" class="mx-0.5 inline-block align-middle"><TypeBadge :type="t" small /></span>
            을(를) 견뎌요.
          </template>
          <template v-if="slot.spot_increase_if_removed > 0">
            이 자리를 비우면 약점이 {{ slot.spot_increase_if_removed }}개 늘어요.
          </template>
          <template v-else-if="!slot.covers.length">약점 수는 그대로지만 전체 내성을 높여요.</template>
        </p>
        <ul class="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          <li v-for="p in open.has(i) ? slot.picks : slot.picks.slice(0, FIRST_PICKS)" :key="p.id">
            <MonCard
              :pokemon="p"
              :disabled="teamIds.includes(p.id)"
              action="팀에 넣기"
              @pick="$emit('pick', p.id)"
              @info="$emit('info', p)"
            />
          </li>
        </ul>
        <button
          v-if="slot.picks.length > FIRST_PICKS"
          type="button"
          class="mt-1.5 w-full rounded-xl py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          @click="toggle(i)"
        >
          {{ open.has(i) ? "접기" : `같은 타입 ${slot.picks.length - FIRST_PICKS}마리 더 보기` }}
        </button>
      </li>
    </ol>
    <p class="mt-2 text-xs text-zinc-400">같은 타입 조합 안에서는 잡기 쉬운(포획률 높은) 순서예요.</p>
  </section>
</template>
