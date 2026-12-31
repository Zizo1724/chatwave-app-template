import * as THREE from "three";

import CameraRig from "./CameraRig.js";

/**
 * The renderer, the camera, the light and the frame loop. One place owns the WebGL settings, so the
 * pixel-ratio cap, the antialias flag and the fog colour cannot drift between screens.
 */
export default class SceneManager {
  constructor(host) {
    this.host = host;
    this.scene = new THREE.Scene();
    const sky = 0x071019;
    // The sky is the fog colour, so the horizon has no black band above it.
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 26, 58);

    this.baseFov = 58;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 1, 0.1, 120);
    this.camera.position.set(0, 6.2, 14.5);
    this.camera.lookAt(0, 1.2, -3);
    this.cameraHome = this.camera.position.clone();
    // One controller owns the camera's transform, and it rebuilds it every frame from an upright base.
    this.rig = new CameraRig(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    // A phone at 3x renders nine times the pixels for no visible gain and drops the frame rate. Two is
    // the cap his spec asks for.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    host.appendChild(this.renderer.domElement);

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // The third argument used to be false, which tells three.js to leave the canvas' CSS size alone. On a
    // desktop at DPR 1 the attribute size and the layout size are the same, so nothing showed. On his phone at
    // DPR 3 the canvas was laid out at 3x the viewport and the browser showed the top-left third of the frame:
    // the road pushed into a corner, the runner outside it, while the camera's own numbers read yaw 2°, roll 0.
    // That was never the camera. The canvas is sized to the host now, and the CSS says so too.
    this.renderer.setSize(w, h, true);
  }

  addLighting() {
    this.scene.add(new THREE.HemisphereLight(0xa8e6ff, 0x07131c, 0.75));

    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0006;
    sun.shadow.radius = 3;
    this.scene.add(sun);

    // Rim light from behind the runner: without it the character dissolves into the dark ground.
    const rim = new THREE.DirectionalLight(0x38e1c4, 1.1);
    rim.position.set(-6, 4, -12);
    this.scene.add(rim);

    const fill = new THREE.PointLight(0x2e6f8f, 0.9, 40);
    fill.position.set(0, 3, 16);
    this.scene.add(fill);
  }

  addGround() {
    // A canvas gradient as the ground texture: a lit centre lane falling away into the fog, which is
    // what gives the scene depth instead of a flat slab.
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#07121b");
    g.addColorStop(0.45, "#0d2434");
    g.addColorStop(1, "#07121b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 80),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.15 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -18;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Lane edges: two glowing strips mark the three lanes far better than stripes down the middle.
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x2fd6bd, transparent: true, opacity: 0.5 });
    for (const x of [-4.5, 4.5]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 80), edgeMat);
      strip.position.set(x, 0.02, -18);
      this.scene.add(strip);
    }
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1b4a60, roughness: 0.7, emissive: 0x0d2a38, emissiveIntensity: 0.6 });
    for (let z = 10; z > -60; z -= 5) {
      for (const x of [-1.5, 1.5]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 1.8), stripeMat);
        stripe.position.set(x, 0.015, z);
        this.scene.add(stripe);
      }
    }
  }

  shakeNow(power) {
    this.rig.shakeNow(power);
  }

  pullBack() {
    this.rig.pullBack();
  }

  setPreset(name) {
    return this.rig.setPreset(name);
  }

  start(update) {
    this.clock = new THREE.Clock();
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);

      // The rig composes position, up-vector, lookAt and roll from scratch, so shake and the death pull
      // cannot accumulate into a tilt. `follow` is where the player is, set by main.js each frame.
      this.rig.update(dt, this.follow ?? { x: 0, y: 0, z: 0 });

      update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }
}
