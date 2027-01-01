{
const $ = i => document.getElementById(i), A = window.Analyse;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const de = (v, d = 0) => Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Speicher: nur auf diesem Gerät ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('dt.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('dt.' + k, JSON.stringify(v)); } catch { } };
let S = { players: load('players', [{ id: 'p1', name: 'Ich', cm: null, reach: null }, { id: 'p2', name: 'Freund', cm: null, reach: null }]), tries: load('tries', []) };
for (const t of S.tries) if (t.mode === 'dunk' && t.spanne == null && !t.alt) { t.alt = 1; t.jump = Math.max(0, t.jump - 6); }
let who = load('who', 'p1'), mode = load('mode', 'dunk'), timer = load('timer', 0);
const keep = () => { save('players', S.players); save('tries', S.tries.slice(-60)); save('who', who); save('mode', mode); save('timer', timer); };
navigator.storage?.persist?.().catch(() => { });

const me = () => S.players.find(p => p.id === who) || S.players[0];
const reachOf = p => p.reach || Math.round((p.cm || 0) * 1.33);
const mine = m => S.tries.filter(t => t.who === me().id && t.mode === m);
const day = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const TABS = ['home', 'ziele', 'plan', 'profil', 'verlauf'];
let tab = 'home', gruppe = load('gruppe', 'Dunks');
const SEITEN = [...TABS, 'alt', 'busy', 'res', 'vs', 'clip', 'training', 'cam'];
const show = id => { const vor = SEITEN.findIndex(k => !$(k).hidden), nach = SEITEN.indexOf(id); for (const k of SEITEN) $(k).hidden = k !== id;
  $('tabs').hidden = !TABS.includes(id); $('blatt').hidden = true; const akt = id === 'verlauf' ? 'profil' : id; $('tabs').querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === akt ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (id !== 'home' && history.state?.b !== 1) try { history.pushState({ b: 1 }, ''); } catch { }
  if (id !== 'cam') scrollTo(0, 0);
  // Neue Seite kommt kurz von der Seite, auf der sie in der Reihenfolge liegt
  if (!ruhig && vor !== nach && id !== 'cam') $(id).animate?.([{ opacity: 0, transform: `translateX(${nach > vor ? 26 : -26}px)` }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
// Zurück im Browser schließt erst die offene Seite, statt die App zu verlassen
addEventListener('popstate', () => { if (history.state?.b === 1) return; if (!$('blatt').hidden || !$('zblatt').hidden) { $('blatt').hidden = $('zblatt').hidden = true; if (tab !== 'home' || $('home').hidden) history.pushState({ b: 1 }, ''); return; }
  const id = SEITEN.find(k => !$(k).hidden), zu = { clip: 'kx', res: 'rx', vs: 'vx', verlauf: 'vzur' }[id]; if (id === 'home') return; if (id === 'training' || id === 'cam' || id === 'busy') { history.pushState({ b: 1 }, ''); return; }
  if (zu) { history.pushState({ b: 1 }, ''); $(zu).click(); } else home('home'); });
const sym = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const knopf = (id, an) => { const b = $(id); b.dataset.an = an ? 1 : ''; b.innerHTML = sym(an ? 'pause' : 'play'); b.setAttribute('aria-label', an ? 'Anhalten' : 'Abspielen'); };
const regler = id => { const r = $(id); r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); };
const bildchen = id => `<img alt="" data-bild="${esc(id)}"${bilder[id] ? ` src="${bilder[id]}"` : ''}>`;
// Farbwelten: Name, Trikots (du, Muster), Farbe von Brett und Netz. Die Farben selbst stehen in stil.css.
const FARBEN = { schwarz: ['Schwarz', ['hell', 'rot']], parkett: ['Parkett', ['dunkel', 'rot'], '#15181d'], asphalt: ['Asphalt', ['weiss', 'gelb']], gruen: ['Dunkelgrün', ['weiss', 'gelb']] };
let farbe = load('farbe', 'schwarz');
function faerben(f) {
  farbe = FARBEN[f] ? f : 'schwarz'; save('farbe', farbe); document.documentElement.dataset.farbe = farbe; const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue('--' + n).trim();
  Lernen.boden = v('feld'); Lernen.farben = { ink: v('ink'), gegen: v('gegen'), ziel: v('ziel'), team: FARBEN[farbe][1], brett: FARBEN[farbe][2] }; document.querySelector('meta[name=theme-color]').content = v('himmel'); for (const k in bilder) delete bilder[k];
  $('farben').innerHTML = Object.entries(FARBEN).map(([k, [n]]) => `<button data-f="${k}" aria-pressed="${k === farbe}"><i class="wand" data-farbe="${k}"><span class="gemalt">12</span></i>${n}</button>`).join('');
}
$('farben').onclick = e => { const b = e.target.closest('[data-f]'); if (b) faerben(b.dataset.f); };
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [15, 19], [16, 20], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Trainingsplan ----------
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), wt = d => d.getDay() || 7;
const opt = () => ({ ziel: 'dunk', tage: 3, ...load('plan.' + me().id, {}) }), fertig = () => load('fertig.' + me().id, {});
const tagDatum = n => { const d = new Date(); d.setDate(d.getDate() - wt(d) + n); return d; };
const wocheJetzt = () => { const o = opt(), F = S.tries.filter(t => t.who === me().id && t.faults.length).slice(-3).reverse().flatMap(t => t.faults.slice(0, 1)); return Training.woche(o.ziel, o.tage, [...new Set(F)], phase()); };
// Wievielte Trainingswoche? Es zählen nur Wochen mit Training, nach längerer Pause geht es vorne los.
function phase() {
  const W = new Set(), mo = iso(tagDatum(1)), tage = (a, b) => (new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5; for (const k in fertig()) if (k < mo) { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() - wt(d) + 1); W.add(iso(d)); }
  let n = 0, vor = mo; for (const w of [...W].sort().reverse()) { if (tage(vor, w) > 15) break; n++; vor = w; } return n % 4;
}
// Training eintragen: heute, oder am geplanten Tag, wenn es woanders schon gemacht wurde. Ein zweites am selben Tag verdrängt das erste nicht.
function merken(art, n) {
  const f = fertig(), k = iso(n && n <= wt(new Date()) ? tagDatum(n) : new Date()); if (f[k] && f[k] !== art) { const e = wocheJetzt().find(q => q && q.art === f[k] && !f[iso(tagDatum(q.tag))]); if (e) f[iso(tagDatum(e.tag))] = f[k]; }
  f[k] = art; save('fertig.' + me().id, f);
}
// Welche Trainings dieser Woche sind geschafft? Nachgeholte oder vorgezogene zählen mit.
function geschafft(w) {
  const f = fertig(), da = new Set(), frei = []; for (let i = 1; i < 8; i++) { const a = f[iso(tagDatum(i))]; if (a) w[i] && w[i].art === a ? da.add(i) : frei.push(a); }
  for (const a of frei) { const e = w.find(q => q && q.art === a && !da.has(q.tag)); if (e) da.add(e.tag); } return da;
}
const TG = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
function serie() { // Trainings in Folge, ohne dass ein geplanter Tag ausfiel
  const f = fertig(), w = wocheJetzt(), G = geschafft(w), heute = wt(new Date()); let n = 0; for (let i = 0; i < 120; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (f[iso(d)]) n++; else if (i && w[wt(d)] && !(i < heute && G.has(wt(d)))) break; } return n;
}
const TGL = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
// Startseite: immer genau eine Sache, die als Nächstes dran ist
function heuteKarte(vage, dunk) {
  const w = wocheJetzt(), h = wt(new Date()), e = w[h], f = fertig()[iso(new Date())], el = $('heute'); let nx = null; for (let i = 1; i < 8 && !nx; i++) nx = w[(h + i - 1) % 7 + 1];
  const zeig = (t, b, tu, art = 'haupt') => { el.innerHTML = (t ? `<p>${t}</p>` : '') + (b ? `<button class="${art}">${b}</button>` : ''); if (b) el.querySelector('button').onclick = tu; };
  if (!me().cm) zeig('', 'Größe eintragen', () => home('profil')); else if (!bestSprung()) zeig('', 'Ersten Sprung aufnehmen', () => { mode = 'dunk'; keep(); aufnehmen(); });
  else if (vage) zeig('', 'Sprung nochmal aufnehmen', () => { mode = 'dunk'; keep(); aufnehmen(); });
  else if (e && !f && !geschafft(w).has(h)) zeig(`Heute: <b>${e.n}</b>, ${Training.dauer(e)} Minuten`, 'Training starten', () => trainieren(e));
  else zeig(`${f || e ? 'Training für heute geschafft.' : 'Heute ist Ruhetag.'} Weiter geht es am ${TGL[nx.tag]}.`, dunk ? (NAME[dunk] || dunk) + ' ansehen' : '', () => lernen(dunk, () => home()), 'neben');
}
const wegen = id => { const t = S.tries.filter(q => q.who === me().id && q.faults.length && Training.FIX[q.faults[0]] === id).pop(), m = t?.metrics.find(q => q.id === t.faults[0]); return m?.tip ? 'Wegen: ' + esc(m.tip[0]) : 'Wegen deiner letzten Analyse'; };
let offen = null, pteil = 'training'; const TBILD = { kraft: 'kniebeuge', sprung: 'cmj', sprung2: 'drop', drib: 'Crossover', wurf: 'wurf' };
function planMalen() {
  const o = opt(), w = wocheJetzt(), G = geschafft(w), h = wt(new Date()); offen ??= 0; $('pchips').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === pteil)); $('ptraining').hidden = pteil !== 'training'; $('pziele').hidden = pteil !== 'ziele';
  $('planopt').innerHTML = '<h3>Was willst du trainieren?</h3><div class="wahlreihe">' + [['dunk', 'Dunken'], ['wurf', 'Werfen'], ['drib', 'Dribbeln'], ['alles', 'Alles']].map(([k, n]) => `<button data-ziel="${k}" aria-pressed="${o.ziel === k}">${n}</button>`).join('') + '</div><h3>Tage pro Woche</h3><div class="wahlreihe" style="margin-bottom:0">' + [2, 3, 4, 5].map(n => `<button data-tage="${n}" aria-pressed="${o.tage === n}">${n}</button>`).join('') + '</div>' + (o.ziel === 'dunk' ? '<p class="s">Kraft und Sprünge liegen an verschiedenen Tagen, damit deine Beine sich erholen. Machst du schon Krafttraining? Dann tipp am Krafttag auf „Schon woanders gemacht“.</p>' : '');
  // Strichliste an der Wand: ein Strich je Trainingstag, gefüllt heißt geschafft
  const W = w.filter(Boolean), da = G.size, folge = serie();
  $('strich').innerHTML = `<div><h2>${da} von ${W.length}</h2><p>diese Woche geschafft</p><small>Woche ${phase() + 1} von 4: ${Training.PHASEN[phase()]}</small>${folge > 1 ? `<small>${folge} Trainings in Folge</small>` : ''}</div><div id="striche">` + W.map(e => `<i class="${G.has(e.tag) ? 'an' : ''}">${TG[e.tag]}</i>`).join('') + '</div>';
  $('tage').innerHTML = W.map(e => { const d = G.has(e.tag), auf = offen === e.tag; return `<div class="tag${e.tag === h ? ' jetzt' : ''}${d ? ' fertig' : ''}"><button data-tag="${e.tag}" aria-expanded="${auf}"><i class="bild">${d ? sym('haken') : bildchen(TBILD[e.art])}</i><span>${e.tag === h ? 'Heute' : TGL[e.tag]}<small>${e.n}${d ? ', geschafft' : ', ' + Training.dauer(e) + ' Minuten'}</small></span></button>${auf ? '<div class="mehr">' + e.l.map(u => `<button class="ueb" ${u.clip ? `data-clip="${esc(u.clip)}"` : 'disabled'}><i class="bild">${u.clip ? bildchen(u.clip) : sym('uhr')}</i><span>${u.n}<small>${u.sek ? (u.satz > 1 ? u.satz + ' × ' + u.sek + ' Sekunden' : u.sek / 60 + ' Minuten') : u.satz + ' × ' + u.wdh + (u.seite ? ' pro Bein' : ' Wiederholungen')}</small>${u.fokus ? `<em>${wegen(u.id)}</em>` : ''}</span>${u.clip ? sym('play') : ''}</button>`).join('') + `<button class="haupt" data-los="${e.tag}">Training starten</button>${d ? '' : `<button class="neben" data-schon="${e.tag}">Schon woanders gemacht</button>`}</div>` : ''}</div>`; }).join('');
  bilderMalen();
}
$('planed').onclick = () => { const zu = $('planopt').hidden = !$('planopt').hidden; $('planed').setAttribute('aria-expanded', !zu); $('planed').textContent = zu ? 'Plan ändern' : 'Fertig'; };
$('pchips').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { pteil = b.dataset.p; planMalen(); } };
$('planopt').onclick = e => { const b = e.target.closest('button'); if (!b) return; const o = opt(); if (b.dataset.ziel) o.ziel = b.dataset.ziel; if (b.dataset.tage) o.tage = +b.dataset.tage; save('plan.' + me().id, o); planMalen(); };
$('tage').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.clip) return lernen(b.dataset.clip, () => home('plan')); if (b.dataset.schon) { const n = +b.dataset.schon; merken(wocheJetzt()[n].art, n); offen = 0; return planMalen(); }
  if (b.dataset.los) return trainieren(wocheJetzt()[+b.dataset.los]); if (b.dataset.tag) { offen = offen === +b.dataset.tag ? 0 : +b.dataset.tag; planMalen(); } };

