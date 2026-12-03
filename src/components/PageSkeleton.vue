<script setup lang="ts">
import AnalysisSkeleton from "./AnalysisSkeleton.vue";

// 도감을 받는 동안 첫 화면 자리에 깔아 두는 뼈대. 화면이 요소별로 뚝뚝 끊겨 나타나지 않게, 실제 화면과 같은 배치로 먼저 틀을 보여 준다.
defineProps<{ variant: "home" | "fix" }>();
</script>

<template>
  <div role="status" aria-label="불러오는 중" class="mt-4">
    <div v-if="variant === 'home'" class="space-y-6">
      <section>
        <div class="mb-1 flex h-10 items-center justify-between px-4"><i class="skeleton h-3.5 w-16 rounded-full" /><i class="skeleton h-3.5 w-8 rounded-full" /></div>
        <div class="grid grid-cols-3 gap-2">
          <div v-for="n in 6" :key="n" class="h-[105px] rounded-xl bg-white p-2.5 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <i class="skeleton block size-11 rounded-full" />
            <i class="skeleton mt-2 block h-4 w-20 rounded-full" />
            <i class="skeleton mt-1.5 block h-3 w-12 rounded-full" />
          </div>
        </div>
      </section>
      <div class="-mt-3 flex gap-2"><i class="skeleton h-11 flex-1 rounded-xl" /><i class="skeleton h-11 flex-1 rounded-xl" /></div>
      <AnalysisSkeleton />
    </div>
    <div v-else class="space-y-5">
      <i class="skeleton block h-11 w-24 rounded-lg" />
      <div class="flex gap-3 px-1"><i v-for="n in 6" :key="n" class="skeleton size-10 rounded-full" /></div>
      <i class="skeleton block h-72 rounded-2xl" />
    </div>
  </div>
</template>
