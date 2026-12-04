import { computed, nextTick, ref, shallowRef, watch } from "vue";
import { analyze, fetchEvolutions, fetchPokedex, type Analysis, type DefenseSort, type EvolutionNode, type Pokemon } from "./api";
import { createAddChoreography } from "./addSequence";
import { createAnalysisCache } from "./analysisCache";
import { loadBaseline, loadTeam, sameTeam, saveBaseline, saveTeam } from "./baseline";
import { chainOf } from "./evolution";
import { type AddOrigin, playFlight } from "./flight";
import type { EntryStats } from "./score";
import { addMember, MAX_TEAM, parseTeam, replaceMember } from "./team";
import { smoothScrollTo } from "./motion";
import { createTeamHistory } from "./teamHistory";

// 화면이 여러 개(메인, 약점 보완)라서 엔트리와 분석 결과는 화면 밖, 이 모듈 하나에 둔다.

const pokedex = shallowRef<Pokemon[]>([]);
const chains = shallowRef<EvolutionNode[]>([]);
const loadError = ref<string | null>(null);
const ready = ref(false);
// 첫 화면이 모두 준비됐는가(도감 + 엔트리가 있으면 첫 분석 결과까지). 한 번 참이 되면 그대로 둔다. 이 전에는 화면 전체를 뼈대 하나로 덮어서, 부분부분 나타나지 않는다.
const booted = ref(false);

const teamIds = ref<number[]>([]);
const analysis = shallowRef<Analysis | null>(null);
// 화면에 보이는 분석 결과. 알약으로 넣는 연출이 도는 동안에는 바꾸지 않고, 끝난 뒤에 한 번에 반영해서 목록이 그때 재배치된다.
const shownAnalysis = shallowRef<Analysis | null>(null);
const choreo = createAddChoreography({ settleMs: 100 });
const { gate, pending, taken, landed } = choreo;
const analyzing = ref(false);
const analyzeError = ref<string | null>(null);
const shown = ref<Pokemon | null>(null);
const previous = shallowRef<EntryStats | null>(null);
const changedId = ref<number | null>(null);
const defenseSort = ref<DefenseSort>("weak");
// 요청한 순서(`defenseSort`)와 달리, 지금 화면에 보이는 분석 결과가 어떤 순서로 받은 것인지.
// 버튼은 바로 바뀌지만 줄은 새 결과가 도착해야 움직이므로, 줄을 그릴 때는 이쪽을 쓴다.
const analysisSort = ref<DefenseSort>("weak");
const shownSort = ref<DefenseSort>("weak");
watch([ready, teamIds, shownAnalysis, analyzeError], () => {
  if (!booted.value && ready.value && (!teamIds.value.length || shownAnalysis.value || analyzeError.value)) booted.value = true;
});
const history = createTeamHistory(teamIds);

// 기준 엔트리: 처음 6마리를 채운 엔트리를 기억해 두고, 포켓몬을 바꿔 보면서 그 기준과 비교한다. 사용자가 원할 때만 덮어쓴다.
const baselineIds = ref<number[] | null>(null);
const baselineAnalysis = shallowRef<Analysis | null>(null);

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
  shownAnalysis.value && teamIds.value.length ? { weakSpots: shownAnalysis.value.weak_spots } : null,
);
const shownTeamIds = computed(() => shownAnalysis.value?.team.map((p) => p.id) ?? teamIds.value);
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

// 정렬 토글이 서버를 기다리지 않도록, 결과가 오면 반대 정렬도 미리 받아 둔다.
const cache = createAnalysisCache<Analysis, DefenseSort>((ids, sort) => analyze(ids, undefined, sort));
const otherSort = (s: DefenseSort): DefenseSort => (s === "weak" ? "strong" : "weak");
// 요청한 순서의 결과가 아직 안 왔다(캐시에 없어 서버를 기다리는 중).
const sortLoading = computed(() => defenseSort.value !== analysisSort.value);

