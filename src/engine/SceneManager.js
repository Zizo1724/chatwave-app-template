import * as THREE from "three";

/**
 * The renderer, the camera and the frame loop. One place owns the WebGL settings, so the pixel-ratio
 * cap and the antialias flag cannot drift between screens.
 */
export default class SceneManager {
  constructor(host) {
    this.host = host;
    this.scene = new THREE.Scene();
    // The sky is the fog colour, so the horizon has no black band above it.
    this.scene.background = new THREE.Color(0x050b14);
    this.scene.fog = new THREE.Fog(0x050b14, 26, 58);

    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
    // High enough to see the lanes ahead, low enough that the player is fully on screen with room to
    // see what is coming.
    this.camera.position.set(0, 6.2, 14.5);
    this.camera.lookAt(0, 1.2, -3);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    // A phone at 3x renders nine times the pixels for no visible gain and drops the frame rate. Two is
    // the cap his spec asks for.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  addLighting() {
    const hemi = new THREE.HemisphereLight(0x9fd8f2, 0x0a1a26, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // A dim fill from behind keeps the far side of an obstacle readable against the fog.
    const fill = new THREE.DirectionalLight(0x38e1c4, 0.35);
    fill.position.set(-8, 6, -10);
    this.scene.add(fill);
  }

  addGround() {
    const geo = new THREE.PlaneGeometry(40, 80, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color: 0x0d2030, roughness: 0.95, metalness: 0.05 });
    const floor = new THREE.Mesh(geo, mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -18;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Lane stripes drawn as thin boxes, so the player can read speed without a texture.
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1d4155, roughness: 0.8 });
    for (let z = 8; z > -60; z -= 4) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.6), stripeMat);
      stripe.position.set(0, 0.01, z);
      this.scene.add(stripe);
    }
  }

  start(update) {
    this.clock = new THREE.Clock();
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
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