// Geführtes Training: Video, Sätze, Pausen
let tr = null, wach = null;
async function trainieren(e) { tr = { e, u: 0, s: 0, pause: 0, bis: 0, t0: Date.now() }; show('training'); try { wach = await navigator.wakeLock?.request('screen'); } catch { } schritt(); tbild(tr); }
function tbild(t) { // ruhige Schleife in echtem Tempo, ohne Hinweise
  const c = $('tc'); let i = 0, alt = null, was = ''; const takt = z => { if (tr !== t || $('training').hidden || !t.e.l[t.u]) return; const id = t.e.l[t.u].clip || 'kniebeuge', cl = Lernen.clip(id), N = cl.fr.length, ende = cl.drib ? N : N + 20; if (id !== was) { was = id; i = 0; } else i += Math.min(.1, (z - alt) / 1000) * 60; alt = z; if (i >= ende) i = cl.drib ? i % N : 0;
    Lernen.zeichne(c, cl, ruhig ? Lernen.regie(cl).H[1].b : cl.drib ? i : Math.min(N - 1, i), { hoehe: Math.min(400, innerHeight * .43), phi: id === 'wand' ? .6 : cl.drib ? -.75 : .35, deckung: ruhig || cl.drib ? 1 : Math.max(0, Math.min(1, i / 9, (ende - i) / 9)) }); if (!ruhig) requestAnimationFrame(takt); }; requestAnimationFrame(takt); }
