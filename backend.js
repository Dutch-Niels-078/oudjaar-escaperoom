// Twee opslagvormen met dezelfde functies: Supabase (meerdere telefoons) en Lokaal (testen in tabbladen).
function supabaseBackend(url, key, token) {
  url = url.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
  // Alleen databasefuncties, geen directe toegang tot tabellen.
  const rpc = async (fn, args) => {
    const r = await fetch(url + "/rest/v1/rpc/" + fn, { method: "POST", headers, body: JSON.stringify(args) });
    const t = await r.text();
    if (!r.ok) throw new Error("Supabase " + r.status + ": " + t.slice(0, 200));
    return t ? JSON.parse(t) : null;
  };
  return {
    create: code => rpc("escape_create", { p_code: code, p_token: token }),
    load: code => rpc("escape_load", { p_code: code }),
    saveState: (code, state) => rpc("escape_state", { p_code: code, p_token: token, p_state: state }),
    savePlayer: (code, { id, ...data }) => rpc("escape_player", { p_code: code, p_token: token, p_id: id, p_data: data }),
  };
}

function localBackend() {
  const k = c => "escape:" + c;
  const read = c => JSON.parse(localStorage.getItem(k(c)) || "null");
  const write = (c, v) => localStorage.setItem(k(c), JSON.stringify(v));
  return {
    async create(code) { write(code, { state: { phase: "lobby", room: 0 }, players: {} }); },
    async load(code) {
      const g = read(code);
      return g && { state: g.state, players: Object.values(g.players).sort((a, b) => a.id.localeCompare(b.id)) };
    },
    async saveState(code, state) { const g = read(code) || { players: {} }; g.state = state; write(code, g); },
    async savePlayer(code, p) { const g = read(code); g.players[p.id] = p; write(code, g); },
  };
}
