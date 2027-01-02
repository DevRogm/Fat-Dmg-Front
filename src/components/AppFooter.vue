<script setup>
import YoutubeLink from '@/components/YoutubeLink.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer-inner">
      <img src="/favicon.png" alt="" class="footer-logo" />
      <YoutubeLink />
    </div>
  </footer>
</template>

<style scoped>
/* Na krótkich stronach stopka i tak leży na dole okna: .main w App.vue wypełnia resztę wysokości. */
.footer {
  background: #0f110f;
  border-top: 1px solid var(--border);
}

.footer-inner {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0; /* ikona pocisku ma własny przezroczysty margines */
  padding-block: 0.5rem;
  font-size: 0.9375rem;
}

.footer-logo {
  display: block;
  width: 2.5rem;
  height: 2.5rem;
}
</style>
