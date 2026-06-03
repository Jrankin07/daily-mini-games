<!-- src/views/Connections.vue -->
<template>
  <SeasonBackdrop>
    <section class="wrap">
      <!-- HEADER -->
      <div class="top">
        <div class="leftTop">
          <h2 class="h">Connections</h2>
          <div class="timer">⏱ {{ timerText }}</div>
          <div class="dateLine">{{ prettyDate }}</div>
        </div>

        <div class="topRight">
          <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back</router-link>

          <button class="btn" type="button" @click="togglePause" :class="{ on: isPaused }" :disabled="isFinished">
            {{ isPaused ? "Resume" : "Pause" }}
          </button>
        </div>
        <div v-if="oneAwayFlash" class="oneAwayPill" role="status" aria-live="polite">
          ONE AWAY
        </div>

      </div>

      <!-- META -->
      <div class="panelLike meta">
        <div class="metaLeft">
          <div class="metaTitle">Find 4 groups of 4.</div>
          <div class="metaSub">
            Select 4 tiles and submit. You have <b>{{ maxMistakes }}</b> mistakes.
          </div>
          <div class="metaSubSub">
            4.
          </div>
        </div>

        <div class="metaRight">
          <div class="pill">Solved: <b>{{ solvedCount }}</b>/4</div>
          <div class="pill">Mistakes: <b>{{ mistakes }}</b>/{{ maxMistakes }}</div>
        </div>
      </div>

      <!-- MISSING -->
      <div v-if="!puzzle" class="panelLike missing">
        No Connections puzzle found for today’s index.<br />
        Put your file at:<br />
        <b>src/assets/gameData/connections/connections.txt</b>
      </div>

      <!-- PAUSE COVER -->
      <div v-else-if="isPaused" class="pauseCover panelLike" role="region" aria-label="Paused">
        <div class="pauseInner">
          <div class="pauseTitle">PAUSED</div>
          <div class="pauseActions">
            <button class="pbtn big" type="button" @click="resumeFromPause">Resume</button>
          </div>
        </div>
      </div>

      <template v-else>
        <!-- SOLVED GROUPS STACK -->
        <div v-if="solvedGroups.length" class="solvedStack">
          <div
            v-for="g in solvedGroups"
            :key="g.key"
            class="solvedRow"
            :class="g.difficultyClass"
          >
            <div class="solvedLabel">{{ g.label }}</div>
            <div class="solvedWords">{{ g.words.join(" • ") }}</div>
          </div>
        </div>

        <!-- GRID -->
        <div class="gridWrap panelLike">
          <div class="grid" :class="{ shake: shakeIt }">
            <button
              v-for="t in tiles"
              :key="t.id"
              class="tile"
              type="button"
              :disabled="t.locked || isFinished"
              :class="tileClass(t)"
              @click="toggleTile(t)"
            >
              {{ t.word }}
            </button>
          </div>
        </div>

        <!-- ACTIONS -->
        <div class="actionsRow panelLike">
          <button class="pbtn" type="button" @click="deselectAll" :disabled="selectedIds.length === 0 || isFinished">
            Deselect
          </button>

          <button class="pbtn" type="button" @click="shuffleTiles" :disabled="isFinished">
            Shuffle
          </button>

          <button
            class="pbtn primary"
            type="button"
            @click="submitSelection"
            :disabled="isFinished || selectedIds.length !== 4"
          >
            Submit
          </button>
        </div>

        <div v-if="errorMsg" class="panelLike errorBox">{{ errorMsg }}</div>

        <!-- DONE -->
        <div v-if="isFinished" class="panelLike doneBox" role="region" aria-label="Completed">
          <div class="doneTitle">{{ solvedCount === 4 ? "SOLVED ✅" : "DONE" }}</div>
          <div class="doneSub">
            Time: <b>{{ timerText }}</b> • Mistakes: <b>{{ mistakes }}</b>/{{ maxMistakes }}
          </div>

          <div v-if="solvedCount !== 4" class="revealNote">
            Answers revealed because you hit {{ maxMistakes }} mistakes.
          </div>
        </div>
      </template>
    </section>
  </SeasonBackdrop>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import SeasonBackdrop from "../components/SeasonBackdrop.vue";
