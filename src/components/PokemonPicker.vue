<script setup lang="ts">
import { computed, ref } from "vue";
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
        class="rounded-full border px-2 py-0.5 text-xs font-medium transition"
        :class="type === t ? '' : 'dark:brightness-150'"
        :style="
          type === t
            ? { backgroundColor: typeColor(t), borderColor: typeColor(t), color: 'white' }
            : { borderColor: typeColor(t), color: typeColor(t) }
        "
        :aria-pressed="type === t"
        @click="type = type === t ? null : t"
      >
        {{ t }}
      </button>
    </div>
    <p class="mt-2 text-xs text-zinc-400">
      {{ results.length }}마리<span v-if="full"> · 팀이 가득 찼어요. 빼고 고르세요</span>
    </p>
    <ul class="mt-2 grid max-h-[28rem] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
      <li v-for="p in results" :key="p.id">
        <MonCard
          :pokemon="p"
          :disabled="full || teamIds.includes(p.id)"
          action="팀에 넣기"
          @pick="$emit('pick', p.id)"
          @info="$emit('info', p)"
        />
      </li>
    </ul>
  </section>
</template>
