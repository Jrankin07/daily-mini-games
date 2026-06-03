<template>
  <div class="page">
    <header class="topBar panel">
      <h1 class="title">{{ title }}</h1>
      <router-link class="backBtn" to="/">BACK</router-link>
    </header>

    <main class="panel content">
        <Sudoku v-if="gameId === 'sudoku'" />

        <div v-else>
            <p>Game id: <b>{{ gameId }}</b></p>
            <p>(Game not built yet.)</p>
        </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import Sudoku from "../games/Sudoku.vue";

const route = useRoute();
const gameId = computed(() => String(route.params.id || ""));

const title = computed(() => {
  const map = {
    sudoku: "SUDOKU",
    "minicrossword": "MINI CROSSWORD",
    "whentaken": "whentaken",
    craftword: "CRAFTWORD",
    strands: "STRANDS",
    connections: "CONNECTIONS",
    "whichphoto": "WHICH PHOTO"
  };
  return map[gameId.value] ?? "GAME";
});
</script>

<style>
:root {
  --bg: #f6f0df;
  --panel: #f3e8cc;
  --border: #4a3728;
  --border2: #c9b48a;
  --shadow: rgba(0, 0, 0, 0.18);
  --text: #2b241e;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
}

.page {
  min-height: 100vh;
  width: min(1000px, calc(100% - 24px));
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
  min-height: 60vh;
}
</style>
