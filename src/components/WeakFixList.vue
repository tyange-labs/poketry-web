<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { reactive, watch } from "vue";
import type { EvolutionNode, Pokemon, WeakFix, WeakFixOption } from "../api";
import { evolutionLines } from "../evolution";
import { multiplierLabel } from "../score";
import PickPill from "./PickPill.vue";
import PokeSprite from "./PokeSprite.vue";
import ShieldIcon from "./ShieldIcon.vue";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ fixes: WeakFix[]; team: Pokemon[]; chains: EvolutionNode[]; teamIds: number[] }>();
defineEmits<{ swap: [out: number, incoming: number]; info: [pokemon: Pokemon] }>();

const FIRST_MEMBERS = 2;
const FIRST_OPTIONS = 2;
const FIRST_POKEMON = 6;
const openFix = reactive(new Set<string>());
const openMember = reactive(new Set<string>());
const openOption = reactive(new Set<string>());
watch(
  () => props.fixes,
  () => {
    openFix.clear();
    openMember.clear();
    openOption.clear();
    revealed.clear();
  },
);

const membersOf = (ids: number[]) => ids.map((id) => props.team.find((p) => p.id === id)).filter((p): p is Pokemon => !!p);

// 진화로 이어지는 후보는 한 알약으로 묶고, 이미 팀에 있는 포켓몬은 뺀다.
// 렌더 때마다 여러 번 부르고 몇 개씩 이어 그리는 동안 다시 불리므로, 선택지마다 한 번만 계산해 둔다.
const linesCache = new WeakMap<WeakFixOption, { ver: string; lines: Pokemon[][] }>();
function linesOf(o: WeakFixOption): Pokemon[][] {
  const ver = `${props.teamIds.join(",")}|${props.chains.length}`;
  const hit = linesCache.get(o);
  if (hit && hit.ver === ver) return hit.lines;
  const lines = evolutionLines(
    o.pokemon.filter((p) => !props.teamIds.includes(p.id)),
    props.chains,
  );
  linesCache.set(o, { ver, lines });
  return lines;
}
// 펼친 뒤의 "접기"는 긴 목록 아래까지 내려가지 않아도 되도록 화면 아래(하단 버튼 위)에 작은 알약으로 띄워 둔다.
const stickyClose = "sticky bottom-28 z-10 mx-auto flex w-fit! px-6 bg-white text-zinc-700! shadow-md ring-1 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-200! dark:ring-zinc-600";
const memberKey = (type: string, out: number) => `${type}:${out}`;
const optionKey = (type: string, out: number, o: WeakFixOption) => `${type}:${out}:${o.types.join("/")}`;
function toggle(set: Set<string>, key: string) {
  if (set.has(key)) set.delete(key);
  else set.add(key);
}

