<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Pokemon } from "../api";
import { filterPokemon } from "../search";
import { MAX_TEAM } from "../team";
import { TYPES, typeColor } from "../types";
import MonCard from "./MonCard.vue";

const props = defineProps<{ all: Pokemon[]; teamIds: number[] }>();
defineEmits<{ pick: [id: number]; info: [pokemon: Pokemon] }>();

const query = ref("");
const type = ref<string | null>(null);
const results = computed(() => filterPokemon(props.all, query.value, type.value));
const PAGE = 24;
const limit = ref(PAGE);
watch([query, type], () => (limit.value = PAGE));
const visible = computed(() => results.value.slice(0, limit.value));
const full = computed(() => props.teamIds.length >= MAX_TEAM);
</script>

<template>
  <section>
    <h2 class="mb-2 text-sm font-semibold text-zinc-500">포켓몬 고르기</h2>
    <input
      v-model="query"
      type="search"
      placeholder="이름 또는 도감 번호"
      class="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
    />
    <div class="mt-2 flex flex-wrap gap-1">
      <button
        v-for="t in TYPES"
        :key="t"
        type="button"
        class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition"
        :class="
          type === t
            ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
            : 'border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-600'
        "
        :aria-pressed="type === t"
        @click="type = type === t ? null : t"
      >
        <i class="size-2 rounded-full ring-1 ring-black/10 dark:ring-white/20" :style="{ backgroundColor: typeColor(t) }" />{{ t }}
      </button>
    </div>
    <p class="mt-2 text-xs text-zinc-400">
      {{ results.length }}마리<span v-if="full"> · 팀이 가득 찼어요. 빼고 고르세요</span>
    </p>
    <ul class="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:max-h-[28rem] lg:overflow-y-auto lg:pr-1">
      <li v-for="p in visible" :key="p.id" class="min-w-0">
        <MonCard
          :pokemon="p"
          :disabled="full || teamIds.includes(p.id)"
          action="팀에 넣기"
          @pick="$emit('pick', p.id)"
          @info="$emit('info', p)"
        />
      </li>
    </ul>
    <button
      v-if="results.length > limit"
      type="button"
      class="mt-1.5 w-full rounded-xl py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      @click="limit += PAGE"
    >
      {{ Math.min(PAGE, results.length - limit) }}마리 더 보기 ({{ limit }}/{{ results.length }})
    </button>
  </section>
</template>
