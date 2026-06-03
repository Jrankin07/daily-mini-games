<template>
  <SeasonBackdrop>
    <section class="wrap">
      <!-- HEADER -->
      <div class="top">
        <div class="leftTop">
          <h2 class="h">Strands</h2>

          <!-- ADDED: timer line (no other changes) -->
          <div class="timer">⏱ {{ timerText }}</div>

          <div class="dateLine">{{ prettyDate }}</div>
        </div>

        <div class="topRight">
          <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back</router-link>

          
        </div>
      </div>

      <!-- PUZZLE META -->
      <div class="panelLike meta">
        <div class="metaLeft">
          <div class="metaTitle">Find them words to fill them boards.</div>
        </div>

        <div class="metaRight">
          <div class="pill">
            Theme: <b>{{ puzzle?.themeLabel || "—" }}</b>
          </div>

          <!-- COUNT SPANGRAM AS REQUIRED (+1) -->
          <div class="pill">
            Found:
            <b>{{ foundTotalCount }}</b>/<b>{{ totalNeeded }}</b>
          </div>

        </div>
      </div>

      <!-- ERROR / MISSING -->
      <div v-if="!puzzle" class="panelLike missing">
        No Strands puzzle found for today’s index.<br />
        Put your file at:<br />
        <b>src/assets/gameData/strands/strands.txt</b>
      </div>

      <template v-else>
        <!-- BOARD -->
        <div
          class="board panelLike"
          @pointerup="endDrag"
          @pointercancel="endDrag"
          @pointerleave="endDrag"
        >
          <div class="grid" :style="{ '--cols': 6, '--rows': 8 }">
            <button
              v-for="cell in flatCells"
              :key="cell.key"
              class="cell"
              type="button"
              :class="cellClass(cell)"
              @pointerdown.prevent="startDrag(cell)"
              @pointerenter.prevent="dragEnter(cell)"
              @click="tapCell(cell)"
            >
              <div class="letter">{{ cell.ch }}</div>

              <div v-if="hintOverlayIndex.has(cell.key)" class="hintBadge">
                {{ hintOverlayIndex.get(cell.key) }}
              </div>
            </button>
          </div>

          <div class="current">
            <div class="currentLabel">CURRENT</div>
            <div class="currentWord">{{ currentWord || "—" }}</div>

            <!-- keep manual submit for tap users -->
            <button
              class="btn submitBtn"
              type="button"
              @click="submitSelection"
              :disabled="isFinished || selectedKeys.length === 0"
            >
              Submit
            </button>
          </div>
        </div>

        <!-- FOUND LISTS -->
        <div class="panelLike lists">
          <div class="listCol">
            <div class="listTitle">Found Words (Non-theme)</div>
            <div class="chips">
              <div v-for="w in nonThemeWordsFound" :key="w" class="chip ghost">
                {{ w }}
              </div>
              
            </div>
          </div>
        </div>

        <!-- DONE -->
        <div v-if="isFinished" class="panelLike doneBox" role="region" aria-label="Completed">
          <div class="doneTitle">Well Done</div>
        </div>
      </template>
    </section>
  </SeasonBackdrop>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import SeasonBackdrop from "../components/SeasonBackdrop.vue";
import { loadDailyStrandsPuzzle } from "../gamesGen/strandsGen.js";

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
   DAILY PUZZLE
=========================== */
const puzzle = computed(() => loadDailyStrandsPuzzle(activeDateISO.value));

const rows = computed(() => puzzle.value?.grid?.length || 0);
const cols = computed(() => (puzzle.value?.grid?.[0]?.length || 0));

const themeWords = computed(() => puzzle.value?.themeWords || []);
const spangram = computed(() => puzzle.value?.spangram || "");

/* normalize for matching */
function norm(s) {
  return String(s || "").toUpperCase().replace(/\s+/g, "");
}

