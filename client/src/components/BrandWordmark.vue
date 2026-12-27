<script setup lang="ts">
import BrandMark from './BrandMark.vue'
withDefaults(defineProps<{ height?: number }>(), { height: 16 })
</script>
<template>
  <span class="inline-flex items-center gap-2 font-semibold tracking-tight whitespace-nowrap" :style="{ fontSize: height + 'px' }">
    <BrandMark :size="height * 1.3" class="text-primary" />HomeHQ Library
  </span>
</template>
