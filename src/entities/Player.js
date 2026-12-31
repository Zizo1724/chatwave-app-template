import * as THREE from "three";

// A person, built from primitives, for one fixed camera behind them at phone size. Proportions,
// silhouette and colour blocking do the work: skin, a backwards cap, a blue jersey with a number on
// the back, dark pants and white sneakers. No textures, no visor.

const SKIN = 0xf1c27d;
const SKIN_DARK = 0xe0ac69;
const HAIR = 0x1e293b;
const JERSEY = 0x2563eb;
const JERSEY_DARK = 0x1d4ed8;
const PANTS = 0x0f172a;
const SHOE = 0xf8fafc;

export default class Player {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 6);

    const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.72, metalness: 0.02 });
    const skinDark = new THREE.MeshStandardMaterial({ color: SKIN_DARK, roughness: 0.75, metalness: 0.02 });
    const hair = new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.85, metalness: 0.05 });
    const jersey = new THREE.MeshStandardMaterial({ color: JERSEY, roughness: 0.62, metalness: 0.05 });
    const jerseyDark = new THREE.MeshStandardMaterial({ color: JERSEY_DARK, roughness: 0.6, metalness: 0.05 });
    const pants = new THREE.MeshStandardMaterial({ color: PANTS, roughness: 0.8, metalness: 0.04 });
    const shoe = new THREE.MeshStandardMaterial({ color: SHOE, roughness: 0.5, metalness: 0.06 });

    // --- head, cap, neck ---------------------------------------------------
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), skin);
    head.position.y = 2.05;
    head.scale.set(1, 1.06, 0.96);
    head.castShadow = true;
    this.group.add(head);

    // Backwards cap: a dome over the skull and a brim pointing at the camera, which is the view.
    // Only the top of the skull is covered, so the face and neck stay skin: a cap, not a helmet.
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.352, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), hair);
    dome.position.y = 2.07;
    this.group.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34), hair);
    brim.position.set(0, 2.12, -0.34);
    brim.rotation.x = -0.18;
    this.group.add(brim);
    // The adjustment strap sits at the back of the cap, which is the side the camera sees.
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
    strap.position.set(0, 2.02, 0.3);
    this.group.add(strap);

    // The back of the head is hair, not skin: from this camera that is what makes it read as the
    // back of a person rather than a face.
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.352, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hair);
    hairBack.rotation.x = Math.PI / 2;
    hairBack.position.set(0, 2.03, 0.02);
    hairBack.scale.set(1.02, 1, 1.02);
    this.group.add(hairBack);

    // Eyes and brows face forward: out of sight from this camera, but the hero is a person from every
    // angle a future camera might use.
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const pupil = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const browMat = new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.8 });
    for (const x of [-0.12, 0.12]) {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeWhite);
      white.position.set(x, 2.07, -0.29);
      this.group.add(white);
      const dark = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), pupil);
      dark.position.set(x, 2.07, -0.33);
      this.group.add(dark);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.02), browMat);
      brow.position.set(x, 2.15, -0.3);
      brow.rotation.z = x < 0 ? 0.12 : -0.12;
      this.group.add(brow);
    }

    // A backpack: the one detail that says "runner" from behind at a glance.
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.18), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7, metalness: 0.08 }));
    pack.position.set(0, 1.46, 0.3);
    pack.castShadow = true;
    this.group.add(pack);
    const packStrap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    packStrap.position.set(0, 1.46, 0.4);
    this.group.add(packStrap);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.16, 12), skinDark);
    neck.position.y = 1.78;
    this.group.add(neck);

    // --- torso: tapered, jersey with a back number -------------------------
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.37, 0.76, 16, 1), jersey);
    torso.position.y = 1.42;
    torso.castShadow = true;
    this.group.add(torso);

    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), jersey);
    shoulders.position.y = 1.72;
    shoulders.scale.set(1.08, 0.55, 0.9);
    this.group.add(shoulders);

    // A white number on the back: two bars read as "1" and "0" from behind without a texture.
    const number = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const one = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.02), number);
    one.position.set(-0.08, 1.42, -0.33);
    this.group.add(one);
    const zero = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), number);
    zero.position.set(0.09, 1.42, -0.33);
    this.group.add(zero);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.02), jerseyDark);
    stripe.position.set(0, 1.6, -0.31);
    this.group.add(stripe);

    // --- hips and legs -----------------------------------------------------
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.34), pants);
    hips.position.y = 0.98;
    hips.castShadow = true;
    this.group.add(hips);

    this.legL = new THREE.Group();
    this.legR = new THREE.Group();
    for (const [leg, x] of [[this.legL, -0.16], [this.legR, 0.16]]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.34, 4, 10), pants);
      thigh.position.y = -0.22;
      thigh.castShadow = true;
      leg.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 10), pants);
      shin.position.y = -0.62;
      shin.castShadow = true;
      leg.add(shin);
      // Sneaker: a box body and a rounded toe, which is what makes a stride read from behind.
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.34), shoe);
      foot.position.set(0, -0.9, 0.05);
      foot.castShadow = true;
      leg.add(foot);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), shoe);
      toe.position.set(0, -0.9, 0.2);
      leg.add(toe);
      leg.position.set(x, 0.95, 0);
      this.group.add(leg);
    }

    // --- arms: jersey sleeve, skin forearm and hand ------------------------
    this.armL = new THREE.Group();
    this.armR = new THREE.Group();
    for (const [arm, x] of [[this.armL, -0.36], [this.armR, 0.36]]) {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 10), jersey);
      sleeve.position.y = -0.16;
      sleeve.castShadow = true;
      arm.add(sleeve);
      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 4, 10), skin);
      forearm.position.y = -0.46;
      forearm.castShadow = true;
      arm.add(forearm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinDark);
      hand.position.y = -0.63;
      arm.add(hand);
      arm.position.set(x, 1.66, 0);
      arm.rotation.z = x < 0 ? 0.12 : -0.12;
      this.group.add(arm);
    }

    scene.add(this.group);

    this.torso = torso;
    this.lane = 0;
    this.lanes = [-3, 0, 3];
    this.velocityY = 0;
    this.grounded = true;
    this.gravity = -26;
    this.jump = 9.5;
    this.t = 0;
    this.hurtFlash = 0;
    this.lean = 0;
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

  hurt() {
    this.hurtFlash = 1;
  }

  update(dt) {
    const targetX = this.lanes[this.lane + 1];
    const before = this.group.position.x;
    this.group.position.x += (targetX - this.group.position.x) * Math.min(1, dt * 12);
    // The track is three lanes wide. A hard clamp here means no path - a forced position, a future lane
    // change, a physics push - can put the runner outside the road and drag the camera with it.
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -4, 4);

    this.velocityY += this.gravity * dt;
    this.group.position.y += this.velocityY * dt;
    if (this.group.position.y <= 0) {
      this.group.position.y = 0;
      this.velocityY = 0;
      this.grounded = true;
    }

    this.t += dt;
    if (this.grounded) {
      const swing = Math.sin(this.t * 11);
      // Opposite arm and leg, and a small vertical bounce on the same beat.
      this.armL.rotation.x = swing * 0.8;
      this.armR.rotation.x = -swing * 0.8;
      this.legL.rotation.x = -swing * 0.85;
      this.legR.rotation.x = swing * 0.85;
      this.group.position.y += Math.abs(Math.cos(this.t * 11)) * 0.04;
    } else {
      // Air pose: arms up, knees tucked.
      this.armL.rotation.x = -2.3;
      this.armR.rotation.x = -2.3;
      this.legL.rotation.x = 0.95;
      this.legR.rotation.x = 0.55;
    }

    // Lean into a lane switch: the body tilts toward the direction of travel.
    const drift = this.group.position.x - before;
    this.lean += (drift * 6 - this.lean) * Math.min(1, dt * 8);
    this.group.rotation.z = THREE.MathUtils.clamp(-this.lean, -0.35, 0.35);

    if (this.hurtFlash > 0) {
      this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3);
      this.group.rotation.z += Math.sin(this.t * 40) * 0.12 * this.hurtFlash;
    }
  }

  reset() {
    this.lane = 0;
    this.group.position.set(0, 0, 6);
    this.velocityY = 0;
    this.grounded = true;
    this.hurtFlash = 0;
    this.lean = 0;
  }
}
