<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import * as eventsApi from '@/api/events'
import { useNow } from '@/composables/useNow'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  /** @type {import('vue').PropType<import('@/api/events').Event>} */
  event: { type: Object, required: true },
  /** Czy zalogowany gracz już jest uczestnikiem. */
  participating: { type: Boolean, default: false },
})

const emit = defineEmits(['joined'])

const auth = useAuthStore()
const route = useRoute()
const now = useNow(10_000)

const joining = ref(false)
const error = ref('')

// Można dołączyć do niezakończonego eventu, którego czas jeszcze nie minął.
const open = computed(
  () => !props.event.is_finished && now.value < new Date(props.event.end_date).getTime(),
)
// Dołączony gracz nie widzi tu nic: jego udział pokazuje karta „Twój wynik”.
const showJoin = computed(() => !props.participating && open.value)

async function join() {
  error.value = ''
  joining.value = true
  try {
    await eventsApi.joinEvent(props.event.id)
    emit('joined')
  } catch (e) {
    error.value = e.message
  } finally {
    joining.value = false
  }
}
</script>

<template>
  <div v-if="showJoin || error" class="join">
    <template v-if="showJoin">
      <button
        v-if="auth.isAuthenticated && auth.isActive"
        class="btn"
        type="button"
        :disabled="joining"
        @click="join"
      >
        {{ joining ? $t('eventJoin.joining') : $t('eventJoin.join') }}
      </button>

      <i18n-t
        v-else-if="auth.isAuthenticated"
        keypath="common.toJoin"
        scope="global"
        tag="p"
        class="muted"
      >
        <template #link>
          <RouterLink :to="{ name: 'activate' }">{{ $t('eventJoin.activateLink') }}</RouterLink>
        </template>
      </i18n-t>

      <i18n-t v-else keypath="common.toJoin" scope="global" tag="p" class="muted">
        <template #link>
          <RouterLink :to="{ name: 'login', query: { redirect: route.fullPath } }">
            {{ $t('common.logIn') }}
          </RouterLink>
        </template>
      </i18n-t>
    </template>

    <p v-if="error" class="alert" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.join p {
  margin: 0;
}

.join .alert {
  margin-top: 0.75rem;
}
</style>
