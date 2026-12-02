<script setup lang="ts">
import { AnimatePresence, LazyMotion, m, MotionConfig, useDragControls } from "motion-v";
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { analyze, fetchEvolutions, fetchPokedex, type Analysis, type EvolutionNode, type Pokemon } from "./api";
import { createAddChoreography } from "./addSequence";
import { chainOf } from "./evolution";
import { type AddOrigin, playFlight } from "./flight";
import type { EntryStats } from "./score";
import { loadBaseline, sameTeam, saveBaseline } from "./baseline";
import { buildPrompt } from "./prompt";
import { addMember, MAX_TEAM, parseTeam, replaceMember, teamSearch } from "./team";
import BaselineBar from "./components/BaselineBar.vue";
import FlightLayer from "./components/FlightLayer.vue";
import EvolutionDialog from "./components/EvolutionDialog.vue";
import MemberSwapList from "./components/MemberSwapList.vue";
import PokemonPicker from "./components/PokemonPicker.vue";
import OffenseView from "./components/OffenseView.vue";
import ScoreDetail from "./components/ScoreDetail.vue";
import ThreatSwapList from "./components/ThreatSwapList.vue";
import ThreatView from "./components/ThreatView.vue";
import SlotPlanView from "./components/SlotPlanView.vue";
import TeamGrid from "./components/TeamGrid.vue";
import Verdict from "./components/Verdict.vue";
import WhyWeak from "./components/WhyWeak.vue";

const pokedex = shallowRef<Pokemon[]>([]);
const chains = shallowRef<EvolutionNode[]>([]);
const loadError = ref<string | null>(null);
const ready = ref(false);

const teamIds = ref<number[]>([]);
const analysis = shallowRef<Analysis | null>(null);
// 화면에 보이는 분석 결과. 알약으로 넣는 연출이 도는 동안에는 바꾸지 않고, 끝난 뒤에 한 번에 반영해서 목록이 그때 재배치된다.
const shownAnalysis = shallowRef<Analysis | null>(null);
const choreo = createAddChoreography({ settleMs: 100 });
const { gate, pending, taken, landed } = choreo;
const analyzing = ref(false);
const analyzeError = ref<string | null>(null);
const shown = ref<Pokemon | null>(null);
const undoStack = ref<number[][]>([]);
const previous = shallowRef<EntryStats | null>(null);
const changedId = ref<number | null>(null);

// 기준 엔트리: 처음 6마리를 채운 엔트리를 기억해 두고, 포켓몬을 바꿔 보면서 그 기준과 비교한다. 사용자가 원할 때만 덮어쓴다.
const baselineIds = ref<number[] | null>(null);
const baselineAnalysis = shallowRef<Analysis | null>(null);
const baselineTeam = computed(() => (baselineIds.value ?? []).map((id) => byId.value.get(id)).filter((p): p is Pokemon => !!p));
const atBaseline = computed(() => !!baselineIds.value && sameTeam(baselineIds.value, shownTeamIds.value));
function setBaseline(ids: number[]) {
  baselineIds.value = [...ids];
  saveBaseline(ids);
}
watch(baselineIds, async (ids) => {
  baselineAnalysis.value = null;
  if (!ids) return;
  try {
    const result = await analyze(ids);
    if (baselineIds.value === ids) baselineAnalysis.value = result;
  } catch {
    /* 비교를 못 보여 줄 뿐 나머지 화면은 그대로 쓸 수 있다 */
  }
});

const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
async function copyPrompt() {
  if (!shownAnalysis.value) return;
  const text = buildPrompt(shownAnalysis.value, baselineIds.value && !atBaseline.value ? { team: baselineTeam.value, analysis: baselineAnalysis.value } : null);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 클립보드 권한이 없을 때(http 등)는 임시 입력칸으로 복사한다
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.append(box);
    box.select();
    document.execCommand("copy");
    box.remove();
  }
  copied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = false), 1800);
}

