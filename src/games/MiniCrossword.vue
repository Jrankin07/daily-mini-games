<template>
  <div class="page">
    <header class="topBar panel">
      <h1 class="title">MINI CROSSWORD</h1>
      <div class="btns">
        <router-link class="btn" to="/">HOME</router-link>
        <router-link class="btn" :to="dayPath">BACK TO DAY</router-link>
      </div>
    </header>

    <main class="panel content">
      <div class="soon">
        Coming soon.
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const dayPath = computed(() => `/day/${String(route.params.date || "")}`);
</script>

<style scoped>
.page {
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 18px auto 30px;
  display: grid;
  gap: 16px;
  font-family: var(--ui-font);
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
  flex-wrap: wrap;
}
.title {
  margin: 0;
  letter-spacing: 0.10em;
  font-weight: 1000;
}
.btns {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.btn {
  padding: 8px 10px;
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  font-weight: 900;
}
.content { display: grid; gap: 12px; }
.soon {
  padding: 12px;
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
  opacity: 0.9;
}
</style>
