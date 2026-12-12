import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import * as profilesApi from '@/api/profiles'
import { useAuthStore } from '@/stores/auth'

export const MAX_FOLLOWED = 5

/** Obserwowani gracze zalogowanego użytkownika – źródłem prawdy jest backend. */
export const useFollowedStore = defineStore('followed', () => {
  const auth = useAuthStore()

  /** @type {import('vue').Ref<import('@/api/profiles').Profile[]>} */
  const players = ref([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  /** Id gracza, dla którego trwa dodawanie/usuwanie (blokuje podwójne kliknięcia). */
  const pendingId = ref(null)

  const isFull = computed(() => players.value.length >= MAX_FOLLOWED)
  const isFollowed = (id) => players.value.some((p) => p.id === id)

  function reset() {
    players.value = []
    loaded.value = false
    loading.value = false
    error.value = ''
  }

  async function load(force = false) {
    if (!auth.isAuthenticated || loading.value || (loaded.value && !force)) return
    loading.value = true
    error.value = ''
    try {
      players.value = await profilesApi.getFollowing()
      loaded.value = true
    } catch (e) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  /** Rzuca ApiError (np. 400 przy limicie) – komunikat pochodzi z backendu. */
  async function follow(profile) {
    pendingId.value = profile.id
    try {
      const saved = await profilesApi.followProfile(profile.id)
      if (!isFollowed(saved.id)) players.value.push(saved)
    } finally {
      pendingId.value = null
    }
  }

  async function unfollow(id) {
    pendingId.value = id
    try {
      await profilesApi.unfollowProfile(id)
      players.value = players.value.filter((p) => p.id !== id)
    } finally {
      pendingId.value = null
    }
  }

  // Wylogowanie / zmiana konta czyści listę, a logowanie dociąga ją na nowo.
  watch(
    () => auth.profile?.id,
    () => {
      reset()
      if (auth.profile) load()
    },
    { immediate: true },
  )

  return { players, loading, loaded, error, pendingId, isFull, isFollowed, load, follow, unfollow }
})
