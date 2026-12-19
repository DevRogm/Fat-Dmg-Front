<script setup>
import { computed, ref, watch } from 'vue'

import { RouterLink } from 'vue-router'

import * as profilesApi from '@/api/profiles'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerName from '@/components/PlayerName.vue'
import { formatNumber, formatTier } from '@/utils/format'
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })
const TIERS = Array.from({ length: 10 }, (_, i) => i + 1)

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

/** „(Event, #2)” – miejsce znamy dopiero po zakończeniu eventu, w trwającym pokazujemy „trwa”. */
function eventSuffix(row) {
  if (!row.is_finished) return `, ${t('compare.ongoing')}`
  return row.place != null ? `, #${row.place}` : ''
}

/** Pełny tekst do dymku (gdy nazwa eventu zostanie przycięta wielokropkiem). */
function eventLabel(row) {
  const parts = [row.event]
  if (!row.is_finished) parts.push(t('compare.ongoing'))
  else if (row.place != null) parts.push(`#${row.place}`)
  return `(${parts.join(', ')})`
}

/** Zwycięzca wiersza: 'left' | 'right' | null (remis albo brak danych po obu stronach). */
function pick(l, r, lowerIsBetter = false) {
  if (l == null && r == null) return null
  if (l == null) return 'right'
  if (r == null) return 'left'
  if (l === r) return null
  return l < r === lowerIsBetter ? 'left' : 'right'
}

