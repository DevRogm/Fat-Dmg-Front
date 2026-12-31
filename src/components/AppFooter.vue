<script setup>
import logo from '@/assets/logo.webp'
import YoutubeLink from '@/components/YoutubeLink.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer-inner">
      <img :src="logo" alt="" class="footer-logo" />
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
  justify-content: space-between;
  gap: 1rem;
  padding-block: 1.1rem;
  font-size: 0.9375rem;
}

.footer-logo {
  display: block;
  width: auto;
  height: 5.25rem;
}
</style>
