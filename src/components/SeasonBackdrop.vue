<template>
  <div class="sb">
    <!-- Gradient always (default = blended) -->
    <div class="sbGradient" :style="gradientStyle" aria-hidden="true"></div>

    <!-- Seal image -->
    <!-- Default: crossfade current -> next -->
    <template v-if="isDefault">
      <div
        v-if="sealCurrentUrl"
        class="sbSeal"
        :style="{
          backgroundImage: `url(${sealCurrentUrl})`,
          opacity: String(1 - blendT)
        }"
        aria-hidden="true"
      ></div>

      <div
        v-if="sealNextUrl"
        class="sbSeal"
        :style="{
          backgroundImage: `url(${sealNextUrl})`,
          opacity: String(blendT)
        }"
        aria-hidden="true"
      ></div>
    </template>

    <!-- Locked season: single seal -->
    <div
      v-else-if="sealCurrentUrl"
      class="sbSeal"
      :style="{ backgroundImage: `url(${sealCurrentUrl})`, opacity: '1' }"
      aria-hidden="true"
    ></div>

    <div class="sbVignette" aria-hidden="true"></div>

    <div class="sbContent">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute } from "vue-router";
import {
  loadSeasonMode,
  getBackgroundStyleForMode,
  seasonBlendInfo,
  sealSeasonForMode
} from "../ui/seasons.js";

const route = useRoute();

const mode = ref(loadSeasonMode());
function refreshMode() {
  mode.value = loadSeasonMode();
}
onMounted(() => {
  window.addEventListener("seasonModeChanged", refreshMode);
  window.addEventListener("storage", (e) => {
    if (e?.key === "ui:seasonMode") refreshMode();
  });
});
onUnmounted(() => {
  window.removeEventListener("seasonModeChanged", refreshMode);
});

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}
function dateFromRouteOrNow() {
  const p = route?.params?.date;
  if (isISODate(p)) return new Date(String(p) + "T00:00:00");
  return new Date();
}

function normalizeSeason(s) {
  // your assets folder uses winter/spring/summer/autumn
  if (s === "fall") return "autumn";
  return s;
}

/* Seal images (Vite-safe imports) */
const sealFiles = import.meta.glob("../assets/seal/*.png", { eager: true, import: "default" });
function sealFile(season) {
  const s = normalizeSeason(season);
  const key = `../assets/seal/${s}.png`;
  return sealFiles[key] || "";
}

const isDefault = computed(() => mode.value === "default");

const gradientStyle = computed(() => {
  const d = dateFromRouteOrNow();
  return getBackgroundStyleForMode(mode.value, d);
});

const blend = computed(() => seasonBlendInfo(dateFromRouteOrNow()));
const blendT = computed(() => (isDefault.value ? blend.value.t : 0));

const sealCurrentUrl = computed(() => {
  const d = dateFromRouteOrNow();
  if (isDefault.value) return sealFile(blend.value.current);
  return sealFile(sealSeasonForMode(mode.value, d));
});

const sealNextUrl = computed(() => {
  if (!isDefault.value) return "";
  return sealFile(blend.value.next);
});
</script>

<style scoped>
.sb {
  min-height: 100vh;
}

/* Layer 1: gradient */
.sbGradient {
  position: fixed;
  inset: 0;
  z-index: 0;
}

/* Layer 2: seal image(s) */
.sbSeal {
  position: fixed;
  inset: 0;
  z-index: 1;

  background-repeat: no-repeat;
  background-size: cover;
  background-position: center bottom;

  /* IMPORTANT: do NOT animate opacity, we want “live” blending */
  transition: none;
}

/* Layer 3: readability */
.sbVignette {
  position: fixed;
  inset: 0;
  z-index: 2;
  background:
    radial-gradient(circle at 50% 30%, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.22) 70%),
    linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0.00) 45%, rgba(0,0,0,0.14) 100%);
}

.sbContent {
  position: relative;
  z-index: 3;
}
</style>