import { loadDailyConnectionsPuzzle, stableShuffle } from "../gamesGen/connectionsGen.js";

/* ===========================
   DATE / ROUTE
=========================== */
const route = useRoute();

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
const activeDateISO = computed(() => {
  const p = String(route.params.date || "");
  return isISODate(p) ? p : todayISO();
});
const prettyDate = computed(() => {
  return new Date(activeDateISO.value + "T00:00:00").toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
});

/* ===========================
   PUZZLE
=========================== */
const puzzle = computed(() => loadDailyConnectionsPuzzle(activeDateISO.value));

/* ===========================
   TIMER + PAUSE
=========================== */
const isPaused = ref(false);
const isFinished = ref(false);

const timerText = ref("00:00");
let timerInterval = null;
const elapsedMs = ref(0);
let startEpoch = 0;

const oneAwayFlash = ref(false);
let oneAwayTimer = null;

function flashOneAway() {
  oneAwayFlash.value = true;
  if (oneAwayTimer) clearTimeout(oneAwayTimer);
  oneAwayTimer = setTimeout(() => {
    oneAwayFlash.value = false;
  }, 900);
}

function formatMs(ms) {
  const total = Math.floor(ms / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
function tickTimer() {
  if (isPaused.value || isFinished.value) return;
  elapsedMs.value = Math.max(0, Date.now() - startEpoch);
  timerText.value = formatMs(elapsedMs.value);
}
function startTimerFrom(ms) {
  elapsedMs.value = Math.max(0, Number(ms) || 0);
  startEpoch = Date.now() - elapsedMs.value;
  timerText.value = formatMs(elapsedMs.value);
}
function pauseTimer() {
  elapsedMs.value = Math.max(0, Date.now() - startEpoch);
  timerText.value = formatMs(elapsedMs.value);
}
function resumeTimer() {
  startEpoch = Date.now() - elapsedMs.value;
}
function togglePause() {
  if (isFinished.value) return;
  if (isPaused.value) resumeFromPause();
  else pauseNow(true);
}
function pauseNow(shouldSave = true) {
  if (isPaused.value) return;
  isPaused.value = true;
  pauseTimer();
  if (shouldSave) saveState();
}
function resumeFromPause() {
  if (!isPaused.value) return;
  isPaused.value = false;
  resumeTimer();
  saveState();
}
function handleVisibility() {
  if (document.hidden) pauseNow(true);
  else saveState();
}

/* ===========================
   STATE + SAVE
=========================== */
const saveKey = computed(() => `connections:${activeDateISO.value}:state`);
const dailyProgressKey = computed(() => `dailyProgress:${activeDateISO.value}`);

function loadProgress() {
  try {
    const raw = localStorage.getItem(dailyProgressKey.value);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    const dp = loadProgress();
    if (!dp.games) dp.games = {};
    dp.games.connections = {
      completed: isFinished.value,
      elapsedMs: elapsedMs.value
    };
    localStorage.setItem(dailyProgressKey.value, JSON.stringify(dp));
  } catch {}
}

function saveState() {
  try {
    pauseTimer();
    const payload = {
      v: 1,
      dateISO: activeDateISO.value,
      elapsedMs: elapsedMs.value,
      isPaused: isPaused.value,
      isFinished: isFinished.value,
      mistakes: mistakes.value,
      solvedGroupKeys: solvedGroups.value.map((g) => g.key),
      lockedIds: tiles.value.filter((t) => t.locked).map((t) => t.id),
      tileOrder: tiles.value.map((t) => t.id) // preserve shuffle order
    };
    localStorage.setItem(saveKey.value, JSON.stringify(payload));
    saveProgress();
  } catch {}
}

/* ===========================
   BUILD TILES
=========================== */
function normWord(w) {
  return String(w || "").trim().toUpperCase();
}

const tiles = ref([]); // {id, word, locked}
const selectedIds = ref([]);
const mistakes = ref(0);
const maxMistakes = 4;

const solvedGroups = ref([]); // { key, label, words, difficultyClass }

const solvedCount = computed(() => solvedGroups.value.length);

const errorMsg = ref("");
const shakeIt = ref(false);
let shakeTimer = null;

function shake() {
  shakeIt.value = true;
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => (shakeIt.value = false), 260);
}

function tileClass(t) {
  const sel = selectedIds.value.includes(t.id);
  return { selected: sel, locked: t.locked };
}

function deselectAll() {
  selectedIds.value = [];
  errorMsg.value = "";
}

function toggleTile(t) {
  if (t.locked || isFinished.value) return;

  errorMsg.value = "";

  const idx = selectedIds.value.indexOf(t.id);
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1);
    return;
  }
  if (selectedIds.value.length >= 4) return;
  selectedIds.value.push(t.id);
}

