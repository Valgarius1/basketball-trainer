// Trainingsplan: Woche aus Ziel, Trainingstagen und deinem größten Fehler
(function (root) {
  const U = {
    warm: { n: 'Aufwärmen', sek: 300, satz: 1, info: 'Locker laufen, Hüfte kreisen, 10 Kniebeugen, 10 leichte Hüpfer.' },
    langkurz: { n: 'Lang-kurz-Schritt', clip: 'langkurz', satz: 3, wdh: 6, pause: 60 }, cmj: { n: 'Sprung aus dem Stand', clip: 'cmj', satz: 4, wdh: 5, pause: 120 }, drop: { n: 'Drop Jump', clip: 'drop', satz: 3, wdh: 5, pause: 120, info: 'Niedrige, feste Stufe. Bei Schmerzen weglassen.' }, wand: { n: 'Wandtippen', clip: 'wand', satz: 3, wdh: 6, pause: 75 },
    ein: { n: 'Absprung mit Anlauf', clip: 'ein', satz: 3, wdh: 4, pause: 90 }, wurf: { n: 'Sprungwurf', clip: 'wurf', satz: 5, wdh: 10, pause: 45, info: 'Ohne Korb: gleiche Bewegung in die Luft, Ball selbst fangen.' },
    tief: { n: 'Tiefes Dribbeln', clip: 'Tiefes Dribbeln', satz: 4, sek: 30, pause: 25, info: 'Hand nach jedem Satz wechseln.' }, cross: { n: 'Crossover', clip: 'Crossover', satz: 3, sek: 30, pause: 30 }, beine: { n: 'Durch die Beine', clip: 'Durch die Beine dribbeln', satz: 3, sek: 30, pause: 30 }, ruecken: { n: 'Hinter dem Rücken', clip: 'Hinter dem Rücken', satz: 3, sek: 30, pause: 30 }
  };
  const E = { sprung: { n: 'Sprungkraft', l: ['warm', 'langkurz', 'cmj', 'wand'] }, sprung2: { n: 'Schneller Absprung', l: ['warm', 'drop', 'ein', 'wand'] }, drib: { n: 'Ballkontrolle', l: ['tief', 'cross', 'beine', 'ruecken'] }, wurf: { n: 'Wurf', l: ['tief', 'wurf', 'cross'] } };
  const TAGE = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 4, 5, 6] };
  const ART = { dunk: { 2: ['sprung', 'sprung2'], 3: ['sprung', 'drib', 'sprung2'], 4: ['sprung', 'drib', 'sprung2', 'wurf'], 5: ['sprung', 'drib', 'sprung2', 'wurf', 'drib'] }, wurf: { 2: ['wurf', 'drib'], 3: ['wurf', 'sprung', 'wurf'], 4: ['wurf', 'sprung', 'drib', 'wurf'], 5: ['wurf', 'sprung', 'wurf', 'drib', 'wurf'] }, drib: { 2: ['drib', 'drib'], 3: ['drib', 'sprung', 'drib'], 4: ['drib', 'sprung', 'drib', 'wurf'], 5: ['drib', 'sprung', 'drib', 'wurf', 'drib'] }, alles: { 2: ['sprung', 'wurf'], 3: ['sprung', 'drib', 'wurf'], 4: ['sprung', 'drib', 'sprung2', 'wurf'], 5: ['sprung', 'wurf', 'sprung2', 'drib', 'wurf'] } };
  // Fehler aus der Analyse, passende Übung
  const FIX = { tempo: 'langkurz', schritt: 'langkurz', richtung: 'ein', kontakt: 'drop', knie: 'cmj', streckung: 'cmj', arme: 'cmj', strecke: 'wand', timing: 'wand', beuge: 'wurf', streck: 'wurf', arm: 'wurf', lehne: 'wurf', nach: 'wurf', sync: 'wurf', dtempo: 'tief', dhoehe: 'tief', drhyth: 'tief', dstand: 'tief', dlehne: 'tief', dkopf: 'cross' };
  function woche(ziel, tage, fehler = []) { // Montag = 1
    const w = Array(8).fill(null), a = ART[ziel] || ART.dunk, f = fehler.map(x => FIX[x]).filter(Boolean);
    TAGE[tage].forEach((t, i) => { const e = E[a[tage][i]]; w[t] = { tag: t, art: a[tage][i], n: e.n, l: e.l.map(id => ({ id, ...U[id], fokus: f.includes(id), satz: U[id].satz + (f[0] === id ? 1 : 0) })) }; }); return w;
  }
  const dauer = e => Math.round(e.l.reduce((s, u) => s + u.satz * ((u.sek || u.wdh * 4) + (u.pause || 0)), 0) / 60);
  root.Training = { U, woche, dauer };
})(window);
