<script setup>
defineProps({
  page: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
  // Puste = domyślne teksty z tłumaczeń (pagination.*)
  label: { type: String, default: '' },
  prevLabel: { type: String, default: '' },
  nextLabel: { type: String, default: '' },
})

defineEmits(['change'])
</script>

<template>
  <nav v-if="pageCount > 1" class="pager" :aria-label="label || $t('pagination.pages')">
    <button
      class="btn btn-secondary btn-small"
      type="button"
      :disabled="disabled || page <= 1"
      @click="$emit('change', page - 1)"
    >
      {{ prevLabel || $t('pagination.prev') }}
    </button>
    <span class="muted">{{ $t('common.pageOf', { page, count: pageCount }) }}</span>
    <button
      class="btn btn-secondary btn-small"
      type="button"
      :disabled="disabled || page >= pageCount"
      @click="$emit('change', page + 1)"
    >
      {{ nextLabel || $t('pagination.next') }}
    </button>
  </nav>
</template>

<style scoped>
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 1rem;
}
</style>
