<script setup lang="ts">
import type { Pokemon } from "../api";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

defineProps<{ pokemon: Pokemon; disabled?: boolean; action?: string; noInfo?: boolean; badge?: string }>();
defineEmits<{ pick: []; info: [] }>();
</script>

<template>
  <div
    class="group relative flex h-full min-h-[4.25rem] items-center gap-2 rounded-xl border border-zinc-200 bg-white p-1.5 pr-2 dark:border-zinc-800 dark:bg-zinc-900"
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-not-allowed"
      :disabled="disabled"
      :title="action"
      @click="$emit('pick')"
    >
      <PokeSprite :pokemon="pokemon" :size="48" />
      <span class="min-w-0">
        <span class="line-clamp-2 text-sm leading-tight font-medium break-all" :title="pokemon.name">{{ pokemon.name }}</span>
        <span class="mt-0.5 flex flex-nowrap gap-x-2">
          <TypeBadge v-for="t in pokemon.types" :key="t" :type="t" small />
        </span>
        <span v-if="badge" class="mt-1 inline-block rounded-full bg-zinc-100 px-1.5 py-px text-[10px] text-zinc-500 dark:bg-zinc-800">{{ badge }}</span>
      </span>
    </button>
    <button
      v-if="!noInfo"
      type="button"
      class="shrink-0 rounded-md px-1 py-1 text-[11px] text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      title="진화 계통 보기"
      @click="$emit('info')"
    >
      계통
    </button>
  </div>
</template>
