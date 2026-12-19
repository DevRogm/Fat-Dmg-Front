<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import * as reportsApi from '@/api/reports'
import FormField from '@/components/FormField.vue'
import YoutubeLink from '@/components/YoutubeLink.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()

/** Pytania z tłumaczeń: faq.items.<id>.q / .a – nowe dopisujesz tu i w plikach językowych. */
const FAQ_ITEMS = ['activation', 'follow', 'compare', 'avatar']
const title = ref('')
const description = ref('')
/** @type {import('vue').Ref<File|null>} */
const image = ref(null)
const fileInput = ref(null)

const errors = reactive({ title: '', description: '', image: '' })
const error = ref('')
const loading = ref(false)
const sent = ref(false)

function resetErrors() {
  errors.title = ''
  errors.description = ''
  errors.image = ''
  error.value = ''
}

function onFileChange(event) {
  errors.image = ''
  const file = event.target.files?.[0] ?? null

  if (file && !reportsApi.REPORT_IMAGE_TYPES.includes(file.type)) {
    errors.image = t('reports.badFormat')
    clearFile()
    return
  }
  if (file && file.size > reportsApi.MAX_REPORT_IMAGE_BYTES) {
    errors.image = t('reports.tooBig')
    clearFile()
    return
  }
  image.value = file
}

function clearFile() {
  image.value = null
  if (fileInput.value) fileInput.value.value = ''
}

async function submit() {
  resetErrors()
  sent.value = false
  loading.value = true
  try {
    await reportsApi.createReport({
      title: title.value.trim(),
      description: description.value.trim(),
      image: image.value,
    })
    title.value = ''
    description.value = ''
    clearFile()
    sent.value = true
  } catch (e) {
    const fields = e.fieldErrors ?? {}
    errors.title = fields.title ?? ''
    errors.description = fields.description ?? ''
    errors.image = fields.image ?? ''
    if (!errors.title && !errors.description && !errors.image) error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="faq">
    <h1>{{ $t('faq.title') }}</h1>

    <section class="panel" aria-labelledby="faq-questions">
      <h2 id="faq-questions">{{ $t('faq.questions') }}</h2>
      <div class="items">
        <details v-for="id in FAQ_ITEMS" :key="id" class="item">
          <summary>{{ $t(`faq.items.${id}.q`) }}</summary>
          <p>{{ $t(`faq.items.${id}.a`) }}</p>
        </details>
      </div>
      <p class="yt-note">
        {{ $t('faq.youtube') }}
        <YoutubeLink :label="false" />
      </p>
    </section>

    <section class="panel report" aria-labelledby="faq-report">
      <h2 id="faq-report">{{ $t('reports.title') }}</h2>
      <p class="muted">{{ $t('reports.intro') }}</p>

      <i18n-t
        v-if="!auth.isAuthenticated"
        keypath="faq.loginToReport"
        scope="global"
        tag="p"
        class="muted"
      >
        <template #link>
          <RouterLink :to="{ name: 'login', query: { redirect: '/faq' } }">{{
            $t('stats.loginLink')
          }}</RouterLink>
        </template>
      </i18n-t>

      <form v-else class="stack" @submit.prevent="submit">
        <p v-if="error" class="alert" role="alert">{{ error }}</p>
        <p v-if="sent" class="success" role="status">{{ $t('reports.thanks') }}</p>

        <FormField
          id="report-title"
          v-model="title"
          :label="$t('common.title')"
          maxlength="200"
          :error="errors.title"
          required
        />

        <div class="field">
          <label for="report-description">{{ $t('common.description') }}</label>
          <textarea
            id="report-description"
            v-model="description"
            rows="7"
            maxlength="5000"
            :aria-invalid="errors.description ? 'true' : undefined"
            required
          />
          <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
        </div>

        <div class="field">
          <label for="report-image">{{ $t('reports.image') }}</label>
          <input
            id="report-image"
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            :aria-invalid="errors.image ? 'true' : undefined"
            @change="onFileChange"
          />
          <p v-if="errors.image" class="field-error">{{ errors.image }}</p>
        </div>

        <button class="btn" type="submit" :disabled="loading">
          {{ loading ? $t('common.sending') : $t('reports.submit') }}
        </button>
      </form>
    </section>
  </div>
</template>

<style scoped>
.faq {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 44rem;
  margin-inline: auto;
}

.faq h1,
.faq p {
  margin: 0;
}

.panel h2 {
  margin-bottom: 0.75rem;
}

.report {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.report h2 {
  margin: 0;
}

.yt-note {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem !important;
  color: var(--text-muted);
}

.items {
  display: flex;
  flex-direction: column;
}

.item {
  border-top: 1px solid var(--border);
}

.item:last-child {
  border-bottom: 1px solid var(--border);
}

.item summary {
  padding: 0.75rem 0.25rem;
  font-weight: 600;
  cursor: pointer;
}

.item p {
  padding: 0 0.25rem 0.9rem;
  color: var(--text-muted);
}

textarea {
  resize: vertical;
}

.success {
  margin: 0;
  padding: 0.6rem 0.75rem;
  font-size: 0.875rem;
  color: #15803d;
  border: 1px solid currentColor;
  border-radius: var(--radius);
}
</style>
