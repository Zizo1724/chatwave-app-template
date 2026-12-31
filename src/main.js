import SceneManager from "./engine/SceneManager.js";
import Player from "./entities/Player.js";
import Spawner from "./systems/Spawner.js";
import SpeedLines from "./systems/SpeedLines.js";
import Particles from "./systems/Particles.js";
import HUD from "./ui/HUD.js";
import DebugReadout from "./ui/DebugReadout.js";
import Environment, { worldFromPrompt } from "./world/Environment.js";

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
// The world comes from the prompt's theme; the lane, the fog and the sky follow it.
// A probe hook for verification runs: ?preset=name picks a camera preset, and ?probe=lane,hit forces the
// states his screenshot came from, so the frame after an impact can be captured instead of only a clean start.
const params = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
if (params.get("preset")) manager.setPreset(params.get("preset"));
// A config, the way the parametric engine will pass one: numbers from a phrase. The invariants clamp it.
if (params.get("cam")) {
  try {
    manager.rig.setConfig(JSON.parse(params.get("cam")));
  } catch {
    console.warn("[cam] config not readable", params.get("cam"));
  }
}
const world = new Environment(manager.scene, worldFromPrompt(new URLSearchParams(typeof location === "undefined" ? "" : location.search).get("theme")));

const player = new Player(manager.scene);
const spawner = new Spawner(manager.scene);
const particles = new Particles(manager.scene);
const lines = new SpeedLines(manager.scene);
const hud = new HUD();
// ?debug=1 puts the camera's own numbers on the screen: the only way to tell a camera that is aimed wrong from
// a picture that is skewed by something else.
const debug = params.get("debug") === "1" ? new DebugReadout() : null;

const state = { running: false, score: 0, lives: 3 };

function reset() {
  state.running = true;
  state.score = 0;
  state.lives = 3;
  player.reset();
  spawner.reset();
  particles.reset();
  hud.setScore(0);
  hud.setLives(3);
  hud.hide();
}

function hit(pos) {
  state.lives -= 1;
  hud.setLives(state.lives);
  player.hurt();
  manager.shakeNow(0.55);
  particles.burst(pos.x, pos.y, pos.z, 0xff5c7a, 30, 8);
  if (state.lives <= 0) {
    state.running = false;
    const previous = bestScore();
    const isBest = state.score > previous;
    saveBest(state.score);
    manager.pullBack();
    hud.showOver(state.score, Math.max(previous, state.score), isBest, reset);
  }
}

function coin(pos) {
  state.score += 10;
  hud.setScore(state.score);
  particles.burst(pos.x, pos.y, pos.z, 0xffd166, 18, 5);
  spawner.speed = Math.min(14 + Math.floor(state.score / 50) * 2, 30);
}

hud.showStart(reset);

// For a screenshot run, or a deep link: #autostart goes straight into the game.
if (typeof location !== "undefined" && location.hash === "#autostart") reset();
// A verification hook: ?x=8 pins the player's lateral position, so a frame can be rendered at a position
// the game would normally never reach. Used to test whether an out-of-range x explains a bad camera.
const forcedX = Number(params.get("x"));
const pinX = Number.isFinite(forcedX) && params.get("x") !== null;
if (params.get("probe")?.includes("touch")) {
  // The same handlers a finger goes through, not a forced position: a synthetic touchstart/touchend pair.
  setTimeout(() => {
    const t = (x, y) => new Touch({ identifier: 1, target: document.body, clientX: x, clientY: y });
    window.dispatchEvent(new TouchEvent("touchstart", { touches: [t(200, 900)], changedTouches: [t(200, 900)] }));
    window.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t(320, 900)] }));
  }, 600);
}
if (params.get("probe")?.includes("lane")) setTimeout(() => player.moveLane(1), 500);
if (params.get("probe")?.includes("hit")) setTimeout(() => hit({ x: 0, y: 1, z: 0 }), 900);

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
  if (!state.running) {
    particles.update(dt);
    return;
  }
  player.update(dt);
  if (pinX) player.group.position.x = forcedX;
  manager.follow = player.group.position;
  if (debug) debug.update(manager.rig, manager.camera, player);
  spawner.update(dt, coin, hit, player.group.position.x);
  world.update(dt, spawner.speed);
  particles.update(dt);
  lines.update(dt, spawner.speed);
});
