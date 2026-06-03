// src/gamesGen/sudokuGen.js

// -------- seeded RNG (deterministic) --------
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// -------- build solved grid --------
function basePattern(r, c) {
  return (r * 3 + Math.floor(r / 3) + c) % 9;
}

function makeSolvedGrid(rnd) {
  const rBase = [0, 1, 2];
  const rows = shuffle([0, 1, 2], rnd).flatMap((g) =>
    shuffle(rBase, rnd).map((r) => g * 3 + r)
  );
  const cols = shuffle([0, 1, 2], rnd).flatMap((g) =>
    shuffle(rBase, rnd).map((c) => g * 3 + c)
  );
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);

  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      grid[r][c] = nums[basePattern(rows[r], cols[c])];
    }
  }
  return grid;
}

// -------- solver (counts solutions up to a limit) --------
function candidates(grid, r, c) {
  if (grid[r][c] !== 0) return [];

  const used = new Set();

  // row + col
  for (let i = 0; i < 9; i++) {
    used.add(grid[r][i]);
    used.add(grid[i][c]);
  }

  // box
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let rr = br; rr < br + 3; rr++) {
    for (let cc = bc; cc < bc + 3; cc++) {
      used.add(grid[rr][cc]);
    }
  }

  const opts = [];
  for (let n = 1; n <= 9; n++) if (!used.has(n)) opts.push(n);
  return opts;
}

function findBestEmptyCell(grid) {
  // choose cell with fewest candidates (MRV heuristic)
  let best = null;
  let bestOpts = null;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) continue;
      const opts = candidates(grid, r, c);
      if (opts.length === 0) return { r, c, opts }; // dead end
      if (!best || opts.length < bestOpts.length) {
        best = { r, c };
        bestOpts = opts;
        if (opts.length === 1) return { r, c, opts };
      }
    }
  }

  if (!best) return null; // solved
  return { ...best, opts: bestOpts };
}

function countSolutions(grid, limit = 2) {
  // returns 0,1, or >=2 (but capped at limit)
  const pick = findBestEmptyCell(grid);
  if (!pick) return 1; // solved

  const { r, c, opts } = pick;
  if (opts.length === 0) return 0;

  let count = 0;
  for (const n of opts) {
    grid[r][c] = n;
    count += countSolutions(grid, limit - count);
    grid[r][c] = 0;

    if (count >= limit) return limit;
  }
  return count;
}

// -------- carve puzzle with UNIQUE solution --------
function carveUnique(solution, targetBlanks, rnd) {
  const puzzle = solution.map((row) => row.slice());

  const order = shuffle([...Array(81).keys()], rnd);
  let blanks = 0;

  for (const idx of order) {
    if (blanks >= targetBlanks) break;

    const r = Math.floor(idx / 9);
    const c = idx % 9;

    if (puzzle[r][c] === 0) continue;

    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    // Check uniqueness (exactly 1 solution)
    const test = puzzle.map((row) => row.slice());
    const solutions = countSolutions(test, 2);

    if (solutions !== 1) {
      // revert removal if it makes it non-unique (or unsolvable)
      puzzle[r][c] = backup;
    } else {
      blanks++;
    }
  }

  return puzzle;
}

// -------- public API --------
export function generateDailySudoku(dateISO, difficulty = "hard") {
  const seedFn = xmur3(`daily-sudoku:${dateISO}:${difficulty}`);
  const rnd = mulberry32(seedFn());

  const solution = makeSolvedGrid(rnd);

  // Harder by default. You can push these higher later if you want.
  const blanksByDifficulty = {
    easy: 42,
    medium: 50,
    hard: 58,
    insane: 62
  };

  const targetBlanks = blanksByDifficulty[difficulty] ?? 58;
  const puzzle = carveUnique(solution, targetBlanks, rnd);

  return { puzzle, solution, dateISO, difficulty };
}
