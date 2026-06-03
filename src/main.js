import { createApp } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";
import "./style.css";
import App from "./App.vue";

import { initUI } from "./ui/uiInit.js";
import { initSound } from "./ui/sound.js";

/* Pages */
import TitleScreen from "./pages/TitleScreen.vue";
import Archive from "./pages/Archive.vue";
import DayHub from "./pages/DayHub.vue";

/* Games */
import Sudoku from "./games/Sudoku.vue";
import MiniCrossword from "./games/MiniCrossword.vue";
import WhenTaken from "./games/WhenTaken.vue";
import Craftword from "./games/Craftword.vue";
import Strands from "./games/Strands.vue";
import Connections from "./games/Connections.vue";
import WhichPhoto from "./games/WhichPhoto.vue";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/", component: TitleScreen },
    { path: "/play", redirect: () => `/day/${todayISO()}` },
    { path: "/archive", component: Archive },
    { path: "/day/:date", name: "day", component: DayHub },

    { path: "/day/:date/sudoku", component: Sudoku },
    { path: "/day/:date/minicrossword", component: MiniCrossword },
    { path: "/day/:date/whentaken", component: WhenTaken },
    { path: "/day/:date/craftword", component: Craftword },
    { path: "/day/:date/strands", component: Strands },
    { path: "/day/:date/connections", component: Connections },
    { path: "/day/:date/whichphoto", component: WhichPhoto }
  ]
});

initUI();
initSound();

createApp(App).use(router).mount("#app");
