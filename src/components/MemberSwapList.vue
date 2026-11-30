<script setup lang="ts">
import type { MemberSwaps, Pokemon } from "../api";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

defineProps<{ members: MemberSwaps[]; spotCount: number; teamSize: number }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();
</script>

<template>
  <section>
    <div class="mb-2 flex items-baseline justify-between gap-2">
      <h2 class="text-sm font-semibold text-zinc-500">한 마리 바꾸기 추천</h2>
      <span class="text-xs text-zinc-400">지금 구멍 {{ spotCount }}개</span>
    </div>
    <p
      v-if="!members.length"
      class="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {{ spotCount ? "한 마리만 바꿔서는 구멍이 줄지 않아요." : "구멍이 없는 팀이에요." }}
    </p>
    <ol class="space-y-3">
      <li
        v-for="m in members"
        :key="m.remove.id"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <button type="button" class="flex items-center gap-2 text-left" title="진화 계통 보기" @click="$emit('info', m.remove)">
          <PokeSprite :pokemon="m.remove" :size="44" />
          <span class="text-sm">
            <span class="font-semibold">{{ m.remove.name }}</span>을(를) 빼면
            <span class="text-zinc-500">구멍 {{ spotCount }} → 최소 {{ m.swaps[0]?.spot_count }}</span>
          </span>
        </button>
        <ul class="mt-2 space-y-1">
          <li v-for="s in m.swaps" :key="s.add.id">
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
              :title="`${m.remove.name} 대신 ${s.add.name} 넣기`"
              @click="$emit('swap', m.remove.id, s.add.id)"
            >
              <PokeSprite :pokemon="s.add" :size="40" />
              <span class="min-w-0 flex-1">
                <span class="flex flex-wrap items-center gap-1">
                  <span class="mr-0.5 text-sm font-medium">{{ s.add.name }}</span>
                  <TypeBadge v-for="t in s.add.types" :key="t" :type="t" small />
                </span>
                <span class="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-zinc-400">
                  메움
                  <TypeBadge v-for="t in s.fills" :key="t" :type="t" small />
                  <template v-if="s.opens.length">
                    <span class="ml-1 text-red-500">새 구멍</span>
                    <TypeBadge v-for="t in s.opens" :key="t" :type="t" small />
                  </template>
                </span>
              </span>
              <span class="shrink-0 text-right text-xs text-zinc-400 tabular-nums">
                구멍 {{ s.spot_count }}<br />점수 {{ s.score }}
              </span>
            </button>
          </li>
        </ul>
      </li>
    </ol>
    <p v-if="members.length && members.length < teamSize" class="mt-2 text-xs text-zinc-400">
      다른 팀원은 바꿔도 구멍이 줄지 않아요.
    </p>
  </section>
</template>
