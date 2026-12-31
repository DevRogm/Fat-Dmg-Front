<script setup>
defineProps({
  title: { type: String, default: '' },
  /** Wyższy pasek z większym kadrem ilustracji (strona główna z trwającym eventem). */
  tall: { type: Boolean, default: false },
})
</script>

<template>
  <section class="band" :class="{ tall }">
    <div class="container inner">
      <slot name="before" />
      <div class="line">
        <h1>{{ title }}</h1>
        <slot name="aside" />
      </div>
      <slot />
    </div>
  </section>
</template>

<style scoped>
/* z-index: lista podpowiedzi wyszukiwarki wychodzi poza pasek i musi być nad treścią. */
.band {
  --band-image: url('@/assets/tanks-fog.webp');
  position: relative;
  z-index: 2;
  background:
    linear-gradient(
      90deg,
      var(--bg) max(0px, calc(100% - 73rem)),
      transparent max(38rem, calc(100% - 35rem))
    ),
    var(--band-image) right -9.6rem / auto 18.75rem no-repeat,
    var(--bg);
}

.tall {
  background:
    linear-gradient(
      90deg,
      var(--bg) max(0px, calc(100% - 73rem)),
      transparent max(38rem, calc(100% - 35rem))
    ),
    var(--band-image) right bottom / auto calc(100% + var(--header-height)) no-repeat,
    var(--bg);
}

.inner {
  padding-block: 1.5rem 1.4rem;
}

.tall .inner {
  padding-block: 1.1rem 0.9rem;
}

.line {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem 2.5rem;
}

h1 {
  margin: 0;
  font-size: 3.375rem;
  overflow-wrap: anywhere;
}

@media (max-width: 74rem) {
  .band {
    background:
      linear-gradient(90deg, var(--bg) 18%, rgb(19 21 19 / 0.7) 45%, transparent 72%),
      var(--band-image) right -9.6rem / auto 18.75rem no-repeat,
      var(--bg);
  }

  .tall {
    background:
      linear-gradient(90deg, var(--bg) 18%, rgb(19 21 19 / 0.7) 45%, transparent 72%),
      var(--band-image) right bottom / auto calc(100% + var(--header-height)) no-repeat,
      var(--bg);
  }
}

@media (max-width: 40rem) {
  .band {
    background:
      linear-gradient(90deg, rgb(19 21 19 / 0.82) 30%, rgb(19 21 19 / 0.45)),
      linear-gradient(transparent 60%, var(--bg)),
      var(--band-image) 88% -6.7rem / auto 14.5rem no-repeat,
      var(--bg);
  }

  .tall {
    background:
      linear-gradient(90deg, rgb(19 21 19 / 0.82) 30%, rgb(19 21 19 / 0.45)),
      linear-gradient(transparent 60%, var(--bg)),
      var(--band-image) 82% bottom / auto calc(100% + var(--header-height)) no-repeat,
      var(--bg);
  }

  .inner {
    padding-block: 1rem;
  }

  h1 {
    font-size: 2.75rem;
  }
}
</style>