// Zum Abschluss dunkt der Spieler vor der gemalten Zahl
function jubel(t) { const c = $('te'), k = Lernen.clip('Einhändig'), pl = Lernen.plan(k); let i = 0, alt = null; const takt = z => { if (tr !== t || !c.isConnected) return; if (alt !== null) i += Math.min(.1, (z - alt) / 1000) * 30; alt = z; if (ruhig) i = pl.findIndex(q => q[0] >= k.iD - 8); Lernen.zeichne(c, k, pl[Math.floor(i) % pl.length][0], { hoehe: Math.max(300, Math.min(520, innerHeight * .56)), phi: .36 }); if (!ruhig) requestAnimationFrame(takt); }; requestAnimationFrame(takt); }
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function schritt() {
  const t = tr, u = t.e.l[t.u]; clearInterval(t.uhr); if (ruhig) tbild(t); $('tz').textContent = u ? 'Übung ' + (t.u + 1) + ' von ' + t.e.l.length : ''; $('training').className = !u ? 'fertig' : t.pause ? 'pause' : ''; $('training').scrollTop = 0;
  // Viel zu schnell fertig? Dann erst nachfragen, sonst zählt ein durchgeklicktes Training
  if (!u && !t.echt && Date.now() - t.t0 < Training.dauer(t.e) * 60000 * .35) {
    const min = Math.max(1, Math.round((Date.now() - t.t0) / 60000)); $('tu').innerHTML = `<h1>Hast du alles gemacht?</h1><p style="margin:10px 0 18px">Du warst nach ${min} ${min === 1 ? 'Minute' : 'Minuten'} fertig, geplant sind ${Training.dauer(t.e)}.</p><button class="haupt" id="tja">Ja, alles gemacht</button><button class="neben" id="tnein">Nein, heute zählt nicht</button>`;
    $('training').className = ''; $('tja').onclick = () => { t.echt = 1; schritt(); }; $('tnein').onclick = () => { tr = null; wach?.release?.(); home(); }; return;
  }
  if (!u) { merken(t.e.art); wach?.release?.(); const min = Math.max(1, Math.round((Date.now() - t.t0) / 60000)), n = serie(); $('tu').innerHTML = `<div class="ende wand"><span class="gemalt" aria-hidden="true">${n > 1 ? n : min}</span><canvas id="te"></canvas><div class="unten"><h1>${n > 1 ? n + '. Training in Folge' : min + (min === 1 ? ' Minute' : ' Minuten') + ' trainiert'}</h1><p>${t.e.n} ${n > 1 ? 'in ' + min + (min === 1 ? ' Minute' : ' Minuten') : 'ist'} geschafft.</p></div></div><div class="innen"><button class="haupt" id="tend">Fertig</button></div>`; $('tend').onclick = () => { tr = null; home(); }; jubel(t); return; }
  const balken = '<div class="saetze">' + Array.from({ length: u.satz }, (_, i) => `<i class="${i < t.s ? 'an' : ''}"></i>`).join('') + '</div>';
  const uhr = (sek, ende) => { const bis = Date.now() + sek * 1000; t.uhr = setInterval(() => { if (tr !== t) return clearInterval(t.uhr); const r = Math.max(0, Math.ceil((bis - Date.now()) / 1000)); if ($('tg')) $('tg').textContent = mmss(r); if (!r) { clearInterval(t.uhr); try { navigator.vibrate?.(200); } catch { } ende(); } }, 200); };
  const satzEnde = () => { t.s++; if (t.s >= u.satz) { t.u++; t.s = 0; t.pause = 0; } else t.pause = u.pause; schritt(); if (ton && tr) { gesagt = ''; sagen(t.pause ? 'Pause' : t.e.l[t.u]?.n || 'Geschafft'); } };
  if (t.pause) { const p = t.pause; t.pause = 0; $('tu').innerHTML = `<h1>Pause</h1><div class="gross" id="tg">${mmss(p)}</div><p>Danach: ${u.n}, Satz ${t.s + 1} von ${u.satz}</p>${balken}<button class="haupt" id="tw">Weiter</button>`; $('tw').onclick = schritt; uhr(p, schritt); return; }
  $('tu').innerHTML = `<h1>${u.n}</h1><div class="gross" id="tg">${u.sek ? mmss(u.sek) : u.wdh + ' ×'}</div><p class="s">${u.seite ? 'Pro Bein. ' : ''}${u.satz > 1 ? 'Satz ' + (t.s + 1) + ' von ' + u.satz + '. ' : ''}${u.info || ''}</p>${balken}<button class="haupt" id="tw">${u.sek ? 'Starten' : 'Satz fertig'}</button><button class="neben" id="tn">Übung überspringen</button>`;
  $('tw').onclick = () => { if (!u.sek) return satzEnde(); $('tw').textContent = 'Fertig'; $('tw').onclick = satzEnde; uhr(u.sek, satzEnde); }; $('tn').onclick = () => { t.u++; t.s = 0; schritt(); };
}
$('tx').onclick = () => { const b = $('tx'); if (tr && tr.e.l[tr.u] && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Wirklich beenden?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Beenden'; }, 2500); return; } clearInterval(tr?.uhr); tr = null; wach?.release?.(); delete b.dataset.ok; b.textContent = 'Beenden'; home(); };

// ---------- Eigene Ziele ----------
const zieleVon = () => load('ziele.' + me().id, []), messung = () => { const T = mine('dunk'), neu = T.filter(t => t.spanne != null), L = neu.length ? neu : T, klar = L.filter(t => t.sicher !== false); return { cm: (klar.length ? klar : L).reduce((m, t) => Math.max(m, t.jump), 0), vage: L.length > 0 && !klar.length }; }, bestSprung = () => messung().cm, // neue und sichere Messungen gehen vor
  dunkCm = n => A.DUNKS.find(d => d[0] === n)[1], dunkBedarf = n => A.RING + dunkCm(n) - A.ZEHEN - reachOf(me());
// Der leichteste Dunk, für den die Höhe noch nicht reicht
const naechster = best => A.DUNKS.filter(d => dunkBedarf(d[0]) > best).sort((a, b) => a[1] - b[1])[0]?.[0];
const wocheTrainings = () => { const f = fertig(); return [1, 2, 3, 4, 5, 6, 7].filter(n => f[iso(tagDatum(n))]).length; };
const ZART = {
  dunk: { n: 'Dunk', ist: bestSprung, soll: z => dunkBedarf(z.dunk), e: 'cm' },
  sprung: { n: 'Sprung', ist: bestSprung, soll: z => z.wert, e: 'cm', min: 20, max: 130, schritt: 1, vor: () => (bestSprung() || 50) + 5, info: 'So hoch willst du springen.' },
  quote: { n: 'Treffer', ist: () => { const w = mine('wurf').filter(t => t.hit != null).slice(-20); return w.length ? Math.round(w.filter(t => t.hit).length / w.length * 100) : 0; }, soll: z => z.wert, e: '%', min: 10, max: 100, schritt: 5, vor: () => 60, info: 'Trefferquote deiner letzten 20 aufgenommenen Würfe.' },
  drib: { n: 'Dribbeln', ist: () => mine('drib').reduce((m, t) => Math.max(m, t.proMin), 0), soll: z => z.wert, e: 'pro Minute', min: 60, max: 260, schritt: 5, vor: () => 140, info: 'So viele Dribblings pro Minute.' },
  training: { n: 'Training', ist: wocheTrainings, soll: z => z.wert, e: 'pro Woche', min: 1, max: 6, schritt: 1, vor: () => 3, info: 'So oft willst du jede Woche trainieren.' }
};
const zielName = z => z.art === 'dunk' ? (NAME[z.dunk] || z.dunk) : { sprung: z.wert + ' cm hoch springen', quote: z.wert + ' % treffen', drib: z.wert + ' Dribblings pro Minute', training: z.wert + '× pro Woche trainieren' }[z.art];
function zieleMalen(el) {
  const Z = zieleVon(); if (!me().cm) { el.innerHTML = ''; return; }
  // Die gemalte Zahl ist überall dasselbe: so viel fehlt noch
  const fehlt = { dunk: n => n + ' cm fehlen', sprung: n => n + ' cm fehlen', quote: n => n + ' % fehlen', drib: n => n + ' pro Minute fehlen', training: n => n === 1 ? '1 Training fehlt noch' : n + ' Trainings fehlen noch' };
  el.innerHTML = Z.length ? Z.map(z => { const a = ZART[z.art], ist = a.ist(), soll = a.soll(z), da = ist >= soll && (ist > 0 || soll <= 0), f = da ? 100 : !ist ? 0 : Math.max(3, Math.min(99, soll > 0 ? ist / soll * 100 : 100)), tage = z.bis ? Math.round((new Date(z.bis + 'T12:00') - new Date(iso(new Date()) + 'T12:00')) / 864e5) : null, bild = z.art === 'dunk', offen = soll - ist;
    return `<button class="ziel wand${da ? ' da' : ''}${bild ? '' : ' ohne'}" data-z="${esc(z.id)}">${da ? '' : `<span class="gemalt${bild ? ' mitbild' : ''}" aria-hidden="true">${offen}</span>`}${bild ? bildchen(z.dunk) : ''}<b>${esc(zielName(z))}</b><small${da ? ' class="fertigda"' : ''}>${da ? sym('haken') + 'Geschafft' : ist || z.art === 'training' ? fehlt[z.art](offen) : 'Noch nicht gemessen'}</small>${tage === null || da ? '' : `<small>${tage < 0 ? 'Termin vorbei' : tage === 0 ? 'Bis heute' : 'Noch ' + tage + (tage === 1 ? ' Tag' : ' Tage')}</small>`}<div class="skala"${z.art === 'training' ? ` style="--n:${100 / soll}%"` : ''}><u style="width:${f}%"></u></div></button>`; }).join('') + '<button class="plusz" data-z="neu">Weiteres Ziel</button>'
    : `<div class="leer wand">${bildchen('Windmill')}<h2>Welcher Dunk soll es werden?</h2><p>Setz dir ein Ziel. Dann steht auf der Startseite immer, wie viel noch fehlt.</p><button class="haupt" data-z="neu">Ziel setzen</button></div>`;
  bilderMalen();
  el.onclick = e => { const b = e.target.closest('[data-z]'); if (b) zielBlatt(b.dataset.z === 'neu' ? null : Z.find(z => z.id === b.dataset.z)); };
}
let zE = null;
function zielBlatt(z) { zE = z ? { ...z } : { id: null, art: 'dunk', dunk: A.DUNKS[0][0], wert: 60, bis: '' }; $('zh').textContent = z ? 'Ziel ändern' : 'Neues Ziel'; $('zweg').hidden = !z; $('zblatt').hidden = false; $('zd').innerHTML = A.DUNKS.map(d => `<option value="${esc(d[0])}">${NAME[d[0]] || d[0]}</option>`).join(''); $('zb').min = iso(new Date()); $('zb').value = zE.bis || ''; zMalen(); }
function zMalen() {
  const a = ZART[zE.art]; $('zart').innerHTML = Object.entries(ZART).map(([k, v]) => `<button type="button" data-a="${k}" aria-pressed="${k === zE.art}">${v.n}</button>`).join(''); const d = zE.art === 'dunk'; $('zdl').hidden = !d; $('zwl').hidden = d; $('zd').value = zE.dunk;
  if (d) { const n = dunkBedarf(zE.dunk), b = bestSprung(); $('zi').textContent = n <= 0 ? 'Dafür reicht deine Höhe schon.' : 'Dafür brauchst du etwa ' + n + ' cm Sprunghöhe' + (b ? b >= n ? ', die hast du schon.' : ', dir fehlen ' + (n - b) + ' cm.' : '.'); } else { $('zw').textContent = zE.wert; $('ze').textContent = a.e; $('zi').textContent = a.info; }
}
$('zart').onclick = e => { const b = e.target.closest('[data-a]'); if (b) { zE.art = b.dataset.a; if (zE.art !== 'dunk') zE.wert = ZART[zE.art].vor(); zMalen(); } };
$('zd').onchange = e => { zE.dunk = e.target.value; zMalen(); };
$('zwl').onclick = e => { const b = e.target.closest('[data-d]'), a = ZART[zE.art]; if (b) { zE.wert = Math.max(a.min, Math.min(a.max, zE.wert + a.schritt * b.dataset.d)); zMalen(); } };
const zZu = () => { $('zblatt').hidden = true; home(tab); };
$('zf').onsubmit = e => { e.preventDefault(); const Z = zieleVon(), z = { ...zE, bis: $('zb').value || '', id: zE.id || 'z' + Date.now() }, i = Z.findIndex(q => q.id === z.id); if (i < 0) Z.push(z); else Z[i] = z; save('ziele.' + me().id, Z); zZu(); };
$('zweg').onclick = () => { save('ziele.' + me().id, zieleVon().filter(z => z.id !== zE.id)); zZu(); }; $('zzu').onclick = () => { $('zblatt').hidden = true; };

// ---------- Heute ----------
let heldAn = 0;
function hero() {
  const p = me(), { cm: best, vage } = messung(), R = (reachOf(p) || 255) + A.ZEHEN, mehr = naechster(best),
    // Ohne eigenes Ziel ist der nächste Dunk das Ziel, für den die Höhe noch nicht reicht
    zD = p.cm && (zieleVon().find(z => (z.art === 'dunk' || z.art === 'sprung') && ZART[z.art].soll(z) > best) || (best && mehr && { art: 'dunk', dunk: mehr })), need = zD ? ZART[zD.art].soll(zD) : A.RING + A.UEBER_RING - R, f = need - best, wo = zD ? (zD.art === 'dunk' ? NAME[zD.dunk] || zD.dunk : '') : '';
  const zum = { Einhändig: 'zum Dunk', Beidhändig: 'zum beidhändigen Dunk', 'Durch die Beine': 'zum Dunk durch die Beine', 360: 'zum 360er' }[wo] || (wo ? 'zum ' + wo : zD ? 'zum Ziel' : 'zum Dunk'); let gemalt = '';
  // Die Zahl an der Wand ist immer die Zahl aus dem Satz darunter
  const t = (z, a, b) => { gemalt = z; $('hl').textContent = a; $('hs').textContent = b; }, cm = '\u00a0cm';
  if (!p.cm) t('?', 'Wie groß bist du?', 'Dann rechnet die App alles für dich aus.');
  else if (!best) need > 0 ? t(need, need + cm + ' Sprung brauchst du bis ' + zum, 'Wie hoch springst du jetzt?') : t('?', 'Wie hoch springst du?', 'Bis zum Ring kommst du schon aus dem Stand.');
  else if (vage) t(best, 'Ungefähr ' + best + cm + ' hoch', 'Die Messung war unsicher. Nimm noch einen Sprung auf, dann rechnet die App damit weiter.');
  else if (f > 0) t(f, f + cm + (f === 1 ? ' fehlt' : ' fehlen') + ' dir bis ' + zum, 'Du springst ' + best + ' cm, nötig sind ' + need + ' cm.');
  else t(best, best + cm + ' hoch, das reicht für alles', 'Deine Höhe reicht für jeden Dunk in der App.');
  heuteKarte(vage, !vage && best && f > 0 && zD?.art === 'dunk' ? zD.dunk : null);
  const hoehe = Math.max(200, Math.min(640, innerHeight - document.querySelector('.titel').offsetHeight - $('heute').offsetHeight - $('tabs').offsetHeight - 54)), hand = best ? R + best : p.cm ? R : 0, my = ++heldAn, c = $('pic'), hoch = Math.max(345, R + need + 22), wand = hand ? hoehe - 34 - 70 * (hoehe - 96) / hoch : hoehe - 42 - 70 * (hoehe - 42) / 258, cl = hand ? null : Lernen.clip('Crossover'); let alt = 0, erst = true;
  { const w = $('wz'), B = $('held').clientWidth, oben = 58; w.textContent = gemalt; w.style.fontStretch = String(gemalt).length < 2 ? '125%' : ''; w.style.fontSize = '100px'; const g = Math.min((wand - oben - 12) / .76, (B - 26) / w.offsetWidth * 100); w.style.fontSize = g + 'px'; w.style.top = wand - 12 - g * .76 + 'px'; w.style.left = Math.max(13, (B - w.offsetWidth) / 2) + g * .06 + 'px';
    // Spiegelung der Zahl im glatten Hallenboden
    const r = $('wr'); r.textContent = gemalt; r.style.fontStretch = w.style.fontStretch; r.style.fontSize = w.style.fontSize; r.style.left = w.style.left; r.style.top = wand + (g * .85 + 12) * .62 + 'px'; }
  const takt = z => { if (my !== heldAn || $('home').hidden) return; if (erst || (z - alt > 30 && scrollY < hoehe && !document.hidden)) { alt = z; erst = false; const t = ruhig ? 0 : z / 1000; if (hand) Lernen.held(c, { mode: 'dunk', hand, gemessen: best > 0, unten: 34, oben: 62, ziel: R + need, hoehe, t, phi: .36 + Math.sin(t * .35) * .16 }); else Lernen.zeichne(c, cl, Math.floor(t * 34) % cl.fr.length, { hoehe, phi: -.7 + Math.sin(t * .3) * .3 }); } if (!ruhig) requestAnimationFrame(takt); };
  if (!$('home').hidden) takt(performance.now());
}
addEventListener('resize', () => { if (!$('home').hidden) hero(); });

// ---------- Lernen ----------
const bilder = {}, NAME = { ein: 'Absprung ein Bein', zwei: 'Absprung zwei Beine', wurf: 'Sprungwurf', wurfform: 'Wurfform am Korb', griff: 'Hände am Ball', fehl_hand: 'Hand fällt sofort', fehl_arm: 'Ellenbogen steht raus', fehl_schub: 'Ball wird geschoben', freiwurf: 'Freiwurf', kniebeuge: 'Kniebeuge', split: 'Ausfallschritt', heben: 'Kreuzheben auf einem Bein', waden: 'Wadenheben', langkurz: 'Lang-kurz-Schritt', cmj: 'Sprung aus dem Stand', drop: 'Drop Jump', wand: 'Wandtippen', 'Rückwärts (Reverse)': 'Reverse', 'Durch die Beine dribbeln': 'Durch die Beine' };
const WOFUER = { ein: 'Für Dunks aus vollem Lauf', zwei: 'Für kurzen Anlauf', wurfform: 'Hier anfangen: eine Hand, ganz nah', griff: 'Wurfhand und Führhand ganz nah', fehl_hand: 'Der Ball verreißt', fehl_arm: 'Links oder rechts vorbei', fehl_schub: 'Der Ball fliegt zu flach', freiwurf: 'Gleiche Form, ohne Sprung', wurf: 'Gleiche Form, im Sprung', kniebeuge: 'Kraft für jeden Absprung', split: 'Kraft für ein Bein', heben: 'Po und hinterer Oberschenkel', waden: 'Für den letzten Abdruck', langkurz: 'Für den Anlauf', cmj: 'Für mehr Kraft', drop: 'Für schnellen Absprung', wand: 'Für Timing und Reichweite', 'Tiefes Dribbeln': 'Die Grundlage', Crossover: 'Gegner aussteigen lassen', 'Durch die Beine dribbeln': 'Ball schützen', 'Hinter dem Rücken': 'Wenn vorne zu ist' };
const GRUPPEN = { Dunks: () => A.DUNKS.map(d => d[0]), Werfen: () => ['wurfform', 'griff', 'freiwurf', 'wurf', ...Object.keys(Lernen.FEHL)], Dribbeln: () => Object.keys(Lernen.DRIB), Springen: () => ['ein', 'zwei', 'langkurz', 'cmj', 'drop', 'wand', 'kniebeuge', 'split', 'heben', 'waden'] };
const TEIL = { wurfform: 'Die richtige Form', fehl_hand: 'Typische Fehler', ein: 'Absprung', cmj: 'Sprungkraft', kniebeuge: 'Beinkraft' };
const kachel = (id, w = '', zahl = '', da = 0) => `<button class="kach${da ? ' da' : ''}" data-clip="${esc(id)}">${zahl ? `<i class="gemalt${zahl > 9 ? ' zwei' : ''}" aria-hidden="true">${zahl}</i>` : ''}${bildchen(id)}<span>${NAME[id] || id}</span>${w ? `<small>${w}</small>` : ''}</button>`;
let malt = null;
function bilderMalen() { return malt ||= (async () => {
  await null; // sonst bleibt malt für immer gesetzt, wenn nichts zu tun ist
  try { for (let q; (q = [...document.querySelectorAll('[data-bild]')].find(e => !e.src));) { const id = q.dataset.bild; if (!bilder[id]) { await wait(12); const c = document.createElement('canvas'), k = Lernen.clip(id); c.width = 420;
    const t = k.drib ? .1 : id === 'waden' ? 1 : id === 'langkurz' ? k.tT - .22 : id === 'drop' ? .5 : id === 'Tomahawk' ? k.tT + k.T * .4 : id === 'Windmill' ? k.tT + k.T * .42 : id === 'Durch die Beine' ? k.tT + k.T * .3 : id === '360' ? k.tT + k.T * .3 : id === 'Double Clutch' ? k.tT + k.T * .37 : k.fr[k.iD].t;
    Lernen.zeichne(c, k, id === 'griff' ? 66 : id === 'fehl_hand' ? k.iD + 20 : id === 'fehl_arm' ? k.iD - 12 : Math.round(t * 60), { hoehe: 560, grund: false, ...(id === 'griff' ? { blick: () => { const B = k.fr[66].ball; return { m: B[0] - 8, z: B[2], ty: B[1] - 12, cm: 125, phi: -.5, auge: B[1], dist: 460, neig: 0 }; } } : id === 'fehl_hand' ? { blick: () => ({ m: k.fr[k.iD].hip + 4, z: 0, ty: 118, cm: 268, phi: .38, auge: 70, dist: 700, neig: 0 }) } : {}), phi: id === 'fehl_arm' ? -1.1 : k.drib ? -.75 : id === 'wand' ? .6 : id === 'langkurz' ? .1 : .38 }); const d = c.width / 420, z = document.createElement('canvas'), [sx, sy, sb] = k.drib ? [22, 46, 376] : id === 'langkurz' ? [40, 160, 290] : id === 'drop' ? [105, 225, 235] : id === 'heben' || id === 'split' ? [20, 41, 380] : k.frei ? [50, 85, 330] : id === 'griff' ? [15, 14, 390] : k.wurf ? [0, 60, 360] : [105, 62, 310]; z.width = 390; z.height = 533;  z.getContext('2d').drawImage(c, sx * d, sy * d, sb * d, sb * 1.366 * d, 0, 0, 390, 533); bilder[id] = z.toDataURL('image/png'); } document.querySelectorAll('[data-bild]').forEach(e => { if (e.dataset.bild === id) e.src = bilder[id]; }); } } finally { malt = null; }
})(); }
const fehltBei = id => { const t = mine('wurf').slice(-1)[0], F = Lernen.FEHL[id]; return !!(t && F && t.faults.some(f => F.werte.includes(f))); };
const letzterWurf = () => { const t = mine('wurf').slice(-1)[0]; return t ? `<button class="band" data-wurf="${esc(t.id)}">Dein letzter Wurf: ${esc(t.kurz || 'ansehen')}${sym('weiter')}</button>` : ''; };
function lernSeite() {
  const p = me(), best = bestSprung(); if (!GRUPPEN[gruppe]) gruppe = 'Dunks';
  $('chips').innerHTML = Object.keys(GRUPPEN).map(g => `<button data-g="${g}" aria-pressed="${g === gruppe}">${g}</button>`).join('');
  // Dunks nach nötiger Höhe sortiert, geteilt in "reicht schon" und "fehlt noch"
  const L = GRUPPEN[gruppe](), hoch = id => A.DUNKS.find(x => x[0] === id)[1], need = dunkBedarf; if (gruppe !== 'Dunks') $('kacheln').innerHTML = (gruppe === 'Werfen' ? letzterWurf() : '') + L.map(id => (TEIL[id] ? `<h2>${TEIL[id]}</h2>` : '') + kachel(id, gruppe === 'Werfen' && fehltBei(id) ? 'War bei deinem letzten Wurf so' : WOFUER[id])).join('');
  else { L.sort((a, b) => hoch(a) - hoch(b)); const da = L.filter(id => need(id) <= best), weg = L.filter(id => need(id) > best), fehlt = id => need(id) - best;
    $('kacheln').innerHTML = !p.cm ? L.map(id => kachel(id)).join('') : !best ? L.map(id => need(id) > 0 ? kachel(id, need(id) + ' cm Sprung nötig', need(id)) : kachel(id, 'Reicht aus dem Stand')).join('') : (da.length ? '<h2>Deine Höhe reicht</h2>' : '') + da.map(id => kachel(id, '', '', 1)).join('') + (weg.length ? `<p class="band">Du springst ${best} cm. Ab hier fehlt noch Höhe.</p>` : '') + weg.map(id => kachel(id, fehlt(id) + (fehlt(id) === 1 ? ' cm fehlt' : ' cm fehlen'), fehlt(id))).join(''); }
  bilderMalen();
}
$('chips').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { gruppe = b.dataset.g; save('gruppe', gruppe); lernSeite(); } };

// ---------- Verlauf ----------
function schwankung() {
  const alle = mine('wurf'), w = alle.slice(-10), tr = alle.filter(t => t.hit != null).slice(-20), W = tr.map(t => t.wie).filter(Boolean), oft = Object.keys(WIE).sort((a, b) => W.filter(x => x === b).length - W.filter(x => x === a).length)[0], kopf = tr.length ? `<h2>${tr.filter(t => t.hit).length} von ${tr.length} drin</h2>${W.length > 2 && W.filter(x => x === oft).length * 2 >= W.length ? `<p><b>Daneben meistens: ${WIE[oft][0].toLowerCase()}.</b> ${WIE[oft][1]}</p>` : ''}` : ''; if (w.length < 3) return `<div class="streu">${kopf}<p class="s">Ab drei Würfen siehst du hier, was bei dir von Wurf zu Wurf am meisten schwankt.</p></div>`;
  const rows = ['beuge', 'knie', 'streck', 'arm', 'lehne'].map(id => { const v = w.map(t => t.metrics.find(m => m.id === id)).filter(Boolean); if (!v.length) return null; const a = v.reduce((s, m) => s + m.v, 0) / v.length; return { n: v[0].name, sd: Math.sqrt(v.reduce((s, m) => s + (m.v - a) ** 2, 0) / v.length) }; }).filter(Boolean).sort((a, b) => b.sd - a.sd), mx = Math.max(1, rows[0]?.sd || 1);
  return `<div class="streu">${kopf}<h3>Das schwankt bei dir am meisten</h3>` + rows.map(r => `<div class="d"><div><span>${r.n}</span><b>± ${de(r.sd)}°</b></div><div class="skala"><u style="width:${r.sd / mx * 100}%"></u></div></div>`).join('') + '</div>';
}
// Jeder Versuch ist ein Strich an der Wand, so hoch wie der Wert. Der letzte ist farbig.
function marken(T, feld) {
  const v = T.slice(-7), W = v.map(t => t[feld]), best = Math.max(...T.map(t => t[feld])), z = mode === 'dunk' && me().cm && (() => { const g = zieleVon().find(z => (z.art === 'dunk' || z.art === 'sprung') && ZART[z.art].soll(z) > best); return g ? [ZART[g.art].soll(g), g.art === 'dunk' ? NAME[g.dunk] || g.dunk : 'Ziel'] : naechster(best) && [dunkBedarf(naechster(best)), NAME[naechster(best)] || naechster(best)]; })();
  const hat = z && z[0] > 0, lo = Math.min(...W, hat ? z[0] : 1e9), hi = Math.max(...W, hat ? z[0] : 0), sp = Math.max(8, hi - lo), y = q => Math.round(216 - (q - lo) / sp * 150);
  return '<div class="marken wand">' + (hat ? `<p style="top:${y(z[0])}px">${esc(z[1])}, ${z[0]} cm</p>` : '') + v.map((t, i) => { const x = (i + .5) / v.length * 88 + 1; return `<b style="left:${x}%;top:${y(t[feld]) + (hat && z[0] > t[feld] && y(t[feld]) - y(z[0]) < 34 ? 10 : -30)}px">${t[feld]}</b><i style="left:calc(${x}% - 19px);width:38px;top:${y(t[feld]) - 3}px"></i>${v.length > 4 && i && i < v.length - 1 ? '' : `<em style="left:${Math.max(8, x)}%">${day(t.at)}</em>`}`; }).join('') + '</div>';
}
function verlaufMalen() {
  const T = mine(mode), leer = { dunk: ['cmj', 'Noch kein Sprung', 'Nimm dich auf. Dann steht hier jeder Sprung als Strich an der Wand.', 'Sprung aufnehmen'], wurf: ['wurf', 'Noch kein Wurf', 'Nimm ein paar Würfe auf. Dann siehst du hier, was bei dir schwankt.', 'Wurf aufnehmen'], drib: ['Crossover', 'Noch nicht gedribbelt', 'Nimm 10 Sekunden auf. Die App zählt mit.', 'Dribbeln aufnehmen'] }[mode]; $('seg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('trend').innerHTML = !T.length ? `<div class="leer wand">${bildchen(leer[0])}<h2>${leer[1]}</h2><p>${leer[2]}</p><button class="haupt" data-neu="1">${leer[3]}</button></div>` : mode === 'wurf' ? schwankung() : marken(T, mode === 'dunk' ? 'jump' : 'proMin'); if (!T.length) bilderMalen();
  $('list').innerHTML = [...T].reverse().slice(0, 20).map(t => `<button class="it" data-id="${esc(t.id)}"><b class="num">${t.mode === 'dunk' ? t.jump + '<small>cm</small>' : t.mode === 'drib' ? t.proMin : t.hit == null ? 'Wurf' : t.hit ? 'Drin' : 'Vorbei'}</b><span>${esc(t.kurz)}<small>${day(t.at)}${t.alt ? ', alte Messung' : ''}</small></span></button>`).join('');
  $('cmp').hidden = S.tries.filter(t => t.mode === mode).length < 2 || mode === 'drib'; 
}
$('trend').onclick = e => { if (e.target.closest('[data-neu]')) aufnehmen(); };
function home(to) {
  tab = TABS.includes(to) ? to : 'home'; show(tab); const p = me();
  document.querySelectorAll('.wer').forEach(w => { w.innerHTML = S.players.map(q => `<option value="${esc(q.id)}"${q.id === who ? ' selected' : ''}>${esc(q.name)}</option>`).join(''); });
  if (tab === 'home') hero(); if (tab === 'ziele') lernSeite(); if (tab === 'plan') { offen = null; planMalen(); zieleMalen($('zielliste2')); } if (tab === 'verlauf') verlaufMalen();
  if (tab === 'profil') { $('pfd').open = !p.cm; $('pn').value = p.name === 'Ich' ? '' : p.name; $('pc').value = p.cm || ''; $('pr').value = p.reach || ''; const b = bestSprung(); $('ich').innerHTML = !p.cm ? '' : [[de(p.cm / 100, 2), 'm groß'], [de(reachOf(p) / 100, 2), p.reach ? 'm Reichhöhe' : 'm Reichhöhe, geschätzt'], ...(b ? [[b, messung().vage ? 'cm Sprung, unsicher' : 'cm höchster Sprung']] : [])].map(([z, n]) => `<div><span class="gemalt">${z}</span>${n}</div>`).join('') + (b && p.cm ? `<p>Im Sprung kommt deine Hand auf ${de((reachOf(p) + A.ZEHEN + b) / 100, 2)}&nbsp;m: Reichhöhe, ${A.ZEHEN} cm Zehenstand und Sprung zusammen.</p>` : ''); }
}
document.querySelectorAll('.wer').forEach(w => { w.onchange = e => { who = e.target.value; offen = null; keep(); home(tab); }; });
$('seg').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) { mode = b.dataset.mode; keep(); verlaufMalen(); } };
$('zuverlauf').onclick = () => home('verlauf'); $('vzur').onclick = () => home('profil');
$('list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) result(S.tries.find(t => t.id === b.dataset.id)); };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => home(b.dataset.tab));
$('pf').onsubmit = e => { e.preventDefault(); if (!$('pf').reportValidity()) return; Object.assign(me(), { name: $('pn').value.trim() || me().name, cm: +$('pc').value, reach: +$('pr').value || null }); keep(); home(); };
$('pa').onclick = () => { const p = { id: 'p' + Date.now(), name: 'Spieler ' + (S.players.length + 1), cm: null, reach: null }; S.players.push(p); who = p.id; keep(); home('profil'); $('pfd').open = true; $('pn').select(); };
$('go').onclick = () => { $('blatt').hidden = false; }; $('bzu').onclick = () => { $('blatt').hidden = true; };
$('blatt').addEventListener('click', e => { const b = e.target.closest('[data-auf]'); if (b) { mode = b.dataset.auf; keep(); aufnehmen(); } });

// ---------- KI ----------
let pose = null, last = null, kiReady = null;
function ki() {
  return kiReady ||= (async () => {
    pose = new Pose({ locateFile: f => new URL('ki/' + f, document.baseURI).href });
    pose.setOptions({ modelComplexity: 1, smoothLandmarks: false, minDetectionConfidence: .5, minTrackingConfidence: .5 });
    pose.onResults(r => { last = r.poseLandmarks || null; });
    await pose.initialize();
  })().catch(e => { kiReady = null; throw e; });
}
let lock = Promise.resolve();
const detect = src => (lock = lock.catch(() => { }).then(async () => {
  await ki(); last = null; await pose.send({ image: src });
  return last && last.length === 33 ? last.map(q => [q.x * src.width, q.y * src.height, q.visibility ?? 1]) : null;
}));
function bones(c, p, w, ok = '#ffffff') {
  c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = ok;
  for (const [a, b] of BONES) if (p[a] && p[b]) { c.beginPath(); c.moveTo(p[a][0], p[a][1]); c.lineTo(p[b][0], p[b][1]); c.stroke(); }
  if (p[0]) { c.fillStyle = ok; c.beginPath(); c.arc(p[0][0], p[0][1], w * 2, 0, 7); c.fill(); }
}

// ---------- Kamera ----------
// Was gesagt, gestartet und gestoppt wird, entscheidet kamera.js. Hier hängen Bild, Ton und Knöpfe dran.
let stream = null, mr = null, run = 0, autom = load('auto', true), helfer = null, wecker = null, zaehlt = 0;
const stopCam = fertig => {
  run++; zaehlt = 0; helfer = null; if (mr && mr.state !== 'inactive') { mr.onstop = mr.onstart = mr.onerror = null; try { mr.stop(); } catch { } } mr = null;
  stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null; $('live').srcObject = null; $('cnt').textContent = ''; $('rec').className = ''; $('rec').ariaLabel = 'Aufnahme starten'; $('top').classList.remove('ok'); $('cam').classList.remove('ok');
  const w = wecker; wecker = null; if (!fertig) { Ansage.ende(); w?.release().catch(() => { }); return; }
  // Handy bleibt wach, bis die Auswertung durch ist
  Ansage.still(); setTimeout(() => { if ($('cam').hidden) Ansage.schlafen(); }, 5000); const pr = setInterval(() => { if ($('busy').hidden) { clearInterval(pr); w?.release().catch(() => { }); } }, 1500);
};
function altCam(t) { stopCam(); $('altp').textContent = t; show('alt'); }
const tmZeigen = () => { $('tm').innerHTML = '<small>Start</small>' + (autom ? 'automatisch' : timer ? 'nach ' + timer + ' s' : 'von Hand'); };
async function aufnehmen() {
  if (!me().cm) { home('profil'); $('pc').focus(); return; }
  ki().catch(() => { });
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return altCam('Dieser Browser gibt die Kamera nicht direkt frei. Mit der normalen Handykamera geht es genauso.');
  stopCam(); const my = ++run; Ansage.frei('Stell das Handy hin und geh ins Bild.'); // muss direkt im Fingertipp passieren, sonst bleibt das iPhone stumm
  show('cam'); $('hint').textContent = 'Kamera startet …'; tmZeigen();
  navigator.wakeLock?.request('screen').then(w => { if (my !== run) w.release(); else wecker = w; }).catch(() => { });
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    if (my !== run) return s.getTracks().forEach(t => t.stop());
    stream = s; const spurV = s.getVideoTracks()[0]; spurV.onended = () => { if (my === run) altCam('Die Kamera wurde unterbrochen. Tippe auf Nochmal.'); };
    $('live').srcObject = s; await $('live').play().catch(() => { });
    // Manche Handys geben erst auf Nachfrage 60 Bilder. Geht es nicht, bleibt es bei 30.
    try { if ((spurV.getSettings().frameRate || 0) < 50 && spurV.getCapabilities?.().frameRate?.max >= 59) await spurV.applyConstraints({ width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { min: 50, ideal: 60 } }); } catch { }
    if (my === run) preview(my);
  } catch (e) {
    if (my !== run) return;
    altCam(e.name === 'NotFoundError' ? 'Ich finde keine Kamera an diesem Gerät.' : 'Die direkte Kamera ist hier nicht freigegeben. Erlaube sie in den Einstellungen des Handys, oder nimm die normale Handykamera.');
  }
}
const small = document.createElement('canvas');
function grab(v, max) { const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)); small.width = Math.round(v.videoWidth * k); small.height = Math.round(v.videoHeight * k); small.getContext('2d').drawImage(v, 0, 0, small.width, small.height); return small; }
// Aufstellhilfe: Linie für die Füße, Umriss in passender Größe und oben der Platz, den die Bewegung braucht
function skizze(x, b, h, nurLinie) {
  const hoch = h > b, L = h * (hoch ? { dunk: .4, wurf: .48, drib: .62 } : { dunk: .36, wurf: .45, drib: .56 })[mode], f = h * (hoch ? .87 : .72), m = b / 2, d = Math.max(b, h) / 210, oben = f - L * { dunk: 1.65, wurf: 1.35, drib: 1.04 }[mode], w = L * .34;
  const zug = (...l) => { x.beginPath(); for (const z of l) z.forEach(([i, k], n) => x[n ? 'lineTo' : 'moveTo'](m + i * L, f + k * L)); x.stroke(); };
  x.save(); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = .9; x.lineWidth = d * 1.6; x.beginPath(); x.moveTo(m - w, f); x.lineTo(m + w, f); x.stroke();
  if (!nurLinie) { // Figur in einem Zug, damit sich nichts doppelt überdeckt
    x.globalAlpha = .38; x.lineWidth = L * .075; zug([[-.05, -.76], [-.045, -.5], [.045, -.5], [.05, -.76], [-.05, -.76]], [[0, -.76], [0, -.5]], [[-.05, -.5], [-.065, -.045]], [[.05, -.5], [.065, -.045]], [[-.075, -.775], [-.125, -.6], [-.13, -.45]], [[.075, -.775], [.125, -.6], [.13, -.45]]); x.beginPath(); x.arc(m, f - L * .925, L * .065, 0, 7); x.fill();
    if (mode !== 'drib') { x.globalAlpha = .6; x.lineWidth = d; x.setLineDash([d * 3, d * 3]); x.beginPath(); x.moveTo(m - w, oben); x.lineTo(m + w, oben); x.stroke(); x.setLineDash([]); x.beginPath(); x.moveTo(m, f - L * 1.06); x.lineTo(m, oben + d * 5); x.moveTo(m - d * 4, oben + d * 9); x.lineTo(m, oben + d * 5); x.lineTo(m + d * 4, oben + d * 9); x.stroke(); }
  }
  x.restore();
}
async function preview(my) {
  const v = $('live'), c = $('lc'), x = c.getContext('2d'), H = helfer = Kamera.neu(mode, { auto: autom }), zeiten = []; $('hint').textContent = 'KI wird geladen …';
  let letzte = 0, fehler = false, blick = 640, bilder = null, rate = 0, flott = 0, zaeh = 0;
  // Gezeigte Bilder pro Sekunde mitzählen: Bremst das Hinschauen die Kamera, hört es während der Aufnahme auf
  const zaehle = (z, i) => { if (my !== run) return; if (!bilder || z - bilder.z > 900) { if (bilder) { rate = (i.presentedFrames - bilder.n) / (z - bilder.z) * 1000; if (H.zustand === 'laeuft') { if (!flott) { flott = rate; if (rate < 20) H.blind = true; } else if (rate < flott * .8) { if (++zaeh > 1) H.blind = true; } else zaeh = 0; } } bilder = { z, n: i.presentedFrames }; } v.requestVideoFrameCallback(zaehle); };
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zaehle); else flott = 1;
  const mitte = () => [...zeiten].sort((a, b) => a - b)[zeiten.length >> 1] || 60;
  while (my === run) {
    if (!v.videoWidth) { await wait(120); continue; }
    const auf = H.zustand === 'laeuft', takt = Kamera.takt(mitte()), z = performance.now(); let p;
    if (auf && !takt) H.blind = true;
    if (!auf || (!H.blind && flott && z - letzte >= takt)) try { await ki(); const a = performance.now(); p = await detect(grab(v, auf ? 480 : blick)); letzte = a; zeiten.push(performance.now() - a); if (zeiten.length > 5) zeiten.shift(); fehler = false; } catch { fehler = true; p = undefined; }
    if (my !== run) return;
    const b = small.width, h = small.height, r = H.bild({ t: performance.now() / 1000, p, b, h, redet: Ansage.redet() });
    if (r.abbruch) Ansage.still();
    if (r.ansage && !Ansage.sag(r.ansage, !!r.neu)) Ansage.ton(r.ok ? 'gut' : 'falsch');
    $('hint').textContent = fehler && !auf ? 'KI lädt nicht. Du kannst trotzdem aufnehmen, prüfe dein Internet.' : r.hinweis;
    $('top').classList.toggle('ok', r.ok && !auf); $('cam').classList.toggle('ok', r.ok && !auf);
    if (auf) { if (c.width) c.width = c.width; } else { c.width = b; c.height = h; if (p) bones(x, p, 4); if (!r.ok) skizze(x, b, h, !!p); }
    if (r.start && !mr) rollen(H); if (r.stopp && mr?.state === 'recording') mr.stop();
    if (fehler && !auf) { H.blind = true; await wait(1500); if (my === run && H.zustand !== 'laeuft') H.blind = false; } else await wait(auf ? 70 : 50);
  }
}
$('cx').onclick = () => { stopCam(); home(); };
// Ein Knopf für die Startart: automatisch, von Hand, nach 5 oder 10 Sekunden
$('tm').onclick = () => { if (autom) { autom = false; timer = 0; } else if (!timer) timer = 5; else if (timer === 5) timer = 10; else { autom = true; timer = 0; } zaehlt = 0; $('cnt').textContent = ''; save('auto', autom); keep(); if (helfer) helfer.auto = autom; Ansage.still(); tmZeigen(); };
$('rec').onclick = async () => {
  if (mr) return void (mr.state !== 'inactive' && mr.stop()); if (!stream) return;
  if (zaehlt) { zaehlt = 0; $('cnt').textContent = ''; return; }
  const my = run, z = zaehlt = Date.now(); for (let i = autom ? 0 : timer; i > 0 && my === run && z === zaehlt; i--) { $('cnt').textContent = i; Ansage.ton('tick'); await wait(1000); }
  if (my !== run || z !== zaehlt) return; zaehlt = 0; $('cnt').textContent = ''; if (helfer) rollen(helfer);
};
function rollen(H) {
  if (mr || !stream) return; Ansage.still();
  // Safari nimmt MP4 über den Videochip auf. WebM würde es dort langsam in Software rechnen und Bilder verlieren.
  const safari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent), arten = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4']; if (safari) arten.unshift('video/mp4');
  const type = arten.find(t => MediaRecorder.isTypeSupported(t)) || '', parts = [], viel = (stream.getVideoTracks()[0]?.getSettings().frameRate || 30) > 40;
  try { mr = new MediaRecorder(stream, { mimeType: type || undefined, videoBitsPerSecond: viel ? 12e6 : 8e6, videoKeyFrameIntervalDuration: 200 }); } catch { mr = new MediaRecorder(stream); }
  const mt = mr.mimeType || type, my = run; mr.ondataavailable = e => e.data.size && parts.push(e.data);
  let piep = false; const start = () => { if (piep || my !== run) return; piep = true; Ansage.ton('start'); }; mr.onstart = start; setTimeout(start, 400);
  mr.onerror = () => { if (my === run) altCam('Die Aufnahme ist abgebrochen. Tippe auf Nochmal.'); };
  mr.onstop = () => { if (my !== run) return; const vorne = H.vonVorne(); stopCam(true); Ansage.ton('stopp'); Ansage.sag('Aufnahme fertig, komm her.' + (vorne ? ' Stell das Handy beim nächsten Mal seitlich.' : '')); analyse(new Blob(parts, { type: mt })); };
  mr.start(); H.beginn(performance.now() / 1000); $('top').classList.remove('ok'); $('cam').classList.remove('ok'); $('rec').className = 'on'; $('rec').ariaLabel = 'Aufnahme stoppen'; $('hint').textContent = 'Aufnahme läuft';
}
$('retry').onclick = () => aufnehmen(); $('altx').onclick = () => home();
$('nat').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) analyse(f); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('cam').hidden) { stopCam(); home(); } });

