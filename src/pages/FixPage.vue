<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue";
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { MAX_TEAM } from "../team";
import { useTeam } from "../useTeam";
import PokeSprite from "../components/PokeSprite.vue";
import TypeBadge from "../components/TypeBadge.vue";
import Reveal from "../components/Reveal.vue";
import ScrollTopButton from "../components/ScrollTopButton.vue";
import WeakFixList from "../components/WeakFixList.vue";

const props = defineProps<{ type: string }>();
const route = useRoute();
const { shownAnalysis, chains, shownTeamIds, teamIds, analyzing, gate, swap, shown } = useTeam();

const members = computed(() => shownAnalysis.value?.team ?? []);
const fixes = computed(() => (shownAnalysis.value?.weak_fixes ?? []).filter((f) => f.weak_type === props.type));
const weakIds = computed(() => new Set(fixes.value[0]?.weak_members ?? []));
const home = computed(() => ({ name: "home", query: route.query }));
</script>

<template>
  <main class="mt-2 space-y-5">
    <Reveal :index="0"><RouterLink :to="home" class="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[17px] text-(--accent)">
      <ArrowLeft :size="20" :stroke-width="1.75" aria-hidden="true" />
      엔트리
    </RouterLink></Reveal>

    <p v-if="!teamIds.length" class="px-1 text-[15px] leading-relaxed text-zinc-500">엔트리가 비어 있어요. 포켓몬을 추가하면 보완 추천이 나와요.</p>

    <div v-else-if="shownAnalysis" class="space-y-5 transition-opacity" :class="analyzing && gate === 0 ? 'opacity-50' : ''" :aria-busy="analyzing">
      <!-- 바꾸는 동안에도 누가 이 타입에 약한지 보이도록 엔트리를 작게 둔다 -->
      <Reveal :index="1"><ul class="flex flex-wrap gap-x-3 gap-y-2 px-1" aria-label="내 엔트리">
        <li v-for="p in members" :key="p.id" class="flex w-14 flex-col items-center gap-0.5">
          <span
            class="flex size-10 items-center justify-center overflow-hidden rounded-full bg-zinc-100 ring-2 dark:bg-zinc-900"
            :class="weakIds.has(p.id) ? 'ring-red-500 dark:ring-red-400' : 'ring-zinc-200 dark:ring-zinc-700'"
          >
            <PokeSprite :pokemon="p" :size="52" class="max-w-none" />
          </span>
          <span class="max-w-full text-[11px] leading-tight whitespace-nowrap">{{ p.name }}</span>
        </li>
      </ul></Reveal>

      <Reveal v-if="fixes.length" :index="2"><WeakFixList expanded :fixes="fixes" :team="members" :chains="chains" :team-ids="shownTeamIds" @swap="swap" @info="shown = $event" /></Reveal>

      <div v-else class="rounded-2xl bg-white p-4 text-[15px] leading-relaxed ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <TypeBadge :type="type" size="lg" />
        <p class="mt-2 text-zinc-600 dark:text-zinc-400">
          {{ members.length === MAX_TEAM ? "이 타입은 이제 보완하지 않아도 돼요." : "엔트리를 6마리로 채우면 이 타입의 보완 추천을 볼 수 있어요." }}
        </p>
      </div>

      <ScrollTopButton v-if="fixes.length" />
    </div>
  </main>
</template>
