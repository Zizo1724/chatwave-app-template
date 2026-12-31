import Phaser from "phaser";

/**
 * The world behind the runner, generated in code. Nothing here loads a file: a theme is a palette
 * plus three generated skylines (far, mid, near) and a road surface, so the same build can look like
 * a city, a forest, a desert or space without shipping a single image.
 *
 * The three layers scroll at different speeds against the road, which is what gives depth on a flat
 * phone screen. Everything is a TileSprite: one draw call per layer, no per-prop sprite cost.
 */
export const THEMES = {
  city: {
    sky: ["#0a1b2b", "#123a52"],
    towers: ["#0e2233", "#122b3f", "#17394f"],
    windows: "#ffe6a7",
    road: "#16303f",
    roadGrain: "#0e2230",
    dash: "#3d6a80",
    lamp: "#ffe6a7",
    rail: 0x2fd6bd,
  },
  forest: {
    sky: ["#06170f", "#123c25"],
    towers: ["#0b2417", "#0f2f1e", "#154026"],
    windows: "#b9ffd0",
    road: "#16301f",
    roadGrain: "#0d2216",
    dash: "#2f6a45",
    lamp: "#d9ffb0",
    rail: 0x63e08a,
  },
  desert: {
    sky: ["#2a1408", "#7a3a12"],
    towers: ["#4a2a12", "#5c3517", "#6f421c"],
    windows: "#ffd08a",
    road: "#4a2f18",
    roadGrain: "#3a2411",
    dash: "#8a5a2b",
    lamp: "#ffcf7a",
    rail: 0xffb347,
  },
  space: {
    sky: ["#04030f", "#120a2e"],
    towers: ["#120c2a", "#181038", "#1f1546"],
    windows: "#a9d4ff",
    road: "#150f2b",
    roadGrain: "#0d0920",
    dash: "#5a4ba8",
    lamp: "#c9b6ff",
    rail: 0x9d7bff,
  },
};

export function themeFromPrompt(prompt) {
  const text = String(prompt ?? "").toLowerCase();
  if (/forest|tree|jungle|nature|غابة|شجر/.test(text)) return "forest";
  if (/desert|sand|dune|صحر/.test(text)) return "desert";
  if (/space|galaxy|star|nebula|فضاء|نجوم/.test(text)) return "space";
  return "city";
}

function canvasTexture(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, width, height);
  const ctx = texture.getContext();
  draw(ctx, width, height);
  texture.refresh();
  return key;
}

/**
 * A vertical strip of blocks for one side of the street: roofs, walls and lit windows, drawn top-down.
 * Two of these scrolling past the road is what makes the street read as a city from above.
 */
function blockStripTexture(scene, key, theme, side) {
  return canvasTexture(scene, key, 128, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const wall = theme.towers[side % theme.towers.length];
    let y = -30;
    while (y < h + 30) {
      const bh = 70 + Math.random() * 90;
      const bw = 56 + Math.random() * 60;
      const x = side === 0 ? w - bw - Math.random() * 18 : Math.random() * 18;
      ctx.fillStyle = wall;
      ctx.fillRect(x, y, bw, bh);
      // roof edge
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, y, bw, 6);
      // lit windows down the wall
      ctx.fillStyle = theme.windows;
      const cols = Math.max(2, Math.floor(bw / 16));
      const rows = Math.max(2, Math.floor(bh / 18));
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          if (Math.random() > 0.4) continue;
          ctx.globalAlpha = 0.3 + Math.random() * 0.5;
          ctx.fillRect(x + 8 + c * 16, y + 10 + r * 18, 7, 8);
        }
      }
      ctx.globalAlpha = 1;
      y += bh + 8 + Math.random() * 20;
    }
  });
}

/** Street lamps on a transparent strip, so the near layer has something with a glow on it. */
function lampTexture(scene, key, theme) {
  return canvasTexture(scene, key, 512, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let x = 30; x < w; x += 128) {
      ctx.strokeStyle = "rgba(180,220,235,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x, h - 150);
      ctx.stroke();
      ctx.fillStyle = theme.lamp;
      ctx.beginPath();
      ctx.arc(x, h - 156, 9, 0, Math.PI * 2);
      ctx.fill();
      const glow = ctx.createRadialGradient(x, h - 156, 2, x, h - 156, 34);
      glow.addColorStop(0, "rgba(255,235,180,0.42)");
      glow.addColorStop(1, "rgba(255,235,180,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, h - 156, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function roadTexture(scene, key, theme) {
  return canvasTexture(scene, key, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = theme.road;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = theme.roadGrain;
    for (let i = 0; i < 900; i += 1) {
      ctx.globalAlpha = 0.25 + Math.random() * 0.35;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    ctx.globalAlpha = 1;
    // lane dashes down the middle
    ctx.fillStyle = theme.dash;
    for (let y = 0; y < h; y += 64) ctx.fillRect(w / 2 - 3, y, 6, 34);
  });
}

export default function buildBackdrop(scene, promptOrTheme) {
  const themeName = THEMES[promptOrTheme] ? promptOrTheme : themeFromPrompt(promptOrTheme);
  const theme = THEMES[themeName];
  const { width, height } = scene.scale;

  const skyKey = canvasTexture(scene, `sky-${themeName}`, 16, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.sky[0]);
    grad.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  const sky = scene.add.image(0, 0, skyKey).setOrigin(0).setDisplaySize(width, height).setDepth(-20);

  const roadLeft = width * 0.16;
  const roadRight = width * 0.84;

  const strips = [0, 1].map((side) => {
    const key = blockStripTexture(scene, `blocks-${themeName}-${side}`, theme, side);
    const sprite = scene.add
      .tileSprite(side === 0 ? 0 : roadRight, 0, side === 0 ? roadLeft : width - roadRight, height, key)
      .setOrigin(0)
      .setDepth(-8);
    return { sprite, speed: side === 0 ? 0.95 : 1.05 };
  });

  const lampKey = lampTexture(scene, `lamps-${themeName}`, theme);
  const lamps = [roadLeft - 26, roadRight + 26].map((x) =>
    scene.add.tileSprite(x, 0, 52, height, lampKey).setOrigin(0.5, 0).setDepth(-7).setAlpha(0.8),
  );

  const road = scene.add
    .tileSprite(roadLeft, 0, roadRight - roadLeft, height, roadTexture(scene, `road-${themeName}`, theme))
    .setOrigin(0)
    .setDepth(-6);

  scene.add.rectangle(roadLeft, 0, 3, height, theme.rail, 0.32).setOrigin(0).setDepth(-5);
  scene.add.rectangle(roadRight - 3, 0, 3, height, theme.rail, 0.32).setOrigin(0).setDepth(-5);

  return {
    themeName,
    theme,
    /** Scroll the world: the road sets the pace, the layers trail it by their own factor. */
    update(dt, speed = 300) {
      road.tilePositionY -= speed * dt;
      for (const lamp of lamps) lamp.tilePositionY -= speed * 0.9 * dt;
      for (const strip of strips) strip.sprite.tilePositionY -= speed * strip.speed * dt;
    },
    destroy() {
      sky.destroy();
      road.destroy();
      for (const lamp of lamps) lamp.destroy();
      for (const strip of strips) strip.sprite.destroy();
    },
  };
}
