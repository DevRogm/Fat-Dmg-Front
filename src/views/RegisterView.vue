<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import FormField from '@/components/FormField.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const passwordRepeat = ref('')
const errors = reactive({ username: '', email: '', password: '', passwordRepeat: '' })
const error = ref('')
const loading = ref(false)

function resetErrors() {
  errors.username = ''
  errors.email = ''
  errors.password = ''
  errors.passwordRepeat = ''
  error.value = ''
}

async function submit() {
  resetErrors()

  if (password.value !== passwordRepeat.value) {
    errors.passwordRepeat = t('common.passwordMismatch')
    return
  }

  loading.value = true
  try {
    await auth.register(username.value.trim(), email.value.trim(), password.value)
    // Nowe konto nigdy nie jest aktywne – prowadzimy od razu do aktywacji.
    await router.push({ name: 'activate' })
  } catch (e) {
    const fields = e.fieldErrors ?? {}
    errors.username = fields.username ?? ''
    errors.email = fields.email ?? ''
    errors.password = fields.password ?? ''
    // Komunikat ogólny tylko wtedy, gdy nie ma błędów przypisanych do pól.
    if (!errors.username && !errors.email && !errors.password) error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="card">
    <h1>{{ $t('register.title') }}</h1>

    <form class="stack" @submit.prevent="submit">
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <FormField
        id="username"
        v-model="username"
        :label="$t('common.username')"
        autocomplete="username"
        :error="errors.username"
        required
        autofocus
      />
      <FormField
        id="email"
        v-model="email"
        :label="$t('common.email')"
        type="email"
        autocomplete="email"
        :error="errors.email"
        required
      />
      <FormField
        id="password"
        v-model="password"
        :label="$t('common.password')"
        type="password"
        autocomplete="new-password"
        :error="errors.password"
        required
      />
      <FormField
        id="password-repeat"
        v-model="passwordRepeat"
        :label="$t('common.passwordRepeat')"
        type="password"
        autocomplete="new-password"
        :error="errors.passwordRepeat"
        required
      />

      <button class="btn" type="submit" :disabled="loading">
        {{ loading ? $t('register.submitting') : $t('common.signUp') }}
      </button>

      <p class="muted">
        {{ $t('register.haveAccount') }}
        <RouterLink :to="{ name: 'login', query: route.query }">{{
          $t('common.logIn')
        }}</RouterLink>
      </p>
    </form>
  </section>
</template>
