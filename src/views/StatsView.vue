<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import BestResultTile from '@/components/BestResultTile.vue'
import CompareTable from '@/components/CompareTable.vue'
import FollowedPlayerCard from '@/components/FollowedPlayerCard.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerName from '@/components/PlayerName.vue'
import PlayerSearch from '@/components/PlayerSearch.vue'
import TankBadge from '@/components/TankBadge.vue'
import TopScoresTable from '@/components/TopScoresTable.vue'
import { usePagination } from '@/composables/usePagination'
import { useAuthStore } from '@/stores/auth'
import { MAX_FOLLOWED, useFollowedStore } from '@/stores/followed'
import { formatConsole, formatNumber, formatTankType, formatTier } from '@/utils/format'

const { t } = useI18n({ useScope: 'global' })
const TOP_BATTLES_LIMIT = 100
const EVENTS_PER_PAGE = 5
const RECENT_BATTLES_LIMIT = 100

const props = defineProps({
  /** Z adresu /stats/:id; brak = bez wybranego gracza. */
  id: { type: String, default: '' },
})

const auth = useAuthStore()
const followed = useFollowedStore()
const router = useRouter()

/** @type {import('vue').Ref<{ profile: import('@/api/profiles').Profile, summary: import('@/api/profiles').ProfileStatsSummary, events: import('@/api/profiles').ProfileEventResult[] }|null>} */
const stats = ref(null)
const topBattles = ref([])
const recentBattles = ref([])
const loading = ref(false)
const error = ref('')
const notFound = ref(false)
const comparing = ref(false)
const actionError = ref('')

let requestId = 0

async function load(id) {
  const current = ++requestId
  comparing.value = false
  actionError.value = ''
  loading.value = true
  error.value = ''
  notFound.value = false
  try {
    const [data, scores, recent] = await Promise.all([
      profilesApi.getProfileStats(id),
      // Listy bitew są dodatkiem – ich błąd nie psuje strony.
      profilesApi.getTopScores(id).catch(() => []),
      profilesApi.getRecentBattles(id).catch(() => []),
    ])
    if (current !== requestId) return
    stats.value = data
    topBattles.value = scores.slice(0, TOP_BATTLES_LIMIT)
    recentBattles.value = recent.slice(0, RECENT_BATTLES_LIMIT)
  } catch (e) {
    if (current !== requestId) return
    stats.value = null
    topBattles.value = []
    recentBattles.value = []
    if (e.status === 404) notFound.value = true
    else error.value = e.message
  } finally {
    if (current === requestId) loading.value = false
  }
}

watch(
  () => [props.id, auth.profile?.id],
  ([id, myId]) => {
    if (id) {
      load(id)
      return
    }
    requestId++ // unieważnia ewentualne zapytanie o poprzedniego gracza
    stats.value = null
    loading.value = false
    notFound.value = false
    error.value = ''
    // Zalogowany otwiera od razu własne statystyki.
    if (myId) router.replace({ name: 'stats', params: { id: myId } })
  },
  { immediate: true },
)

const isMe = computed(() => !!stats.value && stats.value.profile.id === auth.profile?.id)
const summary = computed(() => stats.value?.summary ?? null)

/** Obserwowanie i porównywanie dotyczy innych graczy i wymaga zalogowania. */
const canInteract = computed(() => !!stats.value && !isMe.value && auth.isAuthenticated)
const isFollowing = computed(() => !!stats.value && followed.isFollowed(stats.value.profile.id))
const followPending = computed(() => followed.pendingId === stats.value?.profile.id)

async function toggleFollow() {
  const profile = stats.value.profile
  actionError.value = ''
  try {
    if (isFollowing.value) await followed.unfollow(profile.id)
    else await followed.follow(profile)
  } catch (e) {
    actionError.value = e.message
  }
}

async function removeFollowed(id) {
  actionError.value = ''
  try {
    await followed.unfollow(id)
  } catch (e) {
    actionError.value = e.message
  }
}

const eventsPager = usePagination(() => stats.value?.events ?? [], EVENTS_PER_PAGE)

/** Ostatnio zajęte miejsce: najnowszy zakończony event z przyznanym miejscem (historia jest od najnowszych). */
const lastPlace = computed(() => {
  const row = (stats.value?.events ?? []).find((r) => r.is_finished && r.place)
  return row ? row.place : null
})

