<template>
  <section class="panel" :class="variant">
    <slot />
  </section>
</template>

<script setup>
defineProps({
  variant: { type: String, default: "page" } // "page" | "card" | "tile"
});
</script>

<style scoped>
.panel {
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  position: relative;
  padding: 14px;
  background: color-mix(in srgb, var(--panel) 88%, transparent);
}
.panel::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 2px solid var(--border2);
  pointer-events: none;
}

/* hierarchy */
.panel.card {
  border-width: 3px;
  box-shadow: 0 4px 0 var(--shadow);
  padding: 12px;
}
.panel.tile {
  border-width: 3px;
  box-shadow: 0 4px 0 var(--shadow);
  padding: 12px;
}
</style>
