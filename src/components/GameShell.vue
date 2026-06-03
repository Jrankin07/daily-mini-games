<template>
  <SeasonBackdrop>
    <div class="page">
      <header class="topBar panel">
        <div class="leftHead">
          <h1 class="title">{{ title }}</h1>
          <div class="sub">{{ prettyDate }}</div>
        </div>

        <div class="rightHead">
          <div class="timer">⏱ {{ mmss }}</div>

          <button class="btn" type="button" @click="manualPause">PAUSE</button>
          <router-link class="btn" :to="backToDay">BACK</router-link>
        </div>
      </header>

      <main class="content">
        <section class="panel gamePanel">
          <div v-if="paused" class="hiddenArea" aria-hidden="true">
            <div class="hiddenText">Puzzle hidden while paused.</div>
          </div>

          <div v-else class="gameArea" :style="gameAreaStyle">
            <slot />
          </div>
        </section>
      </main>

      <PauseOverlay
        v-if="paused"
        :reason="pauseReason"
        @resume="resumeFromPause"
        @back="goBack"
      />
    </div>
  </SeasonBackdrop>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useGameSession } from "../ui/useGameSession.js";
import PauseOverlay from "./PauseOverlay.vue";
import SeasonBackdrop from "../components/SeasonBackdrop.vue";

const props = defineProps({
  title: { type: String, required: true },
  gameId: { type: String, required: true },
  // slight enlarge of whole game content
  scale: { type: Number, default: 1.06 }
});

const route = useRoute();
const router = useRouter();

const dateISO = computed(() => String(route.params.date || ""));
const prettyDate = computed(() => {
  const d = new Date(dateISO.value + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
});

const backToDay = computed(() => `/day/${dateISO.value}`);

const { mmss, pause, resume, running } = useGameSession(dateISO, props.gameId);

/* Pause state */
const paused = ref(false);
const pauseReason = ref("manual"); // "manual" | "auto"

function setBodyScrollLock(lock) {
  try {
    document.body.style.overflow = lock ? "hidden" : "";
  } catch {}
}

function manualPause() {
  if (paused.value) return;
  paused.value = true;
  pauseReason.value = "manual";
  pause();
}

function autoPause() {
  if (paused.value) return;
  paused.value = true;
  pauseReason.value = "auto";
  pause();
}

function resumeFromPause() {
  paused.value = false;
  pauseReason.value = "manual";
  resume();
}

function goBack() {
  router.push(backToDay.value);
}

/* Auto-pause triggers */
function onVisibility() {
  if (document.hidden) autoPause();
}
function onBlur() {
  autoPause();
}

onMounted(() => {
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("blur", onBlur);
});

onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("blur", onBlur);
});

/* Scroll lock when paused */
watch(paused, (v) => setBodyScrollLock(v), { immediate: true });

/* keep UI aligned if session stops unexpectedly */
watch(running, (v) => {
  if (!v && !paused.value) {
    paused.value = true;
    pauseReason.value = "auto";
  }
});

const gameAreaStyle = computed(() => ({
  transform: `scale(${props.scale})`,
  transformOrigin: "top center"
}));
</script>

<style scoped>
.page {
  min-height: 100vh;
  width: min(1100px, calc(100% - 24px));
  margin: 18px auto 30px;
  display: grid;
  gap: 16px;
  position: relative;
  z-index: 1;
}

.panel {
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  position: relative;
  padding: 14px;
}
.panel::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 2px solid var(--border2);
  pointer-events: none;
}

.topBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.leftHead {
  display: grid;
  gap: 4px;
}

.title {
  margin: 0;
  font-weight: 1000;
  letter-spacing: 0.10em;
}

.sub {
  font-weight: 900;
  font-size: 12px;
  opacity: 0.75;
}

.rightHead {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.timer {
  font-weight: 1000;
  letter-spacing: 0.08em;
  background: color-mix(in srgb, var(--panel) 65%, #fff 35%);
  border: 3px solid var(--border);
  box-shadow: 0 4px 0 var(--shadow);
  padding: 6px 10px;
}

.btn {
  padding: 8px 10px;
  border: 3px solid var(--border);
  background: color-mix(in srgb, var(--panel) 65%, #fff 35%);
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  font-weight: 900;
  cursor: pointer;
}
.btn:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 var(--shadow);
}

/* Center the game panel */
.content {
  display: grid;
  justify-items: center;
}

/* Panel that holds the game */
.gamePanel {
  width: min(980px, 100%);
  padding: 18px;
}

/* Center the slot content itself */
.gameArea {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 12px;
  width: 100%;
}

/* Hidden placeholder while paused */
.hiddenArea {
  border: 3px dashed color-mix(in srgb, var(--border) 55%, transparent);
  background: rgba(0,0,0,0.10);
  padding: 18px;
  min-height: 320px;
  display: grid;
  place-items: center;
}

.hiddenText {
  font-weight: 1000;
  letter-spacing: 0.08em;
  opacity: 0.85;
}
</style>
