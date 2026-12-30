const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const store = () => (net.local ? sessionStorage : localStorage);
const net = { local: false, url: "", key: "" };
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)));
// Geheime sleutel van deze telefoon; de database bewaart er alleen een hash van.
function token() {
  let t = store().getItem("escape-token");
  if (!t) { t = random(16).map(b => b.toString(16).padStart(2, "0")).join(""); store().setItem("escape-token", t); }
  return t;
}
const backend = () => net.local ? localBackend() : supabaseBackend(net.url, net.key, token());
let db, code, game, me = [], active = 0, timer, lastView = "";

// Fout in de opslag zichtbaar maken in plaats van stil vastlopen.
window.addEventListener("unhandledrejection", e => alert("Er ging iets mis: " + e.reason.message));

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  net.local = h.has("local");
  net.url = h.get("u") || window.CONFIG.url;
  net.key = h.get("k") || window.CONFIG.key;
  return h.get("g");
}
function secretKey(k) {
  if (k.startsWith("sb_secret_")) return true;
  try { return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch { return false; }
}
function joinLink() {
  const h = new URLSearchParams({ g: code });
  if (net.local) h.set("local", "1");
  else if (!window.CONFIG.url) { h.set("u", net.url); h.set("k", net.key); }
  return location.origin + location.pathname + "#" + h;
}
function show(html, view) {
  lastView = view || "";
  $("#app").innerHTML = html;
  hooks.after.forEach(f => f());
}

function start() {
  const g = readHash();
  if (g) return open(g);
  show(`<h1>De Gestolen Middernacht</h1>
  <p>De Tijddief heeft middernacht gestolen. Kraken jullie alle kluizen, dan kan 2027 beginnen.</p>
  ${window.CONFIG.url ? "" : `<div class="card"><label>Supabase Project URL<input id="u" value="${esc(store().getItem("u") || "")}" placeholder="https://xxxx.supabase.co"></label>
  <label>Publishable (anon) key<input id="k" value="${esc(store().getItem("k") || "")}"></label></div>`}
  <button id="new">Nieuw spel starten</button>
  <button class="alt" id="test">Oefenen op dit apparaat (zonder Supabase)</button>`);
  $("#new").onclick = () => create(false);
  $("#test").onclick = () => create(true);
}
async function create(local) {
  net.local = local;
  if (!local && !window.CONFIG.url) {
    net.url = $("#u").value.trim(); net.key = $("#k").value.trim();
    if (!net.url || !net.key) return alert("Vul eerst de URL en key van Supabase in.");
    if (secretKey(net.key)) return alert("Dit is een geheime key. Gebruik de publishable/anon key.");
    store().setItem("u", net.url); store().setItem("k", net.key);
  }
  db = backend();
  code = random(8).map(b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  await db.create(code);
  localStorage.setItem("host:" + code, "1");
  location.hash = joinLink().split("#")[1];
  open(code);
}
async function open(g) {
  code = g;
  db = backend();
  me = JSON.parse(store().getItem("me:" + code) || "[]");
  await refresh();
  clearInterval(timer);
  if (game) timer = setInterval(() => refresh().catch(() => { $("#bar").textContent = "📡 Verbinding zoeken…"; }), 2000);
}
async function refresh() {
  game = await db.load(code);
  if (!game) return show(`<h1>Spel niet gevonden</h1><button onclick="location.hash='';location.reload()">Terug</button>`);
  render();
}
const current = () => game.players.find(p => p.id === me[active]);
const isHost = () => !!localStorage.getItem("host:" + code);
const rooms = () => hooks.rooms.reduce((list, f) => f(list), ROOMS);
const tasksFor = (room, p) => hooks.tasks.reduce((t, f) => f(t, room, p), room.tasks[p.level] || []);
const solved = (room, p) => (p.done || {})[room.id] || 0;
const finished = (room, p) => solved(room, p) >= tasksFor(room, p).length;
const setState = async patch => { game.state = { ...game.state, ...patch }; await db.saveState(code, game.state); lastView = ""; render(); };
const save = async p => { await db.savePlayer(code, p); lastView = ""; await refresh(); };

function switcher() {
  const mine = game.players.filter(p => me.includes(p.id));
  return mine.length > 1 ? `<div class="card">Wie heeft de telefoon? ${mine.map(p => `<button class="${p.id === me[active] ? "" : "alt"}" data-sw="${esc(p.id)}">${esc(p.name)}</button>`).join("")}</div>` : "";
}
function bindSwitch() {
  document.querySelectorAll("[data-sw]").forEach(b => b.onclick = () => { active = me.indexOf(b.dataset.sw); lastView = ""; render(); });
}

function render() {
  $("#bar").innerHTML = hooks.header.map(f => f()).join(" · ");
  const s = game.state;
  if (s.phase === "lobby" || !current()) return lobby();
  if (s.phase === "done") return done();
  room();
}

function lobby(adding) {
  const names = game.players.map(p => `<span class="chip">${esc(p.name)}</span>`).join("") || "Nog niemand";
  if (current() && !adding && lastView !== "adding") {
    const view = "lobby" + game.players.length + game.state.phase;
    if (view === lastView) return;
    show(`<h1>Wachtkamer</h1><div class="card"><div class="big">${code}</div>
      <div id="qr"></div><button class="alt" id="share">Deel de uitnodiging</button></div>
      <div class="card">${names}</div>
      <button class="alt" id="add">+ Nog een speler op deze telefoon</button>
      ${isHost() ? `<button id="go">Start de escaperoom</button>` : `<p>Wacht tot de spelleider start.</p>`}`, view);
    $("#share").onclick = () => navigator.share ? navigator.share({ url: joinLink() }).catch(() => {}) : prompt("Kopieer deze link:", joinLink());
    $("#add").onclick = () => lobby(true);
    if ($("#go")) $("#go").onclick = () => setState({ phase: "room", room: 0, startedAt: Date.now() });
    return;
  }
  if (lastView === "adding" && !adding) return; // formulier niet overschrijven tijdens typen
  show(`<h1>Speler aanmelden</h1><div class="card">
    <label>Bijnaam<input id="name" maxlength="20"></label>
    <label>Niveau<select id="level">${LEVELS.map((l, i) => `<option value="${i}" ${i === 3 ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    ${hooks.fields.map(f => `<label>${esc(f.label)}<input data-f="${f.id}" maxlength="60" placeholder="${esc(f.hint)}"></label>`).join("")}
    <button id="join">Doe mee</button></div>`, "adding");
  $("#join").onclick = async () => {
    const name = $("#name").value.trim();
    if (!name) return alert("Vul een bijnaam in.");
    $("#join").disabled = true;
    const input = {};
    document.querySelectorAll("[data-f]").forEach(i => input[i.dataset.f] = i.value.trim());
    const p = { id: uid(), name, level: +$("#level").value, input, done: {}, hints: 0 };
    me.push(p.id); active = me.length - 1;
    store().setItem("me:" + code, JSON.stringify(me));
    await save(p);
  };
}

function room() {
  const list = rooms(), r = list[game.state.room], p = current();
  const tasks = tasksFor(r, p), n = solved(r, p);
  const waiting = game.players.filter(q => !finished(r, q));
  const view = ["room", r.id, p.id, n, waiting.map(q => q.id).join(), game.players.length].join("|");
  if (view === lastView) return;
  let body;
  if (n < tasks.length) {
    const [q, good, ...bad] = tasks[n];
    const opts = [good, ...bad].sort(() => Math.random() - .5);
    body = `<div class="card"><p class="muted">${esc(p.name)}, opdracht ${n + 1} van ${tasks.length}</p><p id="q">${esc(q)}</p>
      <div class="${p.level === 0 ? "grid emoji" : ""}">${opts.map(o => `<button data-ok="${o === good ? 1 : 0}">${esc(o)}</button>`).join("")}</div></div>`;
  } else if (waiting.length) {
    body = `<div class="card">✅ Goed gedaan, ${esc(p.name)}! Help de anderen.<br>Nog bezig: ${waiting.map(q => `<span class="chip">${esc(q.name)}</span>`).join("")}</div>`;
  } else {
    // Elke telefoon krijgt een ander deel van de aanwijzingen.
    const n2 = game.players.length, i = game.players.findIndex(q => q.id === p.id);
    const clues = r.lock.clues.filter((_, j) => n2 >= r.lock.clues.length ? j === i % r.lock.clues.length : j % n2 === i);
    body = `<div class="card"><h2>🔐 Het slot</h2><p>Lees jouw aanwijzing hardop voor en kraak samen de code.</p>
      ${clues.map(c => `<p><b>${esc(c)}</b></p>`).join("")}
      <input id="lock" inputmode="numeric" maxlength="${r.lock.code.length}" placeholder="Code"><button id="open">Open de kluis</button></div>`;
  }
  show(`<h1>${r.title}</h1><p>${esc(r.story)}</p>${switcher()}${body}
    ${isHost() ? `<button class="alt" id="skip">Spelleider: sla deze kamer over</button>` : ""}`, view);
  bindSwitch();
  const next = () => setState(game.state.room + 1 < list.length ? { room: game.state.room + 1 } : { phase: "done", endedAt: Date.now() });
  document.querySelectorAll("[data-ok]").forEach(b => b.onclick = async () => {
    if (b.dataset.ok !== "1") { b.classList.add("wrong"); b.disabled = true; return hooks.done.forEach(f => f(false)); }
    document.querySelectorAll("[data-ok]").forEach(x => x.disabled = true);
    hooks.done.forEach(f => f(true));
    p.done = { ...p.done, [r.id]: n + 1 };
    await save(p);
  });
  if ($("#open")) $("#open").onclick = async () => {
    if ($("#lock").value.trim() !== r.lock.code) { hooks.done.forEach(f => f(false)); return alert("Het slot blijft dicht. Luister nog eens goed naar elkaar!"); }
    hooks.done.forEach(f => f(true));
    await next();
  };
  if ($("#skip")) $("#skip").onclick = () => confirm("Kamer overslaan?") && next();
}

function done() {
  const view = "done" + game.players.length;
  if (view === lastView) return;
  show(`<h1>🎆 Middernacht is terug!</h1><div class="card">De Tijddief is verslagen. Op naar 2027!<br>${game.players.map(p => `<span class="chip">⭐ ${esc(p.name)}</span>`).join("")}</div>`, view);
}
