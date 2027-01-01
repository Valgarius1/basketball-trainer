// Trainingsplan: Woche aus Ziel, Trainingstagen und deinem größten Fehler
(function (root) {
  const U = {
    warm: { n: 'Aufwärmen', sek: 300, satz: 1, info: 'Locker laufen, Hüfte kreisen, 10 Kniebeugen, 10 leichte Hüpfer.' },
    langkurz: { n: 'Lang-kurz-Schritt', clip: 'langkurz', satz: 3, wdh: 6, pause: 60, info: 'Lang, kurz, hoch. Nur der letzte Kontakt ist richtig schnell.' }, cmj: { n: 'Sprung aus dem Stand', clip: 'cmj', satz: 4, wdh: 5, pause: 120, info: 'Zügig runter und sofort mit voller Kraft hoch.' }, drop: { n: 'Drop Jump', clip: 'drop', satz: 3, wdh: 5, pause: 120, info: 'Niedrige, feste Stufe. Bei Schmerzen weglassen.' }, wand: { n: 'Wandtippen', clip: 'wand', satz: 3, wdh: 6, pause: 75, info: 'Marke kleben und jedes Mal etwas höher tippen.' },
    ein: { n: 'Absprung mit Anlauf', clip: 'ein', satz: 3, wdh: 4, pause: 90, info: 'Locker anlaufen, letzter Schritt kurz und schnell.' }, wurf: { n: 'Sprungwurf', clip: 'wurf', satz: 5, wdh: 10, pause: 45, info: 'Ohne Korb: gleiche Bewegung in die Luft, Ball selbst fangen.' },
    knie: { n: 'Kniebeuge', clip: 'kniebeuge', satz: 3, wdh: 10, pause: 75, info: 'Zu leicht? Rucksack oder Gewicht dazu, zwei mehr müssten noch gehen.' }, split: { n: 'Ausfallschritt', clip: 'split', satz: 3, wdh: 8, seite: 1, pause: 60, info: 'Erst ein Bein, dann das andere. Zu leicht? Gewicht in beide Hände.' },
    heben: { n: 'Kreuzheben auf einem Bein', clip: 'heben', satz: 3, wdh: 8, seite: 1, pause: 60, info: 'Wackelt es? Mit einer Hand leicht an die Wand.' }, waden: { n: 'Wadenheben', clip: 'waden', satz: 3, wdh: 15, pause: 45, info: 'Auf einer Treppenstufe kann die Ferse tiefer.' },
    form: { n: 'Wurfform am Korb', clip: 'wurfform', satz: 3, wdh: 10, pause: 25, info: 'Ein Schritt Abstand, nur mit der Wurfhand. Ohne Korb: gerade in die Luft.' }, frei: { n: 'Freiwurf', clip: 'freiwurf', satz: 3, wdh: 10, pause: 30, info: 'Immer derselbe Ablauf vor dem Wurf.' },
    tief: { n: 'Tiefes Dribbeln', clip: 'Tiefes Dribbeln', satz: 4, sek: 30, pause: 25, info: 'Hand nach jedem Satz wechseln.' }, cross: { n: 'Crossover', clip: 'Crossover', satz: 3, sek: 30, pause: 30, info: 'Tief vor dem Körper rüberziehen, Kopf hoch.' }, beine: { n: 'Durch die Beine', clip: 'Durch die Beine dribbeln', satz: 3, sek: 30, pause: 30, info: 'Schrittstellung, der Ball prallt zwischen den Füßen auf.' }, ruecken: { n: 'Hinter dem Rücken', clip: 'Hinter dem Rücken', satz: 3, sek: 30, pause: 30, info: 'Oberkörper aufrecht, Ball eng hinter dem Körper führen.' }
  };
  const E = { sprung: { n: 'Sprungkraft', l: ['warm', 'langkurz', 'cmj', 'wand'] }, sprung2: { n: 'Schneller Absprung', l: ['warm', 'drop', 'ein', 'wand'] }, kraft: { n: 'Beinkraft', l: ['warm', 'knie', 'split', 'heben', 'waden'] }, drib: { n: 'Ballkontrolle', l: ['tief', 'cross', 'beine', 'ruecken'] }, wurf: { n: 'Wurf', l: ['tief', 'form', 'frei', 'wurf'] } };
  const TAGE = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 4, 5, 6] };
  const ART = { dunk: { 2: ['sprung', 'kraft'], 3: ['sprung', 'kraft', 'sprung2'], 4: ['sprung', 'drib', 'kraft', 'sprung2'], 5: ['sprung', 'drib', 'kraft', 'drib', 'sprung2'] }, wurf: { 2: ['wurf', 'drib'], 3: ['wurf', 'sprung', 'wurf'], 4: ['wurf', 'sprung', 'drib', 'wurf'], 5: ['wurf', 'sprung', 'wurf', 'drib', 'wurf'] }, drib: { 2: ['drib', 'drib'], 3: ['drib', 'sprung', 'drib'], 4: ['drib', 'sprung', 'drib', 'wurf'], 5: ['drib', 'sprung', 'drib', 'wurf', 'drib'] }, alles: { 2: ['sprung', 'wurf'], 3: ['sprung', 'drib', 'wurf'], 4: ['sprung', 'drib', 'kraft', 'wurf'], 5: ['sprung', 'wurf', 'kraft', 'drib', 'wurf'] } };
  // Vier Wochen: Grundwoche, zweimal steigern, dann eine leichte Woche, damit der Körper aufholt
  const PHASEN = ['Grundwoche', 'ein Satz mehr bei den zwei wichtigsten Übungen', 'ein Satz mehr bei jeder Übung', 'leichte Woche, miss danach deinen Sprung'], mehr = (ph, i, u) => u.satz < 2 ? 0 : ph === 1 ? +(i < 2) : ph === 2 ? 1 : ph === 3 ? -1 : 0;
  // Fehler aus der Analyse, passende Übung
  const FIX = { tempo: 'langkurz', schritt: 'langkurz', richtung: 'ein', kontakt: 'drop', knie: 'cmj', streckung: 'cmj', arme: 'cmj', strecke: 'wand', timing: 'wand', beuge: 'form', streck: 'form', arm: 'form', lehne: 'wurf', nach: 'form', sync: 'wurf', dtempo: 'tief', dhoehe: 'tief', drhyth: 'tief', dstand: 'tief', dlehne: 'tief', dkopf: 'cross' };
  function woche(ziel, tage, fehler = [], ph = 0) { // Montag = 1
    const w = Array(8).fill(null), a = ART[ziel] || ART.dunk, f = fehler.map(x => FIX[x]).filter(Boolean);
    TAGE[tage].forEach((t, i) => { const e = E[a[tage][i]]; w[t] = { tag: t, art: a[tage][i], n: e.n, l: e.l.map((id, n) => ({ id, ...U[id], fokus: f.includes(id), satz: U[id].satz + (f[0] === id ? 1 : 0) + mehr(ph, e.l[0] === 'warm' ? n - 1 : n, U[id]) })) }; }); return w;
  }
  const dauer = e => Math.round(e.l.reduce((s, u) => s + u.satz * ((u.sek || u.wdh * (u.seite ? 8 : 4)) + (u.pause || 0)), 0) / 60);
  root.Training = { U, FIX, PHASEN, woche, dauer };
})(window);
