import * as THREE from "three";

const POOL = 24;

/**
 * Obstacles are three different shapes with glowing edges, coins are spinning octahedra with a halo.
 * In a dark scene a plain box is invisible until it is too late, and a flat disc does not say "collect
 * me"; the edge glow and the spin are what make each readable at a glance.
 */
export default class Spawner {
  constructor(scene) {
    this.scene = scene;
    this.items = [];

    const coinGeo = new THREE.OctahedronGeometry(0.5, 0);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0xffb703,
      emissiveIntensity: 0.9,
    });
    const obstacleShapes = [
      () => new THREE.TorusGeometry(0.7, 0.26, 10, 18),
      () => new THREE.ConeGeometry(0.85, 1.7, 6),
      () => new THREE.DodecahedronGeometry(0.85, 0),
    ];
    const obstacleMat = new THREE.MeshStandardMaterial({
      color: 0xff5c7a,
      roughness: 0.45,
      metalness: 0.25,
      emissive: 0xff2d55,
      emissiveIntensity: 0.55,
    });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xff9db0, transparent: true, opacity: 0.85 });

    for (let i = 0; i < POOL; i += 1) {
      const isCoin = i % 3 !== 0;
      let mesh;
      if (isCoin) {
        mesh = new THREE.Mesh(coinGeo, coinMat);
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.78, 24), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = -0.55;
        mesh.add(halo);
      } else {
        const geo = obstacleShapes[i % obstacleShapes.length]();
        mesh = new THREE.Mesh(geo, obstacleMat);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), edgeMat);
        mesh.add(edges);
      }
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
      this.items.push({ mesh, coin: isCoin, active: false, spin: Math.random() * Math.PI * 2 });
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
    free.mesh.position.set(lane, free.coin ? 1.0 : 0.9, -24);
    free.mesh.rotation.set(0, Math.random() * Math.PI, 0);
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
      if (it.coin) {
        it.mesh.rotation.y += dt * 4.5;
        it.mesh.position.y = 1.0 + Math.sin((it.mesh.position.z + it.spin) * 0.6) * 0.12;
      } else {
        it.mesh.rotation.y += dt * 1.2;
        it.mesh.rotation.x += dt * 0.6;
      }
      const near = Math.abs(it.mesh.position.z - 6) < 1.2 && Math.abs(it.mesh.position.x - playerX) < 1.25;
      if (near) {
        const pos = it.mesh.position.clone();
        it.active = false;
        it.mesh.visible = false;
        if (it.coin) onCoin(pos);
        else onHit(pos);
        continue;
      }
      if (it.mesh.position.z > 12) {
        it.active = false;
        it.mesh.visible = false;
      }
    }
  }
}
