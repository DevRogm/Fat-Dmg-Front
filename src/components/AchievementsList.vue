<script setup>
import { computed, onMounted, ref } from 'vue'

import * as achievementsApi from '@/api/achievements'

/** @type {import('vue').Ref<import('@/api/achievements').Achievement[]>} */
const achievements = ref([])
const loading = ref(true)
const error = ref('')

/** Emblematy pogrupowane po nazwie grupy (backend zwraca je posortowane po grupie i nazwie). */
const groups = computed(() => {
  const map = new Map()
  for (const item of achievements.value) {
    if (!map.has(item.group)) map.set(item.group, [])
    map.get(item.group).push(item)
  }
  return [...map].map(([name, items]) => ({ name, items }))
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    achievements.value = await achievementsApi.getAchievements()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="achievements">
    <p v-if="error" class="alert" role="alert">
      {{ error }}
      <button class="btn btn-secondary btn-small" type="button" @click="load">
        {{ $t('common.retry') }}
      </button>
    </p>
    <p v-else-if="loading" class="muted">{{ $t('common.loading') }}</p>
    <p v-else-if="groups.length === 0" class="muted">
      {{ $t('achievements.empty') }}
    </p>

    <template v-else>
      <section v-for="group in groups" :key="group.name" class="group">
        <h3>{{ group.name }}</h3>
        <ul class="grid">
          <!-- earned: pole, które backend doda po zrobieniu logiki; brak = emblemat niezdobyty (szary) -->
          <li
            v-for="item in group.items"
            :key="item.id"
            class="badge-card"
            :class="{ locked: !item.earned }"
          >
            <img :src="item.image" alt="" class="badge-img" loading="lazy" />
            <div>
              <h4>{{ item.name }}</h4>
              <p class="muted">{{ item.description }}</p>
            </div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.achievements {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.group h3 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.badge-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.badge-img {
  flex: none;
  width: 4rem;
  height: 4rem;
  object-fit: contain;
}

/* Niezdobyte emblematy: szare i przygaszone. */
.badge-card.locked .badge-img {
  filter: grayscale(1);
  opacity: 0.45;
}

.badge-card.locked h4 {
  color: var(--text-muted);
}

.badge-card h4 {
  margin: 0 0 0.25rem;
  font-size: 1rem;
}

.badge-card p {
  margin: 0;
}
</style>
