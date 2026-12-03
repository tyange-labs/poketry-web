<script setup lang="ts">
// 서버에서 새 결과를 기다리는 동안 목록 자리에 깔아 두는 뼈대. 줄 높이는 DefenseRow(min-h-11)와 같게 맞춰 결과가 오면 자리가 튀지 않는다.
withDefaults(defineProps<{ count?: number }>(), { count: 7 });
</script>

<template>
  <ul aria-hidden="true" class="animate-pulse motion-reduce:animate-none">
    <li v-for="n in count" :key="n" class="flex min-h-11 items-center gap-3 border-t border-zinc-100 dark:border-zinc-800">
      <i class="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-700" />
      <i class="ml-auto h-5 w-14 rounded-full bg-zinc-100 dark:bg-zinc-800" />
      <i class="h-5 w-10 rounded-full bg-zinc-100 dark:bg-zinc-800" />
      <i class="h-5 w-8 rounded-full bg-zinc-100 dark:bg-zinc-800" />
    </li>
  </ul>
</template>