/* ===========================
   PROGRESS SAVE
=========================== */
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
    const data = loadProgress();
    if (!data.games) data.games = {};
    data.games.strands = {
      completed: isFinished.value,

      /* ADDED: timer persistence (no other changes) */
      elapsedMs: elapsedMs.value,

      foundTheme: Array.from(foundTheme.value),
      foundSpangram: foundSpangram.value,
      nonThemeWordsFound: nonThemeWordsFound.value.slice(),
      hintTokens: hintTokens.value,
      hintedWordNorm: hintedWordNorm.value || null
    };
    localStorage.setItem(dailyProgressKey.value, JSON.stringify(data));
  } catch {}
}

/* ===========================
   TIMER (ADDED ONLY)
=========================== */
const timerText = ref("00:00");
const elapsedMs = ref(0);
let timerInterval = null;
let startEpoch = 0;

function formatMs(ms) {
  const total = Math.floor((Number(ms) || 0) / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
function startTimerFrom(ms) {
  elapsedMs.value = Math.max(0, Number(ms) || 0);
  startEpoch = Date.now() - elapsedMs.value;
  timerText.value = formatMs(elapsedMs.value);
}
function tickTimer() {
  if (isFinished.value) return;
  elapsedMs.value = Math.max(0, Date.now() - startEpoch);
  timerText.value = formatMs(elapsedMs.value);
}
function pauseTimer() {
  elapsedMs.value = Math.max(0, Date.now() - startEpoch);
  timerText.value = formatMs(elapsedMs.value);
}

/* ===========================
   BOARD CELLS
=========================== */
const flatCells = computed(() => {
  const out = [];
  const g = puzzle.value?.grid || [];
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[r].length; c++) {
      const key = `${r},${c}`;
      out.push({ r, c, key, ch: g[r][c] });
    }
  }
  return out;
});

