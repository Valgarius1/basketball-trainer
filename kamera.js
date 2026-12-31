// Aufnahmehilfe. Kamera = reine Entscheidungen (läuft auch in Node), Ansage = Stimme und Töne.
// Eingabe pro Bild: { t, p, b, h, redet }: t in Sekunden, p = 33 Punkte [x, y, Sicherheit], null = niemand da,
// undefined = in diesem Takt nicht hingeschaut. redet = die Stimme spricht gerade.
(function (root) {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.round(q * (s.length - 1))]; };
  const weite = a => Math.max(...a) - Math.min(...a);
  // platz: so viel Körpergrößen Höhe braucht die Bewegung ab dem Boden. klein: kleinste brauchbare Größe, gemessen an der langen Bildseite.
  const ART = { dunk: { platz: 1.65, klein: .13, ruhe: .1, max: 12 }, wurf: { platz: 1.35, klein: .16, ruhe: .1, max: 12 }, drib: { platz: 1.04, klein: .26, ruhe: .17, max: 10 } };
  const LOS = { dunk: 'Passt. Los nach dem Ton.', wurf: 'Passt. Wirf nach dem Ton.', drib: 'Passt. Dribbel nach dem Ton.' };
  // Hinweis im Bild, Ansage, Ansage wenn es nach ein paar Sekunden immer noch so ist
  const TEXT = {
    niemand: ['Ich sehe niemanden', 'Ich sehe dich nicht.'], quer: ['Dreh das Handy hochkant', 'Dreh das Handy hochkant.'],
    nah: ['Weiter weg', 'Weiter weg.', 'Noch weiter weg.'], platz: ['Weiter weg, du brauchst Platz nach oben', 'Weiter weg.', 'Noch weiter weg.'],
    fuss: ['Ich sehe deine Füße nicht, geh weiter weg', 'Ich sehe deine Füße nicht. Weiter weg.', 'Noch weiter weg.'], kopf: ['Ich sehe deinen Kopf nicht, geh weiter weg', 'Ich sehe deinen Kopf nicht. Weiter weg.', 'Noch weiter weg.'],
    unklar: ['Ich erkenne dich schlecht', 'Ich erkenne dich schlecht.'], fern: ['Näher ran', 'Näher ran.', 'Noch näher ran.'], mitte: ['Mehr zur Mitte', 'Mehr zur Mitte.'],
    seite: ['Stell das Handy seitlich oder dreh dich zum Korb', 'Stell das Handy seitlich.'],
    passt: ['Passt, du kannst aufnehmen', 'Passt.'], steh: ['Passt, bleib kurz stehen', 'Bleib kurz stehen.']
  };
  const WEITER = ['nah', 'platz', 'fuss', 'kopf'];

  // Was man aus einem Bild braucht. L = Körpergröße in Pixeln aus Rumpf und Beinen, stimmt auch in der Hocke
  function masse(p) {
    const s = mid(p[11], p[12]), u = mid(p[23], p[24]), r = dist(s, u) || 1, bein = Math.max(dist(p[23], p[25]) + dist(p[25], p[27]), dist(p[24], p[26]) + dist(p[26], p[28]));
    const arm = [0, 1].map(i => { const a = p[11 + i], e = p[13 + i], w = p[15 + i], n = dist(a, e) * dist(e, w) || 1, k = ((a[0] - e[0]) * (w[0] - e[0]) + (a[1] - e[1]) * (w[1] - e[1])) / n; return { hoch: a[1] - w[1], grad: Math.acos(Math.max(-1, Math.min(1, k))) * 57.3 }; }).sort((a, b) => b.hoch - a.hoch)[0];
    return { L: (r + bein) / .779, r, x: u[0], hue: u[1], tief: Math.max(p[27][1], p[28][1], p[29][1], p[30][1], p[31][1], p[32][1]), breit: dist(p[11], p[12]) / r, huefte: dist(p[23], p[24]) / r, arm, liegt: Math.abs(s[0] - u[0]) > 1.7 * Math.abs(s[1] - u[1]) };
  }
  const beine = p => [[25, 27], [26, 28]].some(s => s.every(k => p[k][2] > .5));

  // Verrutscht die Erkennung, stimmen Reihenfolge und Verhältnisse des Körpers nicht. Darauf darf kein Start und keine Ansage zur Richtung beruhen.
  const glaubhaft = (p, m) => { const s = mid(p[11], p[12])[1], k = mid(p[27], p[28])[1], h = (k - p[0][1]) / m.L; return h > .5 && h < 1.05 && p[0][1] < s && m.hue - s > .14 * m.L && k - m.hue > .2 * m.L && m.breit < .95 && m.huefte < .75 && m.r < .43 * m.L; };
  // Passt die Person ins Bild? vor = bisheriger Hinweis, er bekommt etwas Spielraum, damit an der Grenze nichts flackert
  function pruefe(p, b, h, art, vor) {
    if (!p) return 'niemand'; const A = ART[art] || ART.dunk, m = masse(p), L = beine(p) ? m.L : Math.max(m.L, m.r / .33), hy = k => vor === k ? 1 : 0;
    if (m.liegt && [0, 11, 12, 23, 24, 27, 28].every(k => p[k][2] > .7) && dist(p[0], mid(p[27], p[28])) > .7 * m.L && m.r < .42 * m.L && m.r > .22 * m.L && Math.abs(p[0][0] - mid(p[27], p[28])[0]) > 1.5 * Math.abs(p[0][1] - mid(p[27], p[28])[1])) return 'quer';
    if (beine(p) && !glaubhaft(p, m)) return 'unklar';
    const fuss = beine(p) && m.tief < h * (.985 - .015 * hy('fuss')), kopf = [0, 7, 8].some(k => p[k][2] > .5) && p[0][1] > h * (.01 + .02 * hy('kopf'));
    if (L > h * (.95 - .06 * hy('nah'))) return 'nah';
    if (!fuss) return L > h * .72 ? 'nah' : 'fuss'; if (!kopf) return 'kopf';
    const xs = [11, 12, 23, 24, 25, 26, 27, 28].map(k => p[k][0]), rand = b * .012 + L * (art === 'dunk' ? 0 : .1) + L * .05 * hy('mitte');
    if (Math.min(...xs) < rand || Math.max(...xs) > b - rand) return 'mitte';
    if (L < Math.max(b, h) * A.klein * (1 + .12 * hy('fern'))) return 'fern';
    if (m.tief - A.platz * L < h * .05 * hy('platz')) return 'platz';
    return 'passt';
  }

  function neu(art, opt = {}) {
    const A = ART[art] || ART.dunk;
    let zustand = 'suchen', auto = opt.auto !== false, blind = false;
    let kand = 'niemand', kandT = null, zeig = null, zeigT = 0, sagT = -99, sagK = null, oft = 0; // Hinweis mit Beruhigung
    let spur = [], anfang = null, losT = 0, sperre = 0, seiteT = null, nahT = null;
    let t0 = 0, basis = null, lauf = [], oben = null, ende = null, grund = '', gesagt5 = false;

    const wahl = (key, t) => { // Hinweis erst wechseln, wenn er kurz stabil ist
      if (key !== kand) { kand = key; kandT = t; } kandT ??= t;
      if (zeig === null || (kand !== zeig && t - kandT >= .35)) { if (WEITER.includes(kand) && WEITER.includes(zeig)) { zeig = kand; } else { zeig = kand; zeigT = kandT; oft = 0; } }
    };
    const ruhig = t => { // 1,5 s fast ohne Bewegung, sonst läuft nur jemand vorbei oder das Handy wird noch gestellt
      let s = spur.filter(q => q.t > t - 1.75); if (s.length < 4) s = spur.slice(-4); if (s.length < 4 || t - s[0].t < 1.4 || s.filter(q => !q.ok).length > (s.length > 8 ? 1 : 0)) return false;
      const L = quant(s.map(q => q.L), .5), i = s.length > 8 ? .06 : 0, w = k => quant(s.map(q => q[k]), 1 - i) - quant(s.map(q => q[k]), i);
      return w('x') < A.ruhe * L && w('hue') < A.ruhe * L && w('L') < .11 * L;
    };
    // Sprung: Füße und Hüfte gehen zusammen hoch und kommen wieder runter. Wer nur weggeht, kommt nicht wieder runter.
    const sprung = q => {
      const vor = lauf.filter(a => a.t > q.t - 1.1 && a.t < q.t - .1);
      if (!oben) {
        const B = vor.length > 1 ? { tief: quant(vor.map(a => a.tief), .8), hue: quant(vor.map(a => a.hue), .5) } : basis && Math.abs(basis.L / q.L - 1) < .3 ? basis : null;
        if (B && (B.tief - q.tief) / q.L > .16 && (B.hue - q.hue) / q.L > .1) oben = { t: q.t, tief: q.tief, boden: B.tief, hub: (B.tief - q.tief) / q.L };
      } else if (q.tief < oben.tief) { oben.hub = Math.max(oben.hub, (oben.boden - q.tief) / q.L); oben.tief = q.tief; }
      else if (q.tief > oben.tief + .55 * (oben.boden - oben.tief)) { ende = q.t + 1; grund = 'sprung'; }
      else if (q.t - oben.t > 1.4) oben = null;
    };

    function bild(e) {
      const t = e.t, r = { zustand, hinweis: '', ansage: null, ton: null, start: false, stopp: false, abbruch: false, ok: false }; anfang ??= t;
      if (zustand === 'laeuft') {
        const s = t - t0, max = A.max;
        if (e.p) { const q = { t, ...masse(e.p) }; if (beine(e.p) && !ende) { if (art === 'dunk') sprung(q); else if (art === 'wurf' && s > .3 && q.arm.hoch > .2 * q.L && q.arm.grad > 125) { ende = t + 1.6; grund = 'wurf'; } } lauf.push(q); if (lauf.length > 90) lauf.shift(); }
        else if (oben && !ende && t - oben.t > 1.4 && lauf[lauf.length - 1].t < t - .9) { if (oben.hub > .3) { ende = t + .4; grund = 'sprung'; } else oben = null; } // nach dem Absprung aus dem Bild geflogen
        if (art === 'drib' && !gesagt5 && s >= max - 5.2) { gesagt5 = true; r.ansage = 'Noch 5'; }
        r.hinweis = 'Aufnahme läuft, ' + Math.max(0, Math.floor(s)) + ' s'; r.ok = true;
        if ((ende && t >= ende) || s >= max) { grund = ende && t >= ende ? grund : 'zeit'; zustand = 'fertig'; r.stopp = true; r.grund = grund; r.hinweis = 'Aufnahme fertig'; }
        r.zustand = zustand; return r;
      }
      if (zustand === 'fertig') { r.hinweis = 'Aufnahme fertig'; return r; }
      let q = null;
      if (e.p !== undefined) {
        let k = pruefe(e.p, e.b, e.h, art, zeig === 'steh' || zeig === 'seite' ? 'passt' : zeig);
        if (e.p) { q = { t, ok: k === 'passt', ...masse(e.p) }; spur.push(q); while (spur[0].t < t - 3.2) spur.shift(); }
        // Beim Wurf steht der Spieler schon richtig. Beim Dunk schaut er im Stehen oft zum Handy, da zählt erst der Anlauf (siehe vonVorne).
        if (k === 'passt' && art === 'wurf' && (seiteT === null || t - seiteT < 6)) { const s = spur.filter(a => a.t > t - 1.6); if (s.length > 3 && t - s[0].t > 1 && quant(s.map(a => a.breit), .3) > .6 && quant(s.map(a => a.huefte), .3) > .36) k = 'seite'; }
        if (k === 'passt' && auto) k = 'steh';
        wahl(k, t);
      }
      if (zeig === null) { r.hinweis = 'KI wird geladen …'; return r; }
      if (zustand === 'los') {
        // Kommt jemand direkt vor die Kamera, war es ein Fehlstart. Losgehen ist erlaubt, der Anlauf beginnt oft außerhalb.
        const nah = q && q.L > e.h * .95; nahT = nah ? nahT ?? t : e.p === undefined ? nahT : null;
        if (nahT !== null && t - nahT > .4) { zustand = 'suchen'; sperre = t + 3; nahT = null; r.abbruch = true; }
        else { r.hinweis = 'Los nach dem Ton'; r.ok = true; if ((t - losT > 1.2 && !e.redet) || t - losT > 3.6) r.start = true; r.zustand = zustand; return r; }
      }
      const passt = zeig === 'passt' || zeig === 'steh'; r.hinweis = TEXT[zeig][0]; r.ok = passt;
      if (auto && zeig === 'steh' && t > sperre && t - anfang > 1.5 && !e.redet && ruhig(t)) {
        zustand = 'los'; losT = sagT = t; sagK = 'los'; const s = spur.filter(a => a.t > t - 1.6); basis = { L: quant(s.map(a => a.L), .5), tief: quant(s.map(a => a.tief), .5), hue: quant(s.map(a => a.hue), .5) };
        r.zustand = zustand; r.hinweis = 'Los nach dem Ton'; r.ansage = LOS[art]; r.neu = true; return r;
      }
      // Ansagen: nur Stabiles, nie dazwischenreden, mit Abstand. Wer stehen bleibt und noch falsch steht, hört es nach 7 s nochmal.
      const lang = t - zeigT, erst = zeig === 'steh' ? 3 : zeig === 'quer' || zeig === 'unklar' ? 2.5 : zeig === 'niemand' ? 2.5 : 1, gleich = zeig === sagK || (WEITER.includes(zeig) && WEITER.includes(sagK));
      if (!e.redet && e.p !== undefined && kand === zeig && lang >= erst && t - sagT >= (gleich ? (zeig === 'niemand' ? 15 : 7) : 3.5) && !(gleich && zeig === 'passt') && oft < 4) {
        const T = TEXT[zeig]; r.ansage = gleich && T[2] ? (WEITER.includes(zeig) && e.b > e.h && oft > 1 ? 'Dreh das Handy hochkant.' : T[2]) : T[1];
        sagT = t; sagK = zeig; oft++; if (zeig === 'seite') seiteT ??= t;
      }
      return r;
    }
    return {
      bild, get zustand() { return zustand; }, get hinweis() { return zeig; }, get auto() { return auto; }, set auto(a) { auto = !!a; if (!auto && zustand === 'los') zustand = 'suchen'; }, get blind() { return blind; }, set blind(b) { blind = !!b; },
      beginn(t) { zustand = 'laeuft'; t0 = t; lauf = []; oben = ende = null; gesagt5 = false; if (!basis && spur.length) { const q = spur[spur.length - 1]; if (q.ok && q.t > t - 1) basis = q; } },
      // Nach dem Dunk: Schultern durchgehend breit und kaum Weg quer durchs Bild heißt, die Kamera stand vor oder hinter dem Spieler
      vonVorne() { const l = lauf.filter(q => q.L > 0).slice(-14); return art === 'dunk' && grund === 'sprung' && l.length > 5 && quant(l.map(q => q.breit), .25) > .55 && weite(l.map(q => q.x)) < .9 * quant(l.map(q => q.L), .5); }
    };
  }
  // Pause zwischen zwei Blicken während der Aufnahme in ms: höchstens 5 pro Sekunde und höchstens ein Drittel der Rechenzeit. 0 = lieber gar nicht hinschauen
  const takt = dauer => dauer > 400 ? 0 : Math.max(210, dauer * 3);
  const Kamera = { neu, pruefe, masse, takt, TEXT, ART };

  // ---------- Stimme und Töne ----------
  // iPhone: Stimme und Töne gehen erst, wenn sie einmal direkt aus einem Fingertipp gestartet wurden. Dafür ist frei() da.
  let ac = null, jetzt = null, bis = 0, stumme = 0, nr = 0;
  const uhr = () => Date.now(), syn = () => root.speechSynthesis && root.SpeechSynthesisUtterance ? root.speechSynthesis : null;
  const stimme = () => { try { const v = syn().getVoices(); return v.length ? v.find(x => /^de[-_]DE/i.test(x.lang)) || v.find(x => /^de/i.test(x.lang)) || null : undefined; } catch { return undefined; } };
  const Ansage = {
    // Kann hier deutsch gesprochen werden? Ohne deutsche Stimme oder wenn zweimal nichts zu hören war, bleiben die Töne
    get kann() { return !!syn() && stimme() !== null && stumme < 2; },
    frei(text) { // immer direkt im Fingertipp aufrufen
      try { const C = root.AudioContext || root.webkitAudioContext; if (C) { ac ||= new C(); if (root.navigator?.audioSession) navigator.audioSession.type = 'playback'; ac.resume?.()?.catch?.(() => { }); const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } } catch { }
      stumme = 0; if (text) Ansage.sag(text, true); else try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn()?.speak(u); } catch { }
    },
    sag(text, sofort = true) { // sofort = laufende Ansage abbrechen, sonst wird neben einer laufenden nichts gesagt
      if (!text || (!sofort && Ansage.redet())) return false; if (!Ansage.kann) return false; const s = syn(), n = ++nr;
      try {
        if (jetzt || s.speaking || s.pending) s.cancel();
        const u = new SpeechSynthesisUtterance(text), v = stimme(); u.lang = 'de-DE'; if (v) u.voice = v; u.rate = 1; u.volume = 1; let an = false;
        u.onstart = () => { an = true; stumme = 0; }; u.onend = u.onerror = () => { if (n === nr) { jetzt = null; bis = 0; } };
        jetzt = u; bis = uhr() + 1100 + text.length * 90; s.speak(u); setTimeout(() => { if (!an && n === nr && jetzt === u) stumme++; }, 1800); return true;
      } catch { jetzt = null; bis = 0; return false; }
    },
    redet: () => !!jetzt && uhr() < bis,
    still() { nr++; jetzt = null; bis = 0; try { syn()?.cancel(); } catch { } },
    ende() { Ansage.still(); Ansage.schlafen(); },
    schlafen() { try { ac?.suspend?.()?.catch?.(() => { }); } catch { } try { if (root.navigator?.audioSession) navigator.audioSession.type = 'auto'; } catch { } },
    ton(art) { // start: lang und hoch, stopp: zwei Töne nach unten, gut: nach oben, falsch: kurz und tief, tick: Countdown
      if (!ac) return false; const F = { start: [[990, 0, .45]], stopp: [[740, 0, .16], [494, .2, .32]], gut: [[660, 0, .1], [880, .13, .16]], falsch: [[262, 0, .2]], tick: [[660, 0, .08]] }[art]; if (!F) return false;
      try { if (ac.state !== 'running') ac.resume?.()?.catch?.(() => { }); for (const [f, a, d] of F) { const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + a + .01; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(.9, z + .012); g.gain.setValueAtTime(.9, z + d - .03); g.gain.linearRampToValueAtTime(0, z + d); o.connect(g).connect(ac.destination); o.start(z); o.stop(z + d + .02); } return true; } catch { return false; }
    }
  };
  root.Kamera = Kamera; root.Ansage = Ansage; if (typeof module !== 'undefined') module.exports = { Kamera, Ansage };
})(typeof window !== 'undefined' ? window : globalThis);
