<script setup>
import { RouterLink } from 'vue-router'

import TankBadge from '@/components/TankBadge.vue'
import { formatNumber } from '@/utils/format'

defineProps({
  /** 'guest' | 'inactive' | 'active' */
  status: { type: String, required: true },
  /** Mój wiersz z tabeli aktualnego eventu albo null, jeśli nie dołączyłem. */
  row: { type: Object, default: null },
  /** Moje miejsce w tabeli (1-based) albo null, gdy brak wyniku. */
  position: { type: Number, default: null },
  participants: { type: Number, default: 0 },
})
</script>

<template>
  <section class="panel">
    <h2>{{ $t('eventDetail.yourResult') }}</h2>

    <i18n-t
      v-if="status === 'guest'"
      keypath="myScore.loginToSee"
      scope="global"
      tag="p"
      class="muted"
    >
      <template #link>
        <RouterLink :to="{ name: 'login' }">{{ $t('common.logIn') }}</RouterLink>
      </template>
    </i18n-t>

    <p v-else-if="status === 'inactive'" class="muted">
      {{ $t('myScore.inactive') }}
      <RouterLink :to="{ name: 'activate' }">{{ $t('myScore.goActivate') }}</RouterLink>
    </p>

    <p v-else-if="!row" class="muted">{{ $t('myScore.notJoined') }}</p>

    <!-- Dołączył, ale jeszcze bez wyniku: samo „Brak”, bez miejsca i najlepszego wyniku. -->
    <p v-else-if="row.best_damage == null" class="muted">{{ $t('common.none') }}</p>

    <template v-else>
      <div class="current">
        <p class="position">
          {{ $t('common.place') }} <strong>{{ position ? `#${position}` : '—' }}</strong>
          <span v-if="position" class="muted">
            {{ $t('common.ofTotal', { total: participants }) }}
          </span>
        </p>
        <p class="best">
          <span class="muted">{{ $t('myScore.bestInEvent') }}</span>
          <strong>{{ formatNumber(row.best_damage) }}</strong>
        </p>
        <TankBadge v-if="row.best_tank" :tank="row.best_tank" />
      </div>
    </template>
  </section>
</template>

<style scoped>
.current {
  padding: 0.75rem 1rem;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.current p {
  margin: 0 0 0.25rem;
}

.position strong {
  font-size: 1.5rem;
}

.best {
  display: flex;
  flex-direction: column;
}

.best strong {
  font-size: 1.25rem;
  font-variant-numeric: tabular-nums;
}
</style>
