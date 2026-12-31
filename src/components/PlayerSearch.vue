<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import PlayerName from '@/components/PlayerName.vue'

const MIN_LENGTH = 2
const DEBOUNCE_MS = 300

const router = useRouter()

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

// Enter otwiera pierwszy wynik.
function submit() {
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
      <label for="player-search">{{ $t('playerSearch.label') }}</label>
      <input
        id="player-search"
        v-model="query"
        type="search"
        autocomplete="off"
        :placeholder="$t('playerSearch.placeholder')"
      />
    </div>

    <div v-if="error || loading || searched" class="drop">
      <p v-if="error" class="alert" role="alert">{{ error }}</p>
      <p v-else-if="loading" class="muted" role="status">{{ $t('playerSearch.searching') }}</p>

      <template v-else-if="searched">
        <p v-if="results.length === 0" class="muted" role="status">
          {{ $t('playerSearch.notFound') }}
        </p>

        <template v-else>
          <ul class="results">
            <li v-for="profile in results" :key="profile.id">
              <RouterLink :to="{ name: 'stats', params: { id: profile.id } }" @click="clear">
                <PlayerName :nickname="profile.nickname" :console-type="profile.console" />
              </RouterLink>
            </li>
          </ul>
          <p v-if="total > results.length" class="muted">
            {{ $t('playerSearch.shown', { shown: results.length, total }) }}
          </p>
        </template>
      </template>
    </div>
  </form>
</template>

<style scoped>
.search {
  position: relative;
  width: 21rem;
  max-width: 100%;
}

/* Podpowiedzi nad treścią strony, żeby pasek tytułowy nie skakał przy pisaniu. */
.drop {
  position: absolute;
  inset: calc(100% + 0.25rem) 0 auto;
  z-index: 5;
  background: #0f110f;
  border: 1px solid #474a41;
  box-shadow: 0 12px 24px rgb(0 0 0 / 0.6);
}

.drop p {
  margin: 0;
  padding: 0.6rem 0.75rem;
}

.results {
  max-height: 20rem;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.results li + li {
  border-top: 1px solid var(--border-soft);
}

.results a {
  display: block;
  padding: 0.55rem 0.75rem;
  color: inherit;
  text-decoration: none;
}

.results a:hover,
.results a:focus-visible {
  background: var(--highlight);
  outline-offset: -2px;
}
</style>
