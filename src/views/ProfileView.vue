<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import BestResultTile from '@/components/BestResultTile.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerName from '@/components/PlayerName.vue'
import { useAuthStore } from '@/stores/auth'
import { formatConsole } from '@/utils/format'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()

/** @type {import('vue').Ref<import('@/api/profiles').ProfileScore[]>} */
const scores = ref([])
const loadingProfile = ref(!auth.profile)
const profileError = ref('')

const profile = computed(() => auth.profile)
/** Najlepszy wynik gracza (endpoint zwraca wyniki posortowane malejąco). */
const best = computed(() => scores.value[0] ?? null)

// --- avatar
const fileInput = ref(null)
const avatarBusy = ref(false)
const avatarError = ref('')

async function onAvatarChange(event) {
  const file = event.target.files?.[0]
  event.target.value = '' // pozwala wybrać ten sam plik ponownie
  if (!file) return
  avatarError.value = ''
  if (!profilesApi.AVATAR_TYPES.includes(file.type)) {
    avatarError.value = t('profile.avatarBadFormat')
    return
  }
  if (file.size > profilesApi.MAX_AVATAR_BYTES) {
    avatarError.value = t('profile.avatarTooBig')
    return
  }
  await saveAvatar(() => profilesApi.uploadAvatar(file))
}

async function saveAvatar(action) {
  avatarBusy.value = true
  avatarError.value = ''
  try {
    const updated = await action()
    // Odpowiedź zawiera pełny profil – podmieniamy go w store (nagłówek też się odświeży).
    auth.profile = { ...auth.profile, ...updated }
  } catch (e) {
    avatarError.value = e.fieldErrors?.avatar ?? e.message
  } finally {
    avatarBusy.value = false
  }
}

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

/** Najlepsze wyniki służą tylko do wyznaczenia najlepszego wyniku (błąd nie psuje strony). */
async function loadScores() {
  const id = profile.value?.id
  if (!id || !profile.value.is_active) {
    scores.value = []
    return
  }
  try {
    scores.value = await profilesApi.getTopScores(id)
  } catch {
    scores.value = []
  }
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
        <div class="avatar-box">
          <PlayerAvatar :src="profile.avatar" :nickname="profile.nickname" :size="5" />
          <div class="avatar-actions">
            <input
              ref="fileInput"
              class="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              :aria-label="$t('profile.avatarChoose')"
              @change="onAvatarChange"
            />
            <button
              class="btn btn-secondary btn-small"
              type="button"
              :disabled="avatarBusy"
              @click="fileInput.click()"
            >
              {{
                avatarBusy
                  ? $t('common.saving')
                  : profile.avatar
                    ? $t('profile.avatarChange')
                    : $t('profile.avatarAdd')
              }}
            </button>
            <button
              v-if="profile.avatar"
              class="btn btn-secondary btn-small"
              type="button"
              :disabled="avatarBusy"
              @click="saveAvatar(profilesApi.deleteAvatar)"
            >
              {{ $t('profile.avatarRemove') }}
            </button>
            <span class="muted">{{ $t('profile.avatarHint') }}</span>
          </div>
        </div>
        <p v-if="avatarError" class="alert" role="alert">{{ avatarError }}</p>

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

.avatar-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
  margin-bottom: 1rem;
}

.avatar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.summary > .alert {
  margin-bottom: 1rem;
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
