import * as THREE from "three";

/**
 * The camera, in one place, with its orientation rebuilt every frame.
 *
 * His phone screenshot at 20 points: the road ran up the left edge and the buildings were banked, while
 * the HUD stayed upright. A roll in the world means something wrote rotation into the camera and nothing
 * ever corrected it - the old loop moved the camera for shake and death but only called lookAt once, in
 * the constructor. Here the transform is composed from scratch each frame: an upright up-vector, a base
 * position from the preset, decaying shake added to the position only, then lookAt, then roll forced to 0.
 */
export const PRESETS = {
  third_person: { offset: [0, 4.5, 8.5], look: [0, 1.2, -12], fov: 58 },
  close_action: { offset: [0, 2.8, 5.2], look: [0, 1.0, -14], fov: 62 },
  high_overview: { offset: [0, 9.5, 11.0], look: [0, 0.8, -10], fov: 55 },
  first_person: { offset: [0, 2.1, -0.6], look: [0, 2.0, -20], fov: 70 },
  side_scroller: { offset: [11.0, 3.8, 0], look: [0, 1.2, 0], fov: 52 },
};

/**
 * How far the camera may slide sideways, and how far the player's own x may pull it.
 *
 * He reported «الكاميرا بتتحرك مع اتجاه اللاعب» - the camera turns when he switches lanes. The cause is the
 * camera following the player's raw x while its look target stayed near the centre: the two disagree, the
 * camera yaws, and the track leaves the frame. A runner camera stays on the track and lets the player move
 * inside the frame, so the lateral follow is a small fraction and it is clamped.
 */
const MAX_FOLLOW = 1.2;
const FOLLOW_SHARE = 0.25;

export default class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.preset = "third_person";
    this.shake = 0;
    this.pull = 0;
    this.baseFov = PRESETS.third_person.fov;
    this.target = new THREE.Vector3();
    this.lookAt = new THREE.Vector3();
    camera.up.set(0, 1, 0);
  }

  setPreset(name) {
    if (!PRESETS[name]) return this.preset;
    this.preset = name;
    this.baseFov = PRESETS[name].fov;
    return this.preset;
  }

  shakeNow(power) {
    this.shake = Math.max(this.shake, power);
  }

  pullBack() {
    this.pull = 1;
  }

  /**
   * One frame of camera. `at` is where the player is; everything else is derived, so no previous frame's
   * state can leak a tilt into this one.
   */
  update(dt, at = { x: 0, y: 0, z: 0 }) {
    const p = PRESETS[this.preset];
    const px = Number(at.x) || 0;
    const py = Number(at.y) || 0;
    const pz = Number(at.z) || 0;

    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.pull = Math.max(0, this.pull - dt * 0.9);

    // Shake is a positional offset that decays to zero. It is never added to a rotation, so an impact
    // cannot leave the horizon tilted after it ends.
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 1.4 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const pulled = 1 - this.pull;

    // The camera looks down the track, always: the look target stays on the centre line whatever the player
    // does. The lateral follow is a clamped fraction, so a lane switch shifts the frame slightly and can
    // never turn the camera away from the road.
    const followX = Math.max(-MAX_FOLLOW, Math.min(MAX_FOLLOW, px * FOLLOW_SHARE));
    this.target.set(followX + p.offset[0] + shakeX, py + p.offset[1] + shakeY + pulled * 3, pz + p.offset[2] + pulled * 4.5);
    this.lookAt.set(p.look[0], py + p.look[1], pz + p.look[2]);

    this.camera.position.copy(this.target);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.lookAt);
    // Hard clamp. Even if some other system writes a rotation, the horizon is level by the time we render.
    this.camera.rotation.z = 0;

    const wantFov = this.baseFov + pulled * 14;
    if (Math.abs(this.camera.fov - wantFov) > 0.01) {
      this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();
    }
  }
}