function shuffleTiles() {
  if (isFinished.value) return;
  // only shuffle UNLOCKED tiles, keep locked tiles in-place-ish by rebuilding list
  const locked = tiles.value.filter((t) => t.locked);
  const open = tiles.value.filter((t) => !t.locked);
  const shuffledOpen = stableShuffle(open, activeDateISO.value + "|shuffle|" + Date.now());
  tiles.value = [...locked, ...shuffledOpen];
  deselectAll();
  saveState();
}

/* ===========================
   CHECK GROUPS
=========================== */
function groupDifficultyClass(i) {
  // 0..3 (optional) -> cosmetic
  if (i === 0) return "d0";
  if (i === 1) return "d1";
  if (i === 2) return "d2";
  return "d3";
}

function revealAllAnswers() {
  // lock everything and show all groups
  const groups = puzzle.value?.groups || [];
  solvedGroups.value = groups.map((g, idx) => ({
    key: g.key,
    label: g.label,
    words: g.words.slice(),
    difficultyClass: groupDifficultyClass(g.difficultyIndex ?? idx)
  }));
  tiles.value = tiles.value.map((t) => ({ ...t, locked: true }));
  selectedIds.value = [];
  isFinished.value = true;
  pauseTimer();
  saveState();
}

function submitSelection() {
  if (isFinished.value) return;
  if (!puzzle.value) return;

  if (selectedIds.value.length !== 4) return;

  const chosen = selectedIds.value
    .map((id) => tiles.value.find((t) => t.id === id))
    .filter(Boolean);

  const chosenSet = new Set(chosen.map((t) => normWord(t.word)));

  // Already locked check
  if (chosen.some((t) => t.locked)) {
    errorMsg.value = "Those tiles are already solved.";
    deselectAll();
    return;
  }

  const groups = puzzle.value.groups || [];
  const remaining = groups.filter((g) => !solvedGroups.value.some((sg) => sg.key === g.key));

  let matched = null;
  for (const g of remaining) {
    const gSet = new Set(g.words.map(normWord));
    if (gSet.size !== 4) continue;

    let ok = true;
    for (const w of gSet) {
      if (!chosenSet.has(w)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      matched = g;
      break;
    }
  }

  if (matched) {
    // lock those tiles
    const idsToLock = new Set(chosen.map((t) => t.id));
    tiles.value = tiles.value.map((t) => (idsToLock.has(t.id) ? { ...t, locked: true } : t));

    const idx = solvedGroups.value.length;
    solvedGroups.value.push({
      key: matched.key,
      label: matched.label,
      words: matched.words.slice(),
      difficultyClass: groupDifficultyClass(matched.difficultyIndex ?? idx)
    });

    deselectAll();

    if (solvedGroups.value.length === 4) {
      isFinished.value = true;
      pauseTimer();
      saveState();
      return;
    }

    saveState();
    return;
  }

  /* ✅ ONE-AWAY CHECK (exactly 3 from one remaining group) */
  let isOneAway = false;
  for (const g of remaining) {
    const gSet = new Set(g.words.map(normWord));
    let count = 0;
    for (const w of chosenSet) if (gSet.has(w)) count++;
    if (count === 3) {
      isOneAway = true;
      break;
    }
  }

  // wrong (or one away)
  mistakes.value += 1;
  shake();
  if (isOneAway) flashOneAway();
  errorMsg.value = isOneAway ? "One away!" : "Not a group.";
  deselectAll();

  if (mistakes.value >= maxMistakes) {
    revealAllAnswers();
    return;
  }

  saveState();
}


/* ===========================
   INIT / HYDRATE
=========================== */
function buildFreshTiles() {
  const groups = puzzle.value?.groups || [];
  const allWords = groups.flatMap((g) => g.words || []);
  const words16 = allWords.slice(0, 16).map((w) => String(w));

  const base = words16.map((w, i) => ({
    id: `t${i}-${normWord(w)}`,
    word: w,
    locked: false
  }));

  // deterministic initial shuffle per day
  tiles.value = stableShuffle(base, "connections|" + activeDateISO.value);
}

function hydrateFromSaved() {
  try {
    const raw = localStorage.getItem(saveKey.value);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data?.dateISO !== activeDateISO.value) return false;

    startTimerFrom(Number(data.elapsedMs || 0));
    isPaused.value = !!data.isPaused;
    isFinished.value = !!data.isFinished;
    mistakes.value = Number(data.mistakes || 0);

    // rebuild base tiles then apply order + locks
    buildFreshTiles();

    const order = Array.isArray(data.tileOrder) ? data.tileOrder : null;
    if (order) {
      const byId = new Map(tiles.value.map((t) => [t.id, t]));
      const ordered = [];
      for (const id of order) {
        if (byId.has(id)) ordered.push(byId.get(id));
      }
      // append any missing
      for (const t of tiles.value) {
        if (!ordered.some((x) => x.id === t.id)) ordered.push(t);
      }
      tiles.value = ordered;
    }

    const lockedIds = new Set(Array.isArray(data.lockedIds) ? data.lockedIds : []);
    tiles.value = tiles.value.map((t) => (lockedIds.has(t.id) ? { ...t, locked: true } : t));

    // solved groups from puzzle keys
    const groups = puzzle.value?.groups || [];
    const solvedKeys = new Set(Array.isArray(data.solvedGroupKeys) ? data.solvedGroupKeys : []);
    solvedGroups.value = groups
      .filter((g) => solvedKeys.has(g.key))
      .map((g, idx) => ({
        key: g.key,
        label: g.label,
        words: g.words.slice(),
        difficultyClass: groupDifficultyClass(g.difficultyIndex ?? idx)
      }));

    if (isPaused.value || isFinished.value) pauseTimer();
    return true;
  } catch {
    return false;
  }
}

