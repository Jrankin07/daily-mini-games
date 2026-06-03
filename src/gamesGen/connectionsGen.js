// src/gamesGen/connectionsGen.js
// Loads daily Connections puzzle from:
//   src/assets/gameData/connections/connections.txt
//
// Supports formats:
// A)
//   1 1 GROUP Animals | dog, cat, horse, sheep
//   1 2 GROUP Colors  | red, blue, green, yellow
//   ...
// B)
//   DAY 1
//   GROUP: Animals | dog, cat, horse, sheep
//   GROUP: Colors | ...
//
// Returns:
// { groups: [{key,label,words,difficultyIndex?}], allWords: [..] }

const START_DATE = new Date("2026-01-05T00:00:00");

function daysSinceStart(iso) {
  const d = new Date(iso + "T00:00:00");
  return Math.floor((d.getTime() - START_DATE.getTime()) / 86400000);
}

function dayNumberFromISO(iso) {
  return Math.max(1, daysSinceStart(iso) + 1); // 1-based
}

function norm(s) {
  return String(s || "").trim();
}

function splitWordsList(s) {
  return String(s || "")
    .split(",")
    .map((x) => norm(x))
    .filter(Boolean);
}

/* Vite raw import */
const connectionsTxtModules = import.meta.glob(
  "/src/assets/gameData/connections/*.txt",
  { eager: true, query: "?raw", import: "default" }
);

function getConnectionsText() {
  const keys = Object.keys(connectionsTxtModules);
  const exact = connectionsTxtModules["/src/assets/gameData/connections/connections.txt"];
  if (typeof exact === "string" && exact.trim()) return exact;

  const firstKey = keys[0];
  const firstVal = firstKey ? connectionsTxtModules[firstKey] : "";
  return typeof firstVal === "string" ? firstVal : "";
}

function parseConnectionsText(raw) {
  const byDay = new Map(); // day -> groups[]

  const lines = String(raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let curDay = null;

  for (const line of lines) {
    // DAY block form: "DAY 3"
    let m = line.match(/^DAY\s+(\d+)\s*$/i);
    if (m) {
      curDay = Number(m[1]);
      if (!byDay.has(curDay)) byDay.set(curDay, []);
      continue;
    }

    // Format A: "1 2 GROUP Label | a, b, c, d"
    m = line.match(/^(\d+)\s+(\d+)\s+GROUP\s+(.+?)\s*\|\s*(.+)$/i);
    if (m) {
      const day = Number(m[1]);
      const idx = Number(m[2]); // 1..4
      const label = norm(m[3]);
      const words = splitWordsList(m[4]).slice(0, 4);
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push({
        key: `d${day}-g${idx}-${label.toUpperCase()}`,
        label,
        words,
        difficultyIndex: Math.max(0, Math.min(3, idx - 1))
      });
      continue;
    }

    // Format B line: "GROUP: Label | a, b, c, d"
    m = line.match(/^GROUP\s*:\s*(.+?)\s*\|\s*(.+)$/i);
    if (m && curDay != null) {
      const label = norm(m[1]);
      const words = splitWordsList(m[2]).slice(0, 4);
      const arr = byDay.get(curDay) || [];
      const idx = arr.length + 1;
      arr.push({
        key: `d${curDay}-g${idx}-${label.toUpperCase()}`,
        label,
        words,
        difficultyIndex: Math.max(0, Math.min(3, idx - 1))
      });
      byDay.set(curDay, arr);
      continue;
    }
  }

  return byDay;
}

export function loadDailyConnectionsPuzzle(activeDateISO) {
  const raw = getConnectionsText();
  if (!raw || !raw.trim()) return null;

  const parsed = parseConnectionsText(raw);
  const day = dayNumberFromISO(activeDateISO);

  const groups = parsed.get(day);
  if (!groups || groups.length < 4) return null;

  // ensure 4 groups of 4
  const cleaned = groups
    .slice(0, 4)
    .map((g, i) => ({
      key: g.key || `d${day}-g${i + 1}`,
      label: g.label || `Group ${i + 1}`,
      words: (g.words || []).slice(0, 4),
      difficultyIndex: typeof g.difficultyIndex === "number" ? g.difficultyIndex : i
    }))
    .filter((g) => g.words.length === 4);

  if (cleaned.length !== 4) return null;

  const allWords = cleaned.flatMap((g) => g.words);

  return { day, groups: cleaned, allWords };
}

/* deterministic-ish shuffle helper */
function hashStringToInt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function stableShuffle(arr, seedStr) {
  const out = arr.slice();
  let seed = hashStringToInt(String(seedStr || "seed"));

  function rand() {
    // xorshift32
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }

  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
