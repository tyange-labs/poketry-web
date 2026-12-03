<script setup lang="ts">
import { ArrowUp } from "@lucide/vue";
import { m } from "motion-v";
import { SPRING, smoothScrollTo } from "../motion";

// 목록을 펼친 뒤에는 접지 않는다. 긴 목록 아래에서 맨 위로 돌아가는 작은 둥근 버튼만 화면 아래(하단 버튼 위)에 띄워 둔다.
function toTop() {
  smoothScrollTo(0);
}
</script>

<template>
  <m.button
    type="button"
    class="sticky bottom-28 z-10 mx-auto flex size-11 items-center justify-center rounded-full bg-white text-zinc-700 shadow-md ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-600"
    aria-label="맨 위로"
    title="맨 위로"
    :while-tap="{ scale: 0.92 }"
    :transition="SPRING.tap"
    @click="toTop"
  >
    <ArrowUp :size="20" :stroke-width="1.75" aria-hidden="true" />
  </m.button>
</template>
