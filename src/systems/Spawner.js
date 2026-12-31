import * as THREE from "three";

const POOL = 24;

/**
 * Obstacles and coins come from fixed pools: nothing is allocated while the game runs, which is what
 * keeps the frame time flat on a phone.
 */
export default class Spawner {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    const coinGeo = new THREE.IcosahedronGeometry(0.42, 0);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.3, metalness: 0.5, emissive: 0x4a3500, emissiveIntensity: 0.5 });
    const blockGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
    const blockMat = new THREE.MeshStandardMaterial({ color: 0xff5c7a, roughness: 0.6, metalness: 0.1 });

    for (let i = 0; i < POOL; i += 1) {
      const isCoin = i % 3 !== 0;
      const mesh = new THREE.Mesh(isCoin ? coinGeo : blockGeo, isCoin ? coinMat : blockMat);
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      this.items.push({ mesh, coin: isCoin, active: false });
    }
    this.timer = 0;
    this.speed = 14;
  }

  reset() {
    for (const it of this.items) {
      it.active = false;
      it.mesh.visible = false;
    }
    this.timer = 0;
    this.speed = 14;
  }

  spawnOne() {
    const free = this.items.find((i) => !i.active);
    if (!free) return;
    const lane = [-3, 0, 3][Math.floor(Math.random() * 3)];
    free.active = true;
    free.mesh.visible = true;
    free.mesh.position.set(lane, free.coin ? 0.9 : 0.8, -24);
    free.mesh.rotation.set(0, 0, 0);
  }

  update(dt, onCoin, onHit, playerX) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = Math.max(0.35, 0.9 - this.speed * 0.02);
      this.spawnOne();
    }
    for (const it of this.items) {
      if (!it.active) continue;
      it.mesh.position.z += this.speed * dt;
      if (it.coin) it.mesh.rotation.y += dt * 3;
      const near = Math.abs(it.mesh.position.z - 6) < 1.2 && Math.abs(it.mesh.position.x - playerX) < 1.2;
      if (near) {
        it.active = false;
        it.mesh.visible = false;
        if (it.coin) onCoin();
        else onHit();
        continue;
      }
      if (it.mesh.position.z > 12) {
        it.active = false;
        it.mesh.visible = false;
      }
    }
  }
}
