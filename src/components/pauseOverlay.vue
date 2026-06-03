<template>
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Paused">
    <div class="panel">
      <div class="big">PAUSED</div>
      <div class="small">{{ reasonText }}</div>

      <div class="btnRow">
        <button class="btn primary" type="button" @click="$emit('resume')">RESUME</button>
        <button class="btn" type="button" @click="$emit('back')">BACK TO DAY</button>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  reason: { type: String, default: "manual" } // "manual" | "auto"
});

const reasonText =
  props.reason === "auto"
    ? "We paused while you were away."
    : "Take your time.";
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: rgba(0,0,0,0.45);
  backdrop-filter: blur(2px);
}

.panel {
  width: min(520px, calc(100% - 28px));
  background: color-mix(in srgb, var(--panel) 92%, #fff 8%);
  border: 4px solid var(--border);
  box-shadow: 0 10px 0 var(--shadow);
  position: relative;
  padding: 16px;
}
.panel::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 2px solid var(--border2);
  pointer-events: none;
}

.big {
  font-weight: 1000;
  letter-spacing: 0.14em;
  font-size: 22px;
}

.small {
  margin-top: 8px;
  font-weight: 900;
  opacity: 0.85;
}

.btnRow {
  display: grid;
  gap: 10px;
  margin-top: 14px;
}

.btn {
  padding: 10px 12px;
  border: 3px solid var(--border);
  background: color-mix(in srgb, var(--panel) 65%, #fff 35%);
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
  letter-spacing: 0.08em;
  cursor: pointer;
  text-align: center;
}

.btn.primary {
  background: color-mix(in srgb, var(--accent) 22%, #fff 78%);
}

.btn:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 var(--shadow);
}
</style>