function inBounds(r, c) {
  return r >= 0 && c >= 0 && r < rows.value && c < cols.value;
}
function isAdj(a, b) {
  const dr = Math.abs(a.r - b.r);
  const dc = Math.abs(a.c - b.c);
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

/* ===========================
   SELECTION (drag or tap)
=========================== */
const selectedKeys = ref([]);
const selectedSet = computed(() => new Set(selectedKeys.value));

const isDragging = ref(false);

/* tap mode double-tap last cell to submit */
let lastTapKey = "";
let lastTapAt = 0;
const DOUBLE_TAP_MS = 320;

function currentWordFromSelection() {
  const g = puzzle.value?.grid || [];
  let s = "";
  for (const k of selectedKeys.value) {
    const [r, c] = k.split(",").map(Number);
    if (inBounds(r, c)) s += g[r][c];
  }
  return s;
}
const currentWord = computed(() => currentWordFromSelection());

function resetSelection() {
  selectedKeys.value = [];
  clearHintOverlay();
}

function startDrag(cell) {
  if (isFinished.value) return;
  isDragging.value = true;
  selectedKeys.value = [cell.key];
  clearHintOverlay();
}

function dragEnter(cell) {
  if (!isDragging.value || isFinished.value) return;

  const keys = selectedKeys.value;
  const lastKey = keys[keys.length - 1];
  const last = parseKey(lastKey);

  // allow backtrack one step
  if (keys.length >= 2 && cell.key === keys[keys.length - 2]) {
    keys.pop();
    return;
  }

  // avoid reuse
  if (selectedSet.value.has(cell.key)) return;

  if (isAdj(last, cell)) {
    keys.push(cell.key);
  }
}

/* ✅ CHANGE: when you let go, auto-submit */
function endDrag() {
  if (!isDragging.value) return;
  isDragging.value = false;
  submitSelection();
}

function tapCell(cell) {
  if (isFinished.value) return;
  if (isDragging.value) return;

  const keys = selectedKeys.value;

  if (keys.length === 0) {
    selectedKeys.value = [cell.key];
    clearHintOverlay();
    lastTapKey = cell.key;
    lastTapAt = Date.now();
    return;
  }

  const last = parseKey(keys[keys.length - 1]);

  // double tap last letter -> submit
  if (cell.key === keys[keys.length - 1]) {
    const now = Date.now();
    if (lastTapKey === cell.key && now - lastTapAt <= DOUBLE_TAP_MS) {
      submitSelection();
      lastTapKey = "";
      lastTapAt = 0;
      return;
    }
    lastTapKey = cell.key;
    lastTapAt = now;
    return;
  }

  // allow backtrack
  if (keys.length >= 2 && cell.key === keys[keys.length - 2]) {
    keys.pop();
    lastTapKey = cell.key;
    lastTapAt = Date.now();
    return;
  }

  // must be adjacent and unused
  if (!selectedSet.value.has(cell.key) && isAdj(last, cell)) {
    keys.push(cell.key);
    lastTapKey = cell.key;
    lastTapAt = Date.now();
  }
}

function parseKey(key) {
  const [r, c] = String(key).split(",").map(Number);
  return { r, c, key };
}

/* ===========================
   FOUND SETS + HINTS
=========================== */
const foundTheme = ref(new Set());
const foundSpangram = ref(false);
const nonThemeWordsFound = ref([]);

const hintedWordNorm = ref(null);
const hintTokens = ref(0);
const hintOverlayIndex = ref(new Map());

const foundThemeCount = computed(() => foundTheme.value.size);
const totalNeeded = computed(() => themeWords.value.length + 1); // +1 for spangram
const foundTotalCount = computed(() => foundThemeCount.value + (foundSpangram.value ? 1 : 0));

const hasUnfoundTheme = computed(() => {
  for (const w of themeWords.value) {
    if (!foundTheme.value.has(norm(w))) return true;
  }
  return false;
});

/* ✅ spangram already required; now it’s also counted in totals */
const isFinished = computed(() => {
  return (
    foundSpangram.value &&
    foundThemeCount.value === themeWords.value.length &&
    themeWords.value.length > 0
  );
});

/* ===========================
   PATH MATCHING (exact)
=========================== */
function selectionMatchesPath(pathKeys) {
  if (!pathKeys || pathKeys.length !== selectedKeys.value.length) return false;
  for (let i = 0; i < pathKeys.length; i++) {
    if (pathKeys[i] !== selectedKeys.value[i]) return false;
  }
  return true;
}

function submitSelection() {
  if (isFinished.value) return;
  if (!puzzle.value) return;

  const word = currentWord.value;
  if (!word || word.length < 3) {
    resetSelection();
    return;
  }

  // 1) spangram (by PATH)
  if (
    !foundSpangram.value &&
    puzzle.value.spangramPath &&
    selectionMatchesPath(puzzle.value.spangramPath)
  ) {
    foundSpangram.value = true;
    resetSelection();
    saveProgress();
    return;
  }

  // 2) theme words (by PATH)
  const themePaths = puzzle.value.themePaths || {};
  for (const [wRaw, pathKeys] of Object.entries(themePaths)) {
    const wn = norm(wRaw);
    if (foundTheme.value.has(wn)) continue;

    if (selectionMatchesPath(pathKeys)) {
      foundTheme.value.add(wn);

      if (hintedWordNorm.value === wn) {
        hintedWordNorm.value = null;
        clearHintOverlay();
      }

      resetSelection();
      saveProgress();
      return;
    }
  }

  // 3) Non-theme word (unique) -> hints
  const wn = norm(word);
  const isThemeText = themeWords.value.some((w) => norm(w) === wn);
  const isSpangramText = norm(spangram.value) === wn;

  if (!isThemeText && !isSpangramText) {
    if (!nonThemeWordsFound.value.includes(wn)) {
      nonThemeWordsFound.value.push(wn);

      // every 3 non-theme words => +1 token
      if (nonThemeWordsFound.value.length % 3 === 0) {
        hintTokens.value += 1;
      }

      saveProgress();
    }
  }

  resetSelection();
}

/* ===========================
   HINT SYSTEM
=========================== */
function clearHintOverlay() {
  hintOverlayIndex.value = new Map();
}

function useHint() {
  if (isFinished.value) return;
  if (hintTokens.value <= 0) return;
  if (!hasUnfoundTheme.value) return;

  // choose first unfound theme word
  let targetRaw = null;
  for (const w of themeWords.value) {
    if (!foundTheme.value.has(norm(w))) {
      targetRaw = w;
      break;
    }
  }
  if (!targetRaw) return;

  const targetN = norm(targetRaw);

  // resolve path by raw key or by norm
  let resolvedPath = null;
  const direct = puzzle.value?.themePaths?.[targetRaw];
  if (direct) resolvedPath = direct;
  else {
    for (const [k, v] of Object.entries(puzzle.value?.themePaths || {})) {
      if (norm(k) === targetN) {
        resolvedPath = v;
        break;
      }
    }
  }
  if (!resolvedPath || !resolvedPath.length) return;

  hintTokens.value -= 1;

  // if already hinting same word, show order numbers else dots
  const already = hintedWordNorm.value === targetN;
  const map = new Map();
  for (let i = 0; i < resolvedPath.length; i++) {
    const k = resolvedPath[i];
    map.set(k, already ? String(i + 1) : "•");
  }
  hintOverlayIndex.value = map;
  hintedWordNorm.value = targetN;

  saveProgress();
}

/* ===========================
   CELL STYLES
=========================== */
const themeFoundCells = computed(() => {
  const set = new Set();
  const paths = puzzle.value?.themePaths || {};
  for (const [wRaw, path] of Object.entries(paths)) {
    if (foundTheme.value.has(norm(wRaw))) {
      for (const k of path) set.add(k);
    }
  }
  return set;
});

const spangramFoundCells = computed(() => {
  const set = new Set();
  if (foundSpangram.value && puzzle.value?.spangramPath) {
    for (const k of puzzle.value.spangramPath) set.add(k);
  }
  return set;
});

function cellClass(cell) {
  const k = cell.key;
  return {
    selected: selectedSet.value.has(k),
    blueFound: themeFoundCells.value.has(k),
    yellowFound: spangramFoundCells.value.has(k),
    hinted: hintOverlayIndex.value.has(k)
  };
}

/* ===========================
   LOAD SAVED PROGRESS
=========================== */
function hydrateFromSaved() {
  try {
    const data = loadProgress();
    const g = data?.games?.strands;
    if (!g) {
      // ADDED: start fresh timer if nothing saved
      startTimerFrom(0);
      return;
    }

    foundTheme.value = new Set((g.foundTheme || []).map((x) => String(x)));
    foundSpangram.value = !!g.foundSpangram;
    nonThemeWordsFound.value = (g.nonThemeWordsFound || []).map((x) => String(x));
    hintTokens.value = Number(g.hintTokens || 0);
    hintedWordNorm.value = g.hintedWordNorm ? String(g.hintedWordNorm) : null;

    // ADDED: restore timer
    startTimerFrom(Number(g.elapsedMs || 0));
  } catch {
    // ADDED: fallback
    startTimerFrom(0);
  }
}

onMounted(() => {
  hydrateFromSaved();

  // ADDED: begin ticking
  if (!timerInterval) timerInterval = setInterval(tickTimer, 1000);

  // ADDED: if already finished, freeze display
  if (isFinished.value) pauseTimer();
});

/* autosave when key state changes */
watch([foundSpangram, nonThemeWordsFound, hintTokens], () => saveProgress(), { deep: true });

// ADDED: stop timer immediately when finished
watch(isFinished, (done) => {
  if (done) {
    pauseTimer();
    saveProgress();
  }
});
</script>

<style scoped>
.wrap {
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 0 auto;
  padding: 16px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  position: relative;
  z-index: 3;
}

.top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.leftTop { display: grid; gap: 4px; }

.h { margin: 0; letter-spacing: 0.04em; }

/* ADDED: timer style */
.timer { font-weight: 900; font-size: 13px; opacity: 0.9; }

.dateLine { font-size: 12px; font-weight: 900; opacity: 0.75; }

.topRight { display: flex; gap: 8px; flex-wrap: wrap; }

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
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.linkBtn { text-decoration: none; }

/* Panels */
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
.metaTitle { font-weight: 1000; letter-spacing: 0.06em; }
.metaSub { font-weight: 900; opacity: 0.9; font-size: 13px; }
.metaRight { display: grid; gap: 6px; min-width: 240px; }
.pill {
  border: 3px solid var(--border);
  background: rgba(0,0,0,0.06);
  box-shadow: 0 3px 0 var(--shadow);
  padding: 6px 10px;
  font-weight: 1000;
}

/* Board */
.board { display: grid; gap: 12px; }

/* clean grid like your screenshot */
.grid {
  display: grid;
  grid-template-columns: repeat(var(--cols), 1fr);
  gap: 8px;
  padding: 6px;
  background: #ffffff;
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  user-select: none;
  touch-action: none;
}

/* invisible hit targets */
.cell {
  appearance: none;
  border: 0;
  background: transparent;
  box-shadow: none;
  padding: 0;
  margin: 0;
  cursor: pointer;
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
}

.letter {
  height: 100%;
  display: grid;
  place-items: center;
  font-family: var(--ui-font);
  font-weight: 1000;
  font-size: 24px;
  letter-spacing: 0.14em;
  color: #111;
  text-transform: uppercase;
}

/* selection outline */
.cell.selected {
  outline: 3px solid rgba(0,0,0,0.28);
  outline-offset: 3px;
}

/* found highlights */
.cell.blueFound::before,
.cell.yellowFound::before,
.cell.hinted::before {
  content: "";
  position: absolute;
  inset: -8px;
  border-radius: 14px;
  z-index: 0;
}
.cell.blueFound::before { background: rgba(80, 150, 255, 0.40); }
.cell.yellowFound::before { background: rgba(255, 214, 102, 0.60); }
.cell.hinted::before { background: rgba(0,0,0,0.07); }

.cell .letter { position: relative; z-index: 1; }

/* hint badge */
.hintBadge {
  position: absolute;
  right: -6px;
  top: -10px;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  border: 2px solid rgba(0,0,0,0.25);
  background: rgba(255,255,255,0.92);
  font-weight: 1000;
  font-size: 12px;
  display: grid;
  place-items: center;
  z-index: 2;
}

/* Current bar */
.current {
  display: grid;
  grid-template-columns: 90px 1fr auto;
  gap: 8px;
  align-items: center;
  padding: 8px;
  border: 3px solid var(--border);
  background: rgba(0,0,0,0.06);
  box-shadow: inset 0 2px 0 rgba(0,0,0,0.18);
}
.currentLabel { font-weight: 1000; letter-spacing: 0.14em; opacity: 0.9; }
.currentWord { font-weight: 1000; letter-spacing: 0.06em; }
.submitBtn { padding: 10px 14px; }

.hintRow { font-weight: 900; opacity: 0.9; }
.small { opacity: 0.8; font-size: 12px; margin-left: 6px; }

/* Lists */
.lists {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.listTitle { font-weight: 1000; letter-spacing: 0.12em; margin-bottom: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  border: 3px solid var(--border);
  background: rgba(80,150,255,0.22);
  box-shadow: 0 3px 0 var(--shadow);
  padding: 6px 10px;
  font-weight: 1000;
}
.chip.done { background: rgba(80,150,255,0.55); }
.chip.ghost { background: rgba(0,0,0,0.06); }

/* spangram chip */
.spangramChip {
  background: rgba(255, 214, 102, 0.28);
}
.spangramChip.done {
  background: rgba(255, 214, 102, 0.62);
}

.tiny { font-weight: 900; opacity: 0.75; font-size: 12px; }

/* Done */
.doneBox { display: grid; place-items: center; padding: 14px 10px; gap: 6px; }
.doneTitle { font-weight: 1000; letter-spacing: 0.14em; font-size: 18px; }
.doneSub { font-weight: 900; opacity: 0.9; }

.blue { color: #2f74ff; }
.yellow { color: #b88400; }

/* Mobile stack */
@media (max-width: 720px) {
  .lists { grid-template-columns: 1fr; }
  .current { grid-template-columns: 1fr; }
}
</style>
