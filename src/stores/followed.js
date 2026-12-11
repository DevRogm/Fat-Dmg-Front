import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

export const MAX_FOLLOWED = 5
const STORAGE_KEY = 'fatdmg_followed'

/**
 * @typedef {{ id: number, nickname: string|null, console: 'x'|'p'|null, collapsed: boolean }} FollowedPlayer
 */

/** @returns {FollowedPlayer[]} */
function loadFromStorage() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter((p) => p && Number.isInteger(p.id))
      .slice(0, MAX_FOLLOWED)
      .map((p) => ({
        id: p.id,
        nickname: typeof p.nickname === 'string' ? p.nickname : null,
        console: p.console === 'x' || p.console === 'p' ? p.console : null,
        collapsed: p.collapsed === true,
      }))
  } catch {
    // localStorage niedostępny albo uszkodzone dane – zaczynamy od pustej listy
    return []
  }
}

/** Obserwowani gracze – zapisywani w przeglądarce (działa też bez logowania). */
export const useFollowedStore = defineStore('followed', () => {
  /** @type {import('vue').Ref<FollowedPlayer[]>} */
  const players = ref(loadFromStorage())

  const isFull = computed(() => players.value.length >= MAX_FOLLOWED)

  watch(
    players,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        // localStorage niedostępny – lista działa do odświeżenia strony
      }
    },
    { deep: true },
  )

  const isFollowed = (id) => players.value.some((p) => p.id === id)

  /**
   * @param {import('@/api/profiles').Profile} profile
   * @returns {boolean} czy dodano
   */
  function follow(profile) {
    if (!profile || isFollowed(profile.id) || isFull.value) return false
    players.value.push({
      id: profile.id,
      nickname: profile.nickname ?? null,
      console: profile.console ?? null,
      collapsed: false,
    })
    return true
  }

  function unfollow(id) {
    players.value = players.value.filter((p) => p.id !== id)
  }

  function toggleCollapsed(id) {
    const player = players.value.find((p) => p.id === id)
    if (player) player.collapsed = !player.collapsed
  }

  return { players, isFull, isFollowed, follow, unfollow, toggleCollapsed }
})
