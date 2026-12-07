<script setup lang="ts">
import { X } from "@lucide/vue";
import { computed, onMounted, onUnmounted, ref } from "vue";
import { fetchMoves, type Analysis, type LearnMove, type MoveTypeGroup, type Pokemon } from "../api";
import { defenseOf } from "../cheat";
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

const GROUPS = [
  { key: "weak4", label: "×4", tone: "text-red-700 dark:text-red-300" },
  { key: "weak", label: "×2", tone: "text-orange-700 dark:text-orange-300" },
  { key: "resist", label: "×1/2", tone: "text-emerald-700 dark:text-emerald-300" },
  { key: "resist4", label: "×1/4", tone: "text-emerald-700 dark:text-emerald-300" },
  { key: "immune", label: "×0", tone: "text-sky-700 dark:text-sky-300" },
] as const;
const defense = computed(() => {
  const a = props.analysis;
  if (!a) return null;
  // 반감의 깊이는 서버가 준 팀원별 배율(resist_by)로 가른다.
  const bucket = (t: string): string => {
    const d = defenseOf(a, t, props.pokemon.id);
    if (d !== "resist") return d;
    const m = a.weaknesses.find((w) => w.attack_type === t)?.resist_by?.find((c) => c.pokemon_id === props.pokemon.id)?.multiplier;
    return m !== undefined && m <= 0.25 ? "resist4" : d;
  };
  return GROUPS.map((g) => ({ ...g, types: TYPES.filter((t) => bucket(t) === g.key) })).filter((g) => g.types.length);
});

const TABS = [
  { key: "defense", label: "받는 피해" },
  { key: "moves", label: "배울 수 있는 기술" },
] as const;
const tab = ref<"defense" | "moves">("defense");

// 배울 수 있는 기술 전체. 타입 칩으로 거르고, 피해 기술(위력 큰 순) 다음에 변화기.
type MoveState = { status: "loading" } | { status: "error" } | { status: "ready"; groups: MoveTypeGroup[] };
const moves = ref<MoveState>({ status: "loading" });
const chosen = ref<string>("");
fetchMoves(props.pokemon.id)
  .then((d) => (moves.value = { status: "ready", groups: d.groups }))
  .catch(() => (moves.value = { status: "error" }));
const groups = computed(() => (moves.value.status === "ready" ? moves.value.groups : []));
const total = computed(() => groups.value.reduce((n, g) => n + g.moves.length, 0));
const list = computed(() => {
  const all = groups.value.filter((g) => !chosen.value || g.type === chosen.value).flatMap((g) => g.moves);
  const rank = (m: LearnMove) => (m.class === "status" || !m.power ? -1 : m.power);
  return [...all].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name, "ko"));
});
const classLabel = (c: LearnMove["class"]) => (c === "physical" ? "물리" : c === "special" ? "특수" : "변화");
const how = (mv: LearnMove) => (mv.machine ? mv.machine.toUpperCase() : mv.level ? `Lv.${mv.level}` : "");
</script>

