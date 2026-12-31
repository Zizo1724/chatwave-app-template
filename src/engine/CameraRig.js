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
  // His own config, shipped as the default: offset 0 / 4.8 / 9.0, aim 0 / 1.2 / -12, fov 60, follow 0.4.
  // The camera's lateral offset is zero, so a lane switch moves the aim a little and the camera not at all.
  third_person: { offset: [0, 4.8, 9.0], look: [0, 1.2, -12], fov: 60, followShare: 0.4 },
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
const FOLLOW_SHARE = 0.4;
/** The aim may sit this far off the centre line, whatever a config or a phrase asks for. */
const MAX_AIM = 2.5;
/** And the player's own lateral position is clamped to the road before any of it is used. */
const MAX_TRACK_X = 4;
/** A config may place the camera beside the road, never inside the buildings: its own lateral offset is clamped. */
const MAX_OFFSET_X = 2.5;
/** And the finished camera x is clamped again, because shake is added after the offset. */
const MAX_CAM_X = 3.2;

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
    this.config = { ...PRESETS[name] };
    this.baseFov = PRESETS[name].fov;
    return this.preset;
  }

  /**
   * A camera described as numbers rather than a name.
   *
   * The parametric engine lets a phrase or a config set the offset, the aim and the field of view. The three
   * invariants are not part of the config and cannot be overridden by it: the player's x is clamped to the
   * track, the lateral follow and the aim are both clamped, and roll is zeroed after the aim. That is what
   * makes a config like his example - fixed lateral offset with a look target that scales with x - safe to
   * accept at all: the shape that broke the camera is clamped out of existence, not avoided by care.
   */
  setConfig(config = {}) {
    const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
    const base = PRESETS[this.preset] ?? PRESETS.third_person;
    this.config = {
      offset: Array.isArray(config.offset) ? config.offset.map((v, i) => num(v, base.offset[i])) : base.offset,
      look: Array.isArray(config.look) ? config.look.map((v, i) => num(v, base.look[i])) : base.look,
      fov: num(config.fov, base.fov),
      followShare: num(config.followShare, FOLLOW_SHARE),
      aimShare: num(config.aimShare, 0),
    };
    this.baseFov = Math.max(35, Math.min(95, this.config.fov));
    return this.config;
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
    const p = this.config ?? PRESETS[this.preset];
    // The runner's own x is clamped to the road first: no caller can hand this rig a position the track does
    // not have, so nothing downstream has to trust it.
    const px = Math.max(-MAX_TRACK_X, Math.min(MAX_TRACK_X, Number(at.x) || 0));
    const py = Number(at.y) || 0;
    const pz = Number(at.z) || 0;

    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.pull = Math.max(0, this.pull - dt * 0.9);

    // Shake is a positional offset that decays to zero. It is never added to a rotation, so an impact
    // cannot leave the horizon tilted after it ends.
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 1.4 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    // The pull is the death animation's progress, and it used to be inverted here: `1 - pull` is 1 when there
    // is no pull at all, so every frame carried the full death offset - 3 units up and 4.5 back. The readout on
    // his own viewport showed cam y 8.2 z 19.5 where the preset says 4.8 and 9.0.
    const pulled = this.pull;

    // The camera looks down the track, always: the look target stays on the centre line whatever the player
    // does. The lateral follow is a clamped fraction, so a lane switch shifts the frame slightly and can
    // never turn the camera away from the road.
    const share = Math.max(0, Math.min(0.35, Number(p.followShare ?? FOLLOW_SHARE)));
    const followX = Math.max(-MAX_FOLLOW, Math.min(MAX_FOLLOW, px * share));
    // The config's own lateral offset is clamped as well: a phrase or a preset asking for 20 units to the side
    // would park the camera inside the buildings, which is exactly the frame he sent me.
    const offX = Math.max(-MAX_OFFSET_X, Math.min(MAX_OFFSET_X, Number(p.offset[0] ?? 0)));
    // The aim's own lateral term is clamped too, so a config cannot aim the camera off the road either.
    const aimX = Math.max(-MAX_AIM, Math.min(MAX_AIM, Number(p.look[0] ?? 0) + px * Math.max(0, Math.min(0.35, Number(p.aimShare ?? 0)))));
    const camX = Math.max(-MAX_CAM_X, Math.min(MAX_CAM_X, followX + offX + shakeX));
    this.target.set(camX, py + p.offset[1] + shakeY + pulled * 3, pz + p.offset[2] + pulled * 4.5);
    this.lookAt.set(aimX, py + p.look[1], pz + p.look[2]);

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
