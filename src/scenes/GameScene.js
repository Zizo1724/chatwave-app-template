import Phaser from "phaser";

import { sfx } from "../audio.js";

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

    this.add.rectangle(0, 0, width, height, 0x08131f).setOrigin(0);

    this.player = this.physics.add.image(width / 2, height * 0.78, "player").setDepth(5);
    this.player.body.setCircle(30, 2, 2);
    this.player.setCollideWorldBounds(true);

    this.coins = this.physics.add.group();
    this.spikes = this.physics.add.group();

    this.scoreText = this.add
      .text(28, 26, "0", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "52px",
        color: "#ffd166",
      })
      .setDepth(10);
    this.livesText = this.add
      .text(width - 28, 26, "♥♥♥", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "44px",
        color: "#ff5c7a",
      })
      .setOrigin(1, 0)
      .setDepth(10);

    this.physics.add.overlap(this.player, this.coins, (_p, coin) => this.collect(coin));
    this.physics.add.overlap(this.player, this.spikes, (_p, spike) => this.hurt(spike));

    this.spawnTimer = this.time.addEvent({
      delay: 620,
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
      const coin = this.coins.create(x, -40, "coin");
      coin.setVelocityY(this.speed);
      coin.body.setCircle(16, 2, 2);
    } else {
      const spike = this.spikes.create(x, -40, "spike");
      spike.setVelocityY(this.speed * 1.1);
      spike.body.setSize(30, 30);
    }
  }

  collect(coin) {
    coin.destroy();
    this.score += 10;
    this.scoreText.setText(String(this.score));
    sfx.coin();
    if (this.score % 100 === 0) this.speed += 40;
  }

  hurt(spike) {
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
