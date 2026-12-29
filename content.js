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
