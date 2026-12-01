<script setup lang="ts">
import { m, useMotionValue, useSpring, useTransform } from "motion-v";
import { onBeforeUnmount, onMounted } from "vue";
import type { Flight } from "../flight";
import PokeSprite from "./PokeSprite.vue";

const props = defineProps<{ flight: Flight }>();

const SIZE = 80;
const DELAY = 0.05;

// 알약 위에 떠 있던 이미지(알약 중심에서 위로 44px)에서 출발해서, 칸 중심으로 날아간다.
const { rect, pokemon } = props.flight.origin;
const from = { x: rect.left + rect.width / 2, y: rect.top - 44 };
// 칸이 화면 밖(스크롤을 내린 경우)이면 화면 가장자리에서 흡수되게 목적지를 가장자리 안쪽으로 당긴다.
const EDGE = 36;
function to() {
  const r = props.flight.target();
  if (!r) return from;
  const h = typeof innerHeight === "number" ? innerHeight : 800;
  const w = typeof innerWidth === "number" ? innerWidth : 400;
  return {
    x: Math.min(Math.max(r.left + r.width / 2, EDGE), w - EDGE),
    y: Math.min(Math.max(r.top + r.height / 2, EDGE), h - EDGE),
  };
}

// 진행도 p(0 → 1) 하나에서 위치·크기·투명도가 모두 나온다. 목적지는 읽을 때마다 새로 구한다.
const target = useMotionValue(0);
const p = useSpring(target, { stiffness: 190, damping: 23, mass: 0.9, restDelta: 0.001, restSpeed: 0.01 });
const x = useTransform(p, (v: number) => from.x + (to().x - from.x) * v - SIZE / 2);
const y = useTransform(p, (v: number) => from.y + (to().y - from.y) * v - SIZE / 2 - Math.sin(Math.PI * v) * 22);
const scale = useTransform(p, (v: number) => 1 - 0.55 * v);
// 끝에서 칸이 채워지는 것과 겹쳐서 녹아든다
const opacity = useTransform(p, (v: number) => (v < 0.7 ? 1 : Math.max(0, 1 - (v - 0.7) / 0.3)));

let startTimer: ReturnType<typeof setTimeout> | undefined;
let stopListening: (() => void) | undefined;
onMounted(() => {
  // 거의 도착했을 때(남은 거리 0.5% 이하) 끝난 것으로 본다
  stopListening = p.on("change", (v: number) => {
    if (v >= 0.995) props.flight.done();
  });
  startTimer = setTimeout(() => target.set(1), DELAY * 1000);
});
onBeforeUnmount(() => {
  clearTimeout(startTimer);
  stopListening?.();
});
</script>

<template>
  <!-- 짧게 눌러 넣었을 때만 살며시 나타난다. 꾹 눌렀다면 이미 같은 자리에 떠 있던 이미지가 이어진다. -->
  <m.span
    class="fixed top-0 left-0 size-20"
    :initial="{ opacity: flight.origin.tapped ? 0 : 1 }"
    :animate="{ opacity: 1 }"
    :transition="{ duration: 0.08 }"
  >
    <m.span class="block size-20" :style="{ x, y, scale, opacity }">
      <PokeSprite :pokemon="pokemon" :size="SIZE" class="drop-shadow-sm" />
    </m.span>
  </m.span>
</template>
