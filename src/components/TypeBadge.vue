<script setup lang="ts">
import { computed } from "vue";
import { typeColor } from "../types";

const props = defineProps<{ type: string; small?: boolean }>();
const color = computed(() => typeColor(props.type));
</script>

<template>
  <span
    class="inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap text-white"
    :class="small ? 'px-1.5 py-px text-[10px]' : 'px-2 py-0.5 text-xs'"
    :style="{ backgroundColor: color, textShadow: '0 1px 1px rgb(0 0 0 / 0.25)' }"
    >{{ type }}</span
  >
</template>
