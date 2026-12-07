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

// 반감을 ×1/2와 ×1/4로 가르려고만 쓰는 상성표(공격 타입 → 굉장함·별로·무효). 어느 칸에 넣을지는 서버 결과(defenseOf)가 정한다.
const CHART: Record<string, { x2?: string; x05?: string; x0?: string }> = {
  노말: { x05: "바위 강철", x0: "고스트" },
  불꽃: { x2: "풀 얼음 벌레 강철", x05: "불꽃 물 바위 드래곤" },
  물: { x2: "불꽃 땅 바위", x05: "물 풀 드래곤" },
  전기: { x2: "물 비행", x05: "전기 풀 드래곤", x0: "땅" },
  풀: { x2: "물 땅 바위", x05: "불꽃 풀 독 비행 벌레 드래곤 강철" },
  얼음: { x2: "풀 땅 비행 드래곤", x05: "불꽃 물 얼음 강철" },
  격투: { x2: "노말 얼음 바위 악 강철", x05: "독 비행 에스퍼 벌레 페어리", x0: "고스트" },
  독: { x2: "풀 페어리", x05: "독 땅 바위 고스트", x0: "강철" },
  땅: { x2: "불꽃 전기 독 바위 강철", x05: "풀 벌레", x0: "비행" },
  비행: { x2: "풀 격투 벌레", x05: "전기 바위 강철" },
  에스퍼: { x2: "격투 독", x05: "에스퍼 강철", x0: "악" },
  벌레: { x2: "풀 에스퍼 악", x05: "불꽃 격투 독 비행 고스트 강철 페어리" },
  바위: { x2: "불꽃 얼음 비행 벌레", x05: "격투 땅 강철" },
  고스트: { x2: "에스퍼 고스트", x05: "악", x0: "노말" },
  드래곤: { x2: "드래곤", x05: "강철", x0: "페어리" },
  악: { x2: "에스퍼 고스트", x05: "격투 악 페어리" },
  강철: { x2: "얼음 바위 페어리", x05: "불꽃 물 전기 강철" },
  페어리: { x2: "격투 드래곤 악", x05: "불꽃 독 강철" },
};
const against = (att: string, defTypes: string[]) =>
  defTypes.reduce((m, d) => {
    const c = CHART[att];
    return m * (c?.x0?.split(" ").includes(d) ? 0 : c?.x2?.split(" ").includes(d) ? 2 : c?.x05?.split(" ").includes(d) ? 0.5 : 1);
  }, 1);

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
  const bucket = (t: string): string => {
    const d = defenseOf(a, t, props.pokemon.id);
    return d === "resist" && against(t, props.pokemon.types) <= 0.25 ? "resist4" : d;
  };
  return GROUPS.map((g) => ({ ...g, types: TYPES.filter((t) => bucket(t) === g.key) })).filter((g) => g.types.length);
});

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
    class="inset-x-0 m-0 mt-auto max-h-[85dvh] w-auto max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-zinc-50 p-0 text-zinc-900 shadow-xl backdrop:bg-black/40 sm:m-auto sm:w-full sm:max-w-md sm:rounded-3xl dark:bg-zinc-950 dark:text-zinc-100"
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
            <span class="w-14 shrink-0 text-[15px] font-bold tabular-nums" :class="g.tone">{{ g.label }}</span>
            <span class="flex flex-wrap gap-x-3 gap-y-1"><TypeBadge v-for="t in g.types" :key="t" :type="t" small /></span>
          </li>
        </ul>
        <p v-else class="text-sm text-zinc-500">분석하는 중이에요…</p>
      </section>

      <section class="mt-5" aria-label="배울 수 있는 기술">
        <h3 class="mb-2 text-[13px] font-medium text-zinc-500">
          배울 수 있는 기술<span v-if="moves.status === 'ready'" class="ml-1 tabular-nums">{{ total }}</span>
        </h3>
        <p v-if="moves.status === 'loading'" class="text-sm text-zinc-500">불러오는 중이에요…</p>
        <p v-else-if="moves.status === 'error'" class="text-sm text-red-600 dark:text-red-400">기술을 불러오지 못했어요.</p>
        <p v-else-if="!total" class="text-sm text-zinc-500">배울 수 있는 기술 정보가 없어요.</p>
        <template v-else>
          <ul class="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="기술 타입">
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
          <ul class="max-h-72 divide-y divide-zinc-100 overflow-y-auto overscroll-contain rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
            <li v-for="mv in list" :key="mv.id" class="flex items-center gap-2 px-3 py-2 text-sm">
              <span class="min-w-0 flex-1 truncate font-medium">{{ mv.name }}</span>
              <TypeBadge :type="mv.type" small />
              <span class="w-8 text-xs text-zinc-500">{{ classLabel(mv.class) }}</span>
              <span class="w-8 text-right text-xs tabular-nums text-zinc-500">{{ mv.power ?? "–" }}</span>
              <span class="w-12 text-right text-xs tabular-nums text-zinc-400">{{ how(mv) }}</span>
            </li>
          </ul>
        </template>
      </section>

      <div class="mt-5 grid grid-cols-3 gap-2">
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('evolution', pokemon)">진화 계통</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800" @click="emit('replace', pokemon)">다른 포켓몬으로</button>
        <button type="button" class="min-h-11 rounded-xl bg-white text-[14px] font-medium text-red-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-red-400 dark:ring-zinc-800" @click="emit('remove', pokemon)">엔트리에서 빼기</button>
      </div>
    </div>
  </dialog>
</template>
