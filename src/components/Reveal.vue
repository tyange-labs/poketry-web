<script setup lang="ts">
import { m } from "motion-v";
import { SPRING, stagger } from "../motion";

// 뼈대 → 실제 내용으로 바뀔 때 쓰는 등장. 위에서부터 index 순서로 조금씩 늦게, 살짝 아래에서 떠오르며 자리를 잡는다.
// 불투명도는 움직이지 않는다: 뼈대와 내용이 한 덩어리로 교차 페이드하는 동안 블록마다 늦게 켜지면 둘 다 안 보이는 구간(깜빡임)이 생긴다.
// 한 화면의 블록마다 감싸고 index를 0, 1, 2…로 준다(상한이 있어 많아도 총 시간은 늘지 않는다).
defineProps<{ index?: number }>();
</script>

<template>
  <m.div :initial="{ y: 12 }" :animate="{ y: 0, transition: { ...SPRING.list, delay: stagger(index ?? 0, 0.07, 5) } }">
    <slot />
  </m.div>
</template>
