import Phaser from "phaser";

import { sfx } from "../audio.js";
import { bestScore } from "./GameOverScene.js";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x08131f).setOrigin(0);

    this.add
      .text(width / 2, height * 0.28, "نجمع النجوم", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "72px",
        color: "#38e1c4",
        align: "center",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.4, "حرّك إصبعك في أي مكان للتحكم", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "30px",
        color: "#9fd8f2",
        align: "center",
        wordWrap: { width: width * 0.8 },
      })
      .setOrigin(0.5);

    const best = bestScore();
    if (best > 0) {
      this.add
        .text(width / 2, height * 0.5, `أعلى نتيجة: ${best}`, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "34px",
          color: "#ffd166",
        })
        .setOrigin(0.5);
    }

    const start = this.add
      .text(width / 2, height * 0.68, "ابدأ", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "56px",
        color: "#08131f",
        backgroundColor: "#38e1c4",
        padding: { x: 56, y: 22 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const go = () => {
      sfx.start();
      this.scene.start("Game");
    };
    start.on("pointerdown", go);
    this.input.keyboard?.once("keydown-SPACE", go);
  }
}
