<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue";
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { analyze, type Analysis } from "../api";
import { bestIndexes, summarize, typeRows } from "../compare";
import { MAX_COMPARE, useSavedTeams, type SavedTeam } from "../savedTeams";
import { teamQuery } from "../team";
import { useTeam } from "../useTeam";
import PokeSprite from "../components/PokeSprite.vue";
import Reveal from "../components/Reveal.vue";
import TypeBadge from "../components/TypeBadge.vue";

const route = useRoute();
const router = useRouter();
const { teamIds, load: loadTeam, byId } = useTeam();
const { saved } = useSavedTeams();

// 비교할 저장 항목: 주소의 `s=id,id,…` 순서대로. 지워졌거나 없는 항목은 뺀다.
const picked = computed<SavedTeam[]>(() => {
  const ids = String(route.query.s ?? "").split(",");
  // 도감에서 사라진 포켓몬은 빼고, 남은 게 없는 항목은 비교하지 않는다.
  return ids
    .flatMap((id) => saved.value.find((s) => s.id === id) ?? [])
    .map((s) => ({ ...s, ids: s.ids.filter((n) => byId.value.has(n)) }))
    .filter((s) => s.ids.length)
    .slice(0, MAX_COMPARE);
});
const results = ref<Analysis[] | null>(null);
const error = ref<string | null>(null);

async function load() {
  results.value = null;
  error.value = null;
  if (picked.value.length < 2) {
    void router.replace({ name: "saved", query: teamQuery({}, teamIds.value) });
    return;
  }
  const snapshot = picked.value.map((s) => s.id).join();
  try {
    const all = await Promise.all(picked.value.map((s) => analyze(s.ids)));
    if (snapshot === picked.value.map((s) => s.id).join()) results.value = all;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  }
}
onMounted(load);
watch(() => route.query.s, load);

const cols = computed(() => `grid-template-columns: 3.75rem repeat(${picked.value.length}, minmax(0, 1fr))`);
const summaries = computed(() => (results.value ?? []).map(summarize));
const SUMMARY = [
  { key: "overlap", label: "약점이 겹친 타입", hint: "약점인 팀원이 2명 이상", lowerIsBetter: true },
  { key: "weakTotal", label: "약점 팀원 합계", hint: "타입별 약점 수의 합", lowerIsBetter: true },
  { key: "immuneTypes", label: "무효로 받는 타입", hint: "한 명이라도 무효", lowerIsBetter: false },
  { key: "coverage", label: "공격 커버", hint: "효과적으로 칠 수 있는 타입", lowerIsBetter: false },
] as const;
const summaryRows = computed(() =>
  SUMMARY.map((r) => {
    const values = summaries.value.map((s) => s[r.key]);
    return { ...r, values, best: bestIndexes(values, r.lowerIsBetter), total: summaries.value[0]?.total ?? 18 };
  }),
);
const rows = computed(() => (results.value ? typeRows(results.value) : []));
const back = computed(() => ({ name: "saved", query: teamQuery({}, teamIds.value) }));
function open(s: SavedTeam) {
  loadTeam(s.ids);
  void router.push({ name: "home", query: teamQuery({}, s.ids) });
}
</script>

<template>
  <main class="mt-2 space-y-6">
    <Reveal :index="0">
      <RouterLink :to="back" class="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[17px] text-(--accent)">
        <ArrowLeft :size="20" :stroke-width="1.75" aria-hidden="true" />
        저장한 엔트리
      </RouterLink>
    </Reveal>

    <p v-if="error" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">비교하지 못했어요: {{ error }}</p>

    <template v-else>
      <!-- 엔트리 머리: 이름 + 구성 -->
      <section aria-label="비교할 엔트리">
        <div class="grid items-start gap-2 px-4" :style="cols">
          <span />
          <div v-for="s in picked" :key="s.id" class="min-w-0 rounded-xl bg-white p-2 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <p class="truncate text-[14px] font-semibold">{{ s.name }}</p>
            <ul class="mt-1.5 grid grid-cols-3 gap-0.5">
              <li v-for="id in s.ids" :key="id" class="flex aspect-square items-center justify-center overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <PokeSprite :pokemon="results?.[picked.indexOf(s)]?.team.find((p) => p.id === id) ?? { id, species_id: id, name: '' }" :size="36" />
              </li>
            </ul>
            <button type="button" class="mt-1.5 min-h-9 w-full rounded-lg bg-zinc-100 text-[13px] font-medium text-(--accent) dark:bg-zinc-800" @click="open(s)">불러오기</button>
          </div>
        </div>
      </section>

      <div v-if="!results" role="status" aria-label="비교하는 중" class="space-y-3">
        <i class="skeleton block h-40 rounded-xl" />
        <i class="skeleton block h-96 rounded-xl" />
      </div>

      <template v-else>
        <Reveal :index="1">
          <section aria-label="요약">
            <h2 class="mb-1 flex h-10 items-center px-4 text-[13px] font-medium text-zinc-500">한눈에 비교</h2>
            <ul class="rounded-xl bg-white px-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
              <li v-for="(r, i) in summaryRows" :key="r.key" class="py-3" :class="i ? 'border-t border-zinc-100 dark:border-zinc-800' : ''">
                <p class="text-[13px] font-medium">{{ r.label }} <span class="font-normal text-zinc-400">· {{ r.hint }}</span></p>
                <div class="mt-1 grid gap-2" :style="cols">
                  <span />
                  <p v-for="(v, j) in r.values" :key="j" class="text-center text-[22px] leading-tight font-bold tabular-nums" :class="r.best.has(j) ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-700 dark:text-zinc-300'">
                    {{ v }}<span v-if="r.key === 'coverage' || r.key === 'immuneTypes'" class="text-[13px] font-normal text-zinc-400"> /{{ r.total }}</span>
                  </p>
                </div>
              </li>
            </ul>
          </section>
        </Reveal>

        <Reveal :index="2">
          <section aria-label="타입별 방어 비교">
            <h2 class="mb-1 flex h-10 items-center justify-between px-4 text-[13px] font-medium text-zinc-500">
              <span>타입별 방어</span>
              <span class="font-normal">약점 / 받아 내는 팀원</span>
            </h2>
            <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
              <ul>
                <li v-for="(r, i) in rows" :key="r.type" class="grid min-h-11 items-center gap-2" :class="i ? 'border-t border-zinc-100 dark:border-zinc-800' : ''" :style="cols">
                  <TypeBadge :type="r.type" small />
                  <p v-for="(c, j) in r.cells" :key="j" class="text-center text-[15px] tabular-nums">
                    <b class="font-semibold" :class="c.weak >= 2 ? 'text-red-600 dark:text-red-400' : c.weak === 1 ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-300 dark:text-zinc-600'">{{ c.weak }}</b>
                    <span class="text-zinc-400"> / {{ c.cover }}</span>
                  </p>
                </li>
              </ul>
            </div>
          </section>
        </Reveal>
      </template>
    </template>
  </main>
</template>
