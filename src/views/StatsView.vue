<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import BattleList from '@/components/BattleList.vue'
import CompareTable from '@/components/CompareTable.vue'
import PageBand from '@/components/PageBand.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerLink from '@/components/PlayerLink.vue'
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
const RECENT_PER_PAGE = 12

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
/** Obserwowany gracz wybrany do porównania (własne statystyki). */
const comparedId = ref(null)
const actionError = ref('')

let requestId = 0

async function load(id) {
  const current = ++requestId
  comparing.value = false
  comparedId.value = null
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

const comparedPlayer = computed(
  () => followed.players.find((player) => player.id === comparedId.value) ?? null,
)

function toggleCompared(id) {
  comparedId.value = comparedId.value === id ? null : id
}

const recentPager = usePagination(() => recentBattles.value, RECENT_PER_PAGE)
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
      value: lastPlace.value ?? '—',
    },
    {
      label: t('stats.tileBestPlace'),
      value: s.best_place ?? '—',
    },
    { label: t('stats.tileBattles'), value: formatNumber(s.battles_count) },
    { label: t('stats.tileAvgDamage'), value: formatNumber(s.average_damage) },
  ]
})

function placeLabel(row) {
  if (!row.is_finished) return t('stats.ongoing')
  return row.place ?? '—'
}
</script>

