<script setup lang="ts">
import { computed } from "vue";

// broken = 깨진 방패(약점·위험), solid = 방패(받아 냄), check = 방패에 체크(해결)
const props = withDefaults(defineProps<{ kind: "broken" | "solid" | "check"; size?: number; label?: string }>(), { size: 16 });
const maskId = computed(() => `shield-${props.kind}`);
</script>

<template>
  <svg viewBox="0 0 16 16" :width="size" :height="size" class="inline-block shrink-0" :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : true">
    <title v-if="label">{{ label }}</title>
    <defs>
      <mask :id="maskId">
        <rect width="16" height="16" fill="white" />
        <path v-if="kind === 'broken'" d="M8.9 0 L6.7 5 L9.5 7.2 L7 10.2 L9 16" stroke="black" stroke-width="1.5" fill="none" stroke-linejoin="round" />
        <path v-if="kind === 'check'" d="M5 8.2 L7.2 10.4 L11.2 5.8" stroke="black" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      </mask>
    </defs>
    <path d="M8 1 L13.6 3 V8 C13.6 11.3 11.1 13.8 8 15 C4.9 13.8 2.4 11.3 2.4 8 V3 Z" fill="currentColor" :mask="`url(#${maskId})`" />
  </svg>
</template>
