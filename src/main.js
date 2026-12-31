import SceneManager from "./engine/SceneManager.js";
import Player from "./entities/Player.js";
import Spawner from "./systems/Spawner.js";
import HUD from "./ui/HUD.js";

const BEST_KEY = "wavy-3d-best";
const bestScore = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
};
const saveBest = (n) => {
  try {
    if (n > bestScore()) localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* private mode: the score does not persist */
  }
};

const manager = new SceneManager(document.getElementById("app"));
manager.addLighting();
manager.addGround();

const player = new Player(manager.scene);
const spawner = new Spawner(manager.scene);
const hud = new HUD();

const state = { running: false, score: 0, lives: 3 };

function reset() {
  state.running = true;
  state.score = 0;
  state.lives = 3;
  player.reset();
  spawner.reset();
  hud.setScore(0);
  hud.setLives(3);
  hud.hide();
}

function hit() {
  state.lives -= 1;
  hud.setLives(state.lives);
  if (state.lives <= 0) {
    state.running = false;
    const best = Math.max(bestScore(), state.score);
    saveBest(state.score);
    hud.showOver(state.score, best, reset);
  }
}

function coin() {
  state.score += 10;
  hud.setScore(state.score);
  spawner.speed = Math.min(14 + Math.floor(state.score / 50) * 2, 30);
}

hud.showStart(reset);

// For a screenshot run, or for a person who taps a deep link: #autostart goes straight into the game.
if (typeof location !== "undefined" && location.hash === "#autostart") reset();

// Touch: a horizontal swipe moves one lane, an upward swipe jumps. The same gestures work with a mouse
// for a desktop preview.
let start = null;
const onDown = (x, y) => {
  start = { x, y };
};
const onUp = (x, y) => {
  if (!start || !state.running) return;
  const dx = x - start.x;
  const dy = y - start.y;
  start = null;
  if (Math.abs(dx) > Math.abs(dy)) {
    if (Math.abs(dx) > 24) player.moveLane(dx > 0 ? 1 : -1);
  } else if (dy < -30) {
    player.jumpNow();
  }
};
window.addEventListener("touchstart", (e) => onDown(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
window.addEventListener("touchend", (e) => onUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY), { passive: true });
window.addEventListener("mousedown", (e) => onDown(e.clientX, e.clientY));
window.addEventListener("mouseup", (e) => onUp(e.clientX, e.clientY));
window.addEventListener("keydown", (e) => {
  if (!state.running) return;
  if (e.key === "ArrowLeft") player.moveLane(-1);
  if (e.key === "ArrowRight") player.moveLane(1);
  if (e.key === "ArrowUp" || e.key === " ") player.jumpNow();
});

manager.start((dt) => {
  if (!state.running) return;
  player.update(dt);
  spawner.update(dt, coin, hit, player.mesh.position.x);
});
