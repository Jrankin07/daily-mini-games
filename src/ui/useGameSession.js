// src/ui/useGameSession.js
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  addElapsed,
  ensureGameEntry,
  markStarted,
  msToMMSS,
  setElapsed
} from "../gamesGen/progress.js";

/**
 * useGameSession(dateISORef, gameId)
 * - ensures progress entry exists
 * - tracks elapsed time
 * - persists elapsedMs to localStorage
 */
export function useGameSession(dateISORef, gameId) {
  const running = ref(false);
  const lastTick = ref(0);
  const elapsedMs = ref(0);

  let interval = null;

  function syncFromStorage() {
    const dateISO = dateISORef.value;
    const entry = ensureGameEntry(dateISO, gameId);
    elapsedMs.value = Number(entry.elapsedMs || 0);
  }

  function start() {
    const dateISO = dateISORef.value;
    markStarted(dateISO, gameId);
    running.value = true;
    lastTick.value = Date.now();
  }

  function pause() {
    running.value = false;
    lastTick.value = 0;
  }

  function resume() {
    start();
  }

  function setRunning(v) {
    if (v) resume();
    else pause();
  }

  function resetElapsed() {
    const dateISO = dateISORef.value;
    setElapsed(dateISO, gameId, 0);
    elapsedMs.value = 0;
  }

  const mmss = computed(() => msToMMSS(elapsedMs.value));

  onMounted(() => {
    syncFromStorage();
    start();

    interval = setInterval(() => {
      if (!running.value) return;
      const now = Date.now();

      // After pause() we zero lastTick; on resume we set it.
      if (!lastTick.value) {
        lastTick.value = now;
        return;
      }

      const delta = now - lastTick.value;
      lastTick.value = now;

      // Guard against huge deltas (sleep/wake) — pause system should stop most of this,
      // but this prevents weird jumps.
      const safeDelta = Math.min(Math.max(delta, 0), 2000);

      elapsedMs.value += safeDelta;
      addElapsed(dateISORef.value, gameId, safeDelta);
    }, 250);
  });

  onBeforeUnmount(() => {
    if (interval) clearInterval(interval);
  });

  return {
    running,
    elapsedMs,
    mmss,
    start,
    pause,
    resume,
    setRunning,
    resetElapsed,
    syncFromStorage
  };
}
