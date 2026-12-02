<script setup lang="ts">
import { AnimatePresence, m } from "motion-v";
import { computed } from "vue";
import type { Pokemon, ThreatRow, Threats } from "../api";
import TypeBadge from "./TypeBadge.vue";

const props = defineProps<{ threats: Threats; team: Pokemon[] }>();

const names = computed(() => new Map(props.team.map((p) => [p.id, p.name])));
const nameList = (ids: number[]) => ids.map((id) => names.value.get(id) ?? "").filter(Boolean).join(", ");
const size = computed(() => props.team.length);
const key = (r: ThreatRow) => r.attack.join("+");

const dangerNote = (r: ThreatRow) => nameList(r.threatened);
const safeNote = (r: ThreatRow) => `받아 내는 팀원 ${r.resists.length}명: ${nameList(r.resists)}`;
</script>

<template>
  <section v-if="threats.danger.length || threats.safe.length" aria-label="조심할 공격 타입">
    <h2 class="mb-1.5 px-4 text-[13px] font-medium text-zinc-500">조심할 공격 타입</h2>
    <div class="space-y-3">
      <div v-if="threats.danger.length" class="rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <p class="px-4 pt-3 text-[12px] leading-relaxed text-zinc-500">
          상대가 무엇을 배웠는지는 알 수 없어서, 이 타입의 기술이 오면 팀원이 얼마나 한꺼번에 위험해지는지로 봐요. 두 타입이 묶인 건 둘 다 쓰는 상대를 말해요.
        </p>
        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="mt-1 divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="r in threats.danger"
            :key="key(r)"
            layout
            :initial="{ opacity: 0, x: -10 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 10 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
            class="px-4 py-2.5"
          >
            <div class="flex items-center gap-2">
              <span class="flex flex-1 flex-wrap items-center gap-x-2">
                <template v-for="(t, i) in r.attack" :key="t">
                  <span v-if="i" class="text-zinc-400" aria-hidden="true">+</span>
                  <TypeBadge :type="t" />
                </template>
              </span>
              <span class="shrink-0 text-[13px] font-semibold text-red-700 tabular-nums dark:text-red-400">{{ r.threatened.length }}/{{ size }}명 약함</span>
            </div>
            <p class="mt-1 text-[12px] text-zinc-600 dark:text-zinc-400">{{ dangerNote(r) }}</p>
            <p v-if="r.dex_weight" class="text-[11px] text-zinc-400">도감에 {{ r.attack.length === 2 ? "이 두 타입을 함께 가진" : "이 타입을 가진" }} 포켓몬 {{ r.dex_weight }}마리</p>
          </m.li>
        </AnimatePresence>
      </div>

      <div v-if="threats.safe.length" class="rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
        <h3 class="px-4 pt-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-400">잘 안 통하는 공격 타입</h3>
        <AnimatePresence as="ul" mode="popLayout" :initial="false" class="divide-y divide-zinc-100 dark:divide-zinc-800">
          <m.li
            v-for="r in threats.safe"
            :key="key(r)"
            layout
            :initial="{ opacity: 0, x: -10 }"
            :animate="{ opacity: 1, x: 0 }"
            :exit="{ opacity: 0, x: 10 }"
            :transition="{ type: 'spring', stiffness: 420, damping: 34 }"
            class="px-4 py-2.5"
          >
            <div class="flex items-center gap-2">
              <span class="flex flex-1 flex-wrap items-center gap-x-2"><TypeBadge v-for="t in r.attack" :key="t" :type="t" /></span>
              <span class="shrink-0 text-[13px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">0/{{ size }}명 약함</span>
            </div>
            <p class="mt-1 text-[12px] text-zinc-600 dark:text-zinc-400">{{ safeNote(r) }}</p>
          </m.li>
        </AnimatePresence>
      </div>
    </div>
  </section>
</template>
