<template>
  <div class="page">
    <header class="topBar panel">
      <div class="leftHead">
        <h1 class="title">TODAY</h1>
        <div class="sub">{{ prettyToday }}</div>
      </div>

      <router-link class="backBtn" to="/archive">ARCHIVE</router-link>
    </header>

    <main class="content panel">
      <!-- Progress -->
      <div class="progressCard">
        <div class="progressTop">
          <div class="progressTitle">Daily Progress</div>
          <div class="progressCount">{{ completedCount }}/{{ totalCount }} completed</div>
        </div>

        <div class="barOuter" aria-label="Progress bar">
          <div class="barInner" :style="{ width: progressPct + '%' }"></div>
        </div>

        <div class="progressHint">
          Complete all games to fill today’s archive pie.
        </div>
      </div>

      <!-- Tiles (every game, every day) -->
      <div class="tileRow">
        <component
          v-for="g in tiles"
          :key="g.id"
          :is="g.to ? 'router-link' : 'div'"
          class="tile"
          :class="[
            g.to ? '' : 'ghost',
            g.done ? 'doneTile' : ''
          ]"
          :to="g.to"
          :aria-disabled="g.to ? 'false' : 'true'"
        >
          <div class="tileTop">
            <div class="tileTitle">{{ g.label }}</div>
            <div class="pill" :class="{ done: g.done, soon: !g.to && !g.done }">
              {{ g.done ? "DONE" : (g.to ? "TODO" : "SOON") }}
            </div>
          </div>

          <div class="tileSub">{{ g.sub }}</div>
        </component>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { getDailyGames, gameRouteFor, labelFor } from "../gamesGen/dailyPack.js";

function todayISOFn() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const todayISO = computed(() => todayISOFn());

const prettyToday = computed(() => {
  const d = new Date(todayISO.value + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
});

function loadProgress(iso) {
  try {
    const raw = localStorage.getItem(`dailyProgress:${iso}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function msToMMSS(ms) {
  const total = Math.floor((Number(ms) || 0) / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

const daily = computed(() => getDailyGames(todayISO.value));
const progressObj = computed(() => loadProgress(todayISO.value));

const totalCount = computed(() => daily.value.games.length);

const completedCount = computed(() => {
  const games = progressObj.value?.games || {};
  let n = 0;
  for (const id of daily.value.games) {
    if (games?.[id]?.completed === true) n++;
  }
  return n;
});

const progressPct = computed(() => {
  if (totalCount.value === 0) return 0;
  return Math.round((completedCount.value / totalCount.value) * 100);
});

const tiles = computed(() => {
  const gamesProgress = progressObj.value?.games || {};

  return daily.value.games.map((id) => {
    const done = gamesProgress?.[id]?.completed === true;
    const to = gameRouteFor(todayISO.value, id);

    let sub = "Not completed";
    if (done) sub = `Completed • ${msToMMSS(gamesProgress?.[id]?.elapsedMs ?? 0)}`;
    else if (!to) sub = "Coming soon";

    return {
      id,
      label: labelFor(id),
      done,
      to,
      sub
    };
  });
});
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

.leftHead {
  display: grid;
  gap: 4px;
}

.title {
  margin: 0;
  letter-spacing: 0.10em;
  font-weight: 1000;
}

.sub {
  font-weight: 900;
  font-size: 12px;
  opacity: 0.75;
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
  gap: 12px;
}

/* Progress card */
.progressCard {
  padding: 12px;
  background: #fff7e3;
  border: 3px solid var(--border);
  box-shadow: 0 4px 0 var(--shadow);
  display: grid;
  gap: 10px;
}

.progressTop {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.progressTitle {
  font-weight: 1000;
  letter-spacing: 0.04em;
}

.progressCount {
  font-weight: 1000;
  opacity: 0.85;
}

.barOuter {
  height: 16px;
  border: 3px solid var(--border);
  background: rgba(0, 0, 0, 0.08);
  box-shadow: inset 0 2px 0 rgba(0, 0, 0, 0.18);
  position: relative;
  overflow: hidden;
}

.barInner {
  height: 100%;
  background: var(--accent);
  width: 0%;
  transition: width 180ms ease;
}

.progressHint {
  font-size: 13px;
  opacity: 0.8;
  font-weight: 800;
}

/* Tiles */
.tileRow {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 12px;
}

.tile {
  padding: 12px;
  background: #fff7e3;
  border: 3px solid var(--border);
  box-shadow: 0 4px 0 var(--shadow);
  text-decoration: none;
  color: inherit;
  display: grid;
  gap: 8px;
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
  background: rgba(111, 155, 122, 0.28);
}
.pill.soon {
  opacity: 0.85;
}

.ghost {
  opacity: 0.78;
  cursor: default;
}

/* DONE tile glow + subtle pop */
.doneTile {
  box-shadow:
    0 4px 0 var(--shadow),
    0 0 0 3px rgba(111,155,122,0.35),
    0 0 22px rgba(111,155,122,0.35);
  animation: donePop 220ms ease-out;
}

@keyframes donePop {
  0%   { transform: scale(0.98); }
  60%  { transform: scale(1.01); }
  100% { transform: scale(1.00); }
}
</style>
