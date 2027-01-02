<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import logo from '@/assets/logo.webp'
import PlayerAvatar from '@/components/PlayerAvatar.vue'
import PlayerName from '@/components/PlayerName.vue'
import { SUPPORTED_LOCALES, setLocale } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

const { locale } = useI18n({ useScope: 'global' })
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const menuOpen = ref(false)

// Profil załadowany, ale jeszcze nieaktywny (profil == null np. przy błędzie sieci)
const needsActivation = computed(() => auth.isAuthenticated && !!auth.profile && !auth.isActive)

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

async function logout() {
  auth.logout()
  await router.push({ name: 'home' })
}
</script>

<template>
  <header class="header">
    <div class="header-inner">
      <RouterLink :to="{ name: 'home' }" class="brand" aria-label="FatDmg">
        <img :src="logo" alt="FatDmg" class="brand-logo" />
      </RouterLink>

      <button
        class="menu-toggle btn btn-secondary btn-small"
        type="button"
        aria-controls="main-nav"
        :aria-expanded="menuOpen"
        @click="menuOpen = !menuOpen"
      >
        {{ menuOpen ? $t('nav.close') : $t('nav.menu') }}
      </button>

      <nav id="main-nav" class="nav" :class="{ open: menuOpen }" :aria-label="$t('nav.main')">
        <div class="nav-links">
          <RouterLink :to="{ name: 'home' }">{{ $t('nav.home') }}</RouterLink>
          <RouterLink :to="{ name: 'news' }">{{ $t('nav.news') }}</RouterLink>
          <RouterLink
            :to="{ name: 'events' }"
            :class="{ 'router-link-active': route.name === 'event-detail' }"
            >{{ $t('nav.events') }}</RouterLink
          >
          <RouterLink :to="{ name: 'stats' }">{{ $t('nav.stats') }}</RouterLink>
          <RouterLink :to="{ name: 'ranking' }">{{ $t('nav.ranking') }}</RouterLink>
          <RouterLink :to="{ name: 'youtube' }">{{ $t('nav.youtube') }}</RouterLink>
          <RouterLink :to="{ name: 'faq' }">{{ $t('nav.faq') }}</RouterLink>
          <RouterLink :to="{ name: 'support' }">{{ $t('nav.support') }}</RouterLink>
          <template v-if="auth.isAuthenticated">
            <RouterLink :to="{ name: 'profile' }">{{ $t('nav.profile') }}</RouterLink>
            <RouterLink :to="{ name: 'account' }">{{ $t('nav.account') }}</RouterLink>
            <RouterLink v-if="needsActivation" :to="{ name: 'activate' }">{{
              $t('nav.activation')
            }}</RouterLink>
          </template>
        </div>

        <div class="nav-user">
          <template v-if="auth.isAuthenticated">
            <span class="user-name">
              <PlayerAvatar
                :src="auth.profile?.avatar"
                :nickname="auth.profile?.nickname"
                :size="1.75"
              />
              <PlayerName
                :nickname="auth.profile?.nickname"
                :console-type="auth.profile?.console"
                :fallback="$t('nav.newPlayer')"
              />
            </span>
            <span v-if="needsActivation" class="badge">{{ $t('nav.inactive') }}</span>
            <button class="btn btn-secondary btn-small" type="button" @click="logout">
              {{ $t('nav.logout') }}
            </button>
          </template>
          <template v-else>
            <RouterLink class="btn btn-secondary btn-small" :to="{ name: 'login' }">
              {{ $t('nav.login') }}
            </RouterLink>
            <RouterLink class="btn btn-small" :to="{ name: 'register' }">{{
              $t('nav.register')
            }}</RouterLink>
          </template>

          <div class="lang" role="group" :aria-label="$t('nav.language')">
            <button
              v-for="code in SUPPORTED_LOCALES"
              :key="code"
              class="lang-btn"
              type="button"
              :class="{ active: locale === code }"
              :aria-pressed="locale === code"
              @click="setLocale(code)"
            >
              {{ code.toUpperCase() }}
            </button>
          </div>
        </div>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: relative;
  z-index: 10;
  background: var(--surface) url('@/assets/armor.webp') 0 0 / 92.5rem var(--header-height);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.5);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 1.75rem;
  height: var(--header-height);
  padding-inline: 1.5rem;
}

.brand {
  flex: none;
}

.brand-logo {
  display: block;
  width: auto;
  height: calc(var(--header-height) - 0.625rem);
}

.menu-toggle {
  display: none;
  margin-left: auto;
}

.nav {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 1.75rem;
  min-width: 0;
}

/* Przy powiększeniu strony zakładki zawijają się do drugiego rzędu, zamiast znikać. */
.nav-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.5rem;
}

.nav-links a {
  padding-top: 0.25rem;
  font-family: var(--font-display);
  font-size: 1.4375rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--text-muted);
  text-decoration: none;
  white-space: nowrap;
  border-bottom: 3px solid transparent;
}

.nav-links a:hover {
  color: var(--text);
}

.nav-links a.router-link-active {
  color: var(--text);
  border-bottom-color: currentColor;
}

.nav-user {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.75rem;
}

.user-name {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
}

.badge {
  padding: 0.05rem 0.5rem;
  font-size: 0.875rem;
  color: var(--accent);
  border: 1px solid var(--accent);
}

.lang {
  display: inline-flex;
}

.lang-btn {
  padding: 0.4rem;
  font: inherit;
  font-size: 0.9375rem;
  color: var(--text-muted);
  cursor: pointer;
  background: transparent;
  border: 0;
}

.lang-btn:hover {
  color: var(--text);
}

.lang-btn.active {
  font-weight: 700;
  color: var(--text);
}

@media (max-width: 74rem) {
  .nav-links {
    gap: 0.3rem 1.25rem;
  }
}

@media (max-width: 60rem) {
  .menu-toggle {
    display: block;
  }

  .nav {
    position: absolute;
    inset: 100% 0 auto;
    display: none;
    padding: 0.75rem 1.5rem 1.25rem;
    background: var(--surface);
    border-block: 1px solid var(--border);
    box-shadow: 0 12px 24px rgb(0 0 0 / 0.6);
  }

  .nav.open {
    display: block;
  }

  .nav-links {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.25rem 1.5rem;
  }

  .nav-links a {
    justify-self: start;
    padding-top: 0.5rem;
    font-size: 1.625rem;
  }

  .nav-user {
    flex-wrap: wrap;
    padding-top: 1rem;
    margin-top: 1rem;
    border-top: 1px solid var(--border);
  }
}

@media (max-width: 40rem) {
  .header-inner,
  .nav {
    padding-inline: 1rem;
  }
}
</style>
