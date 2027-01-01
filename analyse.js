// Auswertung: reine Rechenfunktionen ohne Oberfläche.
// Ein Frame ist {t, p}: t in Sekunden, p = 33 Körperpunkte [x, y, Sichtbarkeit] in Pixeln (y nach unten).
(function (root) {
  const RING = 305, UEBER_RING = 15, ZEHEN = 7, G = 981;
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
  const hipY = f => (f.p[23][1] + f.p[24][1]) / 2, hipX = f => (f.p[23][0] + f.p[24][0]) / 2;
  const footY = (f, s) => Math.max(f.p[P.he[s]][1], f.p[P.to[s]][1]);
  const lowY = f => Math.max(footY(f, 0), footY(f, 1));
  const rumpf = f => dist(mid(f.p[11], f.p[12]), mid(f.p[23], f.p[24]));
  const argMin = (fr, g, a = 0, b = fr.length - 1) => { let k = a; for (let i = a; i <= b; i++) if (g(fr[i]) < g(fr[k])) k = i; return k; };
  const at = (fr, t) => { let k = 0; fr.forEach((f, i) => { if (Math.abs(f.t - t) < Math.abs(fr[k].t - t)) k = i; }); return k; };
  const takt = fr => fr.length < 3 ? 1 : quant(fr.slice(1).map((f, i) => f.t - fr[i].t), .5); // üblicher Abstand zweier Bilder
  const sicht = (f, ...k) => Math.min(...k.map(i => f.p[i][2] ?? 1));

  // Springt die KI kurz auf eine andere Person, zählt nur der längste zusammenhängende Abschnitt
  function einePerson(fr) {
    const px = scaleOf(fr, 180), t = [[fr[0]]];
    for (let i = 1; i < fr.length; i++) { const d = Math.hypot(hipX(fr[i]) - hipX(fr[i - 1]), hipY(fr[i]) - hipY(fr[i - 1])) / px; if (d > 60 + 1100 * (fr[i].t - fr[i - 1].t)) t.push([]); t[t.length - 1].push(fr[i]); }
    if (t.length === 1) return fr; const lang = t.reduce((a, b) => b.length > a.length ? b : a), nah = (a, b) => dist([hipX(a), hipY(a)], [hipX(b), hipY(b)]) / px < 60 + 1100 * Math.abs(a.t - b.t), k = t.indexOf(lang);
    let out = lang; for (let i = k - 1; i >= 0; i--) if (nah(t[i][t[i].length - 1], out[0])) out = t[i].concat(out); for (let i = k + 1; i < t.length; i++) if (nah(t[i][0], out[out.length - 1])) out = out.concat(t[i]);
    return out;
  }
  // Ausreißer: springt ein Punkt für ein oder zwei Bilder weg und wieder zurück, wird er durch die Nachbarn ersetzt
  function putz(fr) {
    const px = scaleOf(fr, 180), out = fr.map(f => ({ t: f.t, p: f.p.map(q => [q[0], q[1], q[2] ?? 1]) })), n = fr.length;
    for (const b of [1, 2]) for (let i = 1; i + b < n; i++) {
      const A = out[i - 1], Z = out[i + b], dt = Z.t - A.t; if (dt > (b === 1 ? .1 : .075)) continue;
      const thr = (7 + 1900 * dt * dt) * px;
      for (let k = 0; k < 33; k++) for (const d of [0, 1]) {
        const a = A.p[k][d], z = Z.p[k][d]; let hoch = true, tief = true;
        for (let j = i; j < i + b; j++) { const v = out[j].p[k][d]; if (v < Math.max(a, z) + thr) hoch = false; if (v > Math.min(a, z) - thr) tief = false; }
        if (hoch || tief) for (let j = i; j < i + b; j++) { const u = (out[j].t - A.t) / dt; for (const e of [0, 1]) out[j].p[k][e] = A.p[k][e] + (Z.p[k][e] - A.p[k][e]) * u; }
      }
    }
    return out;
  }
  // Glättung: örtliche Parabel über 5 Bilder nach echter Zeit, erhält Scheitelpunkte und verträgt ungleiche Bildabstände
  function smooth(fr) {
    const n = fr.length; if (n < 7 || takt(fr) > .045) return fr;
    return fr.map((f, i) => {
      let a = Math.max(0, Math.min(n - 5, i - 2)); const w = []; let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0; const T = [0, 1, 2, 3, 4].map(j => fr[a + j].t - f.t);
      if (T[4] - T[0] > .3) return f;
      T.forEach(t => { S0++; S1 += t; S2 += t * t; S3 += t ** 3; S4 += t ** 4; });
      const D = S0 * (S2 * S4 - S3 * S3) - S1 * (S1 * S4 - S2 * S3) + S2 * (S1 * S3 - S2 * S2), A = (S2 * S4 - S3 * S3) / D, B = (S2 * S3 - S1 * S4) / D, C = (S1 * S3 - S2 * S2) / D; T.forEach(t => w.push(A + B * t + C * t * t));
      return { t: f.t, p: f.p.map((q, k) => [0, 1].map(d => w.reduce((s, c, j) => s + c * fr[a + j].p[k][d], 0)).concat(q[2])) };
    });
  }
  const sauber = raw => putz(einePerson(raw));
  // Wie stark zittern Hüfte und Füße (cm)? Ruhige Aufnahmen liegen bei 0,4 bis 0,6.
  const zittern = (roh, fr, px) => { const l = []; for (let i = 2; i < fr.length - 2; i++) for (const k of [23, 24, 27, 28, 29, 30, 31, 32]) l.push(dist(roh[i].p[k], fr[i].p[k]) / px); return l.length ? quant(l, .5) : 0; };
  // Für Anzeige und Speicher reichen 30 Bilder/s
  const duenn = fr => { let l = -9; return fr.filter(f => f.t - l > .025 && (l = f.t, true)); };
  // Pixel pro cm aus Oberschenkel, Unterschenkel und Rumpf (zusammen ca. 78 % der Körpergröße)
  function scaleOf(fr, cm) {
    const seg = (a, b) => Math.max(...[0, 1].map(s => quant(fr.map(f => dist(f.p[a[s]], f.p[b[s]])), .85)));
    return (seg(P.hi, P.kn) + seg(P.kn, P.an) + quant(fr.map(rumpf), .85)) / (.779 * cm);
  }
  // Gerade über die Zeit, die sich von oben an die Werte g legt (q nahe 1: nur die größten Werte zählen)
  // hart: einzelne weit abliegende Bilder verschieben die Gerade nicht
  function linie(l, g, q, hart) {
    const t0 = l[0].t, V = l.map(g), T = l.map(f => f.t - t0); let a = quant(V, .8), b = 0;
    for (let k = 0; k < (hart ? 25 : 14); k++) {
      let s = 0, x = 0, y = 0, xx = 0, xy = 0;
      for (let i = 0; i < V.length; i++) { const r = V[i] - a - b * T[i], w = hart ? (r > 0 ? q : 1 - q) / Math.max(1, Math.abs(r)) : r > 0 ? q : (1 - q) / (1 + Math.abs(r) * .02); s += w; x += w * T[i]; y += w * V[i]; xx += w * T[i] * T[i]; xy += w * T[i] * V[i]; }
      const D = s * xx - x * x; if (D < 1e-9) break; b = (s * xy - x * y) / D; a = (y - b * x) / s;
    }
    return t => a + b * (t - t0);
  }
  // Bodenlinie: legt sich von unten an die Füße. Kommt jemand näher oder geht weg, wandert der Boden im Bild.
  const bodenLinie = l => linie(l, lowY, .95);
  // Sichtbare Körperlänge (Beine und Rumpf) in einem Bild. Ihr Verlauf zeigt, ob jemand näher kommt.
  const laenge = f => Math.max(dist(f.p[23], f.p[25]), dist(f.p[24], f.p[26])) + Math.max(dist(f.p[25], f.p[27]), dist(f.p[26], f.p[28])) + rumpf(f);

  // Schneller erster Durchgang: wann passiert der Versuch?
  const findMoment = (fr, mode) => momente(fr, mode)[0];
  // Bis zu zwei Zeitpunkte: Klappt die genaue Messung beim ersten nicht (zum Beispiel nur Hände hoch zum Fangen), wird der zweite versucht.
  function momente(fr, mode) {
    const [t, w] = moment(fr, mode); try { const [u, v] = moment(fr.filter(f => Math.abs(f.t - t) > 1.2), mode); return v > .5 * w ? [t, u] : [t]; } catch { return [t]; }
  }
  function moment(fr, mode) {
    if (fr.length < 5) throw fehler('Ich sehe niemanden im Bild. Stell das Handy so auf, dass du von Kopf bis Fuß zu sehen bist, und achte auf helles Licht.');
    const A = fr[0].t, Z = fr[fr.length - 1].t, kand = [];
    if (mode === 'wurf') {
      const W = f => Math.max(...[0, 1].map(s => sicht(f, P.wr[s]) < .3 ? -9 : (f.p[P.sh[s]][1] - f.p[P.wr[s]][1]) / rumpf(f)));
      fr.forEach((f, i) => kand.push([W(f), f.t]));
    } else fr.forEach(f => {
      const nah = fr.filter(q => Math.abs(q.t - f.t) < 1.2 && q !== f); if (nah.length < 3) return;
      const h = (quant(nah.map(lowY), .7) - lowY(f)) / rumpf(f); if (h > 0) kand.push([h, f.t]);
    });
    if (!kand.length) throw fehler('Ich habe keinen Sprung erkannt. Lass beide Füße im Bild, auch bei der Landung.');
    const best = kand.reduce((a, b) => b[0] > a[0] ? b : a), ganz = kand.filter(k => k[1] > A + .5 && k[1] < Z - .35 && k[0] > .8 * best[0]);
    let k = best;
    // Liegt der höchste Punkt zu nah am Rand, zählt der beste vollständige. Bei mehreren Würfen zählt der erste vollständige.
    if (ganz.length && mode === 'wurf') { const e = ganz[0][1]; k = ganz.filter(q => q[1] < e + .5).reduce((a, b) => b[0] > a[0] ? b : a); }
    else if (ganz.length && !(best[1] > A + .5 && best[1] < Z - .35)) k = ganz.reduce((a, b) => b[0] > a[0] ? b : a);
    return [k[1], k[0]];
  }

  // Alle Sprünge der Aufnahme suchen, den höchsten vollständigen nehmen
  function jump(fr, cm) {
    const px = scaleOf(fr, cm), K = [];
    fr.forEach((f, i) => {
      const nah = fr.filter(q => q.t > f.t - 1.1 && q.t < f.t + .9), vor = nah.filter(q => q.t < f.t - .15); if (vor.length < 3) return;
      const F = bodenLinie(nah), lift = (F(f.t) - lowY(f)) / px, rise = (F(f.t) - hipY(f)) / px - quant(vor.map(q => (F(q.t) - hipY(q)) / px), .5);
      if (lift > 3) K.push({ i, w: lift + rise });
    });
    K.sort((a, b) => b.w - a.w); const J = [];
    for (const k of K) { if (J.length > 3 || k.w < .55 * K[0].w) break; if (J.some(j => Math.abs(fr[j.i].t - fr[k.i].t) < .5)) continue; const j = einSprung(fr, k.i, cm, px); if (j) { j.i = k.i; J.push(j); if (j.landed) break; } else J.push({ i: k.i, h: 0 }); }
    const gut = J.filter(j => j.h); const hoch = Math.max(...gut.map(j => j.h)); return gut.find(j => j.landed && j.h > .75 * hoch) || gut.find(j => j.h === hoch) || null;
  }
  function einSprung(fr, k, cm, px0) {
    const n = fr.length, dt = takt(fr); let apex = argMin(fr, hipY, at(fr, fr[k].t - .2), at(fr, fr[k].t + .2)); const tk = fr[apex].t;
    const nah = fr.filter(q => q.t > tk - 1.1 && q.t < tk + .9), F = bodenLinie(nah), eng = fr.filter(q => Math.abs(q.t - tk) < .5), px = eng.length > 5 ? scaleOf(eng, cm) : px0;
    // Bodenhöhe genau dort, wo der Fuß zuletzt stand bzw. zuerst landet. Beim schrägen Anlauf wandert der Boden im Bild.
    const stand = dir => {
      let erst = null; const oben = lowY(fr[apex]), min = oben + .5 * (F(tk) - oben), da = i => i >= 0 && i < n, wand = (F(tk + .3) - F(tk - .3)) / .6 * dir;
      for (let i = apex; da(i) && Math.abs(fr[i].t - tk) < .8; i += dir) {
        let m = i + dir; while (da(m + dir) && Math.abs(fr[m].t - fr[i].t) < .045) m += dir; const y = lowY(fr[i]); if (Math.abs(fr[da(m) ? m : i].t - fr[i].t) < Math.max(.03, dt * .9)) break;
        if (da(m) && y > min && ((lowY(fr[m]) - y) / Math.abs(fr[m].t - fr[i].t) - wand) / px < 80) { const l = []; for (let q = i; da(q) && Math.abs(fr[q].t - fr[i].t) < .07; q += dir) l.push(lowY(fr[q])); const e = [quant(l, .5), fr[i].t]; erst ||= e; let fest = true; for (let q = i; da(q) && Math.abs(fr[q].t - fr[i].t) < .11; q += dir) if (lowY(fr[q]) - e[0] - wand * Math.abs(fr[q].t - fr[i].t) > 6 * px) fest = false; if (fest || dt > .045) return e; }
      }
      return erst || [quant(fr.filter(q => q.t < tk).map(lowY).concat(lowY(fr[0])), .85), null];
    };
    const [g0] = stand(-1), [gL, tl] = stand(1), g1 = tl === null ? g0 : gL, g = t => g0 + (g1 - g0) * Math.max(-.5, Math.min(1.5, (t - tk + .33) / .66));
    // Zeitpunkt, an dem der Fuß die Höhe d über dem Boden kreuzt, zwischen zwei Bildern gerade verbunden
    const kreuz = (dir, gr, d) => { let i = apex; while (i + dir >= 0 && i + dir < n && lowY(fr[i]) < gr - d * px) i += dir; if (i === apex || lowY(fr[i]) < gr - d * px) return null; const a = gr - d * px - lowY(fr[i]), b = gr - d * px - lowY(fr[i - dir]); return { i, t: fr[i].t + (fr[i - dir].t - fr[i].t) * (a / ((a - b) || 1)) }; };
    const mitte = (dir, gr) => { const l = [4, 6, 9].map(d => kreuz(dir, gr, d)); if (!l[1]) return null; const v = l.filter(Boolean).map(q => q.t); return { i: l[1].i, t: v.reduce((a, b) => a + b, 0) / v.length }; };
    const O = mitte(-1, g0); if (!O) return null; const L = tl === null ? null : mitte(1, g1), landed = !!L, tO = O.t, tL = landed ? L.t : fr[n - 1].t, T = tL - tO; if (T < .12) return null;
    const y = t => { let i = 0; while (i < n - 2 && fr[i + 1].t < t) i++; const u = (t - fr[i].t) / (fr[i + 1].t - fr[i].t); return hipY(fr[i]) + (hipY(fr[i + 1]) - hipY(fr[i])) * u; };
    // Maßstab nahe am Absprung und nahe an der Landung, nicht über die ganze Aufnahme
    const um = fr.filter(f => f.t > tO - .4 && f.t < tL + .4), ml = um.length > 5 ? linie(um, laenge, .8, true) : () => px * .779 * cm, mass = t => ml(t) / (.779 * cm);
    let s0 = mass(tO), s1 = mass(tL); const sm = (s0 + s1) / 2, dr = Math.abs(s1 / s0 - 1); { const q = dr < .03 ? 0 : (dr - .03) / dr; s0 = sm + (s0 - sm) * q; s1 = sm + (s1 - sm) * q; }
    const D = 8; // So viel Höhe fehlt, weil die Zeit erst läuft, wenn der Fuß 4 bis 9 cm weg ist (an 98 Sprüngen auf Kraftmessplatten geeicht)
    // Parabel durch die Hüfte im sicheren Flug: Scheitelzeit, Höhe und Krümmung
    const flug = fr.filter(f => f.t > tO + .02 && f.t < tL - .02), dy = t => landed ? (g1 - g0) * (t - tO) / T : 0; let par = null;
    if (flug.length > 5) { let S = [0, 0, 0, 0, 0], Y = [0, 0, 0]; const m = (tO + tL) / 2; for (const f of flug) { const t = f.t - m, v = hipY(f) - dy(f.t); let q = 1; for (let e = 0; e < 5; e++) { S[e] += q; if (e < 3) Y[e] += v * q; q *= t; } }
      const det = (a, b, c, d, e, f, g, h, i) => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), Q = det(S[0], S[1], S[2], S[1], S[2], S[3], S[2], S[3], S[4]), a = det(Y[0], S[1], S[2], Y[1], S[2], S[3], Y[2], S[3], S[4]) / Q, b = det(S[0], Y[0], S[2], S[1], Y[1], S[3], S[2], Y[2], S[4]) / Q, c = det(S[0], S[1], Y[0], S[1], S[2], Y[1], S[2], S[3], Y[2]) / Q;
      if (c > 0) par = { t: m - b / (2 * c), y: a - b * b / (4 * c), px: 2 * c / G }; }
    const yA = hipY(fr[apex]), hO = (g0 - y(tO)) / s0;
    const hier = { landed, tO, tL, T, s0, s1, sm, g0, g1, apex, par, dt, hO };
    // Weg 1: Flugzeit. Wer in die Hocke landet, fliegt länger; der Unterschied der Hüfthöhe wird herausgerechnet.
    let hz = null, hw, delta = 0;
    if (landed) { delta = hO - (g1 - y(tL)) / s1; delta = Math.max(-4, Math.min(45, delta)); const q = delta; let lo = 0, hi = 200; for (let k = 0; k < 40; k++) { const h = (lo + hi) / 2; if (Math.sqrt(2 * h / G) + Math.sqrt(2 * Math.max(0, h + q) / G) < T) lo = h; else hi = h; } hz = lo + D; }
    // Weg 2: Weg der Hüfte, gemessen an der Körpergröße. Mit Landung zählt die Mitte zwischen Absprung und Landung, dann stört ein wandernder Boden nicht.
    hw = landed ? ((y(tO) + y(tL)) / 2 - yA) / sm - delta / 2 + D : (y(tO) - yA) / s0 + D;
    // Weg 3: Steigzeit vom Absprung bis zum Scheitel, braucht keine Landung
    const tA = par && Math.abs(par.t - fr[apex].t) < .12 ? par.t : fr[apex].t, hs = G * (tA - tO) ** 2 / 2 + D;
    // Zusammenführen nach Verlässlichkeit. Mit Landung zählen Flugzeit und Hüftweg, ohne Landung Hüftweg und Steigzeit.
    const vv = Math.sqrt(2 * G * Math.max(5, hz ?? hw)), sz = Math.hypot(G * T / 4 * (.35 * dt + .008), 2), sw = Math.hypot(.06 * hw, 2.5, vv * .18 * dt), ss = Math.hypot(G * Math.max(.1, tA - tO) * (.4 * dt + .012), 3);
    const misch = l => { const w = l.map(q => 1 / q[1] ** 2), S = w.reduce((a, b) => a + b, 0), h = l.reduce((a, q, i) => a + q[0] * w[i], 0) / S, ab = Math.max(...l.map(q => Math.abs(q[0] - h))); return { h, u: Math.hypot(1 / Math.sqrt(S), .8 * ab), ab: Math.abs(l[0][0] - l[1][0]) / Math.hypot(l[0][1], l[1][1]) }; };
    const haengt = landed && hz > hw * 1.3 + 6; // am Ring festgehalten: die Flugzeit ist zu lang
    const m = haengt ? { h: hw, u: Math.hypot(sw, 3), ab: 0 } : landed ? misch([[hz, sz], [hw, sw]]) : misch([[hw, sw * 1.3], [hs, ss]]);
    const anteil = par && landed && T > .45 && dt < .045 ? par.px / sm : 1;
    return Object.assign(hier, { hz, hw, hs, delta, tA, h: m.h, u: Math.hypot(m.u, 2.8 + 25 * Math.abs(s1 / s0 - 1)), g, streit: m.ab, haengt, anteil });
  }

  // Bodenkontakte eines Fußes im Anlauf. Der Boden darf im Bild wandern (g = Bodenhöhe zur Zeit t).
  function contacts(fr, s, g, px, end) {
    const out = []; let c = null;
    for (let i = 1; i <= end; i++) {
      const dt = fr[i].t - fr[i - 1].t || .016;
      const v = Math.abs(fr[i].p[P.an[s]][0] - fr[i - 1].p[P.an[s]][0]) / px / dt;
      const down = footY(fr[i], s) > g(fr[i].t) - 6 * px && v < 170;
      if (down) { if (c && fr[i].t - fr[c.b].t < Math.max(.05, dt * 1.5)) c.b = i; else { c = { s, a: i, b: i }; out.push(c); } }
    }
    return out.filter(c => fr[c.b].t - fr[c.a].t >= .045).map(c => ({ ...c, x: fr[Math.round((c.a + c.b) / 2)].p[P.an[s]][0] }));
  }
  // Wie weit ist der Oberkörper zur Kamera gedreht? 0 = genau von der Seite, 1 = frontal. Schulterbreite im Bild gegen Rumpflänge.
  const dreh = (fr, t, w = .2) => { const l = fr.filter(f => Math.abs(f.t - t) < w); return l.length ? Math.min(1, quant(l.map(f => Math.abs(f.p[11][0] - f.p[12][0]) / rumpf(f)), .5) / .8) : 0; };

  // Messwert mit Zielbereich. u = Messungenauigkeit: Gemeldet wird nur, was deutlich weiter daneben liegt.
  // unsicher = der Wert selbst taugt nichts (Gelenk verdeckt, Kamera schräg, zu wenige Bilder). o.klein / o.gross = false: nur diese Richtung ist unzuverlässig.
  const M = (id, name, v, unit, lo, hi, tol, t, w, zuKlein, zuGross, digits = 0, o = {}) => {
    const u = o.u || 0, klein = v < lo, d = klein ? lo - v : v > hi ? v - hi : 0, uns = !!(o.unsicher || d && (klein ? o.klein === false : o.gross === false));
    const s = uns || d <= u || d < .25 * tol || !(klein ? zuKlein : zuGross) ? 0 : Math.min(2.5, d / tol) * w / (1 + .5 * (u / tol) ** 2);
    return { id, name, v: +v.toFixed(digits), unit, lo, hi, tol, t, digits, s: +s.toFixed(2), tip: s ? (klein ? zuKlein : zuGross) : null, rat: !s && d && !uns ? (klein ? zuKlein : zuGross) : undefined, unsicher: uns, u: +u.toFixed(digits) };
  };
  const rang = m => m.filter(x => x.tip).sort((x, y) => y.s - x.s);

  function dunk(raw, prof) {
    const roh = sauber(raw), fr = smooth(roh), j = fr.length > 6 ? jump(fr, prof.cm) : null, dt = takt(fr), grob = dt > .045, zit = zittern(roh, fr, scaleOf(fr, prof.cm)); if (j) j.u = Math.hypot(j.u, 3 * Math.max(0, zit - .6));
    if (!j || j.h < 7) throw fehler('Ich habe keinen Sprung erkannt. Film von der Seite, das Handy steht fest, und lass Anlauf, Absprung und Landung ganz im Bild.');
    const px = j.sm, tO = j.tO, tA = fr[j.apex].t, reach = prof.reach || Math.round(prof.cm * 1.33), iO = at(fr, tO), iL = at(fr, j.tL);
    const win = (a, b) => fr.filter(f => f.t >= a && f.t <= b);
    // Boden im Anlauf: Gerade unter den Füßen, am letzten Kontakt auf die gemessene Höhe geschoben
    const vor = win(tO - 1.2, tO + .03), FL = vor.length > 5 ? bodenLinie(vor) : () => j.g0, vs = FL(tO) - j.g0, boden = t => FL(t) - vs * Math.max(0, 1 - (tO - t) / .5);
    const cs = [0, 1].flatMap(s => contacts(fr, s, boden, px, iO)).sort((a, b) => a.a - b.a), lastOf = s => cs.filter(c => c.s === s).pop();
    const L = lastOf(0), R = lastOf(1), lift = c => c ? fr[c.b].t : -9;
    // Steht beim Abheben ein Fuß deutlich tiefer als der andere, ist er das Absprungbein
    const tiefer = quant([-1, 0, 1].map(k => { const f = fr[Math.max(0, Math.min(fr.length - 1, iO + k))]; return (footY(f, 0) - footY(f, 1)) / px; }), .5), klar = Math.abs(tiefer) > 20;
    const beide = !klar && !!(L && R && Math.abs(lift(L) - lift(R)) < Math.max(.1, dt * 1.6));
    const s = klar ? (tiefer > 0 ? 0 : 1) : beide ? (L.a > R.a ? 0 : 1) : lift(L) > lift(R) ? 0 : 1, plant = s ? R : L;
    const a = at(fr, tO - .55), b = at(fr, tO - .2), lauf = win(tO - .85, tO + .06), LL = lauf.length > 4 ? linie(lauf, laenge, .7, true) : null, pl = LL ? LL(tO - .37) / (.779 * prof.cm) : px, run = b > a ? Math.abs(hipX(fr[b]) - hipX(fr[a])) / pl / 100 / (fr[b].t - fr[a].t) : 0;
    // Läuft jemand schräg zur Kamera, wird er größer oder kleiner. Dann ist der Weg im Bild kürzer als in echt.
    const gr = LL ? Math.abs(LL(tO) / LL(tO - .5) - 1) * 2 : 0;
    const schraeg = gr > .16 || dreh(fr, tO - .4, .25) > .55, front = dreh(fr, tO - .1, .15) > .62, stand = run < 1.2 && !(schraeg && plant && klar), m = [];
    const knee = (f, q) => angle(f.p[P.hi[q]], f.p[P.kn[q]], f.p[P.an[q]]), blind = (t, ...k) => { const l = fr.filter(f => Math.abs(f.t - t) < Math.max(.06, dt * 1.2)); return !l.length || quant(l.map(f => sicht(f, ...k)), .5) < .5; };
    // Einbeinig nach Messungen an College-Spielern, die 72 bis 78 cm springen (Sugiyama u. a. 2014, Tai u. a. 2020): Anlauf um 4 m/s und mehr, Bodenkontakt 0,23 s, tiefster Kniewinkel 139 Grad. Beidbeinig und Stand sind Faustwerte.
    if (!stand) {
      m.push(M('tempo', 'Anlauftempo', run, 'm/s', beide ? 2.8 : 3.3, 7.5, 1.5, tO - .4, .9,
        ['Anlauf zu langsam', 'Tempo ist Energie, die du in Höhe umwandelst. Im Moment kommst du fast aus dem Gehen.', 'Anlauf mit 5 bis 7 Schritten, die letzten drei immer schneller. 8 Wiederholungen ohne Ball.'],
        ['Anlauf zu schnell', 'So viel Tempo kannst du beim Absprung nicht mehr nach oben umlenken.', 'Einen Schritt weniger Anlauf nehmen und kontrolliert abspringen.'], 1, { u: .25 + .05 * run + dt * 2, unsicher: grob, klein: !schraeg, gross: gr < .3 }));
      // Reihenfolge der Bodenkontakte: letzter Schritt soll kürzer sein als der vorletzte
      const seq = []; cs.forEach(c => { const q = seq[seq.length - 1]; if (!q || q.s !== c.s) seq.push(c); });
      if (seq.length >= 3) {
        const n = seq.length, last = Math.abs(seq[n - 1].x - seq[n - 2].x), pen = Math.abs(seq[n - 2].x - seq[n - 3].x);
        if (last > 15 * px && pen > 15 * px && pen / last < 4) m.push(M('schritt', 'Vorletzter zu letztem Schritt', pen / last, '×', 1, 2.4, .35, fr[seq[n - 2].a].t, 1.1,
          ['Vorletzter Schritt zu kurz', 'Der vorletzte Schritt soll lang und tief sein, der letzte kurz und schnell. Nur so kommt dein Tempo nach oben.', 'Lang-kurz-Drill: aus drei Schritten abspringen und laut „laaang, kurz“ mitsprechen. 3 × 6.'],
          ['Vorletzter Schritt zu lang', 'Du bremst dich mit einem riesigen Schritt selbst aus.', 'Den vorletzten Schritt etwas kürzer setzen, Oberkörper aufrecht halten.'], 2, { u: pen / last * Math.hypot(9 * px / last, 9 * px / pen) + dt, unsicher: grob || schraeg }));
      }
      const vx = Math.abs(hipX(fr[iL]) - hipX(fr[iO])) / px / 100 / Math.max(.1, j.T), vz = Math.sqrt(2 * G * j.h) / 100;
      m.push(M('richtung', 'Nach vorne statt nach oben', vx / vz * 100, '%', 0, beide ? 85 : 100, 30, tO, 1,
        null, ['Du springst zu weit nach vorne', 'Ein großer Teil deiner Kraft geht in die Weite statt in die Höhe.', 'Absprungfuß etwas weiter vor den Körper setzen und Knie, Brust und Blick zum Ring ziehen.'], 0, { u: 8 }));
    }
    const kont = plant && fr[iO].t - fr[plant.b].t < Math.max(.12, dt * 2) ? plant : null, ct = kont ? (tO - fr[kont.a].t) * 1000 : 0;
    if (kont && !stand && ct > 90 && ct < 700) m.push(M('kontakt', 'Bodenkontakt beim Absprung', ct, 'ms', beide ? 180 : 120, beide ? 360 : 280, 90, fr[kont.a].t, 1,
      null, ['Zu lange am Boden', 'Du stehst beim Absprung zu lange, dabei verpufft die Spannung aus dem Anlauf.', 'Drop Jumps von einer niedrigen Stufe (30 cm): landen und sofort wieder hoch. 4 × 5, voll ausgeruht.'], 0, { u: 15 + dt * 900, unsicher: grob || !beide && ct > 320 }));
    // Tiefster Kniewinkel nur, solange das Absprungbein am Boden ist. In der Luft davor ist es beim Laufen immer stark gebeugt.
    const w = win(stand ? tO - .5 : kont ? Math.max(fr[kont.a].t, tO - .45) : tO - .2, tO + .01), kw = w.length ? w : [fr[iO]], kMin = quant(kw.map(f => knee(f, s)), kw.length > 5 ? .12 : 0), kMinF = kw.reduce((q, f) => Math.abs(knee(f, s) - kMin) < Math.abs(knee(q, s) - kMin) ? f : q);
    m.push(M('knie', 'Kniewinkel am tiefsten Punkt', kMin, '°', beide || stand ? 75 : 115, beide || stand ? 128 : 158, 18, kMinF.t, .9,
      ['Zu tief in den Knien', 'Aus so tiefer Beugung brauchst du zu lange nach oben.', 'Etwas höher bleiben. Vergleiche drei Sprünge mit unterschiedlicher Tiefe hier in der App.'],
      ['Knie zu steif', 'Du gehst kaum runter und verschenkst Kraft aus Oberschenkel und Hüfte.', 'Countermovement Jumps: zügig runter, sofort explosiv hoch. 4 × 5.'], 0, { u: 6 + dt * 90, unsicher: grob || front || blind(kMinF.t, P.hi[s], P.kn[s], P.an[s]) }));
    const ext = Math.max(...win(tO - .07 - dt / 2, tO + .08 + dt / 2).map(f => (knee(f, s) + angle(f.p[P.sh[s]], f.p[P.hi[s]], f.p[P.kn[s]])) / 2));
    m.push(M('streckung', 'Streckung beim Absprung', ext, '°', 158, 180, 14, tO, 1.1,
      ['Nicht ganz durchgestreckt', 'Hüfte und Knie sind noch gebeugt, wenn du den Boden verlässt. Die letzten Zentimeter Druck fehlen.', 'Sprünge mit Fokus „Boden wegdrücken bis in die Zehen“, dazu Hip Thrusts im Krafttraining.'], null, 0, { u: 4 + 2500 * dt * dt, unsicher: grob || front || blind(tO, P.hi[s], P.kn[s], P.an[s]) }));
    // Dunkhand = Hand, die am höchsten kommt. Ein verdeckter Arm ist nur geraten und zählt nicht, wenn der andere gut zu sehen ist.
    const luft = fr.slice(iO, iL + 1), sa = [0, 1].map(q => quant(luft.map(f => sicht(f, P.el[q], P.wr[q])), .5)), arme = sa[0] > sa[1] + .25 ? [0] : sa[1] > sa[0] + .25 ? [1] : [0, 1];
    const top = q => argMin(fr, f => f.p[P.ix[q]][1], iO, iL), hd = arme.reduce((x, y) => fr[top(y)].p[P.ix[y]][1] < fr[top(x)].p[P.ix[x]][1] ? y : x), hi = top(hd);
    const low = Math.max(...win(tO - .7, tO).flatMap(f => arme.map(q => f.p[P.wr[q]][1]))), ab = Math.min(...arme.map(q => fr[iO].p[P.wr[q]][1]));
    m.push(M('arme', 'Armschwung bis zum Absprung', (low - ab) / px / prof.cm * 100, '% der Größe', 28, 90, 12, tO - .15, 1,
      ['Zu wenig Armschwung', 'Die Arme bringen oft mehrere Zentimeter. Du nimmst sie kaum mit.', 'Erst ohne Ball, dann mit Tennisball: Arme hinter die Hüfte, dann beim Absprung schnell hoch.'], null, 0, { u: 4 + dt * 100, unsicher: grob || arme.every(q => blind(tO - .1, P.wr[q])) }));
    // Arm oben nur bewerten, wenn die Hand wirklich nach oben greift
    if (fr[hi].p[P.wr[hd]][1] < fr[hi].p[P.nose][1] - 5 * px) {
      const el = Math.max(...fr.filter(f => Math.abs(f.t - fr[hi].t) <= Math.max(.05, dt * 1.1)).map(f => angle(f.p[P.sh[hd]], f.p[P.el[hd]], f.p[P.wr[hd]]))), xa = blind(fr[hi].t, P.el[hd], P.wr[hd]);
      m.push(M('strecke', 'Armstreckung oben', el, '°', 150, 180, 20, fr[hi].t, 1,
        ['Arm oben nicht gestreckt', 'Dein Ellenbogen ist am höchsten Punkt noch gebeugt. Das kostet direkt Reichweite.', 'Ans Brett oder an eine Wandmarke springen und mit gestrecktem Arm so hoch wie möglich tippen.'], null, 0, { u: front ? 14 : 7, unsicher: xa }));
      // Die Hand steht oben ein Stück fast still. Als Zeitpunkt gilt die Mitte dieser Phase, je länger sie dauert, desto ungenauer.
      const nah = [hi, hi]; while (nah[0] > iO && fr[nah[0] - 1].p[P.ix[hd]][1] - fr[hi].p[P.ix[hd]][1] < 4 * px) nah[0]--; while (nah[1] < iL && fr[nah[1] + 1].p[P.ix[hd]][1] - fr[hi].p[P.ix[hd]][1] < 4 * px) nah[1]++;
      const ts = (fr[nah[0]].t + fr[nah[1]].t) / 2, br = (fr[nah[1]].t - fr[nah[0]].t) / 2;
      m.push(M('timing', 'Hand oben gegenüber Sprunghöhepunkt', (ts - tA) * 1000, 'ms', -90, 90, 70, fr[hi].t, 1,
        ['Hand zu früh oben', 'Deine Hand ist oben, bevor dein Körper am höchsten Punkt ist.', 'Den Ball länger unten lassen und erst im Steigen hochführen. Mit kleinem Ball üben.'],
        ['Hand zu spät oben', 'Du bist schon wieder auf dem Weg nach unten, wenn die Hand ankommt.', 'Ball schon beim Absprung hochführen, nicht erst in der Luft. Mit Tennis- oder Handball üben.'], 0, { u: Math.hypot(20 + dt * 600, br * 250), unsicher: grob || xa || j.haengt || br > .2 }));
    }
    // Wer springt, steht beim Abheben auf den Zehen. Gegenüber dem flachen Stand bringt das noch einmal etwa 7 cm (Mittel aus 98 vermessenen Sprüngen).
    const pot = reach + ZEHEN + j.h, hand = (j.g(fr[hi].t) - fr[hi].p[P.ix[hd]][1]) / px + 9, miss = Math.round(RING + UEBER_RING - pot), f = rang(m), schlimm = f[0] ? f[0].s : 0;
    let urteil;
    if (miss <= 0) urteil = ['Höhe reicht', f.some(x => x.id === 'timing' || x.id === 'strecke') ? 'Deine Sprunghöhe reicht rechnerisch für einen Dunk. Es liegt an Timing und Arm.' : 'Deine Sprunghöhe reicht rechnerisch für einen Dunk. Klappt er nicht, liegt es am Ball: Griff, Timing oder Mut.'];
    else if (schlimm >= .7) urteil = ['Technik', 'Rechnerisch fehlen noch ' + miss + ' cm, und in deiner Technik steckt Reserve. Fang mit dem größten Fehler an.'];
    else urteil = ['Kraft', 'Rechnerisch fehlen noch ' + miss + ' cm. Bei der Technik ist nichts grob falsch, jetzt zählt Sprungkraft.'];
    const groesse = Math.abs(j.anteil - 1) > .17;
    const grund = grob ? 'Das Video hat zu wenige Bilder pro Sekunde. Nimm am besten direkt in der App auf.' : groesse ? 'Deine Flugbahn passt nicht zu deiner Größe. Prüf im Profil, ob ' + prof.cm + ' cm stimmen.' : j.h > 105 ? 'Der Wert ist ungewöhnlich hoch. Prüf im Profil, ob deine Größe stimmt, und stell das Handy genau seitlich auf.'
      : !j.landed ? 'Die Landung fehlt im Bild. Lass die Aufnahme laufen, bis du wieder stehst.' : j.haengt ? 'Du warst länger in der Luft, als deine Höhe hergibt. Hast du dich am Ring festgehalten? Dann zählt nur der Weg nach oben.' : zit > 1.4 ? 'Die KI konnte deine Füße nur unruhig erkennen. Mehr Licht und ein freier Hintergrund helfen.' : j.streit > 1.6 ? 'Flugzeit und Weg der Hüfte passen nicht zusammen. Stell das Handy fest auf und film genau von der Seite.' : '';
    return {
      mode: 'dunk', jump: Math.round(j.h), spanne: Math.max(2, Math.round(j.u * (grund ? 1.3 : 1))), reach, pot: Math.round(pot), miss, hand: Math.round(hand), flug: +j.T.toFixed(2), sicher: !grund, grund,
      art: (stand ? 'aus dem Stand' : 'mit Anlauf') + ', ' + (beide || stand && !klar ? 'beidbeinig' : 'einbeinig'), metrics: m, faults: f.map(x => x.id), urteil,
      t0: tO, tA, px, g: j.g0, x0: hipX(fr[iO]), frames: duenn(fr)
    };
  }
  function wurf(raw, prof) {
    const roh = sauber(raw), fr = smooth(roh), dt = takt(fr), E = (f, s) => angle(f.p[P.sh[s]], f.p[P.el[s]], f.p[P.wr[s]]);
    const keiner = 'Ich habe keinen Wurf erkannt. Film von der Seite deiner Wurfhand, mit dem ganzen Körper im Bild, und lass die Hand nach dem Wurf kurz oben.'; if (fr.length < 8) throw fehler(keiner);
    // Der verdeckte Arm ist nur geraten: ist eine Seite klar besser zu sehen, zählt nur sie
    const klar = q => quant(roh.map(f => sicht(f, P.el[q], P.wr[q])), .5), K = [klar(0), klar(1)], seiten = K[0] > K[1] + .25 ? [0] : K[1] > K[0] + .25 ? [1] : [0, 1];
    // Wurf = Ellenbogen streckt sich schnell und die Hand kommt dabei über den Kopf
    const kand = [], n = fr.length;
    for (const q of seiten) for (let i = 1; i < n - 1; i++) {
      if (fr[i].p[P.wr[q]][1] > fr[i].p[P.sh[q]][1]) continue;
      let a = i, b = i; while (a > 0 && fr[i].t - fr[a].t < .055) a--; while (b < n - 1 && fr[b].t - fr[i].t < .055) b++;
      const v = (E(fr[b], q) - E(fr[a], q)) / (fr[b].t - fr[a].t); if (v < 180) continue;
      if (fr.some(f => f.t >= fr[i].t && f.t < fr[i].t + .25 && f.p[P.wr[q]][1] < f.p[P.nose][1] && E(f, q) > 120)) kand.push({ v, i, s: q, t: fr[i].t });
    }
    if (!kand.length) throw fehler(keiner);
    kand.sort((a, b) => b.v - a.v); const best = kand[0], A0 = fr[0].t, Z0 = fr[n - 1].t;
    // Mehrere Würfe in der Aufnahme: der erste vollständige zählt
    const spitzen = kand.filter((k, i) => k.s === best.s && k.v > .6 * best.v && !kand.some((q, j) => j < i && q.s === k.s && Math.abs(q.t - k.t) < .8)), ganz = spitzen.filter(k => k.t > A0 + .6 && k.t < Z0 - .25).sort((a, b) => a.t - b.t);
    const { i: k, s } = ganz[0] || best;
    // Abwurf: der Arm ist fast lang (155 Grad). Wird er nie so lang, zählt der Moment, in dem er sich nicht weiter streckt.
    let bis = k; while (bis < n - 1 && fr[bis + 1].t < fr[k].t + .25) bis++;
    const lang = Math.min(155, Math.max(...fr.slice(k, bis + 1).map(f => E(f, s))) - 3); let rel = k; while (rel < bis && E(fr[rel], s) < lang) rel++;
    const tR = fr[rel].t, win = (a, b) => fr.filter(f => f.t >= a && f.t <= b), um = win(tR - .6, tR + .5), px = scaleOf(um.length > 6 ? um : fr, prof.cm), grob = dt > .045;
    // Einzelne zittrige Bilder sollen keinen Tiefstwert machen: der zehntkleinste Teil zählt
    const tief = (l, g) => { const v = quant(l.map(g), l.length > 7 ? .1 : 0); return [v, l.reduce((q, f) => Math.abs(g(f) - v) < Math.abs(g(q) - v) ? f : q).t]; };
    const [set, tS] = tief(win(tR - .7, tR), f => E(f, s)), knee = f => angle(f.p[P.hi[s]], f.p[P.kn[s]], f.p[P.an[s]]), [kn, tK] = tief(win(tR - 1.1, tR), knee);
    const r = fr[rel], el = r.p[P.el[s]], wr = r.p[P.wr[s]], auf = Math.max(...win(tR - .02, tR + .1).map(f => E(f, s)));
    const arm = Math.atan2(el[1] - wr[1], Math.abs(wr[0] - el[0])) * 180 / Math.PI;
    const lean = quant(win(tR - .06, tR + .06).map(f => { const a = mid(f.p[11], f.p[12]), b = mid(f.p[23], f.p[24]); return Math.abs(Math.atan2(a[0] - b[0], b[1] - a[1])) * 180 / Math.PI; }), .5);
    // Nachhalten: Hand über dem Kopf, Arm lang. Kurze Aussetzer der KI bis 0,1 s zählen nicht.
    const oben = f => f.p[P.wr[s]][1] < f.p[P.nose][1] && E(f, s) > 125; let hold = rel; for (let i = rel + 1; i < n && fr[i].t - fr[hold].t < .1 + dt; i++) if (oben(fr[i])) hold = i;
    const holdMs = (fr[hold].t - tR) * 1000, amEnde = fr[n - 1].t - fr[hold].t < .12;
    const vor = win(tR - 1.2, tR - .1), g = quant((vor.length ? vor : fr).map(lowY), .85), ap = argMin(fr, hipY, at(fr, tR - .35), at(fr, tR + .4)), hoch = (g - lowY(fr[ap])) / px;
    const front = dreh(fr, tR - .2, .3), schief = front > .62, blind = (t, ...k) => quant(win(t - .1, t + .1).map(f => sicht(f, ...k)), .5) < .5, bein = [P.hi[s], P.kn[s], P.an[s]], ar = [P.el[s], P.wr[s]];
    // Bereiche nach Messungen an guten und schwächeren Werfern (Cabarkapa u. a. 2021): Ellenbogen 59 ± 9 Grad, Knie 104 bis 110 ± 11, ganzer Arm beim Abwurf 53 ± 8 (Unterarm rund 10 steiler)
    const m = [
      M('beuge', 'Ellenbogen in der Ausholposition', set, '°', 42, 95, 18, tS, 1,
        ['Ball zu nah am Körper', 'Dein Ellenbogen ist sehr eng gebeugt, der Ball startet zu weit hinten.', 'Vor dem Spiegel stoppen: Unterarm senkrecht, Ball über der Stirn. 20 Wiederholungen ohne Wurf.'],
        ['Arm zu früh offen', 'Du startest mit fast gestrecktem Arm und stößt den Ball eher.', 'Einhändige Würfe aus einem Meter Abstand, Ellenbogen etwa im rechten Winkel starten.'], 0, { u: 8, unsicher: schief || blind(tS, ...ar) }),
      M('knie', 'Kniewinkel am tiefsten Punkt', kn, '°', 85, 142, 18, tK, .9,
        ['Zu tief in den Knien', 'Das macht den Wurf langsam und unruhig.', 'Etwas weniger tief gehen und in einem Fluss hochkommen.'],
        ['Zu wenig aus den Beinen', 'Die Kraft kommt fast nur aus dem Arm. Dadurch werden weite Würfe kurz und ungenau.', 'Nah am Korb werfen und jede Wiederholung bewusst aus den Knien starten. 5 × 10.'], 0, { u: 6, unsicher: schief || blind(tK, ...bein) }),
      M('streck', 'Ellenbogen beim Abwurf', auf, '°', 150, 180, 15, tR, 1.1,
        ['Arm nicht durchgestreckt', 'Du lässt den Ball los, bevor dein Arm lang ist.', 'Nach jedem Wurf einfrieren und prüfen: Ellenbogen gestreckt und über Augenhöhe.'], null, 0, { u: 6 + dt * 60, unsicher: grob || schief || blind(tR, ...ar) }),
      M('arm', 'Unterarm beim Abwurf', arm, '°', 52, 88, 12, tR, 1.1,
        ['Wurf zu flach', 'Dein Unterarm zeigt mehr nach vorne als nach oben. Ein flacher Ball sieht einen kleineren Ring.', 'Über ein Hindernis werfen, zum Beispiel die ausgestreckte Hand deines Freundes.'], null, 0, { u: 4 + dt * 100, unsicher: grob || schief || blind(tR, ...ar) }),
      M('lehne', 'Oberkörper aus der Senkrechten', lean, '°', 0, 13, 8, tR, .8, null,
        ['Oberkörper kippt', 'Du lehnst dich beim Wurf vor oder zurück. Das verändert jedes Mal die Länge.', 'Auf derselben Stelle landen, auf der du abspringst. Markier sie mit Tape.'], 0, { u: 3 })
    ];
    if (!amEnde || holdMs >= 350) m.push(M('nach', 'Hand bleibt oben', holdMs, 'ms', 350, 5000, 200, Math.min(fr[n - 1].t, tR + .2), .8,
      ['Hand fällt zu früh', 'Du ziehst die Wurfhand sofort runter, dabei verreißt der Ball leicht.', 'Hand oben lassen, bis der Ball den Ring berührt.'], null, 0, { u: 40 + dt * 1000, unsicher: schief || blind(tR + .2, ...ar) }));
    if (hoch > 8) m.push(M('sync', 'Abwurf gegenüber Sprunghöhepunkt', (tR - fr[ap].t) * 1000, 'ms', -170, 50, 80, tR, .9,
      ['Abwurf sehr früh im Sprung', 'Der Ball ist schon weg, während du noch stark steigst.', 'Einen Moment länger warten und kurz vor dem höchsten Punkt loslassen.'],
      ['Abwurf zu spät', 'Du fällst schon wieder. Die Kraft aus den Beinen ist dann weg.', 'Früher abdrücken: Ball und Beine gehen gleichzeitig hoch.'], 0, { u: 25 + dt * 900 }));
    const f = rang(m), grund = grob ? 'Das Video hat zu wenige Bilder pro Sekunde. Nimm am besten direkt in der App auf.' : schief ? 'Du bist schräg oder von vorne zu sehen. Stell das Handy genau auf die Seite deiner Wurfhand, dann stimmen die Winkel.' : '';
    return {
      mode: 'wurf', abwurf: Math.round((g - r.p[P.ix[s]][1]) / px + 6), hand: s ? 'rechts' : 'links', sicher: !grund, grund, metrics: m, faults: f.map(x => x.id),
      urteil: f.length ? ['Größter Fehler', f[0].tip[0]] : ['Sauber', 'Alle sicher gemessenen Werte liegen im Zielbereich. Jetzt geht es darum, dass jeder Wurf gleich aussieht.'],
      t0: tR, tA: tR, px, g, x0: hipX(r), frames: duenn(fr)
    };
  }

  // Dribblings einer Hand: schnelle Wege nach unten. Langsames Mitschwingen der freien Hand zählt nicht.
  function schlaege(fr, px, s) {
    // Leicht glätten: Gewicht fällt über 70 ms auf null, bei 20 Bildern/s also Nachbarn halb so stark
    const h = fr.map(f => (hipY(f) - f.p[P.wr[s]][1]) / px), B = Math.max(.07, takt(fr) * 1.6), g = h.map((_, i) => { let S = 0, W = 0; for (let k = Math.max(0, i - 5); k <= Math.min(h.length - 1, i + 5); k++) { const w = 1 - Math.abs(fr[k].t - fr[i].t) / B; if (w > 0) { S += w * h[k]; W += w; } } return S / W; });
    const out = [], R = 3.5; let hoch = g[0], iH = 0, tief = g[0], iT = 0, runter = false;
    for (let i = 1; i <= g.length; i++) {
      const v = i < g.length ? g[i] : runter ? tief + R + 1 : hoch, rand = i === g.length;
      if (runter) { if (v < tief) { tief = v; iT = i; } if (v > tief + R) { let tempo = 0; for (let q = iH; q < iT; q++) tempo = Math.max(tempo, (g[q] - g[q + 1]) / Math.max(.02, fr[q + 1].t - fr[q].t)); if (fr[iT].t - fr[iH].t > .085) out.push({ s, i: iT, t: fr[iT].t, hoch, hub: hoch - tief, tempo, rand: rand || iH === 0 }); runter = false; hoch = v; iH = i; } }
      else { if (v > hoch) { hoch = v; iH = i; } if (v < hoch - R) { runter = true; tief = v; iT = i; } }
    }
    return out;
  }
  function drib(raw, prof) {
    const fr = sauber(raw), px = scaleOf(fr, prof.cm), md = a => quant(a, .5), dt = takt(fr), K = [0, 1].map(s => quant(fr.map(f => sicht(f, P.wr[s])), .5)), verdeckt = Math.min(...K) < .4 && Math.abs(K[0] - K[1]) > .3, haende = verdeckt ? [K[0] > K[1] ? 0 : 1] : [0, 1], // eine dauernd verdeckte Hand ist nur geraten
      alle = haende.flatMap(s => schlaege(fr, px, s)).filter(e => e.hoch < 55 && e.hub < 70 && e.hoch - e.hub < 15).sort((a, b) => a.t - b.t); // Hand über Schulterhöhe ist Wurf oder Fangen. Beim Dribbeln geht sie bis etwa Hüfthöhe runter, der Schutzarm bleibt oben.
    const kraft = alle.map(e => e.hub * e.tempo).sort((a, b) => b - a), ref = kraft.length ? quant(kraft.slice(0, Math.ceil(kraft.length / 2)), .5) : 0, typ = quant(alle.filter(e => e.hub * e.tempo > .3 * ref).map(e => e.hub).concat(0), .5), ev = alle.filter(e => e.hub > (e.rand ? .6 * typ : 4) && e.hub * e.tempo > .14 * ref);
    const E = []; for (const e of ev) { const l = E[E.length - 1]; if (l && e.t - l.t < .17) { if (e.hub * e.tempo > l.hub * l.tempo) E[E.length - 1] = e; } else E.push(e); }
    if (E.length < 5) throw fehler('Ich habe zu wenig Dribblings erkannt. Film schräg von vorne, dribble 10 Sekunden am Stück und bleib mit Händen und Füßen im Bild.');
    const roh = E.slice(1).map((e, i) => e.t - E[i].t).filter(v => v < 1.6), takt0 = md(roh.length ? roh : [1]), iv = roh.filter(v => v > .55 * takt0 && v < 1.6 * takt0), sd = 1.48 * md(iv.map(v => Math.abs(v - takt0))), rechts = E.filter(e => e.s === 1).length, anteil = rechts / E.length;
    const wild = sd > .25 * takt0, jeSchlag = wild ? roh.reduce((a, b) => a + b, 0) / roh.length : takt0; // unregelmäßig: Mittel statt mittlerer Wert
    // Von vorne wirken gebeugte Knie gerade. Ob jemand wirklich aufrecht steht, zeigt dann die Höhe der Hüfte über den Knöcheln.
    const knie = md(fr.map(f => Math.min(...[0, 1].map(s => angle(f.p[P.hi[s]], f.p[P.kn[s]], f.p[P.an[s]]))))), hoeh = md(fr.map(f => (Math.max(f.p[27][1], f.p[28][1]) - hipY(f)) / (.491 * prof.cm * px)));
    const kopf = md(fr.map(f => { const S = mid(f.p[11], f.p[12]), o = mid(f.p[7], f.p[8]); return (f.p[0][1] - o[1]) / Math.max(6 * px, S[1] - o[1]) * 100; })), hoch = md(E.map(e => e.hoch)), t = E[Math.floor(E.length / 2)].t;
    const m = [
      M('dhoehe', 'Höchste Handposition über der Hüfte', hoch, 'cm', -60, 14, 10, t, 1.1, null, ['Du dribbelst zu hoch', 'Der Ball ist lange in der Luft und leicht zu klauen.', 'Tiefes Dribbeln auf Kniehöhe, 3 × 30 Sekunden pro Hand.'], 0, { u: 3 }),
      M('dtempo', 'Dribblings pro Sekunde', 1 / jeSchlag, '', 1.6, 4, .5, t, .9, ['Zu langsam', 'Du wartest auf den Ball, statt ihn hart nach unten zu drücken.', 'So fest wie möglich dribbeln, 20 Sekunden Vollgas, 20 Sekunden Pause. 5 Runden.'], null, 1, { u: .1 }),
      M('drhyth', 'Schwankung im Rhythmus', sd / takt0 * 100, '%', 0, 20, 15, t, .8, null, ['Ungleichmäßiger Rhythmus', 'Der Abstand zwischen deinen Dribblings schwankt stark.', 'Zu Musik mit festem Takt dribbeln, erst langsam, dann schneller.'], 0, { u: 3 + 40 * dt / takt0, unsicher: iv.length < 5, gross: !verdeckt }),
      M('dstand', 'Kniewinkel', knie, '°', 95, 150, 14, t, 1, ['Sehr tief in den Knien', 'So tief kannst du dich kaum schnell bewegen.', 'Etwas höher kommen, bis du jederzeit loslaufen kannst.'], ['Du stehst zu aufrecht', 'Mit fast gestreckten Beinen bist du langsam und der Ball springt höher.', 'In die Grundstellung gehen: Knie beugen, Brust leicht vor, so 30 Sekunden dribbeln.'], 0, { u: 6, gross: hoeh > .95 }),
      M('dkopf', 'Kopf nach unten', kopf, '%', -60, 32, 14, t, .9, null, ['Blick auf den Ball', 'Dein Kopf ist gesenkt. So siehst du weder Mitspieler noch Gegner.', 'Beim Dribbeln laut die Finger ansagen, die dein Freund hochhält.'], 0, { u: 6, unsicher: quant(fr.map(f => sicht(f, 0)), .5) < .5 })
    ];
    const f = rang(m), grund = iv.length < 4 || sd > .45 * takt0 ? 'Ich habe nur einzelne Dribblings erkannt. Dribble 10 Sekunden ohne Pause und bleib mit Händen und Füßen im Bild.' : verdeckt && wild ? 'Eine Hand war fast immer verdeckt. Film schräg von vorne, dann zählen beide Hände.' : '';
    return { mode: 'drib', proMin: Math.round(60 / jeSchlag), anzahl: E.length, seite: anteil > .8 ? 'fast nur rechts' : anteil < .2 ? 'fast nur links' : Math.round(anteil * 100) + ' % rechts', sicher: !grund, grund, metrics: m, faults: f.map(x => x.id),
      urteil: f.length ? ['Haltung', f[0].tip[0] + '. Fang damit an.'] : ['Sauber', 'Tief, schnell und gleichmäßig. Jetzt die schwache Hand und neue Moves.'], t0: t, tA: t, px, g: quant(fr.map(lowY), .85), x0: md(fr.map(hipX)), frames: duenn(fr) };
  }

  // Wo lohnen sich mehr Bilder? Erst grob messen, dann nur rund um Absprung und Landung bzw. Abwurf nachlegen.
  function fein(raw, mode, prof) {
    try {
      if (mode === 'wurf') { const r = wurf(raw, prof); return [[r.t0 - .12, r.t0 + .1]]; }
      const j = jump(smooth(sauber(raw)), prof.cm); return j ? [[j.tO - .1, j.tO + .07]].concat(j.landed ? [[j.tL - .07, j.tL + .08]] : []) : [];
    } catch { return []; }
  }

  // Klein und in cm speichern: Zeit in ms ab Absprung/Abwurf, Punkte relativ zu Boden und Hüfte
  const pack = r => r.frames.filter((_, i) => i % (r.frames.length > 90 ? 2 : 1) === 0)
    .map(f => [Math.round((f.t - r.t0) * 1000), ...KEEP.flatMap(k => [Math.round((f.p[k][0] - r.x0) / r.px), Math.round((r.g - f.p[k][1]) / r.px)])]);
  const unpack = a => ({ t: a[0] / 1000, p: Object.fromEntries(KEEP.map((k, i) => [k, [a[1 + 2 * i], a[2 + 2 * i]]])) });

  const DUNKS = [
    ['Einhändig', 15], ['Beidhändig', 22], ['Rückwärts (Reverse)', 22], ['Tomahawk', 27], ['Double Clutch', 32], ['360', 35], ['Windmill', 38], ['Durch die Beine', 48]
  ];
  root.Analyse = { dunk, wurf, drib, findMoment, momente, fein, pack, unpack, DUNKS, RING, UEBER_RING, ZEHEN, angle };
})(typeof window === 'undefined' ? globalThis : window);
