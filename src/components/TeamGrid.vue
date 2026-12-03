<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { Pokemon } from "../api";
import { MAX_TEAM } from "../team";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

// pending: 이미지가 날아오는 중이라 아직 빈자리로 보이는 칸. landed: 날아와서 채워지는 칸(튀어 오르며 나타난다).
const props = defineProps<{ team: Pokemon[]; changedId: number | null; pending: Set<number>; landed: Set<number> }>();
defineEmits<{ remove: [id: number]; select: [pokemon: Pokemon]; add: [] }>();
const empty = computed(() => MAX_TEAM - props.team.length);
// 이름은 줄바꿈하지 않는다. 대신 길수록 글자를 조금 줄여서 칸 안에 한 줄로 담는다.
const nameSize = (name: string) => (name.length <= 4 ? "text-[15px]" : name.length === 5 ? "text-[14px]" : name.length === 6 ? "text-[13px]" : "text-[12px]");
</script>

<template>
  <section aria-label="내 엔트리">
    <h2 class="mb-1.5 flex items-baseline justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>내 엔트리</span>
      <span class="inline-flex tabular-nums">
        <!-- 마릿수가 바뀌면 숫자가 위아래로 굴러서 바뀐다 -->
        <AnimatePresence mode="popLayout" :initial="false">
          <m.span
            :key="team.length - pending.size"
            :initial="{ y: 10, opacity: 0 }"
            :animate="{ y: 0, opacity: 1 }"
            :exit="{ y: -10, opacity: 0 }"
            :transition="{ type: 'spring', stiffness: 520, damping: 32 }"
            >{{ team.length - pending.size }}</m.span
          >
        </AnimatePresence>
        <span>/{{ MAX_TEAM }}</span>
      </span>
    </h2>
    <AnimatePresence as="ul" mode="popLayout" :initial="false" class="grid grid-cols-3 gap-2">
      <m.li
        v-for="(p, i) in team"
        :key="p.id"
        layout
        :data-team-slot="i"
        :exit="{ opacity: 0, scale: 0.9 }"
        :transition="{ type: 'spring', stiffness: 420, damping: 36 }"
        class="relative min-w-0"
      >
        <!-- 이미지가 도착하기를 기다리는 칸: 빈자리와 같은 모양 -->
        <div v-if="pending.has(p.id)" class="min-h-14 rounded-xl border-[1.5px] border-dashed border-zinc-400 dark:border-zinc-600" />
        <m.div
          v-else
          :initial="landed.has(p.id) ? { scale: 0.86, opacity: 0 } : false"
          :animate="{ scale: 1, opacity: 1 }"
          :transition="{ type: 'spring', stiffness: 520, damping: 22 }"
          class="relative rounded-xl bg-white ring-1 transition-colors dark:bg-zinc-900"
          :class="p.id === changedId ? 'ring-2 ring-(--accent)' : 'ring-zinc-200 dark:ring-zinc-800'"
        >
          <!-- 방금 바뀐 칸은 테두리에서 파문이 한 번 퍼진다 -->
          <m.span
            v-if="p.id === changedId"
            :key="`pulse-${p.id}`"
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-(--accent)"
            :initial="{ opacity: 0.7, scale: 1 }"
            :animate="{ opacity: 0, scale: 1.12 }"
            :transition="{ duration: 0.7, ease: 'easeOut' }"
          />
          <m.button
            type="button"
            class="flex min-h-14 w-full flex-col items-start justify-center gap-1 rounded-xl px-2.5 pt-2 pb-2.5 text-left"
            :title="`${p.name} 바꾸기`"
            :while-tap="{ scale: 0.96 }"
            :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
            @click="$emit('select', p)"
          >
            <PokeSprite :pokemon="p" :size="44" class="-mt-1 -ml-1" />
            <span class="w-full font-semibold whitespace-nowrap" :class="nameSize(p.name)">{{ p.name }}</span>
            <span class="flex flex-nowrap gap-x-2 whitespace-nowrap"><TypeBadge v-for="t in p.types" :key="t" :type="t" small /></span>
          </m.button>
          <m.button
            type="button"
            class="absolute top-0 right-0 flex size-11 items-start justify-end p-1.5 text-lg leading-none text-zinc-400 hover:text-red-500"
            :aria-label="`${p.name} 빼기`"
            :while-tap="{ scale: 0.8, rotate: 90 }"
            :transition="{ type: 'spring', stiffness: 600, damping: 24 }"
            @click="$emit('remove', p.id)"
          >
            ×
          </m.button>
        </m.div>
      </m.li>
      <m.li v-for="n in empty" :key="`empty-${n}`" layout :data-team-slot="team.length + n - 1" :exit="{ opacity: 0 }" class="flex min-w-0">
        <m.button
          type="button"
          class="flex min-h-14 w-full flex-1 items-center justify-center rounded-xl border-[1.5px] border-dashed border-zinc-400 text-2xl text-(--accent) lg:cursor-default dark:border-zinc-600"
          aria-label="포켓몬 추가"
          :while-tap="{ scale: 0.94, borderColor: 'var(--accent)' }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="$emit('add')"
        >
          <m.span class="inline-block" :while-tap="{ rotate: 90, scale: 1.25 }" :transition="{ type: 'spring', stiffness: 500, damping: 18 }">+</m.span>
        </m.button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