const summaryRows = computed(() => {
  const a = mySummary.value
  const b = theirSummary.value
  if (!a || !b) return []
  const place = (v) => (v ? `#${v}` : '—')
  return [
    {
      key: 'avg',
      label: t('compare.avgDamage'),
      l: formatNumber(a.average_damage),
      r: formatNumber(b.average_damage),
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
  ]
})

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

const score = computed(() => ({
  left: rows.value.filter((r) => r.winner === 'left').length,
  right: rows.value.filter((r) => r.winner === 'right').length,
}))
</script>

<template>
  <section class="panel compare">
    <h2>{{ $t('compare.title') }}</h2>

    <p v-if="loading" class="muted">{{ $t('common.loading') }}</p>
    <p v-else-if="error" class="alert" role="alert">
      {{ $t('compare.loadFailed', { error }) }}
      <button class="btn btn-secondary btn-small" type="button" @click="load">
        {{ $t('common.retry') }}
      </button>
    </p>

    <div v-else class="table-wrap">
      <table class="table">
        <colgroup>
          <col class="c-tank" />
          <col class="c-dmg" />
          <col class="c-mid" />
          <col class="c-dmg" />
          <col class="c-tank" />
        </colgroup>
        <caption class="sr-only">
          {{
            $t('compare.caption', { me: me.nickname, other: other.nickname })
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col" class="side left" colspan="2">
              <span class="who">
                <PlayerAvatar :src="me.avatar" :nickname="me.nickname" :size="1.75" />
                <PlayerName :nickname="me.nickname" :console-type="me.console" colored />
              </span>
            </th>
            <td class="mid-empty" />
            <th scope="col" class="side right" colspan="2">
              <span class="who">
                <PlayerAvatar :src="other.avatar" :nickname="other.nickname" :size="1.75" />
                <PlayerName :nickname="other.nickname" :console-type="other.console" colored />
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in summaryRows" :key="row.key" class="summary-row">
            <td class="dmg left" colspan="2" :class="{ win: row.winner === 'left' }">
              {{ row.l }}
            </td>
            <th scope="row" class="tier-col label">{{ row.label }}</th>
            <td class="dmg right" colspan="2" :class="{ win: row.winner === 'right' }">
              {{ row.r }}
            </td>
          </tr>
          <tr class="tier-head">
            <td colspan="2" />
            <th scope="col" class="tier-col">{{ $t('compare.tier') }}</th>
            <td colspan="2" />
          </tr>
          <tr v-for="row in rows" :key="row.tier">
            <td class="tank left" :class="{ win: row.winner === 'left' }">
              <div v-if="row.left" class="tank-cell">
                <img v-if="row.left.tank.img" :src="row.left.tank.img" alt="" class="tank-img" />
                <span class="tank-name" :title="row.left.tank.name">{{ row.left.tank.name }}</span>
              </div>
            </td>
            <td class="dmg left" :class="{ win: row.winner === 'left' }">
              <div class="dmg-cell">
                <span v-if="row.left" class="ev" :title="eventLabel(row.left)"
                  >(<RouterLink :to="{ name: 'event-detail', params: { id: row.left.event_id } }">{{
                    row.left.event
                  }}</RouterLink
                  >{{ eventSuffix(row.left) }})</span
                >
                <span class="dmg-num">{{ row.left ? formatNumber(row.left.damage) : '—' }}</span>
              </div>
            </td>
            <th scope="row" class="tier-col">{{ formatTier(row.tier) }}</th>
            <td class="dmg right" :class="{ win: row.winner === 'right' }">
              <div class="dmg-cell">
                <span class="dmg-num">{{ row.right ? formatNumber(row.right.damage) : '—' }}</span>
                <span v-if="row.right" class="ev" :title="eventLabel(row.right)"
                  >(<RouterLink
                    :to="{ name: 'event-detail', params: { id: row.right.event_id } }"
                    >{{ row.right.event }}</RouterLink
                  >{{ eventSuffix(row.right) }})</span
                >
              </div>
            </td>
            <td class="tank right" :class="{ win: row.winner === 'right' }">
              <div v-if="row.right" class="tank-cell right-cell">
                <span class="tank-name" :title="row.right.tank.name">{{
                  row.right.tank.name
                }}</span>
                <img v-if="row.right.tank.img" :src="row.right.tank.img" alt="" class="tank-img" />
              </div>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td class="left foot" colspan="2">{{ score.left }}</td>
            <th scope="row" class="tier-col">{{ $t('compare.tiersWon') }}</th>
            <td class="right foot" colspan="2">{{ score.right }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    <p class="muted note">{{ $t('compare.note') }}</p>
  </section>
</template>

<style scoped>
/* Stałe, symetryczne kolumny: środkowa (tiery) leży dokładnie na środku tabeli. */
.table {
  min-width: 54rem;
  table-layout: fixed;
}

.c-tank {
  width: 22%;
}

.c-dmg {
  width: 20.5%;
}

.c-mid {
  width: 15%;
}

.dmg-cell {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

.dmg.left .dmg-cell {
  justify-content: flex-end;
}

.dmg-num {
  flex: none;
}

/* Event i miejsce w nawiasie – przycinane wielokropkiem, pełny tekst w dymku. */
.ev {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ev a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
  text-underline-offset: 2px;
}

.ev a:hover,
.ev a:focus-visible {
  color: var(--accent);
  text-decoration-color: currentColor;
}

.mid-empty {
  border-bottom: 1px solid var(--border);
}

.tier-head td,
.tier-head th {
  padding-block: 0.4rem 0.25rem;
  border-bottom: 0;
}

.tank-cell {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

.right-cell {
  justify-content: flex-end;
}

/* Za długa nazwa czołgu kończy się wielokropkiem (pełna w dymku po najechaniu). */
.tank-name {
  flex: 0 1 auto;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Liczby przy środkowej kolumnie – układ lustrzany. */
.dmg.left {
  text-align: right;
}

.dmg.right {
  text-align: left;
}

.compare h2 {
  margin-bottom: 0.5rem;
}

.summary-row .dmg {
  font-size: 1.05rem;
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
  padding: 0.35rem 0.6rem;
  vertical-align: middle;
  border-bottom: 1px solid var(--border);
}

.side {
  font-size: 1.05rem;
}

.who {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.left {
  text-align: left;
}

.right {
  text-align: right;
}

.tier-col {
  width: 5rem;
  text-align: center;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: color-mix(in srgb, var(--border) 35%, transparent);
}

tbody .tier-col {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text);
}

.tank {
  overflow: hidden;
  white-space: nowrap;
}

.tank-img {
  width: 3.5rem;
  height: 2rem;
  object-fit: contain;
  vertical-align: middle;
}

.tank-name {
  color: var(--text-muted);
}

.dmg {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.win {
  background: color-mix(in srgb, #1a7f37 14%, transparent);
}

.win.dmg {
  color: #1a7f37;
}

@media (prefers-color-scheme: dark) {
  .win.dmg {
    color: #56d364;
  }
}

.label {
  padding-inline: 0.3rem;
  overflow-wrap: anywhere;
  font-size: 0.75rem !important;
  font-weight: 600 !important;
  color: var(--text-muted) !important;
}

.spacer td {
  padding: 0.4rem;
  border-bottom: 0;
}

.foot.left {
  text-align: right;
}

.foot.right {
  text-align: left;
}

.foot {
  font-size: 1.25rem;
  font-weight: 700;
  border-bottom: 0;
}

tfoot .tier-col {
  border-bottom: 0;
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
</style>
