<template>
  <SeasonBackdrop>
    <section class="wrap">
      <div class="top">
        <div class="leftTop">
          <h2 class="h">Sudoku</h2>
          <div class="timer">⏱ {{ timerText }}</div>
          <div class="dateLine">{{ prettyDate }}</div>
        </div>

        <div class="topRight">
          <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back</router-link>

          <button class="btn" type="button" @click="togglePause" :class="{ on: isPaused }" :disabled="isSolved">
            {{ isPaused ? "Resume" : "Pause" }}
          </button>

          <button class="btn" type="button" @click="toggleNoteMode" :class="{ on: noteMode }" :disabled="isPaused || isSolved">
            Notes: {{ noteMode ? "ON" : "OFF" }}
          </button>

          <button class="btn" type="button" @click="clearUserEntries" :disabled="isPaused || isSolved">
            Clear
          </button>
        </div>
      </div>

      <!-- SOLVED BANNER -->
      <div v-if="isSolved" class="solved panelLike" role="region" aria-label="Solved">
        <div class="solvedTitle">SOLVED ✅</div>
        <div class="solvedSub">Time: <b>{{ timerText }}</b></div>
      </div>

      <!-- PAUSE COVER (hides the puzzle) -->
      <div v-else-if="isPaused" class="pauseCover panelLike" role="region" aria-label="Paused">
        <div class="pauseInner">
          <div class="pauseTitle">PAUSED</div>
          <div class="pauseActions">
            <button class="pbtn big" type="button" @click="resumeFromPause">Resume</button>
          </div>
        </div>
      </div>

      <!-- Puzzle UI (hidden when paused / solved) -->
      <template v-else>
        <div class="grid" role="grid" aria-label="Sudoku grid">
          <button
            v-for="cell in cells"
            :key="cell.r + '-' + cell.c"
            class="cell"
            type="button"
            :class="cellClass(cell)"
            @click="onCellClick(cell)"
          >
            <div v-if="cell.value !== 0" class="val" :class="{ userVal: !cell.given }">
              {{ cell.value }}
            </div>

            <div v-else class="notes">
              <span
                v-for="n in 9"
                :key="n"
                class="note"
                :class="{ show: hasNote(cell.r, cell.c, n) }"
              >
                {{ n }}
              </span>
            </div>
          </button>
        </div>

        <div class="palette panelLike" aria-label="Number palette">
          <button
            v-for="n in 9"
            :key="n"
            class="pbtn"
            type="button"
            :class="{ selected: selectedDigit === n }"
            @click="onPaletteDigit(n)"
          >
            {{ n }}
          </button>

          <button class="pbtn danger" type="button" @click="eraseActive">⌫</button>
        </div>

        <p class="hint">
          Press <b>N</b> for notes, <b>Esc</b> to clear highlight, <b>P</b> to pause.
        </p>
      </template>

      <!-- ✅ ADDED (1): SOLVED MODAL OVERLAY + (2) CONFETTI -->
      <div v-if="isSolved" class="winOverlay" role="dialog" aria-label="Sudoku solved">
        <div class="winCard">
          <div class="winTitle">YOU SOLVED IT</div>
          <div class="winTime">Time: <b>{{ timerText }}</b></div>

          <div class="winBtns">
            <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back to Day</router-link>
          </div>
        </div>

        <!-- pixel confetti / sparkles -->
        <div class="confetti" aria-hidden="true">
          <span
            v-for="p in confetti"
            :key="p.id"
            class="confettiBit"
            :style="{
              left: p.x + 'vw',
              top: p.y + 'vh',
              animationDelay: p.delay + 'ms',
              transform: 'scale(' + p.s + ')'
            }"
          />
        </div>
      </div>
      <!-- ✅ END ADDED -->
    </section>
  </SeasonBackdrop>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { generateDailySudoku } from "../gamesGen/sudokuGen.js";

/* ADDED (only): seal backdrop wrapper */
import SeasonBackdrop from "../components/SeasonBackdrop.vue";