// 접을 때 그 묶음의 맨 위가 화면 위로 지나가 있으면, 먼저 맨 위까지 부드럽게 스크롤해 올린 뒤(그동안 내용은 그대로)
// 거기서 접는다. 접히면서 문서가 짧아지면 스크롤이 끊기므로, 스크롤이 멈춘 다음에 접는다.
function scrollSettled(): Promise<void> {
  return new Promise((resolve) => {
    let last = window.scrollY;
    let still = 0;
    let moved = false;
    const started = performance.now();
    const tick = () => {
      const moving = Math.abs(window.scrollY - last) >= 0.5;
      if (moving) moved = true;
      still = moving ? 0 : still + 1;
      last = window.scrollY;
      const waited = performance.now() - started;
      // 스크롤이 시작된 뒤 멈추면 끝. 시작도 안 하면(이미 맨 위 근처) 잠깐만 기다린다.
      if ((moved && still >= 4) || (!moved && waited > 150) || waited > 1200) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
async function toggleAndFollow(set: Set<string>, key: string, ev: Event) {
  const closing = set.has(key);
  const box = (ev.currentTarget as HTMLElement | null)?.closest("li");
  if (closing && box && box.getBoundingClientRect().top < 0) {
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    await scrollSettled();
  }
  toggle(set, key);
}

// 타입 조합이 많을 때(최대 20여 개) 한꺼번에 그리면 첫 프레임이 끊긴다. 몇 개씩 이어서 그려서 위에서부터 차례로 펼쳐지게 한다.
// 데이터는 이미 응답에 다 들어 있어서 불러오는 중 표시는 필요 없다. 화면에 올리는 속도만 나눈다.
const BATCH = 4;
const BATCH_MS = 90;
const revealed = reactive(new Map<string, number>());
function optionsOf(key: string, options: WeakFixOption[]): WeakFixOption[] {
  if (!openMember.has(key)) return options.slice(0, FIRST_OPTIONS);
  return options.slice(0, revealed.get(key) ?? options.length);
}
function revealMore(key: string, total: number) {
  if (!openMember.has(key)) return revealed.delete(key);
  const n = (revealed.get(key) ?? 0) + BATCH;
  if (n >= total) return revealed.delete(key);
  revealed.set(key, n);
  setTimeout(() => revealMore(key, total), BATCH_MS);
}
function startReveal(key: string, total: number) {
  if (total <= FIRST_OPTIONS + BATCH) return;
  revealed.set(key, FIRST_OPTIONS + BATCH);
  setTimeout(() => revealMore(key, total), BATCH_MS);
}
async function toggleMember(key: string, total: number, ev: Event) {
  const opening = !openMember.has(key);
  await toggleAndFollow(openMember, key, ev);
  if (opening) startReveal(key, total);
  else revealed.delete(key);
}
// 새로 나타나는 줄은 묶음 안에서 위부터 조금씩 늦게 시작한다(첫 줄은 바로, 최대 0.2초 안쪽).
const stagger = (i: number, step = 0.04, cap = 5) => Math.min(Math.max(i, 0), cap) * step;
const enterIn = (delay: number) => ({ ...FOLD_SPRING, delay });

// 펼침/접힘: 높이와 투명도를 같이 움직여서 아래 내용이 한꺼번에 튀지 않고 따라 올라온다.
// 움직이는 동안만 overflow를 가리고, 끝나면 풀어 준다. 항상 가려 두면 알약의 테두리·진화 배지가 잘리고,
// 그 안의 sticky "접기"가 화면이 아니라 이 묶음 안에 갇힌다.
const FOLD = {
  hidden: { height: 0, opacity: 0, overflow: "hidden" },
  shown: { height: "auto", opacity: 1, overflow: "hidden", transitionEnd: { overflow: "visible" } },
};
const POP = { type: "spring", stiffness: 420, damping: 30 } as const;
// 길게 줄어드는 것도 튀지 않게: 크기는 천천히 잦아드는 곡선으로, 투명도는 더 빨리.
const EASE = [0.22, 1, 0.36, 1] as const;
const FOLD_SPRING = {
  duration: 0.5,
  ease: EASE,
  opacity: { duration: 0.22, ease: "easeOut" },
} as const;
</script>

<template>
  <section v-if="fixes.length" aria-label="약점 보완 추천">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">약점 보완 추천</h2>
    <AnimatePresence as="ol" mode="popLayout" :initial="false" class="space-y-3">
      <m.li
        v-for="fix in fixes"
        :key="fix.weak_type"
        layout
        :initial="{ opacity: 0, y: 12 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, scale: 0.96 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 34 }"
        class="rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <TypeBadge :type="fix.weak_type" size="xl" />
          <span
            class="rounded-full px-2 py-0.5 text-xs font-semibold"
            :class="fix.danger ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'"
          >{{ fix.danger ? "위험" : "주의" }}</span>
          <span class="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
            <ShieldIcon kind="broken" :size="22" :label="`${fix.weak_type} 약점 ${fix.weak_members.length}명`" />
            <b class="text-[22px] leading-none tabular-nums">{{ fix.weak_members.length }}</b>
          </span>
          <span class="flex -space-x-2">
            <PokeSprite v-for="p in membersOf(fix.weak_members)" :key="p.id" :pokemon="p" :size="30" :title="p.name" />
          </span>
        </div>
        <p v-if="!fix.members.length" class="mt-2 text-sm text-zinc-500">한 마리만 바꿔서는 이 타입을 보완하기 어려워요.</p>

        <AnimatePresence as="ul" :initial="false" class="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="mem in openFix.has(fix.weak_type) ? fix.members : fix.members.slice(0, FIRST_MEMBERS)"
            :key="mem.remove.id"
            :initial="FOLD.hidden"
            :animate="{ ...FOLD.shown, paddingTop: 10, paddingBottom: 10 }"
            :exit="{ ...FOLD.hidden, paddingTop: 0, paddingBottom: 0 }"
            :transition="FOLD_SPRING"
            class="scroll-mt-16"
          >
            <m.button
              type="button"
              class="flex items-center gap-2 text-left"
              title="진화 계통 보기"
              :while-tap="{ scale: 0.97 }"
              :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
              @click="$emit('info', mem.remove)"
            >
              <PokeSprite :pokemon="mem.remove" :size="36" />
              <span class="text-sm font-semibold">{{ mem.remove.name }}</span>
              <span class="text-zinc-400" aria-hidden="true">→</span>
            </m.button>

            <AnimatePresence as="ul" :initial="false" class="mt-1">
              <m.li
                v-for="(o, oi) in optionsOf(memberKey(fix.weak_type, mem.remove.id), mem.options)"
                :key="o.types.join('/')"
                :initial="{ ...FOLD.hidden, y: 10 }"
                :animate="{ ...FOLD.shown, paddingTop: 8, y: 0, transition: enterIn(oi >= FIRST_OPTIONS ? stagger((oi - FIRST_OPTIONS) % BATCH) : 0) }"
                :exit="{ ...FOLD.hidden, paddingTop: 0, y: -4 }"
                :transition="FOLD_SPRING"
              >
                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                  <!-- 타입마다 알약으로 감싸고, 그 위험 타입을 줄여 받으면 ½, 아예 안 받으면 무효를 알약 안에 적는다 -->
                  <template v-for="(e, i) in o.effects" :key="e.type">
                    <span v-if="i" class="text-zinc-400" aria-hidden="true">×</span>
                    <span
                      class="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-0.5 pr-2 pl-1.5 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700"
                      :title="e.multiplier < 1 ? `${fix.weak_type} 공격을 ${multiplierLabel(e.multiplier)}로 받아요` : undefined"
                    >
                      <TypeBadge :type="e.type" />
                      <b v-if="e.multiplier < 1" class="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">{{ multiplierLabel(e.multiplier) }}</b>
                    </span>
                  </template>
                  <!-- 복합 타입은 두 타입이 만난 결과 배율을 보여 준다 -->
                  <template v-if="o.effects.length > 1">
                    <span class="text-zinc-400" aria-hidden="true">=</span>
                    <b class="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400" :title="`두 타입이 만나 ${fix.weak_type} 공격을 ${multiplierLabel(o.multiplier)}로 받아요`">{{ multiplierLabel(o.multiplier) }}</b>
                  </template>
                  <span v-if="o.opens.length" class="inline-flex items-center gap-1 text-red-600 dark:text-red-400" title="새로 위험해지는 타입">
                    <ShieldIcon kind="broken" :size="14" />+<TypeBadge v-for="t in o.opens" :key="t" :type="t" />
                  </span>
                </div>
                <div v-if="o.weak_to.length" class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-zinc-500" title="들어올 포켓몬이 약한 타입">
                  <ShieldIcon kind="broken" :size="12" class="text-zinc-400" />
                  <span v-for="w in o.weak_to" :key="w.type" class="tabular-nums" :class="w.multiplier >= 4 ? 'font-semibold text-red-600 dark:text-red-400' : ''">{{ w.type }}×{{ w.multiplier }}</span>
                </div>
                <ul class="mt-2 flex flex-wrap gap-x-3 gap-y-3.5">
                  <li v-for="line in linesOf(o).slice(0, FIRST_POKEMON)" :key="line[0]!.id">
                    <PickPill :line="line" @pick="(id) => $emit('swap', mem.remove.id, id)" />
                  </li>
                </ul>
                <AnimatePresence :initial="false">
                  <m.ul
                    v-if="openOption.has(optionKey(fix.weak_type, mem.remove.id, o))"
                    key="extra"
                    :initial="FOLD.hidden"
                    :animate="FOLD.shown"
                    :exit="FOLD.hidden"
                    :transition="FOLD_SPRING"
                    class="flex flex-wrap gap-x-3 gap-y-3.5 pt-3.5"
                  >
                    <m.li
                      v-for="(line, li) in linesOf(o).slice(FIRST_POKEMON)"
                      :key="line[0]!.id"
                      :initial="{ opacity: 0, scale: 0.9, y: 8 }"
                      :animate="{ opacity: 1, scale: 1, y: 0, transition: { ...POP, delay: 0.08 + stagger(li, 0.03, 10) } }"
                    >
                      <PickPill :line="line" @pick="(id) => $emit('swap', mem.remove.id, id)" />
                    </m.li>
                  </m.ul>
                </AnimatePresence>
                <m.button
                  v-if="linesOf(o).length > FIRST_POKEMON"
                  type="button"
                  class="mt-0.5 min-h-11 rounded-full px-3 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  :class="openOption.has(optionKey(fix.weak_type, mem.remove.id, o)) ? stickyClose : ''"
                  :while-tap="{ scale: 0.94 }"
                  :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
                  @click="toggleAndFollow(openOption, optionKey(fix.weak_type, mem.remove.id, o), $event)"
                >
                  {{ openOption.has(optionKey(fix.weak_type, mem.remove.id, o)) ? "접기 ▲" : `외 ${linesOf(o).length - FIRST_POKEMON}개` }}
                </m.button>
              </m.li>
            </AnimatePresence>
            <m.button
              v-if="mem.options.length > FIRST_OPTIONS"
              type="button"
              class="mt-1 w-full rounded-xl py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              :class="openMember.has(memberKey(fix.weak_type, mem.remove.id)) ? stickyClose : ''"
              :while-tap="{ scale: 0.97 }"
              :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
              @click="toggleMember(memberKey(fix.weak_type, mem.remove.id), mem.options.length, $event)"
            >
              {{ openMember.has(memberKey(fix.weak_type, mem.remove.id)) ? "접기 ▲" : `다른 타입 조합 ${mem.options.length - FIRST_OPTIONS}개 더 보기` }}
            </m.button>
          </m.li>
        </AnimatePresence>
        <m.button
          v-if="fix.members.length > FIRST_MEMBERS"
          type="button"
          class="w-full rounded-xl py-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          :class="openFix.has(fix.weak_type) ? stickyClose : ''"
          :while-tap="{ scale: 0.97 }"
          :transition="{ type: 'spring', stiffness: 600, damping: 30 }"
          @click="toggleAndFollow(openFix, fix.weak_type, $event)"
        >
          {{ openFix.has(fix.weak_type) ? "접기 ▲" : `다른 팀원 ${fix.members.length - FIRST_MEMBERS}명으로 바꾸는 방법 보기` }}
        </m.button>
      </m.li>
    </AnimatePresence>
  </section>
</template>