// ---------- Auswertung direkt nach der Aufnahme ----------
const wv = $('wv'); let url = null, job = 0;
const once = (el, ev, ms) => new Promise((r, j) => { const f = () => { clearTimeout(t); r(); }, t = setTimeout(() => { el.removeEventListener(ev, f); j(new Error('timeout ' + ev)); }, ms); el.addEventListener(ev, f, { once: true }); });
async function seek(t) {
  let mt = null; const cb = wv.requestVideoFrameCallback?.((_, m) => { mt = m.mediaTime; });
  const s = once(wv, 'seeked', 6000); wv.currentTime = t; await s;
  if (cb != null) { for (let i = 0; i < 8 && mt === null; i++) await wait(8); if (mt === null) wv.cancelVideoFrameCallback(cb); }
  return mt;
}
// Knie und Knöchel mindestens einer Seite müssen wirklich im Bild sein, sonst rät die KI nur
const sichtbar = (p, c) => [[25, 27], [26, 28]].some(s => s.every(k => p[k][2] > .5 && p[k][1] < c.height * 1.01 && p[k][0] > 0 && p[k][0] < c.width));
// Zeitpunkte von a bis b. Um einen halben Schritt versetzt, damit jeder Sprung mitten in ein Bild trifft und keins ausfällt.
const reihe = (a, b, step) => { const l = []; for (let t = a + step / 2; t <= b; t += step) l.push(t); return l; };
// Holt zu jeder Zeit das Bild und die Körperpunkte. Bilder, die schon in out stehen, werden nicht noch einmal berechnet.
async function scan(zeiten, prog, my, out = []) {
  let hakt = 0; out.weg ||= 0;
  for (let i = 0; i < zeiten.length; i++) {
    const t = zeiten[i]; let mt; try { mt = await seek(t); hakt = 0; } catch (e) { if (my !== job) throw new Error('abbruch'); if (++hakt > 2) throw e; continue; } if (my !== job) throw new Error('abbruch');
    prog(i / zeiten.length); const bt = mt ?? t; if (out.some(f => Math.abs(f.t - bt) < .004)) continue;
    const img = grab(wv, 960), p = await detect(img), c = $('bc'); if (my !== job) throw new Error('abbruch');
    c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); if (p) bones(x, p, 5);
    if (p) { if (sichtbar(p, img)) out.push({ t: bt, p }); else out.weg++; }
  }
  return out.sort((a, b) => a.t - b.t);
}
$('bx').onclick = () => { job++; home(); };
const nein = m => Object.assign(new Error(m), { nutzer: true });
// Der Spieler steht noch am Korb: das Wichtigste laut sagen
function ansagen(e, top) { const w = e.mode === 'dunk' ? (e.sicher === false ? 'Ungefähr ' : '') + e.jump + ' Zentimeter. ' : e.mode === 'drib' ? e.proMin + ' Dribblings pro Minute. ' : ''; window.Ansage?.sag(w + (top ? top.tip[0] + '.' : unklar(e.metrics) ? 'Die Technik war nicht klar zu erkennen.' : 'Kein grober Fehler.')); }
async function analyse(blob) {
  const my = ++job, p = me(), md = mode; show('busy'); const bar = $('bar').firstChild; bar.style.width = '2%'; $('bs').textContent = 'KI wird geladen …';
  try {
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    const m = once(wv, 'loadeddata', 15000); wv.src = url; wv.load(); wv.play().then(() => wv.pause()).catch(() => { }); await m.catch(() => { throw nein('Dieses Video lässt sich nicht öffnen. Nimm es neu auf, am besten direkt in der App.'); }); wv.pause();
    if (!isFinite(wv.duration)) { const d = once(wv, 'durationchange', 6000).catch(() => { }); wv.currentTime = 1e7; await d; await wait(150); }
    const D = isFinite(wv.duration) ? wv.duration : wv.currentTime || 8; if (D < .8) throw nein('Die Aufnahme ist zu kurz. Nimm mindestens zwei Sekunden auf, mit Anlauf und Landung.');
    await ki().catch(() => { throw nein('Die KI konnte nicht laden. Öffne die App einmal mit Internet und versuch es dann nochmal.'); }); if (my !== job) return;
    const prog = (a, b) => q => { bar.style.width = a + (b - a) * Math.min(1, q) + '%'; };
    const wenig = 'Du warst nur in wenigen Bildern zu erkennen. Mehr Licht, kein Gegenlicht und keine anderen Leute im Bild helfen.';
    const zuWenig = q => { if (q.weg > q.length * .4) throw nein('Deine Beine sind nicht durchgehend im Bild. Geh weiter weg, sodass Kopf bis Füße immer zu sehen sind.'); }, zuKurz = (q, n) => { if (q.length < n) { if (q.weg > 2) zuWenig({ weg: 1, length: 0 }); throw nein(wenig); } };
    let r;
    if (md === 'drib') { $('bs').textContent = 'Zähle deine Dribblings …'; const fr = await scan(reihe(.2, D - .02, 1 / 16), prog(4, 98), my); zuWenig(fr); zuKurz(fr, 20); r = A.drib(fr, p); } else {
      // Erst grob suchen, dann 30 Bilder/s um den Moment, zuletzt rund um Absprung und Landung bzw. Abwurf nachlegen
      $('bs').textContent = 'Suche den richtigen Moment …';
      const grob = await scan(reihe(0, D - .02, Math.max(.16, D / 80)), prog(4, 34), my);
      if (grob.length < 5 && grob.weg) zuWenig(grob); const L = A.momente(grob, md), Z = D - .01, dunk = md === 'dunk'; let halt = null;
      for (const t of L) try {
        $('bs').textContent = halt ? 'Prüfe einen zweiten Versuch …' : dunk ? 'Messe Anlauf, Absprung und Flug …' : 'Messe Arm, Beine und Abwurf …';
        const fr = await scan(dunk ? reihe(Math.max(0, t - 1.5), Math.max(0, t - .8), 1 / 20).concat(reihe(Math.max(0, t - .8), Math.min(Z, t + .9), 1 / 30)) : reihe(Math.max(0, t - 1.3), Math.min(Z, t + .9), 1 / 30), prog(34, 88), my);
        zuWenig(fr); for (const [a, b] of A.fein(fr, md, p)) await scan(reihe(Math.max(0, a), Math.min(Z, b), 1 / 60), prog(88, 98), my, fr);
        zuKurz(fr, 14); r = A[md](fr, p); break;
      } catch (e) { if (!e.nutzer) throw e; halt ||= e; } // Meldung des ersten Versuchs zeigen, wenn auch der zweite nichts ergibt
      if (!r) throw halt;
    }
    const top = r.metrics.find(x => x.id === r.faults[0]);
    const e = { id: 't' + Date.now(), at: Date.now(), who: p.id, mode: md, metrics: r.metrics, faults: r.faults, urteil: r.urteil, sicher: r.sicher, grund: r.grund, spanne: r.spanne, kurz: top ? top.tip[0] : unklar(r.metrics) ? 'Technik nicht erkannt' : 'Technik sauber', seq: A.pack(r), t0abs: r.t0, hit: null };
    if (md === 'dunk') Object.assign(e, { jump: r.jump, reach: r.reach, pot: r.pot, miss: r.miss, hand: r.hand, art: r.art }); else if (md === 'drib') Object.assign(e, { proMin: r.proMin, anzahl: r.anzahl, seite: r.seite }); else Object.assign(e, { abwurf: r.abwurf, hand: r.hand });
    ansagen(e, top); S.tries.push(e); keep(); result(e, { frames: r.frames, t0: r.t0, w: small.width, h: small.height });
  } catch (e) {
    if (my !== job || e.message === 'abbruch') return;
    $('bt').textContent = 'Das hat nicht geklappt'; window.Ansage?.sag('Das hat nicht geklappt. ' + (e.nutzer ? e.message.split('. ')[0] + '.' : '')); $('bs').textContent = e.nutzer ? e.message : 'Die Auswertung ist hängen geblieben. Schließ andere Apps, öffne diese App neu und versuch es nochmal.'; console.error(e); $('bx').textContent = 'Zurück';
    return;
  }
}
new MutationObserver(() => { if ($('busy').hidden) { $('bt').textContent = 'Analyse läuft'; $('bx').textContent = 'Abbrechen'; } }).observe($('busy'), { attributes: true });
// Prozent groß an die Wand malen, bei einem Fehler auf die Hinweisseite umschalten
new MutationObserver(() => { $('bz').textContent = Math.round(parseFloat($('bar').firstChild.style.width) || 0); }).observe($('bar').firstChild, { attributes: true });
new MutationObserver(() => { $('busy').classList.toggle('fehler', $('bt').textContent !== 'Analyse läuft'); $('bh').innerHTML = document.querySelector(`[data-auf=${mode}]`)?.innerHTML || ''; }).observe($('bt'), { childList: true, characterData: true, subtree: true });
$('bn').onclick = () => { job++; aufnehmen(); };

