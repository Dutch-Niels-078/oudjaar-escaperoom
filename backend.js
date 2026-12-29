// Twee opslagvormen met dezelfde functies: Supabase (meerdere telefoons) en Lokaal (testen in tabbladen).
function supabaseBackend(url, key) {
  url = url.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
  const api = async (path, opt = {}) => {
    const r = await fetch(url + "/rest/v1/" + path, { ...opt, headers: { ...headers, ...opt.headers } });
    if (!r.ok) throw new Error("Supabase " + r.status + ": " + (await r.text()).slice(0, 200));
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  };
  const upsert = (table, row) => api(table, { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(row) });
  return {
    async load(code) {
      const c = encodeURIComponent(code);
      const [g, p] = await Promise.all([api("escape_games?code=eq." + c), api("escape_players?code=eq." + c + "&order=id")]);
      return g.length ? { state: g[0].state, players: p.map(r => ({ id: r.id, ...r.data })) } : null;
    },
    saveState: (code, state) => upsert("escape_games", { code, state }),
    savePlayer: (code, { id, ...data }) => upsert("escape_players", { id, code, data }),
  };
}

function localBackend() {
  const k = c => "escape:" + c;
  const read = c => JSON.parse(localStorage.getItem(k(c)) || "null");
  const write = (c, v) => localStorage.setItem(k(c), JSON.stringify(v));
  return {
    async load(code) {
      const g = read(code);
      return g && { state: g.state, players: Object.values(g.players).sort((a, b) => a.id.localeCompare(b.id)) };
    },
    async saveState(code, state) { const g = read(code) || { players: {} }; g.state = state; write(code, g); },
    async savePlayer(code, p) { const g = read(code); g.players[p.id] = p; write(code, g); },
  };
}
