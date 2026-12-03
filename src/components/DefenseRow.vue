<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
import type { Pokemon, WeaknessRow } from "../api";
import type { Status } from "../score";
import MemberStack from "./MemberStack.vue";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";
import { SPRING } from "../motion";

// 한 타입의 방어 한 줄: 약점·반감·무효 개수와, 그 팀원들의 작은 동그라미 이미지(누르면 펼쳐진다).
// to: 이 타입의 약점 보완 추천 화면. 없으면 링크를 달지 않는다.
const props = defineProps<{ w: WeaknessRow; status: Status; team: Pokemon[]; openKey: string | null; plain?: boolean; to?: RouteLocationRaw }>();
const emit = defineEmits<{ open: [key: string | null] }>();

const num = (n: number) => (n > 0 ? String(n) : "–");
const byId = computed(() => new Map(props.team.map((p) => [p.id, p])));
const pick = (ids: number[]) => ids.map((id) => byId.value.get(id)).filter((p): p is Pokemon => !!p);
const groups = computed(() => [
  { kind: "weak", label: "약점", members: pick(props.w.weak_ids), quad: props.w.weak4_count },
  { kind: "resist", label: "반감", members: pick(props.w.resist_ids), quad: 0 },
  { kind: "immune", label: "무효", members: pick(props.w.immune_ids), quad: 0 },
]);
const count = (kind: string) => (kind === "weak" ? props.w.weak_count : kind === "resist" ? props.w.resist_count : props.w.immune_count);
const key = (kind: string) => `${props.w.attack_type}:${kind}`;
const openGroup = computed(() => groups.value.find((g) => props.openKey === key(g.kind)) ?? null);
</script>

<template>
  <div class="relative grid min-h-11 grid-cols-[minmax(0,1fr)_5rem_4.25rem_4.25rem] items-center gap-1" :class="plain ? 'text-zinc-500' : ''">
    <RouterLink v-if="to" :to="to" class="flex min-h-11 items-center gap-0.5 rounded-lg" :aria-label="`${w.attack_type} 약점 보완 추천 보기`">
      <TypeBadge :type="w.attack_type" size="lg" />
      <ChevronRight :size="18" :stroke-width="1.75" class="text-zinc-400" aria-hidden="true" />
    </RouterLink>
    <span v-else class="flex items-center gap-2">
      <TypeBadge :type="w.attack_type" size="lg" />
    </span>
    <span v-for="g in groups" :key="g.kind" data-stack-root class="flex items-center justify-end gap-1">
      <MemberStack
        :members="g.members"
        :quad="g.quad"
        :label="`${w.attack_type} ${g.label}`"
        :open="openKey === key(g.kind)"
        @update:open="(o) => emit('open', o ? key(g.kind) : null)"
      />
      <span
        class="min-w-3 text-right tabular-nums"
        :class="g.kind === 'weak' ? (status === 'weak' ? 'font-semibold text-red-700 dark:text-red-400' : 'font-medium') : 'text-zinc-600 dark:text-zinc-400'"
        >{{ g.kind === "weak" && plain ? "–" : num(count(g.kind)) }}</span
      >
    </span>

    <!-- 펼친 모습: 이 줄 아래에 이미지와 이름이 한 줄로 나열된다 -->
    <AnimatePresence>
      <m.div
        v-if="openGroup"
        :key="openGroup.kind"
        data-stack-root
        :initial="{ opacity: 0, y: -6, scale: 0.96 }"
        :animate="{ opacity: 1, y: 0, scale: 1 }"
        :exit="{ opacity: 0, y: -4, scale: 0.97 }"
        :transition="SPRING.swap"
        class="absolute inset-x-0 top-full z-20 mt-0.5 flex flex-wrap items-start justify-end gap-x-3 gap-y-2 rounded-xl bg-white p-2.5 shadow-lg ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
      >
        <span class="mr-auto self-center text-xs font-medium text-zinc-500">{{ w.attack_type }} {{ openGroup.label }} {{ openGroup.members.length }}명</span>
        <span v-for="(p, i) in openGroup.members" :key="p.id" class="flex w-14 flex-col items-center gap-0.5">
          <span
            class="flex size-10 items-center justify-center overflow-hidden rounded-full bg-zinc-100 ring-2 dark:bg-zinc-900"
            :class="i < openGroup.quad ? 'ring-red-500 dark:ring-red-400' : 'ring-zinc-200 dark:ring-zinc-700'"
          >
            <PokeSprite :pokemon="p" :size="52" class="max-w-none" />
          </span>
          <span class="max-w-full text-[11px] leading-tight whitespace-nowrap">{{ p.name }}</span>
          <span v-if="i < openGroup.quad" class="text-[10px] leading-none font-semibold text-red-600 dark:text-red-400">4배</span>
        </span>
      </m.div>
    </AnimatePresence>
  </div>
</template>