// ---------- Ergebnis ----------
let cur = null, vid = null, play = 0;
const wert = m => m.unit === 'ms' ? de(m.v / 1000, 2) + ' s' : de(m.v, m.digits) + (m.unit === '°' || m.unit === '×' ? '' : ' ') + m.unit;
const ziel = m => m.unit === 'ms' ? (m.hi >= 5000 ? 'ab ' + de(m.lo / 1000, 2) : de(m.lo / 1000, 2) + ' bis ' + de(m.hi / 1000, 2)) + ' s' : m.hi >= 5000 ? 'ab ' + m.lo + ' ' + m.unit : m.unit === '°' && m.hi === 180 ? 'ab ' + m.lo + '°' : de(m.lo, m.digits) + ' bis ' + de(m.hi, m.digits) + (m.unit === '°' ? '°' : ' ' + m.unit);
function balken(m) { const hi = m.hi >= 5000 ? m.lo * 3 : m.hi, a = Math.min(m.v, m.lo) - m.tol, b = Math.max(Math.min(m.v, hi * 3 + 9), hi) + m.tol, q = v => Math.max(0, Math.min(100, (v - a) / (b - a) * 100)); return `<div class="tr"><i style="left:${q(m.lo)}%;width:${(m.hi >= 5000 || m.unit === '°' && m.hi === 180 ? 100 : q(hi)) - q(m.lo)}%"></i><u style="left:${q(m.v)}%"></u></div>`; }
const fault = m => `<h2>${esc(m.tip[0])}</h2><p>${esc(m.tip[1])}</p><button class="haupt" data-fix="${esc(m.id)}">Zeig mir, wie es richtig geht</button>`, faultMehr = m => `<p><b>Übung:</b> ${esc(m.tip[2])}</p><button class="neben" data-t="${m.t}" data-n="${esc(m.id)}">In meiner Aufnahme zeigen</button>`;
const hauptwert = e => ({ dunk: e.jump, drib: e.proMin })[e.mode];
// Maßband neben der Zahl: 9 Pixel je Schritt, läuft beim Hochzählen mit
function massband(bis, je, marken) { const H = Math.ceil(bis / je / 10 + 3) * 10, z = []; for (let i = 0; i <= H; i += 10) z.push(`<span style="bottom:${i * 9}px">${i * je}</span>`); return `<div class="mass"><div id="rm" style="height:${H * 9}px">${z.join('')}${marken.map(([w, t]) => `<u style="bottom:${w / je * 9}px">${t}</u>`).join('')}</div></div><div class="zeiger"></div>`; }
function zaehlen(bis, je, ende) {
  const my = play, t0 = performance.now(), D = 900 + Math.min(500, bis / je * 6), setz = w => { $('rz').firstChild.data = Math.round(w); $('rm').style.transform = `translateY(calc(-100% + ${w / je * 9}px))`; };
  const f = z => { if (!$('rz') || !$('rm')) return; const q = my === play && !$('res').hidden ? Math.min(1, Math.max(0, z - t0) / D) : 1; setz(bis * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(f); else ende(); }; setz(0); requestAnimationFrame(f);
}
// Kaum etwas klar im Bild? Dann lieber nichts über die Technik behaupten.
const HILFE = { richtung: 'Über 100 % heißt: Du springst mehr nach vorne als nach oben.', kontakt: 'So lange steht dein Sprungfuß vor dem Abheben.', schritt: 'Über 1 heißt: Der vorletzte Schritt ist länger.', timing: 'Plus heißt: Die Hand ist erst nach dem höchsten Punkt oben.', sync: 'Minus heißt: Der Ball ist schon vor dem höchsten Punkt weg.', nach: 'So lange bleibt die Wurfhand nach dem Abwurf oben.' };
const unklar = M => M.filter(m => !m.unsicher).length * 2 < M.length;
function ohneFehler(e, klar, gut) {
  if (unklar(e.metrics)) return '<h2>Technik nicht zu erkennen</h2><p>Nur ' + klar.length + ' von ' + e.metrics.length + ' Werten waren klar im Bild. Film genau von der Seite, bei gutem Licht, und nimm direkt in der App auf.</p><button class="haupt" data-do="neu">Nochmal aufnehmen</button>';
  const k = klar.filter(m => m.rat).sort((a, b) => ab(b) - ab(a))[0]; if (k) return `<h2>Kein grober Fehler</h2><p>Knapp daneben: ${esc(k.name)}, ${wert(k)} statt ${ziel(k)}. ${esc(k.rat[2])}</p><button class="haupt" data-fix="${esc(k.id)}">Zeig mir, wie es richtig geht</button><button class="neben" data-do="neu">Nochmal aufnehmen</button>`;
  const ich = e.who === me().id && me().cm, nx = e.mode === 'dunk' && ich && !(e.miss > 0) ? naechster(Math.max(e.jump, bestSprung())) : null, [text, clip, knopf] = e.mode === 'wurf' ? ['Nächster Schritt: einen Schritt weiter weg vom Korb, mit genau derselben Form.', 'freiwurf', 'Freiwurf ansehen'] : e.mode === 'drib' ? ['Nächster Schritt: genauso tief, jetzt mit Handwechsel.', 'Crossover', 'Crossover ansehen'] : e.miss > 0 ? ['Jetzt fehlt nur noch Höhe. Die holst du mit Sprungkraft.', 'cmj', 'Sprungübung ansehen'] : nx ? ['Nächster Schritt: ' + (NAME[nx] || nx) + ', dafür brauchst du ' + dunkBedarf(nx) + ' cm.', nx, (NAME[nx] || nx) + ' ansehen'] : ['Such dir einen schwereren Dunk aus.', 'Durch die Beine', 'Durch die Beine ansehen'];
  return `<h2>Kein grober Fehler</h2><p>${gut === e.metrics.length ? 'Alle Werte' : 'Alle klar erkannten Werte'} liegen im Zielbereich. ${text}</p><button class="haupt" data-lern="${esc(clip)}">${knopf}</button><button class="neben" data-do="neu">Nochmal aufnehmen</button>`;
}
const ab = m => Math.max(m.lo - m.v, m.v - m.hi, 0) / m.tol;
function result(e, v = null) {
  cur = e; vid = v; play++; show('res'); $('res').classList.toggle('video', !!v); $('rw').className = 'wand ' + (v ? 'echt' : 'figur'); knopf('rp', 0); const hoch = Math.min(500, ($('rw').clientWidth || 360) * 1.1); $('res').style.setProperty('--hoch', hoch + 'px');
  const nm = S.players.find(p => p.id === e.who)?.name || '', F = e.faults.map(id => e.metrics.find(m => m.id === id)).filter(Boolean), W = hauptwert(e), sicher = e.sicher !== false;
  // Rekord nur feiern, wenn die Messung sicher ist, es einen früheren sicheren Wert gibt und der Abstand größer ist als die Messungenauigkeit
  const alle = S.tries.filter(t => t.who === e.who && t.mode === e.mode && t.id !== e.id && t.sicher !== false && !(e.spanne != null && t.alt)), alt = alle.filter(t => t.at < e.at).reduce((m, t) => Math.max(m, hauptwert(t) || 0), 0), rekord = sicher && W && alt > 0 && W - alt >= (e.mode === 'dunk' ? e.spanne ?? 2 : 3) && (v || alle.every(t => (hauptwert(t) || 0) < W));
  const neu = rekord && e.mode === 'dunk' && e.who === me().id && me().cm ? A.DUNKS.filter(d => dunkBedarf(d[0]) <= W && dunkBedarf(d[0]) > alt).map(d => NAME[d[0]] || d[0]) : [];
  const band = () => rekord ? `<div id="rekord">${v ? 'Neuer' : 'Dein'} Rekord, ${W - alt}${e.mode === 'dunk' ? ' cm höher' : ' mehr pro Minute'}${v ? `<small>${neu.length ? 'Die Höhe reicht jetzt für: ' + neu.slice(0, 2).join(', ') : 'Vorher waren es ' + alt + (e.mode === 'dunk' ? ' cm.' : '.')}</small>` : `<small>${satz}</small>`}</div>` : '';
  const klar = e.metrics.filter(m => !m.unsicher), gut = klar.filter(m => !e.faults.includes(m.id) && !m.rat).length, zahl = W ?? gut, satz = e.mode === 'dunk' ? (sicher ? '' : 'Ungefähr ') + W + ' cm hoch' + (e.spanne && sicher ? ' (± ' + e.spanne + ' cm)' : '') + ', ' + (e.miss > 0 ? e.miss + (e.miss === 1 ? ' cm fehlt' : ' cm fehlen') + ' bis zum Dunk' : 'das reicht zum Dunken') : e.mode === 'drib' ? W + ' Dribblings pro Minute' : gut + ' von ' + klar.length + (klar.length < e.metrics.length ? ' sicher gemessenen' : '') + ' Werten im Zielbereich';
  const mb = v && W ? massband(W, e.mode === 'dunk' ? 1 : 2, [...(alt && Math.abs(W - alt) > 2 ? [[alt, 'vorher ' + alt]] : []), ...(e.miss > 3 ? [[W + e.miss, 'Dunk ' + (W + e.miss)]] : [])]) : '';
  $('rh').innerHTML = `<div class="zeig${String(zahl).length > 2 ? ' drei' : ''}${sicher ? '' : ' vage'}"><span class="gemalt${rekord ? ' gold' : ''}" id="rz">${zahl}${e.mode === 'wurf' ? `<small>von ${klar.length}</small>` : ''}</span>${mb}</div>${v ? band() : ''}`;
  if (!v) { $('res').style.setProperty('--zf', '100px'); $('res').style.setProperty('--zf', Math.min(290, ($('rw').clientWidth - 96) / $('rz').offsetWidth * 100) + 'px'); }
  document.querySelector('#res h1').textContent = { dunk: 'Dein Sprung', drib: 'Dein Dribbling', wurf: 'Dein Wurf' }[e.mode];
  $('rf').innerHTML = (v || !rekord ? `<p class="satz">${satz}</p>` : band()) + (sicher ? '' : `<div class="warnung">${sym('achtung')}<span><b>Die Messung ist unsicher.</b> ${e.grund || 'Nimm den Sprung am besten nochmal auf, mit Landung im Bild.'}</span></div>`)
    + (F.length ? fault(F[0]) : ohneFehler(e, klar, gut));
  $('rb').innerHTML = (F.length ? '<button class="neben" data-do="neu">Nochmal aufnehmen</button>' : '')
    + (e.mode === 'wurf' ? '<h3>Ging er rein?</h3><div class="zwei" style="margin-top:12px"><button data-hit="1">Drin</button><button data-hit="0">Daneben</button></div><div id="wohin"></div>' : '')
    + '<div class="menue">' + (F.length ? `<details><summary>Mehr dazu</summary>${e.mode === 'wurf' ? '' : `<p>${esc(e.urteil[1])}</p>`}${faultMehr(F[0])}</details>` : '')
    + (F.length > 1 ? `<details><summary>Weitere Fehler</summary>${F.slice(1, 3).map(m => `<div class="extra"><h3>${esc(m.tip[0])}</h3><p>${esc(m.tip[1])}</p><button class="neben" data-fix="${esc(m.id)}">Video ansehen</button></div>`).join('')}</details>` : '')
    + '<details><summary>Alle Messwerte</summary>' + e.metrics.map(m => `<div class="m${m.unsicher ? ' vage' : ''}"><div><span>${esc(m.name)}</span><span class="v${e.faults.includes(m.id) ? ' x' : ''}">${wert(m)}</span></div>${balken(m)}<small>${m.unsicher ? 'Hier war das Bild nicht klar genug, zählt nicht mit. ' : ''}Ziel: ${ziel(m)}${HILFE[m.id] ? '. ' + HILFE[m.id] : ''}</small></div>`).join('') + '<p class="s">Die KI schätzt Gelenke aus dem Bild. Einige cm und Grad Abweichung sind normal, die Zielbereiche sind Faustwerte.</p></details>'
    + `<details><summary>Vergleichen oder löschen</summary><p>${esc(nm)}, ${day(e.at)}</p><div class="zwei" style="margin-top:12px"><button data-do="vs">Vergleichen</button><button data-do="del">Löschen</button></div></details></div>`;
  if (mb) { if (ruhig) $('rm').style.transform = `translateY(calc(-100% + ${W / (e.mode === 'dunk' ? 1 : 2) * 9}px))`; else { $('rw').classList.add('zaehlt'); $('rz').classList.remove('gold'); zaehlen(W, e.mode === 'dunk' ? 1 : 2, () => { $('rw').classList.remove('zaehlt'); if (rekord) { $('rz').classList.add('gold'); $('rw').classList.add('neu'); try { navigator.vibrate?.([60, 60, 160]); } catch { } } }); } }
  hits(); const n = v ? v.frames.length : e.seq.length; $('rs').max = n - 1; const zero = v ? v.frames.findIndex(f => f.t >= v.t0) : e.seq.findIndex(f => f[0] >= 0); $('rs').value = zero; regler('rs'); draw(+$('rs').value);
}
// Wohin ging der Ball? Daraus wird ein Tipp für den nächsten Wurf
const WIE = { kurz: ['Zu kurz', 'Hol mehr Schwung aus den Knien und streck den Arm ganz nach oben. Nicht mit dem Arm stoßen.', 'freiwurf'], lang: ['Zu lang', 'Gleicher Schwung, aber ein höherer Bogen. Die Hand bleibt oben und klappt locker nach.', 'fehl_schub'], links: ['Links vorbei', 'Ellenbogen unter den Ball, die Finger zeigen danach mitten in den Korb. Die Führhand drückt nicht mit.', 'griff'], rechts: ['Rechts vorbei', 'Ellenbogen unter den Ball, die Finger zeigen danach mitten in den Korb. Steht der Ellenbogen raus, geht der Ball schräg weg.', 'fehl_arm'] };
function hits() {
  document.querySelectorAll('[data-hit]').forEach(b => b.classList.toggle('haupt', cur.hit != null && +b.dataset.hit === +cur.hit)); const w = $('wohin'); if (!w) return; const q = WIE[cur.wie];
  w.innerHTML = cur.hit == null ? '' : cur.hit ? '<p>Gut. Merk dir das Gefühl und mach denselben Wurf gleich nochmal.</p>' : `<h3>Wohin ging er?</h3><div class="vier">${Object.entries(WIE).map(([k, v]) => `<button data-wie="${k}"${cur.wie === k ? ' class="haupt"' : ''}>${v[0]}</button>`).join('')}</div>${q ? `<p>${q[1]}</p><button class="neben" data-lern="${q[2]}">Video dazu ansehen</button>` : ''}`;
}
function ausschnitt(v) {
  const F = v.frames, o = Math.min(...F.map(f => Math.min(f.p[0][1], f.p[19][1], f.p[20][1]))), u = Math.max(...F.map(f => Math.max(f.p[31][1], f.p[32][1], f.p[29][1], f.p[30][1]))), h = Math.min(v.h, (u - o) * 1.3), b = Math.min(v.w, h * .86), hx = F.map(f => (f.p[23][0] + f.p[24][0]) / 2);
  return { h, b, y: Math.max(0, Math.min(v.h - h, o - h * .13)), x: hx.map((_, i) => { const w = hx.slice(Math.max(0, i - 12), i + 13); return w.reduce((s, n) => s + n, 0) / w.length; }) };
}
let drawing = false, next = null;
async function draw(i) {
  if (!vid) { Lernen.buehne($('rc'), [cur], cur.seq[i][0] / 1000, cur.mode !== 'dunk'); return; }
  next = i; if (drawing) return; drawing = true;
  while (next !== null) { const k = next; next = null; const f = vid?.frames[k]; if (!f) break; try { await seek(f.t + .001); } catch { break; } if (!vid) break;
    // Ausschnitt folgt dem Spieler, sonst ist er im Bild winzig
    const c = $('rc'), a = vid.nah ||= ausschnitt(vid), W = 780, H = Math.round(W * a.h / a.b), m = W / a.b, q = wv.videoWidth / vid.w, sx = Math.max(0, Math.min(vid.w - a.b, a.x[k] - a.b / 2)); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(wv, sx * q, a.y * q, a.b * q, a.h * q, 0, 0, W, H); bones(x, f.p.map(p => [(p[0] - sx) * m, (p[1] - a.y) * m]), 6); }
  drawing = false;
}
$('rs').oninput = e => { play++; knopf('rp', 0); regler('rs'); draw(+e.target.value); };
$('rp').onclick = async () => {
  if ($('rp').dataset.an) { play++; knopf('rp', 0); return; }
  const my = ++play, s = $('rs'); knopf('rp', 1); if (+s.value >= +s.max) s.value = 0;
  while (my === play && +s.value < +s.max) { s.value = +s.value + 1; regler('rs'); await Promise.all([draw(+s.value), wait(vid ? 45 : 60)]); }
  if (my === play) knopf('rp', 0);
};
$('rf').onclick = $('rb').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lern) { play++; knopf('rp', 0); const e = cur, v = vid, y = scrollY; const zur = () => { result(e, v); scrollTo(0, y); }; if (Lernen.FEHL[b.dataset.lern]) { fehlerVideo(b.dataset.lern); zurueck = zur; return; } return lernen(b.dataset.lern, zur); }
  if (b.dataset.fix) { play++; knopf('rp', 0); return korrigieren(cur, b.dataset.fix); }
  if (b.dataset.t) { play++; knopf('rp', 0); const m = cur.metrics.find(x => x.id === b.dataset.n), F = vid ? vid.frames.map(f => f.t) : cur.seq.map(f => f[0] / 1000 + cur.t0abs); let k = 0; F.forEach((t, i) => { if (Math.abs(t - m.t) < Math.abs(F[k] - m.t)) k = i; }); $('rs').value = k; regler('rs'); draw(k); $('rc').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  if (b.dataset.hit) { cur.hit = b.dataset.hit === '1'; if (cur.hit) delete cur.wie; keep(); hits(); }
  if (b.dataset.wie) { cur.wie = b.dataset.wie; keep(); hits(); }
  const d = b.dataset.do; if (!d) return; play++;
  if (d === 'del') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Wirklich löschen?'; return; } const id = cur.id; S.tries = S.tries.filter(t => t.id !== id); keep(); }
  vid = null; if (d === 'vs') { mode = cur.mode; keep(); return mode === 'drib' ? home('verlauf') : versus(cur.id); } home(); if (d === 'neu') aufnehmen();
};

