<template>
  <SeasonBackdrop>
    <section class="wrap">
      <!-- HEADER -->
      <div class="top">
        <div class="leftTop">
          <h2 class="h">WhenTaken</h2>
          <div class="dateLine">{{ prettyDate }}</div>
        </div>

        <div class="topRight">
          <router-link class="btn linkBtn" :to="`/day/${activeDateISO}`">Back</router-link>
        </div>
      </div>

      <!-- IMAGE -->
      <div class="imageWrap panelLike">
        <template v-if="imageSrc">
          <img :src="imageSrc" alt="When was this taken?" />
        </template>
        <template v-else>
          <div class="missing">
            No image found for today’s index.<br />
            Put images in:<br />
            <b>src/assets/gameData/whentaken/images/</b>
          </div>
        </template>
      </div>

      <!-- WHERE -->
      <div class="sectionTitle">WHERE</div>
      <div class="panelLike">
        <div class="mapWrap">
          <div ref="mapEl" class="map"></div>
        </div>
        <div class="mapHint">Click anywhere on the map to place your guess</div>
      </div>

      <!-- WHEN -->
      <div class="sectionTitle">WHEN</div>
      <div class="panelLike whenBox">
        <div class="whenTop">
          <div class="whenLabel">Pick the date</div>
          <div class="whenValue">{{ guessDatePretty }}</div>
        </div>

        <input
          class="range"
          type="range"
          :min="0"
          :max="maxOffset"
          step="1"
          v-model.number="guessOffset"
          aria-label="Date slider"
        />

        <div class="whenSub">
          {{ minDatePretty }} → {{ maxDatePretty }}
        </div>
      </div>

      <!-- SUBMIT / RESULTS -->
      <div v-if="!isFinished" class="panelLike actions">
        <button class="btn big" :disabled="!canSubmit" @click="submitGuess">
          Submit Guess
        </button>
      </div>

      <div v-else class="panelLike results" role="region" aria-label="Results">
        <div class="resultsTitle">DONE ✅</div>

        <div class="resultsRow">
          <div>WHERE</div>
          <div><b>{{ whereScore }}</b>/200</div>
        </div>

        <div class="resultsRow">
          <div>WHEN</div>
          <div><b>{{ whenScore }}</b>/200</div>
        </div>

        <div class="resultsRow total">
          <div>TOTAL</div>
          <div><b>{{ totalScore }}</b>/400</div>
        </div>

        <div class="resultsTiny">
          You can go back to the day hub now.
        </div>
      </div>
    </section>
  </SeasonBackdrop>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import SeasonBackdrop from "../components/SeasonBackdrop.vue";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ADDED (only): load daily answers */
import whenTakenText from "../assets/gameData/whentaken/whentaken.txt?raw";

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
   DAILY INDEX (for choosing image line/day)
=========================== */
const START_DATE = new Date("2026-01-05T00:00:00");

function daysSinceStart(iso) {
  const d = new Date(iso + "T00:00:00");
  return Math.floor((d.getTime() - START_DATE.getTime()) / 86400000);
}

const dayIndex = computed(() => Math.max(0, daysSinceStart(activeDateISO.value)));

/* ===========================
   IMAGE LOADING (Vite-safe)
   Folder: src/assets/gameData/whentaken/images/
=========================== */
const imageModules = import.meta.glob(
  "../assets/gameData/whentaken/images/*.{png,jpg,jpeg,webp}",
  { eager: true, query: "?url", import: "default" }
);

const imageList = Object.keys(imageModules)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }))
  .map((k) => imageModules[k]);

const imageSrc = computed(() => {
  if (!imageList.length) return "";
  const i = dayIndex.value;
  return imageList[i] || "";
});

