<template>
  <SeasonBackdrop>
    <section class="wrap">
      <div class="top">
        <div class="leftTop">
          <h2 class="h">Craftword</h2>
          <div class="timer">⏱ {{ timerText }}</div>
          <div class="dateLine">{{ prettyDate }}</div>
        </div>

        <div class="topRight">
          <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back</router-link>

          <button class="btn" type="button" @click="togglePause" :class="{ on: isPaused }">
            {{ isPaused ? "Resume" : "Pause" }}
          </button>
        </div>
      </div>

      <!-- PAUSE COVER -->
      <div v-if="isPaused" class="pauseCover panelLike" role="region" aria-label="Paused">
        <div class="pauseInner">
          <div class="pauseTitle">PAUSED</div>
          <div class="pauseActions">
            <button class="pbtn big" type="button" @click="resumeFromPause">Resume</button>
          </div>
        </div>
      </div>

      <!-- GAME -->
      <template v-else>
        <!-- puzzle selector -->
        <div class="puzzleRow panelLike">
          <button
            class="tabBtn"
            type="button"
            :class="{ active: activePuzzleNum === 1 }"
            @click="goPuzzle(1)"
          >
            Puzzle 1
            <span v-if="puzzles[0]?.solved" class="check">✓</span>
          </button>

          <button
            class="tabBtn"
            type="button"
            :disabled="!canAccess(2)"
            :class="{ active: activePuzzleNum === 2, locked: !canAccess(2) }"
            @click="goPuzzle(2)"
          >
            Puzzle 2
            <span v-if="puzzles[1]?.solved" class="check">✓</span>
          </button>

          <button
            class="tabBtn"
            type="button"
            :disabled="!canAccess(3)"
            :class="{ active: activePuzzleNum === 3, locked: !canAccess(3) }"
            @click="goPuzzle(3)"
          >
            Puzzle 3
            <span v-if="puzzles[2]?.solved" class="check">✓</span>
          </button>
        </div>

        <!-- info row -->
        <div class="infoGrid">
          <div class="ibox">
            <div class="iboxLabel">Start</div>
            <div class="iboxVal">{{ cur.start }}</div>
          </div>

          <div class="ibox">
            <div class="iboxLabel">Target</div>
            <div class="iboxVal">{{ cur.target }}</div>
          </div>

          <div class="ibox">
            <div class="iboxLabel">Par</div>
            <div class="iboxVal">{{ cur.par ?? "—" }}</div>
          </div>

          <div class="ibox">
            <div class="iboxLabel">Moves</div>
            <div class="iboxVal">{{ curMoves }}</div>
          </div>
        </div>

        <!-- main row -->
        <div class="mainGrid">
          <!-- CURRENT BOX (MOVES LIST LIVES HERE) -->
          <div class="currentBox">
            <div class="currentHeader">
              <div>
                <div class="currentLabel">Current</div>
                <div class="currentWord">{{ curWord }}</div>
                <div class="currentMove">Move: {{ lastMoveType }}</div>
              </div>

              <div class="moveCounter">
                {{ curMoves }} / {{ cur.par ?? "—" }}
              </div>
            </div>

            <div class="currentMoves">
              <div class="movesHead">
                <div class="movesTitle">Moves</div>
              </div>

              <ol class="movesList">
                <li v-for="(w, i) in curPath" :key="i" class="moveItem">
                  <span class="moveIdx">{{ i }}</span>
                  <span class="moveWord">{{ w }}</span>
                </li>
              </ol>
            </div>
          </div>

          <!-- NEXT WORD BOX -->
          <div class="nextBox">
            <div class="iboxLabel">Next word</div>
            <input
              class="wordInput"
              v-model.trim="nextWord"
              :disabled="curSolved"
              autocomplete="off"
              spellcheck="false"
              @keydown.enter.prevent="submitMove"
            />

            <div class="actionRow">
              <button class="pbtn" type="button" @click="submitMove" :disabled="curSolved">Move</button>
              <button class="pbtn" type="button" @click="undoMove" :disabled="curPath.length <= 1">Undo</button>
            </div>

            <div v-if="errorMsg" class="errorBox">{{ errorMsg }}</div>
          </div>
        </div>

        <!-- solved / score box -->
        <div v-if="curSolved || allSolved" class="solvedBox panelLike">
          <div class="solvedTitle">Well Done</div>

          <div class="solvedLine">
            Moves: <b>{{ curMoves }}</b>
            <span v-if="cur.par != null"> • Par: <b>{{ cur.par }}</b></span>
          </div>

          <div v-if="cur.par != null" class="solvedLine">
            Score:
            <b>{{ curScore > 0 ? `+${curScore}` : `${curScore}` }}</b>
          </div>

          <div v-if="allSolved" class="solvedLine">
            Final Score:
            <b>{{ cumulativeScore > 0 ? `+${cumulativeScore}` : `${cumulativeScore}` }}</b>
          </div>

          <div class="nextRow">
            <button
              v-if="curSolved && activePuzzleNum < 3 && canAccess(activePuzzleNum + 1)"
              class="pbtn"
              type="button"
              @click="goPuzzle(activePuzzleNum + 1)"
            >
              Next Puzzle
            </button>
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

