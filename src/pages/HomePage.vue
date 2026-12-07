<script setup lang="ts">
import { History, Search } from "@lucide/vue";
import { AnimatePresence, m, useDragControls } from "motion-v";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import type { Pokemon } from "../api";
import type { AddOrigin } from "../flight";
import { buildPrompt } from "../prompt";
import { useSavedTeams } from "../savedTeams";
import { useTeam } from "../useTeam";
import BaselineBar from "../components/BaselineBar.vue";
import AnalysisSkeleton from "../components/AnalysisSkeleton.vue";
import Reveal from "../components/Reveal.vue";
import DefenseTable from "../components/DefenseTable.vue";
import TypeOffenseList from "../components/TypeOffenseList.vue";
import PokemonPicker from "../components/PokemonPicker.vue";
import SlotPlanView from "../components/SlotPlanView.vue";
import TeamGrid from "../components/TeamGrid.vue";
import MemberDialog from "../components/MemberDialog.vue";
import { CROSSFADE, SPRING } from "../motion";

const {
  pokedex, chains, ready, teamIds, team, analyzing, analyzeError, shownAnalysis, shownTeamIds, stats, shown, changedId, defenseSort, shownSort, sortLoading,
  gate, pending, taken, landed, baselineIds, baselineAnalysis, baselineTeam, atBaseline,
  change, add, remove, swap, setBaseline,
} = useTeam();

const { save, same } = useSavedTeams();
const savedHint = ref<"" | "full">("");
let savedTimer: ReturnType<typeof setTimeout> | undefined;
// 이미 저장한 구성이면 "저장됨"으로 잠그고, 가득 차서 못 넣었으면 잠깐 알려 준다.
const saveLabel = computed(() => (same(teamIds.value) ? "저장됨 ✓" : savedHint.value === "full" ? "가득 찼어요" : "저장"));
function saveTeam() {
  const r = save(teamIds.value);
  if (!r.ok && r.reason === "full") {
    savedHint.value = "full";
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => (savedHint.value = ""), 2000);
  }
}

// 보완 추천 페이지가 있는 타입. 6마리일 때만 서버가 준다.
const fixTypes = computed(() => (shownAnalysis.value?.weak_fixes ?? []).map((f) => f.weak_type));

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

// 좁은 화면: 포켓몬 고르기는 아래에서 올라오는 시트. 넓은 화면에서는 검색창에 바로 커서를 둔다.
const sheetOpen = ref(false);
// 엔트리의 포켓몬을 눌러 바꾸는 중이면 그 포켓몬. 고르면 그 자리에서 교체된다.
const replacing = ref<Pokemon | null>(null);
// 엔트리의 포켓몬을 눌러 자세히 보는 중이면 그 포켓몬(<dialog>).
const infoOf = ref<Pokemon | null>(null);
watch(sheetOpen, (o) => {
  if (!o) replacing.value = null;
});
function openPicker() {
  replacing.value = null;
  sheetOpen.value = true;
  if (desktop.value) setTimeout(() => document.querySelector<HTMLInputElement>('input[aria-label="포켓몬 검색"]')?.focus(), 60);
}
function startReplace(p: Pokemon) {
  replacing.value = p;
  sheetOpen.value = true;
}
function replaceFromInfo(p: Pokemon) {
  infoOf.value = null;
  startReplace(p);
}
function evolutionFromInfo(p: Pokemon) {
  infoOf.value = null;
  shown.value = p;
}
function removeFromInfo(p: Pokemon) {
  infoOf.value = null;
  remove(p.id);
}
function pickFromSheet(id: number, origin?: AddOrigin) {
  const target = replacing.value;
  if (target) {
    replacing.value = null;
    sheetOpen.value = false;
    swap(target.id, id);
    return;
  }
  add(id, origin);
}
const query = typeof matchMedia === "function" ? matchMedia("(min-width: 1024px)") : null;
const desktop = ref(!!query?.matches);
const syncDesktop = () => (desktop.value = !!query?.matches);
const sheetDrag = useDragControls();
// 시트를 아래로 충분히 끌었거나 빠르게 쓸어내리면 닫는다. 아니면 제자리로 돌아온다.
function onSheetDragEnd(_: unknown, info: { offset: { y: number }; velocity: { y: number } }) {
  if (info.offset.y > 140 || info.velocity.y > 500) sheetOpen.value = false;
}

