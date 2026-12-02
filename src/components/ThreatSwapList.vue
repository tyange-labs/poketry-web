<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { reactive, watch } from "vue";
import type { EvolutionNode, Pokemon, ThreatSwapOption, ThreatSwaps } from "../api";
import { evolutionLines } from "../evolution";
import PickPill from "./PickPill.vue";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ swaps: ThreatSwaps[]; worst: number; teamSize: number; chains: EvolutionNode[]; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();

const FIRST_OPTIONS = 3;
const FIRST_POKEMON = 6;
const openMembers = reactive(new Set<number>());
const openOptions = reactive(new Set<string>());
watch(
  () => props.swaps,
  () => {
    openMembers.clear();
    openOptions.clear();
  },
);

// 진화로 이어지는 후보는 한 알약으로 묶고, 이미 팀에 있는 포켓몬은 뺀다.
function linesOf(o: ThreatSwapOption): Pokemon[][] {
  return evolutionLines(
    o.pokemon.filter((p) => !props.teamIds.includes(p.id)),
    props.chains,
  );
}
const optionKey = (out: number, o: ThreatSwapOption) => `${out}:${o.types.join("/")}`;
function toggle<T>(set: Set<T>, key: T) {
  if (set.has(key)) set.delete(key);
  else set.add(key);
}
</script>

<template>
  <section v-if="swaps.length" aria-label="위협을 줄이는 교체">
    <div class="mb-1.5 flex items-baseline justify-between gap-2 px-4">
      <h2 class="text-[13px] font-medium text-zinc-500">위협을 줄이려면</h2>
      <span class="text-xs text-zinc-400 tabular-nums">지금 가장 위험한 조합 {{ worst }}/{{ teamSize }}명 약함</span>
    </div>
    <AnimatePresence as="ol" mode="popLayout" :initial="false" class="space-y-3">
      <m.li
        v-for="mem in swaps"
        :key="mem.remove.id"
        layout
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.96 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 34 }"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <m.button
          type="button"
          class="flex items-center gap-2 text-left"
          title="진화 계통 보기"
          :while-tap="{ scale: 0.97 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="$emit('info', mem.remove)"
        >
          <PokeSprite :pokemon="mem.remove" :size="44" />
          <span class="text-sm">
            <span class="font-semibold">{{ mem.remove.name }}</span>을(를) 빼면
            <span class="text-zinc-500 tabular-nums">가장 위험한 조합 {{ worst }} → 최소 {{ mem.options[0]?.worst }}명</span>
          </span>
        </m.button>

        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="o in openMembers.has(mem.remove.id) ? mem.options : mem.options.slice(0, FIRST_OPTIONS)"
            :key="o.types.join('/')"
            layout
            :initial="{ opacity: 0, y: -8 }"
            :animate="{ opacity: 1, y: 0 }"
            :exit="{ opacity: 0 }"
            :transition="{ type: 'spring', stiffness: 400, damping: 36 }"
            class="py-2"
          >
            <div class="flex flex-wrap items-center gap-1 text-xs">
              <TypeBadge v-for="t in o.types" :key="t" :type="t" />
              <span class="ml-1 text-zinc-500 tabular-nums">가장 위험한 조합 {{ o.worst }}/{{ teamSize }}명 · 그런 조합 {{ o.at_worst }}개</span>
            </div>
            <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-2 flex flex-wrap gap-2.5">
              <m.li
                v-for="(line, idx) in openOptions.has(optionKey(mem.remove.id, o)) ? linesOf(o) : linesOf(o).slice(0, FIRST_POKEMON)"
                :key="line[0]!.id"
                layout
                :initial="{ opacity: 0, scale: 0.9 }"
                :animate="{ opacity: 1, scale: 1 }"
                :exit="{ opacity: 0, scale: 0.9 }"
                :transition="{ type: 'spring', stiffness: 420, damping: 36, layout: { type: 'spring', stiffness: 380, damping: 36, delay: Math.max(0, idx - FIRST_POKEMON) * 0.04 } }"
              >
                <PickPill :line="line" @pick="(id) => $emit('swap', mem.remove.id, id)" />
              </m.li>
            </AnimatePresence>
            <m.button
              v-if="linesOf(o).length > FIRST_POKEMON"
              type="button"
              class="mt-1 min-h-11 rounded-full px-3 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              :while-tap="{ scale: 0.94 }"
              :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
              @click="toggle(openOptions, optionKey(mem.remove.id, o))"
            >
              {{ openOptions.has(optionKey(mem.remove.id, o)) ? "접기" : `외 ${linesOf(o).length - FIRST_POKEMON}개` }}
            </m.button>
          </m.li>
        </AnimatePresence>
        <m.button
          v-if="mem.options.length > FIRST_OPTIONS"
          type="button"
          class="mt-1 w-full rounded-xl py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          :while-tap="{ scale: 0.97 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="toggle(openMembers, mem.remove.id)"
        >
          {{ openMembers.has(mem.remove.id) ? "접기" : `다른 타입 조합 ${mem.options.length - FIRST_OPTIONS}개 더 보기` }}
        </m.button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
