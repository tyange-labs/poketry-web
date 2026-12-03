<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { Pokemon, WeaknessRow } from "../api";
import { statusOf, type Status } from "../score";
import DefenseRow from "./DefenseRow.vue";

const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; team: Pokemon[] }>();

const ORDER: Record<Status, number> = { weak: 0, tie: 1, ok: 2 };
const rows = computed(() =>
  props.weaknesses
    .map((w, i) => ({ w, i, status: statusOf(w, props.weakSpots) }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.w.weak_count - a.w.weak_count || a.w.resist_count + a.w.immune_count - (b.w.resist_count + b.w.immune_count) || a.i - b.i),
);
// 약점인 팀원이 한 명이라도 있는 타입만 먼저 보여 주고, 나머지는 접어 둔다.
const shown = computed(() => rows.value.filter((r) => r.w.weak_count > 0));
const rest = computed(() => rows.value.filter((r) => r.w.weak_count === 0));
const showRest = ref(false);

// 펼친 동그라미 이미지는 한 번에 하나. 다른 곳을 누르면 닫힌다.
const openKey = ref<string | null>(null);
function outside(e: Event) {
  if (openKey.value && !(e.target as HTMLElement | null)?.closest("[data-stack-root]")) openKey.value = null;
}
onMounted(() => document.addEventListener("pointerdown", outside));
onBeforeUnmount(() => document.removeEventListener("pointerdown", outside));
</script>

<template>
  <section aria-label="타입별 방어">
    <h2 class="mb-1.5 flex items-baseline justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>타입별 방어</span>
      <span class="font-normal">팀원 수</span>
    </h2>
    <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div class="grid grid-cols-[minmax(0,1fr)_5rem_4.25rem_4.25rem] items-center gap-1 py-1.5 text-xs text-zinc-500">
        <span>공격 타입</span><span class="text-right">약점</span><span class="text-right">반감</span><span class="text-right">무효</span>
      </div>
      <AnimatePresence as="ul" mode="popLayout" :initial="false">
        <m.li
          v-for="r in shown"
          :key="r.w.attack_type"
          layout
          :initial="{ opacity: 0, x: -8 }"
          :animate="{ opacity: 1, x: 0 }"
          :exit="{ opacity: 0, x: 8 }"
          :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
          class="border-t border-zinc-100 dark:border-zinc-800"
        >
          <DefenseRow :w="r.w" :status="r.status" :team="team" :open-key="openKey" @open="openKey = $event" />
        </m.li>
      </AnimatePresence>

      <AnimatePresence :initial="false">
        <m.ul
          v-if="showRest"
          key="rest"
          class="overflow-hidden"
          :initial="{ height: 0, opacity: 0 }"
          :animate="{ height: 'auto', opacity: 1 }"
          :exit="{ height: 0, opacity: 0 }"
          :transition="{ type: 'spring', stiffness: 380, damping: 38 }"
        >
          <li v-for="r in rest" :key="r.w.attack_type" class="border-t border-zinc-100 dark:border-zinc-800">
            <DefenseRow plain :w="r.w" :status="r.status" :team="team" :open-key="openKey" @open="openKey = $event" />
          </li>
        </m.ul>
      </AnimatePresence>

      <m.button
        v-if="rest.length"
        type="button"
        class="min-h-11 w-full border-t border-zinc-100 text-center text-xs text-zinc-500 dark:border-zinc-800"
        :while-tap="{ scale: 0.97 }"
        :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
        @click="showRest = !showRest"
      >
        {{ showRest ? "약점이 없는 타입 접기" : `약점이 없는 타입 ${rest.length}개 보기` }}
      </m.button>
    </div>

  </section>
</template>
