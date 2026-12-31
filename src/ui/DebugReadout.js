/**
 * What the camera is doing, on the device, in numbers.
 *
 * Three screenshots of a yawed world were not enough to settle whether the camera is aimed wrong or something
 * else is skewing the picture. This answers it from his phone instead of from my guess: build id, the camera's
 * yaw in degrees, its position, and the runner's x, refreshed every frame. Off unless ?debug=1, and the build I
 * send him for a diagnosis turns it on.
 */
export default class DebugReadout {
  constructor() {
    this.el = document.createElement("div");
    this.el.id = "wavy-debug";
    this.el.style.cssText = [
      "position:fixed",
      "left:8px",
      "bottom:8px",
      "z-index:9999",
      "padding:6px 8px",
      "border-radius:8px",
      "background:rgba(4,16,26,0.82)",
      "color:#7ef2d0",
      "font:11px/1.45 ui-monospace,Menlo,monospace",
      "direction:ltr",
      "text-align:left",
      "white-space:pre",
      "pointer-events:none",
    ].join(";");
    document.body.appendChild(this.el);
    this.frames = 0;
  }

  /** The build the app was packaged as: the workflow writes it into the page footer as «build <id>». */
  static buildId() {
    const footer = document.querySelector("footer");
    const said = footer?.textContent ?? "";
    const hit = said.match(/build\s+([a-z0-9._-]+)/i);
    return hit?.[1] ?? "dev";
  }

  update(rig, camera, player) {
    this.frames += 1;
    // Every other frame is enough to read and cheap enough not to matter.
    if (this.frames % 2 !== 0) return;
    const yaw = (camera.rotation.y * 180) / Math.PI;
    const roll = (camera.rotation.z * 180) / Math.PI;
    const pitch = (camera.rotation.x * 180) / Math.PI;
    const f = (n) => (Number.isFinite(n) ? n.toFixed(1) : "nan");
    this.el.textContent =
      `build ${DebugReadout.buildId()}\n` +
      `yaw ${f(yaw)}  roll ${f(roll)}  pitch ${f(pitch)}\n` +
      `cam ${f(camera.position.x)} ${f(camera.position.y)} ${f(camera.position.z)}\n` +
      `player x ${f(player?.group?.position?.x ?? 0)}  preset ${rig?.preset ?? "?"}`;
  }
}
