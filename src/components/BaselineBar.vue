<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, ref, watch } from "vue";
import type { Analysis, Pokemon } from "../api";
import { diffTeams } from "../baseline";
import { signed } from "../score";
import AnimatedNumber from "./AnimatedNumber.vue";

const props = defineProps<{ baseline: Pokemon[]; team: Pokemon[]; base: Analysis | null; now: Analysis; same: boolean }>();
const emit = defineEmits<{ restore: []; overwrite: [] }>();

const diff = computed(() => diffTeams(props.baseline.map((p) => p.id), props.team.map((p) => p.id)));
const addedNames = computed(() => props.team.filter((p) => diff.value.added.includes(p.id)).map((p) => p.name));
const removedIds = computed(() => new Set(diff.value.removed));

const pct = (a: Analysis | null) => (a?.offense && a.offense.total_weight ? Math.round((a.offense.hit_weight / a.offense.total_weight) * 100) : null);

interface Metric {
  name: string;
  before: number;
  after: number;
  suffix: string;
  delta: number;
  /** 값이 클수록 좋은가 (위험 타입 수는 작을수록 좋다) */
  higherBetter: boolean;
}
const metrics = computed<Metric[]>(() => {
  const b = props.base;
  if (!b) return [];
  const list: Metric[] = [
    { name: "점수", before: b.score, after: props.now.score, suffix: "", delta: props.now.score - b.score, higherBetter: true },
    { name: "위험 타입", before: b.weak_spots.length, after: props.now.weak_spots.length, suffix: "", delta: props.now.weak_spots.length - b.weak_spots.length, higherBetter: false },
  ];
  const pb = pct(b);
  const pn = pct(props.now);
  if (pb !== null && pn !== null) list.push({ name: "공격 범위", before: pb, after: pn, suffix: "%", delta: pn - pb, higherBetter: true });
  return list;
});
const tone = (m: Metric) => (m.delta === 0 ? "text-zinc-500" : (m.delta > 0) === m.higherBetter ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400");

// 덮어쓰기는 실수로 누르기 쉬워서 한 번 더 확인한다.
const confirming = ref(false);
watch(
  () => props.same,
  () => (confirming.value = false),
);
function overwrite() {
  if (!confirming.value) {
    confirming.value = true;
    return;
  }
  confirming.value = false;
  emit("overwrite");
}
</script>

<template>
  <section aria-label="기준 엔트리">
    <h2 class="mb-1.5 flex items-baseline justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>기준 엔트리</span>
      <AnimatePresence mode="popLayout" :initial="false">
        <m.span v-if="same" key="same" :initial="{ opacity: 0, x: 8 }" :animate="{ opacity: 1, x: 0 }" :exit="{ opacity: 0, x: 8 }" :transition="{ duration: 0.2 }">지금과 같아요</m.span>
      </AnimatePresence>
    </h2>
    <div class="space-y-3 rounded-xl bg-white p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <ul class="flex flex-wrap gap-1.5">
        <m.li
          v-for="p in baseline"
          :key="p.id"
          :animate="{ opacity: removedIds.has(p.id) ? 0.55 : 1, scale: removedIds.has(p.id) ? 0.95 : 1 }"
          :transition="{ type: 'spring', stiffness: 420, damping: 28 }"
          class="inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-medium ring-1"
          :class="removedIds.has(p.id) ? 'bg-zinc-50 text-zinc-500 line-through ring-zinc-200 dark:bg-zinc-800/60 dark:ring-zinc-700' : 'bg-zinc-100 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700'"
        >
          {{ p.name }}
        </m.li>
      </ul>
      <AnimatePresence mode="popLayout" :initial="false">
        <m.p
          v-if="addedNames.length"
          key="added"
          class="text-[13px] text-zinc-600 dark:text-zinc-400"
          :initial="{ opacity: 0, y: -6 }"
          :animate="{ opacity: 1, y: 0 }"
          :exit="{ opacity: 0, y: -6 }"
          :transition="{ type: 'spring', stiffness: 500, damping: 34 }"
        >
          바꿔 본 포켓몬 <b class="font-semibold text-zinc-900 dark:text-zinc-100">{{ addedNames.join(", ") }}</b>
        </m.p>
      </AnimatePresence>

      <!-- 기준과 달라지면 비교 칸이 펼쳐지고, 같아지면 접힌다 -->
      <AnimatePresence :initial="false">
        <m.div
          v-if="!same && metrics.length"
          key="metrics"
          class="overflow-hidden"
          :initial="{ height: 0, opacity: 0 }"
          :animate="{ height: 'auto', opacity: 1 }"
          :exit="{ height: 0, opacity: 0 }"
          :transition="{ type: 'spring', stiffness: 380, damping: 38 }"
        >
          <dl class="grid grid-cols-3 gap-2">
            <div v-for="mt in metrics" :key="mt.name" class="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60">
              <dt class="text-[12px] text-zinc-500">{{ mt.name }}</dt>
              <dd class="text-[15px] font-semibold tabular-nums">
                {{ mt.before }}{{ mt.suffix }} → <AnimatedNumber :value="mt.after" />{{ mt.suffix }}
                <span class="ml-0.5 text-[12px]" :class="tone(mt)">{{ mt.delta ? signed(mt.delta) : "" }}</span>
              </dd>
            </div>
          </dl>
        </m.div>
      </AnimatePresence>

      <div class="flex gap-2">
        <m.button
          type="button"
          class="min-h-11 flex-1 rounded-xl bg-zinc-100 px-2 text-[14px] font-medium whitespace-nowrap transition-colors disabled:text-zinc-400 dark:bg-zinc-800"
          :disabled="same"
          :while-tap="same ? undefined : { scale: 0.95 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="emit('restore')"
        >
          기준으로 되돌리기
        </m.button>
        <m.button
          type="button"
          class="relative min-h-11 flex-1 overflow-hidden rounded-xl px-2 text-[14px] font-medium whitespace-nowrap transition-colors disabled:text-zinc-400"
          :class="confirming ? 'bg-red-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800'"
          :disabled="same"
          :while-tap="same ? undefined : { scale: 0.95 }"
          :animate="confirming ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }"
          :transition="confirming ? { duration: 0.35 } : { type: 'spring', stiffness: 600, damping: 30 }"
          @click="overwrite"
        >
          <AnimatePresence mode="popLayout" :initial="false">
            <m.span
              :key="confirming ? 'sure' : 'idle'"
              class="block"
              :initial="{ y: 16, opacity: 0 }"
              :animate="{ y: 0, opacity: 1 }"
              :exit="{ y: -16, opacity: 0 }"
              :transition="{ type: 'spring', stiffness: 520, damping: 32 }"
              >{{ confirming ? "정말 덮어쓸까요?" : "현재로 덮어쓰기" }}</m.span
            >
          </AnimatePresence>
        </m.button>
      </div>
    </div>
  </section>
</template>
