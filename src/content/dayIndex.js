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

export function dayIndexForISO(dateISO) {
  if (!isISODate(dateISO)) return 0;
  const start = parseISOToLocalMidnight(START_DATE_ISO).getTime();
  const cur = parseISOToLocalMidnight(dateISO).getTime();
  const diff = cur - start;
  return Math.max(0, Math.floor(diff / 86400000));
}