<template>
  <dialog
    ref="el"
    :aria-label="`${pokemon.name} 정보`"
    class="inset-x-0 m-0 mt-auto h-[min(85dvh,44rem)] w-auto max-w-none flex-col overflow-hidden rounded-t-3xl open:flex bg-zinc-50 p-0 text-zinc-900 shadow-2xl ring-1 ring-zinc-200 backdrop:bg-black/70 backdrop:backdrop-blur-[2px] dark:ring-zinc-700 sm:m-auto sm:w-full sm:max-w-md sm:rounded-3xl dark:bg-zinc-950 dark:text-zinc-100"
    @close="emit('close')"
    @click="onBackdrop"
  >
    <div class="flex min-h-0 flex-1 flex-col">
      <div class="flex shrink-0 items-start gap-3 px-4 pt-4">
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

      <div class="mt-4 flex shrink-0 gap-1 border-b border-zinc-200 px-4 dark:border-zinc-800" role="tablist" aria-label="정보 구분">
        <button
          v-for="t in TABS"
          :id="`tab-${t.key}`"
          :key="t.key"
          type="button"
          role="tab"
          class="-mb-px min-h-11 border-b-2 px-3 text-[15px] font-medium transition-colors"
          :class="tab === t.key ? 'border-(--accent) text-(--accent)' : 'border-transparent text-zinc-500'"
          :aria-selected="tab === t.key"
          :aria-controls="'panel'"
          @click="tab = t.key"
        >
          {{ t.label }}<span v-if="t.key === 'moves' && moves.status === 'ready'" class="ml-1 text-xs tabular-nums">{{ total }}</span>
        </button>
      </div>
      <div id="panel" role="tabpanel" :aria-labelledby="`tab-${tab}`" class="flex min-h-0 flex-1 flex-col">
        <div v-if="tab === 'defense'" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
      <section aria-label="받는 피해">
          <ul v-if="defense" class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
            <li v-for="g in defense" :key="g.key" class="flex gap-3 px-3 py-2.5">
              <span class="w-14 shrink-0 text-[15px] font-bold tabular-nums" :class="g.tone">{{ g.label }}</span>
              <span class="flex flex-wrap gap-x-3 gap-y-1"><TypeBadge v-for="t in g.types" :key="t" :type="t" small /></span>
            </li>
          </ul>
          <p v-else class="text-sm text-zinc-500">분석하는 중이에요…</p>
        </section>
        </div>
        <div v-else class="flex min-h-0 flex-1 flex-col">
      <section aria-label="배울 수 있는 기술" class="flex min-h-0 flex-1 flex-col">
          <p v-if="moves.status === 'loading'" class="px-4 py-4 text-sm text-zinc-500">불러오는 중이에요…</p>
          <p v-else-if="moves.status === 'error'" class="px-4 py-4 text-sm text-red-600 dark:text-red-400">기술을 불러오지 못했어요.</p>
          <p v-else-if="!total" class="px-4 py-4 text-sm text-zinc-500">배울 수 있는 기술 정보가 없어요.</p>
          <template v-else>
            <ul class="flex shrink-0 gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] [&>li]:shrink-0" role="group" aria-label="기술 타입">
              <li>
                <button
                  type="button"
                  class="min-h-8 rounded-full px-3 text-[13px] ring-1"
                  :class="!chosen ? 'bg-(--accent) text-white ring-transparent dark:text-zinc-950' : 'bg-white text-zinc-600 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800'"
                  :aria-pressed="!chosen"
                  @click="chosen = ''"
                >
                  전체
                </button>
              </li>
              <li v-for="g in groups" :key="g.type">
                <button
                  type="button"
                  class="flex min-h-8 items-center rounded-full px-2.5 ring-1"
                  :class="chosen === g.type ? 'bg-zinc-200 ring-zinc-400 dark:bg-zinc-800 dark:ring-zinc-500' : 'bg-white ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800'"
                  :aria-pressed="chosen === g.type"
                  @click="chosen = chosen === g.type ? '' : g.type"
                >
                  <TypeBadge :type="g.type" small />
                </button>
              </li>
            </ul>
            <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4"><ul class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
              <li v-for="mv in list" :key="mv.id" class="flex items-center gap-2 px-3 py-2 text-sm">
                <span class="min-w-0 flex-1 truncate font-medium">{{ mv.name }}</span>
                <TypeBadge :type="mv.type" small />
                <span class="w-8 text-xs text-zinc-500">{{ classLabel(mv.class) }}</span>
                <span class="w-8 text-right text-xs tabular-nums text-zinc-500">{{ mv.power ?? "–" }}</span>
                <span class="w-12 text-right text-xs tabular-nums text-zinc-400">{{ how(mv) }}</span>
              </li>
            </ul></div>
          </template>
        </section>
        </div>
      </div>

      <div class="grid shrink-0 grid-cols-3 gap-2 border-t border-zinc-200 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('evolution', pokemon)">진화 계통</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('replace', pokemon)">다른 포켓몬으로</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-red-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-red-400 dark:ring-zinc-800" @click="emit('remove', pokemon)">엔트리에서 빼기</button>
      </div>
    </div>
  </dialog>
</template>
