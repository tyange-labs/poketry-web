<script setup lang="ts">
import { computed } from "vue";
import type { Pokemon, TypeOffense } from "../api";
import PokeSprite from "./PokeSprite.vue";
import TypeBadge from "./TypeBadge.vue";

// 엔트리 포켓몬의 타입(자속)마다, 그 타입 공격이 어떤 타입에 효과가 굉장하고(×2) 어떤 타입에는 통하지 않는지(×0).
// 상성 계산은 서버(`type_offense`)가 하고 여기서는 보여 주기만 한다.
const props = defineProps<{ rows: TypeOffense[]; team: Pokemon[] }>();
const byId = computed(() => new Map(props.team.map((p) => [p.id, p])));
const membersOf = (ids: number[]) => ids.map((id) => byId.value.get(id)).filter((p): p is Pokemon => !!p);
</script>

<template>
  <section aria-label="공격 상성">
    <h2 class="mb-1 flex h-10 items-center justify-between px-4 text-[13px] font-medium text-zinc-500">
      <span>공격 상성</span>
      <span class="font-normal">엔트리 타입 기준</span>
    </h2>
    <ul class="rounded-xl bg-white px-4 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <li v-for="(r, i) in rows" :key="r.attack_type" class="py-3" :class="i ? 'border-t border-zinc-100 dark:border-zinc-800' : ''">
        <div class="flex items-center gap-3">
          <TypeBadge :type="r.attack_type" size="lg" />
          <span class="flex -space-x-2" :aria-label="`${r.attack_type} 타입 팀원`">
            <PokeSprite v-for="p in membersOf(r.member_ids)" :key="p.id" :pokemon="p" :size="26" :title="p.name" class="rounded-full bg-zinc-100 ring-2 ring-white dark:bg-zinc-800 dark:ring-zinc-900" />
          </span>
        </div>
        <dl class="mt-2 grid grid-cols-[3.25rem_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1.5 text-[13px]">
          <dt class="font-medium text-emerald-700 dark:text-emerald-400">효과적</dt>
          <dd class="flex flex-wrap gap-x-3 gap-y-1">
            <TypeBadge v-for="t in r.effective" :key="t" :type="t" small />
            <span v-if="!r.effective.length" class="text-zinc-400">–</span>
          </dd>
          <template v-if="r.immune.length">
            <dt class="font-medium text-red-700 dark:text-red-400">무효</dt>
            <dd class="flex flex-wrap gap-x-3 gap-y-1">
              <TypeBadge v-for="t in r.immune" :key="t" :type="t" small />
            </dd>
          </template>
        </dl>
      </li>
    </ul>
  </section>
</template>
