<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Pokemon } from "../api";
import { spriteUrls } from "../sprite";

const props = defineProps<{ pokemon: Pick<Pokemon, "id" | "species_id" | "name">; size?: number }>();
const attempt = ref(0);
const urls = computed(() => spriteUrls(props.pokemon.id, props.pokemon.species_id));
watch(() => props.pokemon.id, () => (attempt.value = 0));
</script>

<template>
  <img
    v-if="attempt < urls.length"
    :src="urls[attempt]"
    :alt="pokemon.name"
    :width="size ?? 64"
    :height="size ?? 64"
    loading="lazy"
    decoding="async"
    class="sprite shrink-0"
    @error="attempt++"
  />
  <span
    v-else
    class="flex shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs text-zinc-500 dark:bg-zinc-800"
    :style="{ width: `${(size ?? 64) * 0.7}px`, height: `${(size ?? 64) * 0.7}px` }"
    >?</span
  >
</template>
