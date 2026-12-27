<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'
import { outlineButton } from '@/components/browse-header/browse-header'

defineProps<{ result: { total: number; size: number; page: number }; to: (page: number) => RouteLocationRaw; label: string }>()
const { t } = useI18n()
</script>
<template>
  <nav v-if="result.total > result.size" :aria-label="label" class="mt-4 flex items-center justify-center gap-4 text-sm">
    <RouterLink v-if="result.page > 0" :to="to(result.page - 1)" :class="[outlineButton, 'min-h-11']" :aria-label="t('views.folderBrowser.previous')"
      ><ChevronLeft :size="18"
    /></RouterLink>
    {{ t('views.folderBrowser.page', { current: result.page + 1, total: Math.ceil(result.total / result.size) }) }}
    <RouterLink
      v-if="(result.page + 1) * result.size < result.total"
      :to="to(result.page + 1)"
      :class="[outlineButton, 'min-h-11']"
      :aria-label="t('views.folderBrowser.next')"
      ><ChevronRight :size="18"
    /></RouterLink>
  </nav>
</template>
