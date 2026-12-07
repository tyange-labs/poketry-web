<script setup lang="ts">
import { X } from "@lucide/vue";
import { computed, onMounted, onUnmounted, ref } from "vue";
import { fetchMoves, type Analysis, type LearnMove, type Pokemon } from "../api";
import { defenseOf, type Defense } from "../cheat";
import { TYPES } from "../types";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ pokemon: Pokemon; analysis: Analysis | null }>();
const emit = defineEmits<{ close: []; replace: [pokemon: Pokemon]; evolution: [pokemon: Pokemon]; remove: [pokemon: Pokemon] }>();

// 네이티브 <dialog>: showModal()이 포커스 가두기·Esc·뒤 화면 비활성을 맡는다.
const el = ref<HTMLDialogElement | null>(null);
onMounted(() => {
  el.value?.showModal();
  document.body.style.overflow = "hidden";
});
onUnmounted(() => (document.body.style.overflow = ""));
// 빈 곳(::backdrop)을 눌렀을 때만 닫는다. 안쪽을 눌러서 닫히지 않게 대상이 dialog 자신일 때만.
const onBackdrop = (e: MouseEvent) => {
  if (e.target === el.value) el.value?.close();
};

const GROUPS: { key: Defense; label: string; tone: string }[] = [
  { key: "weak4", label: "4배로 맞아요", tone: "text-red-700 dark:text-red-300" },
  { key: "weak", label: "2배로 맞아요", tone: "text-orange-700 dark:text-orange-300" },
  { key: "resist", label: "덜 맞아요", tone: "text-emerald-700 dark:text-emerald-300" },
  { key: "immune", label: "안 맞아요", tone: "text-sky-700 dark:text-sky-300" },
];
const defense = computed(() => {
  const a = props.analysis;
  if (!a) return null;
  return GROUPS.map((g) => ({ ...g, types: TYPES.filter((t) => defenseOf(a, t, props.pokemon.id) === g.key) })).filter((g) => g.types.length);
});

// 자속(자기 타입) 기술 중 피해가 큰 것만 몇 개.
type MoveState = { status: "loading" } | { status: "error" } | { status: "ready"; moves: LearnMove[] };
const moves = ref<MoveState>({ status: "loading" });
fetchMoves(props.pokemon.id)
  .then((d) => {
    const own = d.groups.filter((g) => g.own).flatMap((g) => g.moves);
    const damaging = own.filter((m) => m.class !== "status" && (m.power ?? 0) > 0);
    moves.value = { status: "ready", moves: damaging.sort((a, b) => (b.power ?? 0) - (a.power ?? 0)).slice(0, 6) };
  })
  .catch(() => (moves.value = { status: "error" }));
const classLabel = (c: LearnMove["class"]) => (c === "physical" ? "물리" : c === "special" ? "특수" : "변화");
</script>

<template>
  <dialog
    ref="el"
    :aria-label="`${pokemon.name} 정보`"
    class="m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-zinc-50 p-0 text-zinc-900 shadow-xl backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-3xl dark:bg-zinc-950 dark:text-zinc-100"
    @close="emit('close')"
    @click="onBackdrop"
  >
    <div class="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div class="flex items-start gap-3">
        <span class="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
          <PokeSprite :pokemon="pokemon" :size="72" />
        </span>
        <div class="min-w-0 flex-1 pt-1">
          <h2 class="truncate text-xl font-bold tracking-tight">{{ pokemon.name }}</h2>
          <p class="mt-1 flex flex-wrap gap-x-3"><TypeBadge v-for="t in pokemon.types" :key="t" :type="t" /></p>
          <p class="mt-1 text-xs text-zinc-500 tabular-nums">도감 번호 {{ pokemon.species_id }} · 포획률 {{ pokemon.capture_rate }}</p>
        </div>
        <form method="dialog">
          <button type="submit" class="flex size-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800" aria-label="닫기">
            <X :size="20" aria-hidden="true" />
          </button>
        </form>
      </div>

      <section class="mt-5" aria-label="받는 피해">
        <h3 class="mb-2 text-[13px] font-medium text-zinc-500">받는 피해</h3>
        <ul v-if="defense" class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
          <li v-for="g in defense" :key="g.key" class="flex gap-3 px-3 py-2.5">
            <span class="w-24 shrink-0 text-[13px] font-semibold" :class="g.tone">{{ g.label }}</span>
            <span class="flex flex-wrap gap-x-3 gap-y-1"><TypeBadge v-for="t in g.types" :key="t" :type="t" small /></span>
          </li>
        </ul>
        <p v-else class="text-sm text-zinc-500">분석하는 중이에요…</p>
        <p v-if="defense" class="mt-1.5 px-1 text-xs text-zinc-400">여기에 없는 타입은 보통(1배)으로 받아요.</p>
      </section>

      <section class="mt-5" aria-label="자속 기술">
        <h3 class="mb-2 text-[13px] font-medium text-zinc-500">세게 때리는 자속 기술</h3>
        <p v-if="moves.status === 'loading'" class="text-sm text-zinc-500">불러오는 중이에요…</p>
        <p v-else-if="moves.status === 'error'" class="text-sm text-red-600 dark:text-red-400">기술을 불러오지 못했어요.</p>
        <p v-else-if="!moves.moves.length" class="text-sm text-zinc-500">자속 공격 기술이 없어요.</p>
        <ul v-else class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
          <li v-for="mv in moves.moves" :key="mv.id" class="flex items-center gap-2 px-3 py-2 text-sm">
            <span class="min-w-0 flex-1 truncate font-medium">{{ mv.name }}</span>
            <TypeBadge :type="mv.type" small />
            <span class="w-8 text-xs text-zinc-500">{{ classLabel(mv.class) }}</span>
            <span class="w-9 text-right text-xs tabular-nums text-zinc-500">{{ mv.power }}</span>
          </li>
        </ul>
      </section>

      <div class="mt-5 grid grid-cols-3 gap-2">
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('evolution', pokemon)">진화 계통</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('replace', pokemon)">다른 포켓몬으로</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-red-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-red-400 dark:ring-zinc-800" @click="emit('remove', pokemon)">엔트리에서 빼기</button>
      </div>
    </div>
  </dialog>
</template>