const tiles = computed(() => {
  const s = summary.value
  if (!s) return []
  return [
    { label: t('stats.tileEvents'), value: formatNumber(s.events_played) },
    {
      label: t('stats.tileLastPlace'),
      value: lastPlace.value ? `#${lastPlace.value}` : '—',
    },
    {
      label: t('stats.tileBestPlace'),
      value: s.best_place ? `#${s.best_place}` : '—',
    },
    { label: t('stats.tileBattles'), value: formatNumber(s.battles_count) },
    { label: t('stats.tileAvgDamage'), value: formatNumber(s.average_damage) },
  ]
})

function placeLabel(row) {
  if (!row.is_finished) return t('stats.ongoing')
  return row.place ? `#${row.place}` : '—'
}
</script>

<template>
  <div class="stats">
    <h1>{{ $t('stats.title') }}</h1>

    <PlayerSearch />

    <i18n-t
      v-if="!id && !auth.isAuthenticated"
      keypath="stats.searchOrLogin"
      scope="global"
      tag="p"
      class="muted"
    >
      <template #link>
        <RouterLink :to="{ name: 'login' }">{{ $t('stats.loginLink') }}</RouterLink>
      </template>
    </i18n-t>

    <p v-else-if="loading && !stats" class="muted">
      {{ $t('common.loading') }}
    </p>

    <section v-else-if="notFound" class="panel">
      <h2>{{ $t('stats.notFoundTitle') }}</h2>
      <p class="muted">{{ $t('stats.notFoundText') }}</p>
    </section>

    <p v-else-if="error" class="alert" role="alert">
      {{ $t('stats.loadFailed', { error }) }}
      <button class="btn btn-secondary btn-small" type="button" @click="load(id)">
        {{ $t('common.retry') }}
      </button>
    </p>

    <template v-else-if="stats">
      <header class="player">
        <PlayerAvatar :src="stats.profile.avatar" :nickname="stats.profile.nickname" :size="3" />
        <h2>
          <PlayerName
            :nickname="stats.profile.nickname"
            :console-type="stats.profile.console"
            :fallback="$t('stats.noNickname')"
          />
        </h2>
        <span v-if="stats.profile.console" class="muted">
          {{ formatConsole(stats.profile.console) }}
        </span>

        <div v-if="canInteract" class="player-actions">
          <button
            class="btn btn-small"
            :class="{ 'btn-secondary': isFollowing }"
            type="button"
            :aria-pressed="isFollowing"
            :disabled="followPending || (!isFollowing && followed.isFull)"
            :title="
              !isFollowing && followed.isFull
                ? $t('followed.limitReached', { max: MAX_FOLLOWED })
                : undefined
            "
            @click="toggleFollow"
          >
            {{ isFollowing ? $t('followed.unfollow') : $t('followed.follow') }}
          </button>
          <button
            class="btn btn-small btn-secondary"
            type="button"
            :aria-pressed="comparing"
            @click="comparing = !comparing"
          >
            {{ comparing ? $t('compare.hide') : $t('compare.button') }}
          </button>
        </div>
        <p v-else-if="!isMe && !auth.isAuthenticated" class="muted player-hint">
          {{ $t('stats.loginToFollow') }}
        </p>
      </header>

      <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>
      <p v-if="canInteract && !isFollowing && followed.isFull" class="muted">
        {{ $t('followed.limitReached', { max: MAX_FOLLOWED }) }}
      </p>

      <CompareTable
        v-if="comparing && canInteract && auth.profile"
        :me="auth.profile"
        :other="stats.profile"
      />

      <p v-if="summary.events_played === 0" class="muted">
        {{ isMe ? $t('stats.noEventsMe') : $t('stats.noEventsOther') }}
      </p>

      <template v-else>
        <ul
          class="tiles"
          :class="{ 'with-best': !!summary.best_result }"
          :aria-label="$t('stats.summary')"
        >
          <li v-for="tile in tiles" :key="tile.label" class="tile">
            <span class="tile-label">{{ tile.label }}</span>
            <strong class="tile-value">{{ tile.value }}</strong>
          </li>
          <li v-if="summary.best_result" class="tile-best">
            <BestResultTile
              compact
              :damage="summary.best_result.best_damage"
              :tank="summary.best_result.best_tank"
              :event-name="summary.best_result.event"
            />
          </li>
        </ul>

        <section v-if="recentBattles.length" class="panel recent">
          <h2>{{ $t('stats.recentBattles') }}</h2>
          <TopScoresTable :scores="recentBattles" :caption="$t('stats.recentBattlesCaption')" />
        </section>

        <section class="panel">
          <h2>{{ $t('stats.history') }}</h2>
          <div class="table-wrap">
            <table class="table">
              <caption class="sr-only">
                {{
                  $t('stats.participation')
                }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{{ $t('stats.colEvent') }}</th>
                  <th scope="col" class="num">{{ $t('common.place') }}</th>
                  <th scope="col" class="num">{{ $t('stats.colPlayers') }}</th>
                  <th scope="col" class="num">{{ $t('stats.colResult') }}</th>
                  <th scope="col">{{ $t('common.tank') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in eventsPager.items.value" :key="row.event_id">
                  <td>
                    <RouterLink
                      :to="{
                        name: 'event-detail',
                        params: { id: row.event_id },
                      }"
                    >
                      {{ row.event }}
                    </RouterLink>
                    <div class="muted small">
                      Tier {{ formatTier(row.tank_tier) }} ·
                      {{ formatTankType(row.tank_type) }}
                    </div>
                  </td>
                  <td class="num">{{ placeLabel(row) }}</td>
                  <td class="num">{{ row.participants_count }}</td>
                  <td class="num strong">
                    {{ formatNumber(row.best_damage) }}
                  </td>
                  <td><TankBadge :tank="row.best_tank" /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <PaginationBar
            :page="eventsPager.page.value"
            :page-count="eventsPager.pageCount.value"
            :label="$t('stats.historyPages')"
            @change="eventsPager.page.value = $event"
          />
        </section>

        <section v-if="topBattles.length" class="panel">
          <h2>{{ $t('stats.topBattles') }}</h2>
          <TopScoresTable :scores="topBattles" :caption="$t('stats.topBattlesCaption')" />
        </section>
      </template>

      <section v-if="isMe" class="followed" :aria-label="$t('followed.title')">
        <h2>
          {{ $t('followed.title') }}
          <span class="muted count">{{ followed.players.length }}/{{ MAX_FOLLOWED }}</span>
        </h2>
        <p v-if="followed.error" class="alert" role="alert">
          {{ $t('followed.listFailed', { error: followed.error }) }}
          <button class="btn btn-secondary btn-small" type="button" @click="followed.load(true)">
            {{ $t('common.retry') }}
          </button>
        </p>
        <p v-else-if="!followed.loaded" class="muted">{{ $t('common.loading') }}</p>
        <p v-else-if="followed.players.length === 0" class="muted">
          {{ $t('followed.empty', { max: MAX_FOLLOWED }) }}
        </p>
        <div v-else class="followed-list">
          <FollowedPlayerCard
            v-for="player in followed.players"
            :key="player.id"
            :player="player"
            :me="auth.profile"
            :busy="followed.pendingId === player.id"
            @remove="removeFollowed(player.id)"
          />
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.stats {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.stats h1 {
  margin: 0;
}

.stats p {
  margin: 0;
}

.player {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.75rem;
}

.player {
  align-items: center;
}

.player h2 {
  margin: 0;
  font-size: 1.5rem;
}

.player-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-left: auto;
}

.player-hint {
  margin-left: auto;
}

.followed h2 {
  margin: 0 0 0.75rem;
  font-size: 1.2rem;
}

.followed .count {
  margin-left: 0.4rem;
  font-weight: 400;
}

.followed-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 64rem) {
  .tiles {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .tiles.with-best {
    grid-template-columns: repeat(5, minmax(0, 1fr)) minmax(16rem, 2fr);
  }
}

.tile {
  display: flex;
  flex-direction: column;
  text-align: center;
  padding: 0.75rem 1rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.tile-best {
  display: flex;
}

.tile-best > * {
  flex: 1;
  min-width: 0;
}

@media (min-width: 40rem) and (max-width: 63.99rem) {
  .tile-best {
    grid-column: span 2;
  }
}

.tile-label {
  font-size: 0.75rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tile-value {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  font-variant-numeric: tabular-nums;
}

.table-wrap {
  overflow-x: auto;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}

.table th,
.table td {
  padding: 0.4rem 0.5rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.table th {
  font-size: 0.75rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.table .num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.strong {
  font-weight: 700;
}

.small {
  font-size: 0.8125rem;
}

/* Ostatnie bitwy na górze, wyśrodkowane – tabela z 5 kolumnami nie potrzebuje pełnej szerokości. */
.recent {
  width: 100%;
  max-width: 56rem;
  margin-inline: auto;
}
</style>
