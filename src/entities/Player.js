import * as THREE from "three";

/** The thing the person controls: one rounded box, moved by a target lane and a jump velocity. */
export default class Player {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1.1, 1.1, 1.1, 2, 2, 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x38e1c4,
      roughness: 0.35,
      metalness: 0.25,
      emissive: 0x0a4a44,
      emissiveIntensity: 0.6,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.position.set(0, 0.55, 6);
    scene.add(this.mesh);

    this.lane = 0;
    this.lanes = [-3, 0, 3];
    this.velocityY = 0;
    this.grounded = true;
    this.gravity = -26;
    this.jump = 9.5;
  }

  moveLane(dir) {
    const next = this.lane + dir;
    if (next < -1 || next > 1) return;
    this.lane = next;
  }

  jumpNow() {
    if (!this.grounded) return;
    this.velocityY = this.jump;
    this.grounded = false;
  }

  update(dt) {
    const targetX = this.lanes[this.lane + 1];
    // Ease toward the lane instead of snapping, so a swipe reads as movement.
    this.mesh.position.x += (targetX - this.mesh.position.x) * Math.min(1, dt * 12);

    this.velocityY += this.gravity * dt;
    this.mesh.position.y += this.velocityY * dt;
    if (this.mesh.position.y <= 0.55) {
      this.mesh.position.y = 0.55;
      this.velocityY = 0;
      this.grounded = true;
    }
    this.mesh.rotation.y += dt * 0.6;
  }

  reset() {
    this.lane = 0;
    this.mesh.position.set(0, 0.55, 6);
    this.velocityY = 0;
    this.grounded = true;
  }
}
