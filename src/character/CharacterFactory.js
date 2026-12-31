// The hero is drawn, not loaded: five states per theme, at 96x96, with a dark outline and a lighter
// top-lit band so the figure reads at phone size. A theme is a palette plus a silhouette choice, which
// is what lets a generated game ask for a ninja or an astronaut without any new assets.

export const THEMES = {
  runner: {
    skin: 0xf1c27d,
    skinShade: 0xd9a463,
    hair: 0x1e293b,
    jacket: 0x2563eb,
    jacketShade: 0x1d4ed8,
    pants: 0x0f172a,
    shoes: 0xf8fafc,
    accent: 0xffd166,
    headgear: "cap",
  },
  ninja: {
    skin: 0xe8b98a,
    skinShade: 0xcb9a6c,
    hair: 0x111827,
    jacket: 0x334155,
    jacketShade: 0x1f2937,
    pants: 0x0b1220,
    shoes: 0x1f2937,
    accent: 0xef4444,
    headgear: "headband",
  },
  space: {
    skin: 0xf1c27d,
    skinShade: 0xd9a463,
    hair: 0x1e293b,
    jacket: 0xe2e8f0,
    jacketShade: 0xb6c2d1,
    pants: 0x94a3b8,
    shoes: 0x475569,
    accent: 0x38bdf8,
    headgear: "helmet",
  },
  fantasy: {
    skin: 0xe8b98a,
    skinShade: 0xcb9a6c,
    hair: 0x7c2d12,
    jacket: 0x15803d,
    jacketShade: 0x14532d,
    pants: 0x44403c,
    shoes: 0x78350f,
    accent: 0xfacc15,
    headgear: "hood",
  },
};

const OUTLINE = 0x0f172a;

/** Which theme a prompt asks for. Defaults to the runner, so a game without a word about it still works. */
export function themeFromPrompt(text) {
  const t = String(text ?? "").toLowerCase();
  if (/ninja|نينجا|ساموراي|samurai/.test(t)) return "ninja";
  if (/space|astronaut|فضاء|رائد/.test(t)) return "space";
  if (/fantasy|knight|wizard|فانتازيا|فارس|ساحر/.test(t)) return "fantasy";
  return "runner";
}

