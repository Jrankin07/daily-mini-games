// src/content/contentLoader.js
export const START_DATE_ISO = "2026-01-05";

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
}

function parseISOToLocalMidnight(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

/**
 * dayIndex:
 * - 2026-01-05 => 0
 * - 2026-01-06 => 1
 * etc
 */
export function dayIndexForISO(dateISO) {
  if (!isISODate(dateISO)) return 0;
  const start = parseISOToLocalMidnight(START_DATE_ISO).getTime();
  const cur = parseISOToLocalMidnight(dateISO).getTime();
  const diff = cur - start;
  return Math.max(0, Math.floor(diff / 86400000));
}

/**
 * Load raw .txt for a gameId from src/content/text/<gameId>.txt
 */
export async function loadGameText(gameId) {
  const mod = await import(`./text/${gameId}.txt?raw`);
  return String(mod.default || "");
}

/**
 * Blocks separated by a line with ---
 * Each line key=value
 */
export function parseEntries(raw) {
  const blocks = raw
    .split(/\n---\s*\n/g)
    .map(b => b.trim())
    .filter(Boolean);

  return blocks.map(block => {
    const obj = {};
    for (const line of block.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i === -1) continue;
      const k = t.slice(0, i).trim();
      const v = t.slice(i + 1).trim();
      obj[k] = v;
    }
    return obj;
  });
}

/**
 * Get the entry for a given dayIndex (wrap optional).
 * By default: if dayIndex exceeds entries, it clamps to last.
 * You can change this to wrap (mod) if you ever want.
 */
export function entryForDayIndex(entries, dayIndex, { wrap = false } = {}) {
  if (!entries || entries.length === 0) return null;
  if (wrap) return entries[dayIndex % entries.length];
  return entries[Math.min(dayIndex, entries.length - 1)];
}

/**
 * Vite-safe image resolver for src/content/images/<gameId>/<filename>
 */
const imageFiles = import.meta.glob("./images/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default"
});

export function resolveGameImage(gameId, filename) {
  if (!filename) return "";
  const key = `./images/${gameId}/${filename}`;
  return imageFiles[key] || "";
}
