import Phaser from "phaser";

// No image files at all: every texture is drawn once into a canvas here, so a missing asset cannot
// leave the person looking at an empty screen.
export default class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.clear();
    g.fillStyle(0x38e1c4, 1);
    g.fillCircle(32, 32, 30);
    g.fillStyle(0x0b3b3a, 1);
    g.fillCircle(23, 24, 6);
    g.fillCircle(41, 24, 6);
    g.generateTexture("player", 64, 64);

    g.clear();
    g.fillStyle(0xffd166, 1);
    g.fillCircle(18, 18, 16);
    g.fillStyle(0xfff3c4, 1);
    g.fillCircle(13, 13, 6);
    g.generateTexture("coin", 36, 36);

    g.clear();
    g.fillStyle(0xff5c7a, 1);
    g.fillTriangle(0, 40, 20, 0, 40, 40);
    g.generateTexture("spike", 40, 40);

    g.clear();
    g.fillStyle(0x14324a, 1);
    g.fillCircle(90, 90, 88);
    g.lineStyle(6, 0x2e6f8f, 1);
    g.strokeCircle(90, 90, 80);
    g.fillStyle(0x9fd8f2, 0.55);
    g.fillCircle(90, 90, 34);
    g.generateTexture("stick-base", 180, 180);

    g.clear();
    g.fillStyle(0xd8f4ff, 0.9);
    g.fillCircle(40, 40, 38);
    g.generateTexture("stick-knob", 80, 80);

    g.destroy();
    this.scene.start("Menu");
  }
}
