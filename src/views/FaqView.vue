<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import * as reportsApi from '@/api/reports'
import FormField from '@/components/FormField.vue'
import PageBand from '@/components/PageBand.vue'
import YoutubeLink from '@/components/YoutubeLink.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()

/** Pytania z tłumaczeń: faq.items.<id>.q / .a – nowe dopisujesz tu i w plikach językowych. */
const FAQ_ITEMS = [
  'about',
  'activation',
  'join',
  'tanks',
  'coldWar',
  'scoring',
  'missingBattle',
  'prizes',
  'follow',
  'compare',
  'avatar',
]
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
  <PageBand :title="$t('faq.title')" />

  <div class="faq columns container page">
    <section aria-labelledby="faq-questions">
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

    <section class="report" aria-labelledby="faq-report">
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
          <!-- Natywny przycisk pliku ma język przeglądarki, nie strony – stąd ukryty input i własny. -->
          <div class="file-picker">
            <input
              id="report-image"
              ref="fileInput"
              class="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              :aria-invalid="errors.image ? 'true' : undefined"
              @change="onFileChange"
            />
            <label for="report-image" class="btn btn-secondary btn-small file-button">{{
              $t('reports.browse')
            }}</label>
            <span class="file-name" :class="{ empty: !image }">{{
              image ? image.name : $t('reports.noFile')
            }}</span>
          </div>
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
.faq p {
  margin: 0;
}

.report,
.report form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.report h2 {
  margin: 0;
}

.faq .yt-note {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  color: var(--text-muted);
}

.item {
  border-top: 1px solid var(--border);
}

.item:last-child {
  border-bottom: 1px solid var(--border);
}

.item summary {
  padding: 0.8rem 0.25rem;
  font-size: 1.125rem;
  font-weight: 600;
  cursor: pointer;
}

.item summary:hover {
  color: var(--accent);
}

.item p {
  max-width: 44rem;
  padding: 0 0.25rem 1rem;
  color: var(--text-soft);
}

textarea {
  resize: vertical;
}

.file-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.file-picker .file-button {
  flex-shrink: 0;
  color: var(--text);
}

.file-picker input:focus-visible + .file-button {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.file-picker input[aria-invalid='true'] + .file-button {
  border-color: var(--danger);
}

.file-name {
  min-width: 0;
  overflow: hidden;
  font-size: 0.9375rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-name.empty {
  color: var(--text-muted);
}
</style>
