// src/ui/seasons.js
// Season mode: "default" | "spring" | "summer" | "autumn" | "winter"
// Default = blends between current season and next season based on date proximity.
// Also applies THEME COLORS globally via CSS variables.

export const SEASON_MODE_KEY = "ui:seasonMode";

export function loadSeasonMode() {
  try {
    const v = localStorage.getItem(SEASON_MODE_KEY) || "default";
    return ["default", "spring", "summer", "autumn", "winter"].includes(v) ? v : "default";
  } catch {
    return "default";
  }
}

export function saveSeasonMode(v) {
  try {
    localStorage.setItem(SEASON_MODE_KEY, v);
  } catch {}
  // Let pages/components react without importing each other
  window.dispatchEvent(new Event("seasonModeChanged"));
}

/* ---------- helpers ---------- */
function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function hexToRgb(hex) {
  const h = String(hex).replace("#", "").trim();
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex({ r, g, b }) {
  const to = (v) => v.toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex({
    r: Math.round(lerp(A.r, B.r, t)),
    g: Math.round(lerp(A.g, B.g, t)),
    b: Math.round(lerp(A.b, B.b, t))
  });
}

/* ---------- seasons ---------- */
// Northern hemisphere boundaries + order
const ORDER = ["spring", "summer", "autumn", "winter"];

function seasonStart(year, season) {
  if (season === "spring") return new Date(year, 2, 1);  // Mar 1
  if (season === "summer") return new Date(year, 5, 1);  // Jun 1
  if (season === "autumn") return new Date(year, 8, 1);  // Sep 1
  return new Date(year, 11, 1);                          // Dec 1
}

export function currentSeasonForDate(d = new Date()) {
  const y = d.getFullYear();
  const spring = seasonStart(y, "spring");
  const summer = seasonStart(y, "summer");
  const autumn = seasonStart(y, "autumn");
  const winter = seasonStart(y, "winter");

  if (d >= winter) return "winter";
  if (d >= autumn) return "autumn";
  if (d >= summer) return "summer";
  if (d >= spring) return "spring";
  return "winter"; // Jan/Feb
}

export function nextSeason(season) {
  const i = ORDER.indexOf(season);
  return ORDER[(i + 1) % ORDER.length];
}

export function seasonBlendInfo(d = new Date()) {
  const y = d.getFullYear();
  const current = currentSeasonForDate(d);
  const next = nextSeason(current);

  // current season start
  let curStart;
  if (current === "winter" && d < seasonStart(y, "spring")) {
    curStart = seasonStart(y - 1, "winter"); // Jan/Feb winter started last Dec
  } else {
    curStart = seasonStart(y, current);
  }

  // next season start
  let nextStart = seasonStart(y, next);
  if (current === "winter" && d >= seasonStart(y, "winter")) {
    nextStart = seasonStart(y + 1, "spring"); // Dec -> next spring is next year
  }

  const total = nextStart.getTime() - curStart.getTime();
  const done = d.getTime() - curStart.getTime();
  const t = total > 0 ? clamp01(done / total) : 0;

  return { current, next, t };
}

/* ---------- background gradients ---------- */
const BG = {
  winter: { a: "#cfe8ff", b: "#e9f5ff", c: "#f6f0df" },
  spring: { a: "#bfe7ff", b: "#dff7e6", c: "#f6f0df" },
  summer: { a: "#7fd3ff", b: "#b7f0ff", c: "#f6f0df" },
  autumn: { a: "#ffd1a1", b: "#ffe6c9", c: "#f6f0df" }
};

function gradientFromStops(stops) {
  return `linear-gradient(180deg, ${stops.a} 0%, ${stops.b} 45%, ${stops.c} 100%)`;
}
function blendedStops(A, B, t) {
  return {
    a: mixHex(A.a, B.a, t),
    b: mixHex(A.b, B.b, t),
    c: mixHex(A.c, B.c, t)
  };
}

export function getBackgroundStyleForMode(mode, date = new Date()) {
  if (mode === "default") {
    const { current, next, t } = seasonBlendInfo(date);
    const stops = blendedStops(BG[current], BG[next], t);
    return { background: gradientFromStops(stops) };
  }
  const s = BG[mode] || BG.summer;
  return { background: gradientFromStops(s) };
}

/* ---------- theme vars (global + tiles) ---------- */
// These map to your existing CSS variables + NEW tile vars.
// Tile vars control DayHub tile fill.
const THEME = {
  winter: {
    bg: "#eaf3ff",
    panel: "#e1edff",
    border: "#2f4f77",
    border2: "#9bb7dd",
    shadow: "rgba(20,40,80,0.25)",
    accent: "#4da3ff",
    text: "#1e2a3a",

    tile: "#fff7e3",
    tile2: "rgba(0,0,0,0.06)",
    tileHi: "rgba(255,255,255,0.55)"
  },
  spring: {
    bg: "#e6f6ea",
    panel: "#dff2e6",
    border: "#2c5b3c",
    border2: "#93c6a2",
    shadow: "rgba(20,60,35,0.22)",
    accent: "#43b86b",
    text: "#1d2a22",

    tile: "#fff7e3",
    tile2: "rgba(0,0,0,0.06)",
    tileHi: "rgba(255,255,255,0.55)"
  },
  summer: {
    bg: "#e3f7ff",
    panel: "#d8f2ff",
    border: "#1f5a78",
    border2: "#86c6dd",
    shadow: "rgba(15,45,65,0.22)",
    accent: "#2fb8ff",
    text: "#172a33",

    tile: "#fff7e3",
    tile2: "rgba(0,0,0,0.06)",
    tileHi: "rgba(255,255,255,0.55)"
  },
  autumn: {
    bg: "#fff4ea",
    panel: "#ffe9d7",
    border: "#6a3d1d",
    border2: "#d3a07e",
    shadow: "rgba(70,35,15,0.22)",
    accent: "#ff8b3d",
    text: "#2a1f18",

    tile: "#fff7e3",
    tile2: "rgba(0,0,0,0.06)",
    tileHi: "rgba(255,255,255,0.55)"
  }
};

function blendedTheme(A, B, t) {
  return {
    bg: mixHex(A.bg, B.bg, t),
    panel: mixHex(A.panel, B.panel, t),
    border: mixHex(A.border, B.border, t),
    border2: mixHex(A.border2, B.border2, t),
    shadow: t < 0.5 ? A.shadow : B.shadow,
    accent: mixHex(A.accent, B.accent, t),
    text: mixHex(A.text, B.text, t),

    tile: mixHex(A.tile, B.tile, t),
    tile2: t < 0.5 ? A.tile2 : B.tile2,
    tileHi: t < 0.5 ? A.tileHi : B.tileHi
  };
}

/**
 * Apply global theme variables.
 * - default: blended vars between current & next
 * - locked: use that season's vars
 */
export function applySeasonTheme(mode, date = new Date()) {
  const el = document.documentElement;

  const setVars = (t) => {
    el.style.setProperty("--bg", t.bg);
    el.style.setProperty("--panel", t.panel);
    el.style.setProperty("--border", t.border);
    el.style.setProperty("--border2", t.border2);
    el.style.setProperty("--shadow", t.shadow);
    el.style.setProperty("--accent", t.accent);
    el.style.setProperty("--text", t.text);

    // NEW tile vars
    el.style.setProperty("--tile", t.tile);
    el.style.setProperty("--tile2", t.tile2);
    el.style.setProperty("--tileHi", t.tileHi);
  };

  if (mode === "default") {
    const { current, next, t } = seasonBlendInfo(date);
    setVars(blendedTheme(THEME[current], THEME[next], t));
    return;
  }

  setVars(THEME[mode] || THEME.summer);
}

/**
 * For SeasonalSeal:
 * - Default: return CURRENT season (not blended; seal blending happens in SeasonBackdrop)
 * - Locked: return locked season
 */
export function sealSeasonForMode(mode, date = new Date()) {
  if (mode === "default") return seasonBlendInfo(date).current;
  return mode;
}
