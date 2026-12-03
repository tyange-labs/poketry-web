<script setup lang="ts">
import { onBeforeUnmount } from "vue";
import type { Pokemon } from "../api";
import PokeSprite from "./PokeSprite.vue";

// 개수 옆에 겹쳐 뜨는 작은 동그라미 이미지들. 누르면 펼쳐지고(토글), 꾹 누르고 있는 동안에도 펼쳐진다.
const props = defineProps<{ members: Pokemon[]; open: boolean; quad?: number; label: string }>();
const emit = defineEmits<{ "update:open": [open: boolean] }>();

const SHOWN = 3;
const HOLD_MS = 260;
let timer: ReturnType<typeof setTimeout> | null = null;
let held = false;
function down() {
  held = false;
  timer = setTimeout(() => {
    held = true;
    emit("update:open", true);
  }, HOLD_MS);
}
function up() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (held) emit("update:open", false); // 꾹 눌러 열었다면 손을 떼면 닫힌다
}
function click() {
  if (held) return held = false; // 꾹 누르기가 끝난 직후의 클릭은 무시
  emit("update:open", !props.open);
}
onBeforeUnmount(() => timer && clearTimeout(timer));
</script>

<template>
  <button
    v-if="members.length"
    type="button"
    class="inline-flex touch-manipulation items-center rounded-full py-1 pr-0.5 pl-1 select-none [-webkit-touch-callout:none]"
    :class="open ? 'bg-zinc-100 dark:bg-zinc-800' : ''"
    :aria-expanded="open"
    :aria-label="`${label}: ${members.map((p) => p.name).join(', ')}`"
    @pointerdown="down"
    @pointerup="up"
    @pointercancel="up"
    @pointerleave="up"
    @contextmenu.prevent
    @click="click"
  >
    <span class="flex -space-x-1.5">
      <span
        v-for="(p, i) in members.slice(0, SHOWN)"
        :key="p.id"
        class="relative flex size-5 items-center justify-center overflow-hidden rounded-full bg-zinc-100 ring-2 dark:bg-zinc-800"
        :class="i < (quad ?? 0) ? 'ring-red-500 dark:ring-red-400' : 'ring-white dark:ring-zinc-900'"
        :style="{ zIndex: SHOWN - i }"
      >
        <PokeSprite :pokemon="p" :size="26" class="pointer-events-none max-w-none" />
      </span>
    </span>
  </button>
</template>
