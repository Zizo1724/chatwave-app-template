import Phaser from "phaser";

import CharacterFactory, { themeFromPrompt } from "../character/CharacterFactory.js";

/**
 * No image files at all: every texture is drawn once here, so a missing asset cannot leave a blank
 * screen. The runner is drawn twice (legs apart, legs together) so a two-frame run cycle reads as
 * running without a sprite sheet.
 */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  runner(g, legsApart, name) {
    g.clear();
    // legs
    g.fillStyle(0x1fa79a, 1);
    if (legsApart) {
      g.fillRoundedRect(26, 74, 12, 26, 5);
      g.fillRoundedRect(42, 74, 12, 26, 5);
    } else {
      g.fillRoundedRect(30, 74, 12, 22, 5);
      g.fillRoundedRect(40, 74, 12, 22, 5);
    }
    // arms
    g.fillStyle(0x1fa79a, 1);
    g.fillRoundedRect(18, 44, 10, 26, 5);
    g.fillRoundedRect(52, 44, 10, 26, 5);
    // torso
    g.fillStyle(0x2fd6bd, 1);
    g.fillRoundedRect(24, 38, 32, 40, 12);
    // head
    g.fillStyle(0xd8fff7, 1);
    g.fillCircle(40, 26, 15);
    // visor
    g.fillStyle(0x08131f, 1);
    g.fillRoundedRect(30, 20, 20, 7, 3);
    g.generateTexture(name, 80, 104);
  }

  create() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    this.runner(g, true, "runner-a");
    this.runner(g, false, "runner-b");
    // The game scene asks for "player": the same art, so the new look lands without renaming the scene.
    this.runner(g, true, "player");

    // Gem: a faceted diamond, brighter at the top facet so it reads as a jewel, not a coin disc.
    g.clear();
    g.fillStyle(0xffd166, 1);
    g.fillTriangle(18, 2, 36, 18, 18, 36);
    g.fillTriangle(18, 2, 0, 18, 18, 36);
    g.fillStyle(0xfff3c4, 1);
    g.fillTriangle(18, 2, 27, 13, 9, 13);
    g.lineStyle(2, 0xfff8dd, 0.9);
    g.strokeTriangle(18, 2, 36, 18, 18, 36);
    g.strokeTriangle(18, 2, 0, 18, 18, 36);
    g.generateTexture("gem", 36, 38);
    g.generateTexture("coin", 36, 38);

    // Two obstacle silhouettes: a spiked block and a saw blade. Both have a hot outline.
    g.clear();
    g.fillStyle(0xff5c7a, 1);
    g.fillRoundedRect(2, 2, 40, 40, 8);
    g.fillStyle(0xff2d55, 1);
    g.fillTriangle(0, 2, 22, -12, 44, 2);
    g.fillTriangle(0, 42, 22, 56, 44, 42);
    g.lineStyle(3, 0xff9db0, 1);
    g.strokeRoundedRect(2, 2, 40, 40, 8);
    g.generateTexture("block", 44, 44);
    g.generateTexture("spike", 44, 44);

    g.clear();
    g.fillStyle(0xff5c7a, 1);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      g.fillTriangle(22 + Math.cos(a) * 8, 22 + Math.sin(a) * 8, 22 + Math.cos(a + 0.6) * 8, 22 + Math.sin(a + 0.6) * 8, 22 + Math.cos(a + 0.3) * 22, 22 + Math.sin(a + 0.3) * 22);
    }
    g.fillStyle(0x2a0f18, 1);
    g.fillCircle(22, 22, 7);
    g.lineStyle(2, 0xff9db0, 0.9);
    g.strokeCircle(22, 22, 20);
    g.generateTexture("saw", 44, 44);

    // One 4px dot, used for every particle burst.
    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture("spark", 8, 8);

    // Star for the parallax sky.
    g.clear();
    g.fillStyle(0x9fe8ff, 1);
    g.fillCircle(2, 2, 2);
    g.generateTexture("star", 4, 4);

    // Joystick parts.
    g.clear();
    g.fillStyle(0x14324a, 1);
    g.fillCircle(90, 90, 88);
    g.lineStyle(6, 0x2e6f8f, 1);
    g.strokeCircle(90, 90, 80);
    g.fillStyle(0x9fd8f2, 0.5);
    g.fillCircle(90, 90, 34);
    g.generateTexture("stick-base", 180, 180);

    g.clear();
    g.fillStyle(0xd8f4ff, 0.92);
    g.fillCircle(40, 40, 38);
    g.generateTexture("stick-knob", 80, 80);

    // The hero frames and the animations, for the theme this game asked for.
    const theme = themeFromPrompt(typeof location !== "undefined" ? new URLSearchParams(location.search).get("theme") : "");
    CharacterFactory.build(this, theme);
    this.registry.set("theme", theme);

    g.destroy();
    // #autostart skips the menu, for a screenshot run or a deep link.
    this.scene.start(typeof location !== "undefined" && location.hash === "#autostart" ? "Game" : "Menu");
  }
}
