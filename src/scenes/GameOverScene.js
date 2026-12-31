import Phaser from "phaser";

import { sfx } from "../audio.js";

const KEY = "wavy-2d-best";

export function bestScore() {
  try {
    return Number(localStorage.getItem(KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > bestScore()) localStorage.setItem(KEY, String(score));
  } catch {
    /* private mode: the score simply does not persist */
  }
}

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOver");
  }

  init(data) {
    this.finalScore = (data && data.score) || 0;
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x08131f).setOrigin(0);
    const previous = bestScore();
    saveBest(this.finalScore);

    this.add
      .rectangle(width / 2, height / 2, width * 0.86, 460, 0x0d2434, 0.96)
      .setStrokeStyle(2, 0x38e1c4, 0.3)
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.3, "انتهت الجولة", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "72px",
        color: "#ff5c7a",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.44, `نتيجتك: ${this.finalScore}`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "44px",
        color: "#9fd8f2",
      })
      .setOrigin(0.5);

    const best = Math.max(previous, this.finalScore);
    this.add
      .text(width / 2, height * 0.54, this.finalScore > previous ? `رقم قياسي جديد: ${best}` : `أعلى نتيجة: ${best}`, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "34px",
        color: "#ffd166",
      })
      .setOrigin(0.5);

    const again = this.add
      .text(width / 2, height * 0.72, "تاني", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "52px",
        color: "#08131f",
        backgroundColor: "#38e1c4",
        padding: { x: 52, y: 20 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const go = () => {
      sfx.start();
      this.scene.start("Game");
    };
    again.on("pointerdown", go);
    this.input.keyboard?.once("keydown-SPACE", go);
  }
}
