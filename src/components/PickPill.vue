<script setup lang="ts">
import { AnimatePresence, m, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion-v";
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import type { Pokemon } from "../api";
import type { AddOrigin } from "../flight";
import { createHoldEvolve, type HoldEvolve, type HoldState } from "../holdEvolve";
import PokeSprite from "./PokeSprite.vue";

// line[0]은 기본 단계, 뒤는 같은 후보 목록 안의 진화형이다.
const props = defineProps<{ line: Pokemon[]; disabled?: boolean }>();
const emit = defineEmits<{ pick: [id: number, origin?: AddOrigin] }>();

const button = useTemplateRef<HTMLButtonElement>("button");
const cancelMark = useTemplateRef<HTMLElement>("cancelMark");
const reduced = useReducedMotion();

// 진행도 하나(0 = 기본형, 1 = 첫 진화형, …)가 이미지 교차와 원 테두리를 모두 이끈다.
// 목표 단계가 바뀌면 스프링이 속도를 이어 받아 따라가서, 도중에 ✕로 끌거나 손을 떼어도 끊기지 않는다.
const MAX_STAGES = 4;
const target = useMotionValue(0);
const progress = useSpring(target, { stiffness: 55, damping: 16, restDelta: 0.001, restSpeed: 0.001 });
const layer = Array.from({ length: MAX_STAGES }, (_, k) => useTransform(progress, (v: number) => Math.max(0, 1 - Math.abs(v - k))));
const ring = Array.from({ length: MAX_STAGES - 1 }, (_, i) => useTransform(progress, (v: number) => Math.min(1, Math.max(0, v - i))));

// 누르는 느낌은 아주 작은 크기 변화로만.
const press = useMotionValue(1);
const pressScale = useSpring(press, { stiffness: 600, damping: 34 });

const state = ref<HoldState>({ phase: "idle", reverted: false });
let hold: HoldEvolve | null = null;
let resetTimer: ReturnType<typeof setTimeout> | undefined;

function resetProgress() {
  target.jump(0);
  progress.jump(0);
}

function commit(stage: number, tapped = false) {
  const mon = props.line[Math.min(stage, props.line.length - 1)]!;
  const r = button.value?.getBoundingClientRect();
  // 이미지가 알약에서 엔트리 칸으로 날아가는 연출은 받는 쪽(App)이 순서를 정해서 돌린다
  emit("pick", mon.id, r ? { pokemon: mon, rect: { left: r.left, top: r.top, width: r.width, height: r.height }, tapped } : undefined);
  // 이미지가 떠나는 동안 진행도를 건드리지 않는다
  clearTimeout(resetTimer);
  resetTimer = setTimeout(resetProgress, 400);
}

function build() {
  hold?.dispose();
  clearTimeout(resetTimer);
  resetProgress();
  state.value = { phase: "idle", reverted: false };
  hold = createHoldEvolve({
    stages: Math.min(props.line.length, MAX_STAGES),
    drive: (t) => (reduced.value ? progress.jump(t) : target.set(t)),
    getProgress: () => progress.get(),
    onCommit: (stage, tapped) => {
      press.set(1);
      commit(stage, tapped);
    },
    onChange: (s) => (state.value = s),
  });
}
build();
watch(() => props.line.map((p) => p.id).join(), build);
onBeforeUnmount(() => {
  hold?.dispose();
  clearTimeout(resetTimer);
});

function onDown(e: PointerEvent) {
  if (props.disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
  try {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); // 손가락이 알약 밖으로 나가도 떼는 순간을 받는다
  } catch {
    /* 지원하지 않거나 이미 끝난 포인터면 무시 */
  }
  if (hold?.down()) press.set(0.97);
}
function onUp() {
  hold?.up();
}
function onCancel() {
  press.set(1);
  hold?.cancel();
  clearTimeout(resetTimer);
  resetTimer = setTimeout(resetProgress, 300);
}

// 길게 누른 채 끌어서 ✕ 위에 올리면 기본형으로 돌아간다. 손가락이 가리지 않게 약간 넉넉한 영역으로 맞춘다.
const REACH = 10;
function onMove(e: PointerEvent) {
  if (state.value.phase !== "hold" || !cancelMark.value) return;
  const r = cancelMark.value.getBoundingClientRect();
  const inside = e.clientX >= r.left - REACH && e.clientX <= r.right + REACH && e.clientY >= r.top - REACH && e.clientY <= r.bottom + REACH;
  if (inside) hold?.revert();
  else hold?.resume();
}
// 키보드(Enter·Space)는 detail이 0인 클릭으로 온다. 마우스·터치는 위 포인터 이벤트가 처리한다.
function onClick(e: MouseEvent) {
  if (e.detail === 0 && !props.disabled) commit(0, true);
}

const base = computed(() => props.line[0]!);
const evolutions = computed(() => props.line.slice(1, MAX_STAGES));
const holding = computed(() => state.value.phase === "hold");
const label = computed(() =>
  props.line[1] ? `${base.value.name} 추가. 길게 누르면 ${props.line[1].name}(으)로 진화해서 추가` : `${base.value.name} 추가`,
);
</script>

<template>
  <span class="relative inline-block">
    <m.span class="inline-block" :style="{ scale: pressScale }">
      <button
        ref="button"
        type="button"
        class="relative inline-flex h-11 touch-manipulation items-center gap-1.5 rounded-full bg-white pr-3 pl-2 text-[15px] font-semibold whitespace-nowrap ring-1 ring-zinc-200 transition-colors duration-150 select-none [-webkit-touch-callout:none] disabled:bg-zinc-100 disabled:text-zinc-400 disabled:ring-0 dark:bg-zinc-900 dark:ring-zinc-800 dark:disabled:bg-zinc-800"
        :class="holding ? 'bg-zinc-100 dark:bg-zinc-800' : ''"
        :disabled="disabled"
        :aria-label="label"
        @pointerdown="onDown"
        @pointerup="onUp"
        @pointermove="onMove"
        @pointercancel="onCancel"
        @contextmenu.prevent
        @click="onClick"
      >
        <PokeSprite :pokemon="base" :size="28" />
        <span>{{ base.name }}</span>
        <span class="text-lg leading-none font-medium text-(--accent)" aria-hidden="true">+</span>
      </button>
    </m.span>

    <!-- 진화형: 이미지만 작은 원 안에. 둘 이상이면 겹쳐서 늘어놓고, 꾹 눌러 도달한 단계는 테두리가 서서히 차오른다 -->
    <span v-if="evolutions.length" class="pointer-events-none absolute -right-1 -bottom-1.5 flex -space-x-1.5" aria-hidden="true">
      <span
        v-for="(mon, i) in evolutions"
        :key="mon.id"
        class="relative flex size-5 items-center justify-center rounded-full border-[1.5px] border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"
        :style="{ zIndex: evolutions.length - i }"
      >
        <PokeSprite :pokemon="mon" :size="16" />
        <m.span class="absolute -inset-[1.5px] rounded-full border-[1.5px] border-(--accent)" :style="{ opacity: ring[i] }" />
      </span>
    </span>

    <!-- 꾹 누르는 동안 보이는 이미지: 이미지만 천천히 서로 바뀌고 알약은 그대로 -->
    <AnimatePresence>
      <m.div
        v-if="holding"
        key="pop"
        class="pointer-events-none absolute bottom-full left-1/2 z-10 -ml-10 mb-1 size-20"
        :initial="{ opacity: 0, y: 8, scale: 0.92 }"
        :animate="{ opacity: 1, y: 0, scale: 1 }"
        :exit="{ opacity: 0, transition: { duration: 0.04 } }"
        :transition="{ type: 'spring', stiffness: 420, damping: 32 }"
        aria-hidden="true"
      >
        <m.span v-for="(mon, k) in line.slice(0, MAX_STAGES)" :key="mon.id" class="absolute inset-0" :style="{ opacity: layer[k] }">
          <PokeSprite :pokemon="mon" :size="80" class="drop-shadow-sm" />
        </m.span>
      </m.div>
    </AnimatePresence>

    <!-- 진화를 취소하는 자리: 길게 누르는 동안만. 여기에 올리면 기본형으로 돌아간다 -->
    <AnimatePresence>
      <m.div
        v-if="holding && line.length > 1"
        key="cancel"
        class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-6 ml-14"
        :initial="{ opacity: 0, scale: 0.6 }"
        :animate="{ opacity: 1, scale: 1 }"
        :exit="{ opacity: 0, scale: 0.6 }"
        :transition="{ type: 'spring', stiffness: 500, damping: 30 }"
        aria-hidden="true"
      >
        <m.span
          class="flex size-10 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150"
          :class="state.reverted ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900' : 'border-zinc-300 bg-white text-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-400'"
          :animate="{ scale: state.reverted ? 1.14 : 1 }"
          :transition="{ type: 'spring', stiffness: 500, damping: 26 }"
        >
          <span ref="cancelMark" class="flex size-10 items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </span>
        </m.span>
      </m.div>
    </AnimatePresence>

    <!-- 눈으로 보이지 않는 보조 경로: 키보드로 진화형을 바로 넣는다 -->
    <button
      v-for="(mon, i) in line.slice(1)"
      :key="mon.id"
      type="button"
      class="sr-only focus:not-sr-only focus:absolute focus:top-full focus:left-0 focus:z-10 focus:mt-1 focus:rounded-lg focus:bg-white focus:px-2 focus:py-1 focus:text-xs focus:shadow focus:ring-1 focus:ring-zinc-300 dark:focus:bg-zinc-900"
      :disabled="disabled"
      @click="commit(i + 1, true)"
    >
      {{ mon.name }} 추가
    </button>
  </span>
</template>
