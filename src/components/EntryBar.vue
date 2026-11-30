<script setup lang="ts">
import { computed } from "vue";
import type { Pokemon } from "../api";
import { MAX_TEAM } from "../team";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

export interface EntryStats {
  weakSpots: string[];
  score: number;
}

const props = defineProps<{
  team: Pokemon[];
  stats: EntryStats | null;
  previous: EntryStats | null;
  changedId: number | null;
  analyzing: boolean;
  canUndo: boolean;
}>();
defineEmits<{ remove: [id: number]; info: [pokemon: Pokemon]; undo: []; clear: [] }>();

const empty = computed(() => MAX_TEAM - props.team.length);
const weakDelta = computed(() =>
  props.stats && props.previous ? props.stats.weakSpots.length - props.previous.weakSpots.length : 0,
);
const scoreDelta = computed(() => (props.stats && props.previous ? props.stats.score - props.previous.score : 0));

function signed(n: number) {
  return n > 0 ? `+${n}` : `${n}`;
}
</script>

<template>
  <div
    class="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_24px_rgb(0_0_0/0.06)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90"
    aria-label="내 엔트리"
  >
    <div class="mx-auto max-w-6xl px-4 py-2">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" aria-live="polite">
        <span class="font-semibold">내 엔트리 {{ team.length }}/{{ MAX_TEAM }}</span>
        <template v-if="stats">
          <span class="flex flex-wrap items-center gap-1">
            <span :class="stats.weakSpots.length ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'">
              약점 {{ stats.weakSpots.length }}개
            </span>
            <span
              v-if="weakDelta"
              class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
              :class="weakDelta < 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'"
              >{{ signed(weakDelta) }}</span
            >
            <TypeBadge v-for="t in stats.weakSpots" :key="t" :type="t" small />
          </span>
          <span class="flex items-center gap-1 text-zinc-600 dark:text-zinc-300">
            점수 <span class="font-semibold tabular-nums">{{ stats.score }}</span>
            <span
              v-if="scoreDelta"
              class="rounded-full px-1.5 text-xs font-semibold tabular-nums"
              :class="scoreDelta > 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'"
              >{{ signed(scoreDelta) }}</span
            >
          </span>
        </template>
        <span v-else-if="!team.length" class="text-xs text-zinc-400">포켓몬을 고르면 약점과 점수가 여기 나와요</span>
        <span v-if="analyzing" class="text-xs text-zinc-400">계산 중…</span>
        <span class="ml-auto flex gap-1">
          <button
            v-if="canUndo"
            type="button"
            class="rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            @click="$emit('undo')"
          >
            되돌리기
          </button>
          <button
            v-if="team.length"
            type="button"
            class="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950"
            @click="$emit('clear')"
          >
            비우기
          </button>
        </span>
      </div>

      <ul class="mt-1.5 grid grid-cols-6 gap-1.5">
        <li
          v-for="p in team"
          :key="p.id"
          class="relative flex flex-col items-center rounded-xl border bg-white px-0.5 pb-1 transition dark:bg-zinc-900"
          :class="p.id === changedId ? 'border-emerald-400 ring-2 ring-emerald-300 dark:ring-emerald-700' : 'border-zinc-200 dark:border-zinc-800'"
        >
          <button
            type="button"
            class="absolute top-0 right-0 flex size-5 items-center justify-center rounded-full text-xs text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950"
            :aria-label="`${p.name} 빼기`"
            @click="$emit('remove', p.id)"
          >
            ×
          </button>
          <button type="button" class="flex w-full flex-col items-center" :title="`${p.name} 진화 계통 보기`" @click="$emit('info', p)">
            <PokeSprite :pokemon="p" :size="48" />
            <span class="w-full truncate text-center text-[11px] leading-tight">{{ p.name }}</span>
          </button>
        </li>
        <li
          v-for="n in empty"
          :key="`empty-${n}`"
          class="flex min-h-16 items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 text-[11px] text-zinc-400 dark:border-zinc-800"
        >
          빈자리
        </li>
      </ul>
    </div>
  </div>
</template>
