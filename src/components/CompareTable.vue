<script setup>
import { computed, ref, watch } from 'vue'

import { RouterLink } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import PlayerName from '@/components/PlayerName.vue'
import { formatNumber, formatTier } from '@/utils/format'
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })
/** Eventy są rozgrywane na tierach IV–X. */
const TIERS = [4, 5, 6, 7, 8, 9, 10]

const props = defineProps({
  /** Zalogowany gracz – lewa strona. @type {import('vue').PropType<import('@/api/profiles').Profile>} */
  me: { type: Object, required: true },
  /** Wyszukany gracz – prawa strona. @type {import('vue').PropType<import('@/api/profiles').Profile>} */
  other: { type: Object, required: true },
})

const loading = ref(false)
const error = ref('')
/** @type {import('vue').Ref<Record<number, import('@/api/profiles').TierBest>>} */
const mine = ref({})
const theirs = ref({})
/** @type {import('vue').Ref<import('@/api/profiles').ProfileStatsSummary|null>} */
const mySummary = ref(null)
const theirSummary = ref(null)

const byTier = (list) => Object.fromEntries(list.map((row) => [row.tier, row]))

let requestId = 0
async function load() {
  const current = ++requestId
  loading.value = true
  error.value = ''
  try {
    const [a, b, sa, sb] = await Promise.all([
      profilesApi.getTierBests(props.me.id),
      profilesApi.getTierBests(props.other.id),
      profilesApi.getProfileStats(props.me.id),
      profilesApi.getProfileStats(props.other.id),
    ])
    if (current !== requestId) return
    mine.value = byTier(a)
    theirs.value = byTier(b)
    mySummary.value = sa.summary
    theirSummary.value = sb.summary
  } catch (e) {
    if (current !== requestId) return
    error.value = e.message
  } finally {
    if (current === requestId) loading.value = false
  }
}

watch(() => [props.me.id, props.other.id], load, { immediate: true })

/** Miejsce znamy dopiero po zakończeniu eventu, w trwającym pokazujemy „trwa”. */
function eventSuffix(row) {
  if (!row.is_finished) return `, ${t('compare.ongoing')}`
  return row.place != null ? `, ${t('compare.place', { place: row.place })}` : ''
}

/** Zwycięzca wiersza: 'left' | 'right' | null (remis albo brak danych po obu stronach). */
function pick(l, r, lowerIsBetter = false) {
  if (l == null && r == null) return null
  if (l == null) return 'right'
  if (r == null) return 'left'
  if (l === r) return null
  return l < r === lowerIsBetter ? 'left' : 'right'
}

const rows = computed(() =>
  TIERS.map((tier) => {
    const left = mine.value[tier] ?? null
    const right = theirs.value[tier] ?? null
    const l = left?.damage ?? null
    const r = right?.damage ?? null
    let winner = null
    if (l !== null && (r === null || l > r)) winner = 'left'
    else if (r !== null && (l === null || r > l)) winner = 'right'
    return { tier, left, right, winner }
  }),
)

const summaryRows = computed(() => {
  const a = mySummary.value
  const b = theirSummary.value
  if (!a || !b) return []
  const place = (v) => v || '-'
  const won = (side) => rows.value.filter((row) => row.winner === side).length
  return [
    {
      key: 'avg',
      label: t('compare.avgDamage'),
      l: a.average_damage == null ? '-' : formatNumber(a.average_damage),
      r: b.average_damage == null ? '-' : formatNumber(b.average_damage),
      winner: pick(a.average_damage, b.average_damage),
    },
    {
      key: 'battles',
      label: t('compare.battles'),
      l: formatNumber(a.battles_count),
      r: formatNumber(b.battles_count),
      winner: pick(a.battles_count, b.battles_count),
    },
    {
      key: 'events',
      label: t('compare.events'),
      l: formatNumber(a.events_played),
      r: formatNumber(b.events_played),
      winner: pick(a.events_played, b.events_played),
    },
    {
      key: 'place',
      label: t('compare.bestPlace'),
      l: place(a.best_place),
      r: place(b.best_place),
      winner: pick(a.best_place, b.best_place, true),
    },
    {
      key: 'tiers',
      label: t('compare.tiersWon'),
      l: won('left'),
      r: won('right'),
      winner: pick(won('left'), won('right')),
    },
  ]
})
</script>

