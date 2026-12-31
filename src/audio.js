// Every sound is generated here, so the game ships with no audio file that can go missing.
let ctx = null;

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function blip(freq, dur, type, gain) {
  const c = ac();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type || "square";
  osc.frequency.setValueAtTime(freq, c.currentTime);
  g.gain.setValueAtTime(gain == null ? 0.08 : gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  osc.connect(g).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + dur);
}

export const sfx = {
  coin() {
    blip(880, 0.09, "square", 0.06);
    setTimeout(() => blip(1320, 0.09, "square", 0.05), 70);
  },
  hit() {
    blip(180, 0.25, "sawtooth", 0.1);
    setTimeout(() => blip(90, 0.3, "sawtooth", 0.08), 90);
  },
  start() {
    blip(520, 0.08, "triangle", 0.07);
    setTimeout(() => blip(780, 0.12, "triangle", 0.07), 90);
  },
  over() {
    blip(420, 0.14, "sine", 0.08);
    setTimeout(() => blip(300, 0.16, "sine", 0.08), 140);
    setTimeout(() => blip(200, 0.3, "sine", 0.08), 300);
  },
};
