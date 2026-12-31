import * as THREE from "three";

/** Streaks at the edges of the lane that stretch and brighten with speed. They are what makes fast feel fast. */
export default class SpeedLines {
  constructor(scene) {
    this.lines = [];
    const mat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.0, depthWrite: false });
    this.material = mat;
    for (let i = 0; i < 26; i += 1) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 6), mat);
      const side = i % 2 === 0 ? -1 : 1;
      m.position.set(side * (2.2 + Math.random() * 6), 0.25 + Math.random() * 3, -40 + Math.random() * 45);
      scene.add(m);
      this.lines.push(m);
    }
  }

  update(dt, speed) {
    const t = Math.min(1, Math.max(0, (speed - 14) / 18));
    this.material.opacity = 0.12 + t * 0.5;
    for (const l of this.lines) {
      l.position.z += (speed * 2.6) * dt;
      if (l.position.z > 14) l.position.z = -46;
      l.scale.z = 0.6 + t * 1.6;
    }
  }
}
