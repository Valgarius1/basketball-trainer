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
  // ---------- Echte Bewegungen (Motion Capture, CMU Graphics Lab) ----------
  let basis = null; const PKT = [0, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
  function einlesen(buf) { const n = new DataView(buf).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), d = new Int16Array(buf.slice(4 + n)); let p = 0; basis = {}; for (const k in kopf) { const [N, a, b] = kopf[k], fr = []; for (let i = 0; i < N; i++) { const o = {}; for (const q of PKT) { o[q] = [d[p] / 20, d[p + 1] / 20, d[p + 2] / 20]; p += 3; } fr.push(o); } basis[k] = { fr, a, b }; } }
  const huefte = o => [0, 1, 2].map(i => (o[23][i] + o[24][i]) / 2), plus = (a, b) => a.map((v, i) => v + b[i]), minus = (a, b) => a.map((v, i) => v - b[i]), mal = (a, f) => a.map(v => v * f), skal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, misch = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rel = o => { const h = huefte(o), q = {}; for (const k of PKT) q[k] = minus(o[k], h); return q; }, abs = (q, h) => { const o = {}; for (const k in q) o[k] = plus(q[k], h); return o; }, mischO = (a, b, f) => { if (f <= 0) return a; if (f >= 1) return b; const o = {}; for (const k in a) o[k] = b[k] ? misch(a[k], b[k], f) : a[k]; return o; };
  const drehO = (q, w) => { if (!w) return q; const c = Math.cos(w * D), n = Math.sin(w * D), o = {}; for (const k in q) { const [x, y, z] = q[k]; o[k] = [x * c - z * n, y, z * c + x * n]; } return o; };
  // Zwei-Gelenk-Kette: Mitte so legen, dass das Ende am Ziel ist
  function kette(a, z, l1, l2, pol) { let d = minus(z, a), L = Math.hypot(...d); const m = (l1 + l2) * .995; if (L > m) { d = mal(d, m / L); L = m; z = plus(a, d); } const u = norm(d); let p = minus(pol, mal(u, skal(pol, u))); p = norm(p); const c = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); return [plus(plus(a, mal(u, l1 * c)), mal(p, l1 * Math.sqrt(1 - c * c))), z]; }
  function arm(o, i, hand, richt, pol) { const [e, w] = kette(o[11 + i], hand, L.arm, L.unter, pol || [-.7, -.6, i ? .5 : -.5]); o[13 + i] = e; o[15 + i] = w; o[19 + i] = plus(w, mal(norm(richt), L.hand)); }
  // Beide Hände am Ball: rechts von hinten unten, links seitlich
  function halten(o, b, f) { const v = {}; for (const k of [13, 14, 15, 16, 19, 20]) v[k] = o[k]; arm(o, 1, plus(b, [-11, -4, 12]), [.8, .35, -.35]); arm(o, 0, plus(b, [-9, -1, -13]), [.85, .2, .35]); if (f < 1) for (const k in v) o[k] = misch(v[k], o[k], f); }
  function einarm(o, b, f, i = 1) { const v = {}; for (const k of [13 + i, 15 + i, 19 + i]) v[k] = o[k]; arm(o, i, plus(b, [-9, 12, i ? 3 : -3]), [.85, -.5, 0]); if (f < 1) for (const k in v) o[k] = misch(v[k], o[k], f); }
  const flug = (p, q, s, t) => { const v = (q[1] - p[1]) / t + G * t / 2, z = s * t; return [p[0] + (q[0] - p[0]) * s, p[1] + v * z - G * z * z / 2, p[2] + (q[2] - p[2]) * s]; }; // freier Wurf p nach q in t Sekunden
  const spur = (K, t) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const [a, p] = K[i], [b, q] = K[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))), m = k => k <= 0 || k >= K.length - 1 ? [0, 0, 0] : mal(minus(K[k + 1][1], K[k - 1][1]), 1 / (K[k + 1][0] - K[k - 1][0])), d = b - a, u2 = u * u, u3 = u2 * u, A = m(i), B = m(i + 1); return p.map((v, n) => v * (2 * u3 - 3 * u2 + 1) + d * A[n] * (u3 - 2 * u2 + u) + q[n] * (3 * u2 - 2 * u3) + d * B[n] * (u3 - u2)); };

  function sprungEcht(def, zwei) {
    const Q = basis[zwei ? 'lauf2' : 'lauf1'], st = zwei ? 44 : 0, a = Q.a - st, tT = a / FPS, src = Q.fr.slice(st), nM = Q.b - Q.a, alt = def.lauf[def.lauf.length - 1], uD = def.tD ?? .5, ball = !def.H;
    const yawE = def.air.reduce((y, [, k]) => k.yaw ?? y, 0), LQ = basis.lauf1, lan = LQ.fr.slice(LQ.b), h0 = huefte(src[a]), hL = huefte(lan[0]), v0 = Math.min(zwei ? 175 : 235, (h0[0] - huefte(src[a - 5])[0]) * FPS / 5);
    const run = H => {
      const dh = h0[1] - hL[1], vy = Math.sqrt(2 * G * H), T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, dh))) / G, N = Math.round(T * FPS), keys = [[0, { ...def.lauf.reduce((o, [, k]) => ({ ...o, ...k }), {}), ...(ball ? { aR: 92, eR: 82, aL: 92, eL: 82, b: .5 } : {}), yaw: 0 }], ...def.air]; void alt;
      keys._ = {}; for (const n in BASE) { const K = keys.filter(([, k]) => typeof k[n] === 'number').map(([t, k]) => [t, k[n]]); if (!K.length || K[0][0] > 0) K.unshift([0, BASE[n]]); keys._[n] = K; }
      const fr = []; for (let i = 0; i <= a; i++) fr.push({ o: src[i], b: .5 });
      let x = h0[0]; for (let i = 1; i <= N; i++) { const u = i / N, s = i / FPS; x += v0 / FPS * (u > uD ? (ball ? .16 : .5) : 1 - .35 * u); const q = kurve(keys, u), fk = rel(figur(q)), m0 = u > .5 ? rel(LQ.fr[Math.min(LQ.b, LQ.a + Math.round(u * (LQ.b - LQ.a)))]) : rel(src[a + Math.round(u * nM)]), wF = weich(0, .2, u) * (1 - weich(.8, 1, u)), o = mischO(drehO(m0, u > .5 ? yawE : 0), fk, wF); if (u > .7) for (const k of [13, 14, 15, 16, 19, 20]) o[k] = misch(o[k], fk[k], 1 - weich(.9, 1.3, u)); fr.push({ o: abs(o, [x, h0[1] + vy * s - G * s * s / 2, h0[2] * (1 - u)]), b: Math.max(0, Math.min(1, q.b)), u }); }
      const letzte = rel(fr[fr.length - 1].o), ab = huefte(fr[fr.length - 1].o); for (let i = 1; i < 60 && i < lan.length; i++) { const p = lan[i], h = huefte(p), o = drehO(rel(p), yawE); for (const k of [13, 14, 15, 16, 19, 20]) o[k] = misch(letzte[k], o[k], weich(0, 26, i)); fr.push({ o: abs(o, [ab[0] + (h[0] - hL[0]) * .45, h[1] + (ab[1] - hL[1]) * Math.max(0, 1 - i / 8), h[2] - hL[2]]), b: 0 }); }
      const iD = Math.round(a + uD * N); return { fr, T, tT, e: tT + T, iD, a, N };
    };
    const ballLage = c => { // Ball: aufnehmen, an die Hüfte ziehen, vor dem Körper hochreißen
      const f = c.fr, L0 = i => huefte(f[i].o), an = (i, p) => plus(L0(i), p), n0 = 0;
      const S = zwei ? [[c.a - 26, [30, 6, 20]], [c.a - 18, [22, 12, 24]], [c.a - 9, [34, 26, 8]], [c.a, [33, 52, 3]]] : [[c.a - 41, [36, -2, 18]], [c.a - 31, [20, 12, 26]], [c.a - 20, [32, 20, 6]], [c.a - 10, [26, 26, -10]], [c.a, [33, 54, 3]]], K = S.map(([i, p]) => [i, p]), f0 = K[0][0]; void n0;
      for (let i = 0; i < f.length; i++) { const q = f[i];
        if (i < f0) { if (zwei) { const lo = c.a - 48, bo = c.a - 37; if (i <= lo) { const p = an(i, spur([[0, [40, -4, 26]], [lo - 14, [42, 4, 27]], [lo, [44, -30, 30]]], i)); q.ball = p; q.o = { ...q.o }; einarm(q.o, p, 1); } else { const p = an(lo, [44, -30, 30]), m = [an(bo, [46, 0, 28])[0], 12, 26], z = an(f0, K[0][1]); q.ball = i < bo ? flug(p, m, (i - lo) / (bo - lo), (bo - lo) / FPS) : flug(m, z, (i - bo) / (f0 - bo), (f0 - bo) / FPS); if (i > f0 - 6) { q.o = { ...q.o }; halten(q.o, q.ball, weich(f0 - 6, f0, i) * .9); } } }
          else { const z = an(f0, K[0][1]), m = [z[0] - 34, 12, 22]; q.ball = flug(m, z, i / f0, f0 / FPS); q.o = { ...q.o }; halten(q.o, plus(q.ball, [0, 0, 0]), weich(f0 - 7, f0, i)); } }
        else if (i <= c.a) { q.ball = an(i, spur(K, i)); q.o = { ...q.o }; halten(q.o, q.ball, 1); }
        else if (i <= c.iD) { const w = weich(0, .2, q.u), z = handBall(q.o, q.b), g = an(i, [33, 54, 3]); if (w < 1) { const p = misch(g, z, w); q.o = { ...q.o }; const v = {}; for (const k of [13, 14, 15, 16, 19, 20]) v[k] = q.o[k]; halten(q.o, p, 1); for (const k in v) q.o[k] = misch(q.o[k], v[k], w); q.ball = misch(p, handBall(q.o, q.b), w); } else q.ball = z; }
      } };
    let c; if (def.H) c = run(def.H); else { let lo = 20, hi = 170; for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2; c = run(m); if (handBall(c.fr[c.iD].o, c.fr[c.iD].b)[1] < RIM + 13) lo = m; else hi = m; } c.H = hi; }
    if (ball) ballLage(c); c.fr.forEach((f, i) => { f.t = i / FPS; f.hip = huefte(f.o)[0]; f.ball ||= [0, 0, 0]; });
    c.ohneBall = !ball; c.wurf = false; c.frei = !!def.frei; c.kiste = false; c.marke = null; c.t0 = tT; c.rim = c.ohneBall ? c.fr[c.iD].o[20][0] + 24 : c.fr[c.iD].ball[0];
    if (ball) { const B = c.fr[c.iD].ball; for (let i = c.iD + 1; i < c.fr.length; i++) { const s = (i - c.iD) / FPS; let h = B[1] - 330 * s - G / 2 * s * s; if (h < 12) { const t0 = (-330 + Math.sqrt(330 * 330 + 2 * G * (B[1] - 12))) / G, r = s - t0; h = Math.max(12, 12 + 330 * r - G / 2 * r * r); } const w = Math.max(0, s - .22); c.fr[i].ball = [c.rim + 95 * w, h, B[2] * Math.max(0, 1 - s * 8) - 70 * w]; } }
    // Fußspuren: die letzten drei Bodenkontakte
    const ko = []; for (const f of [0, 1]) { let b = -1; for (let i = 0; i <= a; i++) { const o = c.fr[i].o, y = Math.min(o[29 + f][1], o[31 + f][1]) < 3.2, v = i ? Math.abs(o[27 + f][0] - c.fr[i - 1].o[27 + f][0]) * FPS < 210 : false; if (y && v) { if (b < 0) b = i; } else { if (b >= 0 && i - b > 2) ko.push([b, f]); b = -1; } } if (b >= 0) ko.push([b, f]); }
    c.spuren = def.spuren ? ko.sort((p, q) => p[0] - q[0]).slice(-3).map(([i, f]) => { const o = c.fr[Math.min(a, i + 3)].o; return { t: i / FPS, x: (o[29 + f][0] + o[31 + f][0]) / 2, z: o[31 + f][2] }; }) : [];
    const T0 = alt[0]; c.caps = def.caps.map(([k, v, t, j]) => [k === 'g' ? tT * Math.min(1, v / T0) : tT + v * c.T, t, j]).sort((p, q) => p[0] - q[0]); return c;
  }
  // Sprünge aus dem Stand: echte Hocke und echter Absprung
  function standEcht(def, art) {
    const Q = basis.hocke; let F = [];
    if (art === 'drop') { // Stufe, fallen lassen, kurz landen, sofort hoch
      const steh = rel(Q.fr[172]), fall = rel(Q.fr[113]), y0 = huefte(Q.fr[172])[1] + 30, n1 = 16, nF = 17, yL = huefte(Q.fr[118])[1];
      for (let i = 0; i < n1 + nF; i++) { const f = weich(4, n1 + 10, i), s = Math.max(0, i - n1 + 1) / FPS, h = [-6 + 56 * weich(0, n1 + nF, i), Math.max(yL, y0 - 3 * weich(4, n1, i) - G / 2 * s * s * 1.05), 0], o = mischO(steh, fall, f), knieVor = Math.sin(Math.PI * weich(2, n1 + 8, i)); o[26] = plus(o[26], [14 * knieVor, 10 * knieVor, 0]); for (const k of [28, 30, 32]) o[k] = plus(o[k], [16 * knieVor, 6 * knieVor, 0]); F.push(abs(o, h)); }
      const land = [118, 119, 121, 123, 125]; for (const [n, i] of land.entries()) { const o = Q.fr[i], h = huefte(o); F.push(abs(rel(o), [50, h[1], 0])); void n; }
      const vor = F.length; for (let i = 74; i < Q.fr.length; i++) { const o = rel(Q.fr[i]), f = Math.min(1, (i - 73) / 6), h = huefte(Q.fr[i]), l = F[vor - 1]; F.push(abs(mischO(rel(l), o, weich(0, 1, f)), [50, huefte(l)[1] + (h[1] - huefte(l)[1]) * weich(0, 1, f), 0])); }
      var a = vor + Q.a - 74, b = vor + Q.b - 74;
    } else { F = Q.fr.slice(20).map(o => o); a = Q.a - 20; b = Q.b - 20; }
    const N = b - a, hoch = (o, i, f, w) => { if (f <= 0) return; const v = {}; for (const k of [13 + i, 15 + i, 19 + i]) v[k] = o[k]; const s = o[11 + i]; arm(o, i, plus(s, w), [.1, 1, 0], [.3, -.2, i ? 1 : -1]); for (const k in v) o[k] = misch(v[k], o[k], f); };
    const fr = F.map((o, i) => { o = { ...o }; const u = (i - a) / N, f = weich(-.12, .3, u) * (1 - weich(.72, 1.05, u)), sh = 9 * f; o[11] = plus(o[11], [0, sh, 0]); o[12] = plus(o[12], [0, sh, 0]); hoch(o, 1, f, [4, 64.5, 1]); hoch(o, 0, f, art === 'wand' ? [34, 30, -8] : [4, 64.5, -1]); return { t: i / FPS, o, hip: huefte(o)[0], ball: [0, 0, 0] }; });
    const tT = a / FPS, T = N / FPS, iD = Math.round(a + N * .5), T0 = def.lauf[def.lauf.length - 1][0]; return { fr, T, tT, e: tT + T, iD, ohneBall: true, frei: true, kiste: art === 'drop', marke: art === 'wand' ? plus(fr[iD].o[20], [3, 0, 0]) : null, spuren: [], rim: 0, wurf: false, t0: tT, caps: def.caps.map(([k, v, t, j]) => [k === 'g' ? tT * v / T0 : tT + v * T, t, j]) };
  }
  // Sprungwurf aus dem Dribbling
  function wurfEcht(def) {
    const Q = basis.wurf, st = 30, F = Q.fr.slice(st, 156).map(o => ({ ...o })), a = Q.a - st, b = Q.b - st, iR = 110 - st, auf = 73 - st, los = 47 - st, bo = 60 - st, mitte = o => plus(misch(misch(o[15], o[19], .75), misch(o[16], o[20], .75), .6), [2, 6, 0]);
    const x0 = huefte(F[0])[0]; F.forEach(o => { for (const k in o) o[k] = [o[k][0] - x0, o[k][1], o[k][2]]; }); const hR = o => plus(misch(o[16], o[20], .8), [3, -11, 0]), B = [];
    const p1 = hR(F[los]), z1 = mitte(F[auf]), m1 = [(p1[0] + z1[0]) / 2, 12, (p1[2] + z1[2]) / 2];
    for (let i = 0; i < F.length; i++) B.push(i <= los ? hR(F[i]) : i < bo ? flug(p1, m1, (i - los) / (bo - los), (bo - los) / FPS) : i < auf ? flug(m1, z1, (i - bo) / (auf - bo), (auf - bo) / FPS) : i <= iR ? misch(mitte(F[i]), plus(misch(F[i][16], F[i][20], .85), [6, 9, -2]), weich(auf + 14, iR - 4, i)) : null);
    const P = B[iR], rim = P[0] + 330, tf = .95, vy = (RIM + 4 - P[1]) / tf + G * tf / 2; for (let i = iR + 1; i < F.length; i++) { const s = (i - iR) / FPS; B[i] = s < tf ? [P[0] + 330 * s / tf, P[1] + vy * s - G / 2 * s * s, P[2] * (1 - s / tf)] : [rim, Math.max(12, RIM + 4 - 300 * (s - tf)), 0]; }
    while (F.length < iR + 82) { const i = F.length, s = (i - iR) / FPS; F.push(F[F.length - 1]); B.push(s < tf ? [P[0] + 330 * s / tf, P[1] + vy * s - G / 2 * s * s, P[2] * (1 - s / tf)] : [rim, RIM + 4 - 300 * (s - tf), 0]); }
    const fr = F.map((o, i) => ({ t: i / FPS, o, ball: B[i], hip: huefte(o)[0] })), tT = a / FPS, T = (b - a) / FPS; return { fr, T, tT, e: tT + T, iD: iR, ohneBall: false, frei: false, kiste: false, marke: null, spuren: [], rim, wurf: true, t0: iR / FPS, caps: [[0, 'Ball sichern, Füße schulterbreit', 27], [(auf + 4) / FPS, 'Aus den Knien starten', 26], [(auf + 15) / FPS, 'Ellenbogen etwa im rechten Winkel unter dem Ball', 14], [(iR - 6) / FPS, 'Arm steil nach oben durchstrecken', 14], [(iR + 7) / FPS, 'Handgelenk klappt nach, Hand oben lassen', 20]] };
  }

  // ---------- Dribbeln: Ball mit echter Physik, Hände folgen ihm, Füße stehen fest ----------
  const R1 = { M: [30, 48, 30], P: [25, 66, 33], R: [31, 45, 29], F: [36, 12, 29] };
  const DRIB = {
    'Tiefes Dribbeln': { n: 6, takt: .44, hand: () => 1, ort: () => R1, hh: 78, fx: [5, -5], fz: 31, lean: 30, einer: 1, caps: ['Breit und tief stehen, Brust leicht nach vorne', 'Ball neben dem Fuß, nie höher als das Knie', 'Mit den Fingern drücken, nicht mit der Handfläche schlagen', 'Kopf hoch: Augen zum Korb, nicht zum Ball'], fokus: [25, 20, 20, 0], tipps: ['3 × 30 Sekunden pro Hand.', 'Die schwache Hand bekommt immer einen Satz mehr.'] },
    'Crossover': { n: 4, takt: .62, hand: i => (i + 1) % 2, ort: s => ({ M: [27, 47, 31 * s], P: [16, 70, 44 * s], R: [30, 50, 24 * s], F: [38, 12, 0] }), hh: 80, fx: [4, -4], fz: 33, lean: 28, caps: ['Ball außen sichern', 'Tief und schnell vor dem Körper rüberziehen', 'Andere Hand wartet schon unten', 'Mit der Schulter antäuschen, dann explodieren'], fokus: [20, 20, 19, 12], tipps: ['Der Ball kreuzt auf Schienbeinhöhe, sonst wird er geklaut.', '3 × 20 Wechsel, erst sauber, dann schnell.'] },
    'Durch die Beine dribbeln': { n: 4, takt: .7, hand: i => (i + 1) % 2, ort: s => s > 0 ? { M: [-2, 52, 30], P: [2, 74, 40], R: [8, 55, 28], F: [2, 12, 0] } : { M: [10, 52, -30], P: [12, 74, -40], R: [6, 55, -28], F: [2, 12, 0] }, hh: 84, fx: [36, -34], fz: 15, lean: 24, caps: ['Schrittstellung, Gewicht auf beiden Beinen', 'Ball steil zwischen die Füße drücken', 'Andere Hand nimmt ihn sofort an', 'Tief bleiben, Kopf oben'], fokus: [27, 20, 19, 0], tipps: ['Der Ball prallt genau unter dir auf, nicht davor.', 'Erst einzelne Wechsel mit Stopp, dann ohne Pause.'] },
    'Hinter dem Rücken': { n: 4, takt: .78, hand: i => (i + 1) % 2, ort: s => ({ M: [-14, 60, 32 * s], P: [10, 80, 42 * s], R: [-24, 64, 22 * s], F: [-30, 12, -4 * s] }), hh: 87, fx: [6, -8], fz: 27, lean: 17, caps: ['Ball seitlich nach hinten führen', 'Hinter dem Körper rüberdrücken', 'Andere Hand nimmt ihn neben der Hüfte an', 'Oberkörper aufrecht, Blick nach vorne'], fokus: [20, 20, 19, 0], tipps: ['Hand wischt am unteren Rücken entlang.', 'Langsam im Stand anfangen, dann aus dem Gehen.'] }
  };
  function dribbeln(def) {
    const T = def.takt, ges = def.n * T, tc = T * .44, tf = T - tc, t1 = tf * .45, t2 = tf - t1, N = Math.round(ges * FPS), k = i => ((i % def.n) + def.n) % def.n, C = Array.from({ length: def.n }, (_, i) => { const h = def.hand(i), o = def.ort(h ? 1 : -1); return { h, ...o, t: i * T }; });
    // Geschwindigkeit bei Annahme und Loslassen kommt aus dem freien Flug
    C.forEach((c, i) => { const v = C[k(i - 1)], n = C[k(i + 1)], f0 = v.F, vu = (c.M[1] - 12) / t2 - G * t2 / 2, vd = (12 - c.R[1]) / t1 - G * t1 / -2 - G * t1; c.vM = [(c.M[0] - f0[0]) / t2, vu, (c.M[2] - f0[2]) / t2]; c.vR = [(c.F[0] - c.R[0]) / t1, vd, (c.F[2] - c.R[2]) / t1]; c.n = n; });
    const herm = (p, v, q, w, s, d) => { const a = s * s, b = a * s; return p.map((x, i) => x * (2 * b - 3 * a + 1) + d * v[i] * (b - 2 * a + s) + q[i] * (3 * a - 2 * b) + d * w[i] * (b - a)); };
    const ballAn = t => { t = ((t % ges) + ges) % ges; const i = Math.floor(t / T + 1e-9), c = C[k(i)], s = t - i * T, m = mal(minus(c.R, c.M), .6 / tc); m[1] = 0; if (s < tc) { const q = s / tc; return q < .5 ? herm(c.M, c.vM, c.P, m, q * 2, tc / 2) : herm(c.P, m, c.R, c.vR, q * 2 - 1, tc / 2); } if (s < tc + t1) return flug(c.R, c.F, (s - tc) / t1, t1); return flug(c.F, C[k(i + 1)].M, (s - tc - t1) / t2, t2); };
    // Handweg: am Ball, dann ausschwingen, zurück und auf den Ball warten
    const weg = [0, 1].map(h => { const K = []; C.forEach(c => { if (c.h !== h) return; for (let q = -1; q <= 1; q++) { const o = c.t + q * ges; for (const f of [0, .2, .4, .6, .8, 1]) K.push([o + f * tc, ballAn(c.t + f * tc)]); K.push([o + tc + t1 * .8, plus(c.R, mal(c.vR, .028))]); let i = 1; while (C[k(C.indexOf(c) + i)].h !== h) i++; const nx = C[k(C.indexOf(c) + i)], tn = o + i * T; if (i > 1) K.push([o + tc + t1 + T * .5, plus(misch(c.R, nx.M, .5), [2, 11, h ? 9 : -9])]); K.push([tn - t2 * .4, plus(nx.M, [0, 9, h ? 3 : -3])]); } }); return K.sort((a, b) => a[0] - b[0]); });
    const seite = t => { const i = t / T - .22, f = Math.floor(i), a = C[k(f)].h ? 1 : -1, b = C[k(f + 1)].h ? 1 : -1; return a + (b - a) * weich(.35, .95, i - f); }, druck = t => Math.cos((t / T - tc / T * .5) * 2 * Math.PI);
    const pose = t => {
      const s = def.einer ? 1 + .25 * Math.sin(t / ges * 2 * Math.PI) : seite(t), d = druck(t), atem = Math.sin(t / ges * 2 * Math.PI), hz = (def.einer ? 3 : 7) * s, hx = (def.fx[0] + def.fx[1]) / 2 - 6 + 1.6 * d + 1.5 * atem, hh = def.hh + 2.4 * d - Math.abs(s) * 1.5, o = {};
      const gier = -s * (def.einer ? 5 : 9) * D, sg = s * (def.einer ? 6 : 13) * D, l = (def.lean + 2.2 * d) * D, roll = s * (def.einer ? 4 : 7) * D, H = [hx, hh, hz], up = norm([Math.sin(l), Math.cos(l), Math.sin(roll) * .8]), S = plus(H, mal(up, L.rumpf)), q1 = [Math.sin(-gier), Math.sin(roll) * -.5, Math.cos(gier)], q2 = [Math.sin(-sg), -Math.sin(roll) * .9, Math.cos(sg)];
      for (const [i, z] of [[0, -1], [1, 1]]) {
        o[23 + i] = plus(H, mal(q1, L.huefte * z)); o[11 + i] = plus(S, mal(q2, L.schulter * z)); const fx = def.fx[i], fz = def.fz * z, aus = 16 * D * z, ferse = Math.max(0, -s * z - .55) * 9 * (def.fx[0] - def.fx[1] > 30 ? .4 : 1), an = [fx + ferse * .3, 8 + ferse, fz], v = [Math.cos(aus), 0, Math.sin(aus)];
        const [kn] = kette(o[23 + i], an, L.ob, L.un, [1, .1, .34 * z]); o[25 + i] = kn; o[27 + i] = an; o[29 + i] = plus(an, [-5 * v[0], -7 + 1 * 0, -5 * v[2]]); o[31 + i] = [an[0] + 17 * v[0], Math.max(0, .2), an[2] + 17 * v[2]];
      }
      o[0] = plus(S, [Math.sin(l * .45) * 27 + 6, 26, hz * .1 - S[2] * .25]);
      const B = ballAn(t); for (const h of [0, 1]) {
        if (def.einer && !h) { arm(o, 0, plus(S, [40 + 2 * d, -14 + 3 * atem, -34]), [.75, .25, .55], [-.2, -1, -.7]); continue; }
        const K = weg[h], p = spur(K.slice(Math.max(0, K.findIndex(q => q[0] > t) - 2), K.findIndex(q => q[0] > t) + 2), t), z = h ? 1 : -1, nah = Math.max(0, 1 - Math.hypot(...minus(p, B)) / 14), nr = def.einer ? [-.18, -.98, -.08] : norm([def.ort(1).F[0] < -10 ? .25 : -.2, -.86, -.42 * z]), ri = norm(minus([.92, -.32 - .35 * (1 - nah), -.12 * z], mal(nr, skal([.92, -.32 - .35 * (1 - nah), -.12 * z], nr) * .85)));
        arm(o, h, minus(minus(p, mal(nr, 13.6)), mal(ri, 9)), ri, [-.75, -.15, .75 * z]);
      }
      return o;
    };
    const fr = []; for (let i = 0; i < N; i++) { const t = i / N * ges; fr.push({ t: i / FPS, o: pose(t), ball: ballAn(t), hip: 0 }); }
    const e = N / FPS; return { fr, T: e, tT: 1e9, e: 1e9, iD: 1e9, frei: true, stand: 1, drib: 1, ohneBall: false, spuren: [], rim: 0, t0: 0, caps: def.caps.map((q, i) => [i * e / def.caps.length, q, def.fokus[i]]), tipps: def.tipps };
  }
  const cache = {};
  function clip(name) {
    if (cache[name]) return cache[name];
    if (DRIB[name]) return cache[name] = dribbeln(DRIB[name]);
    const d = DUNKS[name]; let def = SPRUNG[name];
    if (d) def = { ...d, lauf: mit(d.zwei ? LAUF2 : LAUF1, d.zwei ? { ...HALT, .68: { aR: 15, eR: 60, aL: 15, eL: 60 }, .88: { aR: 20, eR: 65, aL: 20, eL: 65 }, 1.02: { aR: 85, eR: 75, aL: 85, eL: 75 } } : HALT), caps: [['g', 0, 'Zügiger Anlauf, Ball mit beiden Händen sichern', 20], ['g', d.zwei ? .62 : .5, d.zwei ? 'Beidbeinig stoppen und tief gehen' : 'Lang, kurz, und hoch', d.zwei ? 25 : 27], ...d.caps, ['u', .88, 'Weich auf beiden Füßen landen']] };
    const bau = !basis ? bauen(def) : name === 'wurf' ? wurfEcht(def) : ['cmj', 'drop', 'wand'].includes(name) ? standEcht(def, name) : sprungEcht(def, !!d?.zwei || name === 'zwei');
    if (def.stand) bau.stand = 1; return cache[name] = Object.assign(bau, { tipps: d?.tipps });
  }

  // ---------- Zeichnen ----------
  const SKIN = ['#e0a57c', '#b9774e', '#7d4a2c'], ROT = ['#ff8a3d', '#ff6a13', '#a83f06'], WEISS = ['#ffffff', '#dfe1e8', '#8f929e'], HOSE = ['#3c3d47', '#26272e', '#121216'], SCHUH = ['#ffffff', '#e6e7ec', '#9b9da8'];
  // Kamera: phi dreht um die Figur, einfache Perspektive aus Augenhöhe
  function kamera(w, h, k, mitte, phi = 0, sx = w / 2, boden = h - 42) { const c = Math.cos(phi), s = Math.sin(phi), AUGE = 70, DIST = 700; return p => { const X = p[0] - mitte, z = p[2] || 0, t = z * c - X * s, f = DIST / Math.max(90, DIST - t); return [sx + (X * c + z * s) * f * k, boden - AUGE * k - (p[1] - AUGE) * f * k, f * k, t]; }; }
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
      const g1 = P(mix(S, H, .5)); x.fillStyle = trikot === ROT ? '#fff' : '#ff6a13'; x.font = `800 ${15 * g1[2]}px Mona,-apple-system,sans-serif`; x.textAlign = 'center'; x.save(); x.translate(g1[0], g1[1]); const a1 = P(S), a2 = P(H); x.rotate(Math.atan2(a2[1] - a1[1], a2[0] - a1[0]) - Math.PI / 2); x.fillText('1', 0, 4 * g1[2]); x.restore(); x.textAlign = 'left';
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
  const raum = (g, a) => !!(root.Szene && root.Szene.bereit && root.Szene.zeichnen(g.x, g.w, g.h, g.d, { boden: root.Lernen.boden, brett: FARB().brett, ...a }));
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
  function flaeche(c, hoehe) { const w = c.clientWidth || c.width || 360, h = hoehe, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return { x, w, h, d }; }
  function halle(g, k, unten = 42) { const { x, w, h } = g, y = h - unten - 70 * k; x.fillStyle = root.Lernen.boden || '#1a30c8'; x.fillRect(0, y, w, h - y); } // nur ohne 3D
  function feld(x, P, rim) { x.strokeStyle = '#ffffff9c'; x.lineWidth = 2; x.lineJoin = 'round'; for (const l of [[[rim + 160, 0, -245], [rim - 420, 0, -245], [rim - 420, 0, 245], [rim + 160, 0, 245]], bogen(rim - 420, 0, 180, Math.PI / 2, Math.PI * 1.5), bogen(rim, 0, 125, Math.PI / 2, Math.PI * 1.5), [[rim + 160, 0, -700], [rim + 160, 0, 460]]]) { linie(x, P, l); x.stroke(); } }
  function bretter(x, P, mitte) { x.strokeStyle = '#0000001f'; x.lineWidth = 1; const a = Math.floor((mitte - 600) / 60) * 60; for (let m = a; m < mitte + 600; m += 60) { linie(x, P, [[m, 0, -620], [m, 0, 420]]); x.stroke(); } }
  function ring(x, p, r, f, puls = 0) { for (const [b, q] of [[9, '#12141c'], [5, f]]) { x.strokeStyle = q; x.lineWidth = b; x.beginPath(); x.arc(p[0], p[1], r * (1 + puls * .5), 0, 7); x.stroke(); } }

  // o: { phi, hoehe, puls (0..1 oder null), fokus, bild }
  const FARB = () => root.Lernen.farben || { ink: '#ffffff', gegen: '#12141c', ziel: '#ffc21a', team: ['weiss', 'schwarz'] };
  function zeichne(c, cl, i, o = {}) {
    const g = flaeche(c, o.hoehe || Math.min(500, (c.clientWidth || 360) * 1.18)), { x, w, h } = g, nah = cl.stand && cl.frei, k = (h - 42) / (cl.drib ? 258 : nah ? 345 : 424), phi = o.phi || 0, f = cl.fr[i], breit = w / k, cs = Math.cos(phi);
    let m; if (nah) m = cl.drib ? 14 : cl.kiste ? 34 : 14; else if (cl.wurf) m = Math.min(cl.rim + 50 - breit / 2, Math.max(f.hip - 90 + breit / 2, i > cl.iD ? f.ball[0] - breit * .12 : -999)); else if (cl.frei) m = cl.fr[Math.round(cl.tT * FPS)].hip - 40; else m = Math.min(cl.rim + 78 - breit / 2, f.hip + breit * .08);
    if (!nah && !cl.wurf && !cl.frei) m += (Math.min(cl.rim - 30, f.hip + 60) - m) * (1 - cs) * .8;
    const P = kamera(w, h, k, m, phi), frisch = f.ball[0] * .03 + f.t * 4, d3 = raum(g, { k, mitte: m, phi, rim: cl.frei ? null : cl.rim, wackel: wackelt(cl, i), ball: cl.ohneBall ? null : f.ball, dreh: frisch, kiste: cl.kiste, grund: o.grund, marke: cl.marke ? [cl.marke[0] + 7, cl.marke[1]] : null, figuren: [{ o: f.o, team: o.team || FARB().team[0] }] });
    if (!d3) { halle(g, k); bretter(x, P, m); if (!cl.frei) { feld(x, P, cl.rim); korb(x, P, cl.rim, 0, wackelt(cl, i)); } }
    if (cl.marke && !d3) { const [mx, mh] = [cl.marke[0] + 7, cl.marke[1]]; linie(x, P, [[mx, 0, -110], [mx, 390, -110], [mx, 390, 70], [mx, 0, 70]], 1); x.fillStyle = '#ffffff12'; x.fill(); x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = 4; linie(x, P, [[mx, mh, -60], [mx, mh, 60]]); x.stroke(); const q = P([mx, mh + 14, 0]); x.fillStyle = '#ffffff'; x.font = '700 15px Mona,-apple-system,sans-serif'; x.textAlign = 'center'; x.fillText('Marke', Math.min(w - 30, q[0]), q[1]); x.textAlign = 'left'; }
    for (const [n, s] of cl.spuren.entries()) if (f.t >= s.t) { const q = P([s.x, 0, s.z]); x.fillStyle = FARB().ink + 'c0'; x.beginPath(); x.ellipse(q[0], q[1], 13 * q[2], 4 * q[2], 0, 0, 7); x.fill(); if (n) { const v = cl.spuren[n - 1], a = P([v.x, 0, 60]), b = P([s.x, 0, 60]); if (s.x - v.x > 12) { x.strokeStyle = FARB().ink; x.lineWidth = 2; x.beginPath(); x.moveTo(a[0] + 3, a[1]); x.lineTo(b[0] - 3, b[1]); x.stroke(); x.fillStyle = FARB().ink; x.font = '700 14px Mona,-apple-system,sans-serif'; x.textAlign = 'center'; x.fillText(n === 1 ? 'lang' : 'kurz', (a[0] + b[0]) / 2, a[1] + 16); x.textAlign = 'left'; } } }
    if (cl.kiste && !d3) { const Q = [[-34, 24], [-34, 0], [22, 0], [22, 24]]; const v = (a, b, z) => [a, b, z]; linie(x, P, [v(-34, 30, -30), v(24, 30, -30), v(24, 30, 30), v(-34, 30, 30)], 1); x.fillStyle = '#5b5d6b'; x.fill(); linie(x, P, [v(-34, 30, 30), v(24, 30, 30), v(24, 0, 30), v(-34, 0, 30)], 1); x.fillStyle = '#3b3c47'; x.fill(); if (phi > .05) { linie(x, P, [v(-34, 30, -30), v(-34, 30, 30), v(-34, 0, 30), v(-34, 0, -30)], 1); x.fillStyle = '#2b2c35'; x.fill(); } }
    if (o.grund !== false && !cl.ohneBall && i > cl.tT * FPS && i < cl.iD + (cl.wurf ? 80 : 22)) { const a = Math.round(cl.tT * FPS), e = Math.min(i, cl.iD + (cl.wurf ? 60 : 0)), s0 = Math.max(a, e - 30); x.lineCap = x.lineJoin = 'round'; for (const [b, al] of [[3.2, 1]]) { x.strokeStyle = FARB().ink; x.lineWidth = b; x.beginPath(); for (let n = s0; n <= e; n++) { const p = P(cl.fr[n].ball); n > s0 ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } }
    const los = !cl.ohneBall && i > cl.iD, dr = f.ball[0] * .02 + f.t * 3; if (!d3) { if (los) { const p = P(f.ball); ball(x, p, 12 * p[2], dr); }
    if (los && !cl.frei) korb(x, P, cl.rim, 1, wackelt(cl, i)); mensch(x, f.o, P, ROT, cl.ohneBall || los ? null : f.ball, dr); if (!los && !cl.frei) korb(x, P, cl.rim, 1, 0); }
    if (o.puls != null && o.fokus != null) { const p = P(f.o[o.fokus]); ring(x, p, 17 * p[2] + 2, '#ffffff', 1 - o.puls); }
  }
  // Startseite: Figur auf der Höhe, die deine Hand erreicht, daneben ein Maßband vom Boden bis über den Ring
  function held(c, o) {
    const cl = clip('Einhändig'), g = flaeche(c, o.hoehe), { x, w, h } = g, unten = o.unten || 150, phi = o.phi ?? .38, hoch = Math.max(345, o.ziel + 22), k = (h - unten - (o.oben || 60)) / hoch, y0 = h - unten;
    const f = cl.fr[Math.round((cl.tT + cl.T * .4) * FPS)], dh = Math.max(-70, o.hand - f.o[20][1] - 9) + Math.sin(o.t * 1.6) * 1.2, rx = cl.rim, m = rx - 44 - 26 / k * .3;
    const P = kamera(w, h, k, m, phi, w / 2, y0), v = p => [p[0], p[1] + dh, p[2]], q = {}; for (const n in f.o) q[n] = v(f.o[n]);
    if (!raum(g, { k, mitte: m, phi, rim: rx, bodenY: y0, ball: v(f.ball), dreh: .4, figuren: [{ o: q, team: FARB().team[0] }] })) { halle(g, k, unten); feld(x, P, rx); korb(x, P, rx, 0, 0); mensch(x, q, P, WEISS, v(f.ball), 0); korb(x, P, rx, 1, 0); }
    const Y = cm => y0 - cm * k, X = 18; x.strokeStyle = x.fillStyle = FARB().ink; x.lineCap = 'butt'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, Y(0)); x.lineTo(X, Y(hoch - 8)); x.stroke(); x.lineWidth = 1.5; x.beginPath(); for (let a = 0; a <= hoch - 8; a += 10) { x.moveTo(X, Y(a)); x.lineTo(X + (a % 50 ? 7 : 15), Y(a)); } x.stroke();
    x.font = '600 13px Mona,-apple-system,sans-serif';
    const marke = (cm, t, ueber, voll) => { x.font = '700 15px Mona,-apple-system,sans-serif'; const b = x.measureText(t).width + 20, y = Y(cm), H = P([q[20][0], cm, q[20][2]])[0]; x.lineWidth = 2; x.strokeStyle = FARB().ink; x.setLineDash(voll ? [] : [5, 5]); x.beginPath(); x.moveTo(X, y); x.lineTo(voll ? H - 16 : Math.min(w, P([rx, cm, 0])[0] + 30), y); x.stroke(); x.setLineDash([]); x.fillStyle = voll ? FARB().ink : FARB().ziel; x.fillRect(X, ueber ? y - 28 : y, b, 28); x.fillStyle = voll ? FARB().gegen : '#12141c'; x.fillText(t, X + 10, (ueber ? y - 28 : y) + 19.5); };
    const zahl = cm => (cm / 100).toFixed(2).replace('.', ',') + ' m'; if (o.gemessen) { if (o.hand < o.ziel) marke(o.ziel, 'Ziel ' + zahl(o.ziel), 1, 0); marke(o.hand, 'Du ' + zahl(o.hand), 0, 1); } else marke(o.ziel, 'Ziel ' + zahl(o.ziel), 1, 0);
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
  const GELENK = { dhoehe: [15, 16], dtempo: [15, 16], drhyth: [15, 16], dstand: [25, 26], dkopf: [0], tempo: [23], schritt: [27, 28], richtung: [23], kontakt: [31, 32], knie: [25, 26], streckung: [25, 26, 23, 24], arme: [15, 16], strecke: [13, 14], timing: [19, 20], beuge: [13, 14], streck: [13, 14], arm: [15, 16], lehne: [11], nach: [19, 20], sync: [15, 16] };
  const eigenSpeicher = {};
  function eigen(e) {
    if (eigenSpeicher[e.id]) return eigenSpeicher[e.id];
    const tief = k => (k === 0 ? 0 : k < 23 ? 15 : 8), eig = e.seq.map(s => { const u = root.Analyse.unpack(s); return { t: u.t, o: Object.fromEntries(Object.entries(u.p).map(([k, v]) => [k, [v[0], v[1], (+k % 2 ? -1 : 1) * tief(+k)]])) }; });
    // Blick immer nach rechts, damit beide Figuren vergleichbar sind
    const zehen = eig.reduce((s, f) => s + f.o[31][0] + f.o[32][0] - f.o[29][0] - f.o[30][0], 0); if (zehen < 0) eig.forEach(f => { for (const k in f.o) { f.o[k][0] *= -1; f.o[k][2] *= -1; } });
    return eigenSpeicher[e.id] = eig;
  }
  function schild(x, t, cx, f) { const dunkel = f === '#ff6a13'; f = dunkel ? FARB().ziel : FARB().ink; x.font = '700 16px Mona,-apple-system,sans-serif'; x.textAlign = 'center'; const b = x.measureText(t).width + 26; x.fillStyle = f; x.beginPath(); x.rect(cx - b / 2, 12, b, 32); x.fill(); x.fillStyle = dunkel ? '#12141c' : FARB().gegen; x.fillText(t, cx, 33); x.textAlign = 'left'; }
  // Eine oder zwei eigene Aufnahmen in der Halle zeigen
  function buehne(c, liste, t, wurf, phi = 0) {
    const g = flaeche(c, Math.min(500, (c.clientWidth || 360) * 1.1)), { x, w, h } = g, k = (h - 42) / (wurf ? 285 : 395), Q = liste.map(e => beiZeit(eigen(e), t)), X = i => liste.length > 1 ? w * (i ? .73 : .27) : w / 2, d3 = raum(g, { k, mitte: 0, phi: 0, figuren: Q.map((q, i) => ({ o: q.o, team: FARB().team[i ? 1 : 0], dx: (X(i) - w / 2) / k - (q.o[23][0] + q.o[24][0]) / 2 })) }); if (!d3) halle(g, k);
    if (!wurf) { const y = h - 42 - RIM * k; x.strokeStyle = FARB().ink + '80'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); x.fillStyle = FARB().ink; x.font = '600 13px Mona,-apple-system,sans-serif'; x.fillText('Ring 3,05 m', 10, y - 6); }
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
    const punkt = (F, t) => { const f = F.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), g = GELENK[m.id] || [23, 24]; if (['streckung', 'kontakt'].includes(m.id)) { const u = f.o[27][1] <= f.o[28][1] ? 0 : 1; return m.id === 'kontakt' ? [31 + u] : [23 + u, 25 + u]; } if (m.id === 'knie' && !cl.wurf) { const b = w(f.o, 23, 25, 27, 0), c = w(f.o, 23, 25, 27, 1), tief = i => f.o[27 + i][1]; return [tief(0) < tief(1) - 4 ? 25 : tief(1) < tief(0) - 4 ? 26 : b < c ? 25 : 26]; } if (['strecke', 'timing'].includes(m.id)) return [f.o[19][1] > f.o[20][1] ? g[0] : g[1]]; if (cl.wurf && g.length === 2 && ['beuge', 'streck', 'arm', 'nach', 'sync'].includes(m.id)) return [g[F === eig ? S[0] : 1]]; return g; };
    return { m, eig, soll, tE, tS, pE: punkt(eig, tE), pS: punkt(soll, tS), wurf: cl.wurf || dr, dr, dauer: 15 };
  }
  const beiZeit = (F, t) => { let lo = 0, hi = F.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; F[q].t < t ? lo = q + 1 : hi = q; } const b = F[lo], a = F[Math.max(0, lo - 1)], d = b.t - a.t, s = d > 0 ? Math.max(0, Math.min(1, (t - a.t) / d)) : 0, o = {}; for (const k in b.o) o[k] = a.o[k].map((v, i) => v + (b.o[k][i] - v) * s); return { o, ball: b.ball && a.ball ? a.ball.map((v, i) => v + (b.ball[i] - v) * s) : null }; };
  // Ablauf: 0–4,5 s dein Fehler, 4,5–9 s richtig, danach beide zusammen
  function zeichneKorrektur(c, K, s, wert, ziel) {
    const g = flaeche(c, Math.min(500, (c.clientWidth || 360) * 1.18)), { x, w, h } = g, y0 = h - 42, k = (h - 42) / (K.wurf ? 300 : 400); let leer = 1;
    const strich = () => { if (K.wurf) return; const y = y0 - RIM * k; x.strokeStyle = FARB().ink + '66'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); }
    let sammeln = null; const einer = (F, t, cx, f, halt, p, r) => { const q = beiZeit(F, t), hx = (q.o[23][0] + q.o[24][0]) / 2, P = kamera(w, h, k, hx, 0, cx), bl = F === K.soll && (K.dr || t <= .02) ? q.ball : null, team = FARB().team[f === ROT ? 1 : 0], dx = (cx - w / 2) / k - hx; if (sammeln) { sammeln.push({ o: q.o, team, dx, ball: bl && bl.map((v, i) => i ? v : v + dx) }); return; } if (root.Szene?.bereit) { if (leer) { raum(g, { k, mitte: 0, phi: 0, figuren: [{ o: q.o, team, dx }], ball: bl && bl.map((v, i) => i ? v : v + dx) }); strich(); leer = 0; } } else { if (leer) { halle(g, k); strich(); leer = 0; } } if (!root.Szene?.bereit) mensch(x, q.o, P, f, F === K.soll && t <= .02 ? q.ball : null); if (halt) p.forEach(i => ring(x, P(q.o[i]), 19 * k + 3, r, Math.max(0, 1 - ((s % 4.5) - 2) * 2.5))); };
    const teil = (F, z, t0) => { const a = Math.max(F[0].t, Math.min(-.75, z - .5)); return t0 < 2 ? a + (z - a) * (t0 / 2) : t0 < 3.6 ? z : Math.min(F[F.length - 1].t, z + (t0 - 3.6) * .5); };
    if (s < 4.5) { einer(K.eig, teil(K.eig, K.tE, s), w / 2, WEISS, s >= 2 && s < 3.6, K.pE, '#f0331c'); schild(x, 'Das machst du', w / 2, '#ff7a66'); return s < 2 ? K.m.tip[0] : K.m.name + ': ' + wert; }
    if (s < 9) { const q = s - 4.5; einer(K.soll, teil(K.soll, K.tS, q), w / 2, ROT, q >= 2 && q < 3.6, K.pS, '#ffffff'); schild(x, 'So ist es richtig', w / 2, '#ffffff'); return q < 2 ? K.m.tip[1] : 'Ziel: ' + ziel; }
    const q = ((s - 9) % 3) / 3, d = q < .85 ? q / .85 : 1, t = -.75 + d * 1.25; if (root.Szene?.bereit) sammeln = []; einer(K.eig, Math.max(K.eig[0].t, t), w * .27, WEISS); einer(K.soll, Math.max(K.soll[0].t, t), w * .73, ROT); if (sammeln) { raum(g, { k, mitte: 0, phi: 0, figuren: sammeln, ball: sammeln.map(q => q.ball).find(Boolean) }); strich(); } schild(x, 'Du', w * .27, '#f2f2f5'); schild(x, 'Muster', w * .73, '#ff6a13'); return 'Übung: ' + K.m.tip[2];
  }
  root.Lernen = { einlesen: b => { einlesen(b); for (const k in cache) delete cache[k]; }, DUNKS, DRIB, UEBUNG, clip, zeichne, plan, text, korrektur, zeichneKorrektur, buehne, held };
})(typeof window === 'undefined' ? globalThis : window);
