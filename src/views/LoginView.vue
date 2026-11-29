<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import FormField from '@/components/FormField.vue'
import { useAuthStore } from '@/stores/auth'
import { getSafeRedirect } from '@/utils/navigation'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(username.value.trim(), password.value)

    const redirect = getSafeRedirect(route.query.redirect)
    if (redirect) await router.push(redirect)
    else await router.push({ name: auth.isActive ? 'home' : 'activate' })
  } catch (e) {
    error.value = e.status === 401 ? t('login.invalid') : e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="card">
    <h1>{{ $t('login.title') }}</h1>

    <form class="stack" @submit.prevent="submit">
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <FormField
        id="username"
        v-model="username"
        :label="$t('common.username')"
        autocomplete="username"
        required
        autofocus
      />
      <FormField
        id="password"
        v-model="password"
        :label="$t('common.password')"
        type="password"
        autocomplete="current-password"
        required
      />

      <button class="btn" type="submit" :disabled="loading">
        {{ loading ? $t('login.submitting') : $t('common.logIn') }}
      </button>

      <p class="muted">
        <RouterLink :to="{ name: 'forgot-password' }">{{ $t('login.forgot') }}</RouterLink>
      </p>

      <p class="muted">
        {{ $t('login.noAccount') }}
        <RouterLink :to="{ name: 'register', query: route.query }">{{
          $t('common.signUp')
        }}</RouterLink>
      </p>
    </form>
  </section>
</template>
