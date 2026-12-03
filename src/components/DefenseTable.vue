<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import type { DefenseSort, Pokemon, WeaknessRow } from "../api";
import { SPRING, stagger } from "../motion";
import { statusOf } from "../score";
import DefenseRow from "./DefenseRow.vue";
import SkeletonRows from "./SkeletonRows.vue";

// 줄의 순서는 서버가 정해서 준다(요청의 `sort`). 여기서는 그대로 그린다.
// shownSort: 지금 `weaknesses`가 어떤 순서로 온 것인지(sort는 요청한 순서라 먼저 바뀐다).
const props = defineProps<{ weaknesses: WeaknessRow[]; weakSpots: string[]; team: Pokemon[]; fixTypes: string[]; shownSort: DefenseSort; loading?: boolean }>();
const sort = defineModel<DefenseSort>("sort", { required: true });
const SORTS: { value: DefenseSort; label: string }[] = [
  { value: "weak", label: "약한 순" },
  { value: "strong", label: "강한 순" },
];

const route = useRoute();
const fixTo = (type: string) => (props.fixTypes.includes(type) ? { name: "fix", params: { type }, query: route.query } : undefined);

const rows = computed(() => props.weaknesses.map((w) => ({ w, status: statusOf(w, props.weakSpots) })));
// 약한 순: 약점인 팀원이 한 명이라도 있는 타입만 먼저 보여 주고, 나머지는 접어 둔다. 강한 순: 모든 타입을 순서대로.
const shown = computed(() => (props.shownSort === "weak" ? rows.value.filter((r) => r.w.weak_count > 0) : rows.value));
const rest = computed(() => (props.shownSort === "weak" ? rows.value.filter((r) => r.w.weak_count === 0) : []));
const showRest = ref(false);

// 순서를 바꾸면 이전 줄이 먼저 사라지고(mode="wait"), 새 줄이 위에서부터 하나씩 차례로 나타난다. 두 동작이 겹치지 않는다.
// 처음 화면이 열릴 때는 움직이지 않고, 순서를 한 번 바꾼 뒤부터만 나타나는 움직임을 쓴다.
const swapped = ref(false);
watch(
  () => props.shownSort,
  () => (swapped.value = true),
);
const ROW_STEP = 0.03;
const ROW_STAGGER_CAP = 12;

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
    <div class="mb-2 flex justify-end">
      <div role="group" aria-label="정렬" class="inline-flex rounded-lg bg-zinc-200/60 p-0.5 text-xs dark:bg-zinc-800">
        <button
          v-for="o in SORTS"
          :key="o.value"
          type="button"
          :aria-pressed="sort === o.value"
          class="min-h-9 rounded-md px-3.5 transition-colors"
          :class="sort === o.value ? 'bg-white font-medium text-zinc-900 shadow-sm dark:bg-zinc-600 dark:text-zinc-100' : 'text-zinc-500'"
          @click="sort = o.value"
        >
          {{ o.label }}
        </button>
      </div>
    </div>
    <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div class="grid grid-cols-[minmax(0,1fr)_5rem_4.25rem_4.25rem] items-center gap-1 py-1.5 text-xs text-zinc-500">
        <span>공격 타입</span><span class="text-right">약점</span><span class="text-right">반감</span><span class="text-right">무효</span>
      </div>
      <AnimatePresence mode="wait" :initial="false">
        <!-- 새 순서를 서버에서 받는 동안(미리 받아 둔 게 없을 때)은 뼈대를 보여 준다. 줄은 곧바로 사라지기 시작해서 눌렀다는 반응이 바로 보인다. -->
        <m.div v-if="loading" key="loading" :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="{ duration: 0.12 }">
          <SkeletonRows :count="shown.length || 7" />
        </m.div>
        <m.div v-else :key="shownSort" :exit="{ opacity: 0 }" :transition="{ duration: 0.12 }">
          <AnimatePresence as="ul" mode="popLayout" :initial="swapped">
            <m.li
              v-for="(r, i) in shown"
              :key="r.w.attack_type"
              layout
              :initial="{ opacity: 0, y: 8 }"
              :animate="{ opacity: 1, x: 0, y: 0, transition: { ...SPRING.list, delay: swapped ? stagger(i, ROW_STEP, ROW_STAGGER_CAP) : 0 } }"
              :exit="{ opacity: 0, x: 8 }"
              :transition="SPRING.list"
              class="border-t border-zinc-100 dark:border-zinc-800"
            >
              <DefenseRow :w="r.w" :status="r.status" :team="team" :open-key="openKey" :plain="r.w.weak_count === 0" :to="fixTo(r.w.attack_type)" @open="openKey = $event" />
            </m.li>
          </AnimatePresence>
        </m.div>
      </AnimatePresence>

      <AnimatePresence :initial="false">
        <m.ul
          v-if="showRest"
          key="rest"
          class="overflow-hidden"
          :initial="{ height: 0, opacity: 0 }"
          :animate="{ height: 'auto', opacity: 1 }"
          :exit="{ height: 0, opacity: 0 }"
          :transition="SPRING.sheet"
        >
          <li v-for="r in rest" :key="r.w.attack_type" class="border-t border-zinc-100 dark:border-zinc-800">
            <DefenseRow plain :w="r.w" :status="r.status" :team="team" :open-key="openKey" @open="openKey = $event" />
          </li>
        </m.ul>
      </AnimatePresence>

      <m.button
        v-if="rest.length && !loading"
        type="button"
        class="min-h-11 w-full border-t border-zinc-100 text-center text-xs text-zinc-500 dark:border-zinc-800"
        :while-tap="{ scale: 0.97 }"
        :transition="SPRING.tap"
        @click="showRest = !showRest"
      >
        {{ showRest ? "약점이 없는 타입 접기" : `약점이 없는 타입 ${rest.length}개 보기` }}
      </m.button>
    </div>

  </section>
</template>