const difficulty = "insane";
const route = useRoute();

// ---------- Active date comes from the route ----------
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
  const d = new Date(activeDateISO.value + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
});

// ---------- Daily puzzle ----------
const starter = ref(Array.from({ length: 9 }, () => Array(9).fill(0)));
const solutionGrid = ref(Array.from({ length: 9 }, () => Array(9).fill(0)));

// ---------- State ----------
const userGrid = ref(Array.from({ length: 9 }, () => Array(9).fill(0)));
const notesGrid = ref(
  Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => Array(10).fill(false))
  )
);

const noteMode = ref(false);
const selectedDigit = ref(null);
const activeCell = ref({ r: 0, c: 0 });

const isPaused = ref(false);
const isSolved = ref(false);

// ---------- ✅ ADDED: confetti-lite state (no gameplay changes) ----------
const confetti = ref([]);
function makeConfetti() {
  // deterministic enough, tiny, and runs once on solve
  const bits = [];
  const count = 42;
  for (let i = 0; i < count; i++) {
    bits.push({
      id: i + "-" + Date.now(),
      x: 10 + Math.random() * 80,   // vw
      y: 8 + Math.random() * 25,    // vh (start near top)
      s: 0.7 + Math.random() * 1.4, // scale
      delay: Math.floor(Math.random() * 220)
    });
  }
  confetti.value = bits;
}
// ---------- ✅ END ADDED ----------

// ---------- Keys (PER DAY) ----------
const saveKey = computed(() => `sudoku:${activeDateISO.value}:${difficulty}:state`);
const dailyProgressKey = computed(() => `dailyProgress:${activeDateISO.value}`);

// ---------- Timer ----------
const timerText = ref("00:00");
let timerInterval = null;

const elapsedMs = ref(0);
let startEpoch = 0;

function formatMs(ms) {
  const total = Math.floor(ms / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
function tickTimer() {
  if (isPaused.value || isSolved.value) return;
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

// ---------- Save / Load ----------
function deepCopyGrid9(grid) {
  return grid.map((r) => r.slice());
}
function deepCopyNotes(notes) {
  return notes.map((row) => row.map((cell) => cell.slice()));
}

function saveState() {
  try {
    pauseTimer();
    const payload = {
      v: 1,
      dateISO: activeDateISO.value,
      difficulty,
      starter: deepCopyGrid9(starter.value),
      solution: deepCopyGrid9(solutionGrid.value),
      user: deepCopyGrid9(userGrid.value),
      notes: deepCopyNotes(notesGrid.value),
      elapsedMs: elapsedMs.value,
      noteMode: noteMode.value,
      selectedDigit: selectedDigit.value,
      activeCell: { ...activeCell.value },
      isPaused: isPaused.value,
      isSolved: isSolved.value
    };
    localStorage.setItem(saveKey.value, JSON.stringify(payload));
  } catch {}
}

function loadStateOrGenerate() {
  try {
    const raw = localStorage.getItem(saveKey.value);
    if (raw) {
      const data = JSON.parse(raw);

      if (
        data?.dateISO === activeDateISO.value &&
        data?.difficulty === difficulty &&
        data?.starter &&
        data?.user
      ) {
        starter.value = data.starter;
        solutionGrid.value = data.solution || solutionGrid.value;

        userGrid.value = data.user;
        notesGrid.value = data.notes || notesGrid.value;

        noteMode.value = !!data.noteMode;
        selectedDigit.value = data.selectedDigit ?? null;
        activeCell.value = data.activeCell ?? { r: 0, c: 0 };

        isPaused.value = !!data.isPaused;
        isSolved.value = !!data.isSolved;

        startTimerFrom(Number(data.elapsedMs || 0));
        if (isPaused.value || isSolved.value) pauseTimer();

        // ✅ ADDED: if already solved (loaded), ensure confetti exists
        if (isSolved.value && (!confetti.value || confetti.value.length === 0)) {
          makeConfetti();
        }
        // ✅ END ADDED

        return;
      }
    }
  } catch {}

  const { puzzle, solution } = generateDailySudoku(activeDateISO.value, difficulty);
  starter.value = puzzle;
  solutionGrid.value = solution;

  userGrid.value = Array.from({ length: 9 }, () => Array(9).fill(0));
  notesGrid.value = Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => Array(10).fill(false))
  );

  noteMode.value = false;
  selectedDigit.value = null;
  activeCell.value = { r: 0, c: 0 };

  isPaused.value = false;
  isSolved.value = false;

  startTimerFrom(0);
  saveState();
}

// Autosave
watch([userGrid, notesGrid, noteMode, selectedDigit, activeCell, isPaused, isSolved], () => {
  saveState();
}, { deep: true });

// ---------- Grid helpers ----------
const cells = computed(() => {
  const out = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const givenVal = starter.value[r][c];
      const given = givenVal !== 0;
      const value = given ? givenVal : userGrid.value[r][c];
      out.push({ r, c, given, value });
    }
  }
  return out;
});

