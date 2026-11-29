<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import * as authApi from '@/api/auth'
import FormField from '@/components/FormField.vue'

const email = ref('')
const error = ref('')
const loading = ref(false)
const sent = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await authApi.requestPasswordReset(email.value.trim())
    sent.value = true
  } catch (e) {
    error.value = e.fieldErrors?.email ?? e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="card">
    <h1>{{ $t('forgot.title') }}</h1>

    <template v-if="sent">
      <i18n-t keypath="forgot.sent" scope="global" tag="p">
        <template #email>
          <strong>{{ email }}</strong>
        </template>
      </i18n-t>
      <p class="muted">
        <RouterLink :to="{ name: 'login' }">{{ $t('common.backToLogin') }}</RouterLink>
      </p>
    </template>

    <form v-else class="stack" @submit.prevent="submit">
      <p class="muted">{{ $t('forgot.intro') }}</p>
      <p v-if="error" class="alert" role="alert">{{ error }}</p>

      <FormField
        id="email"
        v-model="email"
        :label="$t('common.email')"
        type="email"
        autocomplete="email"
        required
        autofocus
      />

      <button class="btn" type="submit" :disabled="loading">
        {{ loading ? $t('common.sending') : $t('forgot.submit') }}
      </button>

      <p class="muted">
        <RouterLink :to="{ name: 'login' }">{{ $t('common.backToLogin') }}</RouterLink>
      </p>
    </form>
  </section>
</template>
