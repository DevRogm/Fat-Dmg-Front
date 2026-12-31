<script setup>
import PageBand from '@/components/PageBand.vue'
/** Przepuszcza tylko adresy http(s) – wszystko inne (np. javascript:) jest ignorowane. */
function safeHttpUrl(value) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

// Konfiguracja w .env frontendu – puste = dana forma wsparcia się nie pokazuje.
const buycoffeeUrl = safeHttpUrl(import.meta.env.VITE_DONATION_BUYCOFFEE_URL)
const kofiUrl = safeHttpUrl(import.meta.env.VITE_DONATION_KOFI_URL)
const hasAny = !!(buycoffeeUrl || kofiUrl)
</script>

<template>
  <PageBand :title="$t('support.title')" />

  <section class="support container page">
    <p>{{ $t('support.intro') }}</p>
    <p class="muted">{{ $t('support.noBenefits') }}</p>

    <div v-if="hasAny" class="methods">
      <article v-if="buycoffeeUrl" class="panel">
        <h2>{{ $t('support.buycoffee.title') }}</h2>
        <p class="muted">{{ $t('support.buycoffee.desc') }}</p>
        <a class="btn" :href="buycoffeeUrl" target="_blank" rel="noopener noreferrer">
          {{ $t('support.buycoffee.button') }}
        </a>
      </article>

      <article v-if="kofiUrl" class="panel">
        <h2>{{ $t('support.kofi.title') }}</h2>
        <p class="muted">{{ $t('support.kofi.desc') }}</p>
        <a class="btn" :href="kofiUrl" target="_blank" rel="noopener noreferrer">
          {{ $t('support.kofi.button') }}
        </a>
      </article>
    </div>

    <p v-else class="badge-wip">{{ $t('common.wip') }}</p>
  </section>
</template>

<style scoped>
.support p {
  max-width: 44rem;
  margin: 0;
}

.support > p + p {
  margin-top: 0.5rem;
}

.methods {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
  gap: 1rem;
  max-width: 52rem;
  margin-top: 1.5rem;
}

.methods h2 {
  margin-bottom: 0.25rem;
}

.methods p {
  margin: 0 0 1rem;
}
</style>
