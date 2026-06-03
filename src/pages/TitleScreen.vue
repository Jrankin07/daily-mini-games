<template>
  <SeasonBackdrop>
    <div class="titlePage">
      <div class="frame">
        <header class="logoPanel">
          <h1 class="gameTitle">DAILY MINI GAMES</h1>
        </header>

        <main class="menuPanel">
          <div class="menuInner">
            <button class="bigBtn" type="button" @click="goPlay">START</button>

            <router-link class="smallBtn" to="/archive" @click="clicky">ARCHIVE</router-link>

            <button class="smallBtn" type="button" @click="toggleSettings">
              SETTINGS
            </button>

            <div v-if="showSettings" class="settingsBox">
              <div class="settingRow">
                <div class="settingLabel">Season</div>

                <select class="select" v-model="seasonMode" @change="onSeasonChange">
                  <option value="default">Default</option>
                  <option value="spring">Spring</option>
                  <option value="summer">Summer</option>
                  <option value="autumn">Autumn</option>
                  <option value="winter">Winter</option>
                </select>
              </div>

              <label class="checkRow">
                <input type="checkbox" v-model="soundOn" @change="onSoundChange" />
                Sound
              </label>

              <label class="checkRow">
                <input type="checkbox" v-model="skipTitleNextTime" />
                Skip title screen next time
              </label>
            </div>
          </div>
        </main>

        <footer class="footer">
          <div class="tiny">{{ seasonLabel }}</div>
        </footer>
      </div>
    </div>
  </SeasonBackdrop>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import SeasonBackdrop from "../components/SeasonBackdrop.vue";
import {
  loadSeasonMode,
  saveSeasonMode,
  applySeasonTheme,
  seasonBlendInfo,
  sealSeasonForMode
} from "../ui/seasons.js";

import { loadSoundOn, saveSoundOn, playClick } from "../ui/sound.js";

const router = useRouter();

const showSettings = ref(false);
const skipTitleNextTime = ref(false);

/* Season mode */
const seasonMode = ref(loadSeasonMode());
function onSeasonChange() {
  playClick();
  saveSeasonMode(seasonMode.value);
  applySeasonTheme(seasonMode.value, new Date());
  window.dispatchEvent(new Event("seasonModeChanged"));
}

/* Footer label */
function up(s) { return String(s || "").toUpperCase(); }
const seasonLabel = computed(() => {
  if (seasonMode.value === "default") {
    const { current, next } = seasonBlendInfo(new Date());
    return `${up(current)} \u2192 ${up(next)}`;
  }
  return up(sealSeasonForMode(seasonMode.value, new Date()));
});

/* Sound */
const soundOn = ref(true);
function onSoundChange() {
  saveSoundOn(soundOn.value);
  playClick();
}

function toggleSettings() {
  playClick();
  showSettings.value = !showSettings.value;
}

function goPlay() {
  playClick();
  router.push("/play");
}
function clicky() {
  playClick();
}

onMounted(() => {
  // load settings
  seasonMode.value = loadSeasonMode();
  soundOn.value = loadSoundOn();

  try {
    skipTitleNextTime.value = localStorage.getItem("ui:skipTitle") === "1";
  } catch {}

  if (skipTitleNextTime.value) router.replace("/play");
});

watch(skipTitleNextTime, (v) => {
  try {
    localStorage.setItem("ui:skipTitle", v ? "1" : "0");
  } catch {}
});
</script>

<style scoped>
/* (same styles you already had) */
.titlePage { min-height: 100vh; position: relative; }

.frame {
  position: relative;
  min-height: 100vh;
  width: min(900px, calc(100% - 24px));
  margin: 0 auto;
  padding: 18px 0 30px;
  display: grid;
  gap: 16px;
  align-content: center;
}

.logoPanel, .menuPanel {
  background: var(--panel);
  border: 4px solid var(--border);
  box-shadow: 0 8px 0 var(--shadow);
  position: relative;
  padding: 14px;
}
.logoPanel::after, .menuPanel::after {
  content: "";
  position: absolute;
  inset: 6px;
  border: 2px solid var(--border2);
  pointer-events: none;
}

.gameTitle { margin: 0; text-align: center; letter-spacing: 0.12em; font-weight: 1000; }

.menuInner { display: grid; gap: 12px; justify-items: center; padding: 10px 6px; }

.bigBtn {
  width: min(420px, 100%);
  padding: 14px 12px;
  border: 4px solid var(--border);
  background: #fff7e3;
  box-shadow: 0 6px 0 var(--shadow);
  font-weight: 1000;
  letter-spacing: 0.12em;
  cursor: pointer;
}
.bigBtn:active { transform: translateY(2px); box-shadow: 0 4px 0 var(--shadow); }

.smallBtn {
  width: min(420px, 100%);
  padding: 10px 12px;
  border: 3px solid var(--border);
  background: #fff7e3;
  box-shadow:  0 4px 0 var(--shadow);
  font-weight: 900;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  text-align: center;
}
.smallBtn:active { transform: translateY(2px); box-shadow: 0 2px 0 var(--shadow); }

.settingsBox {
  width: min(420px, 100%);
  padding: 10px 12px;
  border: 3px solid var(--border);
  background: rgba(255, 247, 227, 0.85);
  box-shadow: 0 4px 0 var(--shadow);
  display: grid;
  gap: 10px;
}

.settingRow { display: grid; grid-template-columns: 120px 1fr; gap: 10px; align-items: center; }
.settingLabel { font-weight: 1000; }

.select {
  border: 3px solid var(--border);
  background: #fff;
  box-shadow: 0 4px 0 var(--shadow);
  padding: 8px 10px;
  font-weight: 900;
  font-family: inherit;
}

.checkRow { display: flex; gap: 10px; align-items: center; font-weight: 900; }

.footer { display: grid; justify-items: center; margin-top: 4px; }
.tiny {
  font-weight: 1000;
  letter-spacing: 0.12em;
  font-size: 12px;
  opacity: 0.9;
  color: #fff7e3;
  text-shadow: 0 2px 0 rgba(0,0,0,0.35);
}
</style>
