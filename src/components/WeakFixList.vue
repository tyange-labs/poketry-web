<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { reactive, watch } from "vue";
import type { EvolutionNode, Pokemon, WeakFix, WeakFixOption } from "../api";
import { evolutionLines } from "../evolution";
import { stickyClose, toggleAndFollow } from "../follow";
import { POP, stagger } from "../motion";
import FixMemberBlock from "./FixMemberBlock.vue";
import Fold from "./Fold.vue";
import PokeSprite from "./PokeSprite.vue";
import ShieldIcon from "./ShieldIcon.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ fixes: WeakFix[]; team: Pokemon[]; chains: EvolutionNode[]; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();

const FIRST_MEMBERS = 2;
const openFix = reactive(new Set<string>());
watch(
  () => props.fixes,
  () => openFix.clear(),
);

const membersOf = (ids: number[]) => ids.map((id) => props.team.find((p) => p.id === id)).filter((p): p is Pokemon => !!p);

// 진화로 이어지는 후보는 한 알약으로 묶고, 이미 팀에 있는 포켓몬은 뺀다. 선택지마다 한 번만 계산해 둔다.
const linesCache = new WeakMap<WeakFixOption, { ver: string; lines: Pokemon[][] }>();
function linesOf(o: WeakFixOption): Pokemon[][] {
  const ver = `${props.teamIds.join(",")}|${props.chains.length}`;
  const hit = linesCache.get(o);
  if (hit && hit.ver === ver) return hit.lines;
  const lines = evolutionLines(
    o.pokemon.filter((p) => !props.teamIds.includes(p.id)),
    props.chains,
  );
  linesCache.set(o, { ver, lines });
  return lines;
}
const flip = (type: string) => (openFix.has(type) ? openFix.delete(type) : openFix.add(type));
</script>

<template>
  <section v-if="fixes.length" aria-label="약점 보완 추천">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">약점 보완 추천</h2>
    <AnimatePresence as="ol" mode="popLayout" :initial="false" class="space-y-3">
      <m.li
        v-for="fix in fixes"
        :key="fix.weak_type"
        layout
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.96 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 34 }"
        data-fold-box
        class="scroll-mt-16 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <TypeBadge :type="fix.weak_type" size="xl" />
          <span
            class="rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="fix.danger ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'"
          >{{ fix.danger ? "위험" : "주의" }}</span>
          <span class="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
            <ShieldIcon kind="broken" :size="22" :label="`${fix.weak_type} 약점 ${fix.weak_members.length}명`" />
            <b class="text-[22px] leading-none tabular-nums">{{ fix.weak_members.length }}</b>
          </span>
          <span class="flex -space-x-2">
            <PokeSprite v-for="p in membersOf(fix.weak_members)" :key="p.id" :pokemon="p" :size="30" :title="p.name" />
          </span>
        </div>
        <p v-if="!fix.members.length" class="mt-2 text-sm text-zinc-500">한 마리만 바꿔서는 이 타입을 보완하기 어려워요.</p>

                <ul class="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          <li v-for="mem in fix.members.slice(0, FIRST_MEMBERS)" :key="mem.remove.id" class="py-3">
            <FixMemberBlock :member="mem" :weak-type="fix.weak_type" :lines-of="linesOf" @info="(p) => $emit('info', p)" @swap="(o, i) => $emit('swap', o, i)" />
          </li>
        </ul>
        <Fold :open="openFix.has(fix.weak_type)">
          <ul class="divide-y divide-zinc-100 border-t border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            <m.li
              v-for="(mem, i) in fix.members.slice(FIRST_MEMBERS)"
              :key="mem.remove.id"
              class="py-3"
              :initial="{ opacity: 0, y: 14 }"
              :animate="{ opacity: 1, y: 0, transition: { ...POP, delay: 0.1 + stagger(i, 0.06, 4) } }"
            >
              <FixMemberBlock :member="mem" :weak-type="fix.weak_type" :lines-of="linesOf" @info="(p) => $emit('info', p)" @swap="(o, i2) => $emit('swap', o, i2)" />
            </m.li>
          </ul>
        </Fold>
        <m.button
          v-if="fix.members.length > FIRST_MEMBERS"
          type="button"
          class="w-full rounded-xl py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          :class="openFix.has(fix.weak_type) ? stickyClose : ''"
          :while-tap="{ scale: 0.97 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="toggleAndFollow($event, openFix.has(fix.weak_type), () => flip(fix.weak_type))"
        >
          {{ openFix.has(fix.weak_type) ? "접기 ▲" : `다른 팀원 ${fix.members.length - FIRST_MEMBERS}명으로 바꾸는 방법 보기` }}
        </m.button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
