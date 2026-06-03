<template>
  <div class="page">
    <header class="topBar panel">
      <h1 class="title">ARCHIVE</h1>
      <router-link class="backBtn" to="/">HOME</router-link>
    </header>

    <main class="content panel">
      <div v-if="days.length === 0" class="empty">
        No days yet.
      </div>

      <div class="dayRow" v-for="d in days" :key="d.date" @click="goDay(d.date)">
        <div
          class="pie"
          :class="{ done: d.completed === d.total && d.total > 0 }"
          :style="{ '--p': d.total ? d.completed / d.total : 0 }"
        ></div>

        <div class="dayText">
          <div class="dayDate">{{ formatDate(d.date) }}</div>
          <div class="daySub">{{ d.completed }}/{{ d.total }} completed</div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { START_DATE_ISO, getDailyGames } from "../gamesGen/dailyPack.js";

const router = useRouter();

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function addDays(iso, deltaDays) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function compareISO(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function loadProgress(iso) {
  try {
    const raw = localStorage.getItem(`dailyProgress:${iso}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function countCompletedForDay(iso) {
  const daily = getDailyGames(iso);
  const total = daily.games.length;

  const prog = loadProgress(iso);
  const games = prog?.games || {};

  let completed = 0;
  for (const id of daily.games) {
    if (games?.[id]?.completed === true) completed++;
  }
  return { completed, total };
}

const days = computed(() => {
  const out = [];
  const start = isISODate(START_DATE_ISO) ? START_DATE_ISO : "2026-01-05";
  const end = todayISO();

  let cur = end;
  while (compareISO(cur, start) >= 0) {
    const { completed, total } = countCompletedForDay(cur);
    out.push({ date: cur, completed, total });
    cur = addDays(cur, -1);
  }

  return out;
});

function goDay(dateISO) {
  router.push(`/day/${dateISO}`);
}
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
  background: rgba(255, 247, 227, 0.92);
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  font-weight: 900;
}

.content {
  display: grid;
  gap: 10px;
}

.empty {
  padding: 12px;
  border: 3px solid var(--border);
  background: rgba(255, 247, 227, 0.92);
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
}

.dayRow {
  display: grid;
  grid-template-columns: 52px 1fr;
  gap: 12px;
  align-items: center;
  padding: 12px;
  background: rgba(255, 247, 227, 0.92);
  border: 3px solid var(--border);
  box-shadow: 0 4px 0 var(--shadow);
  cursor: pointer;
}

.dayDate { font-weight: 900; }
.daySub { font-size: 13px; opacity: 0.85; }

.pie {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  background:
    conic-gradient(var(--accent) calc(var(--p) * 1turn), rgba(0,0,0,0.12) 0);
  border: 3px solid var(--border);
  position: relative;
}
.pie::after {
  content: "";
  position: absolute;
  inset: 9px;
  background: rgba(255, 247, 227, 0.92);
  border-radius: 999px;
  border: 2px solid rgba(0,0,0,0.12);
}
.pie.done::before {
  content: "✓";
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-weight: 900;
  color: var(--border);
  z-index: 1;
}
</style>
