<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, reactive, watch } from "vue";
import type { AddOrigin } from "../flight";
import type { EvolutionNode, Pokemon, SlotPlan } from "../api";
import { evolutionLines } from "../evolution";
import PickPill from "./PickPill.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ plan: SlotPlan; chains: EvolutionNode[]; teamIds: number[]; taken: Set<number> }>();
defineEmits<{ pick: [id: number, origin?: AddOrigin] }>();

const FIRST_LINES = 8;
const open = reactive(new Set<number>());
watch(
  () => props.plan,
  () => open.clear(),
);
function toggle(i: number) {
  if (open.has(i)) open.delete(i);
  else open.add(i);
}

// 진화로 이어지는 후보는 한 알약으로 묶는다. 이미 팀에 있는 포켓몬은 뺀다.
const slots = computed(() =>
  props.plan.slots.map((slot) => {
    const picks: Pokemon[] = slot.picks.filter((p) => !props.teamIds.includes(p.id));
    return { slot, lines: evolutionLines(picks, props.chains) };
  }),
);
</script>

<template>
  <section>
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">채우려면</h2>
    <ol class="space-y-3">
      <li v-for="({ slot, lines }, i) in slots" :key="i" class="rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <div class="space-y-3 px-4 py-4">
          <p class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <TypeBadge v-for="t in slot.slot_types" :key="t" :type="t" size="xl" />
          </p>
          <p v-if="slot.covers.length || slot.opens?.length" class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[17px]">
            <template v-if="slot.covers.length">
              <TypeBadge v-for="t in slot.covers" :key="t" :type="t" size="lg" />
              <span>해결</span>
            </template>
            <template v-if="slot.opens?.length">
              <span class="text-[15px] text-zinc-500">· 새 위험</span>
              <TypeBadge v-for="t in slot.opens" :key="t" :type="t" size="lg" />
            </template>
          </p>
        </div>
        <div class="border-t border-zinc-100 px-4 pt-3 pb-4 dark:border-zinc-800">
          <!-- 후보가 들어가거나 새로 계산될 때 나머지 알약이 부드럽게 자리를 옮긴다 -->
          <AnimatePresence v-if="lines.length" as="ul" mode="popLayout" :initial="false" class="flex flex-wrap gap-2.5">
            <m.li
              v-for="(line, idx) in open.has(i) ? lines : lines.slice(0, FIRST_LINES)"
              :key="line[0]!.id"
              layout
              :class="line.some((p) => taken.has(p.id)) ? 'pointer-events-none' : ''"
              :initial="{ opacity: 0, scale: 0.9 }"
              :animate="line.some((p) => taken.has(p.id)) ? { opacity: 0, scale: 0.85 } : { opacity: 1, scale: 1 }"
              :exit="{ opacity: 0, scale: 0.9 }"
              :transition="{ type: 'spring', stiffness: 420, damping: 36, layout: { type: 'spring', stiffness: 380, damping: 36, delay: idx * 0.04 } }"
            >
              <PickPill :line="line" :disabled="line.some((p) => teamIds.includes(p.id))" @pick="(id, origin) => $emit('pick', id, origin)" />
            </m.li>
          </AnimatePresence>
          <p v-else class="text-sm text-zinc-500">넣을 수 있는 포켓몬이 없어요.</p>
          <m.button
            v-if="lines.length > FIRST_LINES"
            type="button"
            class="mt-2 min-h-11 w-full rounded-xl text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            :while-tap="{ scale: 0.97 }"
            :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
            @click="toggle(i)"
          >
            {{ open.has(i) ? "접기" : `${lines.length - FIRST_LINES}개 더 보기` }}
          </m.button>
        </div>
      </li>
    </ol>
  </section>
</template>
