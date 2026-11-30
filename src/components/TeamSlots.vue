<script setup lang="ts">
import { computed } from "vue";
import type { Pokemon } from "../api";
import { MAX_TEAM } from "../team";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ team: Pokemon[] }>();
defineEmits<{ remove: [id: number]; info: [pokemon: Pokemon]; clear: [] }>();
const empty = computed(() => MAX_TEAM - props.team.length);
</script>

<template>
  <section>
    <div class="mb-2 flex items-baseline justify-between">
      <h2 class="text-sm font-semibold text-zinc-500">내 팀 {{ team.length }}/{{ MAX_TEAM }}</h2>
      <button
        v-if="team.length"
        type="button"
        class="text-xs text-zinc-400 hover:text-red-500"
        @click="$emit('clear')"
      >
        모두 비우기
      </button>
    </div>
    <ul class="grid grid-cols-3 gap-2 sm:grid-cols-6">
      <li
        v-for="p in team"
        :key="p.id"
        class="relative flex flex-col items-center rounded-2xl border border-zinc-200 bg-white px-1 pt-1 pb-2 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <button
          type="button"
          class="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950"
          :aria-label="`${p.name} 빼기`"
          @click="$emit('remove', p.id)"
        >
          ×
        </button>
        <button type="button" class="flex flex-col items-center" title="진화 계통 보기" @click="$emit('info', p)">
          <PokeSprite :pokemon="p" :size="72" />
          <span class="mt-0.5 w-full truncate text-center text-sm font-medium">{{ p.name }}</span>
        </button>
        <span class="mt-1 flex flex-wrap justify-center gap-1">
          <TypeBadge v-for="t in p.types" :key="t" :type="t" small />
        </span>
      </li>
      <li
        v-for="n in empty"
        :key="`empty-${n}`"
        class="flex min-h-32 items-center justify-center rounded-2xl border-2 border-dashed border-zinc-200 text-xs text-zinc-400 dark:border-zinc-800"
      >
        빈자리
      </li>
    </ul>
  </section>
</template>
