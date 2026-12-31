<script setup>
import PageBand from '@/components/PageBand.vue'
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>

<template>
  <PageBand :title="title" />

  <section class="container page">
    <p class="badge-wip">{{ $t('common.wip') }}</p>
    <p v-if="description">{{ description }}</p>
  </section>
</template>
