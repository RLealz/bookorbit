<script setup lang="ts">
import { Library } from '@lucide/vue'
withDefaults(defineProps<{ size?: number }>(), { size: 24 })
</script>
<template>
  <Library :size="size" aria-hidden="true" />
</template>
