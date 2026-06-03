<template>
  <div class="clouds" aria-hidden="true">
    <div class="cloud c1"></div>
    <div class="cloud c2"></div>
    <div class="cloud c3"></div>
    <div class="cloud c4"></div>
  </div>
</template>

<script setup>
defineProps({
  strength: { type: Number, default: 1 } // optional future use
});
</script>

<style scoped>
.clouds {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.cloud {
  position: absolute;
  top: 10%;
  width: 44vmin;
  height: 18vmin;
  border-radius: 999px;
  opacity: 0.22;
  filter: blur(0.3px);
  background:
    radial-gradient(circle at 30% 40%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.65) 35%, rgba(255,255,255,0.00) 70%),
    radial-gradient(circle at 60% 50%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.55) 35%, rgba(255,255,255,0.00) 70%),
    radial-gradient(circle at 45% 70%, rgba(255,255,255,0.80) 0%, rgba(255,255,255,0.45) 35%, rgba(255,255,255,0.00) 70%);
  box-shadow: 0 14px 30px rgba(0,0,0,0.08);
}

.c1 { top: 14%; left: -30%; transform: scale(1.05); animation: drift1 48s linear infinite; }
.c2 { top: 26%; left: -60%; transform: scale(0.85); animation: drift2 66s linear infinite; opacity: 0.18; }
.c3 { top:  8%; left: -50%; transform: scale(1.25); animation: drift3 88s linear infinite; opacity: 0.14; }
.c4 { top: 34%; left: -40%; transform: scale(0.95); animation: drift4 58s linear infinite; opacity: 0.16; }

@keyframes drift1 { 0% { transform: translateX(0) scale(1.05); } 100% { transform: translateX(160vw) scale(1.05); } }
@keyframes drift2 { 0% { transform: translateX(0) scale(0.85); } 100% { transform: translateX(170vw) scale(0.85); } }
@keyframes drift3 { 0% { transform: translateX(0) scale(1.25); } 100% { transform: translateX(190vw) scale(1.25); } }
@keyframes drift4 { 0% { transform: translateX(0) scale(0.95); } 100% { transform: translateX(150vw) scale(0.95); } }
</style>
