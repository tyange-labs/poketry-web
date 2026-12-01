<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { Pokemon } from "../api";
import { MAX_TEAM } from "../team";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ team: Pokemon[]; changedId: number | null }>();
defineEmits<{ remove: [id: number]; info: [pokemon: Pokemon]; add: [] }>();
const empty = computed(() => MAX_TEAM - props.team.length);
</script>

<template>
  <section aria-label="내 엔트리">
    <h2 class="mb-1.5 flex items-baseline justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>내 엔트리</span><span class="tabular-nums">{{ team.length }}/{{ MAX_TEAM }}</span>
    </h2>
    <AnimatePresence as="ul" mode="popLayout" :initial="false" class="grid grid-cols-3 gap-2">
      <m.li
        v-for="p in team"
        :key="p.id"
        layout
        :initial="{ opacity: 0, scale: 0.9 }"
        :animate="{ opacity: 1, scale: 1 }"
        :exit="{ opacity: 0, scale: 0.9 }"
        :transition="{ type: 'spring', stiffness: 420, damping: 36 }"
        class="relative min-w-0 rounded-xl bg-white ring-1 transition-colors dark:bg-zinc-900"
        :class="p.id === changedId ? 'ring-2 ring-(--accent)' : 'ring-zinc-200 dark:ring-zinc-800'"
      >
        <button
          type="button"
          class="flex min-h-14 w-full flex-col items-start justify-center gap-0.5 rounded-xl px-2.5 py-2 pr-7 text-left"
          :title="`${p.name} 진화 계통 보기`"
          @click="$emit('info', p)"
        >
          <span class="w-full truncate text-[15px] font-semibold">{{ p.name }}</span>
          <span class="flex flex-wrap gap-x-2"><TypeBadge v-for="t in p.types" :key="t" :type="t" small /></span>
        </button>
        <button
          type="button"
          class="absolute top-0 right-0 flex size-11 items-start justify-end p-1.5 text-lg leading-none text-zinc-400 hover:text-red-500"
          :aria-label="`${p.name} 빼기`"
          @click="$emit('remove', p.id)"
        >
          ×
        </button>
      </m.li>
      <m.li v-for="n in empty" :key="`empty-${n}`" layout :exit="{ opacity: 0 }" class="min-w-0">
        <button
          type="button"
          class="flex min-h-14 w-full items-center justify-center rounded-xl border-[1.5px] border-dashed border-zinc-400 text-2xl text-(--accent) lg:cursor-default dark:border-zinc-600"
          aria-label="포켓몬 추가"
          @click="$emit('add')"
        >
          +
        </button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