/* ===========================
   ANSWER LOADING (TXT)
   Format: 1 (lon,lat), date
=========================== */
function parseWhenTakenTxt(raw) {
  const lines = String(raw || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("#"));

  const out = [];
  for (const line of lines) {
    const m = line.match(
      /^(\d+)\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)\s*,\s*(.+)$/
    );
    if (!m) continue;

    const idx = Number(m[1]);
    const lon = Number(m[2]);
    const lat = Number(m[3]);
    const dateStr = String(m[4]).trim();
    const dt = new Date(dateStr);

    if (!Number.isFinite(idx) || !Number.isFinite(lon) || !Number.isFinite(lat) || isNaN(dt.getTime())) continue;
    out.push({ idx, lon, lat, date: dt, dateStr });
  }

  out.sort((a, b) => a.idx - b.idx);
  return out;
}

const answers = parseWhenTakenTxt(whenTakenText);

const answerForDay = computed(() => {
  const targetIdx = dayIndex.value + 1; // dayIndex 0 -> line "1"
  return answers.find((x) => x.idx === targetIdx) || null;
});

/* ===========================
   MAP (global)
=========================== */
const mapEl = ref(null);
let map = null;
let guessMarker = null;

const userGuess = ref(null);

onMounted(() => {
  map = L.map(mapEl.value, {
    worldCopyJump: true,
    minZoom: 2,
    maxZoom: 18
  }).setView([20, 0], 2);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap"
  }).addTo(map);

  map.on("click", (e) => {
    if (isFinished.value) return;

    if (guessMarker) map.removeLayer(guessMarker);
    guessMarker = L.marker(e.latlng).addTo(map);

    userGuess.value = {
      lat: e.latlng.lat,
      lng: e.latlng.lng
    };
  });

  // Load finished state (if already completed)
  const done = loadCompletedFromProgress();
  if (done) {
    isFinished.value = true;

    // keep marker if there was a stored guess (not required); lock interaction regardless
    map.off("click");
  }
});

/* ===========================
   WHEN SLIDER (2007-01-01 → today, day precision)
=========================== */
const MIN_DATE = new Date("2007-01-01T00:00:00");