<template>
  <PageBand :title="$t('stats.title')">
    <template #aside>
      <PlayerSearch />
    </template>
  </PageBand>

  <div v-if="!stats" class="container page">
    <i18n-t
      v-if="!id && !auth.isAuthenticated"
      keypath="stats.searchOrLogin"
      scope="global"
      tag="p"
    >
      <template #link>
        <RouterLink :to="{ name: 'login' }">{{ $t('stats.loginLink') }}</RouterLink>
      </template>
    </i18n-t>

    <p v-else-if="loading" class="muted">{{ $t('common.loading') }}</p>

    <section v-else-if="notFound">
      <h2>{{ $t('stats.notFoundTitle') }}</h2>
      <p>{{ $t('stats.notFoundText') }}</p>
    </section>

    <p v-else-if="error" class="alert" role="alert">
      {{ $t('stats.loadFailed', { error }) }}
      <button class="btn btn-secondary btn-small" type="button" @click="load(id)">
        {{ $t('common.retry') }}
      </button>
    </p>
  </div>

  <template v-else>
    <section class="player" :aria-label="$t('stats.summary')">
      <div class="container player-inner">
        <div class="who">
          <PlayerAvatar
            :src="stats.profile.avatar"
            :nickname="stats.profile.nickname"
            :size="3.75"
          />
          <div>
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
          </div>
        </div>

        <template v-if="summary.events_played > 0">
          <div v-if="summary.best_result" class="best">
            <span class="muted">{{ $t('common.bestResult') }}</span>
            <strong>{{ formatNumber(summary.best_result.best_damage) }}</strong>
            <span>{{ summary.best_result.best_tank?.name }}, {{ summary.best_result.event }}</span>
          </div>
          <dl class="numbers">
            <div v-for="tile in tiles" :key="tile.label">
              <dt>{{ tile.label }}</dt>
              <dd>{{ tile.value }}</dd>
            </div>
          </dl>
        </template>

        <div v-if="canInteract" class="player-actions">
          <button
            class="btn btn-small"
            :class="{ 'btn-secondary': isFollowing }"
            type="button"
            :aria-pressed="isFollowing"
            :disabled="followPending || (!isFollowing && followed.isFull)"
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
          <span v-if="!isFollowing && followed.isFull" class="muted">
            {{ $t('followed.limitReached', { max: MAX_FOLLOWED }) }}
          </span>
        </div>
        <p v-else-if="!isMe && !auth.isAuthenticated" class="muted">
          {{ $t('stats.loginToFollow') }}
        </p>
      </div>
    </section>

    <div class="container page body">
      <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>

      <CompareTable
        v-if="comparing && canInteract && auth.profile"
        :me="auth.profile"
        :other="stats.profile"
      />

      <section v-if="isMe">
        <div class="followed-head">
          <h2>
            {{ $t('followed.title') }}
            <span class="count">{{ followed.players.length }}/{{ MAX_FOLLOWED }}</span>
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
          <ul v-else class="followed-list">
            <li
              v-for="player in followed.players"
              :key="player.id"
              :class="{ active: player.id === comparedId }"
            >
              <PlayerLink
                class="followed-nick"
                :profile-id="player.id"
                :nickname="player.nickname || $t('stats.noNickname')"
                :console-type="player.console"
                colored
              />
              <button
                type="button"
                :aria-pressed="player.id === comparedId"
                @click="toggleCompared(player.id)"
              >
                {{ $t('compare.button') }}<span class="sr-only">: {{ player.nickname }}</span>
              </button>
              <button
                class="remove"
                type="button"
                :disabled="followed.pendingId === player.id"
                :aria-label="$t('followed.unfollowPlayer', { nick: player.nickname })"
                :title="$t('followed.unfollow')"
                @click="removeFollowed(player.id)"
              >
                ×
              </button>
            </li>
          </ul>
        </div>

        <CompareTable
          v-if="comparedPlayer"
          class="followed-compare"
          :me="auth.profile"
          :other="comparedPlayer"
        />
      </section>

      <p v-if="summary.events_played === 0">
        {{ isMe ? $t('stats.noEventsMe') : $t('stats.noEventsOther') }}
      </p>

      <div v-else class="columns">
        <div class="main-column">
          <section>
            <h2>{{ $t('stats.history') }}</h2>
            <div class="table-wrap">
              <table class="table history">
                <caption class="sr-only">
                  {{
                    $t('stats.participation')
                  }}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{{ $t('stats.colEvent') }}</th>
                    <th scope="col" class="num">{{ $t('common.place') }}</th>
                    <th scope="col" class="num">{{ $t('stats.colResult') }}</th>
                    <th scope="col">{{ $t('common.tank') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in eventsPager.items.value" :key="row.event_id">
                    <td>
                      <RouterLink :to="{ name: 'event-detail', params: { id: row.event_id } }">
                        {{ row.event }}
                      </RouterLink>
                      <div class="muted">
                        {{
                          $t('eventCard.summary', {
                            tier: formatTier(row.tank_tier),
                            type: formatTankType(row.tank_type).toLowerCase(),
                          })
                        }}
                      </div>
                    </td>
                    <td class="num">
                      <strong :class="{ winner: row.is_finished && row.place === 1 }">{{
                        placeLabel(row)
                      }}</strong>
                      <div v-if="row.is_finished && row.place" class="muted">
                        {{ $t('common.ofTotal', { total: row.participants_count }) }}
                      </div>
                    </td>
                    <td class="num damage">{{ formatNumber(row.best_damage) }}</td>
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

          <section v-if="topBattles.length">
            <h2>{{ $t('stats.topBattles') }}</h2>
            <TopScoresTable :scores="topBattles" :caption="$t('stats.topBattlesCaption')" />
          </section>
        </div>

        <section v-if="recentBattles.length">
          <h2>{{ $t('stats.recentBattles') }}</h2>
          <BattleList :battles="recentPager.items.value" />
          <PaginationBar
            :page="recentPager.page.value"
            :page-count="recentPager.pageCount.value"
            :label="$t('topScores.pages', { caption: $t('stats.recentBattlesCaption') })"
            @change="recentPager.page.value = $event"
          />
        </section>
      </div>
    </div>
  </template>
</template>

<style scoped>
.player {
  background: var(--surface-olive);
  border-block: 1px solid var(--border-olive);
}

.player-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem 2.25rem;
  padding-block: 1.25rem;
}

.player p,
.followed-head p {
  margin: 0;
}

.who {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}

.who h2 {
  margin: 0 0 0.25rem;
  overflow-wrap: anywhere;
}

.best strong {
  display: block;
  font-family: var(--font-display);
  font-size: 3.25rem;
  font-weight: 800;
  line-height: 1;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.numbers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem 1.5rem;
  margin: 0;
}

.numbers dt {
  font-size: 0.9375rem;
  color: var(--text-muted);
}

.numbers dd {
  margin: 0;
  font-family: var(--font-display);
  font-size: 2.125rem;
  font-weight: 800;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.player-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.body {
  display: grid;
  gap: 2rem;
  padding-top: 1.75rem;
}

.body > * {
  min-width: 0;
}

.alert {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.followed-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.75rem;
}

.followed-head h2 {
  margin: 0;
}

.count {
  color: var(--text-muted);
}

.followed-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.followed-list li {
  display: flex;
  align-items: stretch;
  min-height: 2.75rem;
  border: 1px solid #474a41;
}

.followed-list .active {
  background: var(--highlight);
  border-color: #6d7356;
}

.followed-nick {
  align-self: center;
  padding-inline: 0.9rem 0.5rem;
}

.followed-list button {
  padding: 0 0.6rem;
  font: inherit;
  font-size: 0.9375rem;
  color: var(--text-soft);
  cursor: pointer;
  background: transparent;
  border: 0;
}

.followed-list button:hover {
  color: var(--accent);
}

.followed-list .remove {
  min-width: 2.5rem;
  font-size: 1.25rem;
  color: var(--text-muted);
  border-left: 1px solid #474a41;
}

.followed-compare {
  margin-top: 1.1rem;
}

.main-column {
  display: grid;
  gap: 2.75rem;
}

.main-column > * {
  min-width: 0;
}

.history td {
  height: 3.75rem;
  line-height: 1.3;
}

.winner {
  color: var(--accent);
}

@media (max-width: 40rem) {
  .numbers {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
