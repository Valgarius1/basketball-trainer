// Auswertung: reine Rechenfunktionen ohne Oberfläche.
// Ein Frame ist {t, p}: t in Sekunden, p = 33 Körperpunkte [x, y] in Pixeln (y nach unten).
(function (root) {
  const RING = 305, UEBER_RING = 15, G = 981;
  const P = { nose: 0, sh: [11, 12], el: [13, 14], wr: [15, 16], ix: [19, 20], hi: [23, 24], kn: [25, 26], an: [27, 28], he: [29, 30], to: [31, 32] };
  const KEEP = [0, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const angle = (a, b, c) => {
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    const n = Math.hypot(...u) * Math.hypot(...v) || 1;
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / n))) * 180 / Math.PI;
  };
  const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.max(0, Math.min(s.length - 1, Math.round(q * (s.length - 1))))]; };
  const fehler = m => { const e = new Error(m); e.nutzer = true; return e; };

  // Glättung: örtliche Parabel über 5 Bilder, erhält Scheitelpunkte
  function smooth(fr) {
    if ((fr[fr.length - 1].t - fr[0].t) / (fr.length - 1) > .045) return fr.map(f => ({ t: f.t, p: f.p.map(q => [q[0], q[1]]) })); // zu wenig Bilder zum Glätten
    const w = [-3, 12, 17, 12, -3];
    return fr.map((f, i) => (i < 2 || i > fr.length - 3) ? f : {
      t: f.t, p: f.p.map((_, k) => [0, 1].map(d => w.reduce((s, c, j) => s + c * fr[i + j - 2].p[k][d], 0) / 35))
    });
  }
  // Pixel pro cm aus Oberschenkel, Unterschenkel und Rumpf (zusammen ca. 78 % der Körpergröße)
  function scaleOf(fr, cm) {
    const seg = (a, b) => Math.max(...[0, 1].map(s => quant(fr.map(f => dist(f.p[a[s]], f.p[b[s]])), .85)));
    const trunk = quant(fr.map(f => dist(mid(f.p[11], f.p[12]), mid(f.p[23], f.p[24]))), .85);
    return (seg(P.hi, P.kn) + seg(P.kn, P.an) + trunk) / (.779 * cm);
  }
  const hipY = f => (f.p[23][1] + f.p[24][1]) / 2, hipX = f => (f.p[23][0] + f.p[24][0]) / 2;
  const footY = (f, s) => Math.max(f.p[P.he[s]][1], f.p[P.to[s]][1]);
  const lowY = f => Math.max(footY(f, 0), footY(f, 1));
  const argMin = (fr, g, a = 0, b = fr.length - 1) => { let k = a; for (let i = a; i <= b; i++) if (g(fr[i]) < g(fr[k])) k = i; return k; };
  const at = (fr, t) => { let k = 0; fr.forEach((f, i) => { if (Math.abs(f.t - t) < Math.abs(fr[k].t - t)) k = i; }); return k; };

  // Schneller erster Durchgang: wann passiert der Versuch?
  function findMoment(fr, mode) {
    if (fr.length < 5) throw fehler('Ich sehe niemanden im Bild. Der ganze Körper muss von der Seite zu sehen sein.');
    if (mode === 'wurf') {
      const k = argMin(fr, f => Math.min(f.p[15][1] - f.p[11][1], f.p[16][1] - f.p[12][1]));
      return fr[k].t;
    }
    let best = 0, t = null;
    fr.forEach((f, i) => {
      const near = fr.filter(q => Math.abs(q.t - f.t) < 1.2 && q !== f);
      if (near.length < 3) return;
      const r = quant(near.map(lowY), .7) - lowY(f);
      if (r > best) { best = r; t = f.t; }
    });
    if (t === null) throw fehler('Ich habe keinen Sprung erkannt.');
    return t;
  }

  function jump(fr, px) {
    let apex = -1, best = 0;
    fr.forEach((f, i) => {
      const pre = fr.filter(q => q.t < f.t - .15 && q.t > f.t - 1.1);
      if (pre.length < 4) return;
      const lift = quant(pre.map(lowY), .85) - lowY(f), rise = quant(pre.map(hipY), .5) - hipY(f);
      if (lift > 0 && lift + rise > best) { best = lift + rise; apex = i; }
    });
    if (apex < 0) return null;
    apex = argMin(fr, hipY, at(fr, fr[apex].t - .2), at(fr, fr[apex].t + .2));
    const vor = quant(fr.filter(f => f.t < fr[apex].t - .15 && f.t > fr[apex].t - 1.1).map(lowY), .85), post = fr.filter(f => f.t > fr[apex].t + .15 && f.t < fr[apex].t + .9), nach = post.length > 3 ? quant(post.map(lowY), .85) : vor;
    // Bodenhöhe genau dort, wo der Fuß zuletzt stand bzw. zuerst landet. Beim schrägen Anlauf wandert der Boden im Bild.
    const stand = (dir, grob) => {
      const oben = lowY(fr[apex]), min = oben + .5 * (grob - oben), da = i => i >= 0 && i < fr.length;
      for (let i = apex; da(i) && Math.abs(fr[i].t - fr[apex].t) < .75; i += dir) {
        let n = i + dir; while (da(n + dir) && Math.abs(fr[n].t - fr[i].t) < .045) n += dir; const y = lowY(fr[i]);
        if (da(n) && y > min && (lowY(fr[n]) - y) / px / Math.abs(fr[n].t - fr[i].t) < 80) { const l = []; for (let q = i; da(q) && Math.abs(fr[q].t - fr[i].t) < .07; q += dir) l.push(lowY(fr[q])); return quant(l, .5); }
      }
      return grob;
    };
    const g0 = stand(-1, vor), g1 = stand(1, nach);
    const d = 6, thr = d * px;
    // Übergang zwischen zwei Bildern linear einrechnen
    const cross = (i, j, g) => { const a = g - thr - lowY(fr[i]), b = g - thr - lowY(fr[j]); return fr[i].t + (fr[j].t - fr[i].t) * (a / ((a - b) || 1)); };
    let i = apex; while (i > 0 && lowY(fr[i]) < g0 - thr) i--;
    let j = apex; while (j < fr.length - 1 && lowY(fr[j]) < g1 - thr) j++;
    if (i === apex || j === apex) return null;
    const landed = lowY(fr[j]) >= g1 - thr;
    const tAb = cross(i, i + 1, g0), T = (landed ? cross(j, j - 1, g1) : fr[j].t) - tAb, u = Math.max(0, Math.min(1, (tAb - fr[i].t) / ((fr[i + 1].t - fr[i].t) || 1)));
    // Zwei Wege: Flugzeit und Weg der Hüfte ab dem Moment des Abhebens
    const off = Math.max(0, i), hf = G * T * T / 8 + d, hh = (hipY(fr[i]) + (hipY(fr[i + 1]) - hipY(fr[i])) * u - hipY(fr[apex])) / px + d;
    let h, sicher = true;
    if (!landed || hf > hh * 1.35) { h = hh; sicher = landed && hf < hh * 1.8; }
    else if (hf < hh * .7) { h = (hf + hh) / 2; sicher = false; }
    else h = .6 * hf + .4 * hh;
    // Zu wenig Bilder pro Sekunde oder unglaubwürdig hoch: nicht als sicher ausgeben
    const wenig = (fr[fr.length - 1].t - fr[0].t) / (fr.length - 1) > .045, grund = wenig ? 'Das Video hat zu wenige Bilder pro Sekunde. Nimm am besten direkt in der App auf.' : h > 105 ? 'Der Wert ist ungewöhnlich hoch. Prüf im Profil, ob deine Größe stimmt, und stell das Handy genau seitlich auf.' : ''; if (grund) sicher = false;
    return { grund, apex, off, land: j, h, T, hf, hh, g0, g1, sicher };
  }

  function contacts(fr, s, g, px, end) {
    const out = []; let c = null;
    for (let i = 1; i <= end; i++) {
      const dt = fr[i].t - fr[i - 1].t || .016;
      const v = Math.abs(fr[i].p[P.an[s]][0] - fr[i - 1].p[P.an[s]][0]) / px / dt;
      const down = footY(fr[i], s) > g - 6 * px && v < 170;
      if (down) { if (c && fr[i].t - fr[c.b].t < .05) c.b = i; else { c = { s, a: i, b: i }; out.push(c); } }
    }
    return out.filter(c => fr[c.b].t - fr[c.a].t >= .045).map(c => ({ ...c, x: fr[Math.round((c.a + c.b) / 2)].p[P.an[s]][0] }));
  }

  // Abweichung vom Zielbereich, 1 = klar außerhalb
  const off = (v, lo, hi, tol) => v < lo ? (lo - v) / tol : v > hi ? (v - hi) / tol : 0;
  const M = (id, name, v, unit, lo, hi, tol, t, w, zuKlein, zuGross, digits = 0) => {
    const s = off(v, lo, hi, tol);
    return { id, name, v: +v.toFixed(digits), unit, lo, hi, tol, t, digits, s: +(s * w).toFixed(2), tip: s ? (v < lo ? zuKlein : zuGross) : null };
  };

  function dunk(raw, prof) {
    const fr = smooth(raw), px = scaleOf(fr, prof.cm), j = jump(fr, px);
    if (!j || j.h < 8) throw fehler('Ich habe keinen Sprung erkannt. Filme von der Seite und lass Anlauf, Absprung und Landung im Bild.');
    const tO = fr[j.off].t, tA = fr[j.apex].t, reach = prof.reach || Math.round(prof.cm * 1.33);
    const win = (a, b) => fr.filter(f => f.t >= a && f.t <= b);
    const cs = [0, 1].flatMap(s => contacts(fr, s, j.g0, px, j.off)).sort((a, b) => a.a - b.a);
    const lastOf = s => cs.filter(c => c.s === s).pop();
    const L = lastOf(0), R = lastOf(1);
    const lift = c => c ? fr[c.b].t : -9;
    // Steht beim Abheben ein Fuß deutlich tiefer als der andere, ist er das Absprungbein
    const tiefer = (footY(fr[j.off], 0) - footY(fr[j.off], 1)) / px, klar = Math.abs(tiefer) > 20;
    const beide = !klar && !!(L && R && Math.abs(lift(L) - lift(R)) < .1);
    const s = klar ? (tiefer > 0 ? 0 : 1) : beide ? (L.a > R.a ? 0 : 1) : lift(L) > lift(R) ? 0 : 1, plant = s ? R : L;
    const a = at(fr, tO - .55), b = at(fr, tO - .2);
    const run = b > a ? Math.abs(hipX(fr[b]) - hipX(fr[a])) / px / 100 / (fr[b].t - fr[a].t) : 0;
    const stand = run < 1.2, m = [];
    const knee = (f, q) => angle(f.p[P.hi[q]], f.p[P.kn[q]], f.p[P.an[q]]);
    if (!stand) {
      m.push(M('tempo', 'Anlauftempo', run, 'm/s', beide ? 3 : 3.5, 6.5, 1.5, tO - .4, .9,
        ['Anlauf zu langsam', 'Tempo ist Energie, die du in Höhe umwandelst. Im Moment kommst du fast aus dem Gehen.', 'Anlauf mit 5 bis 7 Schritten, die letzten drei immer schneller. 8 Wiederholungen ohne Ball.'],
        ['Anlauf zu schnell', 'So viel Tempo kannst du beim Absprung nicht mehr nach oben umlenken.', 'Einen Schritt weniger Anlauf nehmen und kontrolliert abspringen.'], 1));
      // Reihenfolge der Bodenkontakte: letzter Schritt soll kürzer sein als der vorletzte
      const seq = []; cs.forEach(c => { const q = seq[seq.length - 1]; if (!q || q.s !== c.s) seq.push(c); });
      if (seq.length >= 3) {
        const n = seq.length, last = Math.abs(seq[n - 1].x - seq[n - 2].x), pen = Math.abs(seq[n - 2].x - seq[n - 3].x);
        if (last > 15 * px && pen > 15 * px && pen / last < 4) m.push(M('schritt', 'Vorletzter zu letztem Schritt', pen / last, '×', 1.1, 2.4, .35, fr[seq[n - 2].a].t, 1.1,
          ['Vorletzter Schritt zu kurz', 'Der vorletzte Schritt soll lang und tief sein, der letzte kurz und schnell. Nur so kommt dein Tempo nach oben.', 'Lang-kurz-Drill: aus drei Schritten abspringen und laut „laaang, kurz“ mitsprechen. 3 × 6.'],
          ['Vorletzter Schritt zu lang', 'Du bremst dich mit einem riesigen Schritt selbst aus.', 'Den vorletzten Schritt etwas kürzer setzen, Oberkörper aufrecht halten.'], 2));
      }
      const vx = Math.abs(hipX(fr[j.apex]) - hipX(fr[j.off])) / px / 100 / Math.max(.1, tA - tO), vz = Math.sqrt(2 * G * j.h) / 100;
      m.push(M('richtung', 'Vorwärts statt hoch', vx / vz * 100, '%', 0, 85, 30, tO, 1,
        null, ['Du springst zu weit nach vorne', 'Ein großer Teil deiner Kraft geht in die Weite statt in die Höhe.', 'Absprungfuß etwas weiter vor den Körper setzen und Knie, Brust und Blick zum Ring ziehen.']));
    }
    if (plant && !stand) {
      const ct = (tO - fr[plant.a].t) * 1000;
      if (ct > 90 && ct < 700) m.push(M('kontakt', 'Bodenkontakt beim Absprung', ct, 'ms', beide ? 180 : 120, beide ? 360 : 250, 90, fr[plant.a].t, 1,
        null, ['Zu lange am Boden', 'Du stehst beim Absprung zu lange, dabei verpufft die Spannung aus dem Anlauf.', 'Drop Jumps von einer niedrigen Stufe (30 cm): landen und sofort wieder hoch. 4 × 5, voll ausgeruht.']));
    }
    const w = win(tO - .45, tO + .02), kMinF = w.reduce((q, f) => knee(f, s) < knee(q, s) ? f : q, w[0] || fr[j.off]);
    m.push(M('knie', 'Kniewinkel am tiefsten Punkt', knee(kMinF, s), '°', beide || stand ? 80 : 115, beide || stand ? 128 : 155, 18, kMinF.t, .9,
      ['Zu tief in den Knien', 'Aus so tiefer Beugung brauchst du zu lange nach oben.', 'Etwas höher bleiben. Vergleiche drei Sprünge mit unterschiedlicher Tiefe hier in der App.'],
      ['Knie zu steif', 'Du gehst kaum runter und verschenkst Kraft aus Oberschenkel und Hüfte.', 'Countermovement Jumps: zügig runter, sofort explosiv hoch. 4 × 5.']));
    const ext = Math.max(...win(tO - .06, tO + .07).map(f => (knee(f, s) + angle(f.p[P.sh[s]], f.p[P.hi[s]], f.p[P.kn[s]])) / 2));
    m.push(M('streckung', 'Streckung beim Absprung', ext, '°', 160, 180, 14, tO, 1.1,
      ['Nicht ganz durchgestreckt', 'Hüfte und Knie sind noch gebeugt, wenn du den Boden verlässt. Die letzten Zentimeter Druck fehlen.', 'Sprünge mit Fokus „Boden wegdrücken bis in die Zehen“, dazu Hip Thrusts im Krafttraining.'], null));
    // Dunkhand = Hand, die am höchsten kommt
    const top = q => argMin(fr, f => f.p[P.ix[q]][1], j.off, Math.min(j.land, fr.length - 1));
    const hd = fr[top(0)].p[19][1] < fr[top(1)].p[20][1] ? 0 : 1, hi = top(hd);
    const low = Math.max(...win(tO - .7, tO).map(f => Math.max(f.p[15][1], f.p[16][1])));
    const swing = (low - Math.min(fr[j.off].p[15][1], fr[j.off].p[16][1])) / px / prof.cm * 100;
    m.push(M('arme', 'Armschwung bis zum Absprung', swing, '% der Größe', 28, 90, 12, tO - .15, 1,
      ['Zu wenig Armschwung', 'Die Arme bringen oft mehrere Zentimeter. Du nimmst sie kaum mit.', 'Erst ohne Ball, dann mit Tennisball: Arme hinter die Hüfte, dann beim Absprung schnell hoch.'], null));
    const el = angle(fr[hi].p[P.sh[hd]], fr[hi].p[P.el[hd]], fr[hi].p[P.wr[hd]]);
    m.push(M('strecke', 'Armstreckung oben', el, '°', 150, 180, 20, fr[hi].t, 1,
      ['Arm oben nicht gestreckt', 'Dein Ellenbogen ist am höchsten Punkt noch gebeugt. Das kostet direkt Reichweite.', 'Ans Brett oder an eine Wandmarke springen und mit gestrecktem Arm so hoch wie möglich tippen.'], null));
    m.push(M('timing', 'Hand oben gegenüber Sprunghöhepunkt', (fr[hi].t - tA) * 1000, 'ms', -90, 90, 70, fr[hi].t, 1,
      ['Hand zu früh oben', 'Deine Hand ist oben, bevor dein Körper am höchsten Punkt ist.', 'Den Ball länger unten lassen und erst im Steigen hochführen. Mit kleinem Ball üben.'],
      ['Hand zu spät oben', 'Du bist schon wieder auf dem Weg nach unten, wenn die Hand ankommt.', 'Ball schon beim Absprung hochführen, nicht erst in der Luft. Mit Tennis- oder Handball üben.']));
    const pot = reach + j.h, hand = (j.g0 - fr[hi].p[P.ix[hd]][1]) / px + 9, miss = Math.round(RING + UEBER_RING - pot);
    const f = m.filter(x => x.s > .25).sort((x, y) => y.s - x.s), schlimm = f[0] ? f[0].s : 0;
    let urteil;
    if (miss <= 0) urteil = ['Höhe reicht', f.some(x => x.id === 'timing' || x.id === 'strecke') ? 'Deine Sprunghöhe reicht rechnerisch für einen Dunk. Es liegt an Timing und Arm.' : 'Deine Sprunghöhe reicht rechnerisch für einen Dunk. Klappt er nicht, liegt es am Ball: Griff, Timing oder Mut.'];
    else if (schlimm >= .7) urteil = ['Technik', 'Rechnerisch fehlen noch ' + miss + ' cm, und in deiner Technik steckt Reserve. Fang mit dem größten Fehler an.'];
    else urteil = ['Kraft', 'Rechnerisch fehlen noch ' + miss + ' cm. Bei der Technik ist nichts grob falsch, jetzt zählt Sprungkraft.'];
    return {
      mode: 'dunk', jump: Math.round(j.h), reach, pot: Math.round(pot), miss, hand: Math.round(hand), flug: +j.T.toFixed(2), sicher: j.sicher, grund: j.grund,
      art: (stand ? 'aus dem Stand' : 'mit Anlauf') + ', ' + (beide || stand && !plant ? 'beidbeinig' : 'einbeinig'), metrics: m, faults: f.map(x => x.id), urteil,
      t0: tO, tA, px, g: j.g0, x0: hipX(fr[j.off]), frames: fr
    };
  }

  function wurf(raw, prof) {
    const fr = smooth(raw), px = scaleOf(fr, prof.cm);
    const E = (f, s) => angle(f.p[P.sh[s]], f.p[P.el[s]], f.p[P.wr[s]]);
    // Der verdeckte Arm ist nur geraten: ist eine Seite klar besser zu sehen, zählt nur sie
    const klar = q => quant(raw.map(f => Math.min(f.p[P.el[q]][2] ?? 1, f.p[P.wr[q]][2] ?? 1)), .5), K = [klar(0), klar(1)], seiten = K[0] > K[1] + .25 ? [0] : K[1] > K[0] + .25 ? [1] : [0, 1];
    let best = 0, k = -1, s = 0;
    for (const q of seiten) for (let i = 2; i < fr.length - 2; i++) {
      if (fr[i].p[P.wr[q]][1] > fr[i].p[P.sh[q]][1]) continue;
      const v = (E(fr[i + 2], q) - E(fr[i - 2], q)) / (fr[i + 2].t - fr[i - 2].t);
      if (v > best) { best = v; k = i; s = q; }
    }
    if (best < 180) throw fehler('Ich habe keinen Wurf erkannt. Filme von der Seite deiner Wurfhand, mit dem ganzen Körper im Bild.');
    let rel = k; while (rel < fr.length - 1 && fr[rel].t < fr[k].t + .25 && E(fr[rel], s) < 155 && E(fr[rel + 1], s) >= E(fr[rel], s)) rel++;
    const tR = fr[rel].t, win = (a, b) => fr.filter(f => f.t >= a && f.t <= b);
    const set = win(tR - .7, tR).reduce((q, f) => E(f, s) < E(q, s) ? f : q);
    const knee = f => angle(f.p[P.hi[s]], f.p[P.kn[s]], f.p[P.an[s]]), dip = win(tR - 1.1, tR).reduce((q, f) => knee(f) < knee(q) ? f : q);
    const r = fr[rel], el = r.p[P.el[s]], wr = r.p[P.wr[s]];
    const arm = Math.atan2(el[1] - wr[1], Math.abs(wr[0] - el[0])) * 180 / Math.PI;
    const ms = mid(r.p[11], r.p[12]), mh = mid(r.p[23], r.p[24]), lean = Math.abs(Math.atan2(ms[0] - mh[0], mh[1] - ms[1])) * 180 / Math.PI;
    let hold = rel; while (hold < fr.length - 1 && fr[hold + 1].p[P.wr[s]][1] < fr[hold + 1].p[P.nose][1] && E(fr[hold + 1], s) > 140) hold++;
    const holdMs = (fr[hold].t - tR) * 1000, amEnde = hold >= fr.length - 2;
    const g = quant(win(tR - 1.2, tR - .1).map(lowY), .85), ap = argMin(fr, hipY, at(fr, tR - .35), at(fr, tR + .4)), hoch = (g - lowY(fr[ap])) / px;
    const m = [
      M('beuge', 'Ellenbogen in der Ausholposition', E(set, s), '°', 60, 100, 18, set.t, 1,
        ['Ball zu nah am Körper', 'Dein Ellenbogen ist sehr eng gebeugt, der Ball startet zu weit hinten.', 'Vor dem Spiegel stoppen: Unterarm senkrecht, Ball über der Stirn. 20 Wiederholungen ohne Wurf.'],
        ['Arm zu früh offen', 'Du startest mit fast gestrecktem Arm und stößt den Ball eher.', 'Einhändige Würfe aus einem Meter Abstand, Ellenbogen etwa im rechten Winkel starten.']),
      M('knie', 'Kniewinkel am tiefsten Punkt', knee(dip), '°', 95, 145, 18, dip.t, .9,
        ['Zu tief in den Knien', 'Das macht den Wurf langsam und unruhig.', 'Etwas weniger tief gehen und in einem Fluss hochkommen.'],
        ['Zu wenig aus den Beinen', 'Die Kraft kommt fast nur aus dem Arm. Dadurch werden weite Würfe kurz und ungenau.', 'Nah am Korb werfen und jede Wiederholung bewusst aus den Knien starten. 5 × 10.']),
      M('streck', 'Ellenbogen beim Abwurf', E(r, s), '°', 150, 180, 15, tR, 1.1,
        ['Arm nicht durchgestreckt', 'Du lässt den Ball los, bevor dein Arm lang ist.', 'Nach jedem Wurf einfrieren und prüfen: Ellenbogen gestreckt und über Augenhöhe.'], null),
      M('arm', 'Unterarm beim Abwurf', arm, '°', 58, 88, 12, tR, 1.1,
        ['Wurf zu flach', 'Dein Unterarm zeigt mehr nach vorne als nach oben. Ein flacher Ball sieht einen kleineren Ring.', 'Über ein Hindernis werfen, zum Beispiel die ausgestreckte Hand deines Freundes.'], null),
      M('lehne', 'Oberkörper aus der Senkrechten', lean, '°', 0, 13, 8, tR, .8, null,
        ['Oberkörper kippt', 'Du lehnst dich beim Wurf vor oder zurück. Das verändert jedes Mal die Länge.', 'Auf derselben Stelle landen, auf der du abspringst. Markier sie mit Tape.'])
    ];
    if (!amEnde || holdMs >= 350) m.push(M('nach', 'Hand bleibt oben', holdMs, 'ms', 350, 5000, 200, tR + .2, .8,
      ['Hand fällt zu früh', 'Du ziehst die Wurfhand sofort runter, dabei verreißt der Ball leicht.', 'Hand oben lassen, bis der Ball den Ring berührt.'], null));
    if (hoch > 8) m.push(M('sync', 'Abwurf gegenüber Sprunghöhepunkt', (tR - fr[ap].t) * 1000, 'ms', -170, 50, 80, tR, .9,
      ['Abwurf sehr früh im Sprung', 'Der Ball ist schon weg, während du noch stark steigst.', 'Einen Moment länger warten und kurz vor dem höchsten Punkt loslassen.'],
      ['Abwurf zu spät', 'Du fällst schon wieder. Die Kraft aus den Beinen ist dann weg.', 'Früher abdrücken: Ball und Beine gehen gleichzeitig hoch.']));
    const f = m.filter(x => x.s > .25).sort((x, y) => y.s - x.s);
    return {
      mode: 'wurf', abwurf: Math.round((g - r.p[P.ix[s]][1]) / px + 6), hand: s ? 'rechts' : 'links', sicher: true, metrics: m, faults: f.map(x => x.id),
      urteil: f.length ? ['Größter Fehler', f[0].tip[0]] : ['Sauber', 'Alle Werte liegen im Zielbereich. Jetzt geht es darum, dass jeder Wurf gleich aussieht.'],
      t0: tR, tA: tR, px, g, x0: hipX(r), frames: fr
    };
  }

  function drib(raw, prof) {
    const fr = raw, px = scaleOf(fr, prof.cm), md = a => quant(a, .5), H = [0, 1].map(s => fr.map(f => (hipY(f) - f.p[P.wr[s]][1]) / px));
    const ev = []; [0, 1].forEach(s => { // tiefster Punkt der Hand = Ball wird abgedrückt
      const h = H[s].map((_, i) => { const w = H[s].slice(Math.max(0, i - 1), i + 2); return w.reduce((a, b) => a + b, 0) / w.length; }); let hoch = h[0], tief = h[0], iT = 0, runter = false;
      for (let i = 1; i < h.length; i++) { if (runter) { if (h[i] < tief) { tief = h[i]; iT = i; } if (h[i] > tief + 5) { ev.push({ s, i: iT, t: fr[iT].t, hoch, hub: hoch - tief }); runter = false; hoch = h[i]; } } else { if (h[i] > hoch) hoch = h[i]; if (h[i] < hoch - 5) { runter = true; tief = h[i]; iT = i; } } }
    });
    ev.sort((a, b) => a.t - b.t); const E = []; for (const e of ev) { const l = E[E.length - 1]; if (l && e.t - l.t < .16) { if (e.hub > l.hub) E[E.length - 1] = e; } else E.push(e); }
    if (E.length < 5) throw fehler('Ich habe zu wenig Dribblings erkannt. Film schräg von vorne, dribble 10 Sekunden am Stück und bleib ganz im Bild.');
    const iv = E.slice(1).map((e, i) => e.t - E[i].t).filter(v => v < 1.6), takt = md(iv), sd = Math.sqrt(iv.reduce((s, v) => s + (v - takt) ** 2, 0) / iv.length), rechts = E.filter(e => e.s === 1).length, anteil = rechts / E.length;
    const knie = md(fr.map(f => Math.min(...[0, 1].map(s => angle(f.p[P.hi[s]], f.p[P.kn[s]], f.p[P.an[s]]))))), lehn = md(fr.map(f => { const S = mid(f.p[11], f.p[12]), h = mid(f.p[23], f.p[24]); return Math.abs(Math.atan2(S[0] - h[0], h[1] - S[1])) * 180 / Math.PI; }));
    const kopf = md(fr.map(f => { const S = mid(f.p[11], f.p[12]), o = mid(f.p[7], f.p[8]); return (f.p[0][1] - o[1]) / Math.max(6 * px, S[1] - o[1]) * 100; })), hoch = md(E.map(e => e.hoch)), t = E[Math.floor(E.length / 2)].t;
    const m = [
      M('dhoehe', 'Höchste Handposition über der Hüfte', hoch, 'cm', -60, 14, 10, t, 1.1, null, ['Du dribbelst zu hoch', 'Der Ball ist lange in der Luft und leicht zu klauen.', 'Tiefes Dribbeln auf Kniehöhe, 3 × 30 Sekunden pro Hand.']),
      M('dtempo', 'Dribblings pro Sekunde', 1 / takt, '', 1.6, 4, .5, t, .9, ['Zu langsam', 'Du wartest auf den Ball, statt ihn hart nach unten zu drücken.', 'So fest wie möglich dribbeln, 20 Sekunden Vollgas, 20 Sekunden Pause. 5 Runden.'], null, 1),
      M('drhyth', 'Schwankung im Rhythmus', sd / takt * 100, '%', 0, 20, 15, t, .8, null, ['Ungleichmäßiger Rhythmus', 'Der Abstand zwischen deinen Dribblings schwankt stark.', 'Zu Musik mit festem Takt dribbeln, erst langsam, dann schneller.']),
      M('dstand', 'Kniewinkel', knie, '°', 95, 150, 14, t, 1, ['Sehr tief in den Knien', 'So tief kannst du dich kaum schnell bewegen.', 'Etwas höher kommen, bis du jederzeit loslaufen kannst.'], ['Du stehst zu aufrecht', 'Mit fast gestreckten Beinen bist du langsam und der Ball springt höher.', 'In die Grundstellung gehen: Knie beugen, Brust leicht vor, so 30 Sekunden dribbeln.']),
      M('dkopf', 'Kopf nach unten', kopf, '%', -60, 32, 14, t, .9, null, ['Blick auf den Ball', 'Dein Kopf ist gesenkt. So siehst du weder Mitspieler noch Gegner.', 'Beim Dribbeln laut die Finger ansagen, die dein Freund hochhält.'])
    ];
    const f = m.filter(x => x.s > .25).sort((x, y) => y.s - x.s);
    return { mode: 'drib', proMin: Math.round(60 / takt), anzahl: E.length, seite: anteil > .8 ? 'fast nur rechts' : anteil < .2 ? 'fast nur links' : Math.round(anteil * 100) + ' % rechts', sicher: true, metrics: m, faults: f.map(x => x.id),
      urteil: f.length ? ['Haltung', f[0].tip[0] + '. Fang damit an.'] : ['Sauber', 'Tief, schnell und gleichmäßig. Jetzt die schwache Hand und neue Moves.'], t0: t, tA: t, px, g: quant(fr.map(lowY), .85), x0: md(fr.map(hipX)), frames: fr };
  }

  // Klein und in cm speichern: Zeit in ms ab Absprung/Abwurf, Punkte relativ zu Boden und Hüfte
  const pack = r => r.frames.filter((_, i) => i % (r.frames.length > 90 ? 2 : 1) === 0)
    .map(f => [Math.round((f.t - r.t0) * 1000), ...KEEP.flatMap(k => [Math.round((f.p[k][0] - r.x0) / r.px), Math.round((r.g - f.p[k][1]) / r.px)])]);
  const unpack = a => ({ t: a[0] / 1000, p: Object.fromEntries(KEEP.map((k, i) => [k, [a[1 + 2 * i], a[2 + 2 * i]]])) });

  const DUNKS = [
    ['Einhändig', 15], ['Beidhändig', 22], ['Rückwärts (Reverse)', 22], ['Tomahawk', 27], ['Double Clutch', 32], ['360', 35], ['Windmill', 38], ['Durch die Beine', 48]
  ];
  root.Analyse = { dunk, wurf, drib, findMoment, pack, unpack, DUNKS, RING, UEBER_RING, angle };
})(typeof window === 'undefined' ? globalThis : window);
