// v1.0: timer, hints, voorlezen, geluid, QR-code, confetti en prijzen
const MINUTES = 45;
const clock = s => `${s < 0 ? "+" : ""}${Math.floor(Math.abs(s) / 60)}:${String(Math.floor(Math.abs(s) % 60)).padStart(2, "0")}`;
const totalHints = () => game.players.reduce((n, p) => n + (p.hints || 0), 0);
const left = () => MINUTES * 60 - ((game.state.endedAt || Date.now()) - game.state.startedAt) / 1000 - totalHints() * 60;

hooks.header.push(() => game.state.phase === "room" ? `⏳ <span id="time">${clock(left())}</span> · kamer ${game.state.room + 1}/${rooms().length}` : "");
setInterval(() => { const t = $("#time"); if (t && game) t.textContent = clock(left()); }, 500);

let audio, muted = false;
function beep(freqs, step = .12) {
  if (muted) return;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  freqs.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * step;
    o.frequency.value = f; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + step);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + step);
  });
}
hooks.done.push(ok => ok ? beep([523, 659, 784]) : beep([220, 160], .2));

function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "nl-NL"; u.rate = .9;
  speechSynthesis.speak(u);
}

function confetti() {
  for (let i = 0; i < 90; i++) {
    const s = document.createElement("i");
    s.className = "confetti";
    s.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 90% 60%);animation-delay:${Math.random() * 1.5}s`;
    document.body.append(s);
    setTimeout(() => s.remove(), 5000);
  }
}

hooks.after.push(() => {
  const q = $("#q");
  if (q) {
    const card = q.parentElement;
    card.insertAdjacentHTML("beforeend", `<div class="grid"><button class="alt" id="say">🔊 Lees voor</button><button class="alt" id="hint">💡 Hint (−1 min)</button></div>`);
    $("#say").onclick = () => speak(q.textContent + ". " + [...card.querySelectorAll("[data-ok]")].map(b => b.textContent).join(". "));
    $("#hint").onclick = async () => {
      const wrong = card.querySelector('[data-ok="0"]:not([disabled])');
      if (!wrong) return alert("Meer hints zijn er niet!");
      wrong.disabled = true; wrong.style.opacity = .25; $("#hint").disabled = true;
      const p = current(); p.hints = (p.hints || 0) + 1;
      await db.savePlayer(code, p);
    };
  }
  if ($("#qr") && window.QRCode) new QRCode($("#qr"), { text: joinLink(), width: 200, height: 200 });
  if (lastView.startsWith("done")) {
    const secs = Math.max(0, MINUTES * 60 - left());
    const titles = ["Meesterkraker", "Vuurwerkbrein", "Oliebollenprof", "Sterrenspeurder", "Kluiskampioen", "Tijdredder", "Feestneus"];
    $("#app").insertAdjacentHTML("beforeend", `<div class="card"><h2>Tijd: ${clock(secs)}</h2><p>Hints gebruikt: ${totalHints()}</p>
      ${game.players.map((p, i) => `<p>🏆 <b>${esc(p.name)}</b>: ${titles[i % titles.length]}${p.input.voornemen ? `<br><span class="muted">Voornemen: ${esc(p.input.voornemen)}</span>` : ""}</p>`).join("")}</div>
      <div class="card" id="count"></div>`);
    confetti(); beep([523, 659, 784, 1046], .18);
    const tick = () => {
      const el = $("#count"); if (!el) return;
      const d = (new Date(2027, 0, 1) - Date.now()) / 1000;
      el.innerHTML = d > 0 ? `Nog <b>${Math.floor(d / 3600)} u ${clock(d % 3600)}</b> tot 2027` : "🎆 Gelukkig 2027!";
      setTimeout(tick, 1000);
    };
    tick();
  }
});
