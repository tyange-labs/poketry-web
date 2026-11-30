<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import { analyze, fetchEvolutions, fetchPokedex, type Analysis, type EvolutionNode, type Pokemon } from "./api";
import { chainOf } from "./evolution";
import { addMember, MAX_TEAM, parseTeam, replaceMember, teamSearch } from "./team";
import EvolutionDialog from "./components/EvolutionDialog.vue";
import MemberSwapList from "./components/MemberSwapList.vue";
import PokemonPicker from "./components/PokemonPicker.vue";
import SlotPlanView from "./components/SlotPlanView.vue";
import EntryBar, { type EntryStats } from "./components/EntryBar.vue";
import SturdyTypes from "./components/SturdyTypes.vue";
import WeaknessTable from "./components/WeaknessTable.vue";

const pokedex = shallowRef<Pokemon[]>([]);
const chains = shallowRef<EvolutionNode[]>([]);
const loadError = ref<string | null>(null);
const ready = ref(false);

const teamIds = ref<number[]>([]);
const analysis = shallowRef<Analysis | null>(null);
const analyzing = ref(false);
const analyzeError = ref<string | null>(null);
const shown = ref<Pokemon | null>(null);
const undoStack = ref<number[][]>([]);
const previous = shallowRef<EntryStats | null>(null);
const changedId = ref<number | null>(null);

const byId = computed(() => new Map(pokedex.value.map((p) => [p.id, p])));
const formsBySpecies = computed(() => {
  const map = new Map<number, Pokemon[]>();
  for (const p of pokedex.value) map.set(p.species_id, [...(map.get(p.species_id) ?? []), p]);
  return map;
});
const team = computed(() => teamIds.value.map((id) => byId.value.get(id)).filter((p): p is Pokemon => !!p));
const full = computed(() => teamIds.value.length >= MAX_TEAM);
const shownChain = computed(() => (shown.value ? chainOf(chains.value, shown.value.species_id) : undefined));
const stats = computed<EntryStats | null>(() =>
  analysis.value && teamIds.value.length ? { weakSpots: analysis.value.weak_spots, score: analysis.value.score } : null,
);

onMounted(async () => {
  try {
    const [dex, evo] = await Promise.all([fetchPokedex(), fetchEvolutions()]);
    pokedex.value = dex;
    chains.value = evo;
    teamIds.value = parseTeam(location.search, (id) => byId.value.has(id));
    ready.value = true;
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e);
  }
});

let controller: AbortController | null = null;
watch(teamIds, async (ids) => {
  history.replaceState(null, "", `${location.pathname}${teamSearch(location.search, ids)}${location.hash}`);
  controller?.abort();
  analyzeError.value = null;
  if (!ids.length) {
    analysis.value = null;
    analyzing.value = false;
    return;
  }
  const mine = (controller = new AbortController());
  analyzing.value = true;
  try {
    analysis.value = await analyze(ids, mine.signal);
  } catch (e) {
    if (mine.signal.aborted) return;
    analyzeError.value = e instanceof Error ? e.message : String(e);
  } finally {
    if (controller === mine) analyzing.value = false;
  }
});

function change(next: number[], changed: number | null) {
  if (next.join() === teamIds.value.join()) return;
  undoStack.value = [...undoStack.value.slice(-19), teamIds.value];
  previous.value = stats.value;
  changedId.value = changed;
  teamIds.value = next;
}
function add(id: number) {
  change(addMember(teamIds.value, id), id);
}
function remove(id: number) {
  change(
    teamIds.value.filter((x) => x !== id),
    null,
  );
}
function swap(out: number, incoming: number) {
  change(replaceMember(teamIds.value, out, incoming), incoming);
}
function clear() {
  change([], null);
}
function undo() {
  const last = undoStack.value.at(-1);
  if (!last) return;
  undoStack.value = undoStack.value.slice(0, -1);
  previous.value = stats.value;
  changedId.value = null;
  teamIds.value = last;
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 pt-6 pb-48">
    <header class="mb-6">
      <h1 class="text-2xl font-bold tracking-tight">poketry</h1>
      <p class="mt-1 text-sm text-zinc-500">포켓몬 레전드 Z-A 엔트리의 타입 약점을 찾고, 보완할 포켓몬을 추천해요.</p>
    </header>

    <p v-if="loadError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
      도감을 불러오지 못했어요: {{ loadError }}
    </p>
    <p v-else-if="!ready" class="text-sm text-zinc-400">도감을 불러오는 중…</p>

    <main v-else class="space-y-8">
      <p v-if="analyzeError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        분석하지 못했어요: {{ analyzeError }}
      </p>

      <div
        v-if="teamIds.length && analysis"
        class="grid gap-6 transition-opacity lg:grid-cols-[minmax(0,1fr)_18rem]"
        :class="analyzing ? 'opacity-50' : ''"
        :aria-busy="analyzing"
      >
        <WeaknessTable :weaknesses="analysis.weaknesses" :weak-spots="analysis.weak_spots" :score="analysis.score" />
        <SturdyTypes :weaknesses="analysis.weaknesses" />
      </div>

      <div class="grid gap-8 lg:grid-cols-2">
        <div class="space-y-6">
          <PokemonPicker :all="pokedex" :team-ids="teamIds" @pick="add" @info="shown = $event" />
        </div>

        <div class="space-y-6 transition-opacity" :class="analyzing ? 'opacity-50' : ''" :aria-busy="analyzing">
          <div
            v-if="!teamIds.length"
            class="rounded-2xl border-2 border-dashed border-zinc-200 p-8 text-center text-sm leading-relaxed text-zinc-400 dark:border-zinc-800"
          >
            왼쪽에서 포켓몬을 골라 팀을 만들면<br />공격 타입별 약점과 추천이 나와요.
          </div>
          <template v-else-if="analysis">
            <SlotPlanView v-if="analysis.plan" :plan="analysis.plan" :team-ids="teamIds" @pick="add" @info="shown = $event" />
            <MemberSwapList
              v-else
              :members="analysis.member_swaps ?? []"
              :spot-count="analysis.weak_spots.length"
              :team-size="teamIds.length"
              @swap="swap"
              @info="shown = $event"
            />
          </template>
        </div>
      </div>
    </main>

    <footer class="mt-12 text-xs leading-relaxed text-zinc-400">
      비공식 팬 도구예요. 포켓몬 이미지는 <a class="underline" href="https://github.com/PokeAPI/sprites">PokeAPI/sprites</a>에서 가져오며,
      Pokémon © Nintendo · Creatures · GAME FREAK.
    </footer>

    <EntryBar
      v-if="ready"
      :team="team"
      :stats="stats"
      :previous="previous"
      :changed-id="changedId"
      :analyzing="analyzing"
      :can-undo="undoStack.length > 0"
      @remove="remove"
      @info="shown = $event"
      @undo="undo"
      @clear="clear"
    />

    <EvolutionDialog
      v-if="shown"
      :pokemon="shown"
      :chain="shownChain"
      :forms="formsBySpecies"
      :team-ids="teamIds"
      :full="full"
      @close="shown = null"
      @pick="add"
      @info="shown = $event"
    />
  </div>
</template>
