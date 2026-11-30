<script setup lang="ts">
import { computed } from "vue";
import { typeColor } from "../types";

const props = defineProps<{ type: string; small?: boolean }>();
const color = computed(() => typeColor(props.type));
</script>

<template>
  <!-- 타입은 색 점 하나와 이름만. 색은 약점/안정 같은 상태에 아껴 쓴다. -->
  <span
    class="inline-flex items-center gap-1 whitespace-nowrap text-zinc-600 dark:text-zinc-300"
    :class="small ? 'text-[11px]' : 'text-xs font-medium'"
  >
    <i
      class="inline-block shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/20"
      :class="small ? 'size-1.5' : 'size-2'"
      :style="{ backgroundColor: color }"
    />{{ type }}
  </span>
</template>