onMounted(() => {
  if (!puzzle.value) return;

  const ok = hydrateFromSaved();
  if (!ok) {
    buildFreshTiles();
    startTimerFrom(0);
    saveState();
  }

  timerInterval = setInterval(tickTimer, 1000);
  document.addEventListener("visibilitychange", handleVisibility);
});

onUnmounted(() => {
  saveState();
  if (timerInterval) clearInterval(timerInterval);
  document.removeEventListener("visibilitychange", handleVisibility);
  clearTimeout(shakeTimer);
  if (oneAwayTimer) clearTimeout(oneAwayTimer);
});

/* autosave */
watch([tiles, mistakes, solvedGroups, isPaused, isFinished], () => saveState(), { deep: true });
</script>

<style scoped>
.wrap {
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 0 auto;
  padding: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
  z-index: 3;
}

/* header */
.top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}
.leftTop { display: grid; gap: 4px; }
.h { margin: 0; letter-spacing: 0.04em; }
.timer { font-weight: 900; font-size: 13px; opacity: 0.9; }
.dateLine { font-size: 12px; font-weight: 900; opacity: 0.75; }
.topRight { display: flex; gap: 10px; flex-wrap: wrap; }

.btn {
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 900;
  padding: 8px 12px;
  cursor: pointer;
  color: inherit;
}
.btn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.btn.on { background: rgba(111,155,122,0.22); }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.linkBtn { text-decoration: none; display: inline-block; }

