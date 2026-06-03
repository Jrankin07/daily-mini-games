<template>
  <div class="page">
    <header class="topBar panel">
      <h1 class="title">DAILY MINI GAMES</h1>
      <router-link class="backBtn" to="/archive">ARCHIVE</router-link>
    </header>

    <main class="content panel">
      <router-link class="bigBtn" :to="`/day/${today}`">
        PLAY TODAY
      </router-link>

      <div class="subRow">
        <router-link class="smallBtn" :to="`/day/${today}`">Today’s Hub</router-link>
        <router-link class="smallBtn" to="/archive">Archive</router-link>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const today = computed(() => todayISO());
</script>

<style scoped>
.page {
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 18px auto 30px;
  display: grid;
  gap: 16px;
}

.panel {
  background: var(--panel);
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

.title {
  margin: 0;
  letter-spacing: 0.08em;
  font-weight: 900;
}

.backBtn {
  padding: 8px 10px;
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  font-weight: 900;
}

.content {
  display: grid;
  gap: 14px;
}

.bigBtn {
  display: grid;
  place-items: center;
  padding: 18px 12px;
  font-weight: 1000;
  letter-spacing: 0.08em;
  text-decoration: none;
  color: inherit;

  border: 4px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 6px 0 var(--shadow);
}

.subRow {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.smallBtn {
  padding: 10px 12px;
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  font-weight: 900;
}
</style>
