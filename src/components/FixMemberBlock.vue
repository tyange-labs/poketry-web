<script setup lang="ts">
import { m } from "motion-v";
import { ref, watch } from "vue";
import type { Pokemon, WeakFixMember, WeakFixOption } from "../api";
import { stickyClose, toggleAndFollow } from "../follow";
import { POP, stagger } from "../motion";
import Fold from "./Fold.vue";
import FixOptionRow from "./FixOptionRow.vue";
import PokeSprite from "./PokeSprite.vue";

const FIRST_OPTIONS = 2;
const props = defineProps<{ member: WeakFixMember; weakType: string; linesOf: (o: WeakFixOption) => Pokemon[][] }>();
defineEmits<{ info: [pokemon: Pokemon]; swap: [out: number, incoming: number] }>();

const open = ref(false);
watch(() => props.member, () => (open.value = false));
</script>

<template>
  <div data-fold-box class="scroll-mt-16">
    <m.button
      type="button"
      class="flex items-center gap-2 text-left"
      title="진화 계통 보기"
      :while-tap="{ scale: 0.97 }"
      :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
      @click="$emit('info', member.remove)"
    >
      <PokeSprite :pokemon="member.remove" :size="36" />
      <span class="text-sm font-semibold">{{ member.remove.name }}</span>
      <span class="text-zinc-400" aria-hidden="true">→</span>
    </m.button>

    <ul class="mt-2 space-y-3">
      <li v-for="o in member.options.slice(0, FIRST_OPTIONS)" :key="o.types.join('/')">
        <FixOptionRow :option="o" :weak-type="weakType" :lines="linesOf(o)" @pick="(id) => $emit('swap', member.remove.id, id)" />
      </li>
    </ul>
    <Fold :open="open">
      <ul class="space-y-3 pt-3">
        <m.li
          v-for="(o, i) in member.options.slice(FIRST_OPTIONS)"
          :key="o.types.join('/')"
          :initial="{ opacity: 0, y: 14 }"
          :animate="{ opacity: 1, y: 0, transition: { ...POP, delay: 0.1 + stagger(i, 0.05, 6) } }"
        >
          <FixOptionRow :option="o" :weak-type="weakType" :lines="linesOf(o)" @pick="(id) => $emit('swap', member.remove.id, id)" />
        </m.li>
      </ul>
    </Fold>
    <m.button
      v-if="member.options.length > FIRST_OPTIONS"
      type="button"
      class="mt-2 w-full rounded-xl py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      :class="open ? stickyClose : ''"
      :while-tap="{ scale: 0.97 }"
      :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
      @click="toggleAndFollow($event, open, () => (open = !open))"
    >
      {{ open ? "접기 ▲" : `다른 타입 조합 ${member.options.length - FIRST_OPTIONS}개 더 보기` }}
    </m.button>
  </div>
</template>
