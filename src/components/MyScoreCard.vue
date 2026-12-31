<script setup>
import { RouterLink } from 'vue-router'

import TankBadge from '@/components/TankBadge.vue'
import { formatDateTime, formatNumber } from '@/utils/format'

defineProps({
  /** 'guest' | 'inactive' | 'active' */
  status: { type: String, required: true },
  /** Mój wiersz z tabeli wyników eventu albo null, jeśli nie dołączyłem. */
  row: { type: Object, default: null },
  /** Moje miejsce w tabeli (1-based) albo null, gdy brak wyniku. */
  position: { type: Number, default: null },
  participants: { type: Number, default: 0 },
  /** Ile damage brakuje do trzeciego miejsca; null = nie pokazuj. */
  toPodium: { type: Number, default: null },
  /** Tekst, gdy gracz nie bierze udziału. Domyślnie: „Nie dołączyłeś do wydarzenia”. */
  notJoinedText: { type: String, default: '' },
  /** Cel linku logowania (np. z powrotem do wydarzenia). */
  loginTo: { type: Object, default: () => ({ name: 'login' }) },
})
</script>

<template>
  <section class="result-panel">
    <h2>{{ $t('eventDetail.yourResult') }}</h2>

    <i18n-t v-if="status === 'guest'" keypath="myScore.loginToSee" scope="global" tag="p">
      <template #link>
        <RouterLink :to="loginTo">{{ $t('common.logIn') }}</RouterLink>
      </template>
    </i18n-t>

    <p v-else-if="status === 'inactive'">
      {{ $t('myScore.inactive') }}
      <RouterLink :to="{ name: 'activate' }">{{ $t('myScore.goActivate') }}</RouterLink>
    </p>

    <p v-else-if="!row">{{ notJoinedText || $t('myScore.notJoined') }}</p>

    <!-- Dołączył, ale jeszcze bez wyniku: samo „Brak”, bez miejsca i najlepszego wyniku. -->
    <p v-else-if="row.best_damage == null">{{ $t('common.none') }}</p>

    <dl v-else class="result-grid">
      <div>
        <dt>{{ $t('common.place') }}</dt>
        <dd>
          <strong>{{ position ?? '—' }}</strong>
          <span v-if="position" class="muted">
            {{ $t('common.ofTotal', { total: participants }) }}
          </span>
        </dd>
      </div>
      <div>
        <dt>{{ $t('common.bestResult') }}</dt>
        <dd>
          <strong>{{ formatNumber(row.best_damage) }}</strong>
        </dd>
      </div>
      <div v-if="toPodium">
        <dt>{{ $t('myScore.toPodium') }}</dt>
        <dd>
          <strong>{{ formatNumber(toPodium) }}</strong>
        </dd>
      </div>
      <div v-else-if="row.best_damage_date">
        <dt>{{ $t('eventInfo.battleDate') }}</dt>
        <dd>{{ formatDateTime(row.best_damage_date) }}</dd>
      </div>
      <div v-if="row.best_tank">
        <dt>{{ $t('common.tank') }}</dt>
        <dd><TankBadge :tank="row.best_tank" /></dd>
      </div>
    </dl>
  </section>
</template>
