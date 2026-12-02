<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, reactive, ref } from "vue";
import { fetchMoves, type LearnMove, type MoveTypeGroup, type Pokemon, type PokemonMoves } from "../api";
import TypeBadge from "./TypeBadge.vue";

defineProps<{ team: Pokemon[] }>();

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: PokemonMoves };
const open = ref<number | null>(null);
const states = reactive(new Map<number, State>());
const chosenType = reactive(new Map<number, string>());
const withStatus = ref(false);

async function toggle(p: Pokemon) {
  if (open.value === p.id) {
    open.value = null;
    return;
  }
  open.value = p.id;
  if (states.get(p.id)?.status === "ready") return;
  states.set(p.id, { status: "loading" });
  try {
    const data = await fetchMoves(p.id);
    states.set(p.id, { status: "ready", data });
    if (!chosenType.has(p.id) && data.groups[0]) chosenType.set(p.id, data.groups[0].type);
  } catch (e) {
    states.set(p.id, { status: "error", message: e instanceof Error ? e.message : String(e) });
  }
}

const state = (id: number) => states.get(id);
const groupsOf = (id: number): MoveTypeGroup[] => {
  const s = states.get(id);
  return s?.status === "ready" ? s.data.groups : [];
};
const selected = computed(() => (id: number) => groupsOf(id).find((g) => g.type === chosenType.get(id)) ?? groupsOf(id)[0]);
const isDamaging = (mv: LearnMove) => mv.class !== "status" && (mv.power ?? 0) > 0;
const visibleMoves = (g: MoveTypeGroup) => (withStatus.value ? g.moves : g.moves.filter(isDamaging));
const classLabel = (c: LearnMove["class"]) => (c === "physical" ? "물리" : c === "special" ? "특수" : "변화");
const how = (mv: LearnMove) => (mv.machine ? mv.machine.toUpperCase() : mv.level ? `Lv.${mv.level}` : "");
const totalDamaging = (id: number) => groupsOf(id).reduce((n, g) => n + g.damaging, 0);
</script>

<template>
  <section aria-label="배울 수 있는 기술">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">배울 수 있는 기술</h2>
    <ul class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
      <li v-for="p in team" :key="p.id">
        <m.button
          type="button"
          class="flex min-h-12 w-full items-center gap-2 px-4 py-2 text-left"
          :aria-expanded="open === p.id"
          :while-tap="{ scale: 0.99 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="toggle(p)"
        >
          <span class="font-semibold">{{ p.name }}</span>
          <span class="flex flex-1 flex-wrap gap-x-2"><TypeBadge v-for="t in p.types" :key="t" :type="t" small /></span>
          <span v-if="state(p.id)?.status === 'ready'" class="text-[12px] tabular-nums text-zinc-500">피해 기술 {{ totalDamaging(p.id) }}개</span>
          <m.span class="text-lg leading-none text-zinc-400" aria-hidden="true" :animate="{ rotate: open === p.id ? 90 : 0 }" :transition="{ type: 'spring', stiffness: 500, damping: 30 }">›</m.span>
        </m.button>

        <AnimatePresence :initial="false">
          <m.div
            v-if="open === p.id"
            key="body"
            class="overflow-hidden"
            :initial="{ height: 0, opacity: 0 }"
            :animate="{ height: 'auto', opacity: 1 }"
            :exit="{ height: 0, opacity: 0 }"
            :transition="{ type: 'spring', stiffness: 380, damping: 38 }"
          >
            <div class="px-4 pb-3">
              <p v-if="state(p.id)?.status === 'loading'" class="py-3 text-sm text-zinc-500">기술을 불러오는 중…</p>
              <p v-else-if="state(p.id)?.status === 'error'" class="py-3 text-sm text-red-600 dark:text-red-400">기술을 불러오지 못했어요.</p>
              <template v-else-if="groupsOf(p.id).length">
                <p class="pb-1.5 text-[12px] text-zinc-500">타입을 누르면 그 타입의 기술이 나와요. <b class="font-medium">자속</b>은 이 포켓몬의 타입과 같은 타입이에요.</p>
                <ul class="flex flex-wrap gap-1.5" role="group" aria-label="기술 타입">
                  <li v-for="g in groupsOf(p.id)" :key="g.type">
                    <m.button
                      type="button"
                      class="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] whitespace-nowrap transition-colors"
                      :class="selected(p.id)?.type === g.type ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-100 dark:bg-zinc-800'"
                      :aria-pressed="selected(p.id)?.type === g.type"
                      :while-tap="{ scale: 0.92 }"
                      :transition="{ type: 'spring', stiffness: 600, damping: 28 }"
                      @click="chosenType.set(p.id, g.type)"
                    >
                      {{ g.type }}<span class="tabular-nums opacity-70">{{ g.damaging }}</span><span v-if="g.own" class="text-[10px] opacity-70">자속</span>
                    </m.button>
                  </li>
                </ul>

                <div v-if="selected(p.id)" class="mt-3">
                  <div class="flex items-center justify-between">
                    <span class="text-[13px] font-medium"><TypeBadge :type="selected(p.id)!.type" /> 기술</span>
                    <label class="flex min-h-9 items-center gap-1.5 text-[12px] text-zinc-500">
                      <input v-model="withStatus" type="checkbox" class="size-4 accent-(--accent)" />변화기 포함
                    </label>
                  </div>
                  <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-1 divide-y divide-zinc-100 dark:divide-zinc-800">
                    <m.li
                      v-for="mv in visibleMoves(selected(p.id)!)"
                      :key="`${selected(p.id)!.type}-${mv.id}`"
                      layout
                      :initial="{ opacity: 0, x: -8 }"
                      :animate="{ opacity: 1, x: 0 }"
                      :exit="{ opacity: 0 }"
                      :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
                      class="flex min-h-10 items-center gap-2 py-1.5"
                    >
                      <span class="min-w-0 flex-1 truncate text-[15px] font-medium">{{ mv.name }}</span>
                      <span class="shrink-0 text-[12px] tabular-nums text-zinc-500">{{ classLabel(mv.class) }} {{ mv.power ?? "–" }}{{ mv.accuracy ? ` · 명중 ${mv.accuracy}` : "" }}</span>
                      <span class="w-12 shrink-0 text-right text-[12px] tabular-nums text-zinc-500">{{ how(mv) }}</span>
                    </m.li>
                  </AnimatePresence>
                  <p v-if="!visibleMoves(selected(p.id)!).length" class="py-2 text-[13px] text-zinc-500">이 타입은 피해를 주는 기술이 없어요. "변화기 포함"을 켜 보세요.</p>
                </div>
              </template>
              <p v-else class="py-3 text-sm text-zinc-500">배우는 기술 정보가 없어요.</p>
            </div>
          </m.div>
        </AnimatePresence>
      </li>
    </ul>
  </section>
</template>