function hero(g, theme, pose) {
  const c = THEMES[theme] ?? THEMES.runner;
  const { armL, armR, legL, legR, bob, lean, armsUp } = pose;

  g.clear();

  // shadowed ground contact
  g.fillStyle(0x000000, 0.18);
  g.fillEllipse(48, 92, 44, 10);

  const limb = (x1, y1, x2, y2, width, color) => {
    g.lineStyle(width + 4, OUTLINE, 1);
    g.lineBetween(x1, y1, x2, y2);
    g.lineStyle(width, color, 1);
    g.lineBetween(x1, y1, x2, y2);
  };

  const hipY = 58 + bob;
  const shoulderY = 40 + bob;

  // legs, drawn before the torso so the hips overlap them
  const footL = { x: 42 - Math.sin(legL) * 16, y: hipY + 28 - Math.abs(Math.sin(legL)) * 4 };
  const footR = { x: 54 - Math.sin(legR) * 16, y: hipY + 28 - Math.abs(Math.sin(legR)) * 4 };
  limb(42, hipY, footL.x, footL.y, 11, c.pants);
  limb(54, hipY, footR.x, footR.y, 11, c.pants);
  // sneakers: a shoe body with a rounded toe, so a stride reads
  for (const foot of [footL, footR]) {
    g.fillStyle(OUTLINE, 1);
    g.fillRoundedRect(foot.x - 8, foot.y, 16, 9, 4);
    g.fillStyle(c.shoes, 1);
    g.fillRoundedRect(foot.x - 6.5, foot.y + 1.5, 13, 6, 3);
  }

  // arms, behind the torso
  const armSwingL = armsUp ? -1.2 : armL;
  const armSwingR = armsUp ? -1.2 : armR;
  limb(38, shoulderY + 2, 38 - Math.sin(armSwingL) * 14, shoulderY + 18 - Math.cos(armSwingL) * 12, 9, c.jacket);
  limb(58, shoulderY + 2, 58 - Math.sin(armSwingR) * 14, shoulderY + 18 - Math.cos(armSwingR) * 12, 9, c.jacket);
  // skin forearms
  g.fillStyle(c.skin, 1);
  g.fillCircle(38 - Math.sin(armSwingL) * 14, shoulderY + 18 - Math.cos(armSwingL) * 12, 4.5);
  g.fillCircle(58 - Math.sin(armSwingR) * 14, shoulderY + 18 - Math.cos(armSwingR) * 12, 4.5);

  // torso: jacket with a darker lower band and a light edge, leaning into the run
  const leanX = lean * 4;
  g.fillStyle(OUTLINE, 1);
  g.fillRoundedRect(33 + leanX, shoulderY - 4, 30, 30, 11);
  g.fillStyle(c.jacket, 1);
  g.fillRoundedRect(35 + leanX, shoulderY - 2, 26, 26, 10);
  g.fillStyle(c.jacketShade, 1);
  g.fillRoundedRect(35 + leanX, shoulderY + 14, 26, 10, 8);
  // accent stripe across the back
  g.fillStyle(c.accent, 1);
  g.fillRoundedRect(35 + leanX, shoulderY + 6, 26, 3, 2);

  // head: back of the head, hair or the theme's headgear, no face
  const headY = shoulderY - 18;
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(48 + leanX, headY, 15);
  g.fillStyle(c.skin, 1);
  g.fillCircle(48 + leanX, headY, 13);
  g.fillStyle(c.hair, 1);
  g.slice(48 + leanX, headY, 13, Math.PI, Math.PI * 2, false);
  g.fillPath();

  if (c.headgear === "cap") {
    g.fillStyle(c.hair, 1);
    g.fillRoundedRect(36 + leanX, headY - 8, 24, 10, 5);
    g.fillStyle(c.accent, 1);
    g.fillRect(46 + leanX, headY - 6, 4, 4);
  } else if (c.headgear === "headband") {
    g.fillStyle(c.accent, 1);
    g.fillRoundedRect(35 + leanX, headY - 6, 26, 5, 2);
  } else if (c.headgear === "helmet") {
    g.fillStyle(0xdbeafe, 0.55);
    g.fillCircle(48 + leanX, headY, 17);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeCircle(48 + leanX, headY, 17);
  } else if (c.headgear === "hood") {
    g.fillStyle(c.jacketShade, 1);
    g.slice(48 + leanX, headY + 2, 15, Math.PI * 0.9, Math.PI * 2.1, false);
    g.fillPath();
  }
}

export default class CharacterFactory {
  /**
   * Draws every state for a theme and registers the animations the game binds to.
   * States: idle (breathing), run1 and run2 (alternating stride), jump (reach, knees bent), hit (recoil).
   */
  static build(scene, theme = "runner") {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });

    const poses = {
      idle: { armL: 0.12, armR: -0.12, legL: 0.05, legR: -0.05, bob: 0, lean: 0, armsUp: false },
      run1: { armL: 0.9, armR: -0.9, legL: 0.8, legR: -0.8, bob: -1, lean: 0.6, armsUp: false },
      run2: { armL: -0.9, armR: 0.9, legL: -0.8, legR: 0.8, bob: -2, lean: 0.6, armsUp: false },
      jump: { armL: 0, armR: 0, legL: 1.1, legR: 0.7, bob: -2, lean: 0, armsUp: true },
      hit: { armL: -0.5, armR: 0.6, legL: 0.4, legR: -0.3, bob: 2, lean: -0.8, armsUp: false },
    };

    for (const [name, pose] of Object.entries(poses)) {
      hero(g, theme, pose);
      g.generateTexture(`player_${name}`, 96, 96);
    }
    g.destroy();

    // Registered once per theme, so a scene can just play them by name.
    const anims = [
      { key: "anim_idle", frames: ["player_idle"], rate: 1, repeat: -1 },
      { key: "anim_run", frames: ["player_run1", "player_run2"], rate: 9, repeat: -1 },
      { key: "anim_jump", frames: ["player_jump"], rate: 1, repeat: 0 },
      { key: "anim_hit", frames: ["player_hit"], rate: 1, repeat: 0 },
    ];
    for (const a of anims) {
      if (scene.anims.exists(a.key)) continue;
      scene.anims.create({
        key: a.key,
        frames: a.frames.map((frame) => ({ key: frame })),
        frameRate: a.rate,
        repeat: a.repeat,
      });
    }
    return theme;
  }
}
