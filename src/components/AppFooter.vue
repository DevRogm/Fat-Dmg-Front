<script setup>
import YoutubeLink from '@/components/YoutubeLink.vue'
</script>

<template>
  <footer class="footer">
    <div class="container footer-inner">
      <YoutubeLink />
    </div>
  </footer>
</template>

<style scoped>
/* Przyklejona do dolnej krawędzi okna: zostaje na miejscu przy przewijaniu,
   a na końcu strony nie zasłania treści (sticky, nie fixed). */
.footer {
  position: sticky;
  bottom: 0;
  z-index: 10;
  background: var(--surface);
  border-top: 1px solid var(--border);
}

.footer-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-block: 0.4rem;
  font-size: 0.875rem;
}
</style>
