<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, ref, watch } from "vue";
import type { Pokemon } from "../api";
import { filterPokemon } from "../search";
import { MAX_TEAM } from "../team";
import { TYPES, typeColor } from "../types";
import AnimatedNumber from "./AnimatedNumber.vue";
import TypeBadge from "./TypeBadge.vue";
import { SPRING } from "../motion";

const props = defineProps<{ all: Pokemon[]; teamIds: number[]; replacing?: Pokemon | null }>();
const emit = defineEmits<{ pick: [id: number]; info: [pokemon: Pokemon] }>();
const input = ref<HTMLInputElement | null>(null);
// 엔트리에서 바꿀 포켓몬을 눌러 열리면 바로 검색할 수 있게 입력칸에 커서를 둔다.
watch(
  () => props.replacing,
  (r) => {
    if (r) setTimeout(() => input.value?.focus(), 60);
  },
);

const query = ref("");
const type = ref<string | null>(null);
const results = computed(() => filterPokemon(props.all, query.value, type.value));
const PAGE = 24;
const limit = ref(PAGE);
watch([query, type], () => (limit.value = PAGE));
const visible = computed(() => results.value.slice(0, limit.value));
// 첫 탭이 헛도는 원인(재현함): `v-model`은 한글 같은 조합 입력 중에는 값을 반영하지 않고, 확정되는 순간(버튼을 누르며 포커스가 옮겨 갈 때)
// 한꺼번에 반영한다. 그러면 손가락이 닿은 순간 목록이 다시 걸러져 누르던 줄이 바뀌고 클릭이 사라진다.
// 그래서 입력칸은 `input` 이벤트로 조합 중에도 바로 반영한다(타이핑하는 대로 목록이 걸러진다). 목록이 누르기 전에 이미 안정돼 있다.
// 더해서 버튼은 포커스를 가져가지 않게 한다(데스크톱 마우스).
// 그래도 남는 경우(콘솔 로그로 확인): 조합 중에 버튼을 누르면 브라우저가 그 첫 누름을 조합 확정에 써 버려 pointerdown·mousedown·click이 오지 않고
// pointerup만 온다. 그래서 버튼은 click이 아니라 pointerup으로 처리한다(마우스·터치). 키보드(Enter/Space)는 click이고 detail이 0이다.
// 주의: 비활성(disabled) 버튼은 click만 막히고 pointerup은 그대로 온다. 그래서 비활성이면 직접 건너뛴다.
const enabled = (e: Event) => !(e.currentTarget as HTMLButtonElement).disabled;
const press = (run: () => void) => ({
  onPointerup: (e: PointerEvent) => e.button === 0 && enabled(e) && run(),
  onClick: (e: MouseEvent) => e.detail === 0 && enabled(e) && run(),
});
const keepFocus = (e: Event) => e.preventDefault();
// 포켓몬을 넣으면 검색어를 비워서 다음 포켓몬을 바로 찾을 수 있게 한다(타입 거르기는 그대로 둔다).
function pick(id: number) {
  emit("pick", id);
  query.value = "";
}
const full = computed(() => !props.replacing && props.teamIds.length >= MAX_TEAM);
</script>

<template>
  <section>
    <label class="flex h-9 items-center gap-2 rounded-[10px] bg-zinc-200/60 px-3 text-zinc-500 dark:bg-zinc-800">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
      <input
        ref="input"
        :value="query"
        @input="query = ($event.target as HTMLInputElement).value"
        type="search"
        placeholder="이름 또는 도감 번호"
        aria-label="포켓몬 검색"
        enterkeyhint="search"
        class="min-w-0 flex-1 bg-transparent text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100"
      />
    </label>

    <div class="-mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1.5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="타입으로 거르기">
      <m.button
        type="button"
        class="inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[15px] whitespace-nowrap transition-colors"
        :class="type === null ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-200/60 dark:bg-zinc-800'"
        :aria-pressed="type === null"
        :while-tap="{ scale: 0.92 }"
        :transition="SPRING.tap"
        @click="type = null"
      >
        전체
      </m.button>
      <m.button
        v-for="t in TYPES"
        :key="t"
        type="button"
        class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[15px] whitespace-nowrap transition-colors"
        :class="type === t ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'bg-zinc-200/60 dark:bg-zinc-800'"
        :aria-pressed="type === t"
        :while-tap="{ scale: 0.92 }"
        :transition="SPRING.tap"
        @click="type = type === t ? null : t"
      >
        <i class="size-2 rounded-full ring-1 ring-black/10 dark:ring-white/20" :style="{ backgroundColor: typeColor(t) }" />{{ t }}
      </m.button>
    </div>

    <p class="mt-3 mb-1.5 flex justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>전체</span><span class="inline-flex tabular-nums"><AnimatedNumber :value="results.length" />마리</span>
    </p>
    <ul class="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200 dark:divide-zinc-800 dark:bg-zinc-900 dark:ring-zinc-800">
      <li v-for="p in visible" :key="p.id" class="flex min-h-12 items-center gap-1 pl-4">
        <span class="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 py-1.5">
          <span class="text-[17px] font-semibold break-all">{{ p.name }}</span>
          <span class="flex gap-x-2"><TypeBadge v-for="t in p.types" :key="t" :type="t" small /></span>
        </span>
        <button type="button" class="min-h-11 px-2 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" :aria-label="`${p.name} 진화 계통 보기`" @mousedown="keepFocus" v-bind="press(() => $emit('info', p))">
          계통
        </button>
        <m.button
          type="button"
          class="min-h-11 min-w-12 px-3 text-[15px] font-semibold text-(--accent) disabled:text-zinc-400"
          :disabled="full || teamIds.includes(p.id)"
          :aria-label="replacing ? `${p.name}(으)로 교체` : `${p.name} 팀에 넣기`"
          :while-tap="full || teamIds.includes(p.id) ? undefined : { scale: 0.85 }"
          :transition="SPRING.bounce"
          @mousedown="keepFocus"
          v-bind="press(() => pick(p.id))"
        >
          <AnimatePresence mode="popLayout" :initial="false">
            <m.span
              :key="teamIds.includes(p.id) ? 'in' : 'out'"
              class="inline-block"
              :initial="{ scale: 0.4, opacity: 0 }"
              :animate="{ scale: 1, opacity: 1 }"
              :exit="{ scale: 0.4, opacity: 0 }"
              :transition="SPRING.bounce"
              >{{ teamIds.includes(p.id) ? "✓" : replacing ? "교체" : "추가" }}</m.span
            >
          </AnimatePresence>
        </m.button>
      </li>
    </ul>
    <button
      v-if="results.length > limit"
      type="button"
      class="mt-1.5 min-h-11 w-full rounded-xl text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      @click="limit += PAGE"
    >
      {{ Math.min(PAGE, results.length - limit) }}마리 더 보기 ({{ limit }}/{{ results.length }})
    </button>
  </section>
</template>