// -------- route date --------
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
  const d = new Date(activeDateISO.value + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
});

// -------- timer / pause --------
const isPaused = ref(false);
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
  if (isPaused.value) return;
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

// -------- daily puzzles state --------
const activePuzzleNum = ref(1);

// puzzle structure
// { start, target, par, solved, path: [words...], lastMoveType }
const puzzles = ref([
  { start: "nat", target: "josh", par: 6, solved: false, path: ["nat"], lastMoveType: "—" },
  { start: "cat", target: "seal", par: 6, solved: false, path: ["cat"], lastMoveType: "—" },
  { start: "cold", target: "warm", par: 6, solved: false, path: ["cold"], lastMoveType: "—" }
]);

const cur = computed(() => puzzles.value[activePuzzleNum.value - 1] || puzzles.value[0]);
const curPath = computed(() => cur.value.path || []);
const curWord = computed(() => curPath.value[curPath.value.length - 1] || cur.value.start);
const curMoves = computed(() => Math.max(0, curPath.value.length - 1));
const lastMoveType = computed(() => cur.value.lastMoveType || "—");
const curSolved = computed(() => !!cur.value.solved);

const allSolved = computed(() => puzzles.value.every((p) => p.solved));

const curScore = computed(() => {
  const par = cur.value.par;
  if (par == null) return 0;
  return curMoves.value - par; // + is over par, - is under par
});

const cumulativeScore = computed(() => {
  let total = 0;
  for (const p of puzzles.value) {
    if (p.par != null) total += (Math.max(0, (p.path?.length || 1) - 1) - p.par);
  }
  return total;
});

function canAccess(n) {
  if (n <= 1) return true;
  // puzzle 2 requires puzzle 1 solved; puzzle 3 requires puzzle 2 solved
  return puzzles.value.slice(0, n - 1).every((p) => p.solved);
}

function goPuzzle(n) {
  if (!canAccess(n)) return;
  activePuzzleNum.value = n;
  nextWord.value = "";
  errorMsg.value = "";
}

// -------- move submission --------
const nextWord = ref("");
const errorMsg = ref("");

function normalizeWord(w) {
  return String(w || "").trim().toLowerCase();
}

function moveType(from, to) {
  const a = normalizeWord(from);
  const b = normalizeWord(to);
  if (!a || !b) return null;

  if (a === b) return null;

  // rearrange: same letters, different order
  const sort = (s) => s.split("").sort().join("");
  if (a.length === b.length && sort(a) === sort(b)) return "REARRANGE";

  // change 1 (same length, exactly one letter differs)
  if (a.length === b.length) {
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    if (diff === 1) return "CHANGE";
  }

  // add/remove 1
  if (b.length === a.length + 1) return "ADD";
  if (b.length === a.length - 1) return "REMOVE";

  return null;
}

