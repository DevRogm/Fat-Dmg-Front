<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import PlayerLink from '@/components/PlayerLink.vue'
import TankBadge from '@/components/TankBadge.vue'
import { formatNumber } from '@/utils/format'

const { t } = useI18n({ useScope: 'global' })
const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/events').LeaderboardRow[]>} */
  rows: { type: Array, default: () => [] },
  /** Id profilu zalogowanego gracza – jego wiersz jest wyróżniony. */
  highlightProfileId: { type: Number, default: null },
  /** Ile wierszy pokazać (Top N, bez stron); null = wszystkie. Ignorowane z pageSize. */
  limit: { type: Number, default: 20 },
  /** Gdy ustawione: tabela jest dzielona na strony po tyle wierszy. */
  pageSize: { type: Number, default: null },
  /** Domyślnie: „Tabela wyników” (z tłumaczeń). */
  title: { type: String, default: '' },
  /** Dopełnia ostatnią stronę pustymi wierszami, żeby tabela miała stałą wysokość. */
  padRows: { type: Boolean, default: false },
})

const page = ref(1)

const paged = computed(() => props.pageSize != null)
const pageCount = computed(() =>
  paged.value ? Math.max(1, Math.ceil(props.rows.length / props.pageSize)) : 1,
)
// Numer pierwszego wiersza na bieżącej stronie (0-based) – do liczenia miejsc.
const offset = computed(() => (paged.value ? (page.value - 1) * props.pageSize : 0))

const visibleRows = computed(() => {
  if (paged.value) return props.rows.slice(offset.value, offset.value + props.pageSize)
  return props.limit == null ? props.rows : props.rows.slice(0, props.limit)
})
const truncated = computed(
  () => !paged.value && props.limit != null && props.rows.length > props.limit,
)
const fillerCount = computed(() =>
  props.padRows && paged.value ? Math.max(0, props.pageSize - visibleRows.value.length) : 0,
)
const rangeEnd = computed(() => Math.min(offset.value + props.pageSize, props.rows.length))

// Dane odświeżają się w tle (może ubyć uczestników) – nie zostajemy za ostatnią stroną.
watch(pageCount, (count) => {
  if (page.value > count) page.value = count
})

const caption = computed(() => {
  const title = props.title || t('leaderboard.title')
  if (paged.value) {
    return t('leaderboard.captionPaged', { title, page: page.value, count: pageCount.value })
  }
  return props.limit == null ? title : t('leaderboard.captionTop', { limit: props.limit })
})
</script>

<template>
  <section class="panel board">
    <div class="head">
      <h2>{{ title || $t('leaderboard.title') }}</h2>
      <ul class="legend" :aria-label="$t('leaderboard.legend')">
        <li><span class="swatch xbox" aria-hidden="true" /> Xbox</li>
        <li><span class="swatch playstation" aria-hidden="true" /> PlayStation</li>
      </ul>
    </div>

    <p v-if="rows.length === 0" class="muted">{{ $t('leaderboard.empty') }}</p>

    <template v-else>
      <div class="table-wrap">
        <table class="table">
          <caption class="sr-only">
            {{
              caption
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col" class="num col-place">#</th>
              <th scope="col" class="col-player">{{ $t('common.player') }}</th>
              <th scope="col" class="num col-damage">Damage</th>
              <th scope="col" class="col-tank">{{ $t('common.tank') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in visibleRows"
              :key="row.profile_id"
              :class="{ me: row.profile_id === highlightProfileId }"
            >
              <td class="num place">
                {{ row.best_damage == null ? '—' : (row.place ?? offset + index + 1) }}
              </td>
              <td class="nickname">
                <PlayerLink
                  :profile-id="row.profile_id"
                  :nickname="row.nickname"
                  :console-type="row.console"
                  colored
                />
              </td>
              <td class="num damage">{{ formatNumber(row.best_damage) }}</td>
              <td class="tank-cell"><TankBadge :tank="row.best_tank" /></td>
            </tr>
            <tr v-for="n in fillerCount" :key="`filler-${n}`" class="filler" aria-hidden="true">
              <td colspan="4"></td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="truncated" class="muted more">
        {{ $t('leaderboard.shown', { limit, total: rows.length }) }}
      </p>

      <nav v-if="paged && pageCount > 1" class="pager" :aria-label="$t('leaderboard.pages')">
        <p class="muted" aria-live="polite">
          {{ $t('leaderboard.range', { from: offset + 1, to: rangeEnd, total: rows.length }) }}
        </p>
        <div class="pager-buttons">
          <button
            class="btn btn-secondary btn-small"
            type="button"
            :disabled="page <= 1"
            @click="page--"
          >
            ← {{ $t('leaderboard.prev') }}
          </button>
          <span class="muted">{{ $t('common.pageOf', { page, count: pageCount }) }}</span>
          <button
            class="btn btn-secondary btn-small"
            type="button"
            :disabled="page >= pageCount"
            @click="page++"
          >
            {{ $t('leaderboard.next') }} →
          </button>
        </div>
      </nav>
    </template>
  </section>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  margin-bottom: 0.75rem;
}

.head h2 {
  margin: 0;
}

/* Legenda: te same kolory co podkreślenie nicku (PlayerName). */
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  margin: 0;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--text-muted);
  list-style: none;
}

.legend li {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.swatch {
  display: inline-block;
  width: 1.25rem;
  height: 0.2rem;
  border-radius: 1px;
}

.swatch.xbox {
  background: var(--console-xbox);
}

.swatch.playstation {
  background: var(--console-playstation);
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
  padding: 0.4rem 0.5rem;
  text-align: left;
  border-bottom: 1px solid var(--border);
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

/* Każdy wiersz ma dokładnie tę samą wysokość – z wynikiem (zdjęcie czołgu) i bez.
   Wysokość zadajemy komórce, a zawartość jest niższa od niej (czołg 1.75rem). */
.table tbody td {
  height: 2.75rem;
  padding-block: 0;
}

/* Czołg jako blok (a nie inline-flex): inaczej o wysokości wiersza decydowałaby linia
   tekstu z odstępem pod linią bazową i wiersz z czołgiem byłby wyższy niż bez. */
.tank-cell :deep(.tank) {
  display: flex;
}

.col-place {
  width: 3rem;
}

.col-damage {
  width: 6.5rem;
}

.col-player {
  width: 38%;
}

.col-tank {
  width: 62%;
}

/* max-width: 0 + overflow pozwala uciąć zbyt długi tekst wielokropkiem zamiast
   rozpychać wiersz. */
.nickname,
.tank-cell {
  max-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.place {
  color: var(--text-muted);
}

.nickname {
  font-weight: 600;
}

.damage {
  font-weight: 700;
}

.me {
  background: color-mix(in srgb, var(--accent) 14%, transparent);
}

.more {
  margin: 0.75rem 0 0;
}

.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding-top: 0.75rem;
  margin-top: auto;
}

.pager p {
  margin: 0;
}

.pager-buttons {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
