// src/gamesGen/whenTakenGen.js
import rawTxt from "../assets/gameData/whentaken/whentaken.txt?raw";
import { START_DATE_ISO } from "./dailyPack.js";

/**
 * Loads the "WhenTaken" entry for a given date ISO.
 *
 * TXT format per line:
 * 1 ([longitude],[latitude]), YYYY-MM-DD
 * 2 ([longitude],[latitude]), YYYY-MM-DD
 * ...
 *
 * Images live in: src/assets/gameData/whentaken/images/
 * We pick image #N for dayIndex = N (1-based).
 */
const imageModules = import.meta.glob("../assets/gameData/whentaken/images/*", {
  eager: true,
  as: "url",
});

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}

function parseISOToUTCDate(iso) {
  // Safer for day math
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
}

export function dayIndexFromStart(dateISO) {
  if (!isISODate(dateISO)) return 1;
  const start = parseISOToUTCDate(START_DATE_ISO);
  const cur = parseISOToUTCDate(dateISO);
  const ms = cur.getTime() - start.getTime();
  const days = Math.floor(ms / 86400000);
  return Math.max(1, days + 1); // 1-based
}

function parseLines() {
  const lines = String(rawTxt || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//") && !l.startsWith("#"));

  const out = [];
  for (const line of lines) {
    // Example: 1 ([ -79.38,43.65 ]), 2020-05-11
    const m = line.match(
      /^(\d+)\s*\(\s*\[\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\]\s*\)\s*,\s*(\d{4}-\d{2}-\d{2})\s*$/
    );
    if (!m) continue;

    const idx = Number(m[1]);
    const lon = Number(m[2]);
    const lat = Number(m[3]);
    const date = m[4];

    out[idx] = { idx, lon, lat, date };
  }

  return out;
}

const ENTRIES = parseLines();

function sortedImageUrls() {
  const items = Object.entries(imageModules).map(([path, url]) => ({ path, url }));
  items.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
  return items.map((x) => x.url);
}

const IMAGES = sortedImageUrls();

export function getWhenTakenDaily(dateISO) {
  const dayIndex = dayIndexFromStart(dateISO);

  const entry = ENTRIES[dayIndex];
  const imgUrl = IMAGES[dayIndex - 1] || null;

  return {
    dayIndex,
    // if missing, we still return nulls so UI can show "not configured"
    answer: entry
      ? { lon: entry.lon, lat: entry.lat, dateISO: entry.date }
      : null,
    imageUrl: imgUrl,
  };
}