function onKey(e: KeyboardEvent) {
  if (e.key !== "Escape" || shown.value) return;
  sheetOpen.value = false;
}
onMounted(() => {
  query?.addEventListener("change", syncDesktop);
  window.addEventListener("keydown", onKey);
});
onUnmounted(() => {
  query?.removeEventListener("change", syncDesktop);
  window.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
});
// 시트가 열려 있으면 뒤 화면이 같이 스크롤되지 않게 한다.
watch(sheetOpen, (open) => (document.body.style.overflow = open ? "hidden" : ""));
</script>

<template>
<div>
  <main class="mt-4">
    <!-- 결과: 엔트리 → 위험 타입 → 타입별 방어 → 채우려면 -->
    <div class="space-y-6">
      <!-- 엔트리가 비어 있으면 빈 칸 6개 대신 시작 화면. 하나라도 넣으면 엔트리·분석 화면으로 바뀐다. -->
      <section v-if="!teamIds.length" class="flex min-h-[58dvh] flex-col items-center justify-center gap-6 px-2 text-center" aria-label="시작하기">
        <Reveal :index="0">
          <span class="mx-auto flex size-16 items-center justify-center rounded-full bg-white text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <Search :size="28" :stroke-width="1.75" aria-hidden="true" />
          </span>
        </Reveal>
        <Reveal :index="1">
          <h2 class="text-[1.5rem] leading-snug font-bold tracking-tight">엔트리의 약점을<br />한눈에 확인하세요</h2>
          <p class="mt-2 text-[15px] leading-relaxed text-zinc-500">포켓몬을 최대 6마리 고르면 약한 타입과<br />보완할 포켓몬을 알려 드려요.</p>
        </Reveal>
        <Reveal :index="2" class="flex w-full max-w-xs flex-col gap-2.5">
          <button
            type="button"
            class="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--accent) text-[16px] font-medium text-white active:opacity-80 dark:text-zinc-950"
            @click="openPicker"
          >
            <Search :size="18" :stroke-width="1.9" aria-hidden="true" />
            포켓몬 찾기
          </button>
          <button
            v-if="baselineIds?.length"
            type="button"
            class="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium ring-1 ring-zinc-200 active:opacity-80 dark:bg-zinc-900 dark:ring-zinc-800"
            @click="change([...(baselineIds ?? [])], null)"
          >
            <History :size="17" :stroke-width="1.9" aria-hidden="true" />
            기준 엔트리 불러오기
          </button>
        </Reveal>
      </section>
      <template v-else>
        <TeamGrid :team="team" :changed-id="changedId" :pending="pending" :landed="landed" @remove="remove" @info="infoOf = $event" @add="openPicker" :save-label="saveLabel" :save-disabled="!!same(teamIds)" @save="saveTeam" />

        <Reveal v-if="baselineIds && baselineTeam.length" :index="1">
          <BaselineBar
            :same="atBaseline"
            @restore="change([...(baselineIds ?? [])], null)"
            @overwrite="setBaseline(shownTeamIds)"
          />
        </Reveal>
      </template>
      <p v-if="analyzeError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        분석하지 못했어요: {{ analyzeError }}
      </p>
      <!-- 뼈대 → 결과: 겹쳐서 교차 페이드하고(popLayout), 결과의 블록은 위에서부터 차례로 떠오른다(Reveal). -->
      <AnimatePresence as="div" class="relative" mode="popLayout" :initial="false">
      <m.div v-if="teamIds.length && shownAnalysis && stats" key="analysis" :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="CROSSFADE">
       <div class="space-y-6 transition-opacity" :class="analyzing && gate === 0 ? 'opacity-50' : ''" :aria-busy="analyzing">
        <Reveal :index="0">
        <DefenseTable
        v-model:sort="defenseSort"
        :shown-sort="shownSort"
        :loading="sortLoading"
        :weaknesses="shownAnalysis.weaknesses"
        :weak-spots="shownAnalysis.weak_spots"
        :team="shownAnalysis.team"
        :fix-types="fixTypes"
      />
        </Reveal>
        <Reveal v-if="shownAnalysis.plan" :index="1">
          <SlotPlanView :plan="shownAnalysis.plan" :chains="chains" :team-ids="shownTeamIds" :taken="taken" @pick="add" />
        </Reveal>
        <Reveal v-if="shownAnalysis.type_offense?.length" :index="2"><TypeOffenseList :rows="shownAnalysis.type_offense" :team="shownAnalysis.team" /></Reveal>
        <Reveal :index="3">
        <m.button
          type="button"
          class="relative flex min-h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-white px-4 text-[15px] font-medium whitespace-nowrap text-(--accent) ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800"
          :aria-label="copied ? '프롬프트를 복사했어요' : '엔트리를 LLM 질문용 프롬프트로 복사'"
          :while-tap="{ scale: 0.97 }"
          :transition="SPRING.tap"
          @click="copyPrompt"
        >
          <!-- 눌러서 복사되면 글이 위로 밀려 올라가며 바뀐다 -->
          <AnimatePresence mode="popLayout" :initial="false">
            <m.span
              :key="copied ? 'done' : 'idle'"
              :initial="{ y: 18, opacity: 0 }"
              :animate="{ y: 0, opacity: 1 }"
              :exit="{ y: -18, opacity: 0 }"
              :transition="SPRING.swap"
              >{{ copied ? "복사했어요 ✓" : "LLM에게 물어볼 프롬프트 복사" }}</m.span
            >
          </AnimatePresence>
        </m.button>
        </Reveal>
       </div>
      </m.div>
      <!-- 분석 결과가 오기 전(첫 로딩)에는 방어 표 자리에 뼈대를 둔다 -->
      <m.div v-else-if="teamIds.length && !analyzeError" key="skeleton" :exit="{ opacity: 0 }" :transition="CROSSFADE">
        <AnalysisSkeleton />
      </m.div>
      </AnimatePresence>
    </div>

    <!-- 포켓몬 고르기: 좁은 화면에서는 시트, 넓은 화면에서는 가운데 열 -->
    <AnimatePresence>
      <m.div
        v-if="sheetOpen"
        key="dim"
        class="fixed inset-0 z-20 bg-black/40"
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        :transition="{ duration: 0.25 }"
        @click="sheetOpen = false"
      />
    </AnimatePresence>
    <m.aside
      class="fixed inset-x-0 top-24 bottom-0 z-30 mx-auto flex max-w-lg flex-col rounded-t-2xl bg-zinc-50 shadow-2xl dark:bg-zinc-950"
      :initial="false"
      :animate="{ y: sheetOpen ? 0 : '100%' }"
      :transition="SPRING.sheet"
      drag="y"
      :drag-controls="sheetDrag"
      :drag-listener="false"
      :drag-constraints="{ top: 0, bottom: 0 }"
      :drag-elastic="{ top: 0, bottom: 0.7 }"
      :on-drag-end="onSheetDragEnd"
      :inert="!sheetOpen"
      aria-label="포켓몬 찾기"
    >
      <div class="flex shrink-0 touch-none flex-col" @pointerdown="sheetDrag.start($event)">
        <i class="mx-auto mt-1.5 h-1.25 w-9 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div class="flex min-h-11 items-center justify-between px-2">
          <span class="w-16" />
          <span class="font-semibold">{{ replacing ? "포켓몬 교체" : "포켓몬 찾기" }}</span>
          <button type="button" class="min-h-11 w-16 text-[17px] text-(--accent)" @pointerdown.stop @click="sheetOpen = false">닫기</button>
        </div>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <PokemonPicker :all="pokedex" :team-ids="teamIds" :replacing="replacing" @pick="pickFromSheet" @info="shown = $event" />
      </div>
    </m.aside>
  </main>
  <MemberDialog
    v-if="infoOf"
    :pokemon="infoOf"
    :analysis="shownAnalysis"
    @close="infoOf = null"
    @replace="replaceFromInfo"
    @evolution="evolutionFromInfo"
    @remove="removeFromInfo"
  />
  <!-- 바 없이 떠 있는 유리 알약. 뒤의 내용이 비쳐 보이고 바닥에서 살짝 띄운다. -->
  <div v-if="ready && teamIds.length" class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center pb-[max(1.25rem,env(safe-area-inset-bottom))]">
    <m.button
      type="button"
      class="glass pointer-events-auto flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[16px] font-medium text-zinc-800 dark:text-zinc-100"
      :initial="{ opacity: 0, y: 16 }"
      :animate="{ opacity: 1, y: 0 }"
      :while-tap="{ scale: 0.95 }"
      :transition="SPRING.tap"
      @click="openPicker"
    >
      <Search :size="18" :stroke-width="1.9" aria-hidden="true" />
      포켓몬 찾기
    </m.button>
  </div>

</div>
</template>
