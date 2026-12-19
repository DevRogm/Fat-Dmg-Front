<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import CompareTable from '@/components/CompareTable.vue'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerName from '@/components/PlayerName.vue'
import { formatDateTime, formatNumber } from '@/utils/format'

const BATTLES_LIMIT = 20

const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/profiles').Profile>} */
  player: { type: Object, required: true },
  /** Zalogowany gracz – lewa strona porównania. @type {import('vue').PropType<import('@/api/profiles').Profile|null>} */
  me: { type: Object, default: null },
  /** Trwa usuwanie z obserwowanych. */
  busy: { type: Boolean, default: false },
})

defineEmits(['remove'])

/** Karta startuje zwinięta; bitwy pobieramy dopiero przy pierwszym rozwinięciu. */
const open = ref(false)
const comparing = ref(false)
/** @type {import('vue').Ref<import('@/api/profiles').ProfileScore[]>} */
const battles = ref([])
const loading = ref(false)
const loaded = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await profilesApi.getRecentBattles(props.player.id)
    battles.value = data.slice(0, BATTLES_LIMIT)
    loaded.value = true
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function toggle() {
  open.value = !open.value
  if (open.value && !loaded.value && !loading.value) load()
}

/** Porównanie należy do karty: włączenie rozwija kartę, a zwinięcie karty chowa też porównanie. */
const compareVisible = computed(() => comparing.value && open.value)

function toggleCompare() {
  if (compareVisible.value) {
    comparing.value = false
    return
  }
  comparing.value = true
  if (!open.value) toggle()
}

const bodyId = `followed-${props.player.id}`
</script>

<template>
  <article class="card-followed" :class="{ collapsed: !open }">
    <header class="head">
      <button
        class="toggle"
        type="button"
        :aria-expanded="open"
        :aria-controls="bodyId"
        @click="toggle"
      >
        <span class="chevron" aria-hidden="true">▾</span>
        <PlayerAvatar :src="player.avatar" :nickname="player.nickname" :size="2" />
        <span class="nick">
          <PlayerName
            :nickname="player.nickname"
            :console-type="player.console"
            :fallback="$t('stats.noNickname')"
            colored
          />
        </span>
        <span class="sr-only">{{ open ? $t('followed.collapse') : $t('followed.expand') }}</span>
      </button>

      <div class="head-actions">
        <RouterLink
          class="btn btn-secondary btn-small"
          :to="{ name: 'stats', params: { id: player.id } }"
        >
          {{ $t('followed.fullStats') }}
        </RouterLink>
        <button
          v-if="me"
          class="btn btn-secondary btn-small"
          type="button"
          :aria-pressed="compareVisible"
          @click="toggleCompare"
        >
          {{ compareVisible ? $t('compare.hide') : $t('compare.button') }}
        </button>
        <button
          class="btn btn-secondary btn-small"
          type="button"
          :disabled="busy"
          :aria-label="$t('followed.unfollowPlayer', { nick: player.nickname })"
          @click="$emit('remove')"
        >
          {{ $t('followed.unfollow') }}
        </button>
      </div>
    </header>

    <div v-if="comparing && me" v-show="open" class="compare-wrap">
      <CompareTable :me="me" :other="player" />
    </div>

    <div v-show="open" :id="bodyId" class="body">
      <p v-if="loading && !loaded" class="muted">{{ $t('common.loading') }}</p>
      <p v-else-if="error" class="alert" role="alert">
        {{ $t('followed.loadFailed', { error }) }}
        <button class="btn btn-secondary btn-small" type="button" @click="load">
          {{ $t('common.retry') }}
        </button>
      </p>
      <p v-else-if="loaded && battles.length === 0" class="muted">
        {{ $t('followed.noBattles') }}
      </p>
      <div v-else-if="loaded" class="table-wrap">
        <table class="table">
          <caption class="sr-only">
            {{
              $t('followed.battlesCaption', { nick: player.nickname, count: BATTLES_LIMIT })
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col" class="num">#</th>
              <th scope="col" class="img-col">
                <span class="sr-only">{{ $t('followed.image') }}</span>
              </th>
              <th scope="col">{{ $t('common.tank') }}</th>
              <th scope="col" class="num">Damage</th>
              <th scope="col">{{ $t('common.date') }}</th>
              <th scope="col">Event</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(battle, index) in battles" :key="`${battle.event_id}-${index}`">
              <td class="num muted">{{ index + 1 }}</td>
              <td class="img-col">
                <img
                  v-if="battle.tank?.img"
                  :src="battle.tank.img"
                  alt=""
                  class="tank-img"
                  loading="lazy"
                />
                <span v-else class="tank-img tank-img-empty" aria-hidden="true" />
              </td>
              <td class="tank-name">{{ battle.tank?.name ?? '—' }}</td>
              <td class="num damage">{{ formatNumber(battle.damage) }}</td>
              <td class="date">{{ formatDateTime(battle.damage_date) }}</td>
              <td class="event">
                <RouterLink :to="{ name: 'event-detail', params: { id: battle.event_id } }">
                  {{ battle.event }}
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </article>
</template>

<style scoped>
.card-followed {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  padding: 0.6rem 1rem;
}

.card-followed:not(.collapsed) .head {
  border-bottom: 1px solid var(--border);
}

.toggle {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  padding: 0.25rem 0;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.chevron {
  display: inline-block;
  color: var(--text-muted);
  transition: transform 0.15s ease;
}

.collapsed .chevron {
  transform: rotate(-90deg);
}

.nick {
  overflow: hidden;
  font-size: 1.1rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.head-actions a.btn {
  text-decoration: none;
}

.body {
  padding: 0.75rem 1rem 1rem;
}

.compare-wrap {
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--border);
}

.compare-wrap :deep(.compare) {
  border: 0;
  padding: 0;
}

.body p {
  margin: 0;
}

.alert {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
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
  padding: 0.35rem 0.5rem;
  text-align: left;
  vertical-align: middle;
  border-bottom: 1px solid var(--border);
}

.table tbody tr:last-child td {
  border-bottom: 0;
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

.img-col {
  width: 4.5rem;
}

.tank-img {
  display: block;
  width: 4rem;
  height: 2.25rem;
  object-fit: contain;
}

.tank-img-empty {
  background: var(--border);
  border-radius: 4px;
  opacity: 0.5;
}

.tank-name {
  font-weight: 600;
  white-space: nowrap;
}

.damage {
  font-weight: 700;
}

.date {
  white-space: nowrap;
}

.event {
  min-width: 8rem;
}
</style>
