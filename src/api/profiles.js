import { request } from './client'

/**
 * @typedef {{ id: number, nickname: string|null, console: 'x'|'p'|null,
 *   full_nickname: string|null, is_active: boolean, avatar: string|null,
 *   is_staff?: boolean }} Profile
 * (is_staff zwraca tylko profiles/me/ – publiczna lista profili go nie ma)
 * @typedef {{ tank_id: number, name: string, nation: string, tank_type: string,
 *   tier: number, is_premium: boolean, img: string|null }} Tank
 * @typedef {{ tank: Tank|null, expires_at: string, created_at: string,
 *   is_completed: boolean }} ActivationChallenge
 * @typedef {{ event_id: number, event: string, tank: Tank, damage: number,
 *   damage_date: string|null }} ProfileScore
 */

/** @returns {Promise<Profile>} */
export const getMe = () => request('profiles/me/')

/** Zwraca trwającą aktywację albo null (backend odpowiada 404). */
export async function getActivation() {
  try {
    return await request('profiles/me/activation/')
  } catch (e) {
    if (e.status === 404) return null
    throw e
  }
}

/** @param {{ nickname: string, console: 'x'|'p' }} payload */
export const startActivation = (payload) =>
  request('profiles/me/activation/start/', { method: 'POST', body: payload })

/** @returns {Promise<Profile>} */
export const verifyActivation = () => request('profiles/me/activation/verify/', { method: 'POST' })

/** @returns {Promise<ProfileScore[]>} max 100 najlepszych wyników */
export const getTopScores = (profileId) => request(`profiles/${profileId}/top-scores/`)

/** @returns {Promise<ProfileScore[]>} max 100 ostatnio zapisanych bitew, od najnowszej */
export const getRecentBattles = (profileId) => request(`profiles/${profileId}/recent-battles/`)

/**
 * Szukanie zarejestrowanych, aktywnych graczy po fragmencie nicku (bez końcówki -x/-p).
 * @returns {Promise<{ count: number, results: Profile[] }>} pierwsza strona (20 wyników)
 */
export const searchProfiles = (query) =>
  request('profiles/', { params: { search: query, is_active: true } })

/**
 * @typedef {{ event_id: number, event: string, is_finished: boolean, start_date: string,
 *   end_date: string, tank_type: string, tank_tier: number, place: number|null,
 *   participants_count: number, best_damage: number|null, best_tank: Tank|null,
 *   best_damage_date: string|null }} ProfileEventResult
 * @typedef {{ events_played: number, wins: number, podiums: number, best_place: number|null,
 *   battles_count: number, average_damage: number|null,
 *   best_result: ProfileEventResult|null }} ProfileStatsSummary
 */

/**
 * Statystyki gracza z eventów FatDmg.
 * @returns {Promise<{ profile: Profile, summary: ProfileStatsSummary, events: ProfileEventResult[] }>}
 */
export const getProfileStats = (profileId) => request(`profiles/${profileId}/stats/`)

/**
 * @typedef {{ tier: number, event_id: number, event: string, is_finished: boolean,
 *   place: number|null, tank: Tank, damage: number,
 *   damage_date: string|null }} TierBest
 */

/** @returns {Promise<TierBest[]>} najlepszy wynik gracza na każdym tierze (tylko tiery z wynikiem) */
export const getTierBests = (profileId) => request(`profiles/${profileId}/tier-bests/`)

/** @returns {Promise<Profile[]>} obserwowani gracze zalogowanego (max 5), w kolejności dodania */
export const getFollowing = () => request('profiles/me/following/')

/** Backend odrzuca (400) powyżej limitu 5 graczy. @returns {Promise<Profile>} */
export const followProfile = (profileId) =>
  request(`profiles/${profileId}/follow/`, { method: 'POST' })

export const unfollowProfile = (profileId) =>
  request(`profiles/${profileId}/follow/`, { method: 'DELETE' })

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** @returns {Promise<Profile>} zaktualizowany profil */
export function uploadAvatar(file) {
  const form = new FormData()
  form.append('avatar', file)
  return request('profiles/me/avatar/', { method: 'POST', body: form })
}

/** @returns {Promise<Profile>} */
export const deleteAvatar = () => request('profiles/me/avatar/', { method: 'DELETE' })
