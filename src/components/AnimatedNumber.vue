<script setup lang="ts">
import { useReducedMotion, useSpring } from "motion-v";
import { onBeforeUnmount, ref, watch } from "vue";

// 값이 바뀌면 이전 숫자에서 새 숫자까지 스프링으로 굴러가듯 센다.
const props = defineProps<{ value: number }>();
const reduced = useReducedMotion();
const shown = ref(props.value);
const spring = useSpring(props.value, { stiffness: 240, damping: 30, restDelta: 0.01 });
const stop = spring.on("change", (v: number) => (shown.value = Math.round(v)));
watch(
  () => props.value,
  (v) => {
    if (reduced.value) {
      spring.jump(v);
      shown.value = v;
    } else spring.set(v);
  },
);
onBeforeUnmount(stop);
</script>

<template>
  <span class="tabular-nums">{{ shown }}</span>
</template>