// 좁은 화면: 포켓몬 고르기는 아래에서 올라오는 시트, 점수는 한 화면 더. 넓은 화면에서는 세 열로 나란히.
const loadMotionFeatures = () => import("./motionFeatures").then((mod) => mod.domMax);
const sheetOpen = ref(false);
const scoreOpen = ref(false);
const query = typeof matchMedia === "function" ? matchMedia("(min-width: 1024px)") : null;
const desktop = ref(!!query?.matches);
const syncDesktop = () => (desktop.value = !!query?.matches);
const sheetDrag = useDragControls();
// 시트를 아래로 충분히 끌었거나 빠르게 쓸어내리면 닫는다. 아니면 제자리로 돌아온다.
function onSheetDragEnd(_: unknown, info: { offset: { y: number }; velocity: { y: number } }) {
  if (info.offset.y > 140 || info.velocity.y > 500) sheetOpen.value = false;
}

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
  shownAnalysis.value && teamIds.value.length ? { weakSpots: shownAnalysis.value.weak_spots, score: shownAnalysis.value.score } : null,
);
const shownTeamIds = computed(() => shownAnalysis.value?.team.map((p) => p.id) ?? teamIds.value);
const overlayOpen = computed(() => (sheetOpen.value || scoreOpen.value) && !desktop.value);

function onKey(e: KeyboardEvent) {
  if (e.key !== "Escape" || shown.value) return;
  sheetOpen.value = false;
  scoreOpen.value = false;
}

onMounted(async () => {
  query?.addEventListener("change", syncDesktop);
  window.addEventListener("keydown", onKey);
  try {
    const [dex, evo] = await Promise.all([fetchPokedex(), fetchEvolutions()]);
    pokedex.value = dex;
    chains.value = evo;
    teamIds.value = parseTeam(location.search, (id) => byId.value.has(id));
    baselineIds.value = loadBaseline((id) => byId.value.has(id));
    if (!baselineIds.value && teamIds.value.length === MAX_TEAM) setBaseline(teamIds.value);
    ready.value = true;
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e);
  }
});
onUnmounted(() => {
  query?.removeEventListener("change", syncDesktop);
  window.removeEventListener("keydown", onKey);
});

// 시트·점수 화면이 열려 있으면 뒤 화면이 같이 스크롤되지 않게 한다.
watch(overlayOpen, (open) => (document.body.style.overflow = open ? "hidden" : ""));
watch(desktop, (d) => {
  if (d) sheetOpen.value = scoreOpen.value = false;
});

