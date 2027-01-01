<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import * as eventsApi from '@/api/events'
import EventHero from '@/components/EventHero.vue'
import LeaderboardTable from '@/components/LeaderboardTable.vue'
import MyScoreCard from '@/components/MyScoreCard.vue'
import PageBand from '@/components/PageBand.vue'
import PlayerName from '@/components/PlayerName.vue'
import { useAuthStore } from '@/stores/auth'
import { formatDateTimeZone } from '@/utils/format'

const POLL_INTERVAL_MS = 60_000

const props = defineProps({
  /** Z adresu /events/:id */
  id: { type: String, required: true },
})

const auth = useAuthStore()
const route = useRoute()

/** @type {import('vue').Ref<import('@/api/events').Event|null>} */
const event = ref(null)
const leaderboard = ref([])
const loading = ref(true)
const error = ref('')
const notFound = ref(false)

let requestId = 0
let pollId = null

async function load({ silent = false } = {}) {
  const current = ++requestId
  try {
    const [eventData, board] = await Promise.all([
      eventsApi.getEvent(props.id),
      eventsApi.getLeaderboard(props.id),
    ])
    if (current !== requestId) return
    event.value = eventData
    leaderboard.value = board
    notFound.value = false
    error.value = ''
  } catch (e) {
    if (current !== requestId) return
    if (e.status === 404) {
      notFound.value = true
      event.value = null
    } else if (!silent) {
      error.value = e.message
    }
  } finally {
    if (current === requestId) loading.value = false
  }
}

watch(
  () => props.id,
  () => {
    loading.value = true
    load()
  },
  { immediate: true },
)

// Trwający event odświeżamy po cichu (wyniki zmieniają się w czasie).
onMounted(() => {
  pollId = setInterval(() => {
    if (!document.hidden && event.value && !event.value.is_finished) load({ silent: true })
  }, POLL_INTERVAL_MS)
})
onUnmounted(() => clearInterval(pollId))

const mine = computed(() => event.value?.my_result ?? null)
const myProfileId = computed(() => auth.profile?.id ?? null)
const status = computed(() => {
  if (!auth.isAuthenticated) return 'guest'
  return auth.isActive || mine.value ? 'active' : 'inactive'
})
const loginLink = computed(() => ({ name: 'login', query: { redirect: route.fullPath } }))
</script>

<template>
  <template v-if="event">
    <EventHero :event="event" :participating="!!mine" detail @joined="load({ silent: true })" />

    <div class="container page">
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <div class="columns">
        <LeaderboardTable
          :rows="leaderboard"
          :highlight-profile-id="myProfileId"
          :page-size="20"
          :title="$t('eventDetail.fullTable')"
        />

        <div class="columns-side">
          <MyScoreCard
            :status="status"
            :row="mine"
            :position="mine?.place ?? null"
            :participants="event.participants_count"
            :login-to="loginLink"
            :not-joined-text="
              event.is_finished
                ? $t('eventDetail.notParticipatedFinished')
                : $t('eventDetail.notParticipatedRunning')
            "
          />

          <section>
            <h2>{{ $t('eventDetail.heading') }}</h2>
            <p v-if="event.description" class="description">{{ event.description }}</p>
            <dl class="facts">
              <dt>Start</dt>
              <dd>{{ formatDateTimeZone(event.start_date) }}</dd>
              <dt>{{ $t('common.end') }}</dt>
              <dd>{{ formatDateTimeZone(event.end_date) }}</dd>
              <dt>{{ $t('eventInfo.participants') }}</dt>
              <dd>{{ event.participants_count }}</dd>
              <dt>{{ $t('eventInfo.organizerLabel') }}</dt>
              <dd><PlayerName :nickname="event.author" :console-type="event.author_console" /></dd>
            </dl>
          </section>
        </div>
      </div>
    </div>
  </template>

  <template v-else>
    <PageBand :title="notFound ? $t('eventDetail.notFoundTitle') : $t('eventDetail.heading')">
      <template #before>
        <RouterLink class="muted" :to="{ name: 'events' }">{{ $t('eventDetail.back') }}</RouterLink>
      </template>
    </PageBand>

    <div class="container page">
      <p v-if="loading" class="muted">{{ $t('common.loading') }}</p>
      <p v-else-if="notFound">{{ $t('eventDetail.notFoundText') }}</p>
      <p v-else-if="error" class="alert" role="alert">
        {{ $t('eventDetail.loadFailed', { error }) }}
        <button class="btn btn-secondary btn-small" type="button" @click="load()">
          {{ $t('common.retry') }}
        </button>
      </p>
    </div>
  </template>
</template>

<style scoped>
.alert {
  margin-bottom: 1rem;
}

.description {
  margin: 0 0 0.5rem;
  color: var(--text-soft);
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.facts {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  margin: 0;
}

.facts dt,
.facts dd {
  margin: 0;
  padding-block: 0.55rem;
  border-bottom: 1px solid var(--border-soft);
}

.facts dt {
  padding-right: 1.5rem;
  color: var(--text-muted);
}

.facts dd {
  text-align: right;
}
</style>