function isGiven(r, c) {
  return starter.value[r][c] !== 0;
}
function hasNote(r, c, n) {
  return !!notesGrid.value[r][c][n];
}
function getValue(r, c) {
  return starter.value[r][c] !== 0 ? starter.value[r][c] : userGrid.value[r][c];
}
function isIllegal(r, c, v) {
  if (v === 0) return false;

  for (let cc = 0; cc < 9; cc++) if (cc !== c && getValue(r, cc) === v) return true;
  for (let rr = 0; rr < 9; rr++) if (rr !== r && getValue(rr, c) === v) return true;

  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let rr = br; rr < br + 3; rr++) {
    for (let cc = bc; cc < bc + 3; cc++) {
      if ((rr !== r || cc !== c) && getValue(rr, cc) === v) return true;
    }
  }
  return false;
}
function cellClass(cell) {
  const { r, c, given, value } = cell;
  const sel = activeCell.value.r === r && activeCell.value.c === c;

  const digit = selectedDigit.value;
  const highlight = digit != null && (value === digit || (value === 0 && hasNote(r, c, digit)));

  const illegal = !given && isIllegal(r, c, value);

  return {
    thickLeft: c % 3 === 0,
    thickTop: r % 3 === 0,
    givenCell: given,
    selected: sel,
    highlight,
    illegal
  };
}

// ---------- Completion ----------
function setDailyProgressCompleted() {
  try {
    const raw = localStorage.getItem(dailyProgressKey.value);
    const data = raw ? JSON.parse(raw) : {};
    if (!data.games) data.games = {};
    data.games.sudoku = { completed: true, elapsedMs: elapsedMs.value };
    localStorage.setItem(dailyProgressKey.value, JSON.stringify(data));
  } catch {}
}

function checkSolvedAndHandle() {
  const sol = solutionGrid.value;
  if (!sol || sol.length !== 9) return false;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = getValue(r, c);
      if (v === 0) return false;
      if (v !== sol[r][c]) return false;
    }
  }

  if (!isSolved.value) {
    isSolved.value = true;
    pauseTimer();
    saveState();
    setDailyProgressCompleted();

    // ✅ ADDED: trigger confetti once on solve
    makeConfetti();
    // ✅ END ADDED
  }
  return true;
}

watch(userGrid, () => {
  if (!isSolved.value) checkSolvedAndHandle();
}, { deep: true });

