import * as THREE from "three";

/**
 * The world around the lane. Everything that repeats is an InstancedMesh: a city block of individually
 * lit buildings is hundreds of draw calls and tanks a mid-range phone, while four instanced batches cost
 * four. Props are recycled by position, so nothing is allocated while the game runs.
 */

export const WORLD_THEMES = ["city", "forest", "desert", "space"];

export function worldFromPrompt(text) {
  const t = String(text ?? "").toLowerCase();
  if (/forest|jungle|woods|غابة|شجر|أدغال/.test(t)) return "forest";
  if (/desert|sand|temple|صحرا|صحراء|رمل|معبد/.test(t)) return "desert";
  if (/space|galaxy|stars|فضاء|مجرة|نجوم/.test(t)) return "space";
  return "city";
}

/** A procedural texture: cheap grain, no image file, no download. */
function grainTexture(base, spot, size = 64) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 3; i += 1) {
    ctx.fillStyle = spot;
    ctx.globalAlpha = 0.04 + Math.random() * 0.06;
    const r = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** A facade with lit windows: the one texture that makes an instanced box read as a tower. */
function facadeTexture(base, lit, size = 64) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const cols = 6;
  const rows = 8;
  const w = size / cols;
  const h = size / rows;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const on = Math.random() < 0.45;
      ctx.fillStyle = on ? lit : "rgba(0,0,0,0.35)";
      ctx.globalAlpha = on ? 0.55 + Math.random() * 0.4 : 0.5;
      ctx.fillRect(x * w + w * 0.18, y * h + h * 0.2, w * 0.64, h * 0.5);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const PALETTES = {
  city: { ground: ["#0b1622", "#16283a"], prop: 0x1b3a52, accent: 0x38e1c4, lamp: 0xffe6a7, sky: 0x071019 },
  forest: { ground: ["#08170f", "#123021"], prop: 0x14532d, accent: 0x4ade80, lamp: 0xfff1b8, sky: 0x06120c },
  desert: { ground: ["#1b1207", "#3a2610"], prop: 0x7c5a2a, accent: 0xfbbf24, lamp: 0xffd9a0, sky: 0x140d05 },
  space: { ground: ["#05060f", "#0d1030"], prop: 0x312e81, accent: 0x8b5cf6, lamp: 0xa5b4fc, sky: 0x04050c },
};

export default class Environment {
  constructor(scene, theme = "city") {
    this.scene = scene;
    this.theme = WORLD_THEMES.includes(theme) ? theme : "city";
    const p = PALETTES[this.theme];
    this.palette = p;

    // sky and fog agree, so the horizon is a fade rather than a seam
    scene.background = new THREE.Color(p.sky);
    scene.fog = new THREE.Fog(p.sky, 24, 62);

    this.buildGround(p);
    this.buildProps(p);
    this.buildLamps(p);
    this.buildContactShadows();
  }

  buildGround(p) {
    const tex = grainTexture(p.ground[0], p.ground[1], 64);
    tex.repeat.set(4, 24);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 140),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.08 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -40;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // a lighter lane down the middle so the play area reads against the dark ground
    const laneTex = grainTexture(p.ground[1], p.ground[0], 32);
    laneTex.repeat.set(2, 30);
    const lane = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 140),
      new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.88, metalness: 0.12 }),
    );
    lane.rotation.x = -Math.PI / 2;
    lane.position.set(0, 0.01, -40);
    this.scene.add(lane);
  }

  buildProps(p) {
    const count = 64;
    const geometry = this.theme === "city"
      ? new THREE.BoxGeometry(2.4, 1, 2.4)
      : this.theme === "forest"
        ? new THREE.ConeGeometry(1.5, 5, 7)
        : this.theme === "desert"
          ? new THREE.CylinderGeometry(0.9, 1.2, 4, 6)
          : new THREE.IcosahedronGeometry(1.2, 0);
    const facade = this.theme === "city" ? facadeTexture("#101f2c", "#ffe6a7") : null;
    if (facade) {
      facade.repeat.set(1, 2);
    }
    const material = new THREE.MeshStandardMaterial({
      color: p.prop,
      map: facade ?? undefined,
      emissiveMap: facade ?? undefined,
      roughness: this.theme === "space" ? 0.35 : 0.85,
      metalness: this.theme === "city" ? 0.25 : 0.05,
      emissive: facade ? 0xffe6a7 : p.accent,
      emissiveIntensity: facade ? 0.85 : 0.04,
    });
    this.props = new THREE.InstancedMesh(geometry, material, count);
    this.props.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.props.castShadow = true;
    this.props.receiveShadow = true;
    this.scene.add(this.props);

    this.propState = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const pos = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const height = this.theme === "city" ? 4 + Math.random() * 14 : 1 + Math.random() * 2;
      pos.set(side * (7 + Math.random() * 14), this.theme === "city" ? height / 2 : height * 0.9, -80 + Math.random() * 100);
      s.set(1, this.theme === "city" ? height : 1 + Math.random() * 0.6, 1);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
      m.compose(pos, q, s);
      this.props.setMatrixAt(i, m);
      this.propState.push({ x: pos.x, y: pos.y, z: pos.z, sy: s.y, spin: Math.random() * Math.PI });
    }
    this.props.instanceMatrix.needsUpdate = true;
  }

  buildLamps(p) {
    // Street lamps: a post and a glowing head, both instanced, spaced down the sides.
    const count = 24;
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.6, metalness: 0.4 });
    const headGeo = new THREE.SphereGeometry(0.22, 10, 8);
    const headMat = new THREE.MeshStandardMaterial({ color: p.lamp, emissive: p.lamp, emissiveIntensity: 1.6, roughness: 0.3 });

    this.posts = new THREE.InstancedMesh(postGeo, postMat, count);
    this.heads = new THREE.InstancedMesh(headGeo, headMat, count);
    this.scene.add(this.posts, this.heads);

    this.lampState = [];
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -78 + (i / count) * 96;
      const x = side * 6.2;
      m.makeTranslation(x, 2.1, z);
      this.posts.setMatrixAt(i, m);
      m.makeTranslation(x, 4.3, z);
      this.heads.setMatrixAt(i, m);
      this.lampState.push({ x, z });
    }
    this.posts.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;

    // One point light near the runner stands in for the whole row: many lights is what kills the frame rate.
    const glow = new THREE.PointLight(p.lamp, 1.1, 26);
    glow.position.set(0, 4, 4);
    this.scene.add(glow);
    this.glow = glow;
  }

  buildContactShadows() {
    // A dark quad under every prop, instanced, so nothing looks like it floats.
    const geo = new THREE.PlaneGeometry(3, 3);
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
    this.shadowQuads = new THREE.InstancedMesh(geo, mat, this.propState.length);
    this.scene.add(this.shadowQuads);
    this.updateShadows();
  }

  updateShadows() {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const s = new THREE.Vector3(1, 1, 1);
    this.propState.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, 0.02, p.z), q, s);
      this.shadowQuads.setMatrixAt(i, m);
    });
    this.shadowQuads.instanceMatrix.needsUpdate = true;
  }

  /** Move the world past the runner: props and lamps recycle to the back when they pass the camera. */
  update(dt, speed) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const pos = new THREE.Vector3();

    for (let i = 0; i < this.propState.length; i += 1) {
      const p = this.propState[i];
      p.z += speed * dt * 0.9;
      if (p.z > 16) {
        p.z = -90 - Math.random() * 20;
        p.x = (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 14);
        p.spin = Math.random() * Math.PI;
      }
      pos.set(p.x, p.y, p.z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.spin);
      s.set(1, p.sy, 1);
      m.compose(pos, q, s);
      this.props.setMatrixAt(i, m);
    }
    this.props.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.lampState.length; i += 1) {
      const l = this.lampState[i];
      l.z += speed * dt * 0.9;
      if (l.z > 16) l.z = -84;
      m.makeTranslation(l.x, 2.1, l.z);
      this.posts.setMatrixAt(i, m);
      m.makeTranslation(l.x, 4.3, l.z);
      this.heads.setMatrixAt(i, m);
    }
    this.posts.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;
    this.updateShadows();
  }
}
