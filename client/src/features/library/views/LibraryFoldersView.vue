<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowUp, ChevronRight, Folder, Library, RefreshCw } from '@lucide/vue'
import BrowseHeader from '@/components/browse-header/BrowseHeader.vue'
import { outlineButton } from '@/components/browse-header/browse-header'
import BookCoverArtwork from '@/features/book/components/BookCoverArtwork.vue'
import { useCoverVersions } from '@/features/book/composables/useCoverVersions'
import { useBookNavigation } from '@/features/book/composables/useBookNavigation'
import { useLibraryFolders } from '../composables/useLibraryFolders'
import { useLibraryMode } from '../composables/useLibraryMode'
import FolderPager from '../components/FolderPager.vue'

const { t } = useI18n()
const { coverUrl } = useCoverVersions()
const { setBookContext } = useBookNavigation()
const { rememberMode } = useLibraryMode()
const { library, segments, folders, books, loading, failed, recent, location, reload } = useLibraryFolders()
const parts = computed(() => segments.value ?? [])
const title = computed(() => library.value?.name ?? t('views.library.title'))
const scroller = ref<HTMLElement>()
function remember(event: MouseEvent) {
  const target = event.currentTarget as HTMLElement
  history.replaceState({ ...history.state, libraryFocus: target.id, libraryScroll: scroller.value?.scrollTop }, '')
}
function openBook(event: MouseEvent) {
  remember(event)
  const ids = books.value?.items.map((book) => book.id) ?? []
  setBookContext(ids, ids.length)
}
watch(
  loading,
  (busy) => {
    if (busy || !scroller.value) return
    const { libraryScroll, libraryFocus } = history.state ?? {}
    scroller.value.scrollTop = libraryScroll ?? 0
    if (libraryFocus) {
      const target = document.getElementById(libraryFocus)
      if (target && scroller.value.contains(target)) target.focus({ preventScroll: true })
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="flex h-full min-w-0 flex-col">
    <BrowseHeader :eyebrow="t('components.browseHeader.eyebrow.library')" :title="title" :icon="library?.icon" fallback-icon="BookOpen">
      <template #actions>
        <RouterLink
          v-if="library"
          :class="[outlineButton, 'min-h-11']"
          :to="{ name: 'library', params: { id: library.id } }"
          @click="rememberMode(library.id, 'all')"
        >
          <Library :size="16" aria-hidden="true" />{{ t('views.folderBrowser.all') }}
        </RouterLink>
      </template>
      <template #bar>
        <RouterLink
          v-if="parts.length"
          class="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted"
          :aria-label="t('views.folderBrowser.up')"
          :to="location(parts.slice(0, -1))"
        >
          <ArrowUp :size="17" />
        </RouterLink>
        <nav class="flex min-w-0 flex-1 items-center overflow-x-auto px-1 text-sm" :aria-label="t('views.folderBrowser.path')">
          <template v-for="(label, index) in [title, ...parts]" :key="index">
            <ChevronRight
              v-if="index"
              class="shrink-0 text-muted-foreground"
              :class="{ 'hidden sm:block': index > 1 }"
              :size="14"
              aria-hidden="true"
            />
            <RouterLink
              v-if="index < parts.length"
              :to="location(parts.slice(0, index))"
              class="min-h-11 max-w-36 shrink-0 content-center truncate px-2 text-muted-foreground hover:text-primary"
              :class="{ 'hidden sm:block': index, 'max-sm:max-w-16': !index }"
              >{{ label }}</RouterLink
            >
            <span v-else class="truncate px-2 font-semibold" aria-current="page" :title="label">{{ label }}</span>
          </template>
        </nav>
        <button
          type="button"
          class="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted"
          :aria-label="t('views.folderBrowser.retry')"
          @click="reload"
        >
          <RefreshCw :size="16" :class="{ 'animate-spin': loading }" />
        </button>
      </template>
    </BrowseHeader>
    <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto pe-1 pb-10" :aria-busy="loading">
      <p v-if="loading" role="status" class="py-12 text-center text-sm text-muted-foreground">{{ t('common.loading') }}</p>
      <div
        v-else-if="failed || !folders || !books || (!folders.total && !books.total)"
        role="status"
        class="flex flex-col items-center gap-4 py-16 text-center text-sm text-muted-foreground"
      >
        <Folder :size="36" aria-hidden="true" />
        <p>{{ t(failed || parts.length ? 'views.folderBrowser.unavailable' : 'views.folderBrowser.waiting') }}</p>
        <RouterLink v-if="parts.length || failed" :class="[outlineButton, 'min-h-11']" :to="location([])">{{
          t('views.folderBrowser.home')
        }}</RouterLink>
        <button v-if="failed" type="button" :class="[outlineButton, 'min-h-11']" @click="reload">{{ t('views.folderBrowser.retry') }}</button>
      </div>
      <template v-else>
        <section v-if="folders.total" class="mb-6">
          <h2 class="my-3 text-base font-semibold">
            {{ t('views.folderBrowser.folders') }} <span class="ms-1 text-sm font-normal text-muted-foreground">{{ folders.total }}</span>
          </h2>
          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            <RouterLink
              v-for="(folder, index) in folders.items"
              :id="'child-' + index"
              :key="folder.name"
              :to="location([...parts, folder.name])"
              class="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              @click="remember"
            >
              <span class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
                ><Folder class="fill-primary/15" :size="23" aria-hidden="true"
              /></span>
              <span class="min-w-0 flex-1"
                ><span class="block text-sm font-medium whitespace-pre-wrap [overflow-wrap:anywhere]">{{ folder.name }}</span
                ><span class="text-xs text-muted-foreground">{{ t('views.folderBrowser.count', { count: folder.bookCount }) }}</span></span
              >
              <ChevronRight class="shrink-0 text-muted-foreground group-hover:text-primary" :size="16" aria-hidden="true" />
            </RouterLink>
          </div>
          <FolderPager :label="t('views.folderBrowser.folders')" :result="folders" :to="(n) => location(parts, n, books?.page)" />
        </section>
        <section v-if="books.total">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-semibold">
              {{ t('views.folderBrowser.books') }} <span class="ms-1 text-sm font-normal text-muted-foreground">{{ books.total }}</span>
            </h2>
            <RouterLink :class="[outlineButton, 'min-h-11']" :to="location(parts, folders.page, 0, !recent)" :title="t('views.folderBrowser.sort')"
              >{{ t(recent ? 'views.folderBrowser.recent' : 'views.folderBrowser.title') }} ↕</RouterLink
            >
          </div>
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
            <RouterLink
              v-for="book in books.items"
              :id="'book-' + book.id"
              :key="book.id"
              :to="{ name: 'book-detail', params: { bookId: book.id } }"
              class="group min-w-0 rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              @click="openBook"
            >
              <div class="relative aspect-2/3 overflow-hidden rounded-md bg-muted shadow-sm transition-shadow group-hover:shadow-md">
                <BookCoverArtwork
                  :src="coverUrl(book.id, 'thumbnail', book.coverVersion)"
                  :has-cover="book.hasCover"
                  :title="book.title"
                  :authors="book.authors"
                  :author-line="book.authors.join(', ')"
                  :seed="book.title ?? String(book.id)"
                  alt=""
                />
                <div v-if="book.readingProgress" class="absolute inset-x-0 bottom-0 h-1 bg-muted">
                  <div class="h-full bg-primary" :style="{ width: book.readingProgress + '%' }" />
                </div>
              </div>
              <p class="mt-2 line-clamp-2 text-sm font-medium [overflow-wrap:anywhere] group-hover:text-primary">
                {{ book.title || t('book.untitled') }}
              </p>
              <p class="truncate text-xs text-muted-foreground">{{ book.authors.join(', ') }}</p>
            </RouterLink>
          </div>
          <FolderPager :label="t('views.folderBrowser.books')" :result="books" :to="(n) => location(parts, folders?.page, n)" />
        </section>
      </template>
    </div>
  </div>
</template>
