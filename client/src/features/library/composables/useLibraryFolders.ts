import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useEventListener } from '@vueuse/core'
import type { BooksPage, LibraryFoldersPage, LibraryFolderQuery, LibraryFolderItemsQuery } from '@bookorbit/types'
import { useAuth } from '@/features/auth/composables/useAuth'
import { getSocket, useScanProgress } from '@/features/scanner/composables/useScanProgress'
import { api } from '@/lib/api'
import { useLibraries } from './useLibraries'

const size = 48

function page(value: unknown) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n * size <= 1000000 ? n : 0
}

export function useLibraryFolders() {
  const route = useRoute()
  const router = useRouter()
  const { user } = useAuth()
  const { libraries, loaded, error, fetchLibraries, refreshLibraries } = useLibraries()
  const { getProgress, subscribeLibrary } = useScanProgress()
  const library = computed(() => libraries.value.find((entry) => entry.id === Number(route.params.id)))
  const segments = computed(() => {
    try {
      return route.hash ? route.hash.slice(1).split('/').map(decodeURIComponent) : []
    } catch {
      return null
    }
  })
  const folders = shallowRef<LibraryFoldersPage>()
  const books = shallowRef<BooksPage>()
  const loading = ref(true)
  const failed = ref(false)
  const recent = computed(() => route.query.sort === 'recent')
  const refresh = ref(0)
  function location(parts: string[], folderPage = 0, bookPage = 0, newest = recent.value) {
    return {
      name: 'library-folders',
      params: { id: route.params.id },
      query: { f: folderPage || undefined, b: bookPage || undefined, sort: newest ? 'recent' : undefined },
      hash: parts.length ? '#' + parts.map(encodeURIComponent).join('/') : '',
    }
  }

  async function reload() {
    await refreshLibraries()
    refresh.value++
  }
  onMounted(() => {
    void fetchLibraries()
    getSocket().on('connect', reload)
  })
  onUnmounted(() => {
    getSocket().off('connect', reload)
  })
  useEventListener(window, 'focus', reload)
  useEventListener(window, 'online', reload)
  watch(
    () => getProgress(Number(route.params.id)),
    (event) => {
      if (event?.status === 'completed') refresh.value++
    },
  )

  watch(
    [() => user.value?.id, () => library.value?.folders[0]?.id, () => library.value?.folderBrowsing, () => route.fullPath, loaded, error, refresh],
    async (_, __, onCleanup) => {
      books.value = undefined
      folders.value = undefined
      failed.value = !!error.value
      loading.value = !failed.value
      if (route.name !== 'library-folders' || !user.value || !loaded.value || failed.value) return
      const lib = library.value
      const rootId = lib?.folders[0]?.id
      const parts = segments.value
      if (!lib?.folderBrowsing || !rootId) {
        if (lib) void router.replace({ name: 'library', params: { id: lib.id } })
        failed.value = true
        loading.value = false
        return
      }
      const controller = new AbortController()
      const { signal } = controller
      onCleanup(() => controller.abort())
      const libraryId = lib.id
      subscribeLibrary(libraryId)
      async function request<T>(suffix: string, query: LibraryFolderQuery | LibraryFolderItemsQuery): Promise<T> {
        const response = await api(`/api/v1/libraries/${libraryId}/books/${suffix}`, {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(query),
        })
        if (!response.ok) throw new Error('Folder unavailable')
        return response.json()
      }
      try {
        if (!parts) throw new Error('Invalid folder')
        const child: LibraryFolderQuery = { rootId, segments: parts, pagination: { page: page(route.query.f), size } }
        const direct: LibraryFolderItemsQuery = {
          ...child,
          pagination: { page: page(route.query.b), size },
          sort: recent.value ? [{ field: 'addedAt', dir: 'desc' }] : [{ field: 'title', dir: 'asc' }],
        }
        const [children, cards] = await Promise.all([request<LibraryFoldersPage>('folders', child), request<BooksPage>('folder-items', direct)])
        if (signal.aborted) return
        if ([children, cards].some((result) => result.page > 0 && !result.items.length)) {
          void router.replace(location(parts))
          return
        }
        folders.value = children
        books.value = cards
      } catch {
        if (!signal.aborted) failed.value = true
      } finally {
        if (!signal.aborted) loading.value = false
      }
    },
    { immediate: true },
  )
  return { library, segments, folders, books, loading, failed, recent, location, reload }
}
