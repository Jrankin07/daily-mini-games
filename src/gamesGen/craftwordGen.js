// src/gamesGen/craftwordGen.js
import { START_DATE_ISO } from "./dailyPack.js";

function daysBetweenISO(startISO, dateISO) {
  const [sy, sm, sd] = startISO.split("-").map(Number);
  const [dy, dm, dd] = dateISO.split("-").map(Number);
  const start = new Date(sy, sm - 1, sd);
  const cur = new Date(dy, dm - 1, dd);
  start.setHours(0, 0, 0, 0);
  cur.setHours(0, 0, 0, 0);
  const ms = cur.getTime() - start.getTime();
  return Math.floor(ms / 86400000);
}

export function dayNumberForISO(dateISO) {
  return daysBetweenISO(START_DATE_ISO, dateISO) + 1;
}

function normWord(w) {
  return String(w || "").trim().toLowerCase();
}

function parseParOrSolution(payload) {
  const m = payload.match(/\((.*)\)/);
  if (!m) return { par: null, solution: null };

  const inside = m[1].trim();
  if (/^\d+$/.test(inside)) return { par: Number(inside), solution: null };

  const parts = inside.split(",").map((x) => normWord(x)).filter(Boolean);
  return { par: null, solution: parts.length ? parts : null };
}

export function parseCraftwordText(raw) {
  const lines = String(raw || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//"));

  const data = new Map();

  for (const line of lines) {
    const parts = line.split(/\s+/);
    if (parts.length < 4) continue;

    const dayNum = Number(parts[0]);
    const puzzleNum = Number(parts[1]);
    const kind = parts[2];
    const payload = line.slice(line.indexOf(kind) + kind.length).trim();

    if (!Number.isFinite(dayNum) || !Number.isFinite(puzzleNum)) continue;
    if (puzzleNum < 1 || puzzleNum > 3) continue;

    if (!data.has(dayNum)) data.set(dayNum, new Map());
    const dayMap = data.get(dayNum);
    if (!dayMap.has(puzzleNum)) dayMap.set(puzzleNum, { start: "", target: "", par: null, solution: null });
    const entry = dayMap.get(puzzleNum);

    if (kind === "Q") {
      const q = payload.replace(/^Q\s*/i, "").trim();
      const commaIdx = q.indexOf(",");
      if (commaIdx === -1) continue;
      const a = normWord(q.slice(0, commaIdx));
      const b = normWord(q.slice(commaIdx + 1));
      entry.start = a;
      entry.target = b;
    }

    if (kind === "A") {
      const a = payload.replace(/^A\s*/i, "").trim();
      const { par, solution } = parseParOrSolution(a);
      if (par != null) entry.par = par;
      if (solution != null) entry.solution = solution;
    }
  }

  const out = {};
  for (const [dayNum, puzzlesMap] of data.entries()) {
    out[dayNum] = {};
    for (const [pnum, entry] of puzzlesMap.entries()) {
      out[dayNum][pnum] = entry;
    }
  }
  return out;
}

export function getCraftwordDayPack(allData, dateISO) {
  const dayNum = dayNumberForISO(dateISO);
  const day = allData?.[dayNum] || null;

  const puzzles = [];
  for (let i = 1; i <= 3; i++) {
    const e = day?.[i] || null;
    puzzles.push({
      puzzleNum: i,
      start: e?.start || "",
      target: e?.target || "",
      par: Number.isFinite(e?.par) ? e.par : null,
      solution: Array.isArray(e?.solution) ? e.solution : null
    });
  }

  return { dayNum, puzzles };
}
