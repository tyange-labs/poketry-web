<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import type { EvolutionNode, Pokemon } from "../api";
import EvolutionBranch from "./EvolutionBranch.vue";

defineProps<{
  pokemon: Pokemon;
  chain: EvolutionNode | undefined;
  forms: Map<number, Pokemon[]>;
  teamIds: number[];
  full: boolean;
}>();
const emit = defineEmits<{ close: []; pick: [id: number]; info: [pokemon: Pokemon] }>();

function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") emit("close");
}
onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" @click.self="emit('close')">
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="`${pokemon.name} 진화 계통`"
      class="max-h-[85vh] w-full max-w-4xl overflow-auto rounded-t-3xl bg-zinc-50 p-4 shadow-xl sm:rounded-3xl dark:bg-zinc-950"
    >
      <div class="mb-3 flex items-center justify-between">
        <h2 class="font-semibold">{{ pokemon.name }}의 진화 계통</h2>
        <button
          type="button"
          class="flex size-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
          aria-label="닫기"
          @click="emit('close')"
        >
          ×
        </button>
      </div>
      <div v-if="chain" class="overflow-x-auto p-1 pb-2">
        <EvolutionBranch
          :node="chain"
          :forms="forms"
          :team-ids="teamIds"
          :full="full"
          :current="pokemon.species_id"
          @pick="emit('pick', $event)"
          @info="emit('info', $event)"
        />
      </div>
      <p v-else class="text-sm text-zinc-500">계통 정보가 없어요.</p>
      <p v-if="full && chain" class="mt-2 text-xs text-zinc-500">팀이 가득 차서 넣을 수 없어요. 한 마리를 빼면 이 계통에서 고를 수 있어요.</p>
      <p class="mt-3 text-xs text-zinc-400">
        진화하면 타입이 바뀔 수 있어서 상성은 한 마리씩 따져요. 메가진화 같은 폼은 같은 단계에 함께 보여요.
      </p>
    </div>
  </div>
</template>