/* panels */
.panelLike {
  width: 100%;
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  background: #fff7e3;
  padding: 10px;
}

.meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.oneAwayPill {
  border: 3px solid var(--border);
  background: rgba(0,0,0,0.06);
  box-shadow: 0 3px 0 var(--shadow);
  padding: 6px 10px;
  font-weight: 1000;
  letter-spacing: 0.08em;
  font-size: 12px;
  border-radius: 999px;
}

.metaTitle { font-weight: 1000; letter-spacing: 0.06em; }
.metaSub { font-weight: 900; opacity: 0.9; font-size: 13px; }
.metaRight { display: grid; gap: 6px; min-width: 220px; }
.pill {
  border: 3px solid var(--border);
  background: rgba(0,0,0,0.06);
  box-shadow: 0 3px 0 var(--shadow);
  padding: 6px 10px;
  font-weight: 1000;
}

.missing {
  font-weight: 900;
  opacity: 0.85;
  text-align: center;
  padding: 16px 10px;
}

/* pause */
.pauseCover {
  width: min(720px, 100%);
  margin: 0 auto;
  display: grid;
  place-items: center;
  min-height: 420px;
}
.pauseInner { text-align: center; display: grid; gap: 10px; padding: 10px; }
.pauseTitle { font-weight: 1000; letter-spacing: 0.12em; font-size: 22px; }
.pauseActions { display: grid; place-items: center; margin-top: 6px; }
.pbtn.big { width: min(240px, 100%); padding: 12px 0; }

/* solved stack */
.solvedStack { display: grid; gap: 10px; }
.solvedRow {
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  padding: 10px;
  display: grid;
  gap: 4px;
}
.solvedLabel { font-weight: 1000; letter-spacing: 0.08em; }
.solvedWords { font-weight: 900; opacity: 0.9; }

/* difficulty tint (subtle) */
.solvedRow.d0 { background: rgba(255, 210, 120, 0.8); }
.solvedRow.d1 { background: rgba(110, 210, 160, 0.8); }
.solvedRow.d2 { background: rgba(120, 190, 255, 0.8); }
.solvedRow.d3 { background: rgba(184, 67, 238, 0.8); }

/* grid */
.gridWrap { padding: 12px; }
.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.grid.shake { animation: shake 0.22s linear; }
@keyframes shake {
  0% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
  100% { transform: translateX(0); }
}

.tile {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
  padding: 16px 10px;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-radius: 14px;
  user-select: none;
}
.tile:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.tile.selected { background: rgba(0,0,0,0.08); outline: 3px solid rgba(0,0,0,0.25); outline-offset: 2px; }
.tile.locked { opacity: 0.65; cursor: not-allowed; }

/* actions */
.actionsRow {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
}

.pbtn {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
  padding: 10px 14px;
  cursor: pointer;
}
.pbtn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.pbtn:disabled { opacity: 0.6; cursor: not-allowed; }
.pbtn.primary { background: rgba(111,155,122,0.22); }

/* error + done */
.errorBox {
  border: 3px solid #7b2d2d;
  background: rgba(192,57,43,0.14);
  font-weight: 900;
  padding: 10px;
  text-align: center;
}

.doneBox {
  display: grid;
  place-items: center;
  gap: 6px;
  padding: 14px 10px;
}
.doneTitle { font-weight: 1000; letter-spacing: 0.14em; font-size: 18px; }
.doneSub { font-weight: 900; opacity: 0.9; }
.revealNote { font-weight: 900; opacity: 0.8; font-size: 12px; text-align: center; }

/* mobile */
@media (max-width: 720px) {
  .grid { gap: 8px; }
  .tile { padding: 14px 8px; font-size: 14px; }
}
</style>
