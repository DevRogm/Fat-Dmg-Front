<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** Adres obrazka z API (null = brak avatara, pokazujemy inicjał). */
  src: { type: String, default: null },
  nickname: { type: String, default: null },
  /** Średnica w rem. */
  size: { type: Number, default: 2 },
})

const initial = computed(() => (props.nickname ?? '?').trim().charAt(0).toUpperCase() || '?')
const style = computed(() => ({
  width: `${props.size}rem`,
  height: `${props.size}rem`,
  fontSize: `${props.size * 0.5}rem`,
}))
</script>

<template>
  <img v-if="src" :src="src" alt="" class="avatar" :style="style" />
  <span v-else class="avatar avatar-empty" :style="style" aria-hidden="true">{{ initial }}</span>
</template>

<style scoped>
.avatar {
  display: inline-block;
  flex: none;
  object-fit: cover;
  border-radius: 50%;
  vertical-align: middle;
}

.avatar-empty {
  display: inline-grid;
  place-items: center;
  font-weight: 700;
  line-height: 1;
  color: var(--text-muted);
  background: var(--border);
}
</style>
