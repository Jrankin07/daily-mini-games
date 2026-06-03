// src/gamesGen/strandsGen.js
import strandsText from "../assets/gameData/strands/strands.txt?raw";

const START_DATE = new Date("2026-01-05T00:00:00");

function daysSinceStart(iso) {
  const d = new Date(iso + "T00:00:00");
  return Math.floor((d.getTime() - START_DATE.getTime()) / 86400000);
}

function safeTrim(s) {
  return String(s || "").trim();
}

function parseKeyList(s) {
  // "0,0 0,1 0,2" -> ["0,0","0,1","0,2"]
  return safeTrim(s)
    .split(/\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseStrandsTxt(raw) {
  // Format:
  // DAY 1
  // THEME: FRUIT
  // SIZE: 6x6
  // GRID:
  // ABCDEF
  // GHIJKL
  // ...
  // SPANGRAM: FRUIT
  // SPANGRAM_PATH: 0,0 0,1 ...
  // THEME_WORD: LIME | 1,0 1,1 ...
  // THEME_WORD: BANANA | ...
  // ---
  const blocks = String(raw || "").split(/\n---\s*\n/);

  const puzzles = [];

  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length && !l.startsWith("#"));

    if (!lines.length) continue;

    let dayNum = null;
    let themeLabel = "";
    let size = "";
    let spangram = "";
    let spangramPath = null;
    const grid = [];
    const themeWords = [];
    const themePaths = {}; // word -> ["r,c",...]

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];

      if (/^DAY\s+/i.test(line)) {
        dayNum = Number(line.replace(/^DAY\s+/i, "").trim());
        i++;
        continue;
      }

      if (/^THEME:/i.test(line)) {
        themeLabel = safeTrim(line.split(":").slice(1).join(":"));
        i++;
        continue;
      }

      if (/^SIZE:/i.test(line)) {
        size = safeTrim(line.split(":").slice(1).join(":"));
        i++;
        continue;
      }

      if (/^GRID:/i.test(line)) {
        i++;
        while (i < lines.length && !/^(SPANGRAM:|SPANGRAM_PATH:|THEME_WORD:|DAY\s+)/i.test(lines[i])) {
          grid.push(lines[i].replace(/\s+/g, ""));
          i++;
        }
        continue;
      }

      if (/^SPANGRAM:/i.test(line)) {
        spangram = safeTrim(line.split(":").slice(1).join(":"));
        i++;
        continue;
      }

      if (/^SPANGRAM_PATH:/i.test(line)) {
        const rhs = safeTrim(line.split(":").slice(1).join(":"));
        spangramPath = parseKeyList(rhs);
        i++;
        continue;
      }

      if (/^THEME_WORD:/i.test(line)) {
        // "THEME_WORD: LIME | 1,0 1,1 ..."
        const rhs = safeTrim(line.split(":").slice(1).join(":"));
        const parts = rhs.split("|").map((x) => x.trim());
        const word = parts[0] || "";
        const pathStr = parts[1] || "";
        if (word && pathStr) {
          themeWords.push(word);
          themePaths[word] = parseKeyList(pathStr);
        }
        i++;
        continue;
      }

      i++;
    }

    if (!dayNum || !grid.length || !spangram || !spangramPath || !themeWords.length) continue;

    puzzles.push({
      day: dayNum,
      themeLabel,
      size,
      grid,
      spangram,
      spangramPath,
      themeWords,
      themePaths
    });
  }

  puzzles.sort((a, b) => a.day - b.day);
  return puzzles;
}

const ALL = parseStrandsTxt(strandsText);

export function loadDailyStrandsPuzzle(dateISO) {
  const idx = Math.max(0, daysSinceStart(dateISO));
  const dayNumber = idx + 1;
  return ALL.find((p) => p.day === dayNumber) || null;
}
