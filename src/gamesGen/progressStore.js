// src/gamesGen/progressStore.js

function isISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function keyFor(dateISO) {
  return `dailyProgress:${dateISO}`;
}

export function readDailyProgress(dateISO) {
  if (!isISODate(dateISO)) throw new Error(`readDailyProgress: invalid date ${dateISO}`);

  try {
    const raw = localStorage.getItem(keyFor(dateISO));
    return raw ? JSON.parse(raw) : { v: 1, dateISO, games: {} };
  } catch {
    return { v: 1, dateISO, games: {} };
  }
}

export function writeDailyProgress(dateISO, data) {
  if (!isISODate(dateISO)) throw new Error(`writeDailyProgress: invalid date ${dateISO}`);

  const payload = data && typeof data === "object" ? data : { v: 1, dateISO, games: {} };
  if (!payload.v) payload.v = 1;
  payload.dateISO = dateISO;
  if (!payload.games) payload.games = {};

  try {
    localStorage.setItem(keyFor(dateISO), JSON.stringify(payload));
  } catch {}
  return payload;
}

/**
 * Merge helper:
 * - keeps existing data
 * - overwrites only the fields you provide
 */
export function updateGameProgress(dateISO, gameId, patch) {
  const data = readDailyProgress(dateISO);

  if (!data.games) data.games = {};
  const prev = data.games[gameId] && typeof data.games[gameId] === "object" ? data.games[gameId] : {};

  data.games[gameId] = {
    ...prev,
    ...patch,
    updatedAt: Date.now()
  };

  return writeDailyProgress(dateISO, data);
}

/**
 * Mark completed with optional stats
 * Example stats: { score: 10, guesses: 3 }
 */
export function markGameCompleted(dateISO, gameId, elapsedMs, stats = {}) {
  return updateGameProgress(dateISO, gameId, {
    completed: true,
    elapsedMs: Number(elapsedMs) || 0,
    ...stats
  });
}
