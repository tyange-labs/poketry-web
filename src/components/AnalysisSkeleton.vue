<script setup lang="ts">
import SkeletonRows from "./SkeletonRows.vue";

// 분석 결과가 오기 전, "타입별 방어" 자리에 깔아 두는 뼈대. 실제 DefenseTable과 같은 구조·높이로 맞춰서 결과가 오면 자리가 튀지 않는다.
</script>

<template>
  <section aria-hidden="true">
    <div class="mb-1.5 flex items-baseline justify-between px-4"><i class="skeleton h-3.5 w-20 rounded-full" /><i class="skeleton h-3.5 w-12 rounded-full" /></div>
    <div class="mb-2 flex justify-end"><i class="skeleton h-10 w-40 rounded-lg" /></div>
    <div class="rounded-xl bg-white px-4 py-1 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <div class="flex min-h-9 items-center"><i class="skeleton h-3.5 w-16 rounded-full" /></div>
      <SkeletonRows :count="7" />
    </div>
  </section>
</template>
