import * as THREE from "three";

const COUNT = 220;

/**
 * One pooled particle system for both the coin burst and the crash. Allocating a burst per event is
 * what makes a phone stutter; here the buffer is fixed and only the positions change.
 */
export default class Particles {
  constructor(scene) {
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(COUNT * 3);
    this.velocities = new Float32Array(COUNT * 3);
    this.life = new Float32Array(COUNT);
    geo.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.material = new THREE.PointsMaterial({ size: 0.22, color: 0xffd166, transparent: true, opacity: 0.95, depthWrite: false });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
    for (let i = 0; i < COUNT; i += 1) this.positions[i * 3 + 1] = -999;
  }

  burst(x, y, z, color, count = 24, power = 6) {
    this.material.color.setHex(color);
    for (let i = 0; i < count; i += 1) {
      const i3 = this.cursor * 3;
      this.positions[i3] = x;
      this.positions[i3 + 1] = y;
      this.positions[i3 + 2] = z;
      this.velocities[i3] = (Math.random() - 0.5) * power;
      this.velocities[i3 + 1] = Math.random() * power * 0.8 + 1;
      this.velocities[i3 + 2] = (Math.random() - 0.5) * power;
      this.life[this.cursor] = 0.75;
      this.cursor = (this.cursor + 1) % COUNT;
    }
  }

  update(dt) {
    for (let i = 0; i < COUNT; i += 1) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const i3 = i * 3;
      this.velocities[i3 + 1] -= 14 * dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;
      if (this.life[i] <= 0) this.positions[i3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }

  reset() {
    for (let i = 0; i < COUNT; i += 1) {
      this.life[i] = 0;
      this.positions[i * 3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}
