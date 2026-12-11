<script setup>
import FollowedPlayerCard from '@/components/FollowedPlayerCard.vue'
import PlayerSearch from '@/components/PlayerSearch.vue'
import { MAX_FOLLOWED, useFollowedStore } from '@/stores/followed'

const followed = useFollowedStore()
</script>

<template>
  <div class="followed">
    <h1>{{ $t('followed.title') }}</h1>

    <section class="search-panel">
      <PlayerSearch follow input-id="followed-search" />
      <p class="muted counter" role="status">
        {{
          $t('followed.counter', {
            count: followed.players.length,
            max: MAX_FOLLOWED,
          })
        }}
        <template v-if="followed.isFull">
          · {{ $t('followed.limitReached', { max: MAX_FOLLOWED }) }}</template
        >
      </p>
    </section>

    <p v-if="followed.players.length === 0" class="muted empty">
      {{ $t('followed.empty', { max: MAX_FOLLOWED }) }}
    </p>

    <div v-else class="list">
      <FollowedPlayerCard
        v-for="player in followed.players"
        :key="player.id"
        :player="player"
        @toggle="followed.toggleCollapsed(player.id)"
        @remove="followed.unfollow(player.id)"
      />
    </div>
  </div>
</template>

<style scoped>
.followed {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 56rem;
  margin-inline: auto;
}

.followed h1 {
  margin: 0;
}

.search-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.search-panel :deep(.search) {
  width: 100%;
}

.counter {
  margin: 0;
}

.empty {
  margin: 1rem 0 0;
  text-align: center;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
</style>
