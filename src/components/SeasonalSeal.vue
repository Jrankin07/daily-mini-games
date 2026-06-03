<template>
  <div class="sealLayer" aria-hidden="true">
    <img
      v-if="sealSrc"
      class="seal"
      :src="sealSrc"
      alt=""
      draggable="false"
    />
  </div>
</template>

<script setup>
import { computed } from "vue";

/**
 * Props:
 * - season: "winter" | "spring" | "summer" | "fall"
 * - dateISO: YYYY-MM-DD (future use)
 */
const props = defineProps({
  season: { type: String, required: true },
  dateISO: { type: String, required: true }
});

/**
 * This is the ONLY place that decides image filenames.
 * You will drop images in later without touching logic.
 */
const sealSrc = computed(() => {
  const map = {
    winter: "/assets/seal/winter.png",
    spring: "/assets/seal/spring.png",
    summer: "/assets/seal/summer.png",
    fall: "/assets/seal/fall.png"
  };
  return map[props.season] || null;
});
</script>

<style scoped>
.sealLayer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: grid;
  place-items: end center;
  padding-bottom: 6vh;
}

.seal {
  max-width: min(380px, 80vw);
  opacity: 0.95;
  filter: drop-shadow(0 6px 0 rgba(0,0,0,0.25));
  animation: bob 6s ease-in-out infinite;
}

@keyframes bob {
  0%   { transform: translateY(0px); }
  50%  { transform: translateY(6px); }
  100% { transform: translateY(0px); }
}
</style>
