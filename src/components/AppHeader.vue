<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import logo from '@/assets/logo.webp'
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
    <div class="container header-inner">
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
        {{ $t('nav.menu') }}
      </button>

      <nav id="main-nav" class="nav" :class="{ open: menuOpen }" :aria-label="$t('nav.main')">
        <div class="nav-links">
          <RouterLink :to="{ name: 'home' }">{{ $t('nav.home') }}</RouterLink>
          <RouterLink :to="{ name: 'news' }">{{ $t('nav.news') }}</RouterLink>
          <RouterLink :to="{ name: 'events' }">{{ $t('nav.events') }}</RouterLink>
          <RouterLink :to="{ name: 'stats' }">{{ $t('nav.stats') }}</RouterLink>
          <RouterLink :to="{ name: 'followed' }">{{ $t('nav.followed') }}</RouterLink>
          <RouterLink :to="{ name: 'ranking' }">{{ $t('nav.ranking') }}</RouterLink>
          <RouterLink :to="{ name: 'youtube' }">{{ $t('nav.youtube') }}</RouterLink>
          <RouterLink :to="{ name: 'reports' }">{{ $t('nav.reports') }}</RouterLink>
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
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem 1.5rem;
  min-height: 3.5rem;
}

.brand {
  display: flex;
  flex: none;
  align-items: center;
  padding-block: 0.25rem;
}

.brand-logo {
  display: block;
  height: 9rem;
  width: auto;
}

.menu-toggle {
  display: none;
  margin-left: auto;
}

/* Linki zajmują środek (zawijają się w swojej kolumnie), a blok użytkownika
   jest zawsze przyklejony w prawym górnym rogu nagłówka – niezależnie od liczby zakładek. */
.nav {
  display: flex;
  flex: 1;
  align-self: stretch;
  align-items: center;
  gap: 0.5rem 1.5rem;
  min-width: 0;
}

.nav-links {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  min-width: 0;
}

.nav-user {
  display: flex;
  flex: none;
  flex-wrap: nowrap;
  align-items: center;
  align-self: flex-start;
  gap: 0.5rem 0.75rem;
  padding-top: 0.75rem;
  white-space: nowrap;
}

.nav-links a {
  padding: 0.25rem 0;
  color: var(--text-muted);
  text-decoration: none;
  border-bottom: 2px solid transparent;
}

.nav-links a:hover {
  color: var(--text);
}

.nav-links a.router-link-active {
  color: var(--text);
  border-bottom-color: var(--accent);
}

.user-name {
  font-weight: 600;
}

.badge {
  padding: 0.1rem 0.5rem;
  font-size: 0.75rem;
  color: var(--accent);
  border: 1px solid var(--accent);
  border-radius: 999px;
}

/* Linki wyglądające jak przyciski nie dostają podkreślenia */
.nav-user a.btn {
  text-decoration: none;
}

.lang {
  display: inline-flex;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 6px;
}

.lang-btn {
  padding: 0.2rem 0.55rem;
  font: inherit;
  font-size: 0.8rem;
  color: var(--text-muted);
  cursor: pointer;
  background: transparent;
  border: 0;
}

.lang-btn:hover {
  color: var(--text);
}

.lang-btn.active {
  color: var(--text);
  background: var(--border);
}

@media (max-width: 40rem) {
  .brand-logo {
    height: 5rem;
  }

  .menu-toggle {
    display: inline-block;
  }

  .header-inner {
    flex-wrap: wrap;
  }

  .nav {
    display: none;
    flex-basis: 100%;
    flex-direction: column;
    align-items: stretch;
    padding-bottom: 0.75rem;
  }

  .nav.open {
    display: flex;
  }

  .nav-links,
  .nav-user {
    flex-direction: column;
    align-items: flex-start;
  }

  .nav-user {
    align-self: stretch;
    padding-top: 0;
  }
}
</style>
