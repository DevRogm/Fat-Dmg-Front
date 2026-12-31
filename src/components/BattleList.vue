<script setup>
import PlayerLink from '@/components/PlayerLink.vue'
import { formatDateTime, formatNumber } from '@/utils/format'

defineProps({
  /** @type {import('vue').PropType<import('@/api/events').Battle[]>} */
  battles: { type: Array, default: () => [] },
  /** Pokazuj nick gracza (dla bitew innych graczy). */
  showNickname: { type: Boolean, default: false },
})
</script>

<template>
  <ol v-if="battles.length" class="battles">
    <li
      v-for="(battle, index) in battles"
      :key="`${battle.nickname ?? battle.event_id}-${battle.damage_date}-${index}`"
    >
      <strong class="damage">{{ formatNumber(battle.damage) }}</strong>
      <img v-if="battle.tank?.img" :src="battle.tank.img" alt="" class="photo" loading="lazy" />
      <span v-else class="photo" />
      <div class="what">
        <span>{{ battle.tank?.name ?? '—' }}</span>
        <PlayerLink
          v-if="showNickname"
          class="nick"
          :profile-id="battle.profile_id"
          :nickname="battle.nickname"
          :console-type="battle.console"
        />
        <span v-if="battle.event" class="muted">{{ battle.event }}</span>
      </div>
      <time class="muted" :datetime="battle.damage_date">{{
        formatDateTime(battle.damage_date)
      }}</time>
    </li>
  </ol>
  <p v-else class="muted empty">{{ $t('common.none') }}</p>
</template>

<style scoped>
.battles {
  margin: 0;
  padding: 0;
  list-style: none;
}

.battles li {
  display: grid;
  grid-template-columns: 4rem 4rem minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--border-soft);
}

.damage {
  font-size: 1.1875rem;
  font-variant-numeric: tabular-nums;
}

.photo {
  width: 4rem;
  height: 2.25rem;
  object-fit: contain;
}

.what {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  line-height: 1.3;
}

.nick {
  max-width: 100%;
  overflow: hidden;
  font-size: 0.9375rem;
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

time {
  max-width: 6.5rem;
  line-height: 1.3;
  text-align: right;
}

.empty {
  margin: 0;
}
</style>
