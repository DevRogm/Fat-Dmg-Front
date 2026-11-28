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
    <h2>Twój wynik</h2>

    <p v-if="status === 'guest'" class="muted">
      <RouterLink :to="{ name: 'login' }">Zaloguj się</RouterLink>, aby zobaczyć swoje wyniki.
    </p>

    <p v-else-if="status === 'inactive'" class="muted">
      Aktywuj profil, aby brać udział w eventach i zbierać wyniki.
      <RouterLink :to="{ name: 'activate' }">Przejdź do aktywacji</RouterLink>
    </p>

    <p v-else-if="!row" class="muted">Nie dołączyłeś do wydarzenia.</p>

    <template v-else>
      <div class="current">
        <p class="position">
          Miejsce <strong>{{ position ? `#${position}` : '—' }}</strong>
          <span v-if="position" class="muted"> z {{ participants }}</span>
        </p>
        <p class="best">
          <span class="muted">Najlepszy wynik w evencie</span>
          <strong>{{ row.best_damage == null ? 'Brak' : formatNumber(row.best_damage) }}</strong>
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