// ---------- Vergleich ----------
function versus(first) {
  const T = S.tries.filter(t => t.mode === mode); if (T.length < 2) { home(); return; } show('vs'); const own = first ? T.find(t => t.id === first) : T[T.length - 1], other = [...T].reverse().find(t => t.who !== own.who) || [...T].reverse().find(t => t !== own);
  const mehrere = new Set(T.map(t => t.who)).size > 1, zeit = t => T.filter(q => q !== t && q.who === t.who && day(q.at) === day(t.at)).length ? ' ' + new Date(t.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '', o = s => [...T].reverse().map(t => `<option value="${esc(t.id)}"${t === s ? ' selected' : ''}>${[mehrere ? esc(S.players.find(p => p.id === t.who)?.name || '?') : '', t.jump ? t.jump + ' cm' : '', day(t.at) + zeit(t)].filter(Boolean).join(', ')}</option>`).join('');
  $('va').innerHTML = o(own); $('vb').innerHTML = o(other); $('vsl').value = 0; knopf('vp', 0); paint(); table();
}
const vsName = (e, i, L) => L[0].who === L[1].who ? (i ? 'Rechts' : 'Links') : S.players.find(p => p.id === e.who)?.name || '?';
const pair = () => ['va', 'vb'].map(i => S.tries.find(t => t.id === $(i).value));
function paint() { regler('vsl'); Lernen.buehne($('vc'), pair().map((e, i, L) => ({ ...e, name: vsName(e, i, L) })), +$('vsl').value / 1000, mode === 'wurf'); }
function table() { const P = pair(), [a, b] = P, na = esc(vsName(a, 0, P)), nb = esc(vsName(b, 1, P)), R = [['Wert', na, nb]], d = (a.jump || 0) - (b.jump || 0), fa = a.faults.length - b.faults.length;
  $('vsatz').textContent = a === b ? 'Wähl zwei verschiedene Versuche.' : [mode === 'dunk' ? (Math.abs(d) < 3 ? 'Beide springen etwa gleich hoch.' : (n => /^(Links|Rechts)$/.test(n) ? n + ' sind es ' + Math.abs(d) + ' cm mehr.' : n + ' springt ' + Math.abs(d) + ' cm höher.')(d > 0 ? vsName(a, 0, P) : vsName(b, 1, P))) : '', fa ? (fa < 0 ? vsName(a, 0, P) : vsName(b, 1, P)) + ' hat weniger Fehler.' : ''].filter(Boolean).join(' ') || 'Beide haben gleich viele Fehler.'; if (mode === 'dunk') R.push(['Sprunghöhe', a.jump + ' cm', b.jump + ' cm']); a.metrics.forEach(m => { const n = b.metrics.find(q => q.id === m.id); if (n) R.push([m.name, wert(m), wert(n), a.faults.includes(m.id), b.faults.includes(m.id)]); }); $('vt').innerHTML = R.map(r => `<div class="d" style="display:grid;grid-template-columns:minmax(0,1.6fr) 1fr 1fr"><span>${r[0]}</span><b${r[3] ? ' class="x"' : ''}>${r[1]}</b><b${r[4] ? ' class="x"' : ''}>${r[2]}</b></div>`).join(''); }
$('cmp').onclick = () => versus(); // Hinweis zur Farbe nur, wenn etwas farbig ist
new MutationObserver(() => { $('vfarb').hidden = !$('vt').querySelector('.x'); }).observe($('vt'), { childList: true });
 $('va').onchange = $('vb').onchange = () => { paint(); table(); };
$('vsl').oninput = () => { play++; knopf('vp', 0); paint(); };
$('vp').onclick = async () => { if ($('vp').dataset.an) { play++; knopf('vp', 0); return; } const my = ++play, s = $('vsl'); knopf('vp', 1); if (+s.value >= 690) s.value = -900; while (my === play && +s.value < 690) { s.value = +s.value + 16; paint(); await wait(48); } if (my === play) knopf('vp', 0); };
$('vx').onclick = () => { play++; home('verlauf'); }; $('rx').onclick = () => { play++; vid = null; home(); };
// ---------- Lernvideos und Korrektur-Video ----------
const filmH = () => Math.max(360, Math.min(600, innerHeight * .57));
let film = null, laeuft = false, tempo = 1, zurueck = null, hand = null, ton = load('ton', false), gesagt = '', redet = false;
const TIPPS = { ein: ['Der vorletzte Schritt ist der wichtigste: lang und tief, danach kurz und schnell.', 'Gut für Dunks aus vollem Lauf.'], zwei: ['Die Arme müssen hinten sein, wenn du tief gehst.', 'Gut aus kurzem Anlauf und für beidhändige Dunks.'], griff: ['Zwischen Handfläche und Ball passt noch ein Finger.', 'Der Daumen der Führhand drückt nicht mit, sonst dreht sich der Ball schräg.', 'Ohne Korb üben: im Liegen gerade nach oben werfen und wieder fangen.'], wurfform: ['Die andere Hand bleibt unten. So merkst du sofort, ob der Ball gerade auf der Wurfhand liegt.', 'Der Ball liegt auf den Fingern, zwischen Handfläche und Ball passt noch ein Finger.', '20 Treffer aus einem Schritt Abstand, erst dann einen Schritt zurück.'],
  freiwurf: ['Immer derselbe Ablauf vor dem Wurf: zum Beispiel einmal dribbeln, durchatmen, werfen.', 'Die Kraft kommt aus den Beinen. Der Arm lenkt nur.', 'Ball zu kurz: mehr aus den Knien. Ball links oder rechts vorbei: Ellenbogen unter den Ball.'],
  wurf: ['Die Form ist genau die vom Freiwurf. Neu ist nur der Sprung.', 'Kurz vor dem höchsten Punkt loslassen und da landen, wo du abgesprungen bist.', 'Dein Wurfarm soll jedes Mal gleich aussehen. Wird er unsauber, geh wieder näher ran.'],
  kniebeuge: ['3 × 10 Wiederholungen. Runter langsam, hoch zügig.', 'Zu leicht? Rucksack oder Gewicht dazu, aber nur so viel, dass die Form sauber bleibt.', 'Bei Knie- oder Rückenschmerzen aufhören und abklären lassen.'], split: ['3 × 8 pro Bein.', 'Später den hinteren Fuß auf eine Treppenstufe legen, dann wird es deutlich schwerer.'], heben: ['3 × 8 pro Bein, langsam.', 'Der Rücken bleibt gerade wie ein Brett. Wird er rund, geh weniger tief.'], waden: ['3 × 15 Wiederholungen, oben zwei Sekunden halten.', 'Auf einer Treppenstufe kann die Ferse tiefer. Später auf einem Bein.'],
  langkurz: ['3 × 6 Wiederholungen, dazwischen gut erholen.', 'Sprich „laaang, kurz“ laut mit. Geht auch im Garten.'], cmj: ['4 × 5 Wiederholungen, jede mit voller Kraft.', 'Zwischen den Sätzen 2 Minuten Pause. Bei Müdigkeit aufhören, müde Sprünge bringen nichts.'], drop: ['4 × 5 Wiederholungen von einer niedrigen, festen Stufe.', 'Höchstens zweimal pro Woche und nur aufgewärmt. Bei Knie- oder Sehnenschmerzen weglassen.'], wand: ['3 × 6 Sprünge pro Arm. Marke mit Kreppband kleben.', 'Seitlich zur Wand springen, damit du nicht dagegen läufst.'] };
const stumm = () => { redet = false; try { speechSynthesis.cancel(); } catch { } };
function sagen(t) {
  if (!ton || !t || t === gesagt || !('speechSynthesis' in window)) return; gesagt = t; stumm();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.05; redet = true; const ende = () => { if (gesagt === t) redet = false; }; u.onend = u.onerror = ende; setTimeout(ende, 1200 + t.length * 85); speechSynthesis.speak(u);
}
function bild() { const t = film.malen(Math.min(film.n - 1, film.i)); if ($('kcap').textContent !== t) { $('kcap').textContent = t; if (laeuft) sagen(t); } $('ks').value = film.i; regler('ks'); }
function spielen(an) {
  laeuft = an; knopf('kp', an); if (!an) { stumm(); return; } const f = film; let vor = null; gesagt = ''; sagen($('kcap').textContent);
  // Mit Stimme wartet das Video am Ende eines Halts, bis der Satz fertig ist
  const takt = z => { if (!laeuft || film !== f || $('clip').hidden) return; if (vor !== null) { const d = Math.min(.1, (z - vor) / 1000), n = f.i + d * 30 * tempo; if (!(redet && f.steht(f.i, n))) f.i = n; if (hand && !zug) hand.t += d; fuehren(f, d); } vor = z; if (f.i >= f.n) { f.i = 0; f.runde = 1; gesagt = ''; if (hand) hand.t = Math.max(hand.t, 3); } bild(); requestAnimationFrame(takt); };
  requestAnimationFrame(takt);
}
function starten(titel, f, unten, weg) { film = { i: 0, ...f }; zurueck = weg; show('clip'); $('kcap').textContent = ''; $('kt').textContent = titel; $('kb').innerHTML = unten; $('ks').max = f.n - 1; hand = null; $('ks').style.setProperty('--marken', f.marken?.length ? 'linear-gradient(90deg,' + f.marken.map(m => { const p = `12px + ${(m / (f.n - 1)).toFixed(4)}*(100% - 24px)`; return `#0000 calc(${p} - 2px),var(--ziel) calc(${p} - 2px) calc(${p} + 2px),#0000 calc(${p} + 2px)`; }).join(',') + ')' : 'none'); $('kd').style.opacity = f.dreh ? 1 : 0; if (f.dreh) setTimeout(() => { $('kd').style.opacity = 0; }, 3500); bild(); spielen(!matchMedia('(prefers-reduced-motion:reduce)').matches); }
function lernen(id, weg) {
  const c = Lernen.clip(id), R = Lernen.regie(c, ruhig), d = A.DUNKS.find(x => x[0] === id), t = c.tipps || TIPPS[id], y = scrollY;
  const best = bestSprung(), p = me(), fehlt = d && p.cm ? dunkBedarf(id) - best : null;
  starten(NAME[id] || id, { n: R.n, dreh: R, frei: c.frei, marken: R.marken, steht: R.steht, malen: i => { film.v = R.zeichne($('kc'), i, { hoehe: filmH(), hand, runde: film.runde }); return R.texte[R.hinweis(i)]; } },
    (fehlt > 0 ? `<p class="band ab">${best ? (fehlt === 1 ? 'Dir fehlt' : 'Dir fehlen') + ' dafür noch ' + fehlt + ' cm Sprunghöhe.' : 'Dafür brauchst du ' + fehlt + ' cm Sprunghöhe.'}</p>` : '') + '<div class="menue"><details><summary>Alle Schritte</summary><div class="schritte">' + R.H.map((h, k) => `<button class="it" data-spr="${R.marken[k] + 1}"><span>${h.t}</span></button>`).join('') + '</div></details><details><summary>Tipps</summary>' + t.map(s => `<p>${s}</p>`).join('') + '</details></div>', weg || (() => { home('ziele'); scrollTo(0, y); }));
}
function korrigieren(e, id, weg) {
  const m0 = e.metrics.find(x => x.id === id), m = m0.tip ? m0 : { ...m0, tip: m0.rat }, K = Lernen.korrektur(e, m), v = vid, y = scrollY, ub = e.mode === 'wurf' ? ({ beuge: 'wurfform', streck: 'wurfform', arm: 'wurfform', nach: 'wurfform', knie: 'freiwurf', sync: 'freiwurf' }[id] || 'wurf') : e.mode === 'drib' ? (id === 'dkopf' ? 'Crossover' : 'Tiefes Dribbeln') : Lernen.UEBUNG[id], zur = weg || (() => { result(e, v); scrollTo(0, y); });
  const an = i => (i < 135 ? (i < 60 ? 0 : 1) : i < 270 ? (i < 195 ? 2 : 3) : 4);
  starten(m.tip[0], { n: 450, steht: (a, b) => b >= 450 || an(Math.floor(a)) !== an(Math.floor(b)), malen: i => Lernen.zeichneKorrektur($('kc'), K, i / 30, wert(m), ziel(m)) },
    `<div class="werte"><div><small>Bei dir</small><b>${wert(m)}</b></div><div><small>Ziel</small><b>${ziel(m)}</b></div></div><button class="haupt" id="kueb">Übung dazu ansehen</button><button class="neben" id="knew">Nochmal aufnehmen</button>`, zur);
  $('kueb').onclick = () => lernen(ub, () => korrigieren(e, id, zur)); $('knew').onclick = () => { film = null; stumm(); vid = null; mode = e.mode; aufnehmen(); };
}
// Wischen dreht die Kamera um den Spieler. Der Finger führt sofort, 3 Sekunden nach dem Loslassen übernimmt wieder die Regie.
let zug = null; const kc = $('kc');
function fuehren(f, d) { if (!hand || !f.dreh) return; const z = f.dreh.totale(f.i, kc.clientWidth, filmH(), hand.v.phi), s = 1 - Math.exp(-d * 2.2); for (const k in z) if (k !== 'phi') hand.v[k] += (z[k] - hand.v[k]) * s; const u = Math.max(0, Math.min(1, (hand.t - 3) / 1.2)); hand.w = 1 - u * u * (3 - 2 * u); if (u >= 1) hand = null; }
kc.addEventListener('pointerdown', e => { if (film?.dreh && film.v) { zug = { x: e.clientX, p: film.v.phi }; try { kc.setPointerCapture(e.pointerId); } catch { } $('kd').style.opacity = 0; } });
kc.addEventListener('pointermove', e => { if (zug && film?.dreh) { if (!hand || hand.w < 1) hand = { v: { ...film.v }, w: 1, t: 0 }; hand.t = 0; hand.v.phi = Math.max(film.frei ? -1.5 : -.95, Math.min(1.45, zug.p + (e.clientX - zug.x) / 170)); if (!laeuft) bild(); } });
for (const n of ['pointerup', 'pointercancel']) kc.addEventListener(n, () => { zug = null; });
const tonZeigen = () => { $('kton').setAttribute('aria-pressed', ton); $('kwelle').style.opacity = ton ? 1 : 0; }; tonZeigen(); $('kton').hidden = !('speechSynthesis' in window);
$('kton').onclick = () => { ton = !ton; save('ton', ton); tonZeigen(); if (ton) { gesagt = ''; if (laeuft) sagen($('kcap').textContent); else spielen(true); } else stumm(); };
$('kacheln').onclick = e => { const w = e.target.closest('[data-wurf]'); if (w) return result(S.tries.find(t => t.id === w.dataset.wurf)); const b = e.target.closest('[data-clip]'); if (b) Lernen.FEHL[b.dataset.clip] ? fehlerVideo(b.dataset.clip) : lernen(b.dataset.clip); };
function fehlerVideo(id) {
  const K = Lernen.fehler(id), y = scrollY, an = i => (i < 135 ? (i < 60 ? 0 : 1) : i < 270 ? (i < 195 ? 2 : 3) : 4), zur = () => { home('ziele'); scrollTo(0, y); };
  starten(Lernen.FEHL[id].n, { n: 450, steht: (a, b) => b >= 450 || an(Math.floor(a)) !== an(Math.floor(b)), malen: i => Lernen.zeichneKorrektur($('kc'), K, i / 30, '', '') }, '<button class="haupt" id="kform">Richtige Form ansehen</button><button class="neben" id="kauf">Meinen Wurf aufnehmen</button>', zur);
  $('kform').onclick = () => lernen('wurfform', () => fehlerVideo(id)); $('kauf').onclick = () => { film = null; stumm(); vid = null; mode = 'wurf'; keep(); aufnehmen(); };
}
$('kb').addEventListener('click', e => { const b = e.target.closest('[data-spr]'); if (b) { film.i = +b.dataset.spr; hand = null; bild(); scrollTo({ top: 0, behavior: 'smooth' }); spielen(true); } });
$('kx').onclick = () => { laeuft = false; film = null; stumm(); zurueck(); };
$('kp').onclick = () => spielen(!laeuft); $('ks').oninput = e => { spielen(false); film.i = +e.target.value; bild(); };
$('kv').onclick = () => { tempo = tempo === 1 ? .5 : tempo === .5 ? 2 : 1; $('kv').textContent = { 1: '1×', .5: '½×', 2: '2×' }[tempo]; };

// ---------- Export und Installation ----------
$('cpy').onclick = async () => {
  const T = ['dunk', 'wurf', 'drib'].flatMap(k => mine(k).slice(-10)), p = me();
  const txt = `Basketball Trainer, ${p.name}, ${p.cm} cm groß, Reichhöhe ${reachOf(p)} cm${p.reach ? '' : ' (geschätzt)'}. Werte aus Videoanalyse. Bitte finde Muster und schlag mir einen Trainingsplan vor.\n` + T.map(t => `\n${day(t.at)}, ${{ dunk: 'Dunk', wurf: 'Wurf', drib: 'Dribbeln' }[t.mode]}: ` + (t.jump ? `Sprung ${t.jump} cm (${t.art}), ` : t.proMin ? t.proMin + ' Dribblings pro Minute, ' : t.hit == null ? '' : t.hit ? 'getroffen, ' : 'daneben' + (t.wie ? ' (' + WIE[t.wie][0].toLowerCase() + ')' : '') + ', ') + t.metrics.map(m => `${m.name} ${wert(m)}${t.faults.includes(m.id) ? ' (außerhalb Ziel ' + ziel(m) + ')' : ''}`).join('; ')).join('');
  if (!T.length) { $('cpm').textContent = 'Erst einen Versuch aufnehmen.'; return; }
  try { await navigator.clipboard.writeText(txt); $('cpm').textContent = 'Kopiert. Du kannst die Werte jetzt überall einfügen.'; } catch { $('cpm').textContent = 'Kopieren wurde vom Browser blockiert.'; }
};
// Live-Update: beim Öffnen und jede Minute nachsehen, ob eine neue Version online ist
const VERSION = '21';
let neu = false;
const frei = () => ['home', 'verlauf', 'ziele', 'plan'].some(k => !$(k).hidden);
const laden = () => { if (neu && frei()) { neu = false; try { sessionStorage.setItem('dt.tab', tab); } catch { } location.reload(); } };
async function pruefen() {
  if (document.hidden) return;
  try { const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }), v = (await r.json()).version; let schon = null; try { schon = sessionStorage.getItem('dt.v'); } catch { }
    // höchstens ein Neuladen pro Version, damit nie eine Schleife entsteht
    if (v && v !== VERSION && v !== schon) { try { sessionStorage.setItem('dt.v', v); } catch { return; } neu = true; } } catch { }
  laden();
}
document.addEventListener('visibilitychange', pruefen); setInterval(pruefen, 60000); setInterval(laden, 3000); setTimeout(pruefen, 1500);
$('ver').textContent = 'Version ' + VERSION + ', aktualisiert sich automatisch';
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
if (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone) {
  let ask = null; $('inst').hidden = false;
  $('instt').textContent = /iPhone|iPad/.test(navigator.userAgent) ? 'In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“. Danach startet sie wie jede andere App.' : 'In Chrome auf die drei Punkte tippen, dann „Zum Startbildschirm hinzufügen“ oder „App installieren“.';
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('instb').hidden = false; });
  $('instb').onclick = async () => { await ask?.prompt(); $('instb').hidden = true; };
  addEventListener('appinstalled', () => { $('inst').hidden = true; });
}
faerben(farbe);
let start = 'home'; try { start = sessionStorage.getItem('dt.tab') || 'home'; sessionStorage.removeItem('dt.tab'); } catch { }
home(start);
const weg = () => { $('start').classList.add('weg'); setTimeout(() => $('start').remove(), 500); };
Promise.race([Promise.all([document.fonts.load('800 40px Mona').catch(() => { }), document.fonts.load('600 13px Mona').catch(() => { })]).then(() => Szene.laden()), wait(6000)]).then(() => { for (const k in bilder) delete bilder[k]; if (TABS.some(k => !$(k).hidden)) home(tab); weg(); });
}
