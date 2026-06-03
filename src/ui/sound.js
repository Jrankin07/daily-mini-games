// src/ui/sound.js
const SOUND_KEY = "ui:soundOn";

// flip to true if you want console logs
const DEBUG = false;

let soundOn = true;
let unlocked = false;

let clickAudio = null;
let musicAudio = null;

// ✅ All sounds live here: src/assets/sounds/
const sounds = import.meta.glob("/public/assets/sounds/*.{mp3,wav,ogg}", {
  eager: true,
  import: "default",
});

function log(...args) {
  if (DEBUG) console.log("[sound]", ...args);
}

function findUrlByNameRegex(re) {
  const entries = Object.entries(sounds); // [key, url]
  for (const [k, url] of entries) {
    if (re.test(k)) return url;
  }
  return "";
}

function ensureClick() {
  if (clickAudio) return;

  // Prefer click.wav (or click.*), otherwise fallback to any sound
  const url =
    findUrlByNameRegex(/\/click\.(mp3|wav|ogg)$/i) ||
    Object.values(sounds)[0] ||
    "";

  log("click url:", url);
  if (!url) return;

  clickAudio = new Audio(url);
  clickAudio.preload = "auto";
  clickAudio.volume = 0.65;
}

function ensureMusic() {
  if (musicAudio) return;

  // Prefer ambient.mp3 (or ambient.*), otherwise first non-click
  const url =
    findUrlByNameRegex(/\/ambient\.(mp3|wav|ogg)$/i) ||
    Object.entries(sounds).find(([k]) => !/\/click\.(mp3|wav|ogg)$/i.test(k))?.[1] ||
    Object.values(sounds)[0] ||
    "";

  log("music url:", url);
  if (!url) return;

  musicAudio = new Audio(url);
  musicAudio.preload = "auto";
  musicAudio.loop = true;
  musicAudio.volume = 0.35;
}

export function loadSoundOn() {
  try {
    soundOn = localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    soundOn = true;
  }
  return soundOn;
}

export function saveSoundOn(v) {
  soundOn = !!v;
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0");
  } catch {}
  syncPlayback();
}

export function initSound() {
  loadSoundOn();
  ensureClick();
  ensureMusic();

  // Autoplay policies: must unlock after a user gesture
  const unlock = () => unlockAudioOnce();
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });

  // Pause music when tab hidden, resume when visible
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopMusic(false);
    else syncPlayback();
  });

  // Attempt in case already unlocked by browser (rare)
  syncPlayback();
}

export function playClick() {
  if (!soundOn) return;
  ensureClick();
  if (!clickAudio) return;

  try {
    clickAudio.currentTime = 0;
    const p = clickAudio.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch {}
}

/* ---------- internals ---------- */

function unlockAudioOnce() {
  if (unlocked) return;
  unlocked = true;

  ensureClick();
  ensureMusic();

  // silent play/pause to unlock
  const audios = [clickAudio, musicAudio].filter(Boolean);

  log("unlock: audios =", audios.length, "soundOn =", soundOn);

  for (const a of audios) {
    try {
      const prevVol = a.volume;
      a.volume = 0;

      const p = a.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          a.pause();
          a.currentTime = 0;
          a.volume = prevVol;
          syncPlayback();
        }).catch((e) => {
          a.volume = prevVol;
          log("unlock play blocked:", e?.message || e);
        });
      } else {
        a.pause();
        a.currentTime = 0;
        a.volume = prevVol;
        syncPlayback();
      }
    } catch (e) {
      log("unlock error:", e?.message || e);
    }
  }

  syncPlayback();
}

function syncPlayback() {
  ensureMusic();
  if (!musicAudio) {
    log("syncPlayback: no musicAudio");
    return;
  }

  if (!soundOn) {
    stopMusic(true);
    return;
  }

  if (!unlocked) {
    log("syncPlayback: not unlocked yet");
    return;
  }

  try {
    const p = musicAudio.play();
    if (p && typeof p.catch === "function") {
      p.catch((e) => log("music play blocked:", e?.message || e));
    }
  } catch (e) {
    log("music play error:", e?.message || e);
  }
}

function stopMusic(resetTime) {
  if (!musicAudio) return;
  try {
    musicAudio.pause();
    if (resetTime) musicAudio.currentTime = 0;
  } catch {}
}