<template>
  <section class="compare">
    <header class="versus">
      <h3><PlayerName :nickname="me.nickname" :console-type="me.console" /></h3>
      <span class="muted">{{ $t('compare.heading') }}</span>
      <h3><PlayerName :nickname="other.nickname" :console-type="other.console" /></h3>
    </header>

    <p v-if="loading" class="muted">{{ $t('common.loading') }}</p>
    <p v-else-if="error" class="alert" role="alert">
      {{ $t('compare.loadFailed', { error }) }}
      <button class="btn btn-secondary btn-small" type="button" @click="load">
        {{ $t('common.retry') }}
      </button>
    </p>

    <template v-else>
      <table class="summary">
        <caption class="sr-only">
          {{
            $t('compare.heading')
          }}
        </caption>
        <tbody>
          <tr v-for="row in summaryRows" :key="row.key">
            <td :class="{ win: row.winner === 'left' }">{{ row.l }}</td>
            <th scope="row">{{ row.label }}</th>
            <td :class="{ win: row.winner === 'right' }">{{ row.r }}</td>
          </tr>
        </tbody>
      </table>

      <table class="table tiers">
        <caption class="sr-only">
          {{
            $t('compare.caption', { me: me.nickname, other: other.nickname })
          }}
        </caption>
        <colgroup>
          <col />
          <col class="c-dmg" />
          <col class="c-tier" />
          <col class="c-dmg" />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">{{ $t('common.tank') }}</th>
            <th scope="col" class="num">Damage</th>
            <th scope="col" class="center">{{ $t('compare.tier') }}</th>
            <th scope="col">Damage</th>
            <th scope="col" class="num">{{ $t('common.tank') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.tier">
            <td class="tank">
              <div v-if="row.left" class="tank-cell">
                <img v-if="row.left.tank.img" :src="row.left.tank.img" alt="" loading="lazy" />
                <div>
                  {{ row.left.tank.name }}
                  <span class="event">
                    <RouterLink :to="{ name: 'event-detail', params: { id: row.left.event_id } }">{{
                      row.left.event
                    }}</RouterLink
                    >{{ eventSuffix(row.left) }}
                  </span>
                </div>
              </div>
            </td>
            <td class="dmg" :class="{ win: row.winner === 'left' }">
              {{ row.left ? formatNumber(row.left.damage) : '-' }}
            </td>
            <th scope="row">{{ formatTier(row.tier) }}</th>
            <td class="dmg" :class="{ win: row.winner === 'right' }">
              {{ row.right ? formatNumber(row.right.damage) : '-' }}
            </td>
            <td class="tank">
              <div v-if="row.right" class="tank-cell">
                <img v-if="row.right.tank.img" :src="row.right.tank.img" alt="" loading="lazy" />
                <div>
                  {{ row.right.tank.name }}
                  <span class="event">
                    <RouterLink
                      :to="{ name: 'event-detail', params: { id: row.right.event_id } }"
                      >{{ row.right.event }}</RouterLink
                    >{{ eventSuffix(row.right) }}
                  </span>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="muted note">{{ $t('compare.note') }}</p>
    </template>
  </section>
</template>

<style scoped>
.compare {
  padding: 1.25rem 1.5rem;
  background: var(--surface);
  border: 1px solid var(--border);
}

.versus {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 1.25rem;
  align-items: center;
}

.versus h3 {
  margin: 0;
  font-size: 2.125rem;
  text-align: right;
  overflow-wrap: anywhere;
}

.versus h3:last-child {
  text-align: left;
}

.summary {
  width: 100%;
  max-width: 35rem;
  margin: 0.9rem auto 1.1rem;
  table-layout: fixed;
  border-collapse: collapse;
}

.summary th,
.summary td {
  padding: 0.3rem 0;
}

.summary th {
  width: 11.25rem;
  font-size: 1rem;
  font-weight: 400;
  color: var(--text-muted);
}

.summary td {
  font-size: 1.25rem;
  font-weight: 700;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.summary td:last-child {
  text-align: left;
}

/* Stałe, symetryczne kolumny: tier leży dokładnie na środku tabeli. */
.tiers {
  table-layout: fixed;
}

.c-dmg {
  width: 7.5rem;
}

.c-tier {
  width: 5.25rem;
}

.tiers th.center {
  text-align: center;
}

.tiers thead th:first-child,
.tiers td:first-child {
  padding-left: 0;
}

.tiers thead th:last-child,
.tiers td:last-child {
  padding-right: 0;
}

.tiers tbody td {
  height: 4.125rem;
}

.tiers tbody tr:last-child > * {
  border-bottom: 0;
}

.tiers tbody th {
  padding-inline: 0;
  font-family: var(--font-display);
  font-size: 1.625rem;
  font-weight: 800;
  line-height: 1;
  text-align: center;
  color: var(--text);
  background: var(--surface-olive);
  border-color: var(--border-olive);
}

.tiers .dmg {
  font-family: var(--font-display);
  font-size: 1.875rem;
  font-weight: 800;
  line-height: 1;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.tiers th + .dmg {
  text-align: left;
}

.summary .win,
.tiers .win {
  color: var(--accent);
}

.tank-cell {
  display: flex;
  align-items: center;
  gap: 1rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.tank-cell img {
  flex: none;
  width: 6rem;
  height: 3.375rem;
  object-fit: contain;
}

.tank:last-child .tank-cell {
  flex-direction: row-reverse;
  text-align: right;
}

/* Czołgi patrzą na siebie. */
.tank:last-child img {
  transform: scaleX(-1);
}

.event {
  display: block;
  font-size: 0.9375rem;
  color: var(--text-muted);
}

.note {
  margin: 0.75rem 0 0;
}

.alert {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

@media (max-width: 48rem) {
  .compare {
    padding: 1rem 0.75rem;
  }

  .versus {
    gap: 1.5rem;
  }

  .versus h3 {
    font-size: 1.5rem;
  }

  .versus .muted {
    display: none;
  }

  .versus {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary th {
    width: 8.75rem;
  }

  .tiers th,
  .tiers td {
    padding-inline: 0.25rem;
  }

  .tiers thead th {
    font-size: 0.8125rem;
  }

  .c-dmg {
    width: 4.25rem;
  }

  .c-tier {
    width: 2.75rem;
  }

  .tiers tbody th {
    font-size: 1.375rem;
  }

  .tiers .dmg {
    font-size: 1.4375rem;
  }

  .tank-cell,
  .tank:last-child .tank-cell {
    flex-direction: column;
    gap: 0.1rem;
    align-items: flex-start;
    padding-block: 0.4rem;
    font-size: 0.875rem;
  }

  .tank:last-child .tank-cell {
    align-items: flex-end;
  }

  .tank-cell img {
    width: 4rem;
    height: 2.25rem;
  }

  .event {
    font-size: 0.8125rem;
    line-height: 1.2;
  }
}
</style>
