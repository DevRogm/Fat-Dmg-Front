<script setup>
const CHANNEL_URL = 'https://www.youtube.com/@FatDmg'

defineProps({
  /** Pokazuje przed logo podpis; bez niego sam przycisk z logo. */
  label: { type: Boolean, default: true },
})
</script>

<template>
  <a
    class="yt"
    :href="CHANNEL_URL"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="$t('youtube.link')"
    :title="$t('youtube.link')"
  >
    <span v-if="label" class="yt-label">{{ $t('youtube.link') }}</span>
    <svg class="yt-logo" viewBox="0 0 28 20" width="26" height="18" aria-hidden="true">
      <rect width="26" height="18" rx="5" fill="#ff0000" />
      <path d="M11.2 5.8 18.4 10l-7.2 4.2z" fill="#fff" />
    </svg>
  </a>
</template>

<style scoped>
.yt {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text);
  text-decoration: none;
}

.yt-logo {
  flex: none;
  display: block;
}

.yt:hover .yt-label,
.yt:focus-visible .yt-label {
  text-decoration: underline;
}

.yt:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}
</style>
