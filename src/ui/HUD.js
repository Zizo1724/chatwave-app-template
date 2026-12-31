/** The score and the lives live in the DOM: they stay crisp at any pixel ratio and cost no draw calls. */
export default class HUD {
  constructor() {
    this.scoreEl = document.getElementById("score");
    this.livesEl = document.getElementById("lives");
    this.overlay = document.getElementById("overlay");
    this.title = document.getElementById("ov-title");
    this.body = document.getElementById("ov-body");
    this.startBtn = document.getElementById("ov-start");
  }

  setScore(n) {
    if (this.scoreEl) this.scoreEl.textContent = String(n);
  }

  setLives(n) {
    if (this.livesEl) this.livesEl.textContent = n > 0 ? "♥".repeat(n) : "—";
  }

  showStart(onStart) {
    if (!this.overlay) return;
    this.overlay.hidden = false;
    if (this.title) this.title.textContent = "اسحب لتتحرك";
    if (this.body) this.body.textContent = "اجمع المكعبات الذهبية وتجنّب الحواجز الحمراء. اسحب يمينًا أو يسارًا للانتقال، واسحب لأعلى للقفز.";
    if (this.startBtn) {
      this.startBtn.textContent = "ابدأ";
      this.startBtn.onclick = onStart;
    }
  }

  showOver(score, best, onRestart) {
    if (!this.overlay) return;
    this.overlay.hidden = false;
    if (this.title) this.title.textContent = "خلصت";
    if (this.body) this.body.textContent = `نتيجتك: ${score} — أعلى نتيجة: ${best}`;
    if (this.startBtn) {
      this.startBtn.textContent = "تاني";
      this.startBtn.onclick = onRestart;
    }
  }

  hide() {
    if (this.overlay) this.overlay.hidden = true;
  }
}
