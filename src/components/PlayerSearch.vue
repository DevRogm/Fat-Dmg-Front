<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import PlayerName from '@/components/PlayerName.vue'
import { MAX_FOLLOWED, useFollowedStore } from '@/stores/followed'

const MIN_LENGTH = 2
const DEBOUNCE_MS = 300

const props = defineProps({
  /** Tryb obserwowania: przy każdym wyniku przycisk „+” dodający gracza do obserwowanych. */
  follow: { type: Boolean, default: false },
  /** id pola – musi być unikalne, gdy na stronie są dwie wyszukiwarki. */
  inputId: { type: String, default: 'player-search' },
})

const router = useRouter()
const followed = useFollowedStore()

const query = ref('')
const results = ref([])
const total = ref(0)
const loading = ref(false)
const searched = ref(false)
const error = ref('')

let timer = null
let requestId = 0

// Nick w grze ma końcówkę -x / -p – w bazie szukamy po samym nicku.
const normalize = (value) => value.trim().replace(/-[xp]$/i, '')

function reset() {
  results.value = []
  total.value = 0
  searched.value = false
  loading.value = false
  error.value = ''
}

async function run(text) {
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const page = await profilesApi.searchProfiles(text)
    if (id !== requestId) return // przyszła nowsza odpowiedź
    results.value = page.results
    total.value = page.count
    searched.value = true
  } catch (e) {
    if (id !== requestId) return
    error.value = e.message
  } finally {
    if (id === requestId) loading.value = false
  }
}

watch(query, (value) => {
  clearTimeout(timer)
  const text = normalize(value)
  if (text.length < MIN_LENGTH) {
    requestId++ // unieważnia trwające zapytanie
    reset()
    return
  }
  timer = setTimeout(() => run(text), DEBOUNCE_MS)
})

function clear() {
  query.value = ''
}

function add(profile) {
  if (followed.follow(profile)) clear()
}

// Enter: w trybie obserwowania dodaje pierwszy nieobserwowany wynik, w innym otwiera pierwszy wynik.
function submit() {
  if (props.follow) {
    const candidate = results.value.find((p) => !followed.isFollowed(p.id))
    if (candidate) add(candidate)
    return
  }
  const first = results.value[0]
  if (!first) return
  router.push({ name: 'stats', params: { id: first.id } })
  clear()
}

onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <form class="search" role="search" @submit.prevent="submit">
    <div class="field">
      <label :for="inputId">{{ $t('playerSearch.label') }}</label>
      <input
        :id="inputId"
        v-model="query"
        type="search"
        autocomplete="off"
        :placeholder="$t('playerSearch.placeholder')"
      />
    </div>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
    <p v-else-if="loading" class="muted" role="status">
      {{ $t('playerSearch.searching') }}
    </p>

    <template v-else-if="searched">
      <p v-if="results.length === 0" class="muted" role="status">
        {{ $t('playerSearch.notFound') }}
      </p>

      <template v-else>
        <ul class="results">
          <li v-for="profile in results" :key="profile.id" :class="{ 'with-action': follow }">
            <RouterLink :to="{ name: 'stats', params: { id: profile.id } }" @click="clear">
              <PlayerName
                :nickname="profile.nickname"
                :console-type="profile.console"
                :colored="follow"
              />
            </RouterLink>
            <template v-if="follow">
              <span v-if="followed.isFollowed(profile.id)" class="followed-mark">
                ✓ {{ $t('followed.alreadyFollowed') }}
              </span>
              <button
                v-else
                class="add-btn"
                type="button"
                :disabled="followed.isFull"
                :title="
                  followed.isFull
                    ? $t('followed.limitReached', { max: MAX_FOLLOWED })
                    : $t('followed.add')
                "
                :aria-label="$t('followed.addPlayer', { nick: profile.nickname })"
                @click="add(profile)"
              >
                +
              </button>
            </template>
          </li>
        </ul>
        <p v-if="total > results.length" class="muted">
          {{ $t('playerSearch.shown', { shown: results.length, total }) }}
        </p>
      </template>
    </template>
  </form>
</template>

<style scoped>
.search {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-width: 28rem;
}

.search p {
  margin: 0;
}

.results {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.results li + li {
  border-top: 1px solid var(--border);
}

.results a {
  display: block;
  padding: 0.5rem 0.75rem;
  color: inherit;
  text-decoration: none;
}

.results a:hover,
.results a:focus-visible {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}

.results li.with-action {
  display: flex;
  align-items: center;
}

.results li.with-action a {
  flex: 1;
  min-width: 0;
}

.add-btn {
  flex: none;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin-right: 0.5rem;
  font: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1;
  color: var(--accent-contrast);
  background: var(--accent);
  border: 0;
  border-radius: 50%;
  cursor: pointer;
}

.add-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.add-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.followed-mark {
  flex: none;
  margin-right: 0.75rem;
  font-size: 0.8125rem;
  color: var(--text-muted);
}
</style>