// ---------- Interaction ----------
function onCellClick(cell) {
  if (isPaused.value || isSolved.value) return;
  activeCell.value = { r: cell.r, c: cell.c };
  if (cell.value !== 0) selectedDigit.value = cell.value;
}
function toggleNoteMode() {
  if (isPaused.value || isSolved.value) return;
  noteMode.value = !noteMode.value;
}
function setUserValue(r, c, v) {
  userGrid.value[r][c] = v;
  if (v !== 0) for (let n = 1; n <= 9; n++) notesGrid.value[r][c][n] = false;
}
function applyDigitToActive(n) {
  if (isPaused.value || isSolved.value) return;
  const { r, c } = activeCell.value;
  if (isGiven(r, c)) return;

  if (noteMode.value) {
    if (userGrid.value[r][c] !== 0) return;
    notesGrid.value[r][c][n] = !notesGrid.value[r][c][n];
  } else {
    setUserValue(r, c, n);
  }
}
function onPaletteDigit(n) {
  if (isPaused.value || isSolved.value) return;
  selectedDigit.value = n;
  applyDigitToActive(n);
}
function eraseActive() {
  if (isPaused.value || isSolved.value) return;
  const { r, c } = activeCell.value;
  if (isGiven(r, c)) return;

  if (noteMode.value) {
    for (let n = 1; n <= 9; n++) notesGrid.value[r][c][n] = false;
  } else {
    setUserValue(r, c, 0);
  }
}
function clearUserEntries() {
  if (isPaused.value || isSolved.value) return;
  userGrid.value = Array.from({ length: 9 }, () => Array(9).fill(0));
  notesGrid.value = Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => Array(10).fill(false))
  );
  selectedDigit.value = null;
}

