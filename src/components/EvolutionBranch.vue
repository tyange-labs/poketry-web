<script setup lang="ts">
import type { EvolutionNode, Pokemon } from "../api";
import MonCard from "./MonCard.vue";

defineProps<{ node: EvolutionNode; forms: Map<number, Pokemon[]>; teamIds: number[]; full: boolean; current: number }>();
defineEmits<{ pick: [id: number]; info: [pokemon: Pokemon] }>();
</script>

<template>
  <div class="flex items-start gap-3">
    <div class="w-44 shrink-0 space-y-1.5">
      <template v-if="forms.get(node.species_id)?.length">
        <MonCard
          v-for="p in forms.get(node.species_id)"
          :key="p.id"
          :pokemon="p"
          :disabled="full || teamIds.includes(p.id)"
          :action="teamIds.includes(p.id) ? '이미 팀에 있어요' : full ? '팀이 가득 찼어요' : '팀에 넣기'"
          :badge="teamIds.includes(p.id) ? '팀에 있음' : undefined"
          :class="node.species_id === current ? 'border-(--accent)! ring-1 ring-(--accent)' : ''"
          no-info
          @pick="$emit('pick', p.id)"
        />
      </template>
      <div v-else class="rounded-xl border border-dashed border-zinc-300 p-3 text-xs text-zinc-400 dark:border-zinc-700">
        {{ node.name }}<br />이 도감엔 없어요
      </div>
    </div>
    <div v-if="node.evolves_to.length" class="flex flex-col gap-2">
      <div v-for="next in node.evolves_to" :key="next.species_id" class="flex items-start gap-3">
        <span class="mt-5 text-zinc-300 dark:text-zinc-600">→</span>
        <EvolutionBranch
          :node="next"
          :forms="forms"
          :team-ids="teamIds"
          :full="full"
          :current="current"
          @pick="$emit('pick', $event)"
          @info="$emit('info', $event)"
        />
      </div>
    </div>
  </div>
</template>
