// src/gamesGen/progress.js
// Centralized daily progress storage:
// localStorage key: dailyProgress:YYYY-MM-DD
//
// Shape:
// {
//   games: {
//     [gameId]: {
//       startedAt: number|null,
//       elapsedMs: number,
//       completed: boolean
//     }
//   }
// }

export function storageKey(dateISO) {
  return `dailyProgress:${dateISO}`;
}

export function loadDayProgress(dateISO) {
  try {
    const raw = localStorage.getItem(storageKey(dateISO));
    if (!raw) return { games: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { games: {} };
    if (!parsed.games || typeof parsed.games !== "object") parsed.games = {};
    return parsed;
  } catch {
    return { games: {} };
  }
}

export function saveDayProgress(dateISO, data) {
  try {
    localStorage.setItem(storageKey(dateISO), JSON.stringify(data));
  } catch {}
}

export function ensureGameEntry(dateISO, gameId) {
  const prog = loadDayProgress(dateISO);
  if (!prog.games[gameId]) {
    prog.games[gameId] = { startedAt: null, elapsedMs: 0, completed: false };
    saveDayProgress(dateISO, prog);
  } else {
    // normalize
    const g = prog.games[gameId];
    if (typeof g.elapsedMs !== "number") g.elapsedMs = 0;
    if (typeof g.completed !== "boolean") g.completed = false;
    if (g.startedAt !== null && typeof g.startedAt !== "number") g.startedAt = null;
    saveDayProgress(dateISO, prog);
  }
  return loadDayProgress(dateISO).games[gameId];
}

export function markStarted(dateISO, gameId) {
  const prog = loadDayProgress(dateISO);
  if (!prog.games[gameId]) prog.games[gameId] = { startedAt: null, elapsedMs: 0, completed: false };
  if (prog.games[gameId].startedAt == null) prog.games[gameId].startedAt = Date.now();
  saveDayProgress(dateISO, prog);
}

export function addElapsed(dateISO, gameId, deltaMs) {
  const prog = loadDayProgress(dateISO);
  if (!prog.games[gameId]) prog.games[gameId] = { startedAt: null, elapsedMs: 0, completed: false };
  prog.games[gameId].elapsedMs = Math.max(0, (prog.games[gameId].elapsedMs || 0) + (Number(deltaMs) || 0));
  saveDayProgress(dateISO, prog);
}

export function setElapsed(dateISO, gameId, elapsedMs) {
  const prog = loadDayProgress(dateISO);
  if (!prog.games[gameId]) prog.games[gameId] = { startedAt: null, elapsedMs: 0, completed: false };
  prog.games[gameId].elapsedMs = Math.max(0, Number(elapsedMs) || 0);
  saveDayProgress(dateISO, prog);
}

export function markCompleted(dateISO, gameId) {
  const prog = loadDayProgress(dateISO);
  if (!prog.games[gameId]) prog.games[gameId] = { startedAt: null, elapsedMs: 0, completed: false };
  prog.games[gameId].completed = true;
  if (prog.games[gameId].startedAt == null) prog.games[gameId].startedAt = Date.now();
  saveDayProgress(dateISO, prog);
}

export function getGameState(entry) {
  if (!entry) return "todo";
  if (entry.completed) return "done";
  if (entry.startedAt != null || (entry.elapsedMs || 0) > 0) return "progress";
  return "todo";
}

export function msToMMSS(ms) {
  const total = Math.floor((Number(ms) || 0) / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
