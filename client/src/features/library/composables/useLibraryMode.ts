import { useStorage } from '@vueuse/core'
import { useAuth } from '@/features/auth/composables/useAuth'

type Mode = 'all' | 'folders'

export function useLibraryMode() {
  const { user } = useAuth()
  const modes = useStorage<Record<string, Mode>>('library-browse-mode', {})
  function prefersFolders(id: number) {
    return user.value && modes.value[`${user.value.id}:${id}`] !== 'all'
  }
  function rememberMode(id: number, mode: Mode) {
    if (user.value) modes.value[`${user.value.id}:${id}`] = mode
  }
  return { prefersFolders, rememberMode }
}
