<script setup>
defineProps({
  /** @type {import('vue').PropType<import('@/api/profiles').Tank|null>} */
  tank: { type: Object, default: null },
})
</script>

<template>
  <span v-if="tank" class="tank">
    <img v-if="tank.img" :src="tank.img" alt="" class="tank-img" loading="lazy" />
    <span v-else class="tank-img tank-img-empty" aria-hidden="true" />
    <span class="tank-name" :title="tank.name">{{ tank.name }}</span>
  </span>
  <span v-else class="muted">—</span>
</template>

<style scoped>
.tank {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--text-soft);
  min-width: 0;
  max-width: 100%;
}

.tank-img {
  flex: none;
  width: 4rem;
  height: 2.25rem;
  object-fit: contain;
}

.tank-img-empty {
  background: var(--border);
  opacity: 0.5;
}

.tank-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 40rem) {
  .tank {
    gap: 0.4rem;
    font-size: 0.9375rem;
  }

  .tank-img {
    width: 2.75rem;
    height: 1.6rem;
  }
}
</style>