/**
 * Dictionary validation hook.
 * Right now: minimal validation (letters only).
 * Later: replace this with your Merriam/real dictionary check.
 */
async function isValidDictionaryWord(w) {
  const s = normalizeWord(w);
  if (!/^[a-z]+$/.test(s)) return false;

  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(s)}`
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function submitMove() {
  errorMsg.value = "";
  if (curSolved.value) return;

  const from = curWord.value;
  const to = normalizeWord(nextWord.value);

  if (!to) {
    errorMsg.value = "Enter a word.";
    return;
  }

  const type = moveType(from, to);
  if (!type) {
    errorMsg.value = "Illegal move. Must add 1, remove 1, change 1, or rearrange.";
    return;
  }

  const ok = await isValidDictionaryWord(to);
  if (!ok) {
    errorMsg.value = "That word isn’t valid.";
    return;
  }

  // apply
  cur.value.path = [...curPath.value, to];
  cur.value.lastMoveType = type;
  nextWord.value = "";

  // solved check
  if (normalizeWord(to) === normalizeWord(cur.value.target)) {
    cur.value.solved = true;
    // auto-unlock happens via canAccess()
  }

  saveState();
}

function undoMove() {
  errorMsg.value = "";
  if (curPath.value.length <= 1) return;

  // if already solved, undoing should unsolve
  cur.value.solved = false;

  const newPath = curPath.value.slice(0, -1);
  cur.value.path = newPath;

  // recalc lastMoveType
  if (newPath.length <= 1) cur.value.lastMoveType = "—";
  else {
    const prev = newPath[newPath.length - 2];
    const last = newPath[newPath.length - 1];
    cur.value.lastMoveType = moveType(prev, last) || "—";
  }

  saveState();
}

// -------- save/load --------
const saveKey = computed(() => `craftword:${activeDateISO.value}:state`);
const dailyProgressKey = computed(() => `dailyProgress:${activeDateISO.value}`);

function saveState() {
  try {
    pauseTimer();
    const payload = {
      v: 1,
      dateISO: activeDateISO.value,
      activePuzzleNum: activePuzzleNum.value,
      puzzles: puzzles.value,
      elapsedMs: elapsedMs.value,
      isPaused: isPaused.value
    };
    localStorage.setItem(saveKey.value, JSON.stringify(payload));

    // daily progress completion only when ALL solved
    const raw = localStorage.getItem(dailyProgressKey.value);
    const dp = raw ? JSON.parse(raw) : {};
    if (!dp.games) dp.games = {};
    dp.games.craftword = { completed: allSolved.value, elapsedMs: elapsedMs.value };
    localStorage.setItem(dailyProgressKey.value, JSON.stringify(dp));
  } catch {}
}

/* ===========================
   DAILY TXT LOADER (your format)
   Folder + file:
   src/assets/gameData/craftword/craftword.txt

   Lines:
   1 1 Q love, pear
   1 1 A # (4)
=========================== */

const START_DATE = new Date("2026-01-05T00:00:00"); // change if needed

function daysSinceStart(iso) {
  const d = new Date(iso + "T00:00:00");
  return Math.floor((d.getTime() - START_DATE.getTime()) / 86400000);
}

const dayNumber = computed(() => Math.max(1, daysSinceStart(activeDateISO.value) + 1)); // 1-based

/* ===========================
   DAILY TXT LOADER (your format)
   File:
   src/assets/gameData/craftword/craftword.txt
=========================== */

const craftwordTxtModules = import.meta.glob(
  "/src/assets/gameData/craftword/*.txt",
  { eager: true, query: "?raw", import: "default" }
);

function getCraftwordText() {
  const keys = Object.keys(craftwordTxtModules);
  console.log("Craftword TXT keys:", keys);

  const exact = craftwordTxtModules["/src/assets/gameData/craftword/craftword.txt"];
  if (typeof exact === "string" && exact.trim()) return exact;

  const firstKey = keys[0];
  const firstVal = firstKey ? craftwordTxtModules[firstKey] : "";
  return typeof firstVal === "string" ? firstVal : "";
}

function puzzlesLookLikePlaceholders(ps) {
  if (!Array.isArray(ps) || ps.length !== 3) return true;
  // your placeholder defaults
  const sig = ps.map(p => `${p.start}->${p.target}`).join("|");
  return sig.includes("nat->josh") || sig.includes("cat->seal") || sig.includes("cold->warm");
}

function parseCraftwordText(raw) {
  const map = new Map(); // day -> (puzzle -> {start,target,par})

  const lines = String(raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    // Q line: "1 2 Q seal, water"
    let m = line.match(/^(\d+)\s+(\d+)\s+Q\s+(.+?)\s*,\s*(.+)$/i);
    if (m) {
      const day = Number(m[1]);
      const pz = Number(m[2]);
      const start = normalizeWord(m[3]);
      const target = normalizeWord(m[4]);

      if (!map.has(day)) map.set(day, new Map());
      const dayMap = map.get(day);

      const cur = dayMap.get(pz) || {};
      dayMap.set(pz, { ...cur, start, target });
      continue;
    }

    // A line: "1 2 A # (5)"
    m = line.match(/^(\d+)\s+(\d+)\s+A\s+#\s*\(\s*(\d+)\s*\)\s*$/i);
    if (m) {
      const day = Number(m[1]);
      const pz = Number(m[2]);
      const par = Number(m[3]);

      if (!map.has(day)) map.set(day, new Map());
      const dayMap = map.get(day);

      const cur = dayMap.get(pz) || {};
      dayMap.set(pz, { ...cur, par });
      continue;
    }
  }

  return map;
}

async function loadDaily() {
  const raw = getCraftwordText();
  const parsed = parseCraftwordText(raw);

  const day = dayNumber.value;
  const dayMap = parsed.get(day);

  const out = [];
  for (let pz = 1; pz <= 3; pz++) {
    const p = dayMap?.get(pz);
    if (!p?.start || !p?.target || typeof p?.par !== "number") {
      out.push({ start: "nat", target: "josh", par: 6 });
    } else {
      out.push({ start: p.start, target: p.target, par: p.par });
    }
  }
  return out;
}

async function loadStateOrInit() {
  // try load saved
  try {
    const raw = localStorage.getItem(saveKey.value);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.dateISO === activeDateISO.value && Array.isArray(data?.puzzles)) {
  // if old placeholder save exists, rebuild from TXT
        if (!puzzlesLookLikePlaceholders(data.puzzles)) {
          puzzles.value = data.puzzles;
          activePuzzleNum.value = Number(data.activePuzzleNum || 1);
          isPaused.value = !!data.isPaused;
          startTimerFrom(Number(data.elapsedMs || 0));
          if (isPaused.value) pauseTimer();
          return;
        }
      }

    }
  } catch {}

  // init from daily content
  const daily = await loadDaily();
  puzzles.value = daily.map((p) => ({
    start: normalizeWord(p.start),
    target: normalizeWord(p.target),
    par: Number(p.par),
    solved: false,
    path: [normalizeWord(p.start)],
    lastMoveType: "—"
  }));

  activePuzzleNum.value = 1;
  isPaused.value = false;
  startTimerFrom(0);
  saveState();
}

watch([puzzles, activePuzzleNum, isPaused], () => saveState(), { deep: true });

// -------- lifecycle --------
onMounted(async () => {
  await loadStateOrInit();
  timerInterval = setInterval(tickTimer, 1000);
  document.addEventListener("visibilitychange", handleVisibility);
});

onUnmounted(() => {
  saveState();
  if (timerInterval) clearInterval(timerInterval);
  document.removeEventListener("visibilitychange", handleVisibility);
});
</script>

<style scoped>
/* layout */
.wrap {
  min-height: 100vh;
  width: min(980px, calc(100% - 24px));
  margin: 0 auto;
  padding: 16px 0;
  position: relative;
  z-index: 3;
}

.top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.leftTop { display: grid; gap: 4px; }
.h { margin: 0; letter-spacing: 0.04em; }
.timer { font-weight: 900; font-size: 13px; opacity: 0.9; }
.dateLine { font-weight: 900; font-size: 12px; opacity: 0.75; }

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
.btn.on { background: rgba(111,155,122,0.22); }
.linkBtn { text-decoration: none; display: inline-block; }

.panelLike {
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  background: #fff7e3;
  padding: 10px;
}

/* pause */
.pauseCover {
  width: min(720px, 100%);
  margin-top: 12px;
  display: grid;
  place-items: center;
  min-height: 420px;
}
.pauseInner { text-align: center; display: grid; gap: 10px; padding: 10px; }
.pauseTitle { font-weight: 1000; letter-spacing: 0.12em; font-size: 22px; }
.pauseActions { display: grid; place-items: center; margin-top: 6px; }

/* tabs */
.puzzleRow {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}

.tabBtn {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 1000;
  padding: 10px 12px;
  cursor: pointer;
}
.tabBtn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }
.tabBtn.active { background: rgba(111,155,122,0.22); }
.tabBtn.locked { opacity: 0.6; cursor: not-allowed; }
.check { margin-left: 6px; }

/* info row */
.infoGrid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}

.ibox {
  border: 3px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,247,227,0.9) 100%);
  box-shadow: 0 4px 0 var(--shadow);
  padding: 10px;
  min-height: 62px;
}

.iboxLabel { font-weight: 1000; font-size: 12px; opacity: 0.8; }
.iboxVal { font-weight: 1000; font-size: 18px; }

/* main grid */
.mainGrid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}

/* CURRENT BOX (MOVES IN HERE) */
.currentBox {
  border: 3px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,247,227,0.9) 100%);
  box-shadow: 0 4px 0 var(--shadow);
  padding: 10px;
  display: grid;
  gap: 10px;
  min-height: 210px;
}

.currentHeader {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.currentLabel { font-weight: 1000; font-size: 12px; opacity: 0.8; }
.currentWord { font-weight: 1000; font-size: 22px; letter-spacing: 0.04em; }
.currentMove { font-weight: 900; font-size: 12px; opacity: 0.85; }

.moveCounter { font-weight: 1000; font-size: 12px; opacity: 0.8; }

.currentMoves {
  border-top: 2px solid var(--border2);
  padding-top: 8px;
  max-height: 140px;
  overflow: auto;
}

.movesHead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}

.movesTitle { font-weight: 1000; letter-spacing: 0.04em; }

.movesList {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
}

.moveItem {
  display: grid;
  grid-template-columns: 22px 1fr;
  gap: 10px;
  font-weight: 900;
  font-size: 13px;
}

.moveIdx { opacity: 0.7; }
.moveWord { font-weight: 1000; }

/* next box */
.nextBox {
  border: 3px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,247,227,0.9) 100%);
  box-shadow: 0 4px 0 var(--shadow);
  padding: 10px;
  display: grid;
  gap: 10px;
  align-content: start;
}

.wordInput {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: inset 0 2px 0 rgba(0,0,0,0.12);
  padding: 10px;
  font-weight: 1000;
  font-size: 16px;
  outline: none;
}

.actionRow {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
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
.pbtn.big { width: min(240px, 100%); }

.errorBox {
  border: 3px solid #7b2d2d;
  background: rgba(192,57,43,0.14);
  padding: 10px;
  font-weight: 900;
}

/* solved box */
.solvedBox {
  display: grid;
  gap: 6px;
}

.solvedTitle { font-weight: 1000; letter-spacing: 0.08em; font-size: 18px; }
.solvedLine { font-weight: 900; font-size: 13px; opacity: 0.9; }
.nextRow { margin-top: 6px; }
.tinyHint { margin-top: 6px; font-size: 12px; opacity: 0.75; }

@media (max-width: 820px) {
  .infoGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mainGrid { grid-template-columns: 1fr; }
}
</style>
