<script setup lang="ts">
import { m } from "motion-v";
import { ref, watch } from "vue";
import type { Pokemon, WeakFixOption } from "../api";
import { POP, SPRING, stagger } from "../motion";
import { multiplierLabel } from "../score";
import Fold from "./Fold.vue";
import PickPill from "./PickPill.vue";
import ScrollTopButton from "./ScrollTopButton.vue";
import ShieldIcon from "./ShieldIcon.vue";
import TypeBadge from "./TypeBadge.vue";

const FIRST_POKEMON = 6;
const props = defineProps<{ option: WeakFixOption; weakType: string; lines: Pokemon[][]; expanded?: boolean }>();
defineEmits<{ pick: [id: number] }>();

const open = ref(!!props.expanded);
watch(() => props.option, () => (open.value = !!props.expanded));
</script>

<template>
  <!-- 타입 조합 하나 = 옅은 바탕의 한 덩어리. 덩어리 사이가 알약 사이보다 확실히 멀어서 어디까지가 한 조합인지 보인다. -->
  <div data-fold-box class="scroll-mt-16 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
    <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
      <!-- 타입마다 알약으로 감싸고, 그 위험 타입을 줄여 받으면 ½, 아예 안 받으면 무효를 알약 안에 적는다 -->
      <template v-for="(e, i) in option.effects" :key="e.type">
        <span v-if="i" class="text-zinc-400" aria-hidden="true">×</span>
        <span
          class="inline-flex items-center gap-1 rounded-full bg-white py-0.5 pr-2 pl-1.5 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
          :title="e.multiplier < 1 ? `${weakType} 공격을 ${multiplierLabel(e.multiplier)}로 받아요` : undefined"
        >
          <TypeBadge :type="e.type" />
          <b v-if="e.multiplier < 1" class="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">{{ multiplierLabel(e.multiplier) }}</b>
        </span>
      </template>
      <!-- 복합 타입은 두 타입이 만난 결과 배율을 보여 준다 -->
      <template v-if="option.effects.length > 1">
        <span class="text-zinc-400" aria-hidden="true">=</span>
        <b class="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400" :title="`두 타입이 만나 ${weakType} 공격을 ${multiplierLabel(option.multiplier)}로 받아요`">{{ multiplierLabel(option.multiplier) }}</b>
      </template>
      <span v-if="option.opens.length" class="inline-flex items-center gap-1 text-red-600 dark:text-red-400" title="새로 위험해지는 타입">
        <ShieldIcon kind="broken" :size="14" />+<TypeBadge v-for="t in option.opens" :key="t" :type="t" />
      </span>
    </div>
    <div v-if="option.weak_to.length" class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-zinc-500" title="들어올 포켓몬이 약한 타입">
      <ShieldIcon kind="broken" :size="12" class="text-zinc-400" />
      <span v-for="w in option.weak_to" :key="w.type" class="tabular-nums" :class="w.multiplier >= 4 ? 'font-semibold text-red-600 dark:text-red-400' : ''">{{ w.type }}×{{ w.multiplier }}</span>
    </div>

    <ul class="mt-3.5 flex flex-wrap gap-x-3 gap-y-4">
      <li v-for="line in lines.slice(0, FIRST_POKEMON)" :key="line[0]!.id">
        <PickPill :line="line" @pick="(id) => $emit('pick', id)" />
      </li>
    </ul>
    <Fold :open="open" :cap="220">
      <ul class="flex flex-wrap gap-x-3 gap-y-4 pt-4">
        <m.li
          v-for="(line, i) in lines.slice(FIRST_POKEMON)"
          :key="line[0]!.id"
          :initial="{ opacity: 0, scale: 0.92, y: 8 }"
          :animate="{ opacity: 1, scale: 1, y: 0, transition: { ...POP, delay: 0.1 + stagger(i, 0.03, 10) } }"
        >
          <PickPill :line="line" @pick="(id) => $emit('pick', id)" />
        </m.li>
      </ul>
    </Fold>
    <template v-if="!expanded && lines.length > FIRST_POKEMON">
      <ScrollTopButton v-if="open" />
      <m.button
        v-else
        type="button"
        class="mt-1 min-h-11 rounded-full px-3 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        :while-tap="{ scale: 0.94 }"
        :transition="SPRING.tap"
        @click="open = true"
      >
        외 {{ lines.length - FIRST_POKEMON }}개
      </m.button>
    </template>
  </div>
</template>
