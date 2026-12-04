<script setup lang="ts">
import { ArrowLeft, Download, Shield, Sword } from "@lucide/vue";
import { m } from "motion-v";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { analyze } from "../api";
import { canvasBlob, renderCheatSheet } from "../cheatImage";
import { SPRING } from "../motion";
import { useSavedTeams } from "../savedTeams";
import { teamQuery } from "../team";
import { useTeam } from "../useTeam";
import Reveal from "../components/Reveal.vue";

const route = useRoute();
const router = useRouter();
const { byId, teamIds } = useTeam();
const { saved } = useSavedTeams();

// 대상: 주소의 `s=<저장 id>`. 지워졌거나 도감에 없는 포켓몬만 남았으면 목록으로 돌려보낸다.
const target = computed(() => {
  const s = saved.value.find((x) => x.id === String(route.query.s ?? ""));
  if (!s) return null;
  const ids = s.ids.filter((n) => byId.value.has(n));
  return ids.length ? { name: s.name, ids } : null;
});

const url = ref<string | null>(null);
const blob = ref<Blob | null>(null);
const error = ref<string | null>(null);
const note = ref<string | null>(null);
let run = 0;

function drop() {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
  blob.value = null;
}

async function build() {
  const mine = ++run;
  drop();
  error.value = null;
  note.value = null;
  const t = target.value;
  if (!t) {
    void router.replace({ name: "saved", query: teamQuery({}, teamIds.value) });
    return;
  }
  try {
    const analysis = await analyze(t.ids);
    const b = await canvasBlob(await renderCheatSheet({ name: t.name, analysis }));
    if (mine !== run) return;
    blob.value = b;
    url.value = URL.createObjectURL(b);
  } catch (e) {
    if (mine === run) error.value = e instanceof Error ? e.message : String(e);
  }
}
onMounted(build);
watch(() => route.query.s, build);
onBeforeUnmount(() => {
  run++;
  drop();
});

const back = computed(() => ({ name: "saved", query: teamQuery({}, teamIds.value) }));
const fileName = computed(() => `poketry-${(target.value?.name ?? "cheatsheet").replace(/[\\/:*?"<>|\s]+/g, "-")}.png`);

async function save() {
  if (!blob.value) return;
  const file = new File([blob.value], fileName.value, { type: "image/png" });
  // 폰에서는 공유 시트("이미지 저장"·사진 앱)가 가장 자연스럽다. 안 되면 파일로 내려받는다.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // 사용자가 닫음
    }
  }
  const a = document.createElement("a");
  a.href = url.value!;
  a.download = fileName.value;
  a.click();
  note.value = "이미지를 내려받았어요.";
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

    <section aria-label="상성 치트시트">
      <h2 class="mb-1 flex h-10 items-center px-4 text-[13px] font-medium text-zinc-500">{{ target?.name }} · 상성 치트시트</h2>

      <ul class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 text-[13px] text-zinc-500" aria-label="범례">
        <li class="flex items-center gap-2">
          <span class="flex h-6 items-center gap-1 rounded-md bg-emerald-100 px-2 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Shield :size="12" :stroke-width="2.4" aria-hidden="true" />방어</span>
          맞아도 괜찮은 팀원
        </li>
        <li class="flex items-center gap-2">
          <span class="flex h-6 items-center gap-1 rounded-md bg-sky-100 px-2 text-xs font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300"><Sword :size="12" :stroke-width="2.4" aria-hidden="true" />공격</span>
          효과적으로 치는 팀원
        </li>
      </ul>

      <p v-if="error" role="alert" class="rounded-xl bg-white p-5 text-[15px] text-red-600 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">{{ error }}</p>
      <div v-else-if="!url" class="skeleton w-full rounded-xl" style="aspect-ratio: 360 / 1536" aria-busy="true" aria-label="치트시트를 만드는 중" />
      <Reveal v-else :index="1">
        <img :src="url" :alt="`${target?.name} 상대 타입별 상성 치트시트`" class="block w-full rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-700" />
      </Reveal>
      <p class="mt-3 px-4 text-xs text-zinc-400">상대 포켓몬이 가진 타입별로, 맞아도 괜찮은 팀원(방어)과 효과적으로 칠 수 있는 팀원(공격)을 따로 모았어요. 폰에서는 저장을 누르면 공유 시트에서 사진에 저장할 수 있어요.</p>
    </section>

    <div v-if="url" class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <m.button
        type="button"
        class="glass pointer-events-auto flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[16px] font-medium text-zinc-800 dark:text-zinc-100"
        :initial="{ opacity: 0, y: 16 }"
        :animate="{ opacity: 1, y: 0 }"
        :while-tap="{ scale: 0.95 }"
        :transition="SPRING.tap"
        @click="save"
      >
        <Download :size="18" :stroke-width="1.9" aria-hidden="true" />
        이미지로 저장
      </m.button>
    </div>
    <p v-if="note" role="status" class="sr-only">{{ note }}</p>
  </main>
</template>
