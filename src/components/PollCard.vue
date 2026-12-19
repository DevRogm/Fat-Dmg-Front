<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import * as pollsApi from '@/api/polls'
import { useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'
import {
  formatDateTime,
  formatDuration,
  formatNumber,
  formatTankType,
  formatTier,
  TANK_TYPE_OPTIONS,
  TIER_OPTIONS,
} from '@/utils/format'

const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/polls').Poll>} */
  poll: { type: Object, required: true },
})

/** `voted` niesie zaktualizowaną sondę, `expired` mówi, że czas sondy minął (rodzic ją odświeża). */
const emit = defineEmits(['voted', 'expired'])

const auth = useAuthStore()
const now = useNow(1000)

const tier = ref('')
const type = ref('')
const voting = ref(false)
const error = ref('')

const end = computed(() => new Date(props.poll.end_date).getTime())
const remaining = computed(() => formatDuration(end.value - now.value))

watch(
  () => now.value >= end.value,
  (over) => {
    if (over) emit('expired')
  },
)

const maxVotes = computed(() => Math.max(1, ...props.poll.results.map((r) => r.votes)))
const canSubmit = computed(() => !!tier.value && !!type.value && !voting.value)

const isMine = (row) =>
  props.poll.my_vote?.tank_type === row.tank_type && props.poll.my_vote?.tank_tier === row.tank_tier

const label = (row) => `${formatTankType(row.tank_type)} · Tier ${formatTier(row.tank_tier)}`
const percent = (votes) =>
  props.poll.voters_count ? Math.round((votes / props.poll.voters_count) * 100) : 0

async function submit() {
  if (!canSubmit.value) return
  error.value = ''
  voting.value = true
  try {
    const updated = await pollsApi.votePoll(props.poll.id, {
      tank_type: type.value,
      tank_tier: Number(tier.value),
    })
    emit('voted', updated)
  } catch (e) {
    error.value = e.fieldErrors?.tank_type ?? e.fieldErrors?.tank_tier ?? e.message
  } finally {
    voting.value = false
  }
}
</script>

<template>
  <section class="panel poll" :aria-label="$t('poll.title')">
    <h2>{{ $t('poll.title') }}</h2>
    <h3 class="poll-title">{{ poll.title }}</h3>

    <div class="countdown" role="timer">
      <span class="countdown-label">{{ $t('poll.untilEnd') }}</span>
      <span class="countdown-value">{{ remaining }}</span>
      <span class="countdown-label">{{ $t('poll.endsAt', { date: formatDateTime(poll.end_date) }) }}</span>
    </div>

    <p class="muted turnout">
      {{
        $t('poll.turnout', {
          voters: formatNumber(poll.voters_count),
          registered: formatNumber(poll.registered_players),
        })
      }}
    </p>

    <h4 class="results-title">{{ $t('poll.results') }}</h4>
    <p v-if="poll.results.length === 0" class="muted">{{ $t('poll.noVotes') }}</p>
    <ul v-else class="results">
      <li
        v-for="row in poll.results"
        :key="`${row.tank_type}-${row.tank_tier}`"
        class="result"
        :class="{ mine: isMine(row) }"
      >
        <div class="result-head">
          <span class="result-name">
            {{ label(row) }}
            <span v-if="isMine(row)" class="mine-badge">{{ $t('poll.yourVote') }}</span>
          </span>
          <span class="result-votes">
            {{ $t('poll.votes', { count: row.votes }) }}
            <span class="muted">({{ percent(row.votes) }}%)</span>
          </span>
        </div>
        <div class="bar" aria-hidden="true">
          <div class="bar-fill" :style="{ width: `${(row.votes / maxVotes) * 100}%` }" />
        </div>
      </li>
    </ul>

    <p v-if="poll.has_voted" class="voted" role="status">
      {{
        $t('poll.voted', {
          type: formatTankType(poll.my_vote.tank_type).toLowerCase(),
          tier: formatTier(poll.my_vote.tank_tier),
        })
      }}
    </p>

    <form v-else-if="poll.can_vote" class="vote-form" @submit.prevent="submit">
      <h4 class="results-title">{{ $t('poll.choose') }}</h4>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <div class="two">
        <div class="field">
          <label for="poll-tier">Tier</label>
          <select id="poll-tier" v-model="tier" required>
            <option value="" disabled>{{ $t('poll.pickTier') }}</option>
            <option v-for="o in TIER_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="field">
          <label for="poll-type">{{ $t('common.tankType') }}</label>
          <select id="poll-type" v-model="type" required>
            <option value="" disabled>{{ $t('poll.pickType') }}</option>
            <option v-for="o in TANK_TYPE_OPTIONS" :key="o.value" :value="o.value">
              {{ o.label }}
            </option>
          </select>
        </div>
      </div>

      <p class="muted hint">{{ $t('poll.irreversible') }}</p>
      <button class="btn" type="submit" :disabled="!canSubmit">
        {{ voting ? $t('poll.voting') : $t('poll.vote') }}
      </button>
    </form>

    <p v-else-if="!auth.isAuthenticated" class="muted">
      <i18n-t keypath="poll.loginToVote" scope="global" tag="span">
        <template #link>
          <RouterLink :to="{ name: 'login' }">{{ $t('common.logIn').toLowerCase() }}</RouterLink>
        </template>
      </i18n-t>
    </p>
    <p v-else class="muted">
      {{ $t('poll.activateToVote') }}
      <RouterLink :to="{ name: 'activate' }">{{ $t('common.activateAccount') }}</RouterLink>
    </p>
  </section>
</template>

<style scoped>
.poll-title {
  margin: 0 0 0.75rem;
  font-size: 1.25rem;
}

.countdown {
  display: flex;
  flex-direction: column;
  width: fit-content;
  max-width: 100%;
  padding: 0.75rem 1rem;
  background: var(--bg);
  border: 1px solid var(--accent);
  border-radius: var(--radius);
}

.countdown-label {
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.countdown-value {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.turnout {
  margin: 0.75rem 0 0;
}

.results-title {
  margin: 1rem 0 0.5rem;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.results {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.result-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.2rem;
}

.result-name {
  font-weight: 600;
}

.result-votes {
  font-variant-numeric: tabular-nums;
}

.mine-badge {
  margin-left: 0.4rem;
  padding: 0.05rem 0.5rem;
  font-size: 0.75rem;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
}

.bar {
  height: 0.5rem;
  overflow: hidden;
  background: var(--border);
  border-radius: 999px;
}

.bar-fill {
  height: 100%;
  background: color-mix(in srgb, var(--accent) 60%, transparent);
  border-radius: 999px;
}

.mine .bar-fill {
  background: var(--accent);
}

.voted {
  margin: 1rem 0 0;
  font-weight: 600;
}

.vote-form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.vote-form .two {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  width: 100%;
}

.hint {
  margin: 0.75rem 0;
  font-size: 0.8125rem;
}
</style>