let latest = 0;
watch([teamIds, defenseSort], async ([ids, sort], [oldIds]) => {
  const token = ++latest;
  const teamChanged = ids !== oldIds;
  if (teamChanged) {
    if (ready.value) saveTeam(ids);
    if (!baselineIds.value && ids.length === MAX_TEAM) setBaseline(ids);
  }
  analyzeError.value = null;
  if (!ids.length) {
    analysis.value = null;
    analyzing.value = false;
    return;
  }
  // 순서만 바꿀 때는 화면을 흐리지 않는다.
  if (teamChanged) analyzing.value = true;
  try {
    const result = await cache.get(ids, sort);
    if (token !== latest) return;
    analysisSort.value = sort;
    analysis.value = result;
    cache.prefetch(ids, otherSort(sort));
  } catch (e) {
    if (token !== latest) return;
    analyzeError.value = e instanceof Error ? e.message : String(e);
  } finally {
    if (token === latest) analyzing.value = false;
  }
});
watch([analysis, gate, analyzing], () => {
  if (gate.value > 0 || analyzing.value) return;
  shownAnalysis.value = analysis.value;
  shownSort.value = analysisSort.value;
  taken.clear();
});

/** 도감을 받고 주소(`?ids=`)나 저장해 둔 엔트리를 불러온다. 처음 한 번만 부른다. */
async function init(search: string) {
  try {
    const [dex, evo] = await Promise.all([fetchPokedex(), fetchEvolutions()]);
    pokedex.value = dex;
    chains.value = evo;
    const known = (id: number) => byId.value.has(id);
    const fromUrl = parseTeam(search, known);
    teamIds.value = fromUrl.length ? fromUrl : (loadTeam(known) ?? []);
    history.rebase();
    baselineIds.value = loadBaseline((id) => byId.value.has(id));
    if (!baselineIds.value && teamIds.value.length === MAX_TEAM) setBaseline(teamIds.value);
    ready.value = true;
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e);
  }
}

function change(next: number[], changed: number | null) {
  if (next.join() === teamIds.value.join()) return;
  previous.value = stats.value;
  changedId.value = changed;
  teamIds.value = next;
  history.record();
}

/** 저장한 엔트리를 통째로 불러온다. 되돌리기 기록은 비운다(불러온 엔트리가 새 출발점이라 undo로 이전 엔트리로 돌아가지 않는다). */
function load(ids: number[]) {
  const next = ids.filter((id) => byId.value.has(id));
  previous.value = null;
  changedId.value = null;
  teamIds.value = next;
  history.rebase();
}

function undo() {
  if (!history.canUndo.value) return;
  previous.value = stats.value;
  changedId.value = null;
  history.undo();
}
function redo() {
  if (!history.canRedo.value) return;
  previous.value = stats.value;
  changedId.value = null;
  history.redo();
}

// 엔트리가 바뀌면 바뀐 엔트리 칸이 화면에 보이게 한다. 이미 보이면 가만히 둔다(엔트리 칸이 없는 화면에서는 아무것도 안 한다).
// 순간 이동 대신 부드럽게 스크롤한다(이미지가 날아가는 도착점도 따라 움직인다).
function focusEntry() {
  const el = document.querySelector<HTMLElement>('[aria-label="내 엔트리"]');
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.top >= 56 && r.bottom <= window.innerHeight * 0.7) return;
  smoothScrollTo(window.scrollY + r.top - 72);
}

function add(id: number, origin?: AddOrigin) {
  // 이미 있거나 가득 찼으면 아무 일도 하지 않는다(화면을 엔트리로 스크롤하지도 않는다).
  if (teamIds.value.includes(id) || full.value) return;
  focusEntry();
  if (!origin) {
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
  if (teamIds.value.includes(incoming)) return;
  focusEntry();
  change(replaceMember(teamIds.value, out, incoming), incoming);
}
function clear() {
  change([], null);
}

export function useTeam() {
  return {
    // 상태
    pokedex, chains, loadError, ready, booted, byId, formsBySpecies,
    teamIds, team, full, analysis, shownAnalysis, shownTeamIds, analyzing, analyzeError, stats,
    shown, shownChain, previous, changedId, defenseSort, shownSort, sortLoading,
    gate, pending, taken, landed,
    baselineIds, baselineAnalysis, baselineTeam, atBaseline,
    canUndo: history.canUndo, canRedo: history.canRedo,
    // 동작
    init, change, load, add, remove, swap, clear, undo, redo, setBaseline, focusEntry,
  };
}
