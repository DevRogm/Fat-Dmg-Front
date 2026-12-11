<script setup>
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
  <section class="support container">
    <h1>{{ $t('support.title') }}</h1>
    <p>{{ $t('support.intro') }}</p>
    <p class="muted">{{ $t('support.noBenefits') }}</p>

    <div v-if="hasAny" class="methods">
      <article v-if="buycoffeeUrl" class="panel">
        <h2>{{ $t('support.buycoffee.title') }}</h2>
        <p class="muted">{{ $t('support.buycoffee.desc') }}</p>
        <a class="btn link-btn" :href="buycoffeeUrl" target="_blank" rel="noopener noreferrer">
          {{ $t('support.buycoffee.button') }}
        </a>
      </article>

      <article v-if="kofiUrl" class="panel">
        <h2>{{ $t('support.kofi.title') }}</h2>
        <p class="muted">{{ $t('support.kofi.desc') }}</p>
        <a class="btn link-btn" :href="kofiUrl" target="_blank" rel="noopener noreferrer">
          {{ $t('support.kofi.button') }}
        </a>
      </article>
    </div>

    <p v-else class="badge-wip">{{ $t('common.wip') }}</p>
  </section>
</template>

<style scoped>
.support {
  max-width: 40rem;
  margin-block: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.support h1,
.support p {
  margin: 0;
}

.methods {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.methods h2 {
  margin-bottom: 0.25rem;
}

.methods p {
  margin: 0 0 0.75rem;
}

.link-btn {
  display: inline-block;
  text-decoration: none;
}

.badge-wip {
  align-self: flex-start;
  padding: 0.1rem 0.6rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
}
</style>