function togglePause() {
  if (isSolved.value) return;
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

function handleKeydown(e) {
  if (isSolved.value) return;

  if (isPaused.value) {
    if (e.key === "Enter" || e.key === " ") {
      resumeFromPause();
      e.preventDefault();
    }
    return;
  }

  const k = e.key;

  if (/^[1-9]$/.test(k)) {
    const n = Number(k);
    selectedDigit.value = n;
    applyDigitToActive(n);
    e.preventDefault();
    return;
  }

  if (k === "Backspace" || k === "Delete") {
    eraseActive();
    e.preventDefault();
    return;
  }

  if (k === "n" || k === "N") {
    toggleNoteMode();
    e.preventDefault();
    return;
  }

  if (k === "Escape") {
    selectedDigit.value = null;
    return;
  }

  if (k === "p" || k === "P") {
    pauseNow(true);
    e.preventDefault();
  }
}

function handleVisibility() {
  if (document.hidden) pauseNow(true);
  else saveState();
}

function handleBeforeUnload() {
  pauseNow(true);
  saveState();
}

onMounted(() => {
  loadStateOrGenerate();
  timerInterval = setInterval(tickTimer, 1000);

  window.addEventListener("keydown", handleKeydown);
  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("beforeunload", handleBeforeUnload);

  if (!isSolved.value) checkSolvedAndHandle();
});

onUnmounted(() => {
  saveState();
  if (timerInterval) clearInterval(timerInterval);

  window.removeEventListener("keydown", handleKeydown);
  document.removeEventListener("visibilitychange", handleVisibility);
  window.removeEventListener("beforeunload", handleBeforeUnload);
});
</script>

<style scoped>
/* ADDED (only): center + slightly enlarge the whole sudoku block */
.wrap {
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 0 auto;

  display: flex;
  flex-direction: column;
  align-items: center;

  /* THIS is the vertical centering */
  justify-content: center;

  padding: 16px 0;
  position: relative;
  z-index: 3;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
}

.leftTop { display: grid; gap: 4px; }

.timer { font-weight: 900; font-size: 13px; opacity: 0.9; }

.dateLine { font-weight: 900; font-size: 12px; opacity: 0.75; }

.h { margin: 0; letter-spacing: 0.04em; }

.topRight { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }

.btn {
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 900;
  padding: 8px 10px;
  cursor: pointer;
  color: inherit;
}
.btn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.btn.on { background: rgba(111, 155, 122, 0.22); }
.btn:disabled { opacity: 0.6; cursor: not-allowed; }

.linkBtn { text-decoration: none; display: inline-block; }

/* solved */
.solved {
  width: min(520px, 100%);
  margin-top: 8px;
  display: grid;
  place-items: center;
  padding: 16px 10px;
}
.solvedTitle { font-weight: 1000; letter-spacing: 0.12em; font-size: 20px; }
.solvedSub { margin-top: 6px; font-weight: 900; opacity: 0.9; }

/* Pause cover */
.pauseCover {
  width: min(520px, 100%);
  margin-top: 8px;
  display: grid;
  place-items: center;
  min-height: 520px;
}
.pauseInner { text-align: center; display: grid; gap: 10px; padding: 10px; }
.pauseTitle { font-weight: 1000; letter-spacing: 0.12em; font-size: 22px; }
.pauseSub { font-weight: 800; opacity: 0.85; font-size: 13px; }
.pauseActions { display: grid; place-items: center; margin-top: 6px; }
.pauseTiny { font-size: 12px; opacity: 0.75; }

/* Sudoku grid */
.grid {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  width: min(520px, 100%);
  aspect-ratio: 1 / 1;
  border: 4px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 6px 0 var(--shadow);
}

.cell {
  position: relative;
  border: 1px solid rgba(0,0,0,0.18);
  display: grid;
  place-items: center;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: pointer;
  user-select: none;
}
.cell.thickLeft { border-left: 3px solid var(--border); }
.cell.thickTop { border-top: 3px solid var(--border); }
.cell.givenCell { background: rgba(0,0,0,0.03); }
.cell.highlight { background: rgba(111,155,122,0.42); }
.cell.selected { outline: 4px solid rgba(111,155,122,0.95); outline-offset: -4px; }
.cell.illegal { box-shadow: inset 0 0 0 4px #c0392b; background: rgba(192,57,43,0.12); }

.val { font-weight: 900; font-size: 18px; color: var(--border); }
.userVal { color: var(--text); }

/* notes */
.notes {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  padding: 4px;
}
.note {
  font-size: 10px;
  display: grid;
  place-items: center;
  font-weight: 800;
  visibility: hidden;
  color: rgba(0,0,0,0.8);
}
.note.show { visibility: visible; }

/* palette */
.panelLike {
  margin-top: 12px;
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  background: #fff7e3;
  padding: 10px;
}

.palette {
  display: grid;
  grid-template-columns: repeat(10, minmax(36px, 1fr));
  gap: 8px;
  width: min(520px, 100%);
}

.pbtn {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 900;
  padding: 10px 0;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
}
.pbtn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.pbtn.selected { background: rgba(111,155,122,0.3); }
.pbtn.danger { background: rgba(0,0,0,0.06); }
.pbtn.big { width: min(240px, 100%); padding: 12px 0; }

.hint { width: min(520px, 100%); margin: 10px 0 0; font-size: 13px; opacity: 0.85; }

/* ✅ ADDED (1): win overlay modal */
.winOverlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(2px);
}

.winCard {
  width: min(520px, calc(100% - 24px));
  border: 4px solid var(--border);
  box-shadow: 0 10px 0 var(--shadow);
  background: #fff7e3;
  position: relative;
  padding: 18px 14px;
  text-align: center;
}
.winCard::after {
  content: "";
  position: absolute;
  inset: 7px;
  border: 2px solid var(--border2);
  pointer-events: none;
}

.winTitle {
  font-weight: 1000;
  letter-spacing: 0.14em;
  font-size: 22px;
}

.winTime {
  margin-top: 8px;
  font-weight: 900;
  opacity: 0.9;
}

.winBtns {
  margin-top: 14px;
  display: grid;
  place-items: center;
}

/* ✅ ADDED (2): confetti-lite (pixel sparkles) */
.confetti {
  position: fixed;
  inset: 0;
  z-index: 10000;
  pointer-events: none;
}

.confettiBit {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 2px solid rgba(255,255,255,0.9);
  background: rgba(111,155,122,0.75);
  box-shadow: 0 6px 0 rgba(0,0,0,0.18);
  animation: confettiFall 980ms ease-out forwards;
}

@keyframes confettiFall {
  0%   { opacity: 0; transform: translateY(-10px) rotate(0deg) scale(1); }
  15%  { opacity: 1; }
  100% { opacity: 0; transform: translateY(55vh) rotate(160deg) scale(0.9); }
}
</style>
