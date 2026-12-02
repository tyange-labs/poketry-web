<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { reactive, watch } from "vue";
import type { EvolutionNode, Pokemon, WeakFix, WeakFixOption } from "../api";
import { evolutionLines } from "../evolution";
import PickPill from "./PickPill.vue";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ fixes: WeakFix[]; team: Pokemon[]; chains: EvolutionNode[]; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();

const FIRST_MEMBERS = 2;
const FIRST_OPTIONS = 2;
const FIRST_POKEMON = 6;
const openFix = reactive(new Set<string>());
const openMember = reactive(new Set<string>());
const openOption = reactive(new Set<string>());
watch(
  () => props.fixes,
  () => {
    openFix.clear();
    openMember.clear();
    openOption.clear();
  },
);

const names = (ids: number[]) => ids.map((id) => props.team.find((p) => p.id === id)?.name ?? "").filter(Boolean).join(", ");

// 진화로 이어지는 후보는 한 알약으로 묶고, 이미 팀에 있는 포켓몬은 뺀다.
function linesOf(o: WeakFixOption): Pokemon[][] {
  return evolutionLines(
    o.pokemon.filter((p) => !props.teamIds.includes(p.id)),
    props.chains,
  );
}
const memberKey = (type: string, out: number) => `${type}:${out}`;
const optionKey = (type: string, out: number, o: WeakFixOption) => `${type}:${out}:${o.types.join("/")}`;
function toggle(set: Set<string>, key: string) {
  if (set.has(key)) set.delete(key);
  else set.add(key);
}
const effect = (fix: WeakFix, o: WeakFixOption) => (o.weak_after === 0 ? `${fix.weak_type} 약점 해결` : `${fix.weak_type} 약점 ${fix.weak_members.length}명 → ${o.weak_after}명`);
</script>

<template>
  <section v-if="fixes.length" aria-label="약점 보완 추천">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">약점 보완 추천</h2>
    <p class="mb-2 px-4 text-[12px] leading-relaxed text-zinc-500">위험 타입마다, 그 타입에 약한 팀원을 그 타입을 반감·무효로 받는 포켓몬으로 바꾸는 방법이에요.</p>
    <AnimatePresence as="ol" mode="popLayout" :initial="false" class="space-y-3">
      <m.li
        v-for="fix in fixes"
        :key="fix.weak_type"
        layout
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.96 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 34 }"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <TypeBadge :type="fix.weak_type" size="xl" />
          <span class="text-[13px] text-zinc-500">약점 {{ fix.weak_members.length }}명 · {{ names(fix.weak_members) }}</span>
        </div>
        <p v-if="!fix.members.length" class="mt-2 text-sm text-zinc-500">한 마리만 바꿔서는 이 타입을 보완하기 어려워요.</p>

        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="mem in openFix.has(fix.weak_type) ? fix.members : fix.members.slice(0, FIRST_MEMBERS)"
            :key="mem.remove.id"
            layout
            :initial="{ opacity: 0, y: -8 }"
            :animate="{ opacity: 1, y: 0 }"
            :exit="{ opacity: 0 }"
            :transition="{ type: 'spring', stiffness: 400, damping: 36 }"
            class="py-2.5"
          >
            <m.button
              type="button"
              class="flex items-center gap-2 text-left"
              title="진화 계통 보기"
              :while-tap="{ scale: 0.97 }"
              :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
              @click="$emit('info', mem.remove)"
            >
              <PokeSprite :pokemon="mem.remove" :size="36" />
              <span class="text-sm"><span class="font-semibold">{{ mem.remove.name }}</span>을(를) 빼고</span>
            </m.button>

            <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-1 space-y-2">
              <m.li
                v-for="o in openMember.has(memberKey(fix.weak_type, mem.remove.id)) ? mem.options : mem.options.slice(0, FIRST_OPTIONS)"
                :key="o.types.join('/')"
                layout
                :initial="{ opacity: 0, y: -6 }"
                :animate="{ opacity: 1, y: 0 }"
                :exit="{ opacity: 0 }"
                :transition="{ type: 'spring', stiffness: 400, damping: 36 }"
              >
                <div class="flex flex-wrap items-center gap-1 text-xs">
                  <TypeBadge v-for="t in o.types" :key="t" :type="t" />
                  <span class="ml-1 font-medium text-emerald-700 dark:text-emerald-400">{{ effect(fix, o) }}</span>
                  <span v-if="o.fills.length > 1" class="text-zinc-500">· 함께 해결 {{ o.fills.filter((t) => t !== fix.weak_type).join("·") }}</span>
                  <span v-if="o.opens.length" class="text-red-600 dark:text-red-400">· 새 위험 {{ o.opens.join("·") }}</span>
                </div>
                <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-1.5 flex flex-wrap gap-2.5">
                  <m.li
                    v-for="(line, idx) in openOption.has(optionKey(fix.weak_type, mem.remove.id, o)) ? linesOf(o) : linesOf(o).slice(0, FIRST_POKEMON)"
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
                  class="mt-0.5 min-h-11 rounded-full px-3 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  :while-tap="{ scale: 0.94 }"
                  :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
                  @click="toggle(openOption, optionKey(fix.weak_type, mem.remove.id, o))"
                >
                  {{ openOption.has(optionKey(fix.weak_type, mem.remove.id, o)) ? "접기" : `외 ${linesOf(o).length - FIRST_POKEMON}개` }}
                </m.button>
              </m.li>
            </AnimatePresence>
            <m.button
              v-if="mem.options.length > FIRST_OPTIONS"
              type="button"
              class="mt-1 w-full rounded-xl py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              :while-tap="{ scale: 0.97 }"
              :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
              @click="toggle(openMember, memberKey(fix.weak_type, mem.remove.id))"
            >
              {{ openMember.has(memberKey(fix.weak_type, mem.remove.id)) ? "접기" : `다른 타입 조합 ${mem.options.length - FIRST_OPTIONS}개 더 보기` }}
            </m.button>
          </m.li>
        </AnimatePresence>
        <m.button
          v-if="fix.members.length > FIRST_MEMBERS"
          type="button"
          class="w-full rounded-xl py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          :while-tap="{ scale: 0.97 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="toggle(openFix, fix.weak_type)"
        >
          {{ openFix.has(fix.weak_type) ? "접기" : `다른 팀원 ${fix.members.length - FIRST_MEMBERS}명으로 바꾸는 방법 보기` }}
        </m.button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
