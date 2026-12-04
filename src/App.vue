<script setup lang="ts">
import PageSkeleton from "./components/PageSkeleton.vue";
import { Bookmark, Redo2, Undo2 } from "@lucide/vue";
import { AnimatePresence, LazyMotion, m, MotionConfig } from "motion-v";
import { onMounted, watch } from "vue";
import { RouterLink, RouterView, useRoute, useRouter } from "vue-router";
import { useSavedTeams } from "./savedTeams";
import { teamQuery } from "./team";
import { useTeam } from "./useTeam";
import LogoMark from "./components/LogoMark.vue";
import EvolutionDialog from "./components/EvolutionDialog.vue";
import FlightLayer from "./components/FlightLayer.vue";
import { CROSSFADE, SPRING } from "./motion";

const { teamIds, team, ready, booted, loadError, canUndo, canRedo, undo, redo, clear, init, add, shown, shownChain, formsBySpecies, full } = useTeam();
const { saved } = useSavedTeams();
const route = useRoute();
const router = useRouter();

// 이미 메인이면 화면 이동은 없으니, 맨 위로만 올려 준다.
const toTop = () => {
  if (route.name === "home") window.scrollTo({ top: 0, behavior: "smooth" });
};

const loadMotionFeatures = () => import("./motionFeatures").then((mod) => mod.domMax);

onMounted(() => void init(location.search));

// 엔트리가 바뀌면 주소의 `?ids=`도 같이 바꾼다. 어느 화면에 있든 같은 주소 규칙이고, 뒤로가기 기록은 늘리지 않는다.
watch(teamIds, (ids) => void router.replace({ query: teamQuery(route.query, ids) }));
// 뒤로가기·앞으로가기로 예전 기록에 돌아오면 주소의 ids가 지금 엔트리와 다를 수 있다. 엔트리는 그대로 두고 주소를 맞춘다.
watch(
  () => route.query.ids,
  (q) => {
    if (ready.value && (q ?? "") !== teamIds.value.join(",")) void router.replace({ query: teamQuery(route.query, teamIds.value) });
  },
);
</script>

<template>
  <LazyMotion :features="loadMotionFeatures">
  <MotionConfig reduced-motion="user">
  <div class="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
    <header class="mb-2 flex items-center justify-between">
      <h1 class="text-[2.125rem] leading-tight font-bold tracking-tight">
        <RouterLink :to="{ name: 'home', query: teamQuery({}, teamIds) }" class="-ml-1 flex min-h-11 items-center gap-2 rounded-lg px-1 pt-1" aria-label="poketry 메인으로" @click="toTop">
          <LogoMark />poketry
        </RouterLink>
      </h1>
      <div class="flex items-center">
        <RouterLink
          :to="{ name: 'saved', query: teamQuery({}, teamIds) }"
          class="relative flex min-h-11 min-w-11 items-center justify-center text-(--accent)"
          :aria-label="`저장한 엔트리 ${saved.length}개`"
          title="저장한 엔트리"
        >
          <Bookmark :size="22" :stroke-width="1.75" aria-hidden="true" />
          <span v-if="saved.length" class="absolute top-1.5 right-0.5 min-w-4 rounded-full bg-(--accent) px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums dark:text-zinc-950">{{ saved.length }}</span>
        </RouterLink>
        <AnimatePresence mode="popLayout" :initial="false">
          <m.button
            v-if="canUndo"
            key="undo"
            type="button"
            class="flex min-h-11 min-w-11 items-center justify-center text-(--accent)"
            aria-label="되돌리기"
            title="되돌리기"
            :initial="{ opacity: 0, x: 12 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 12 }"
            :while-tap="{ scale: 0.92 }"
            :transition="SPRING.swap"
            @click="undo"
          >
            <Undo2 :size="22" :stroke-width="1.75" aria-hidden="true" />
          </m.button>
          <m.button
            v-if="canRedo"
            key="redo"
            type="button"
            class="flex min-h-11 min-w-11 items-center justify-center text-(--accent)"
            aria-label="다시 실행"
            title="다시 실행"
            :initial="{ opacity: 0, x: 12 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 12 }"
            :while-tap="{ scale: 0.92 }"
            :transition="SPRING.swap"
            @click="redo"
          >
            <Redo2 :size="22" :stroke-width="1.75" aria-hidden="true" />
          </m.button>
          <m.button
            v-if="team.length"
            key="clear"
            type="button"
            class="min-h-11 px-3 text-[17px] whitespace-nowrap text-zinc-500"
            :initial="{ opacity: 0, x: 12 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 12 }"
            :while-tap="{ scale: 0.92 }"
            :transition="SPRING.swap"
            @click="clear"
          >
            비우기
          </m.button>
        </AnimatePresence>
      </div>
    </header>

    <p v-if="loadError" class="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
      도감을 불러오지 못했어요: {{ loadError }}
    </p>
    <!-- 뼈대와 화면이 겹쳐서 교차 페이드한다(popLayout). 둘 다 안 보이는 순간이 없어서 깜빡이지 않는다. 안의 블록은 Reveal로 위에서부터 차례로 떠오른다. -->
    <AnimatePresence v-else as="div" class="relative" mode="popLayout" :initial="false">
      <m.div v-if="!booted" key="skeleton" :exit="{ opacity: 0 }" :transition="CROSSFADE">
        <PageSkeleton :variant="route.name === 'fix' ? 'fix' : 'home'" />
      </m.div>
      <m.div v-else key="view" :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :transition="CROSSFADE">
        <RouterView />
      </m.div>
    </AnimatePresence>

    <footer class="mt-auto pt-12 text-center text-xs leading-relaxed text-balance text-zinc-500">
      비공식 팬 도구예요. 포켓몬 이미지는 <a class="underline" href="https://github.com/PokeAPI/sprites">PokeAPI/sprites</a>에서 가져오며,
      Pokémon © Nintendo · Creatures · GAME FREAK.
    </footer>

    <EvolutionDialog
      v-if="shown"
      :pokemon="shown"
      :chain="shownChain"
      :forms="formsBySpecies"
      :team-ids="teamIds"
      :full="full"
      @close="shown = null"
      @pick="add"
      @info="shown = $event"
    />
    <FlightLayer />
  </div>
  </MotionConfig>
  </LazyMotion>
</template>
