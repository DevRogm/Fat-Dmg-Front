<script setup>
import { RouterLink } from 'vue-router'

import EventCountdown from '@/components/EventCountdown.vue'
import EventJoin from '@/components/EventJoin.vue'
import PageBand from '@/components/PageBand.vue'
import PlayerName from '@/components/PlayerName.vue'
import { formatDateTime, formatTankType, formatTier } from '@/utils/format'

defineProps({
  /** @type {import('vue').PropType<import('@/api/events').Event>} */
  event: { type: Object, required: true },
  participating: { type: Boolean, default: false },
  /** Widok pojedynczego wydarzenia: link powrotny, a daty i opis są w kolumnie obok. */
  detail: { type: Boolean, default: false },
})

defineEmits(['joined'])
</script>

<template>
  <PageBand :title="event.title" tall>
    <template v-if="detail" #before>
      <RouterLink class="back muted" :to="{ name: 'events' }">
        {{ $t('eventDetail.back') }}
      </RouterLink>
    </template>

    <p class="summary">
      {{
        $t('eventCard.summary', {
          tier: formatTier(event.tank_tier),
          type: formatTankType(event.tank_type).toLowerCase(),
        })
      }}
    </p>
    <p v-if="!detail && event.description" class="description">{{ event.description }}</p>

    <div class="row">
      <EventCountdown :event="event" />
      <div v-if="!detail" class="info">
        <span class="muted">
          {{ formatDateTime(event.start_date) }} – {{ formatDateTime(event.end_date) }}
        </span>
        <span>
          {{ $t('eventInfo.organizer') }}
          <PlayerName :nickname="event.author" :console-type="event.author_console" />
        </span>
      </div>
      <EventJoin :event="event" :participating="participating" @joined="$emit('joined')" />
    </div>
  </PageBand>
</template>

<style scoped>
.back {
  display: inline-block;
  margin-bottom: 0.5rem;
}

.summary,
.description {
  max-width: 40rem;
  margin: 0.35rem 0 0;
  color: var(--text-soft);
}

/* Długi opis nie może spychać tabeli wyników w dół; całość jest na stronie wydarzenia. */
.description {
  display: -webkit-box;
  margin-top: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.6rem 2.25rem;
  margin-top: 0.9rem;
}

.info {
  display: flex;
  flex-direction: column;
}

@media (max-width: 74rem) {
  .summary,
  .description {
    max-width: 24rem;
  }
}
</style>