function localMidnight(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

const maxDate = computed(() => localMidnight(new Date()));
const minDatePretty = computed(() =>
  localMidnight(MIN_DATE).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
);
const maxDatePretty = computed(() =>
  maxDate.value.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
);

const maxOffset = computed(() => {
  const total = maxDate.value.getTime() - localMidnight(MIN_DATE).getTime();
  return Math.max(0, Math.floor(total / 86400000));
});

// default slider value = middle-ish
const guessOffset = ref(Math.floor(maxOffset.value * 0.6));

const guessDate = computed(() => {
  const base = localMidnight(MIN_DATE).getTime();
  return new Date(base + (Number(guessOffset.value) || 0) * 86400000);
});

const guessDatePretty = computed(() =>
  guessDate.value.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
);

/* ===========================
   DAILY PROGRESS (matches Sudoku pattern)
=========================== */
const dailyProgressKey = computed(() => `dailyProgress:${activeDateISO.value}`);

function loadCompletedFromProgress() {
  try {
    const raw = localStorage.getItem(dailyProgressKey.value);
    if (!raw) return false;
    const data = JSON.parse(raw);
    const g = data?.games?.whentaken;
    if (g?.completed === true) {
      whereScore.value = Number(g.where ?? 0);
      whenScore.value = Number(g.when ?? 0);
      totalScore.value = Number(g.total ?? (whereScore.value + whenScore.value));
      return true;
    }
  } catch {}
  return false;
}

function setDailyProgressCompleted() {
  try {
    const raw = localStorage.getItem(dailyProgressKey.value);
    const data = raw ? JSON.parse(raw) : {};
    if (!data.games) data.games = {};

    data.games.whentaken = {
      completed: true,
      where: whereScore.value,
      when: whenScore.value,
      total: totalScore.value
    };

    localStorage.setItem(dailyProgressKey.value, JSON.stringify(data));
  } catch {}
}

/* ===========================
   SCORING (0–200 each)
=========================== */
const isFinished = ref(false);
const whereScore = ref(0);
const whenScore = ref(0);
const totalScore = ref(0);

const EARTH_RADIUS_KM = 6371;
const MAX_DISTANCE_KM = Math.PI * EARTH_RADIUS_KM;

function deg2rad(d) {
  return d * (Math.PI / 180);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

function scoreWhere(guess, answer) {
  const d = haversineKm(guess.lat, guess.lng, answer.lat, answer.lng);
  const raw = 200 * (1 - d / MAX_DISTANCE_KM);
  return Math.max(0, Math.round(raw));
}

function daysBetween(a, b) {
  const MS = 24 * 60 * 60 * 1000;
  const A = localMidnight(a).getTime();
  const B = localMidnight(b).getTime();
  return Math.abs(Math.floor((A - B) / MS));
}

function scoreWhen(guessD, answerD) {
  const min = localMidnight(MIN_DATE);
  const max = maxDate.value;
  const maxRange = daysBetween(min, max);
  const diff = daysBetween(guessD, answerD);

  const raw = 200 * (1 - (maxRange > 0 ? diff / maxRange : 0));
  return Math.max(0, Math.round(raw));
}

/* ===========================
   SUBMIT
=========================== */
const canSubmit = computed(() => !!userGuess.value && !isFinished.value);

function submitGuess() {
  if (isFinished.value) return;

  const a = answerForDay.value;
  if (!a || !userGuess.value) return;

  const w = scoreWhere(userGuess.value, { lat: a.lat, lng: a.lon });
  const t = scoreWhen(guessDate.value, a.date);

  whereScore.value = w;
  whenScore.value = t;
  totalScore.value = w + t;

  isFinished.value = true;
  setDailyProgressCompleted();

  // lock interaction
  if (map) map.off("click");
}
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
}

.leftTop {
  display: grid;
  gap: 4px;
}

.h {
  margin: 0;
  letter-spacing: 0.04em;
}

.dateLine {
  font-size: 12px;
  font-weight: 900;
  opacity: 0.75;
}

.topRight {
  display: flex;
  gap: 8px;
}

.btn {
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 4px 0 var(--shadow);
  font-weight: 900;
  padding: 8px 12px;
  cursor: pointer;
  color: inherit;
}
.btn:active {
  transform: translateY(2px);
  box-shadow: 0 2px 0 var(--shadow);
}
.btn.big {
  padding: 12px 18px;
}
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.linkBtn {
  text-decoration: none;
}

.panelLike {
  width: 100%;
  border: 4px solid var(--border);
  box-shadow: 0 6px 0 var(--shadow);
  background: #fff7e3;
  padding: 10px;
}

.imageWrap {
  display: grid;
  place-items: center;
}
.imageWrap img {
  max-width: 100%;
  max-height: 420px;
  object-fit: contain;
}
.missing {
  font-weight: 900;
  opacity: 0.85;
  text-align: center;
  padding: 16px 10px;
}

.sectionTitle {
  width: 100%;
  font-weight: 1000;
  letter-spacing: 0.14em;
  opacity: 0.92;
  padding: 2px 4px 0;
}

.mapWrap {
  width: 100%;
  height: 420px;
}
.map {
  width: 100%;
  height: 100%;
}
.mapHint {
  margin-top: 6px;
  font-size: 13px;
  font-weight: 800;
  opacity: 0.8;
}

.whenBox {
  display: grid;
  gap: 10px;
}

.whenTop {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  align-items: baseline;
}

.whenLabel {
  font-weight: 1000;
  letter-spacing: 0.06em;
}

.whenValue {
  font-weight: 1000;
  opacity: 0.9;
}

.range {
  width: 100%;
}

.whenSub {
  font-size: 12px;
  font-weight: 900;
  opacity: 0.75;
  text-align: center;
}

.actions {
  display: grid;
  place-items: center;
}

/* results box */
.results {
  display: grid;
  gap: 10px;
}

.resultsTitle {
  font-weight: 1000;
  letter-spacing: 0.14em;
  font-size: 18px;
}

.resultsRow {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-weight: 900;
}

.resultsRow.total {
  padding-top: 8px;
  border-top: 2px solid var(--border2);
}

.resultsTiny {
  font-size: 12px;
  font-weight: 900;
  opacity: 0.75;
}
</style>
