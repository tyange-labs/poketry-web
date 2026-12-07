<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed, onMounted, ref } from "vue";
import type { Pokemon } from "../api";
import { MAX_TEAM } from "../team";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";
import { SPRING, stagger } from "../motion";

// pending: 이미지가 날아오는 중이라 아직 빈자리로 보이는 칸. landed: 날아와서 채워지는 칸(튀어 오르며 나타난다).
const props = defineProps<{ team: Pokemon[]; changedId: number | null; pending: Set<number>; landed: Set<number>; saveLabel?: string; saveDisabled?: boolean }>();
defineEmits<{ remove: [id: number]; info: [pokemon: Pokemon]; add: []; save: [] }>();
const empty = computed(() => MAX_TEAM - props.team.length);
// 화면이 처음 열릴 때만 카드가 왼쪽 위부터 차례로 떠오른다(뼈대가 사라진 뒤 한꺼번에 뿅 나타나지 않게). 이후에 들어오는 카드는 기존 연출을 쓴다.
const first = ref(true);
onMounted(() => setTimeout(() => (first.value = false), 900));
// 이름은 줄바꿈하지 않는다. 대신 길수록 글자를 조금 줄여서 칸 안에 한 줄로 담는다.
const nameSize = (name: string) => (name.length <= 4 ? "text-[15px]" : name.length === 5 ? "text-[14px]" : name.length === 6 ? "text-[13px]" : "text-[12px]");
</script>

<template>
  <section aria-label="내 엔트리">
    <h2 class="mb-1 flex h-10 items-center justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>내 엔트리</span>
      <span class="flex items-center gap-3">
        <button
          v-if="team.length && saveLabel"
          type="button"
          class="-my-2 min-h-10 px-1 text-[14px] font-medium transition-colors"
          :class="saveDisabled ? 'text-zinc-400' : 'text-(--accent)'"
          :disabled="saveDisabled"
          @click="$emit('save')"
        >
          {{ saveLabel }}
        </button>
      <span class="inline-flex tabular-nums">
        <!-- 마릿수가 바뀌면 숫자가 위아래로 굴러서 바뀐다 -->
        <AnimatePresence mode="popLayout" :initial="false">
          <m.span
            :key="team.length - pending.size"
            :initial="{ y: 10, opacity: 0 }"
            :animate="{ y: 0, opacity: 1 }"
            :exit="{ y: -10, opacity: 0 }"
            :transition="SPRING.swap"
            >{{ team.length - pending.size }}</m.span
          >
        </AnimatePresence>
        <span>/{{ MAX_TEAM }}</span>
      </span>
      </span>
    </h2>
    <!-- initial를 끄지 않는다: 켜 두어야 처음 열릴 때 카드의 initial(차례로 떠오름)이 적용된다. 그 뒤에 들어오는 카드는 first가 꺼져 있어 움직이지 않는다. -->
    <AnimatePresence as="ul" mode="popLayout" class="grid grid-cols-3 auto-rows-fr gap-2">
      <m.li
        v-for="(p, i) in team"
        :key="p.id"
        layout
        :data-team-slot="i"
        :exit="{ opacity: 0, scale: 0.9 }"
        :transition="SPRING.list"
        class="relative min-w-0"
      >
        <!-- 이미지가 도착하기를 기다리는 칸: 빈자리와 같은 모양 -->
        <div v-if="pending.has(p.id)" class="min-h-14 rounded-xl border-[1.5px] border-dashed border-zinc-400 dark:border-zinc-600" />
        <m.div
          v-else
          :initial="landed.has(p.id) ? { scale: 0.86, opacity: 0 } : first ? { y: 12 } : false"
          :animate="{ scale: 1, opacity: 1, y: 0 }"
          :transition="first ? { ...SPRING.list, delay: stagger(i, 0.06, 6) } : SPRING.bounce"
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
            :title="`${p.name} 정보 보기`"
            :aria-haspopup="`dialog`"
            :while-tap="{ scale: 0.96 }"
            :transition="SPRING.tap"
            @click="$emit('info', p)"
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
            :transition="SPRING.bounce"
            @click="$emit('remove', p.id)"
          >
            ×
          </m.button>
        </m.div>
      </m.li>
      <!-- 어느 빈 칸을 눌러도 같은 "추가"라서 다음 칸 하나만 누를 수 있게 한다. 나머지는 자리만 보여 주는 조용한 칸. -->
      <m.li v-for="n in empty" :key="`empty-${n}`" layout :data-team-slot="team.length + n - 1" :exit="{ opacity: 0 }" class="flex min-w-0">
        <m.button
          v-if="n === 1"
          type="button"
          class="flex min-h-14 w-full flex-1 items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-(--accent) bg-(--accent)/5 text-[15px] font-medium text-(--accent)"
          :while-tap="{ scale: 0.94 }"
          :transition="SPRING.tap"
          @click="$emit('add')"
        >
          <m.span class="inline-block text-xl leading-none" :while-tap="{ rotate: 90, scale: 1.25 }" :transition="SPRING.bounce">+</m.span>
          추가
        </m.button>
        <div v-else aria-hidden="true" class="min-h-14 w-full flex-1 rounded-xl bg-zinc-200/50 dark:bg-zinc-800/40" />
      </m.li>
    </AnimatePresence>
  </section>
</template>
