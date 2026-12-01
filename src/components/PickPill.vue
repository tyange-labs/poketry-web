<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import type { Pokemon } from "../api";
import { pushFlash } from "../flash";
import { createHoldEvolve, type HoldEvolve, type HoldState } from "../holdEvolve";
import PokeSprite from "./PokeSprite.vue";

// line[0]은 기본 단계, 뒤는 같은 후보 목록 안의 진화형이다.
const props = defineProps<{ line: Pokemon[]; disabled?: boolean }>();
const emit = defineEmits<{ pick: [id: number] }>();

const button = useTemplateRef<HTMLButtonElement>("button");
const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEP_MS = reduced ? 400 : 1300;

const state = ref<HoldState>({ phase: "idle", stage: 0, evolving: false });
let hold: HoldEvolve | null = null;

function commit(stage: number) {
  const mon = props.line[Math.min(stage, props.line.length - 1)]!;
  if (button.value) pushFlash(mon, button.value.getBoundingClientRect());
  emit("pick", mon.id);
}

function build() {
  hold?.dispose();
  state.value = { phase: "idle", stage: 0, evolving: false };
  hold = createHoldEvolve({
    stages: props.line.length,
    stepMs: STEP_MS,
    onCommit: (stage) => commit(stage),
    onChange: (s) => (state.value = s),
  });
}
build();
watch(() => props.line.map((p) => p.id).join(), build);
onBeforeUnmount(() => hold?.dispose());

function onDown(e: PointerEvent) {
  if (props.disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
  try {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); // 손가락이 알약 밖으로 나가도 떼는 순간을 받는다
  } catch {
    /* 지원하지 않거나 이미 끝난 포인터면 무시 */
  }
  hold?.down();
}
// 키보드(Enter·Space)는 detail이 0인 클릭으로 온다. 마우스·터치는 위 포인터 이벤트가 처리한다.
function onClick(e: MouseEvent) {
  if (e.detail === 0 && !props.disabled) commit(0);
}

const base = computed(() => props.line[0]!);
const next = computed(() => props.line[1] ?? null);
const evolutions = computed(() => props.line.slice(1));
const from = computed(() => props.line[state.value.stage]!);
const to = computed(() => props.line[state.value.stage + 1] ?? null);
const label = computed(() =>
  next.value ? `${base.value.name} 추가. 길게 누르면 ${next.value.name}(으)로 진화해서 추가` : `${base.value.name} 추가`,
);
const fade = computed(() => (state.value.evolving ? `opacity ${STEP_MS}ms ease-in-out` : "none"));
</script>

<template>
  <span class="relative inline-block">
    <button
      ref="button"
      type="button"
      class="relative inline-flex h-11 touch-manipulation items-center gap-1.5 rounded-full bg-white pr-3 pl-2 text-[15px] font-semibold whitespace-nowrap ring-1 ring-zinc-200 transition select-none [-webkit-touch-callout:none] disabled:bg-zinc-100 disabled:text-zinc-400 disabled:ring-0 dark:bg-zinc-900 dark:ring-zinc-800 dark:disabled:bg-zinc-800"
      :class="state.phase !== 'idle' ? 'scale-[0.97] bg-zinc-100 dark:bg-zinc-800' : ''"
      :disabled="disabled"
      :aria-label="label"
      @pointerdown="onDown"
      @pointerup="hold?.up()"
      @pointercancel="hold?.cancel()"
      @contextmenu.prevent
      @click="onClick"
    >
      <PokeSprite :pokemon="base" :size="28" />
      <span>{{ base.name }}</span>
      <span class="text-lg leading-none font-medium text-(--accent)" aria-hidden="true">+</span>
    </button>
    <!-- 진화형: 이미지만 작은 원 안에. 둘 이상이면 겹쳐서 늘어놓고, 꾹 눌러 도달한 단계는 테두리를 강조한다 -->
    <span v-if="evolutions.length" class="pointer-events-none absolute -right-1 -bottom-1.5 flex -space-x-1.5" aria-hidden="true">
      <span
        v-for="(mon, i) in evolutions"
        :key="mon.id"
        class="flex size-5 items-center justify-center overflow-hidden rounded-full border-[1.5px] bg-white transition-colors dark:bg-zinc-900"
        :class="state.phase === 'hold' && state.stage > i ? 'border-(--accent)' : 'border-zinc-300 dark:border-zinc-600'"
        :style="{ zIndex: evolutions.length - i }"
      >
        <PokeSprite :pokemon="mon" :size="16" />
      </span>
    </span>

    <!-- 꾹 누르는 동안 보이는 이미지: 이미지만 천천히 바뀌고 알약은 그대로 -->
    <span v-if="state.phase === 'hold'" class="pointer-events-none absolute bottom-full left-1/2 z-10 -ml-12 mb-1 size-24" aria-hidden="true">
      <PokeSprite
        :pokemon="from"
        :size="96"
        class="absolute inset-0 drop-shadow-md"
        :style="{ opacity: state.evolving ? 0 : 1, transition: fade }"
      />
      <PokeSprite
        v-if="to"
        :pokemon="to"
        :size="96"
        class="absolute inset-0 drop-shadow-md"
        :style="{ opacity: state.evolving ? 1 : 0, transition: fade }"
      />
    </span>

    <!-- 눈으로 보이지 않는 보조 경로: 키보드로 진화형을 바로 넣는다 -->
    <button
      v-for="(mon, i) in line.slice(1)"
      :key="mon.id"
      type="button"
      class="sr-only focus:not-sr-only focus:absolute focus:top-full focus:left-0 focus:z-10 focus:mt-1 focus:rounded-lg focus:bg-white focus:px-2 focus:py-1 focus:text-xs focus:shadow focus:ring-1 focus:ring-zinc-300 dark:focus:bg-zinc-900"
      :disabled="disabled"
      @click="commit(i + 1)"
    >
      {{ mon.name }} 추가
    </button>
  </span>
</template>
