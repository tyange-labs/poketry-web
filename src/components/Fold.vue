<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import { fold, FOLD_TRANSITION } from "../motion";

// 열리고 닫힐 때 "보이는 만큼"의 높이만 부드럽게 움직이는 상자. 안의 항목 모션은 안쪽에서 따로 준다.
// cap: 화면에 한 번에 보이는 대략의 높이(px). 내용이 이보다 작으면 그만큼만 움직인다.
const props = withDefaults(defineProps<{ open: boolean; cap?: number }>(), { cap: 640 });
const f = computed(() => fold(props.cap));
</script>

<template>
  <AnimatePresence :initial="false">
    <m.div v-if="open" :initial="f.hidden" :animate="f.shown" :exit="f.leave" :transition="FOLD_TRANSITION">
      <slot />
    </m.div>
  </AnimatePresence>
</template>
