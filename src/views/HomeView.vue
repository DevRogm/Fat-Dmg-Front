<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import * as eventsApi from '@/api/events'
import BattleList from '@/components/BattleList.vue'
import EventHero from '@/components/EventHero.vue'
import LeaderboardTable from '@/components/LeaderboardTable.vue'
import MyScoreCard from '@/components/MyScoreCard.vue'
import PageBand from '@/components/PageBand.vue'
import { useAuthStore } from '@/stores/auth'

const POLL_INTERVAL_MS = 60_000

const auth = useAuthStore()

const event = ref(null)
const leaderboard = ref([])
/** @type {import('vue').Ref<{ mine: import('@/api/events').Battle[], others: import('@/api/events').Battle[] }>} */
const battles = ref({ mine: [], others: [] })

const loading = ref(true)
const loadError = ref('')

let pollId = null

async function loadEvent({ silent = false } = {}) {
  try {
    const current = await eventsApi.getCurrentEvent()
    if (current) {
      // Lista bitew jest dodatkiem – jej błąd nie może psuć tabeli wyników.
      const [board, recent] = await Promise.all([
        eventsApi.getLeaderboard(current.id),
        eventsApi.getRecentBattles(current.id).catch(() => ({ mine: [], others: [] })),
      ])
      leaderboard.value = board
      battles.value = recent
    } else {
      leaderboard.value = []
      battles.value = { mine: [], others: [] }
    }
    event.value = current
    loadError.value = ''
  } catch (e) {
    // Przy cichym odświeżaniu zostawiamy poprzednie dane zamiast pokazywać błąd.
    if (!silent) loadError.value = e.message
  } finally {
    loading.value = false
  }
}

function onJoined() {
  loadEvent({ silent: true })
}

function reload() {
  loading.value = true
  loadEvent()
}

onMounted(() => {
  loadEvent()
  pollId = setInterval(() => {
    if (!document.hidden) loadEvent({ silent: true })
  }, POLL_INTERVAL_MS)
})

onUnmounted(() => clearInterval(pollId))

const status = computed(() => {
  if (!auth.isAuthenticated) return 'guest'
  return auth.isActive ? 'active' : 'inactive'
})

const myProfileId = computed(() => auth.profile?.id ?? null)

const myIndex = computed(() =>
  myProfileId.value ? leaderboard.value.findIndex((r) => r.profile_id === myProfileId.value) : -1,
)
const myRow = computed(() => (myIndex.value >= 0 ? leaderboard.value[myIndex.value] : null))
// Miejsce pokazujemy tylko wtedy, gdy gracz ma już jakiś wynik w evencie.
const myPosition = computed(() =>
  myIndex.value >= 0 && myRow.value?.best_damage != null ? myIndex.value + 1 : null,
)
/** Ile brakuje do wyniku z trzeciego miejsca; null, gdy gracz już jest na podium. */
const toPodium = computed(() => {
  if (!myPosition.value || myPosition.value <= 3) return null
  const gap = leaderboard.value[2].best_damage - myRow.value.best_damage
  return gap > 0 ? gap : null
})
</script>

<template>
  <div v-if="loading" class="container page muted">{{ $t('common.loading') }}</div>

  <template v-else>
    <EventHero v-if="event" :event="event" :participating="!!myRow" @joined="onJoined" />
    <PageBand v-else :title="$t('eventInfo.current')" />

    <div class="container page">
      <p v-if="loadError" class="alert" role="alert">
        {{ $t('home.loadFailed', { error: loadError }) }}
        <button class="btn btn-secondary btn-small" type="button" @click="reload">
          {{ $t('common.retry') }}
        </button>
      </p>

      <!-- Tabela, wynik i bitwy mają sens tylko wtedy, gdy trwa event -->
      <div v-if="event" class="columns">
        <LeaderboardTable
          :rows="leaderboard"
          :highlight-profile-id="myProfileId"
          :page-size="12"
          pad-rows
        />

        <div class="columns-side">
          <MyScoreCard
            :status="status"
            :row="myRow"
            :position="myPosition"
            :participants="leaderboard.length"
            :to-podium="toPodium"
          />

          <section v-if="status === 'active'">
            <h2>{{ $t('home.myBattles') }}</h2>
            <BattleList :battles="battles.mine" />
          </section>

          <section>
            <h2>{{ $t('home.othersBattles') }}</h2>
            <BattleList :battles="battles.others" show-nickname />
          </section>

          <RouterLink :to="{ name: 'event-detail', params: { id: event.id } }">
            {{ $t('eventInfo.details') }}
          </RouterLink>
        </div>
      </div>

      <template v-else-if="!loadError">
        <p>{{ $t('eventInfo.none') }}</p>
        <RouterLink class="btn" :to="{ name: 'events' }">{{ $t('home.seePrevious') }}</RouterLink>
      </template>
    </div>
  </template>
</template>

<style scoped>
.alert {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}
</style>
