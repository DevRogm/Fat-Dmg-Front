<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useNow } from '@/composables/useNow'
import { formatDateTimeZone, formatDuration } from '@/utils/format'

const { t } = useI18n({ useScope: 'global' })
const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/events').Event>} */
  event: { type: Object, required: true },
})

const now = useNow(1000)

const phase = computed(() => {
  const start = new Date(props.event.start_date).getTime()
  const end = new Date(props.event.end_date).getTime()

  if (props.event.is_finished) {
    return { label: t('eventInfo.finished'), value: formatDateTimeZone(props.event.end_date) }
  }
  if (now.value < start) {
    return { label: t('eventInfo.untilStart'), value: formatDuration(start - now.value) }
  }
  if (now.value < end) {
    return { label: t('eventInfo.untilEnd'), value: formatDuration(end - now.value) }
  }
  return { label: t('eventInfo.finished'), value: t('eventInfo.tallying') }
})
</script>

<template>
  <div class="countdown" role="timer">
    <span class="muted">{{ phase.label }}</span>
    <strong>{{ phase.value }}</strong>
  </div>
</template>

<style scoped>
.countdown strong {
  display: block;
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
</style>
