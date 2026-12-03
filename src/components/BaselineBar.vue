<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { ref, watch } from "vue";

const props = defineProps<{ same: boolean }>();
const emit = defineEmits<{ restore: []; overwrite: [] }>();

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
  <div class="-mt-4 flex gap-2" aria-label="기준 엔트리">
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
</template>
