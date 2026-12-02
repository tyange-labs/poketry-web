<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Analysis, Pokemon } from "../api";
import { diffTeams } from "../baseline";
import { signed } from "../score";

const props = defineProps<{ baseline: Pokemon[]; team: Pokemon[]; base: Analysis | null; now: Analysis; same: boolean }>();
const emit = defineEmits<{ restore: []; overwrite: [] }>();

const diff = computed(() => diffTeams(props.baseline.map((p) => p.id), props.team.map((p) => p.id)));
const addedNames = computed(() => props.team.filter((p) => diff.value.added.includes(p.id)).map((p) => p.name));
const removedIds = computed(() => new Set(diff.value.removed));

const pct = (a: Analysis | null) => (a?.offense && a.offense.total_weight ? Math.round((a.offense.hit_weight / a.offense.total_weight) * 100) : null);

interface Metric {
  name: string;
  before: string;
  after: string;
  delta: number;
  /** 값이 클수록 좋은가 (약점 수는 작을수록 좋다) */
  higherBetter: boolean;
}
const metrics = computed<Metric[]>(() => {
  const b = props.base;
  if (!b) return [];
  const list: Metric[] = [
    { name: "점수", before: `${b.score}`, after: `${props.now.score}`, delta: props.now.score - b.score, higherBetter: true },
    { name: "약점", before: `${b.weak_spots.length}`, after: `${props.now.weak_spots.length}`, delta: props.now.weak_spots.length - b.weak_spots.length, higherBetter: false },
  ];
  const pb = pct(b);
  const pn = pct(props.now);
  if (pb !== null && pn !== null) list.push({ name: "공격 범위", before: `${pb}%`, after: `${pn}%`, delta: pn - pb, higherBetter: true });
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
      <span v-if="same">지금과 같아요</span>
    </h2>
    <div class="space-y-3 rounded-xl bg-white p-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <ul class="flex flex-wrap gap-1.5">
        <li
          v-for="p in baseline"
          :key="p.id"
          class="inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-medium ring-1"
          :class="removedIds.has(p.id) ? 'bg-zinc-50 text-zinc-500 line-through ring-zinc-200 dark:bg-zinc-800/60 dark:ring-zinc-700' : 'bg-zinc-100 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700'"
        >
          {{ p.name }}
        </li>
      </ul>
      <p v-if="addedNames.length" class="text-[13px] text-zinc-600 dark:text-zinc-400">
        바꿔 본 포켓몬 <b class="font-semibold text-zinc-900 dark:text-zinc-100">{{ addedNames.join(", ") }}</b>
      </p>

      <dl v-if="!same && metrics.length" class="grid grid-cols-3 gap-2">
        <div v-for="m in metrics" :key="m.name" class="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60">
          <dt class="text-[12px] text-zinc-500">{{ m.name }}</dt>
          <dd class="text-[15px] font-semibold tabular-nums">
            {{ m.before }} → {{ m.after }}
            <span class="ml-0.5 text-[12px]" :class="tone(m)">{{ m.delta ? signed(m.delta) : "" }}</span>
          </dd>
        </div>
      </dl>

      <div class="flex gap-2">
        <button
          type="button"
          class="min-h-11 flex-1 rounded-xl bg-zinc-100 px-2 text-[14px] font-medium whitespace-nowrap transition-colors enabled:active:bg-zinc-200 disabled:text-zinc-400 dark:bg-zinc-800 dark:enabled:active:bg-zinc-700"
          :disabled="same"
          @click="emit('restore')"
        >
          기준으로 되돌리기
        </button>
        <button
          type="button"
          class="min-h-11 flex-1 rounded-xl px-2 text-[14px] font-medium whitespace-nowrap transition-colors disabled:text-zinc-400"
          :class="confirming ? 'bg-red-600 text-white' : 'bg-zinc-100 enabled:active:bg-zinc-200 dark:bg-zinc-800 dark:enabled:active:bg-zinc-700'"
          :disabled="same"
          @click="overwrite"
        >
          {{ confirming ? "정말 덮어쓸까요?" : "현재로 덮어쓰기" }}
        </button>
      </div>
    </div>
  </section>
</template>
