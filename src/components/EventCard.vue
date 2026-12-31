<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import EventCountdown from '@/components/EventCountdown.vue'
import EventJoin from '@/components/EventJoin.vue'
import PlayerLink from '@/components/PlayerLink.vue'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime, formatNumber, formatTankType, formatTier } from '@/utils/format'

const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/events').Event>} */
  event: { type: Object, required: true },
})

defineEmits(['joined'])

const auth = useAuthStore()

const top = computed(() => props.event.top3 ?? [])
const mine = computed(() => props.event.my_result ?? null)
/** Wynik z podium jest tam podświetlony, więc nie powtarzamy go obok. */
const mineInTop = computed(
  () => !!mine.value && top.value.some((row) => row.profile_id === mine.value.profile_id),
)
</script>

<template>
  <article class="event" :class="{ running: !event.is_finished }">
    <div class="about">
      <h2>
        <RouterLink class="title-link" :to="{ name: 'event-detail', params: { id: event.id } }">
          {{ event.title }}
        </RouterLink>
      </h2>
      <p>
        {{
          $t('eventCard.summary', {
            tier: formatTier(event.tank_tier),
            type: formatTankType(event.tank_type).toLowerCase(),
          })
        }}
      </p>
      <p class="muted">
        {{ formatDateTime(event.start_date) }} – {{ formatDateTime(event.end_date) }}<br />
        {{ $t('eventCard.players', { count: event.participants_count ?? 0 }) }}
      </p>
      <template v-if="!event.is_finished">
        <EventCountdown class="countdown" :event="event" />
        <EventJoin class="join" :event="event" :participating="!!mine" @joined="$emit('joined')" />
      </template>
    </div>

    <ol v-if="top.length" class="top" :aria-label="$t('eventCard.top3')">
      <li
        v-for="(row, index) in top"
        :key="row.profile_id"
        :class="{ me: row.profile_id === mine?.profile_id }"
      >
        <span class="place">{{ row.place ?? index + 1 }}</span>
        <span class="who">
          <PlayerLink
            class="nick"
            :profile-id="row.profile_id"
            :nickname="row.nickname"
            :console-type="row.console"
            colored
          />
          <strong>{{ formatNumber(row.best_damage) }}</strong>
          <span class="muted tank">{{ row.best_tank?.name ?? '—' }}</span>
        </span>
      </li>
    </ol>
    <p v-else class="muted">{{ $t('eventCard.noResults') }}</p>

    <div v-if="mine && !mineInTop" class="mine">
      <span class="muted">{{ $t('eventCard.yourResult') }}</span>
      <p>
        <strong>{{ mine.place ?? '—' }}</strong>
        <span v-if="mine.place" class="muted">
          {{ $t('common.ofTotal', { total: event.participants_count ?? 0 }) }}
        </span>
      </p>
      <p>
        {{ formatNumber(mine.best_damage)
        }}<template v-if="mine.best_tank">, {{ mine.best_tank.name }}</template>
      </p>
    </div>
    <p v-else-if="!mine && auth.isActive" class="mine muted">
      {{
        event.is_finished
          ? $t('eventDetail.notParticipatedFinished')
          : $t('eventDetail.notParticipatedRunning')
      }}
    </p>
  </article>
</template>

<style scoped>
.event {
  position: relative;
  display: grid;
  gap: 1.1rem 2rem;
  align-items: start;
  padding-block: 1.5rem;
  border-bottom: 1px solid var(--border);
}

.event p {
  margin: 0;
}

.running {
  padding: 1.5rem;
  background: var(--surface-olive);
  border: 1px solid var(--border-olive);
}

h2 {
  margin: 0 0 0.35rem;
  overflow-wrap: anywhere;
}

.title-link {
  text-decoration: none;
}

/* Cały wiersz jest klikalny, a link pozostaje jednym punktem dla klawiatury. */
.title-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

.about > p + p {
  margin-top: 0.35rem;
}

.countdown {
  margin-top: 0.6rem;
}

/* Ponad nakładką klikalnego wiersza. */
.join {
  position: relative;
  z-index: 1;
  width: fit-content;
  margin-top: 0.9rem;
}

.top {
  display: grid;
  gap: 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.top li {
  display: flex;
  gap: 0.75rem;
  min-width: 0;
}

.top .me {
  background: var(--highlight);
  outline: 0.6rem solid var(--highlight);
}

.running .top .me {
  background: #3a3f2e;
  outline-color: #3a3f2e;
}

.place {
  min-width: 1.4rem;
  font-family: var(--font-display);
  font-size: 2.75rem;
  font-weight: 800;
  line-height: 0.9;
  color: var(--text-muted);
}

.who {
  flex: 1;
  min-width: 0;
}

.nick {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.who strong {
  display: block;
  margin-top: 0.4rem;
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.top li:first-child .place,
.top li:first-child strong {
  color: var(--accent);
}

.mine strong {
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 800;
  line-height: 1.1;
}

.mine strong + .muted {
  margin-left: 0.35rem;
}

@media (min-width: 40.01rem) {
  .top {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 64rem) {
  .event {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 2.1fr) 11rem;
  }

  .mine {
    padding-left: 1.25rem;
    border-left: 1px solid #474a41;
  }
}

@media (max-width: 40rem) {
  .top li {
    align-items: flex-start;
  }

  .place {
    font-size: 2rem;
  }

  .who {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 0.75rem;
  }

  .who strong {
    margin: 0;
    font-size: 1.5rem;
  }

  .tank {
    grid-column: 1 / -1;
  }
}
</style>
