<template>
  <div class="particles" aria-hidden="true">
    <span v-for="n in count" :key="n" class="p" :style="styleFor(n)"></span>
  </div>
</template>

<script setup>
const props = defineProps({
  count: { type: Number, default: 28 }
});

function rand(seed) {
  // deterministic-ish pseudo random from index
  const x = Math.sin(seed * 999.123) * 10000;
  return x - Math.floor(x);
}

function styleFor(i) {
  const r1 = rand(i * 1.1);
  const r2 = rand(i * 2.2);
  const r3 = rand(i * 3.3);
  const left = Math.floor(r1 * 100);
  const top = Math.floor(r2 * 100);
  const dur = (6 + r3 * 10).toFixed(2);     // 6–16s
  const delay = (-r2 * 10).toFixed(2);      // negative delay => already in motion
  const size = (2 + r1 * 3).toFixed(0);     // 2–5px
  const drift = (6 + r2 * 12).toFixed(0);   // 6–18px

  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${size}px`,
    height: `${size}px`,
    "--dur": `${dur}s`,
    "--delay": `${delay}s`,
    "--drift": `${drift}px`
  };
}
</script>

<style scoped>
.particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.p {
  position: absolute;
  border-radius: 999px;
  background: rgba(255, 247, 227, 0.85);
  box-shadow: 0 0 0 1px rgba(0,0,0,0.08), 0 6px 14px rgba(0,0,0,0.12);
  animation: floaty var(--dur) ease-in-out infinite;
  animation-delay: var(--delay);
  opacity: 0.55;
}

@keyframes floaty {
  0%   { transform: translate(0px, 0px) scale(1); opacity: 0.35; }
  50%  { transform: translate(var(--drift), calc(var(--drift) * -0.6)) scale(1.15); opacity: 0.75; }
  100% { transform: translate(0px, 0px) scale(1); opacity: 0.35; }
}
</style>
