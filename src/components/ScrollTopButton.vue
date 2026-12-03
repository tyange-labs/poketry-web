<script setup lang="ts">
import { ArrowUp } from "@lucide/vue";
import { useWindowScroll } from "@vueuse/core";
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import { SPRING, smoothScrollTo } from "../motion";

// 긴 화면 아래에서 맨 위로 돌아가는 작은 둥근 버튼. 하단 바 위에 sticky로 떠 있다.
// 맨 위 근처(SHOW_AFTER px 안)가 보이는 동안은 돌아갈 곳이 바로 거기라서 숨긴다.
const SHOW_AFTER = 160;
const { y } = useWindowScroll();
const visible = computed(() => y.value > SHOW_AFTER);
</script>

<template>
  <!-- 자리(h-11)는 늘 차지해서, 버튼이 나타나고 사라져도 아래 내용이 밀리지 않는다 -->
  <div class="pointer-events-none sticky bottom-28 z-10 flex h-11 justify-center">
    <AnimatePresence :initial="false">
      <m.button
        v-if="visible"
        type="button"
        class="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-white text-zinc-700 shadow-md ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-600"
        aria-label="맨 위로"
        title="맨 위로"
        :initial="{ opacity: 0, scale: 0.7, y: 8 }"
        :animate="{ opacity: 1, scale: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.7, y: 8 }"
        :while-tap="{ scale: 0.92 }"
        :transition="SPRING.tap"
        @click="smoothScrollTo(0)"
      >
        <ArrowUp :size="20" :stroke-width="1.75" aria-hidden="true" />
      </m.button>
    </AnimatePresence>
  </div>
</template>
