const hooks = { fields: [], rooms: [], tasks: [], header: [], after: [], done: [] };
// Niveaus: 0 = ukkie (2-4), 1 = speurneus (5-7), 2 = kraker (8-12), 3 = volwassene
const LEVELS = ["Ukkie (2-4)", "Speurneus (5-7)", "Kraker (8-12)", "Volwassene"];
// Vraag: [vraag, goed antwoord, fout, fout, ...]
const ROOMS = [
  { id: "sport", title: "🏅 De Sportkluis", story: "De Tijddief verstopte de eerste sleutel tussen de medailles.",
    tasks: [
      [["Waarmee voetbal je?", "⚽", "🍌", "🧦"]],
      [["Op de Winterspelen schaatste Nederland heel hard. Waarop schaats je?", "⛸️ IJs", "🏖️ Zand", "🌱 Gras"]],
      [["Welk land werd in 2026 wereldkampioen voetbal?", "Spanje", "Argentinië", "Nederland", "Frankrijk"]],
      [["Op de Olympische 500 meter schaatsen van 2026 won goud:", "Femke Kok", "Jutta Leerdam", "Suzanne Schulting", "Joy Beune"]],
    ],
    lock: { code: "1013", clues: ["Cijfer 1 en 2: zo vaak won TeamNL goud op de Winterspelen in Milaan (een record!).", "Cijfer 3: zoveel goals maakte Oranje tegen Marokko op het WK (strafschoppen tellen niet).", "Cijfer 4: zoveel keer goud won shorttracker Jens van 't Wout."] } },
];

// v0.2: input die spelers vooraf zelf aanleveren
hooks.fields.push(
  { id: "dier", label: "Lievelingsdier", hint: "bijv. pinguïn" },
  { id: "eten", label: "Lekkerste eten", hint: "bijv. poffertjes" },
  { id: "moment", label: "Mooiste moment van 2026", hint: "kort, zonder je naam" },
  { id: "voornemen", label: "Goed voornemen voor 2027", hint: "kort" });

const FAMILY = { id: "familie", title: "👨‍👩‍👧 Het Familiegeheim", story: "De Tijddief bewaart jullie herinneringen. Van wie zijn ze?",
  tasks: [],
  lock: { code: "2026", clues: ["Cijfer 1: zoveel oren heb jij.", "Cijfer 2: zoveel olifanten passen er in je broekzak.", "Cijfer 3: net zoveel als cijfer 1.", "Cijfer 4: zoveel poten heeft een insect."] } };
hooks.rooms.push(list => [...list, FAMILY]);

// Vaste volgorde op basis van tekst, zodat opties niet wisselen na herladen.
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
hooks.tasks.push((tasks, room, p) => {
  if (room.id !== "familie") return tasks;
  const others = game.players.filter(q => q.id !== p.id);
  const pool = others.length ? others : [p];
  const keys = [["moment", "Wiens mooiste moment van 2026 was:"], ["voornemen", "Wie heeft dit goede voornemen:"], ["dier", "Van wie is dit lievelingsdier:"], ["eten", "Wie vindt dit het lekkerst:"]];
  const made = keys.slice(0, p.level === 0 ? 2 : 4).map(([k, q], i) => {
    const withInput = pool.filter(x => x.input[k]);
    if (!withInput.length) return null;
    const who = withInput[hash(p.id + k) % withInput.length];
    const names = [...new Set(game.players.map(x => x.name))].filter(n => n !== who.name)
      .sort((a, b) => hash(p.id + a + i) - hash(p.id + b + i)).slice(0, p.level === 0 ? 1 : 3);
    if (!names.length) names.push("De Tijddief");
    return [`${q} “${who.input[k]}”`, who.name, ...names];
  }).filter(Boolean);
  return made.length ? made : [["Geef elkaar een high five!", "✋ Gedaan"]];
});
