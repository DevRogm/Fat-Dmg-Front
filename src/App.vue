<script setup>
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'

import AppFooter from '@/components/AppFooter.vue'
import AppHeader from '@/components/AppHeader.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()

const showActivationBanner = computed(
  () => auth.isAuthenticated && !!auth.profile && !auth.isActive && route.name !== 'activate',
)
</script>

<template>
  <div class="shell">
    <AppHeader />

    <div v-if="showActivationBanner" class="banner">
      <div class="container">
        {{ $t('banner.inactive') }}
        <RouterLink :to="{ name: 'activate' }">{{ $t('common.activateAccount') }}</RouterLink>
      </div>
    </div>

    <main class="container main">
      <RouterView />
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* Główna treść rozciąga się, więc stopka zawsze jest na samym dole okna. */
.main {
  flex: 1;
  width: 100%;
  padding-block: 1.5rem;
}
</style>
