// src/gamesGen/dailyPack.js

export const START_DATE_ISO = "2026-01-05";

/**
 * Every day includes every game. Each game just has different daily content.
 * These IDs must match:
 * - dailyProgress:YYYY-MM-DD -> games[ID]
 * - your future game components
 */
export const GAME_IDS = [
  "sudoku",
  "minicrossword",
  "whentaken",
  "craftword",
  "strands",
  "connections",
  "whichphoto"
];

export function getDailyGames(dateISO) {
  // dateISO exists for future flexibility, but right now always all games.
  return {
    dateISO,
    games: GAME_IDS.slice()
  };
}

export function labelFor(gameId) {
  const map = {
    sudoku: "Sudoku",
    minicrossword: "Mini Crossword",
    whentaken: "WhenTaken",
    craftword: "Craftword",
    strands: "Strands",
    connections: "Connections",
    whichphoto: "Which Photo",
  };
  return map[gameId] || gameId;
}

/**
 * Routes for playable games.
 * Return null for not-built-yet games so the UI can show "SOON".
 */
export function gameRouteFor(dateISO, gameId) {
  if (gameId === "sudoku") return `/day/${dateISO}/sudoku`;
  if (gameId === "minicrossword") return `/day/${dateISO}/minicrossword`;
  if (gameId === "whentaken") return `/day/${dateISO}/whentaken`;
  if (gameId === "craftword") return `/day/${dateISO}/craftword`;
  if (gameId === "strands") return `/day/${dateISO}/strands`;
  if (gameId === "connections") return `/day/${dateISO}/connections`;
  if (gameId === "whichphoto") return `/day/${dateISO}/whichphoto`;
  return null;
}
