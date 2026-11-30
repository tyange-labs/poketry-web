<script setup lang="ts">
import type { FixItem, Pokemon } from "../api";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

defineProps<{ fixes: FixItem[]; spotCount: number; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();
</script>

<template>
  <section>
    <h2 class="mb-2 text-sm font-semibold text-zinc-500">구멍 메우기 교체 추천</h2>
    <p v-if="!fixes.length" class="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
      {{ spotCount ? "한 마리만 바꿔서 구멍을 줄이는 교체를 찾지 못했어요." : "구멍이 없는 팀이에요." }}
    </p>
    <ul class="space-y-3">
      <li
        v-for="fix in fixes"
        :key="fix.weak_type"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div class="flex items-center gap-1.5 text-sm">
          <TypeBadge :type="fix.weak_type" />
          <span class="text-zinc-500">약점을 견디는 교체</span>
        </div>
        <p v-if="!fix.swaps.length" class="mt-2 text-xs text-zinc-400">맞는 교체가 없어요.</p>
        <ul class="mt-2 space-y-1">
          <li v-for="s in fix.swaps" :key="`${s.remove.id}-${s.add.id}`">
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-sm hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800"
              :disabled="teamIds.includes(s.add.id)"
              title="이 교체 적용"
              @click="$emit('swap', s.remove.id, s.add.id)"
            >
              <PokeSprite :pokemon="s.remove" :size="40" />
              <span class="w-20 truncate text-zinc-500 line-through">{{ s.remove.name }}</span>
              <span class="text-zinc-400">→</span>
              <PokeSprite :pokemon="s.add" :size="40" />
              <span class="min-w-0 flex-1">
                <span class="block truncate font-medium">{{ s.add.name }}</span>
                <span class="flex gap-1"><TypeBadge v-for="t in s.add.types" :key="t" :type="t" small /></span>
              </span>
              <span class="shrink-0 text-right text-xs text-zinc-400 tabular-nums">
                구멍 {{ spotCount }}→{{ s.spot_count }}<br />점수 {{ s.score }}
              </span>
            </button>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>
