<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import BestResultTile from '@/components/BestResultTile.vue'
import PlayerName from '@/components/PlayerName.vue'
import TopScoresTable from '@/components/TopScoresTable.vue'
import { useAuthStore } from '@/stores/auth'
import { formatConsole } from '@/utils/format'

const auth = useAuthStore()

/** @type {import('vue').Ref<import('@/api/profiles').ProfileScore[]>} */
const scores = ref([])
/** @type {import('vue').Ref<import('@/api/profiles').ProfileScore[]>} */
const recentBattles = ref([])
const loadingBattles = ref(false)
const battlesError = ref('')
const loadingProfile = ref(!auth.profile)
const profileError = ref('')

const profile = computed(() => auth.profile)
/** Najlepszy wynik gracza (endpoint zwraca wyniki posortowane malejąco). */
const best = computed(() => scores.value[0] ?? null)

async function loadProfile() {
  loadingProfile.value = true
  profileError.value = ''
  try {
    await auth.fetchProfile()
  } catch (e) {
    profileError.value = e.message
  } finally {
    loadingProfile.value = false
  }
}

/**
 * Najlepsze wyniki służą tylko do wyznaczenia najlepszego wyniku (błąd nie psuje strony),
 * a ostatnie bitwy mają własny komunikat błędu.
 */
async function loadScores() {
  const id = profile.value?.id
  if (!id || !profile.value.is_active) {
    scores.value = []
    recentBattles.value = []
    battlesError.value = ''
    return
  }
  loadingBattles.value = true
  const [top, recent] = await Promise.allSettled([
    profilesApi.getTopScores(id),
    profilesApi.getRecentBattles(id),
  ])
  scores.value = top.status === 'fulfilled' ? top.value : []
  recentBattles.value = recent.status === 'fulfilled' ? recent.value : []
  battlesError.value = recent.status === 'rejected' ? recent.reason.message : ''
  loadingBattles.value = false
}

onMounted(() => {
  // Profil jest zwykle już w store; dociągamy go tylko, gdy start się nie udał.
  if (!auth.profile) loadProfile()
})

watch(() => [profile.value?.id, profile.value?.is_active], loadScores, {
  immediate: true,
})
</script>

<template>
  <div class="profile">
    <h1>{{ $t('profile.title') }}</h1>

    <p v-if="loadingProfile" class="muted">{{ $t('common.loading') }}</p>

    <p v-else-if="profileError" class="alert" role="alert">
      {{ $t('profile.loadFailed', { error: profileError }) }}
      <button class="btn btn-secondary btn-small" type="button" @click="loadProfile">
        {{ $t('common.retry') }}
      </button>
    </p>

    <template v-else-if="profile">
      <section class="panel summary">
        <dl class="details">
          <div>
            <dt>{{ $t('profile.nick') }}</dt>
            <dd>
              <PlayerName :nickname="profile.nickname" :console-type="profile.console" />
            </dd>
          </div>
          <div>
            <dt>{{ $t('common.console') }}</dt>
            <dd>{{ formatConsole(profile.console) }}</dd>
          </div>
          <div>
            <dt>{{ $t('common.status') }}</dt>
            <dd>
              <span class="status" :class="profile.is_active ? 'status-ok' : 'status-off'">
                {{ profile.is_active ? $t('profile.active') : $t('profile.inactive') }}
              </span>
            </dd>
          </div>
          <BestResultTile
            v-if="best"
            compact
            fill
            class="best-tile"
            :damage="best.damage"
            :tank="best.tank"
            :event-name="best.event"
          />
        </dl>

        <p v-if="!profile.is_active" class="inactive">
          {{ $t('profile.inactiveNote') }}
          <RouterLink :to="{ name: 'activate' }">{{ $t('common.activateAccount') }}</RouterLink>
        </p>
      </section>

      <section v-if="profile.is_active" class="panel">
        <h2>{{ $t('profile.recent') }}</h2>
        <p v-if="loadingBattles" class="muted">{{ $t('common.loading') }}</p>
        <p v-else-if="battlesError" class="alert" role="alert">
          {{ $t('profile.battlesFailed', { error: battlesError }) }}
          <button class="btn btn-secondary btn-small" type="button" @click="loadScores">
            {{ $t('common.retry') }}
          </button>
        </p>
        <p v-else-if="recentBattles.length === 0" class="muted">
          {{ $t('profile.noBattles') }}
        </p>
        <TopScoresTable v-else :scores="recentBattles" :caption="$t('profile.recentCaption')" />
      </section>

      <section v-if="profile.is_active" class="panel">
        <h2>{{ $t('achievements.title') }}</h2>
        <p class="badge-wip">{{ $t('common.wip') }}</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.profile {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 56rem;
  margin-inline: auto;
}

.profile h1 {
  margin: 0;
}

.alert {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.details {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2.5rem;
  align-items: center;
  margin: 0;
}

.details dt {
  font-size: 0.75rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.details dd {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.status {
  padding: 0.1rem 0.6rem;
  font-size: 0.875rem;
  border: 1px solid currentColor;
  border-radius: 999px;
}

.status-ok {
  color: #1a7f37;
}

.status-off {
  color: var(--accent);
}

@media (prefers-color-scheme: dark) {
  .status-ok {
    color: #56d364;
  }
}

.inactive {
  margin: 1rem 0 0;
}

/* Kafelek z najlepszym wynikiem dopełnia linię do prawej; na wąskim ekranie zawija się niżej. */
.best-tile {
  flex: 1 1 18rem;
  max-width: 28rem;
  margin-left: auto;
}

.badge-wip {
  display: inline-block;
  margin: 0;
  padding: 0.1rem 0.6rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
}
</style>
