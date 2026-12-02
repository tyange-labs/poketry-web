<script setup lang="ts">
import { reactive, watch } from "vue";
import type { EvolutionNode, MemberSwaps, Pokemon, SwapOption } from "../api";
import { evolutionLines } from "../evolution";
import PickPill from "./PickPill.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ members: MemberSwaps[]; spotCount: number; teamSize: number; score: number; chains: EvolutionNode[]; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();

const FIRST_OPTIONS = 3;
const FIRST_POKEMON = 6;
const openMembers = reactive(new Set<number>());
const openOptions = reactive(new Set<string>());
watch(
  () => props.members,
  () => {
    openMembers.clear();
    openOptions.clear();
  },
);

// 진화로 이어지는 후보는 한 알약으로 묶고, 이미 팀에 있는 포켓몬은 뺀다(채우려면의 알약과 같은 모양).
function linesOf(o: SwapOption): Pokemon[][] {
  return evolutionLines(
    o.pokemon.filter((p) => !props.teamIds.includes(p.id)),
    props.chains,
  );
}

function toggle<T>(set: Set<T>, key: T) {
  if (set.has(key)) set.delete(key);
  else set.add(key);
}
</script>

<template>
  <!-- 추천할 교체가 없고 줄일 약점도 없으면 보여 줄 것이 없어서 구역째로 숨긴다 -->
  <section v-if="spotCount > 0 || members.length">
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">추천</h2>
      <span class="text-xs text-zinc-400">{{ spotCount > 0 ? `지금 약점 ${spotCount}개` : `지금 점수 ${score}` }}</span>
    </div>
    <p
      v-if="!members.length"
      class="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
    >
      한 마리만 바꿔서는 약점이 줄지 않아요.
    </p>
    <ol class="space-y-3">
      <li
        v-for="m in members"
        :key="m.remove.id"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <button type="button" class="flex items-center gap-2 text-left" title="진화 계통 보기" @click="$emit('info', m.remove)">
          <PokeSprite :pokemon="m.remove" :size="44" />
          <span class="text-sm">
            <span class="font-semibold">{{ m.remove.name }}</span>을(를) 빼면
            <span v-if="(m.options[0]?.spot_count ?? spotCount) < spotCount" class="text-zinc-500">약점 {{ spotCount }} → 최소 {{ m.options[0]?.spot_count }}</span>
            <span v-else class="text-zinc-500 tabular-nums">점수 {{ score }} → 최대 {{ m.options[0]?.score }}</span>
          </span>
        </button>

        <ul class="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          <li
            v-for="o in openMembers.has(m.remove.id) ? m.options : m.options.slice(0, FIRST_OPTIONS)"
            :key="o.types.join('/')"
            class="py-2"
          >
            <div class="flex flex-wrap items-center gap-1 text-xs">
              <TypeBadge v-for="t in o.types" :key="t" :type="t" />
              <span class="ml-1 text-zinc-500 tabular-nums"><template v-if="spotCount > 0">약점 {{ o.spot_count }}개 · </template>점수 {{ o.score }}</span>
            </div>
            <div v-if="o.fills.length || o.opens.length" class="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-zinc-400">
              <template v-if="o.fills.length">
                보완
                <TypeBadge v-for="t in o.fills" :key="t" :type="t" small />
              </template>
              <template v-if="o.opens.length">
                <span class="ml-1 text-red-500">새 약점</span>
                <TypeBadge v-for="t in o.opens" :key="t" :type="t" small />
              </template>
            </div>
            <ul class="mt-2 flex flex-wrap gap-2.5">
              <li
                v-for="line in openOptions.has(`${m.remove.id}:${o.types.join('/')}`) ? linesOf(o) : linesOf(o).slice(0, FIRST_POKEMON)"
                :key="line[0]!.id"
              >
                <PickPill :line="line" @pick="(id) => $emit('swap', m.remove.id, id)" />
              </li>
              <li v-if="linesOf(o).length > FIRST_POKEMON" class="flex items-center">
                <button
                  type="button"
                  class="min-h-11 rounded-full px-3 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  @click="toggle(openOptions, `${m.remove.id}:${o.types.join('/')}`)"
                >
                  {{ openOptions.has(`${m.remove.id}:${o.types.join("/")}`) ? "접기" : `외 ${linesOf(o).length - FIRST_POKEMON}개` }}
                </button>
              </li>
            </ul>
          </li>
        </ul>
        <button
          v-if="m.options.length > FIRST_OPTIONS"
          type="button"
          class="mt-1 w-full rounded-xl py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          @click="toggle(openMembers, m.remove.id)"
        >
          {{ openMembers.has(m.remove.id) ? "접기" : `다른 타입 조합 ${m.options.length - FIRST_OPTIONS}개 더 보기` }}
        </button>
      </li>
    </ol>
    <p v-if="members.length && members.length < teamSize" class="mt-2 text-xs text-zinc-400">
      다른 팀원은 바꿔도 약점이 줄지 않아요.
    </p>
  </section>
</template>
