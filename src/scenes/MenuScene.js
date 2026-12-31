import Phaser from "phaser";

import { sfx } from "../audio.js";
import { bestScore } from "./GameOverScene.js";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x07121b).setOrigin(0);

    // A few slow stars behind the panel, so the menu is not a flat colour.
    for (let i = 0; i < 40; i += 1) {
      const s = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), "star");
      s.setAlpha(0.2 + Math.random() * 0.5);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 900 + Math.random() * 1600, yoyo: true, repeat: -1 });
    }

    this.add.rectangle(width / 2, height / 2, width * 0.86, 520, 0x0d2434, 0.96).setStrokeStyle(2, 0x38e1c4, 0.3);

    this.add
      .text(width / 2, height * 0.3, "نجمع الجواهر", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "64px",
        color: "#38e1c4",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.4, "حرّك إصبعك في أي مكان للتحكم", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "28px",
        color: "#9fd8f2",
        align: "center",
        wordWrap: { width: width * 0.7 },
      })
      .setOrigin(0.5);

    const best = bestScore();
    this.add
      .text(width / 2, height * 0.49, best > 0 ? `أعلى نتيجة ${best}` : "اجمع أكبر عدد من الجواهر", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "28px",
        color: "#ffd166",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    const start = this.add
      .text(width / 2, height * 0.62, "ابدأ", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "44px",
        color: "#04222b",
        backgroundColor: "#4bf0d4",
        padding: { x: 56, y: 20 },
        fontStyle: "bold",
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
