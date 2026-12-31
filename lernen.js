// Lernvideos: berechnete 3D-Figur, alle Maße in cm. x = Richtung Korb, h = Höhe, z = zur Kamera hin.
(function (root) {
  const D = Math.PI / 180, G = 981, FPS = 60, RIM = 305;
  const L = { ob: 48, un: 47, fuss: 17, rumpf: 57, arm: 35, unter: 30, hand: 17, schulter: 18, huefte: 9 };
  const BASE = { yaw: 0, lean: 6, hR: 0, kR: 10, hL: 0, kL: 10, aR: 30, eR: 70, bR: 8, aL: 30, eL: 70, bL: 8, b: .5, fz: 0 };
  // b: Ball 0 = rechte Hand, 1 = linke Hand, .5 = beide

  // Anlauf mit drei Kontakten: links, rechts (vorletzter, lang), links (letzter, kurz)
  const LAUF1 = [
    [0, { st: 'L', hL: 30, kL: 16, hR: -26, kR: 55, lean: 9 }], [.12, { hL: 4, kL: 30, hR: 24, kR: 95 }], [.26, { hL: -28, kL: 16, hR: 44, kR: 45 }],
    [.34, { st: 'R', hR: 42, kR: 16, hL: -32, kL: 45, lean: 4 }], [.47, { hR: 20, kR: 58, hL: 14, kL: 88, lean: 0 }], [.6, { hR: -24, kR: 24, hL: 34, kL: 28, lean: -4 }],
    [.66, { st: 'L', hL: 32, kL: 24, hR: -18, kR: 50, lean: -8 }], [.75, { hL: 16, kL: 45, hR: 26, kR: 100, lean: -3 }], [.86, { hL: -7, kL: 3, hR: 86, kR: 95, lean: 2, fz: -55 }]
  ];
  const LAUF2 = [
    ...LAUF1.slice(0, 5), [.6, { hR: -22, kR: 26, hL: 44, kL: 36, lean: 0 }],
    [.68, { st: 'L', hL: 42, kL: 34, hR: 4, kR: 60, lean: 6 }], [.8, { hL: 46, kL: 74, hR: 44, kR: 66, lean: 24 }], [.88, { hL: 48, kL: 80, hR: 50, kR: 82, lean: 26 }], [1.02, { hL: -3, kL: 4, hR: 1, kR: 5, lean: 3, fz: -55 }]
  ];
  const mit = (keys, arme) => keys.map(([t, k]) => [t, { ...k, ...(arme[t] || {}) }]);
  const BEINE = [[.28, { hR: 48, kR: 82, hL: -14, kL: 40 }], [.55, { hR: 26, kR: 62, hL: -4, kL: 48 }], [.9, { hR: 14, kR: 22, hL: 10, kL: 20, fz: -30 }], [1, { hR: 16, kR: 20, hL: 12, kL: 18, fz: 0 }]];
  const LAND = { hR: 48, kR: 78, hL: 44, kL: 74, lean: 24 }, STEH = { hR: 6, kR: 10, hL: 2, kL: 8, lean: 3 };
  const HALT = { 0: { aR: 38, eR: 62, aL: 38, eL: 62, bR: -8, bL: -8, b: .5 }, .47: { aR: 22, eR: 62, aL: 22, eL: 62 }, .75: { aR: 40, eR: 70, aL: 40, eL: 70 }, .86: { aR: 78, eR: 78, aL: 78, eL: 78 } };
  const AB = { aR: 40, eR: 35, aL: 30, eL: 35, bR: 12, bL: 12 };
  const luft = (arme, beine = BEINE) => { // Arm- und Beinpunkte zu einer Zeitleiste mischen
    const all = [...arme.map(k => ['a', ...k]), ...beine.map(k => ['b', ...k])].sort((x, y) => x[1] - y[1]); return all.map(([, u, k]) => [u, k]);
  };

  const DUNKS = {
    'Einhändig': { tD: .54, air: luft([[.22, { aR: 135, eR: 55, aL: 105, eL: 45, b: .2, bR: 0, bL: 5 }], [.38, { aR: 180, eR: 4, aL: 70, eL: 45, b: 0 }], [.54, { aR: 156, eR: 0 }], [.68, { aR: 118, eR: 12, aL: 45, bL: 20 }], [1, AB]]),
      caps: [['u', .02, 'Knie hoch, Ball mit beiden Händen nach oben führen'], ['u', .3, 'Arm lang machen, die andere Hand löst sich'], ['u', .47, 'Von oben durch den Ring drücken, Handgelenk klappt nach']], tipps: ['Der erste Dunk für jeden. Übe ihn mit einem Tennisball, dann Handball, dann Basketball.', 'Den Ball erst spät mit nur einer Hand führen, sonst rutscht er weg.'] },
    'Beidhändig': { tD: .53, zwei: 1, air: luft([[.2, { aR: 130, eR: 60, aL: 130, eL: 60, b: .5, bR: -6, bL: -6 }], [.38, { aR: 180, eR: 10, aL: 180, eL: 10 }], [.53, { aR: 158, eR: 0, aL: 158, eL: 0 }], [.68, { aR: 120, eR: 15, aL: 120, eL: 15 }], [1, AB]], [[.3, { hR: 20, kR: 60, hL: 14, kL: 56 }], ...BEINE.slice(2)]),
      caps: [['u', .02, 'Beidbeinig hoch, beide Hände fest am Ball'], ['u', .28, 'Beide Arme ganz lang'], ['u', .46, 'Mit beiden Händen durchdrücken']], tipps: ['Der Ball ist sicherer, dafür verlierst du etwas Reichweite.', 'Gut nach beidbeinigem Absprung aus kurzer Entfernung.'] },
    'Rückwärts (Reverse)': { tD: .56, vor: 1, air: luft([[.12, { yaw: 25 }], [.24, { aR: 120, eR: 60, aL: 120, eL: 60, bR: -6, bL: -6, yaw: 90 }], [.4, { aR: 172, eR: 12, aL: 172, eL: 12, yaw: 168, lean: -4 }], [.56, { aR: 203, eR: 4, aL: 203, eL: 4, yaw: 180, lean: -10 }], [.7, { aR: 196, eR: 25, aL: 196, eL: 25 }], [1, { ...AB, yaw: 180, lean: 4 }]]),
      caps: [['u', .02, 'Unter dem Korb durchziehen und dabei eindrehen'], ['u', .26, 'Rücken zum Ring, Blick über die Schulter nach oben'], ['u', .47, 'Ball hinter dem Kopf in den Ring drücken']], tipps: ['Etwas näher am Korb abspringen als sonst.', 'Suche den Ring früh mit den Augen, dann stimmt das Timing.'] },
    'Tomahawk': { tD: .6, air: luft([[.18, { aR: 125, eR: 65, aL: 115, eL: 60, b: .3 }], [.36, { aR: 192, eR: 112, bR: 8, aL: 85, eL: 40, bL: 18, b: 0, lean: -8 }], [.47, { aR: 194, eR: 90 }], [.6, { aR: 154, eR: 0, lean: 6 }], [.72, { aR: 105, eR: 10, aL: 40 }], [1, { ...AB, lean: 4 }]]),
      caps: [['u', .02, 'Normal abspringen, Ball schnell hoch'], ['u', .2, 'Ball weit hinter den Kopf, Ellenbogen zeigt nach oben'], ['u', .47, 'Wie ein Beil nach vorne in den Ring schlagen']], tipps: ['Den Ball gut festhalten: Unterarm und Handgelenk klemmen ihn ein.', 'Erst nach vorne schlagen, wenn du am höchsten Punkt bist.'] },
    'Double Clutch': { tD: .64, zwei: 1, air: luft([[.17, { aR: 150, eR: 30, aL: 150, eL: 30, b: .5, bR: -6, bL: -6 }], [.38, { aR: 28, eR: 55, aL: 28, eL: 55, lean: 14 }], [.52, { aR: 125, eR: 45, aL: 125, eL: 45, lean: 2 }], [.64, { aR: 160, eR: 0, aL: 160, eL: 0 }], [.76, { aR: 118, eR: 15, aL: 118, eL: 15 }], [1, AB]], [[.36, { hR: 62, kR: 105, hL: 58, kL: 100 }], [.6, { hR: 14, kR: 45, hL: 8, kL: 40 }], ...BEINE.slice(2)]),
      caps: [['u', .02, 'Ball zuerst hoch zeigen'], ['u', .2, 'In der Luft runter zu den Knien ziehen, Beine anwinkeln'], ['u', .44, 'Wieder ganz lang werden und durchdrücken']], tipps: ['Die Bewegung erst ohne Korb üben: hoch, runter, hoch in einem Sprung.', 'Braucht Zeit in der Luft, also zuerst mehr Sprunghöhe.'] },
    '360': { tD: .62, air: luft([[.1, { yaw: 35, aR: 80, eR: 95, aL: 80, eL: 95, bR: -8, bL: -8 }], [.34, { yaw: 200, aR: 85, eR: 95, aL: 85, eL: 95 }], [.5, { yaw: 318, aR: 165, eR: 35, aL: 110, eL: 45, b: .1, bR: 4, bL: 6 }], [.62, { yaw: 360, aR: 158, eR: 0, aL: 70, b: 0 }], [.76, { aR: 112, eR: 12, aL: 45 }], [1, { ...AB, yaw: 360 }]]),
      caps: [['u', .02, 'Die Drehung kommt schon vom Absprung, Schulter voraus'], ['u', .16, 'Ball eng am Körper, so drehst du schneller'], ['u', .46, 'Ring suchen, Arm lang, Dunk']], tipps: ['Kopf zuerst drehen: Je früher du den Ring siehst, desto besser.', 'Übe erst 360er ohne Ball, dann mit Ball am tieferen Korb.'] },
    'Windmill': { tD: .62, air: luft([[.1, { aR: 62, eR: 50, aL: 60, eL: 50, b: .3 }], [.24, { aR: -18, eR: 22, bR: 12, aL: 45, eL: 35, bL: 20, b: 0 }], [.38, { aR: -98, eR: 14, bR: 16 }], [.5, { aR: -170, eR: 8, bR: 8 }], [.62, { aR: -205, eR: 0, bR: 0, aL: 40 }], [.76, { aR: -250, eR: 10 }], [1, { ...AB, aR: -320 }]]),
      caps: [['u', .02, 'Ball vor dem Bauch in die Dunkhand'], ['u', .15, 'Arm schwingt gestreckt nach unten und hinten'], ['u', .38, 'Großer Kreis bis ganz nach oben'], ['u', .53, 'Mit dem Schwung durch den Ring']], tipps: ['Ball zwischen Handgelenk und Unterarm einklemmen, sonst fliegt er beim Schwung weg.', 'Den Armkreis zuerst im Stehen, dann im Sprung ohne Korb üben.'] },
    'Durch die Beine': { tD: .67, air: luft([[.12, { aR: 40, eR: 40, aL: 45, eL: 35, b: .9, lean: 14 }], [.27, { aL: 32, eL: 8, bL: -14, aR: 12, eR: 28, bR: 12, b: 1, lean: 26 }], [.37, { aL: 26, eL: 10, aR: 10, eR: 22, b: 0, lean: 24 }], [.5, { aR: 85, eR: 45, aL: 45, eL: 45, bL: 18, lean: 8 }], [.59, { aR: 165, eR: 30 }], [.67, { aR: 160, eR: 0, lean: 2 }], [.78, { aR: 112, eR: 12 }], [1, AB]], [[.25, { hR: 96, kR: 78, hL: -12, kL: 30 }], [.4, { hR: 92, kR: 80, hL: -10, kL: 35 }], [.62, { hR: 34, kR: 62, hL: -4, kL: 42 }], ...BEINE.slice(2)]),
      caps: [['u', .02, 'Vorderes Knie sofort hochreißen'], ['u', .15, 'Ball unter dem Oberschenkel übergeben'], ['u', .38, 'Übernehmen und ohne Pause nach oben'], ['u', .57, 'Ganz lang werden und dunken']], tipps: ['Übergabe erst im Sitzen, dann im Stand, dann im Sprung üben.', 'Der schwerste hier. Vorher sollte der Windmill sicher sitzen.'] }
  };
  const FOKUS = { 'Einhändig': [26, 14, 20], 'Beidhändig': [25, 14, 20], 'Rückwärts (Reverse)': [23, 0, 20], 'Tomahawk': [20, 14, 20], 'Double Clutch': [20, 20, 14], '360': [12, 20, 20], 'Windmill': [20, 20, 20, 20], 'Durch die Beine': [26, 19, 20, 20] };
  for (const n in DUNKS) DUNKS[n].caps.forEach((c, i) => c.push(FOKUS[n][i]));
  const OHNE1 = { 0: { aR: 45, eR: 80, aL: -40, eL: 70, bR: 6, bL: 6 }, .12: { aR: 0, eR: 75, aL: 0, eL: 75 }, .34: { aR: -35, eR: 50, aL: 30, eL: 70 }, .6: { aR: -52, eR: 25, aL: -45, eL: 30 }, .75: { aR: 20, eR: 45, aL: 20, eL: 45 }, .86: { aR: 112, eR: 48, aL: 100, eL: 60 } };
  const OHNE2 = { 0: { aR: 45, eR: 80, aL: -40, eL: 70, bR: 6, bL: 6 }, .12: { aR: 0, eR: 75, aL: 0, eL: 75 }, .34: { aR: -20, eR: 55, aL: 10, eL: 65 }, .68: { aR: -55, eR: 20, aL: -55, eL: 20 }, .88: { aR: -20, eR: 25, aL: -20, eL: 25 }, 1.02: { aR: 125, eR: 40, aL: 125, eL: 40 } };
  const HOCH = [[.3, { aR: 172, eR: 10, aL: 120, eL: 50 }], [.5, { aR: 178, eR: 0, aL: 75, eL: 50 }], [.7, { aR: 130, eR: 25, aL: 50 }], [1, AB]];
  const SPRUNG = {
    ein: { lauf: mit(LAUF1, OHNE1), H: 72, spuren: 1, air: luft(HOCH), caps: [['g', 0, 'Anlauf: jeder Schritt wird schneller'], ['g', .32, 'Vorletzter Schritt: lang und tief, Arme schwingen nach hinten', 28], ['g', .64, 'Letzter Schritt: kurz und schnell, Fuß flach vor dem Körper aufsetzen', 27], ['g', .74, 'Knie hochreißen, Arme hoch, Bein ganz durchstrecken', 26], ['u', .2, 'Arm lang machen, höchste Stelle ausnutzen', 20], ['u', .86, 'Auf beiden Füßen landen, Knie weich abfedern']] },
    zwei: { lauf: mit(LAUF2, OHNE2), H: 70, spuren: 1, air: luft(HOCH, [[.3, { hR: 8, kR: 30, hL: 2, kL: 26 }], ...BEINE.slice(2)]), caps: [['g', 0, 'Anlauf: schnell, aber kontrolliert'], ['g', .32, 'Vorletzter Schritt: lang und tief', 28], ['g', .64, 'Füße kurz nacheinander aufsetzen, Arme weit hinten', 16], ['g', .79, 'Kurz tief, dann sofort explodieren', 25], ['g', .94, 'Hüfte, Knie und Füße ganz strecken, Arme reißen dich hoch', 23], ['u', .2, 'Arm lang machen, höchste Stelle ausnutzen', 20], ['u', .86, 'Auf beiden Füßen landen, Knie weich abfedern']] },
    langkurz: { lauf: mit(LAUF1, OHNE1), H: 55, air: luft(HOCH), frei: 1, spuren: 1, caps: [['g', 0, 'Locker anlaufen', 23], ['g', .32, 'Laaang: großer, tiefer vorletzter Schritt', 28], ['g', .64, 'Kurz: letzter Schritt schnell und flach', 27], ['u', .05, 'Tempo geht nach oben, Knie hoch', 26], ['u', .86, 'Weich landen, zurückgehen, nächste Wiederholung']] },
    cmj: { H: 48, frei: 1, stand: 1, lauf: [[0, { st: 'L', ...STEH, aR: 165, eR: 10, aL: 165, eL: 10 }], [.3, { hL: 6, kL: 12, hR: 8, kR: 14, lean: 4, aR: 150, eR: 15, aL: 150, eL: 15 }], [.62, { hL: 62, kL: 88, hR: 64, kR: 90, lean: 36, aR: -50, eR: 12, aL: -50, eL: 12 }], [.72, { hL: 64, kL: 92, hR: 66, kR: 94, lean: 37, aR: -48, aL: -48 }], [.94, { hL: -3, kL: 3, hR: -1, kR: 4, lean: 2, aR: 150, eR: 15, aL: 150, eL: 15, fz: -55 }]], air: [[.4, { aR: 176, eR: 4, aL: 176, eL: 4, hL: 2, kL: 12, hR: 4, kR: 14 }], [1, { ...AB, hL: 12, kL: 18, hR: 14, kR: 20, fz: 0 }]],
      caps: [['g', 0, 'Aufrecht stehen, Arme oben', 15], ['g', .34, 'Zügig runter, Arme reißen nach hinten', 25], ['g', .7, 'Ohne Pause explodieren', 25], ['u', .02, 'Hüfte, Knie und Füße ganz gestreckt', 23], ['u', .86, 'Weich landen, neu sammeln']] },
    drop: { H: 42, frei: 1, stand: 1, kiste: 1, lauf: [[0, { st: 'L', ...STEH, aR: 10, eR: 20, aL: 10, eL: 20 }], [.3, { hR: 28, kR: 30, hL: 4, kL: 12, aR: -20, aL: -20 }], [.6, { hR: 16, kR: 22, hL: 12, kL: 20, lean: 8, aR: -45, eR: 15, aL: -45, eL: 15, fz: -20 }], [.68, { hR: 40, kR: 52, hL: 38, kL: 50, lean: 20, aR: -40, aL: -40, fz: 0 }], [.85, { hR: 0, kR: 4, hL: -2, kL: 3, lean: 2, aR: 150, eR: 15, aL: 150, eL: 15, fz: -55 }]], air: [[.4, { aR: 176, eR: 4, aL: 176, eL: 4, hL: 2, kL: 12, hR: 4, kR: 14 }], [1, { ...AB, hL: 12, kL: 18, hR: 14, kR: 20, fz: 0 }]],
      caps: [['g', 0, 'Auf einer niedrigen Stufe stehen, etwa 30 cm'], ['g', .24, 'Nach vorne fallen lassen, nicht abspringen', 28], ['g', .58, 'Kurz und hart: Boden ist heiß', 31], ['u', .02, 'Sofort maximal hoch', 23], ['u', .86, 'Weich landen, voll ausruhen, dann nochmal']] },
    wand: { H: 50, frei: 1, stand: 1, marke: 1, lauf: [[0, { st: 'L', ...STEH, aR: 20, eR: 30, aL: 20, eL: 30 }], [.36, { hL: 50, kL: 76, hR: 52, kR: 78, lean: 28, aR: -45, eR: 12, aL: -45, eL: 12 }], [.6, { hL: -3, kL: 3, hR: -1, kR: 4, lean: 2, aR: 130, eR: 35, aL: 120, eL: 50, fz: -55 }]], air: [[.35, { aR: 174, eR: 6, aL: 90, eL: 50, hL: 2, kL: 12, hR: 4, kR: 14 }], [.52, { aR: 176, eR: 0 }], [.7, { aR: 150, eR: 15, aL: 50 }], [1, { ...AB, hL: 12, kL: 18, hR: 14, kR: 20, fz: 0 }]],
      caps: [['g', 0, 'Seitlich oder vor die Wand stellen'], ['g', .2, 'Schwung holen, Arme nach hinten', 16], ['u', .05, 'Arm erst hoch, dann ganz lang', 14], ['u', .42, 'Am höchsten Punkt tippen, Stelle merken', 20], ['u', .86, 'Weich landen, nächstes Mal höher tippen']] },
    wurf: { wurf: 1, H: 20, lauf: [[0, { st: 'L', hL: 4, kL: 8, hR: 12, kR: 14, lean: 4, aR: 30, eR: 85, aL: 32, eL: 85, bR: -4, bL: -10, b: .5 }], [.35, { hL: 40, kL: 70, hR: 46, kR: 74, lean: 12, aR: 18, eR: 95, aL: 20, eL: 95 }], [.6, { hL: 24, kL: 42, hR: 28, kR: 44, lean: 6, aR: 82, eR: 96, aL: 88, eL: 85, b: .3 }], [.76, { hL: -2, kL: 4, hR: 4, kR: 6, lean: 1, aR: 112, eR: 72, aL: 105, eL: 60, b: .15, fz: -50 }]], air: [[.4, { aR: 148, eR: 7, aL: 125, eL: 40, b: 0, hL: 2, kL: 12, hR: 6, kR: 14 }], [1, { aR: 146, eR: 4, aL: 110, eL: 50, hL: 8, kL: 14, hR: 12, kR: 16, fz: 0 }]], tD: .4,
      caps: [['g', 0, 'Schulterbreit stehen, Ball vor dem Bauch'], ['g', .2, 'Aus den Knien starten', 26], ['g', .5, 'Ellenbogen etwa im rechten Winkel unter dem Ball', 14], ['u', .1, 'Arm steil nach oben durchstrecken', 14], ['u', .55, 'Handgelenk klappt nach, Hand oben lassen', 20]] }
  };

  // ---------- Figur berechnen ----------
  const vec = (p, len) => [Math.sin(p * D) * len, -Math.cos(p * D) * len];
  function figur(q) {
    const o = {}, y = q.yaw * D, put = (k, f, h, s) => { o[k] = [f * Math.cos(y) - s * Math.sin(y), h, s * Math.cos(y) + f * Math.sin(y)]; };
    const tr = [Math.sin(q.lean * D) * L.rumpf, Math.cos(q.lean * D) * L.rumpf];
    put(0, tr[0] + 27 * Math.sin(q.lean * .6 * D) + 5, tr[1] + 27, 0);
    for (const [S, sg, i] of [['L', -1, 0], ['R', 1, 1]]) { // rechte Seite zeigt zur Kamera
      const hz = sg * L.huefte; put(23 + i, 0, 0, hz);
      const k = vec(q['h' + S], L.ob), sh = q['h' + S] - q['k' + S], a = vec(sh, L.un), kx = k[0] + a[0], kh = k[1] + a[1];
      put(25 + i, k[0], k[1], hz); put(27 + i, kx, kh, hz);
      const fp = Math.min(0, Math.min(q.fz, sh < -18 ? (sh + 18) * 1.1 : 0)) * D;
      put(29 + i, kx - 5 * Math.cos(fp), kh - 7 - 5 * Math.sin(fp) * .6, hz); put(31 + i, kx + L.fuss * Math.cos(fp), kh - 8 + L.fuss * Math.sin(fp), hz);
      const p = q['a' + S], ab = q['b' + S] * D, up = Math.max(0, -Math.cos(p * D)), sx = tr[0], sy = tr[1] + up * 13, sz = sg * (L.schulter - up * 4);
      const u = vec(p, L.arm), f = vec(p + q['e' + S], L.unter), h = vec(p + q['e' + S], L.hand), c = Math.cos(ab), s = sg * Math.sin(ab);
      put(11 + i, sx, sy, sz); put(13 + i, sx + u[0] * c, sy + u[1] * c, sz + L.arm * s);
      put(15 + i, sx + (u[0] + f[0]) * c, sy + (u[1] + f[1]) * c, sz + (L.arm + L.unter) * s); put(19 + i, sx + (u[0] + f[0] + h[0]) * c, sy + (u[1] + f[1] + h[1]) * c, sz + (L.arm + L.unter + L.hand) * s);
    }
    return o;
  }
  function kurve(keys, t) { // weiche Kurve durch alle Stützpunkte, je Gelenk nur über die Bilder, die es nennen
    const out = {};
    for (const n in BASE) {
      const K = keys._[n]; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++;
      const a = K[i], b = K[i + 1]; if (!b || t <= a[0]) { out[n] = a[1]; continue; }
      const m = j => { const p = K[j - 1], q = K[j + 1]; if (!p || !q) return 0; const l = (K[j][1] - p[1]) / (K[j][0] - p[0]), r = (q[1] - K[j][1]) / (q[0] - K[j][0]); return l * r <= 0 ? 0 : 2 * l * r / (l + r); };
      const d = b[0] - a[0], s = (t - a[0]) / d, s2 = s * s, s3 = s2 * s;
      out[n] = a[1] * (2 * s3 - 3 * s2 + 1) + d * m(i) * (s3 - 2 * s2 + s) + b[1] * (3 * s2 - 2 * s3) + d * m(i + 1) * (s3 - s2);
    }
    return out;
  }
  const handBall = (o, b, wf) => { const c = i => { const w = o[15 + i], h = o[19 + i]; return [w[0] + (h[0] - w[0]) * .8, w[1] + (h[1] - w[1]) * .8 + (wf ? 9 : 0), w[2] + (h[2] - w[2]) * .8]; }, r = c(1), l = c(0); return r.map((v, k) => v + (l[k] - v) * b); };

  function bauen(def) {
    const lauf = def.lauf, tT = lauf[lauf.length - 1][0], stH = {};
    const run = H => {
      const T = 2 * Math.sqrt(2 * H / G), keys = [...lauf, ...def.air.map(([u, k]) => [tT + u * T, k])], e = tT + T, yawE = def.air.reduce((y, [, k]) => k.yaw ?? y, 0);
      if (def.wurf) keys.push([e + .25, { hL: 14, kL: 24, hR: 18, kR: 26, lean: 4, aR: 146, eR: 4, aL: 100 }], [e + .7, { ...STEH, aR: 142, eR: 6, aL: 60, eL: 40 }]); else keys.push([e + .16, LAND], [e + .6, { ...STEH, aR: keys.reduce((v, [, k]) => k.aR ?? v, 0) - 15, aL: 15, eR: 25, eL: 25 }]);
      keys._ = {}; for (const n in BASE) { const K = keys.filter(([, k]) => k[n] !== undefined).map(([t, k]) => [t, k[n]]); if (!K.length || K[0][0] > 0) K.unshift([0, BASE[n]]); keys._[n] = K; }
      const N = Math.round((e + .6) * FPS), roh = []; for (let i = 0; i <= N; i++) roh.push({ t: i / FPS, o: figur(kurve(keys, i / FPS)) });
      const tief = o => Math.min(o[29][1], o[30][1], o[31][1], o[32][1]);
      // Boden: tiefster Fußpunkt steht auf 0, Standfuß bleibt liegen
      let hy = roh.map(f => -tief(f.o)); hy = hy.map((v, i) => { const w = hy.slice(Math.max(0, i - 2), i + 3); return w.reduce((a, b) => a + b, 0) / w.length; });
      const iT = Math.round(tT * FPS), iE = Math.min(N, Math.round(e * FPS)); let x = 0; const xs = [0], vF = def.wurf ? 8 : def.stand ? 4 : 185, uD = def.tD ?? .55;
      let st = 'L'; const stAt = t => { let s = 'L'; for (const [k, v] of lauf) if (v.st && k <= t + 1e-6) s = v.st; return s; };
      for (let i = 1; i <= N; i++) {
        const t = i / FPS;
        if (i <= iT) { st = stAt(t); const a = st === 'L' ? 31 : 32; x += Math.max(-1, Math.min(8, roh[i - 1].o[a][0] - roh[i].o[a][0])); }
        else if (i <= iE) x += vF / FPS * ((t - tT) / T > uD ? .12 : 1); else x += (vF * .25 / FPS) * Math.max(0, 1 - (t - e) / .25);
        xs.push(x);
      }
      if (def.kiste) { const tF = .34; hy = hy.map((v, i) => { const t = i / FPS; return v + (t < tF ? 30 : Math.max(0, 30 - G / 2 * (t - tF) ** 2)); }); for (let i = 0; i <= N; i++) { const t = i / FPS; xs[i] = 52 * Math.min(1, Math.max(0, (t - .1) / .5)) + Math.max(0, i - iT) * .1; } }
      const hT = hy[iT], hE = hy[iE];
      const fr = roh.map((f, i) => { let h = hy[i]; const s = f.t - tT; if (i > iT && i < iE) { const u = s / T; h = hT + (hE - hT) * u + G / 2 * s * (T - s); } const o = {}; for (const k in f.o) o[k] = [f.o[k][0] + xs[i], f.o[k][1] + h, f.o[k][2]]; const q = kurve(keys, f.t); return { t: f.t, o, ball: handBall(o, Math.max(0, Math.min(1, q.b)), def.wurf), hip: xs[i] }; });
      return { fr, T, tT, e, iD: Math.round((tT + uD * T) * FPS) };
    };
    let c;
    if (def.H) c = run(def.H); else { let a = 20, b = 170; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; c = run(m); if (c.fr[c.iD].ball[1] < RIM + 13) a = m; else b = m; } c.H = (a + b) / 2; }
    const B = c.fr[c.iD].ball; c.ohneBall = !def.wurf && !!def.H; c.frei = !!def.frei; c.kiste = !!def.kiste; c.marke = def.marke ? c.fr[c.iD].o[20] : null;
    c.spuren = def.spuren ? lauf.filter(([, k]) => k.st).map(([t, k]) => { const f = c.fr[Math.min(c.fr.length - 1, Math.round((t + .07) * FPS))], a = k.st === 'L' ? 0 : 1; return { t, x: (f.o[29 + a][0] + f.o[31 + a][0]) / 2, z: f.o[31 + a][2] }; }) : []; c.wurf = !!def.wurf;
    c.rim = def.wurf ? B[0] + 330 : c.ohneBall ? c.fr[c.iD].o[20][0] + 22 : B[0];
    if (!c.ohneBall) for (let i = c.iD + 1; i < c.fr.length; i++) {
      const s = (i - c.iD) / FPS;
      if (def.wurf) { const tf = .95, vy = (RIM + 4 - B[1]) / tf + G * tf / 2; c.fr[i].ball = s < tf ? [B[0] + 330 * s / tf, B[1] + vy * s - G / 2 * s * s, 0] : [c.rim, Math.max(12, RIM + 4 - 300 * (s - tf)), 0]; }
      else { let h = B[1] - 330 * s - G / 2 * s * s; if (h < 12) { const t0 = (-330 + Math.sqrt(330 * 330 + 2 * G * (B[1] - 12))) / G, r = s - t0; h = Math.max(12, 12 + 330 * r - G / 2 * r * r); } c.fr[i].ball = [c.rim, h, B[2] * Math.max(0, 1 - s * 8)]; }
    }
    if (def.wurf) { const l = c.fr[c.fr.length - 1]; while (c.fr.length < c.iD + 80) { const i = c.fr.length, s = (i - c.iD) / FPS, tf = .95, vy = (RIM + 4 - B[1]) / tf + G * tf / 2; c.fr.push({ ...l, t: i / FPS, ball: s < tf ? [B[0] + 330 * s / tf, B[1] + vy * s - G / 2 * s * s, 0] : [c.rim, RIM + 4 - 300 * (s - tf), 0] }); } }
    c.caps = (def.caps || []).map(([k, v, t, j]) => [k === 'g' ? v : c.tT + v * c.T, t, j]).sort((a, b) => a[0] - b[0]);
    c.t0 = def.wurf ? c.fr[c.iD].t : c.tT;
    return c;
  }
  // ---------- Dribbeln: Ballkontakte abwechselnd, Ball fällt zum Boden und kommt zur nächsten Hand ----------
  const TIEF = { hL: 34, kL: 52, hR: 40, kR: 60, lean: 24 }, BREIT = { hL: 42, kL: 50, hR: 8, kR: 52, lean: 20 };
  const DRIB = {
    'Tiefes Dribbeln': { n: 8, takt: .36, stand: TIEF, hand: i => 'R', ziel: () => [30, 26], caps: ['Breit und tief stehen, Brust leicht nach vorne', 'Ball neben dem Fuß, nie höher als das Knie', 'Mit den Fingern drücken, nicht mit der Handfläche schlagen', 'Kopf hoch: Augen zum Korb, nicht zum Ball'], fokus: [25, 20, 20, 0], tipps: ['3 × 30 Sekunden pro Hand.', 'Die schwache Hand bekommt immer einen Satz mehr.'] },
    'Crossover': { n: 8, takt: .46, stand: TIEF, hand: i => i % 2 ? 'L' : 'R', ziel: () => [36, 0], quer: 1, caps: ['Ball außen sichern', 'Tief und schnell vor dem Körper rüberziehen', 'Andere Hand wartet schon unten', 'Mit der Schulter antäuschen, dann explodieren'], fokus: [20, 20, 19, 12], tipps: ['Der Ball kreuzt auf Schienbeinhöhe, sonst wird er geklaut.', '3 × 20 Wechsel, erst sauber, dann schnell.'] },
    'Durch die Beine dribbeln': { n: 8, takt: .56, stand: BREIT, hand: i => i % 2 ? 'L' : 'R', ziel: () => [6, 0], quer: 1, caps: ['Schrittstellung, Gewicht auf beiden Beinen', 'Ball steil zwischen die Füße drücken', 'Hintere Hand nimmt ihn sofort an', 'Tief bleiben, Kopf oben'], fokus: [27, 20, 19, 0], tipps: ['Der Ball prallt genau unter dir auf, nicht davor.', 'Erst einzelne Wechsel mit Stopp, dann ohne Pause.'] },
    'Hinter dem Rücken': { n: 8, takt: .62, stand: { ...TIEF, lean: 16 }, hand: i => i % 2 ? 'L' : 'R', ziel: () => [-32, 0], quer: 1, hinten: 1, caps: ['Ball seitlich nach hinten führen', 'Hinter dem Körper rüberdrücken', 'Andere Hand nimmt ihn neben der Hüfte an', 'Oberkörper aufrecht, Blick nach vorne'], fokus: [20, 20, 19, 0], tipps: ['Hand wischt am unteren Rücken entlang.', 'Langsam im Stand anfangen, dann aus dem Gehen.'] }
  };
  function dribbeln(def) {
    const T = def.takt, H = .09, N = Math.round(def.n * T * FPS), keys = [[0, { ...def.stand }]], fr = [], K = [];
    for (let i = -1; i <= def.n + 1; i++) K.push({ t: i * T + T * .5, h: def.hand((i + 20) % 20) });
    const lage = (h, art) => { const b = def.hinten ? (art ? { a: -28, e: 34, b: 14 } : { a: 4, e: 66, b: 16 }) : art ? { a: 14, e: 22, b: def.quer ? 4 : 12 } : { a: 10, e: 66, b: def.quer ? 14 : 13 }; return h === 'R' ? { aR: b.a, eR: b.e, bR: b.b } : { aL: b.a, eL: b.e, bL: b.b }; };
    if (!K.some(k => k.h === 'L')) keys[0][1] = { ...keys[0][1], aL: 48, eL: 62, bL: 22 };
    for (const k of K) keys.push([k.t - H, lage(k.h, 0)], [k.t + H, lage(k.h, 1)]);
    keys.sort((a, b) => a[0] - b[0]); keys._ = {}; for (const n in BASE) { const Q = keys.filter(([, k]) => k[n] !== undefined).map(([t, k]) => [t, k[n]]); if (!Q.length) Q.push([0, BASE[n]]); keys._[n] = Q; }
    const pose = t => { const q = kurve(keys, t); q.lean += 1.6 * Math.sin(t / T * 2 * Math.PI); const o = figur(q), hy = -Math.min(o[29][1], o[30][1], o[31][1], o[32][1]); for (const k in o) o[k][1] += hy; for (const [i, s] of [[0, -1], [1, 1]]) for (const j of [25, 27, 29, 31]) o[j + i][2] += s * (j === 25 ? 7 : 13); return o; };
    const griff = (t, h) => { const o = pose(t), a = o[h === 'R' ? 20 : 19], w = o[h === 'R' ? 16 : 15]; return [w[0] + (a[0] - w[0]) * .9 + 2, Math.min(w[1], a[1]) - 9, w[2] + (a[2] - w[2]) * .7]; };
    for (let i = 0; i < N; i++) {
      const t = i / FPS; let j = 0; while (j < K.length - 2 && K[j + 1].t - H <= t) j++; const a = K[j], b = K[j + 1]; let ball;
      if (t <= a.t + H) ball = griff(t, a.h); else { const p = griff(a.t + H, a.h), q = griff(b.t - H, b.h), z = def.ziel(j), m = [z[0], 12, def.quer ? 0 : z[1]], s = (t - a.t - H) / (b.t - a.t - 2 * H), u = s < .46 ? s / .46 : (s - .46) / .54; ball = s < .46 ? p.map((v, n) => v + (m[n] - v) * (n === 1 ? u * (.75 + .25 * u) : u)) : m.map((v, n) => v + (q[n] - v) * (n === 1 ? u * (1.25 - .25 * u) : u)); }
      fr.push({ t, o: pose(t), ball, hip: 0 });
    }
    const e = N / FPS; return { fr, T: e, tT: 1e9, e: 1e9, iD: 1e9, frei: true, stand: 1, drib: 1, ohneBall: false, spuren: [], rim: 0, t0: 0, caps: def.caps.map((s, i) => [i * e / def.caps.length, s, def.fokus[i]]), tipps: def.tipps };
  }
  const cache = {};
  function clip(name) {
    if (cache[name]) return cache[name];
    if (DRIB[name]) return cache[name] = dribbeln(DRIB[name]);
    const d = DUNKS[name]; let def = SPRUNG[name];
    if (d) def = { ...d, lauf: mit(d.zwei ? LAUF2 : LAUF1, d.zwei ? { ...HALT, .68: { aR: 15, eR: 60, aL: 15, eL: 60 }, .88: { aR: 20, eR: 65, aL: 20, eL: 65 }, 1.02: { aR: 85, eR: 75, aL: 85, eL: 75 } } : HALT), caps: [['g', 0, 'Zügiger Anlauf, Ball mit beiden Händen sichern', 20], ['g', d.zwei ? .62 : .5, d.zwei ? 'Beidbeinig stoppen und tief gehen' : 'Lang, kurz, und hoch', d.zwei ? 25 : 27], ...d.caps, ['u', .88, 'Weich auf beiden Füßen landen']] };
    return cache[name] = Object.assign(bauen(def), { tipps: d?.tipps });
  }

  // ---------- Zeichnen ----------
  const SKIN = ['#e0a57c', '#b9774e', '#7d4a2c'], ROT = ['#ff8a3d', '#ff6a13', '#a83f06'], WEISS = ['#ffffff', '#dfe1e8', '#8f929e'], HOSE = ['#3c3d47', '#26272e', '#121216'], SCHUH = ['#ffffff', '#e6e7ec', '#9b9da8'];
  // Kamera: phi dreht um die Figur, einfache Perspektive aus Augenhöhe
  function kamera(w, h, k, mitte, phi = 0, sx = w / 2, boden = h - 42) { const c = Math.cos(phi), s = Math.sin(phi), AUGE = 150, DIST = 700; return p => { const X = p[0] - mitte, z = p[2] || 0, t = z * c - X * s, f = DIST / Math.max(90, DIST - t); return [sx + (X * c + z * s) * f * k, boden - AUGE * k - (p[1] - AUGE) * f * k, f * k, t]; }; }
  function verlauf(x, a, b, r, f) { const w = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; let nx = Math.cos(w), ny = Math.sin(w); if (nx + ny * 1.6 > 0) { nx = -nx; ny = -ny; } const g = x.createLinearGradient(a[0] + nx * r, a[1] + ny * r, a[0] - nx * r, a[1] - ny * r); g.addColorStop(0, f[0]); g.addColorStop(.45, f[1]); g.addColorStop(1, f[2]); return g; }
  function kapsel(x, a, b, ra, rb, f) { const w = Math.atan2(b[1] - a[1], b[0] - a[0]); x.fillStyle = Array.isArray(f) ? verlauf(x, a, b, Math.max(ra, rb), f) : f; x.beginPath(); x.arc(a[0], a[1], ra, w + Math.PI / 2, w - Math.PI / 2); x.arc(b[0], b[1], rb, w - Math.PI / 2, w + Math.PI / 2); x.closePath(); x.fill(); }
  function ball(x, p, r, dreh = 0) {
    x.save(); x.translate(p[0], p[1]); const g = x.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r * 1.02); g.addColorStop(0, '#ffb877'); g.addColorStop(.5, '#ee6512'); g.addColorStop(1, '#7e2a02'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.rotate(dreh - .3); x.strokeStyle = '#1a0b02'; x.lineWidth = Math.max(.8, r * .08); x.beginPath(); x.moveTo(-r, 0); x.lineTo(r, 0); x.moveTo(0, -r); x.lineTo(0, r); x.moveTo(-r * .72, -r * .7); x.quadraticCurveTo(-r * .1, 0, -r * .72, r * .7); x.moveTo(r * .72, -r * .7); x.quadraticCurveTo(r * .1, 0, r * .72, r * .7); x.stroke(); x.restore();
  }
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  function mensch(x, o, P, trikot = ROT, b = null, dreh = 0) {
    const q = i => P(o[i]), T = [], S = mix(o[11], o[12], .5), H = mix(o[23], o[24], .5), K = o[0];
    const K2 = (a, c, ra, rb, f) => { const u = P(a), v = P(c); kapsel(x, u, v, ra * u[2], rb * v[2], f); }, tief = (...l) => l.reduce((s, p) => s + P(p)[3], 0) / l.length;
    // Schatten auf dem Boden
    const hoch = Math.max(0, Math.min(...[29, 30, 31, 32].map(i => o[i][1]))), sp = P([H[0], 0, H[2]]), sr = (34 - Math.min(16, hoch * .16)) * sp[2]; x.fillStyle = `rgba(0,0,0,${.5 - Math.min(.3, hoch / 300)})`; x.beginPath(); x.ellipse(sp[0], sp[1], sr, sr * .2, 0, 0, 7); x.fill();
    const mt = tief(S, H);
    for (const i of [0, 1]) {
      const hi = o[23 + i], kn = o[25 + i], an = o[27 + i], fe = o[29 + i], ze = o[31 + i], sh = o[11 + i], el = o[13 + i], wr = o[15 + i], ha = o[19 + i];
      const seite = Math.sign(P(sh)[3] - P(o[12 - i])[3] || (i ? 1 : -1));
      T.push([tief(hi, kn, an) + seite * 5, () => {
        K2(kn, an, 7, 4.6, SKIN); K2(mix(kn, an, .22), mix(kn, an, .5), 7.4, 6, SKIN); // Wade
        K2(mix(kn, an, .8), an, 5.4, 5.4, SCHUH);
        const u = P(fe), v = P(ze); kapsel(x, [u[0], u[1] + u[2] * 1.5], [v[0], v[1] + v[2] * 1.5], 4.6 * u[2], 3.6 * v[2], trikot === ROT ? '#ff6a13' : '#8f929e'); K2(fe, ze, 5.6, 4.2, SCHUH); K2(an, mix(fe, ze, .35), 5.4, 5, SCHUH);
        K2(mix(hi, kn, .5), kn, 8.6, 7, SKIN); K2(hi, mix(hi, kn, .74), 11.5, 10.5, HOSE);
        const s1 = P(mix(hi, kn, .1)), s2 = P(mix(hi, kn, .76)); x.strokeStyle = trikot[1]; x.lineWidth = 2.2 * s1[2]; x.beginPath(); x.moveTo(s1[0], s1[1]); x.lineTo(s2[0], s2[1]); x.stroke();
      }]);
      T.push([tief(sh, el, wr) + seite * 14, () => { K2(sh, el, 7, 5.4, SKIN); K2(el, wr, 5.6, 3.8, SKIN); K2(mix(el, wr, .1), mix(el, wr, .4), 5.8, 5.2, SKIN); K2(wr, mix(wr, ha, .75), 4.2, 3.8, SKIN); if (i) K2(mix(el, wr, .82), mix(el, wr, .94), 4.7, 4.5, trikot); }]);
    }
    T.push([mt, () => {
      const kopfUnten = mix(S, K, .55); K2(S, kopfUnten, 6.5, 5.6, SKIN);
      const br = mix(S, H, .3), ta = mix(S, H, .68), l = i => mix(S, o[i], .62), u = i => mix(H, o[i], .5);
      K2(u(23), u(24), 11.5, 11.5, HOSE); K2(ta, H, 10.8, 11.8, trikot); K2(mix(S, H, .12), ta, 14.5, 11, trikot); K2(mix(l(11), H, .07), mix(l(12), H, .07), 8.6, 8.6, trikot); K2(br, ta, 14, 11.2, trikot);
      // Rückennummer / Brust: heller Streifen
      const g1 = P(mix(S, H, .5)); x.fillStyle = trikot === ROT ? '#fff' : '#ff6a13'; x.font = `800 ${15 * g1[2]}px -apple-system,Inter,sans-serif`; x.textAlign = 'center'; x.save(); x.translate(g1[0], g1[1]); const a1 = P(S), a2 = P(H); x.rotate(Math.atan2(a2[1] - a1[1], a2[0] - a1[0]) - Math.PI / 2); x.fillText('1', 0, 4 * g1[2]); x.restore(); x.textAlign = 'left';
    }]);
    T.push([tief(K) + .5, () => {
      const dx = o[12][0] - o[11][0], dz = (o[12][2] || 0) - (o[11][2] || 0), n = Math.hypot(dx, dz) || 1, vor = [dz / n, 0, -dx / n], k = P(K), v = P([K[0] + vor[0] * 10, K[1], (K[2] || 0) + vor[2] * 10]), r = k[2], dxs = (v[0] - k[0]) / (10 * r), abw = v[3] < k[3] - 3; // abw: Gesicht zeigt weg
      const g = x.createRadialGradient(k[0] - 4 * r, k[1] - 6 * r, r, k[0], k[1], 13 * r); g.addColorStop(0, SKIN[0]); g.addColorStop(.6, SKIN[1]); g.addColorStop(1, SKIN[2]);
      x.save(); x.beginPath(); x.ellipse(k[0], k[1], 9.6 * r, 12.2 * r, 0, 0, 7); x.fillStyle = g; x.fill(); if (Math.abs(dxs) > .35) { x.beginPath(); x.ellipse(k[0] + dxs * 9.6 * r, k[1] + 1.5 * r, 2.2 * r, 2 * r, 0, 0, 7); x.fill(); }
      x.beginPath(); x.ellipse(k[0], k[1], 9.9 * r, 12.5 * r, 0, 0, 7); x.clip(); x.fillStyle = '#17110e'; if (abw && Math.abs(dxs) < .6) x.fillRect(k[0] - 12 * r, k[1] - 14 * r, 24 * r, 17 * r); else { x.beginPath(); x.ellipse(k[0] - dxs * 5 * r, k[1] - 6 * r, 10.5 * r, 8.5 * r, 0, 0, 7); x.fill(); }
      x.fillStyle = trikot[1]; x.fillRect(k[0] - 12 * r, k[1] - 5.5 * r, 24 * r, 3.4 * r); x.restore();
    }]);
    if (b) T.push([P(b)[3] + (Math.abs(b[2] || 0) < 26 ? 6 : 0), () => { const p = P(b); ball(x, p, 12 * p[2], dreh); }]);
    T.sort((a, c) => a[0] - c[0]).forEach(t => t[1]());
  }
  const raum = (g, a) => !!(root.Szene && root.Szene.bereit && root.Szene.zeichnen(g.x, g.w, g.h, g.d, a));
  const linie = (x, P, l, zu) => { x.beginPath(); l.forEach((p, i) => { const q = P(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); if (zu) x.closePath(); };
  const bogen = (cx, h, r, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const w = a + (b - a) * i / n; return [cx + Math.cos(w) * r, h, Math.sin(w) * r]; });
  function korb(x, P, rim, vorn, wackel = 0) {
    const bx = rim + 38;
    if (!vorn) {
      x.strokeStyle = '#3a3b45'; x.lineCap = 'round'; x.lineWidth = 13 * P([bx + 95, 200, 0])[2]; linie(x, P, [[bx + 95, 0, 0], [bx + 95, 330, 0], [bx + 6, 345, 0]]); x.stroke();
      linie(x, P, [[bx, 290, -90], [bx, 395, -90], [bx, 395, 90], [bx, 290, 90]], 1); x.fillStyle = '#cfe2ff1c'; x.fill(); x.strokeStyle = '#f2f4fa'; x.lineWidth = 3.4 * P([bx, 340, 0])[2]; x.lineJoin = 'round'; x.stroke();
      linie(x, P, [[bx, 305, -30], [bx, 350, -30], [bx, 350, 30], [bx, 305, 30]], 1); x.lineWidth = 2.4 * P([bx, 340, 0])[2]; x.stroke();
      x.strokeStyle = '#c2480a'; x.lineWidth = 5 * P([bx, 305, 0])[2]; linie(x, P, [[bx, RIM, 0], [rim + 23, RIM, 0]]); x.stroke();
    }
    // Ring und Netz: hintere und vordere Hälfte getrennt, damit der Ball dazwischen durchfällt
    const N = 14, mt = P([rim, RIM, 0])[3], pt = (i, k) => { const w = (i / N) * 2 * Math.PI, r = [23, 19, 15.5, 13][k] + wackel * [0, 4, 6, 3][k]; return [rim + Math.cos(w) * r, RIM - k * 14 + wackel * k * 3, Math.sin(w) * r]; };
    x.lineWidth = Math.max(.9, 1.1 * P([rim, 290, 0])[2]); x.strokeStyle = vorn ? '#ffffffd8' : '#ffffff70';
    for (let i = 0; i < N; i++) for (const d of [.5, -.5]) { const l = [0, 1, 2, 3].map(k => pt(i + d * k, k)); if ((P(l[1])[3] >= mt) !== !!vorn) continue; linie(x, P, l); x.stroke(); }
    x.lineCap = 'round'; for (let i = 0; i < 24; i++) { const l = bogen(rim, RIM, 23, i / 12 * Math.PI, (i + 1) / 12 * Math.PI, 2); if ((P(l[1])[3] >= mt - .01) !== !!vorn) continue; const s = P(l[1])[2]; x.strokeStyle = vorn ? '#ff6a13' : '#b8470a'; x.lineWidth = 4.2 * s; linie(x, P, l); x.stroke(); }
  }
  function flaeche(c, hoehe) { const w = c.clientWidth || c.width || 360, h = hoehe, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x, w, h, d }; }
  const hallen = {};
  function halle(g, k) { // Rückwand mit Licht und Zuschauern, einmal berechnet
    const { x, w, h, d } = g, key = w + 'x' + h; if (!hallen[key]) {
      const c = document.createElement('canvas'); c.width = w * d; c.height = h * d; const y = c.getContext('2d'); y.scale(d, d); const yb = h - 42 - 150 * k + 150 * k * .6;
      let l = y.createLinearGradient(0, 0, 0, yb); l.addColorStop(0, '#0a0b12'); l.addColorStop(1, '#1b1c28'); y.fillStyle = l; y.fillRect(0, 0, w, yb);
      let z = 7; const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
      for (let r = 0; r < 7; r++) for (let i = 0; i < w / 9; i++) { const u = zufall(); y.fillStyle = u > .93 ? '#ff6a1330' : u > .5 ? '#ffffff0b' : '#ffffff05'; y.beginPath(); y.arc(i * 9 + (r % 2) * 4.5 + zufall() * 3, yb - 26 - r * 13 + zufall() * 3, 4.6, 0, 7); y.fill(); }
      for (const f of [.18, .5, .82]) { l = y.createRadialGradient(w * f, -10, 2, w * f, -10, h * .62); l.addColorStop(0, '#dfe8ff40'); l.addColorStop(.25, '#aebfff14'); l.addColorStop(1, '#0000'); y.fillStyle = l; y.fillRect(0, 0, w, h); }
      y.fillStyle = '#101119'; y.fillRect(0, yb - 15, w, 15); y.fillStyle = '#ff6a13'; y.fillRect(0, yb - 2, w, 2);
      l = y.createLinearGradient(0, yb, 0, h); l.addColorStop(0, '#5a3219'); l.addColorStop(.4, '#8a4f28'); l.addColorStop(1, '#a9652f'); y.fillStyle = l; y.fillRect(0, yb, w, h - yb);
      l = y.createRadialGradient(w / 2, h - 20, 10, w / 2, h - 20, w * .7); l.addColorStop(0, '#ffd9a540'); l.addColorStop(1, '#00000055'); y.fillStyle = l; y.fillRect(0, yb, w, h - yb); hallen[key] = c;
    } x.drawImage(hallen[key], 0, 0, w, h);
  }
  function feld(x, P, rim) { x.strokeStyle = '#ffffff9c'; x.lineWidth = 2; x.lineJoin = 'round'; for (const l of [[[rim + 160, 0, -245], [rim - 420, 0, -245], [rim - 420, 0, 245], [rim + 160, 0, 245]], bogen(rim - 420, 0, 180, Math.PI / 2, Math.PI * 1.5), bogen(rim, 0, 125, Math.PI / 2, Math.PI * 1.5), [[rim + 160, 0, -700], [rim + 160, 0, 460]]]) { linie(x, P, l); x.stroke(); } }
  function bretter(x, P, mitte) { x.strokeStyle = '#0000001f'; x.lineWidth = 1; const a = Math.floor((mitte - 600) / 60) * 60; for (let m = a; m < mitte + 600; m += 60) { linie(x, P, [[m, 0, -620], [m, 0, 420]]); x.stroke(); } }
  function ring(x, p, r, f, puls = 0) { x.strokeStyle = f; x.lineWidth = 4; x.shadowColor = f; x.shadowBlur = 12; x.beginPath(); x.arc(p[0], p[1], r * (1 + puls * .35), 0, 7); x.stroke(); x.shadowBlur = 0; }

  // o: { phi, hoehe, puls (0..1 oder null), fokus, bild }
  function zeichne(c, cl, i, o = {}) {
    const g = flaeche(c, o.hoehe || Math.min(500, (c.clientWidth || 360) * 1.18)), { x, w, h } = g, nah = cl.stand && cl.frei, k = (h - 42) / (cl.drib ? 258 : nah ? 345 : 424), phi = o.phi || 0, f = cl.fr[i], breit = w / k, cs = Math.cos(phi);
    let m; if (nah) m = cl.drib ? 14 : cl.kiste ? 34 : 14; else if (cl.wurf) m = Math.min(cl.rim + 50 - breit / 2, Math.max(f.hip - 90 + breit / 2, i > cl.iD ? f.ball[0] - breit * .12 : -999)); else if (cl.frei) m = cl.fr[Math.round(cl.tT * FPS)].hip - 40; else m = Math.min(cl.rim + 78 - breit / 2, f.hip + breit * .08);
    if (!nah && !cl.wurf && !cl.frei) m += (Math.min(cl.rim - 30, f.hip + 60) - m) * (1 - cs) * .8;
    const P = kamera(w, h, k, m, phi), frisch = f.ball[0] * .03 + f.t * 4, d3 = raum(g, { k, mitte: m, phi, rim: cl.frei ? null : cl.rim, wackel: wackelt(cl, i), ball: cl.ohneBall ? null : f.ball, dreh: frisch, kiste: cl.kiste, marke: cl.marke ? [cl.marke[0] + 7, cl.marke[1]] : null, figuren: [{ o: f.o, team: o.team || 'orange' }] });
    if (!d3) { halle(g, k); bretter(x, P, m); if (!cl.frei) { feld(x, P, cl.rim); korb(x, P, cl.rim, 0, wackelt(cl, i)); } }
    if (cl.marke && !d3) { const [mx, mh] = [cl.marke[0] + 7, cl.marke[1]]; linie(x, P, [[mx, 0, -110], [mx, 390, -110], [mx, 390, 70], [mx, 0, 70]], 1); x.fillStyle = '#ffffff12'; x.fill(); x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#4be07a'; x.lineWidth = 4; linie(x, P, [[mx, mh, -60], [mx, mh, 60]]); x.stroke(); const q = P([mx, mh + 14, 0]); x.fillStyle = '#4be07a'; x.font = '700 15px -apple-system,Inter,sans-serif'; x.textAlign = 'center'; x.fillText('Marke', Math.min(w - 30, q[0]), q[1]); x.textAlign = 'left'; }
    for (const [n, s] of cl.spuren.entries()) if (f.t >= s.t) { const q = P([s.x, 0, s.z]); x.fillStyle = '#ffffffc0'; x.beginPath(); x.ellipse(q[0], q[1], 13 * q[2], 4 * q[2], 0, 0, 7); x.fill(); if (n) { const v = cl.spuren[n - 1], a = P([v.x, 0, 60]), b = P([s.x, 0, 60]); if (s.x - v.x > 12) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(a[0] + 3, a[1]); x.lineTo(b[0] - 3, b[1]); x.stroke(); x.fillStyle = '#fff'; x.font = '700 14px -apple-system,Inter,sans-serif'; x.textAlign = 'center'; x.fillText(n === 1 ? 'lang' : 'kurz', (a[0] + b[0]) / 2, a[1] + 16); x.textAlign = 'left'; } } }
    if (cl.kiste && !d3) { const Q = [[-34, 24], [-34, 0], [22, 0], [22, 24]]; const v = (a, b, z) => [a, b, z]; linie(x, P, [v(-34, 30, -30), v(24, 30, -30), v(24, 30, 30), v(-34, 30, 30)], 1); x.fillStyle = '#5b5d6b'; x.fill(); linie(x, P, [v(-34, 30, 30), v(24, 30, 30), v(24, 0, 30), v(-34, 0, 30)], 1); x.fillStyle = '#3b3c47'; x.fill(); if (phi > .05) { linie(x, P, [v(-34, 30, -30), v(-34, 30, 30), v(-34, 0, 30), v(-34, 0, -30)], 1); x.fillStyle = '#2b2c35'; x.fill(); } }
    if (!cl.ohneBall && i > cl.tT * FPS) { const a = Math.round(cl.tT * FPS), e = Math.min(i, cl.iD + (cl.wurf ? 60 : 0)), s0 = Math.max(a, e - 30); x.lineCap = x.lineJoin = 'round'; for (const [b, al] of [[9, .16], [4, .5], [1.6, .9]]) { x.strokeStyle = `rgba(255,150,70,${al})`; x.lineWidth = b; x.beginPath(); for (let n = s0; n <= e; n++) { const p = P(cl.fr[n].ball); n > s0 ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } }
    const los = !cl.ohneBall && i > cl.iD, dr = f.ball[0] * .02 + f.t * 3; if (!d3) { if (los) { const p = P(f.ball); ball(x, p, 12 * p[2], dr); }
    if (los && !cl.frei) korb(x, P, cl.rim, 1, wackelt(cl, i)); mensch(x, f.o, P, ROT, cl.ohneBall || los ? null : f.ball, dr); if (!los && !cl.frei) korb(x, P, cl.rim, 1, 0); }
    if (o.puls != null && o.fokus != null) { const p = P(f.o[o.fokus]); ring(x, p, 17 * p[2] + 2, '#4be07a', 1 - o.puls); }
  }
  // Startseite: Figur auf der Höhe, die deine Hand wirklich erreicht
  function held(c, o) {
    const wurf = o.mode === 'wurf', cl = clip(wurf ? 'wurf' : 'Einhändig'), g = flaeche(c, o.hoehe), { x, w, h } = g, k = (h - 42) / (wurf ? 385 : 418), phi = o.phi ?? (wurf ? .3 : .38);
    const f = cl.fr[wurf ? cl.iD : Math.round((cl.tT + cl.T * (o.hand ? .4 : .5)) * FPS)], dh = o.hand ? Math.max(-55, o.hand - f.o[20][1] - 9) + Math.sin(o.t * 1.6) * 1.5 : 0, rx = wurf ? cl.fr[0].hip + 235 : cl.rim, m = wurf ? cl.fr[0].hip + 105 : cl.rim - 62;
    const P = kamera(w, h, k, m, phi), v = p => [p[0], p[1] + dh, p[2]], q = {}; for (const n in f.o) q[n] = v(f.o[n]); if (!raum(g, { k, mitte: m, phi, rim: rx, ball: v(f.ball), dreh: .4, figuren: [{ o: q, team: 'orange' }] })) { halle(g, k); bretter(x, P, m); feld(x, P, rx); korb(x, P, rx, 0, 0); mensch(x, q, P, ROT, v(f.ball), 0); korb(x, P, rx, 1, 0); }
    if (o.hand && o.hand < RIM + 15) { const hx = q[20][0], a = P([hx, o.hand, q[20][2]]), b = P([hx, RIM + 15, q[20][2]]), X = a[0] - 34 * k; x.strokeStyle = '#4be07a'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, a[1]); x.lineTo(X, b[1]); x.moveTo(X - 6, a[1]); x.lineTo(X + 6, a[1]); x.moveTo(X - 6, b[1]); x.lineTo(X + 6, b[1]); x.stroke(); x.fillStyle = '#4be07a'; x.font = '800 17px -apple-system,Inter,sans-serif'; x.textAlign = 'right'; x.fillText('+' + Math.round(RIM + 15 - o.hand) + ' cm', X - 12, (a[1] + b[1]) / 2 + 6); x.textAlign = 'left'; }
  }
  const wackelt = (cl, i) => { const s = (i - cl.iD) / FPS - (cl.wurf ? .95 : 0); return cl.ohneBall || s < 0 || s > .6 ? 0 : Math.sin(s * 22) * Math.exp(-s * 6) * .9; };
  // Abspielplan: [Bild, Hinweisnummer, Puls]. An jedem wichtigen Punkt steht das Video kurz still.
  function plan(cl) {
    const out = []; let t = 0, n = 0; const T = cl.fr[cl.fr.length - 1].t;
    while (t < T) {
      const b = Math.min(cl.fr.length - 1, Math.round(t * FPS)); while (n < cl.caps.length && cl.fr[b].t >= cl.caps[n][0] - 1e-6) { const f = cl.caps[n][2]; n++; if (f != null) for (let k = 0; k < 20; k++) out.push([b, n - 1, k / 20]); }
      out.push([b, Math.max(0, n - 1), null]); t += (cl.drib ? .55 : t < cl.tT ? .5 : t < cl.e ? .25 : .7) / 30;
    }
    if (cl.drib) return out;
    for (let i = 0; i < 24; i++) out.push([cl.fr.length - 1, cl.caps.length - 1, null]); return out;
  }
  const text = (cl, i) => { let s = ''; for (const [t, v] of cl.caps) if (cl.fr[i].t >= t - 1e-6) s = v; return s; };
  const UEBUNG = { tempo: 'langkurz', schritt: 'langkurz', richtung: 'ein', kontakt: 'drop', knie: 'cmj', streckung: 'cmj', arme: 'cmj', strecke: 'wand', timing: 'wand' };

  // ---------- Korrektur aus der eigenen Aufnahme ----------
  const GELENK = { dhoehe: [15, 16], dtempo: [15, 16], drhyth: [15, 16], dstand: [25, 26], dkopf: [0], tempo: [23, 24], schritt: [27, 28], richtung: [23, 24], kontakt: [31, 32], knie: [25, 26], streckung: [25, 26, 23, 24], arme: [15, 16], strecke: [13, 14], timing: [19, 20], beuge: [13, 14], streck: [13, 14], arm: [15, 16], lehne: [11, 12], nach: [19, 20], sync: [15, 16] };
  const eigenSpeicher = {};
  function eigen(e) {
    if (eigenSpeicher[e.id]) return eigenSpeicher[e.id];
    const tief = k => (k === 0 ? 0 : k < 23 ? 15 : 8), eig = e.seq.map(s => { const u = root.Analyse.unpack(s); return { t: u.t, o: Object.fromEntries(Object.entries(u.p).map(([k, v]) => [k, [v[0], v[1], (+k % 2 ? -1 : 1) * tief(+k)]])) }; });
    // Blick immer nach rechts, damit beide Figuren vergleichbar sind
    const zehen = eig.reduce((s, f) => s + f.o[31][0] + f.o[32][0] - f.o[29][0] - f.o[30][0], 0); if (zehen < 0) eig.forEach(f => { for (const k in f.o) { f.o[k][0] *= -1; f.o[k][2] *= -1; } });
    return eigenSpeicher[e.id] = eig;
  }
  function schild(x, t, cx, f) { x.font = '700 16px -apple-system,Inter,sans-serif'; x.textAlign = 'center'; const b = x.measureText(t).width + 26; x.fillStyle = f; x.beginPath(); x.roundRect(cx - b / 2, 12, b, 32, 16); x.fill(); x.fillStyle = '#000'; x.fillText(t, cx, 33); x.textAlign = 'left'; }
  // Eine oder zwei eigene Aufnahmen in der Halle zeigen
  function buehne(c, liste, t, wurf, phi = 0) {
    const g = flaeche(c, Math.min(500, (c.clientWidth || 360) * 1.1)), { x, w, h } = g, k = (h - 42) / (wurf ? 285 : 395), Q = liste.map(e => beiZeit(eigen(e), t)), X = i => liste.length > 1 ? w * (i ? .73 : .27) : w / 2, d3 = raum(g, { k, mitte: 0, phi: 0, figuren: Q.map((q, i) => ({ o: q.o, team: i ? 'orange' : 'weiss', dx: (X(i) - w / 2) / k - (q.o[23][0] + q.o[24][0]) / 2 })) }); if (!d3) halle(g, k);
    if (!wurf) { const y = h - 42 - RIM * k; x.strokeStyle = '#ffffff80'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); x.fillStyle = '#fff'; x.font = '600 13px -apple-system,Inter,sans-serif'; x.fillText('Ringhöhe', 10, y - 6); }
    liste.forEach((e, i) => { const q = Q[i], cx = X(i); if (!d3) mensch(x, q.o, kamera(w, h, k, (q.o[23][0] + q.o[24][0]) / 2, phi, cx), i ? ROT : WEISS); if (e.name) schild(x, e.name, cx, i ? '#ff6a13' : '#f2f2f5'); });
  }
  function korrektur(e, m) {
    const eig = eigen(e);
    const dr = e.mode === 'drib', cl = clip(dr ? 'Tiefes Dribbeln' : e.mode === 'wurf' ? 'wurf' : /beidbeinig/.test(e.art || '') ? 'zwei' : 'ein'), soll = cl.fr.map(f => ({ t: f.t - (dr ? 1.3 : cl.t0), o: f.o, ball: cl.wurf || dr ? f.ball : null }));
    const A = root.Analyse.angle, tE = m.t - e.t0abs, S = [e.mode === 'wurf' ? (e.hand === 'links' ? 0 : 1) : 0];
    const w = (o, a, b, c, s) => A(o[a + s], o[b + s], o[c + s]), min = (F, g, a, b) => { let r = F[0], v = 1e9; for (const f of F) if (f.t >= a && f.t <= b) { const q = g(f.o); if (q < v) { v = q; r = f; } } return r.t; };
    const hand = cl.wurf ? 1 : 1, bein = cl.wurf ? 1 : 0;
    const tS = { knie: () => cl.wurf ? min(soll, o => w(o, 23, 25, 27, bein), -.8, 0) : min(soll, o => w(o, 23, 25, 27, 0), -.21, 0), beuge: () => min(soll, o => w(o, 11, 13, 15, hand), -.35, 0), strecke: () => min(soll, o => -o[20][1], 0, .6), timing: () => min(soll, o => -o[20][1], 0, .6), schritt: () => cl.wurf ? 0 : -.5, tempo: () => -.4, kontakt: () => -.19, arme: () => -.12, nach: () => .3 }[m.id]?.() ?? 0;
    // Gelenk der Seite nehmen, die in dem Moment am auffälligsten ist
    const punkt = (F, t) => { const f = F.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), g = GELENK[m.id] || [23, 24]; if (m.id === 'knie' && !cl.wurf) { const b = w(f.o, 23, 25, 27, 0), c = w(f.o, 23, 25, 27, 1), tief = i => f.o[27 + i][1]; return [tief(0) < tief(1) - 4 ? 25 : tief(1) < tief(0) - 4 ? 26 : b < c ? 25 : 26]; } if (['strecke', 'timing'].includes(m.id)) return [f.o[19][1] > f.o[20][1] ? g[0] : g[1]]; if (cl.wurf && g.length === 2 && ['beuge', 'streck', 'arm', 'nach', 'sync'].includes(m.id)) return [g[F === eig ? S[0] : 1]]; return g; };
    return { m, eig, soll, tE, tS, pE: punkt(eig, tE), pS: punkt(soll, tS), wurf: cl.wurf || dr, dr, dauer: 15 };
  }
  const beiZeit = (F, t) => { let lo = 0, hi = F.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; F[q].t < t ? lo = q + 1 : hi = q; } const b = F[lo], a = F[Math.max(0, lo - 1)], d = b.t - a.t, s = d > 0 ? Math.max(0, Math.min(1, (t - a.t) / d)) : 0, o = {}; for (const k in b.o) o[k] = a.o[k].map((v, i) => v + (b.o[k][i] - v) * s); return { o, ball: b.ball && a.ball ? a.ball.map((v, i) => v + (b.ball[i] - v) * s) : null }; };
  // Ablauf: 0–4,5 s dein Fehler, 4,5–9 s richtig, danach beide zusammen
  function zeichneKorrektur(c, K, s, wert, ziel) {
    const g = flaeche(c, Math.min(500, (c.clientWidth || 360) * 1.18)), { x, w, h } = g, y0 = h - 42, k = (h - 42) / (K.wurf ? 300 : 400); let leer = 1;
    const strich = () => { if (K.wurf) return; const y = y0 - RIM * k; x.strokeStyle = '#ffffff66'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); }
    let sammeln = null; const einer = (F, t, cx, f, halt, p, r) => { const q = beiZeit(F, t), hx = (q.o[23][0] + q.o[24][0]) / 2, P = kamera(w, h, k, hx, 0, cx), bl = F === K.soll && (K.dr || t <= .02) ? q.ball : null, team = f === ROT ? 'orange' : 'weiss', dx = (cx - w / 2) / k - hx; if (sammeln) { sammeln.push({ o: q.o, team, dx, ball: bl && bl.map((v, i) => i ? v : v + dx) }); return; } if (root.Szene?.bereit) { if (leer) { raum(g, { k, mitte: 0, phi: 0, figuren: [{ o: q.o, team, dx }], ball: bl && bl.map((v, i) => i ? v : v + dx) }); strich(); leer = 0; } } else { if (leer) { halle(g, k); strich(); leer = 0; } } if (!root.Szene?.bereit) mensch(x, q.o, P, f, F === K.soll && t <= .02 ? q.ball : null); if (halt) p.forEach(i => ring(x, P(q.o[i]), 19 * k + 3, r, Math.max(0, 1 - ((s % 4.5) - 2) * 2.5))); };
    const teil = (F, z, t0) => { const a = Math.max(F[0].t, Math.min(-.75, z - .5)); return t0 < 2 ? a + (z - a) * (t0 / 2) : t0 < 3.6 ? z : Math.min(F[F.length - 1].t, z + (t0 - 3.6) * .5); };
    if (s < 4.5) { einer(K.eig, teil(K.eig, K.tE, s), w / 2, WEISS, s >= 2 && s < 3.6, K.pE, '#ff4b3e'); schild(x, 'Das machst du', w / 2, '#ff7a66'); return s < 2 ? K.m.tip[0] : K.m.name + ': ' + wert; }
    if (s < 9) { const q = s - 4.5; einer(K.soll, teil(K.soll, K.tS, q), w / 2, ROT, q >= 2 && q < 3.6, K.pS, '#4be07a'); schild(x, 'So ist es richtig', w / 2, '#4be07a'); return q < 2 ? K.m.tip[1] : 'Ziel: ' + ziel; }
    const q = ((s - 9) % 3) / 3, d = q < .85 ? q / .85 : 1, t = -.75 + d * 1.25; if (root.Szene?.bereit) sammeln = []; einer(K.eig, Math.max(K.eig[0].t, t), w * .27, WEISS); einer(K.soll, Math.max(K.soll[0].t, t), w * .73, ROT); if (sammeln) { raum(g, { k, mitte: 0, phi: 0, figuren: sammeln, ball: sammeln.map(q => q.ball).find(Boolean) }); strich(); } schild(x, 'Du', w * .27, '#f2f2f5'); schild(x, 'Ziel', w * .73, '#ff6a13'); return 'Übung: ' + K.m.tip[2];
  }
  root.Lernen = { DUNKS, DRIB, UEBUNG, clip, zeichne, plan, text, korrektur, zeichneKorrektur, buehne, held };
})(typeof window === 'undefined' ? globalThis : window);
