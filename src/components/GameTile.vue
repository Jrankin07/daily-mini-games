<template>
  <component
    :is="to ? 'router-link' : 'div'"
    class="tile"
    :class="[
      to ? 'clickable' : 'ghost',
      state === 'done' ? 'doneTile' : '',
      state === 'progress' ? 'progressTile' : ''
    ]"
    :to="to"
    :aria-disabled="to ? 'false' : 'true'"
    @click="handleClick"
  >
    <div class="tileTop">
      <div class="tileTitle">{{ label }}</div>
      <div class="pill" :class="pillClass">{{ pillText }}</div>
    </div>

    <div class="tileSub">{{ subtitle }}</div>
  </component>
</template>

<script setup>
import { computed } from "vue";
import { playClick } from "../ui/sound.js";

const props = defineProps({
  label: { type: String, required: true },
  subtitle: { type: String, required: true },
  to: { type: String, default: null },
  state: { type: String, default: "todo" } // "todo" | "progress" | "done"
});

const pillText = computed(() => {
  if (props.state === "done") return "DONE";
  if (props.state === "progress") return "IN PROGRESS";
  return props.to ? "TODO" : "SOON";
});

const pillClass = computed(() => ({
  done: props.state === "done",
  progress: props.state === "progress",
  soon: !props.to && props.state !== "done"
}));

function handleClick() {
  if (!props.to) return;
  playClick?.();
}
</script>

<style scoped>
.tile {
  border: 3px solid var(--border);
  box-shadow: 0 4px 0 var(--shadow);
  display: grid;
  gap: 8px;
  text-decoration: none;
  color: inherit;
  user-select: none;

  background: color-mix(in srgb, var(--panel) 78%, #fff 22%);
  background-image:
    radial-gradient(
      120% 100% at 20% 0%,
      color-mix(in srgb, var(--accent) 22%, transparent) 0%,
      transparent 60%
    );
}

.clickable {
  cursor: pointer;
  transition: transform 120ms ease, box-shadow 120ms ease, filter 120ms ease;
}
.clickable:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 0 var(--shadow);
  filter: brightness(1.03);
}
.clickable:active {
  transform: translateY(1px);
  box-shadow: 0 3px 0 var(--shadow);
}

.ghost {
  opacity: 0.78;
  cursor: default;
}

.tileTop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tileTitle {
  font-weight: 1000;
  letter-spacing: 0.04em;
}

.tileSub {
  font-size: 13px;
  opacity: 0.85;
  font-weight: 800;
}

.pill {
  border: 3px solid var(--border);
  background: rgba(0,0,0,0.06);
  box-shadow: 0 3px 0 var(--shadow);
  padding: 3px 8px;
  font-weight: 1000;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.pill.done {
  background: color-mix(in srgb, var(--accent) 28%, transparent);
}

.pill.progress {
  background: color-mix(in srgb, var(--accent) 18%, rgba(0,0,0,0.06));
}

.pill.soon {
  opacity: 0.85;
}

/* DONE tile glow */
.doneTile {
  box-shadow:
    0 4px 0 var(--shadow),
    0 0 0 3px color-mix(in srgb, var(--accent) 35%, transparent),
    0 0 22px color-mix(in srgb, var(--accent) 35%, transparent);
  animation: donePop 220ms ease-out;
}

.progressTile {
  box-shadow:
    0 4px 0 var(--shadow),
    0 0 0 2px color-mix(in srgb, var(--accent) 22%, transparent);
}

@keyframes donePop {
  0%   { transform: scale(0.98); }
  60%  { transform: scale(1.01); }
  100% { transform: scale(1.00); }
}
</style>
