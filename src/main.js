import Phaser from "phaser";

import BootScene from "./scenes/BootScene.js";
import MenuScene from "./scenes/MenuScene.js";
import GameScene from "./scenes/GameScene.js";
import GameOverScene from "./scenes/GameOverScene.js";

// FIT + CENTER_BOTH: one design size, letterboxed on any phone in either orientation, so the play
// area never crops and the touch targets stay where the person can reach them.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#08131f",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 720,
    height: 1280,
  },
  physics: { default: "arcade", arcade: { debug: false } },
  render: { antialias: true, pixelArt: false },
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
});

window.addEventListener("resize", () => game.scale.refresh());

