<script setup>
import { RouterLink } from 'vue-router'

import PageBand from '@/components/PageBand.vue'
</script>

<template>
  <PageBand :title="$t('ranking.title')" />

  <section class="container page wip">
    <h2>{{ $t('ranking.wipTitle') }}</h2>
    <p>{{ $t('ranking.wipText') }}</p>
    <RouterLink class="btn btn-cta" :to="{ name: 'events' }">
      {{ $t('ranking.seeEvents') }}
    </RouterLink>
  </section>
</template>

<style scoped>
.wip {
  padding-top: 3rem;
}

.wip p {
  max-width: 34rem;
  margin: 0 0 1.5rem;
  color: var(--text-soft);
}
</style>
