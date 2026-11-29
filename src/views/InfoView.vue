<script setup>
import PlaceholderPage from '@/components/PlaceholderPage.vue'
</script>

<template>
  <PlaceholderPage
    :title="$t('info.title')"
    :description="$t('info.description')"
    :planned="[$t('info.planned1'), $t('info.planned2')]"
  />
</template>
