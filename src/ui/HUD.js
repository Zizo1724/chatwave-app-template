/** The score, the hearts and the panels. DOM, not canvas: crisp at any pixel ratio and no draw calls. */
export default class HUD {
  constructor() {
    this.scoreEl = document.getElementById("score");
    this.labelEl = document.getElementById("score-label");
    this.livesEl = document.getElementById("lives");
    this.overlay = document.getElementById("overlay");
    this.title = document.getElementById("ov-title");
    this.body = document.getElementById("ov-body");
    this.startBtn = document.getElementById("ov-start");
    this.bestEl = document.getElementById("ov-best");
  }

  setScore(n) {
    if (!this.scoreEl) return;
    this.scoreEl.textContent = String(n);
    // A quick pop on every pickup: the number is the reward, so it should react.
    this.scoreEl.classList.remove("pop");
    void this.scoreEl.offsetWidth;
    this.scoreEl.classList.add("pop");
  }

  setLives(n) {
    if (!this.livesEl) return;
    this.livesEl.innerHTML = "";
    for (let i = 0; i < 3; i += 1) {
      const span = document.createElement("span");
      span.textContent = "♥";
      span.className = i < n ? "heart on" : "heart off";
      this.livesEl.appendChild(span);
    }
    this.livesEl.classList.remove("shake");
    void this.livesEl.offsetWidth;
    this.livesEl.classList.add("shake");
  }

  showStart(onStart) {
    if (!this.overlay) return;
    this.overlay.hidden = false;
    this.overlay.dataset.kind = "start";
    if (this.title) this.title.textContent = "اسحب لتتحرك";
    if (this.body) this.body.textContent = "اجمع الجواهر الذهبية وتجنّب الحواجز الحمراء. اسحب يمينًا أو يسارًا لتنتقل بين المسارات، واسحب لأعلى لتقفز.";
    if (this.bestEl) this.bestEl.textContent = "";
    if (this.startBtn) {
      this.startBtn.textContent = "ابدأ";
      this.startBtn.onclick = onStart;
    }
  }

  showOver(score, best, isBest, onRestart) {
    if (!this.overlay) return;
    this.overlay.hidden = false;
    this.overlay.dataset.kind = "over";
    if (this.title) this.title.textContent = "انتهت الجولة";
    if (this.body) this.body.textContent = `نتيجتك ${score}`;
    if (this.bestEl) this.bestEl.textContent = isBest ? "رقم قياسي جديد" : `أعلى نتيجة ${best}`;
    if (this.startBtn) {
      this.startBtn.textContent = "العب مرة أخرى";
      this.startBtn.onclick = onRestart;
    }
  }

  hide() {
    if (this.overlay) this.overlay.hidden = true;
  }
}
