<script setup lang="ts">
import { flights } from "../flight";
import FlightItem from "./FlightItem.vue";
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
    <FlightItem v-for="f in flights" :key="f.key" :flight="f" />
  </div>
</template>
