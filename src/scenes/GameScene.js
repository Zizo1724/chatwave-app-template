import Phaser from "phaser";

import { sfx } from "../audio.js";
import buildBackdrop from "../world/Backdrop.js";

const STICK_DEAD_ZONE = 12;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
    this.score = 0;
    this.lives = 3;
    this.drift = new Phaser.Math.Vector2(0, 0);
  }

  create() {
    const { width, height } = this.scale;
    this.score = 0;
    this.lives = 3;
    this.over = false;
    this.speed = 200;

    // The generated world: sky, three scrolling skylines, lamps and a textured road. The theme comes
    // from the prompt, so "forest runner" and "space runner" give the same game a different place.
    this.backdrop = buildBackdrop(this, this.themePrompt ?? "city");

    // Scaled up so the character has presence on a tall phone screen.
    this.player = this.physics.add.sprite(width / 2, height * 0.78, "player_idle").setDepth(5).setScale(2.2);
    // Framing, not physics: a small zoom and a dead zone mean the camera only moves when the runner leaves the
    // middle of the screen, so a lane change reads as movement without the street sliding under him. The zoom
    // is also the margin that keeps the world's edges out of frame when the camera does move.
    // No zoom: the design size is exactly one screen, so a zoom crops the HUD with it. The dead zone and the
    // bounds are what frame the runner, and they stay correct when the world grows past one screen.
    this.cameras.main.setZoom(1);
    // The world is exactly one screen, so the camera may pan inside it and never past it: without bounds the
    // follow showed empty space under the street.
    this.cameras.main.setBounds(0, 0, width, height);
    this.cameras.main.setDeadzone(160, 220);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.player.play("anim_run");
    this.player.body.setCircle(26, 14, 26);
    this.player.setCollideWorldBounds(true);

    this.coins = this.physics.add.group();
    this.spikes = this.physics.add.group();

    // A scrim under the HUD: the score sits over a lit city wall otherwise.
    this.add.rectangle(0, 0, width, 92, 0x04101a, 0.55).setOrigin(0).setDepth(9).setScrollFactor(0);

    this.add.text(28, 12, "النقاط", { fontFamily: "system-ui, sans-serif", fontSize: "13px", color: "#6ea7bd", fontStyle: "bold" }).setDepth(10);
    this.scoreText = this.add
      .text(28, 26, "0", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "52px",
        color: "#ffd166",
      })
      .setDepth(10)
      .setScrollFactor(0);
    this.livesText = this.add
      .text(width - 28, 26, "♥♥♥", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "44px",
        color: "#ff5c7a",
      })
      .setOrigin(1, 0)
      .setDepth(10)
      .setScrollFactor(0);

    // One pooled emitter for pickups and crashes.
    this.sparks = this.add.particles(0, 0, "spark", {
      lifespan: 420,
      speed: { min: 60, max: 260 },
      scale: { start: 1.1, end: 0 },
      alpha: { start: 1, end: 0 },
      gravityY: 420,
      emitting: false,
    }).setDepth(8);

    this.physics.add.overlap(this.player, this.coins, (_p, coin) => this.collect(coin));
    this.physics.add.overlap(this.player, this.spikes, (_p, spike) => this.hurt(spike));

    this.spawnTimer = this.time.addEvent({
      delay: 520,
      loop: true,
      callback: () => this.spawn(),
    });

    this.stick = this.add.image(0, 0, "stick-base").setDepth(20).setAlpha(0).setScale(0.9);
    this.knob = this.add.image(0, 0, "stick-knob").setDepth(21).setAlpha(0).setScale(0.9);
    this.stickOrigin = new Phaser.Math.Vector2(0, 0);
    this.stickPointer = null;

    this.input.on("pointerdown", (p) => this.stickDown(p));
    this.input.on("pointermove", (p) => {
      if (this.stickPointer === p.id) this.stickMove(p);
    });
    const release = () => this.stickUp();
    this.input.on("pointerup", release);
    this.input.on("pointerupoutside", release);

    // Keyboard stays for a desktop preview; the phone never needs it.
    this.cursors = this.input.keyboard?.createCursorKeys();
  }

  stickDown(pointer) {
    this.stickPointer = pointer.id;
    this.stickOrigin.set(pointer.x, pointer.y);
    this.stick.setPosition(pointer.x, pointer.y).setAlpha(0.5);
    this.knob.setPosition(pointer.x, pointer.y).setAlpha(0.8);
  }

  stickMove(pointer) {
    const dx = pointer.x - this.stickOrigin.x;
    const dy = pointer.y - this.stickOrigin.y;
    const len = Math.hypot(dx, dy);
    const max = 90;
    const clamped = Math.min(len, max);
    const nx = len > 0 ? dx / len : 0;
    const ny = len > 0 ? dy / len : 0;
    this.knob.setPosition(this.stickOrigin.x + nx * clamped, this.stickOrigin.y + ny * clamped);
    if (len < STICK_DEAD_ZONE) {
      this.drift.set(0, 0);
    } else {
      this.drift.set(nx, ny);
    }
  }

  stickUp() {
    this.stickPointer = null;
    this.drift.set(0, 0);
    this.stick.setAlpha(0);
    this.knob.setAlpha(0);
  }

  spawn() {
    if (this.over) return;
    const { width } = this.scale;
    const x = Phaser.Math.Between(50, width - 50);
    const roll = Math.random();
    if (roll < 0.7) {
      const coin = this.coins.create(x, -40, Math.random() < 0.5 ? "gem" : "coin");
      coin.setVelocityY(this.speed);
      this.tweens.add({ targets: coin, angle: 360, duration: 1500, repeat: -1 });
      coin.body.setCircle(16, 2, 2);
    } else {
      const spike = this.spikes.create(x, -40, Math.random() < 0.5 ? "saw" : "spike");
      spike.setVelocityY(this.speed * 1.1);
      spike.body.setSize(30, 30);
    }
  }

  collect(coin) {
    if (this.sparks) {
      this.sparks.setParticleTint(0xffd166);
      this.sparks.explode(14, coin.x, coin.y);
    }
    coin.destroy();
    this.score += 10;
    this.scoreText.setText(String(this.score));
    sfx.coin();
    if (this.score % 100 === 0) this.speed += 40;
  }

  hurt(spike) {
    if (this.sparks) {
      this.sparks.setParticleTint(0xff5c7a);
      this.sparks.explode(22, spike.x, spike.y);
    }
    spike.destroy();
    this.lives -= 1;
    this.livesText.setText("♥".repeat(Math.max(0, this.lives)) || "—");
    sfx.hit();
    this.cameras.main.shake(120, 0.008);
    if (this.lives <= 0) this.end();
  }

  end() {
    if (this.over) return;
    this.over = true;
    this.spawnTimer.remove();
    sfx.over();
    this.scene.start("GameOver", { score: this.score });
  }

  update(_time, delta) {
    if (this.over) return;
    const dt = delta / 1000;

    if (this.backdrop) this.backdrop.update(dt, 420 + this.speed);

    const speed = 520;
    let vx = this.drift.x * speed;
    let vy = this.drift.y * speed;

    if (this.cursors) {
      if (this.cursors.left?.isDown) vx = -speed;
      if (this.cursors.right?.isDown) vx = speed;
      if (this.cursors.up?.isDown) vy = -speed;
      if (this.cursors.down?.isDown) vy = speed;
    }
    this.player.setVelocity(vx, vy);

    // One state at a time, driven by what the body is doing: hit, then air, then run, then idle.
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    const want = this.hurtFlash > 0 ? "anim_hit" : this.grounded ? "anim_run" : "anim_jump";
    if (this.player.anims.currentAnim?.key !== want) this.player.play(want, true);

    this.coins.children.each((c) => {
      if (c.y > this.scale.height + 60) c.destroy();
      return true;
    });
    this.spikes.children.each((s) => {
      if (s.y > this.scale.height + 60) s.destroy();
      return true;
    });

    // The world speeds up on its own as the score climbs, so a good run stays tense.
    this.speed = Math.min(200 + Math.floor(this.score / 50) * 25, 620);
    this.coins.children.each((c) => {
      c.setVelocityY(this.speed);
      return true;
    });
    this.spikes.children.each((s) => {
      s.setVelocityY(this.speed * 1.1);
      return true;
    });
    void dt;
  }
}
