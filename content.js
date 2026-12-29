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

// v0.3: nieuwskamer, rekenbunker en finale
const sport = ROOMS[0].tasks;
sport[0].push(["Doe samen een schaatsslag door de kamer! (een grote helpt)", "✅ Gedaan"]);
sport[1].push(["Juich alsof je een gouden medaille wint!", "✅ Gedaan", "😴 Ik slaap liever"]);
sport[2].push(["Door welk land werd Oranje op het WK uitgeschakeld?", "Marokko", "Brazilië", "Duitsland"]);
sport[3].push(["Wie won op de Winterspelen goud op de 1000 meter schaatsen?", "Jutta Leerdam", "Femke Kok", "Miho Takagi"]);

// Sommen: elke speler krijgt eigen getallen (vast per speler, dus niet te spieken).
function sums(p) {
  const n = (k, max, min = 1) => min + (hash(p.id + "som" + k) >>> 3) % (max - min + 1);
  const ask = (q, good) => [q, String(good), ...[good + 1, good > 2 ? good - 2 : good + 3, good + 10].map(String)];
  if (p.level === 0) { const a = n(1, 3); return [[`Tel de vuurpijlen: ${"🚀".repeat(a)}`, String(a), String(a + 1), String(a + 2)], ["Welke is rond, net als een oliebol?", "🔵", "🔺", "🟦"]]; }
  if (p.level === 1) { const a = n(1, 6, 2), b = n(2, 5), c = n(3, 9, 6); return [ask(`Je hebt ${a} oliebollen en krijgt er ${b} bij. Hoeveel nu?`, a + b), ask(`Er zijn ${c} sterretjes, ${b} zijn op. Hoeveel over?`, c - b)]; }
  if (p.level === 2) { const a = n(1, 9, 4), b = n(2, 9, 3), c = n(3, 40, 12); return [ask(`${a} gasten eten elk ${b} oliebollen. Hoeveel samen?`, a * b), ask(`2026 + ${c} = ?`, 2026 + c), ask(`${a * b} bitterballen, eerlijk verdeeld over ${a} borden. Per bord?`, b)]; }
  const a = n(1, 19, 12), b = n(2, 19, 13), c = n(3, 9, 3);
  return [ask(`${a} × ${b} = ?`, a * b), ask(`Een vuurpijl kost €${c * 4}. Met 25% korting betaal je (in euro's)?`, c * 3), ask(`Tel de cijfers van 2027 bij elkaar op en doe × ${c}.`, 11 * c)];
}
const REKEN = { id: "reken", title: "🧮 De Rekenbunker", story: "De Tijddief heeft alle getallen door elkaar gegooid.", tasks: [],
  lock: { code: "4985", clues: ["Cijfer 1: de helft van 8.", "Cijfer 2: 3 × 3.", "Cijfer 3: zoveel poten heeft een spin.", "Cijfer 4: zoveel vingers heeft één hand (met duim)."] } };
hooks.tasks.push((tasks, room, p) => room.id === "reken" ? sums(p) : tasks);

const NIEUWS = { id: "nieuws", title: "📺 De Nieuwsstudio", story: "Het jaaroverzicht is gewist. Zet het nieuws van 2026 weer recht!",
  tasks: [
    [["Waar vlogen de astronauten omheen? Wijs de maan aan!", "🌙", "🍎", "🚗"], ["Wat hoor je om middernacht?", "🎆 Vuurwerk", "🐄 Koe", "🚿 Douche"]],
    [["In 2026 vlogen astronauten met Artemis II om de…", "🌙 Maan", "☀️ Zon", "🔴 Mars"], ["Op 12 augustus schoof er iets voor de zon. Wat?", "De maan", "Een vliegtuig", "Een reuzenvogel"]],
    [["Hoeveel astronauten zaten er in Artemis II?", "4", "2", "7"], ["Welk land won het Eurovisiesongfestival 2026?", "Bulgarije", "Zweden", "Italië"], ["Wat mag je nooit zonder speciale bril doen bij een zonsverduistering?", "Naar de zon kijken", "Buiten spelen", "Zingen"]],
    [["Wie werd in februari 2026 premier van Nederland?", "Rob Jetten", "Dick Schoof", "Frans Timmermans"], ["Hoe heet de Bulgaarse winnares van het Songfestival 2026?", "Dara", "Loreen", "Nemo"], ["In welke maand vloog Artemis II om de maan?", "April", "Januari", "September"]],
  ],
  lock: { code: "4812", clues: ["Cijfer 1: zoveel astronauten vlogen mee met Artemis II.", "Cijfer 2: in de hoeveelste maand was de zonsverduistering?", "Cijfer 3 en 4: op welke dag van die maand was dat?"] } };

const FINALE = { id: "finale", title: "⏰ De Middernachtklok", story: "Nog één slot. Alleen samen krijgen jullie de klok weer aan het lopen.",
  tasks: [
    [["Klap 3 keer zo hard als je kunt!", "👏 Gedaan"]],
    [["Doe je lievelingsdier na. Raadt iemand het?", "✅ Geraden"]],
    [["Vertel iemand wat jij het leukst vond aan 2026.", "✅ Verteld"]],
    [["Geef iemand aan tafel een echt compliment.", "✅ Gegeven"]],
  ],
  lock: { code: "2027", clues: ["Cijfer 1: zoveel handen heb je.", "Cijfer 2: zoveel neuzen heeft een mens, min 1.", "Cijfer 3: net zoveel als cijfer 1.", "Cijfer 4: zoveel dagen heeft een week."] } };
hooks.rooms.push(list => [list[0], REKEN, NIEUWS, ...list.slice(1), FINALE]);