let controller: AbortController | null = null;
watch(teamIds, async (ids) => {
  if (!baselineIds.value && ids.length === MAX_TEAM) setBaseline(ids);
  history.replaceState(null, "", `${location.pathname}${teamSearch(location.search, ids)}${location.hash}`);
  controller?.abort();
  analyzeError.value = null;
  if (!ids.length) {
    analysis.value = null;
    analyzing.value = false;
    scoreOpen.value = false;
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
watch([analysis, gate, analyzing], () => {
  if (gate.value > 0 || analyzing.value) return;
  shownAnalysis.value = analysis.value;
  taken.clear();
});

function add(id: number, origin?: AddOrigin) {
  if (!origin || teamIds.value.includes(id) || full.value) {
    change(addMember(teamIds.value, id), id);
    return;
  }
  // 알약에서 넣을 때: 팀과 분석 요청은 바로 반영하고, 화면은 순서대로 보여 준다
  const slot = teamIds.value.length;
  void choreo.run(id, {
    apply: async () => {
      change(addMember(teamIds.value, id), null);
      await nextTick();
    },
    fly: () => playFlight(origin, () => document.querySelector(`[data-team-slot="${slot}"]`)?.getBoundingClientRect() ?? null),
    land: () => (changedId.value = id),
  });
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
  <LazyMotion :features="loadMotionFeatures">
  <MotionConfig reduced-motion="user">
  <div class="mx-auto flex min-h-dvh max-w-300 flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-40 lg:pb-16">
    <header class="mb-2 flex items-center justify-between">
      <h1 class="px-1 pt-1 text-[2.125rem] leading-tight font-bold tracking-tight">poketry</h1>
      <div class="flex">
        <AnimatePresence mode="popLayout" :initial="false">
          <m.button
            v-if="undoStack.length"
            key="undo"
            type="button"
            class="min-h-11 px-3 text-[17px] whitespace-nowrap text-(--accent)"
            :initial="{ opacity: 0, x: 12 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 12 }"
            :while-tap="{ scale: 0.92 }"
            :transition="{ type: 'spring', stiffness: 480, damping: 32 }"
            @click="undo"
          >
            되돌리기
          </m.button>
          <m.button
            v-if="team.length"
            key="clear"
            type="button"
            class="min-h-11 px-3 text-[17px] whitespace-nowrap text-zinc-500"
            :initial="{ opacity: 0, x: 12 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 12 }"
            :while-tap="{ scale: 0.92 }"
            :transition="{ type: 'spring', stiffness: 480, damping: 32 }"
            @click="clear"
          >
            비우기
          </m.button>
        </AnimatePresence>
      </div>
    </header>

    <p v-if="loadError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
      도감을 불러오지 못했어요: {{ loadError }}
    </p>
    <p v-else-if="!ready" class="px-1 text-sm text-zinc-500">도감을 불러오는 중…</p>

    <main v-else class="mt-4 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <!-- 결과: 엔트리 → 약점 → 왜 → 채우려면 -->
      <div class="space-y-7">
        <TeamGrid :team="team" :changed-id="changedId" :pending="pending" :landed="landed" @remove="remove" @info="shown = $event" @add="sheetOpen = true" />

        <BaselineBar
          v-if="baselineIds && baselineTeam.length && shownAnalysis"
          :baseline="baselineTeam"
          :team="shownAnalysis.team"
          :base="baselineAnalysis"
          :now="shownAnalysis"
          :same="atBaseline"
          @restore="change([...(baselineIds ?? [])], null)"
          @overwrite="setBaseline(shownTeamIds)"
        />

        <p v-if="analyzeError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
          분석하지 못했어요: {{ analyzeError }}
        </p>
        <p v-if="!teamIds.length" class="px-1 text-[15px] leading-relaxed text-zinc-500">
          포켓몬을 추가하면 약점과 추천이 나와요.
        </p>
        <div v-else-if="shownAnalysis && stats" class="space-y-7 transition-opacity" :class="analyzing && gate === 0 ? 'opacity-50' : ''" :aria-busy="analyzing">
          <div>
            <Verdict :weaknesses="shownAnalysis.weaknesses" :stats="stats" :previous="previous" @score="scoreOpen = true" />
          </div>
          <WhyWeak :weaknesses="shownAnalysis.weaknesses" :weak-spots="shownAnalysis.weak_spots" :team="shownAnalysis.team" />
          <ThreatView v-if="shownAnalysis.threats" :threats="shownAnalysis.threats" :team="shownAnalysis.team" />
          <ThreatSwapList
            v-if="shownAnalysis.threats && shownAnalysis.threat_swaps?.length"
            :swaps="shownAnalysis.threat_swaps"
            :worst="shownAnalysis.threats.worst"
            :team-size="shownAnalysis.team.length"
            :chains="chains"
            :team-ids="shownTeamIds"
            @swap="swap"
            @info="shown = $event"
          />
          <SlotPlanView v-if="shownAnalysis.plan" :plan="shownAnalysis.plan" :chains="chains" :team-ids="shownTeamIds" :taken="taken" @pick="add" />
          <MemberSwapList
            v-else
            :members="shownAnalysis.member_swaps ?? []"
            :spot-count="shownAnalysis.weak_spots.length"
            :team-size="teamIds.length"
            :score="shownAnalysis.score"
            :chains="chains"
            :team-ids="shownTeamIds"
            @swap="swap"
            @info="shown = $event"
          />
          <OffenseView v-if="shownAnalysis.offense" :offense="shownAnalysis.offense" />
          <m.button
            type="button"
            class="relative flex min-h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-white px-4 text-[15px] font-medium whitespace-nowrap text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800"
            :aria-label="copied ? '프롬프트를 복사했어요' : '엔트리를 LLM 질문용 프롬프트로 복사'"
            :while-tap="{ scale: 0.97 }"
            :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
            @click="copyPrompt"
          >
            <!-- 눌러서 복사되면 글이 위로 밀려 올라가며 바뀐다 -->
            <AnimatePresence mode="popLayout" :initial="false">
              <m.span
                :key="copied ? 'done' : 'idle'"
                :initial="{ y: 18, opacity: 0 }"
                :animate="{ y: 0, opacity: 1 }"
                :exit="{ y: -18, opacity: 0 }"
                :transition="{ type: 'spring', stiffness: 500, damping: 32 }"
                >{{ copied ? "복사했어요 ✓" : "LLM에게 물어볼 프롬프트 복사" }}</m.span
              >
            </AnimatePresence>
          </m.button>
        </div>
      </div>

      <!-- 포켓몬 고르기: 좁은 화면에서는 시트, 넓은 화면에서는 가운데 열 -->
      <AnimatePresence>
        <m.div
          v-if="sheetOpen"
          key="dim"
          class="fixed inset-0 z-20 bg-black/40 lg:hidden"
          :initial="{ opacity: 0 }"
          :animate="{ opacity: 1 }"
          :exit="{ opacity: 0 }"
          :transition="{ duration: 0.25 }"
          @click="sheetOpen = false"
        />
      </AnimatePresence>
      <m.aside
        class="fixed inset-x-0 top-24 bottom-0 z-30 flex flex-col rounded-t-2xl bg-zinc-50 shadow-2xl lg:sticky lg:top-4 lg:z-auto lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:rounded-none lg:bg-transparent lg:shadow-none dark:bg-zinc-950"
        :initial="false"
        :animate="{ y: desktop || sheetOpen ? 0 : '100%' }"
        :transition="{ type: 'spring', stiffness: 380, damping: 42 }"
        :drag="desktop ? false : 'y'"
        :drag-controls="sheetDrag"
        :drag-listener="false"
        :drag-constraints="{ top: 0, bottom: 0 }"
        :drag-elastic="{ top: 0, bottom: 0.7 }"
        :on-drag-end="onSheetDragEnd"
        :inert="!sheetOpen && !desktop"
        aria-label="포켓몬 추가"
      >
        <div class="flex shrink-0 touch-none flex-col lg:hidden" @pointerdown="sheetDrag.start($event)">
          <i class="mx-auto mt-1.5 h-1.25 w-9 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div class="flex min-h-11 items-center justify-between px-2">
            <span class="w-16" />
            <span class="font-semibold">포켓몬 추가</span>
            <button type="button" class="min-h-11 w-16 text-[17px] text-(--accent)" @pointerdown.stop @click="sheetOpen = false">닫기</button>
          </div>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:overflow-visible lg:p-0">
          <PokemonPicker :all="pokedex" :team-ids="teamIds" @pick="add" @info="shown = $event" />
        </div>
      </m.aside>

      <!-- 점수: 좁은 화면에서는 아래 한 화면 더, 넓은 화면에서는 오른쪽 열 -->
      <div v-if="shownAnalysis && teamIds.length" class="hidden lg:block">
        <ScoreDetail :weaknesses="shownAnalysis.weaknesses" :weak-spots="shownAnalysis.weak_spots" :score="shownAnalysis.score" :team="shownAnalysis.team" />
      </div>
    </main>

    <footer class="mt-auto px-1 pt-12 text-xs leading-relaxed text-zinc-500">
      비공식 팬 도구예요. 포켓몬 이미지는 <a class="underline" href="https://github.com/PokeAPI/sprites">PokeAPI/sprites</a>에서 가져오며,
      Pokémon © Nintendo · Creatures · GAME FREAK.
    </footer>

    <div
      v-if="ready"
      class="fixed inset-x-0 bottom-0 z-10 bg-zinc-50/85 px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] ring-1 ring-zinc-200 backdrop-blur-xl lg:hidden dark:bg-zinc-950/85 dark:ring-zinc-800"
    >
      <m.button
        type="button"
        class="h-12.5 w-full overflow-hidden rounded-[14px] bg-(--accent) text-[17px] font-semibold text-white dark:text-zinc-950"
        :while-tap="{ scale: 0.97, opacity: 0.85 }"
        :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
        @click="sheetOpen = true"
      >
        <AnimatePresence mode="popLayout" :initial="false">
          <m.span
            :key="full ? 'full' : 'add'"
            class="block"
            :initial="{ y: 16, opacity: 0 }"
            :animate="{ y: 0, opacity: 1 }"
            :exit="{ y: -16, opacity: 0 }"
            :transition="{ type: 'spring', stiffness: 500, damping: 32 }"
            >{{ full ? "엔트리가 가득 찼어요" : "포켓몬 추가" }}</m.span
          >
        </AnimatePresence>
      </m.button>
    </div>

    <AnimatePresence>
      <m.div
        v-if="scoreOpen && shownAnalysis && teamIds.length"
        key="score"
        class="fixed inset-0 z-30 overflow-y-auto bg-zinc-50 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-10 shadow-[-12px_0_32px_rgb(0_0_0/0.18)] lg:hidden dark:bg-zinc-950"
        :initial="{ x: '100%' }"
        :animate="{ x: 0 }"
        :exit="{ x: '100%' }"
        :transition="{ type: 'tween', duration: 0.4, ease: [0.32, 0.72, 0, 1] }"
      >
        <ScoreDetail
          back
          :weaknesses="shownAnalysis.weaknesses"
          :weak-spots="shownAnalysis.weak_spots"
          :score="shownAnalysis.score"
          :team="shownAnalysis.team"
          @close="scoreOpen = false"
        />
      </m.div>
    </AnimatePresence>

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
    <FlightLayer />
  </div>
  </MotionConfig>
  </LazyMotion>
</template>
