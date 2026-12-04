<script setup lang="ts">
import { ArrowLeft, Bookmark, Check, GitCompareArrows, Swords } from "@lucide/vue";
import { m } from "motion-v";
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { sameTeam } from "../baseline";
import { SPRING } from "../motion";
import { MAX_COMPARE, MAX_SAVED, useSavedTeams } from "../savedTeams";
import { teamQuery } from "../team";
import { useTeam } from "../useTeam";
import PokeSprite from "../components/PokeSprite.vue";
import Reveal from "../components/Reveal.vue";

const router = useRouter();
const { byId, teamIds, load } = useTeam();
const { saved, rename, remove } = useSavedTeams();

const selected = ref<string[]>([]);
const confirmDelete = ref<string | null>(null);
const home = computed(() => ({ name: "home", query: teamQuery({}, teamIds.value) }));
const monsOf = (ids: number[]) => ids.map((id) => byId.value.get(id)).filter((p) => !!p);
const isCurrent = (ids: number[]) => sameTeam(ids, teamIds.value);
const dateOf = (t: number) => new Date(t).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

function toggle(id: string) {
  if (selected.value.includes(id)) selected.value = selected.value.filter((x) => x !== id);
  else if (selected.value.length < MAX_COMPARE) selected.value = [...selected.value, id];
}
function open(ids: number[]) {
  load(ids);
  void router.push(home.value);
}
function del(id: string) {
  if (confirmDelete.value !== id) {
    confirmDelete.value = id; // 지우기는 실수하기 쉬워서 한 번 더 누르게 한다
    return;
  }
  confirmDelete.value = null;
  selected.value = selected.value.filter((x) => x !== id);
  remove(id);
}
function cheat(id: string) {
  void router.push({ name: "cheat", query: { ...teamQuery({}, teamIds.value), s: id } });
}
function compare() {
  void router.push({ name: "compare", query: { ...teamQuery({}, teamIds.value), s: selected.value.join(",") } });
}
const commitName = (id: string, e: Event) => {
  const el = e.target as HTMLInputElement;
  rename(id, el.value);
  el.value = saved.value.find((s) => s.id === id)?.name ?? el.value;
};
</script>

<template>
  <main class="mt-2 space-y-6">
    <Reveal :index="0">
      <RouterLink :to="home" class="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[17px] text-(--accent)">
        <ArrowLeft :size="20" :stroke-width="1.75" aria-hidden="true" />
        엔트리
      </RouterLink>
    </Reveal>

    <section aria-label="저장한 엔트리">
      <h2 class="mb-1 flex h-10 items-center justify-between px-4 text-[13px] font-medium text-zinc-500">
        <span>저장한 엔트리</span>
        <span class="tabular-nums">{{ saved.length }}/{{ MAX_SAVED }}</span>
      </h2>

      <div v-if="!saved.length" class="rounded-xl bg-white p-5 text-[15px] leading-relaxed text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <Bookmark :size="22" :stroke-width="1.75" class="mb-2 text-zinc-400" aria-hidden="true" />
        저장한 엔트리가 없어요. 엔트리 화면에서 <b class="font-medium text-zinc-700 dark:text-zinc-200">저장</b>을 누르면 여기에 쌓이고, 2~{{ MAX_COMPARE }}개를 골라 나란히 비교할 수 있어요.
      </div>

      <ul v-else class="space-y-3">
        <li v-for="(s, i) in saved" :key="s.id">
          <Reveal :index="i + 1">
            <div class="rounded-xl bg-white p-3 ring-1 transition-colors dark:bg-zinc-900" :class="selected.includes(s.id) ? 'ring-2 ring-(--accent)' : 'ring-zinc-200 dark:ring-zinc-800'">
              <div class="flex items-center gap-2">
                <input
                  :value="s.name"
                  maxlength="20"
                  class="min-h-10 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[16px] font-semibold outline-none focus:bg-zinc-100 dark:focus:bg-zinc-800"
                  :aria-label="`${s.name} 이름`"
                  @change="commitName(s.id, $event)"
                  @keydown.enter="($event.target as HTMLInputElement).blur()"
                />
                <span v-if="isCurrent(s.ids)" class="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500 dark:bg-zinc-800">현재</span>
                <m.button
                  type="button"
                  class="flex size-8 shrink-0 items-center justify-center rounded-full ring-1 transition-colors"
                  :class="selected.includes(s.id) ? 'bg-(--accent) text-white ring-(--accent) dark:text-zinc-950' : 'text-transparent ring-zinc-300 dark:ring-zinc-600'"
                  :aria-pressed="selected.includes(s.id)"
                  :aria-label="`${s.name} 비교에 담기`"
                  :disabled="!selected.includes(s.id) && selected.length >= MAX_COMPARE"
                  :while-tap="{ scale: 0.88 }"
                  :transition="SPRING.tap"
                  @click="toggle(s.id)"
                >
                  <Check :size="16" :stroke-width="2.5" aria-hidden="true" />
                </m.button>
              </div>
              <ul class="mt-2 flex gap-1 px-1" :aria-label="`${s.name} 구성`">
                <li v-for="p in monsOf(s.ids)" :key="p!.id" class="flex size-11 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <PokeSprite :pokemon="p!" :size="40" />
                </li>
              </ul>
              <div class="mt-2 flex items-center gap-2">
                <span class="px-2 text-xs text-zinc-400">{{ dateOf(s.savedAt) }} 저장</span>
                <span class="flex-1" />
                <m.button type="button" class="min-h-10 rounded-lg px-3 text-[14px] font-medium transition-colors" :class="confirmDelete === s.id ? 'bg-red-600 text-white' : 'text-zinc-500'" :while-tap="{ scale: 0.95 }" :transition="SPRING.tap" @click="del(s.id)">
                  {{ confirmDelete === s.id ? "정말 삭제" : "삭제" }}
                </m.button>
                <m.button type="button" class="flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[14px] font-medium text-zinc-500" :while-tap="{ scale: 0.95 }" :transition="SPRING.tap" :aria-label="`${s.name} 상성 치트시트`" @click="cheat(s.id)">
                  <Swords :size="16" :stroke-width="1.9" aria-hidden="true" />치트시트
                </m.button>
                <m.button type="button" class="min-h-10 rounded-lg bg-zinc-100 px-4 text-[14px] font-medium text-(--accent) dark:bg-zinc-800" :while-tap="{ scale: 0.95 }" :transition="SPRING.tap" @click="open(s.ids)">불러오기</m.button>
              </div>
            </div>
          </Reveal>
        </li>
      </ul>
      <p v-if="saved.length > 1" class="mt-3 px-4 text-xs text-zinc-400">오른쪽 위 ✓로 2~{{ MAX_COMPARE }}개를 골라 비교해 보세요.</p>
    </section>

    <div v-if="selected.length >= 2" class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <m.button
        type="button"
        class="glass pointer-events-auto flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[16px] font-medium text-zinc-800 dark:text-zinc-100"
        :initial="{ opacity: 0, y: 16 }"
        :animate="{ opacity: 1, y: 0 }"
        :while-tap="{ scale: 0.95 }"
        :transition="SPRING.tap"
        @click="compare"
      >
        <GitCompareArrows :size="18" :stroke-width="1.9" aria-hidden="true" />
        {{ selected.length }}개 비교하기
      </m.button>
    </div>
  </main>
</template>
