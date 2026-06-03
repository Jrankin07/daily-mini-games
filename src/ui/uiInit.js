// src/ui/uiInit.js
import { applySeasonTheme, loadSeasonMode } from "./seasons.js";

/**
 * Call once when the app starts.
 * - Applies theme vars based on season mode
 * - Re-applies if the user changes season mode later
 */
export function initUI() {
  const apply = () => {
    const mode = loadSeasonMode();
    applySeasonTheme(mode, new Date());
  };

  // Apply immediately on startup
  apply();

  // Re-apply if season mode changes inside the app
  window.addEventListener("seasonModeChanged", apply);

  // Re-apply if localStorage changes (another tab, etc.)
  window.addEventListener("storage", (e) => {
    if (e.key === "ui:seasonMode") apply();
  });
}
