{
const $ = i => document.getElementById(i), A = window.Analyse;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const de = (v, d = 0) => Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Speicher: nur auf diesem Gerät ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('dt.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('dt.' + k, JSON.stringify(v)); } catch { } };
let S = { players: load('players', [{ id: 'p1', name: 'Ich', cm: 195, reach: null }, { id: 'p2', name: 'Freund', cm: null, reach: null }]), tries: load('tries', []) };
let who = load('who', 'p1'), mode = load('mode', 'dunk'), timer = load('timer', 0);
const keep = () => { save('players', S.players); save('tries', S.tries.slice(-60)); save('who', who); save('mode', mode); save('timer', timer); };
navigator.storage?.persist?.().catch(() => { });

const me = () => S.players.find(p => p.id === who) || S.players[0];
const reachOf = p => p.reach || Math.round((p.cm || 0) * 1.33);
const mine = m => S.tries.filter(t => t.who === me().id && t.mode === m);
const day = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
const TABS = ['home', 'ziele', 'plan', 'profil', 'verlauf'];
let tab = 'home', gruppe = load('gruppe', 'Dunks');
const show = id => { for (const k of [...TABS, 'cam', 'alt', 'busy', 'res', 'vs', 'clip', 'training']) $(k).hidden = k !== id;
  $('tabs').hidden = !TABS.includes(id); $('blatt').hidden = true; const akt = id === 'verlauf' ? 'profil' : id; $('tabs').querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === akt ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (id !== 'cam') scrollTo(0, 0); };
// Farbwelten: Name, Wand, Feld, Trikots (du, Muster). Die Farben selbst stehen in stil.css.
const FARBEN = { schwarz: ['Schwarz', '#2a2a2a', '#111111', ['hell', 'rot']], parkett: ['Parkett', '#d3dbe2', '#d79f60', ['dunkel', 'rot'], '#15181d'], asphalt: ['Asphalt', '#6a727c', '#33383f', ['weiss', 'gelb']], gruen: ['Dunkelgrün', '#33604f', '#15352a', ['weiss', 'gelb']] };
let farbe = load('farbe', 'schwarz');
function faerben(f) {
  farbe = FARBEN[f] ? f : 'schwarz'; save('farbe', farbe); document.documentElement.dataset.farbe = farbe; const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue('--' + n).trim();
  Lernen.boden = v('feld'); Lernen.farben = { ink: v('ink'), gegen: v('gegen'), ziel: v('ziel'), team: FARBEN[farbe][3], brett: FARBEN[farbe][4] }; document.querySelector('meta[name=theme-color]').content = v('himmel'); for (const k in bilder) delete bilder[k];
  $('farben').innerHTML = Object.entries(FARBEN).map(([k, [n, a, b]]) => `<button data-f="${k}" aria-pressed="${k === farbe}" style="--a:${a};--c:${b}"><i></i>${n}</button>`).join('');
}
$('farben').onclick = e => { const b = e.target.closest('[data-f]'); if (b) faerben(b.dataset.f); };
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [15, 19], [16, 20], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
const PLAY = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="#fff"/><path d="M13 10l12 7-12 7z" fill="#12141c"/></svg>';
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Trainingsplan ----------
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), wt = d => d.getDay() || 7;
const opt = () => ({ ziel: 'dunk', tage: 3, ...load('plan.' + me().id, {}) }), fertig = () => load('fertig.' + me().id, {});
const tagDatum = n => { const d = new Date(); d.setDate(d.getDate() - wt(d) + n); return d; };
const wocheJetzt = () => { const o = opt(), F = S.tries.filter(t => t.who === me().id && t.faults.length).slice(-3).reverse().flatMap(t => t.faults.slice(0, 1)); return Training.woche(o.ziel, o.tage, [...new Set(F)]); };
const TG = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
function serie() { // Trainings in Folge, ohne dass ein geplanter Tag ausfiel
  const f = fertig(), w = wocheJetzt(); let n = 0; for (let i = 0; i < 120; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (f[iso(d)]) n++; else if (i && w[wt(d)]) break; } return n;
}
function wochenleiste() { const w = wocheJetzt(), f = fertig(), h = wt(new Date()); return '<div class="tage7">' + [1, 2, 3, 4, 5, 6, 7].map(n => `<div class="${n === h ? 'jetzt ' : ''}${f[iso(tagDatum(n))] ? 'fertig' : w[n] ? 'plan' : ''}">${TG[n]}<i></i></div>`).join('') + '</div>'; }
function heuteKarte() {
  const w = wocheJetzt(), h = wt(new Date()), e = w[h], k = $('heute'), f = fertig()[iso(new Date())]; let nx = null; for (let i = 1; i < 8 && !nx; i++) nx = w[(h + i - 1) % 7 + 1];
  k.className = 'heute' + (!e || f ? ' ruhe' : '');
  k.innerHTML = f ? `<small>Heute</small><b>Geschafft</b><small>Nächstes Training: ${nx.n}, ${TG[nx.tag]}</small>` : e ? `<small>Heute, etwa ${Training.dauer(e)} Minuten</small><b>${e.n}</b><small style="grid-column:1/-1">${e.l.map(u => u.n).join(', ')}</small><span class="los">Training starten</span>` : `<small>Heute</small><b>Ruhetag</b><small>Nächstes Training: ${nx.n}, ${TG[nx.tag]}</small>`;
  k.onclick = () => e && !f ? trainieren(e) : home('plan');
}
let offen = null;
function planMalen() {
  const o = opt(), w = wocheJetzt(), f = fertig(), h = wt(new Date()); offen ??= w[h] ? h : ([...w].find(x => x && x.tag > h) || [...w].find(Boolean)).tag;
  $('planopt').innerHTML = '<h3>Dein Ziel</h3><div class="wahlreihe">' + [['dunk', 'Dunken'], ['wurf', 'Werfen'], ['drib', 'Dribbeln'], ['alles', 'Alles']].map(([k, n]) => `<button data-ziel="${k}" aria-pressed="${o.ziel === k}">${n}</button>`).join('') + '</div><h3>Tage pro Woche</h3><div class="wahlreihe" style="margin-bottom:0">' + [2, 3, 4, 5].map(n => `<button data-tage="${n}" aria-pressed="${o.tage === n}">${n}</button>`).join('') + '</div>';
  $('tage').innerHTML = wochenleiste() + w.filter(Boolean).map(e => { const d = f[iso(tagDatum(e.tag))], auf = offen === e.tag; return `<div class="tag${e.tag === h ? ' jetzt' : ''}${d ? ' fertig' : ''}"><button data-tag="${e.tag}" aria-expanded="${auf}"><b class="wt">${TG[e.tag]}</b><span>${e.n}<small>${d ? 'Geschafft' : e.l.length + ' Übungen, etwa ' + Training.dauer(e) + ' Minuten'}</small></span></button>${auf ? '<div class="mehr">' + e.l.map(u => `<button class="ueb" ${u.clip ? `data-clip="${esc(u.clip)}"` : 'disabled'}>${u.clip ? `<img alt="" data-bild="${esc(u.clip)}"${bilder[u.clip] ? ` src="${bilder[u.clip]}"` : ''}>` : ''}<span>${u.n}<small>${u.sek ? (u.satz > 1 ? u.satz + ' × ' + u.sek + ' Sekunden' : u.sek / 60 + ' Minuten') : u.satz + ' × ' + u.wdh + ' Wiederholungen'}</small>${u.fokus ? '<em>Wegen deiner letzten Analyse</em>' : ''}</span></button>`).join('') + `<button class="haupt" data-los="${e.tag}">Training starten</button></div>` : ''}</div>`; }).join('');
  bilderMalen();
}
$('planed').onclick = () => { $('planopt').hidden = !$('planopt').hidden; };
$('planopt').onclick = e => { const b = e.target.closest('button'); if (!b) return; const o = opt(); if (b.dataset.ziel) o.ziel = b.dataset.ziel; if (b.dataset.tage) o.tage = +b.dataset.tage; save('plan.' + me().id, o); offen = null; planMalen(); };
$('tage').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.clip) return lernen(b.dataset.clip, () => home('plan')); if (b.dataset.los) return trainieren(wocheJetzt()[+b.dataset.los]); if (b.dataset.tag) { offen = offen === +b.dataset.tag ? 0 : +b.dataset.tag; planMalen(); } };

// Geführtes Training: Video, Sätze, Pausen
let tr = null, wach = null;
async function trainieren(e) { tr = { e, u: 0, s: 0, pause: 0, bis: 0, t0: Date.now() }; show('training'); try { wach = await navigator.wakeLock?.request('screen'); } catch { } schritt(); tbild(tr); }
function tbild(t) { const c = $('tc'); let i = 0, alt = null; const takt = z => { if (tr !== t || $('training').hidden) return; const u = t.e.l[t.u], id = u?.clip || 'Tiefes Dribbeln', cl = Lernen.clip(id), pl = t['p' + id] ||= Lernen.plan(cl); if (alt !== null) i += Math.min(.1, (z - alt) / 1000) * 30; alt = z; if (i >= pl.length) i = 0; const [b, n, p] = pl[Math.floor(i) % pl.length]; Lernen.zeichne(c, cl, b, { hoehe: Math.min(470, innerHeight * .55), phi: id === 'wand' ? .6 : cl.drib ? -.75 : .35, fokus: cl.caps[n]?.[2], puls: p }); if (!ruhig) requestAnimationFrame(takt); }; requestAnimationFrame(takt); }
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function schritt() {
  const t = tr, u = t.e.l[t.u]; clearInterval(t.uhr); if (ruhig) tbild(t); $('tz').textContent = u ? (t.u + 1) + ' von ' + t.e.l.length : 'Fertig';
  if (!u) { const f = fertig(); f[iso(new Date())] = t.e.art; save('fertig.' + me().id, f); wach?.release?.(); $('tu').innerHTML = `<h1>Stark!</h1><p style="margin-top:8px">${t.e.n} geschafft, ${(m => m + (m === 1 ? ' Minute' : ' Minuten'))(Math.max(1, Math.round((Date.now() - t.t0) / 60000)))}. ${serie() > 1 ? 'Das war das ' + serie() + '. Training in Folge.' : 'Bis zum nächsten Mal.'}</p><button class="haupt" id="tend" style="margin-top:22px">Fertig</button>`; $('tend').onclick = () => { tr = null; home(); }; return; }
  const balken = '<div class="saetze">' + Array.from({ length: u.satz }, (_, i) => `<i class="${i < t.s ? 'an' : ''}"></i>`).join('') + '</div>';
  const uhr = (sek, ende) => { const bis = Date.now() + sek * 1000; t.uhr = setInterval(() => { if (tr !== t) return clearInterval(t.uhr); const r = Math.max(0, Math.ceil((bis - Date.now()) / 1000)); if ($('tg')) $('tg').textContent = mmss(r); if (!r) { clearInterval(t.uhr); try { navigator.vibrate?.(200); } catch { } ende(); } }, 200); };
  const satzEnde = () => { t.s++; if (t.s >= u.satz) { t.u++; t.s = 0; t.pause = 0; } else t.pause = u.pause; schritt(); if (ton && tr) { gesagt = ''; sagen(t.pause ? 'Pause' : t.e.l[t.u]?.n || 'Geschafft'); } };
  if (t.pause) { const p = t.pause; t.pause = 0; $('tu').innerHTML = `<h1>Pause</h1><div class="gross" id="tg">${mmss(p)}</div><p class="s">Danach: ${u.n}, Satz ${t.s + 1} von ${u.satz}</p>${balken}<button class="haupt" id="tw">Weiter</button>`; $('tw').onclick = schritt; uhr(p, schritt); return; }
  $('tu').innerHTML = `<h1>${u.n}</h1><div class="gross" id="tg">${u.sek ? mmss(u.sek) : u.wdh + ' ×'}</div><p class="s">${u.satz > 1 ? 'Satz ' + (t.s + 1) + ' von ' + u.satz + '. ' : ''}${u.info || ''}</p>${balken}<button class="haupt" id="tw">${u.sek ? 'Starten' : 'Satz fertig'}</button><button class="neben" id="tn">Übung überspringen</button>`;
  $('tw').onclick = () => { if (!u.sek) return satzEnde(); $('tw').textContent = 'Fertig'; $('tw').onclick = satzEnde; uhr(u.sek, satzEnde); }; $('tn').onclick = () => { t.u++; t.s = 0; schritt(); };
}
$('tx').onclick = () => { const b = $('tx'); if (tr && tr.e.l[tr.u] && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Wirklich beenden?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Beenden'; }, 2500); return; } clearInterval(tr?.uhr); tr = null; wach?.release?.(); delete b.dataset.ok; b.textContent = 'Beenden'; home(); };

// ---------- Eigene Ziele ----------
const zieleVon = () => load('ziele.' + me().id, []), bestSprung = () => mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), dunkCm = n => A.DUNKS.find(d => d[0] === n)[1], dunkBedarf = n => A.RING + dunkCm(n) - reachOf(me());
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
  el.innerHTML = Z.map(z => { const a = ZART[z.art], ist = a.ist(), soll = a.soll(z), da = ist >= soll && (ist > 0 || soll <= 0), f = da ? 100 : !ist ? 0 : Math.max(3, Math.min(99, soll > 0 ? ist / soll * 100 : 100)), tage = z.bis ? Math.round((new Date(z.bis + 'T12:00') - new Date(iso(new Date()) + 'T12:00')) / 864e5) : null, eh = z.art === 'training' ? '' : ' ' + a.e; return `<button class="ziel${da ? ' da' : ''}" data-z="${esc(z.id)}"><div><b>${esc(zielName(z))}</b><em>${da ? 'Geschafft' : ist ? 'noch ' + (soll - ist) + (z.art === 'drib' ? '' : eh) : 'offen'}</em></div><i${z.art === 'training' ? ` style="--n:${100 / soll}%"` : ''}><u style="width:${f}%"></u></i><small>${ist ? ist + ' von ' + soll + eh : z.art === 'training' ? '0 von ' + soll + ' diese Woche' : 'Noch keine Messung. Nötig: ' + soll + eh}${tage === null ? '' : tage < 0 ? ', Termin vorbei' : tage === 0 ? ', heute' : ', noch ' + tage + (tage === 1 ? ' Tag' : ' Tage')}</small></button>`; }).join('') + `<button class="plusz" data-z="neu">${Z.length ? 'Weiteres Ziel' : 'Ziel setzen'}</button>`;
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
  const p = me(), best = mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), R = reachOf(p) || 255, zD = p.cm && zieleVon().find(z => (z.art === 'dunk' || z.art === 'sprung') && ZART[z.art].soll(z) > best), need = zD ? ZART[zD.art].soll(zD) : A.RING + A.UEBER_RING - R, f = need - best, wo = zD ? (zD.art === 'dunk' ? NAME[zD.dunk] || zD.dunk : '') : '';
  if (!p.cm) { $('hl').textContent = 'Wie groß bist du?'; $('hs').textContent = 'Trag im Profil die Größe ein, dann rechnet die App alles für dich aus.'; }
  else if (!best) { $('hl').textContent = need > 0 ? 'Spring ' + need + '\u00a0cm hoch' : 'Du kommst schon hin'; $('hs').textContent = 'Das brauchst du für ' + (wo ? 'dein Ziel ' + wo : zD ? 'dein Ziel' : 'einen einhändigen Dunk') + '. Tipp auf den roten Knopf und miss deinen Sprung.'; }
  else { $('hl').textContent = f > 0 ? 'Noch ' + f + '\u00a0cm bis zum ' + (zD ? 'Ziel' : 'Dunk') : 'Deine Höhe reicht'; $('hs').textContent = f > 0 ? (wo ? wo + ': b' : 'B') + 'ester Sprung ' + best + ' cm, nötig sind ' + need + ' cm.' : 'Bester Sprung ' + best + ' cm. Deine Hand kommt ' + (R + best - A.RING) + ' cm über den Ring.'; }
  const hoehe = Math.max(400, Math.min(640, innerHeight * .64)), hand = best ? R + best : p.cm ? R : 0, my = ++heldAn, c = $('pic'), cl = hand ? null : Lernen.clip('Crossover'); let alt = 0, erst = true;
  const takt = z => { if (my !== heldAn || $('home').hidden) return; if (erst || (z - alt > 30 && scrollY < hoehe && !document.hidden)) { alt = z; erst = false; const t = ruhig ? 0 : z / 1000; if (hand) Lernen.held(c, { mode: 'dunk', hand, gemessen: best > 0, unten: 34, oben: 74, ziel: R + need, hoehe, t, phi: .36 + Math.sin(t * .35) * .16 }); else Lernen.zeichne(c, cl, Math.floor(t * 34) % cl.fr.length, { hoehe, phi: -.7 + Math.sin(t * .3) * .3 }); } if (!ruhig) requestAnimationFrame(takt); };
  if (!$('home').hidden) takt(performance.now());
  const n = serie(); $('serie').hidden = !n; $('serie').textContent = n + (n === 1 ? ' Training geschafft' : ' Trainings in Folge');
  zieleMalen($('zielliste')); $('woche').innerHTML = wochenleiste(); heuteKarte(); zahlen($('zahlen'));
  const l = S.tries.filter(t => t.who === p.id && t.faults.length).pop(), m = l && l.metrics.find(x => x.id === l.faults[0]); $('fokus').hidden = !m;
  if (m) { $('fokus').innerHTML = PLAY + `<span>${esc(m.tip[0])}<small>Dein Korrektur-Video vom ${day(l.at)}</small></span>`; $('fokus').onclick = () => korrigieren(l, m.id, () => home()); }
}
function zahlen(el) {
  const j = mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), w = mine('wurf').filter(t => t.hit != null), d = mine('drib').pop();
  el.innerHTML = `<button data-v="dunk"><b>${j || '–'}${j ? ' cm' : ''}</b><small>Bester Sprung</small></button><button data-v="wurf"><b>${w.length ? Math.round(w.filter(t => t.hit).length / w.length * 100) + ' %' : '–'}</b><small>Trefferquote</small></button><button data-v="drib"><b>${d ? d.proMin : '–'}</b><small>Dribblings pro Minute</small></button>`;
  el.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { mode = b.dataset.v; keep(); home('verlauf'); } };
}
addEventListener('resize', () => { if (!$('home').hidden) hero(); });

// ---------- Lernen ----------
const bilder = {}, NAME = { ein: 'Absprung ein Bein', zwei: 'Absprung zwei Beine', wurf: 'Sprungwurf', langkurz: 'Lang-kurz-Schritt', cmj: 'Sprung aus dem Stand', drop: 'Drop Jump', wand: 'Wandtippen', 'Rückwärts (Reverse)': 'Reverse', 'Durch die Beine dribbeln': 'Durch die Beine' };
const WOFUER = { ein: 'Für Dunks aus vollem Lauf', zwei: 'Für kurzen Anlauf', wurf: 'Technik Schritt für Schritt', langkurz: 'Für den Anlauf', cmj: 'Für mehr Kraft', drop: 'Für schnellen Absprung', wand: 'Für Timing und Reichweite', 'Tiefes Dribbeln': 'Die Grundlage', Crossover: 'Gegner aussteigen lassen', 'Durch die Beine dribbeln': 'Ball schützen', 'Hinter dem Rücken': 'Wenn vorne zu ist' };
const GRUPPEN = { Dunks: () => A.DUNKS.map(d => d[0]), Dribbeln: () => Object.keys(Lernen.DRIB), 'Springen und Werfen': () => ['ein', 'zwei', 'wurf'], Übungen: () => ['cmj', 'langkurz', 'drop', 'wand'] };
const kachel = (id, w = '') => `<button class="kach" data-clip="${esc(id)}"><img alt="" data-bild="${esc(id)}"${bilder[id] ? ` src="${bilder[id]}"` : ''}><span>${NAME[id] || id}${w ? `<small>${w}</small>` : ''}</span></button>`;
let malt = null;
function bilderMalen() { return malt ||= (async () => {
  await null; // sonst bleibt malt für immer gesetzt, wenn nichts zu tun ist
  try { for (let q; (q = [...document.querySelectorAll('[data-bild]')].find(e => !e.src));) { const id = q.dataset.bild; if (!bilder[id]) { await wait(12); const c = document.createElement('canvas'), k = Lernen.clip(id); c.width = 420;
    const t = k.drib ? .1 : id === 'langkurz' ? k.tT - .22 : id === 'drop' ? .5 : id === 'Tomahawk' ? k.tT + k.T * .4 : id === 'Windmill' ? k.tT + k.T * .42 : id === 'Durch die Beine' ? k.tT + k.T * .3 : id === '360' ? k.tT + k.T * .3 : id === 'Double Clutch' ? k.tT + k.T * .37 : k.fr[k.iD].t;
    Lernen.zeichne(c, k, Math.round(t * 60), { hoehe: 560, grund: false, phi: k.drib ? -.75 : id === 'wand' ? .6 : id === 'langkurz' ? .1 : .38 }); const d = c.width / 420, z = document.createElement('canvas'), [sx, sy, sb] = k.drib ? [40, 60, 345] : id === 'langkurz' ? [40, 160, 290] : id === 'drop' ? [105, 225, 235] : k.frei ? [50, 85, 330] : id === 'wurf' ? [0, 60, 360] : [105, 62, 310]; z.width = 390; z.height = 533;  z.getContext('2d').drawImage(c, sx * d, sy * d, sb * d, sb * 1.366 * d, 0, 0, 390, 533); bilder[id] = z.toDataURL('image/png'); } document.querySelectorAll('[data-bild]').forEach(e => { if (e.dataset.bild === id) e.src = bilder[id]; }); } } finally { malt = null; }
})(); }
function lernSeite() {
  const p = me(), best = mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), over = reachOf(p) + best - A.RING; if (!GRUPPEN[gruppe]) gruppe = 'Dunks';
  $('chips').innerHTML = Object.keys(GRUPPEN).map(g => `<button data-g="${g}" aria-pressed="${g === gruppe}">${g}</button>`).join('');
  $('zt').textContent = gruppe !== 'Dunks' ? '' : !p.cm ? 'Trag im Profil deine Größe ein, dann siehst du, welche Dunks drin sind.' : best ? 'Sortiert nach der Höhe, die du brauchst. Alles über der weißen Linie ist für dich drin. Faustwerte.' : 'So hoch musst du für jeden Dunk springen. Faustwerte.'; $('zt').hidden = gruppe !== 'Dunks';
  // Dunks als Leiter: nach nötiger Höhe sortiert, dein bester Sprung ist die Linie dazwischen
  const L = GRUPPEN[gruppe](), hoch = id => A.DUNKS.find(x => x[0] === id)[1]; let da = !(gruppe === 'Dunks' && p.cm && best); if (gruppe === 'Dunks') L.sort((a, b) => hoch(a) - hoch(b));
  const linie = () => { da = true; return `<div class="dulinie">Dein bester Sprung<b>${best} cm</b></div>`; };
  $('kacheln').innerHTML = L.map(id => { if (gruppe !== 'Dunks' || !p.cm) return kachel(id, WOFUER[id]); const need = A.RING + hoch(id) - reachOf(p), f = need - best; return (!da && f > 0 ? linie() : '') + kachel(id, need <= 0 ? 'Geht aus dem Stand' : need + ' cm Sprung' + (best && f > 0 ? ', noch ' + f + ' cm' : '')); }).join('') + (da ? '' : linie()); bilderMalen();
}
$('chips').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { gruppe = b.dataset.g; save('gruppe', gruppe); lernSeite(); } };

// ---------- Verlauf ----------
function schwankung() {
  const w = mine('wurf').slice(-10); if (w.length < 3) return '<p class="s">Ab drei Würfen siehst du hier, was bei dir von Wurf zu Wurf am meisten schwankt.</p>';
  const rows = ['beuge', 'knie', 'streck', 'arm', 'lehne'].map(id => { const v = w.map(t => t.metrics.find(m => m.id === id)).filter(Boolean), a = v.reduce((s, m) => s + m.v, 0) / v.length; return { n: v[0].name, sd: Math.sqrt(v.reduce((s, m) => s + (m.v - a) ** 2, 0) / v.length) }; }).sort((a, b) => b.sd - a.sd);
  return `<h2>Schwankung</h2><div class="liste">` + rows.map(r => `<div class="d"><span>${r.n}</span><b>± ${de(r.sd)}°</b></div>`).join('') + '</div>';
}
function verlaufMalen() {
  const T = mine(mode), feld = mode === 'dunk' ? 'jump' : 'proMin'; $('seg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  if (mode === 'wurf') $('trend').innerHTML = schwankung(); else if (T.length > 1) { const v = T.slice(-10), mx = Math.max(...v.map(t => t[feld])); $('trend').innerHTML = `<h3>${mode === 'dunk' ? 'Sprunghöhe in cm' : 'Dribblings pro Minute'}</h3><div class="saeulen">` + v.map(t => `<div><b>${t[feld]}</b><i style="height:${Math.round(t[feld] / mx * 140)}px"></i></div>`).join('') + '</div>'; } else $('trend').innerHTML = '';
  $('list').innerHTML = T.length ? [...T].reverse().slice(0, 20).map(t => `<button class="it" data-id="${esc(t.id)}"><b class="num">${t.mode === 'dunk' ? t.jump + ' cm' : t.mode === 'drib' ? t.proMin : t.hit == null ? 'Wurf' : t.hit ? 'Drin' : 'Vorbei'}</b><span>${esc(t.kurz)}<small>${day(t.at)}</small></span></button>`).join('') : '<p style="padding:16px 0">Noch keine Aufnahme. Tipp unten auf den roten Knopf.</p>';
  $('cmp').hidden = S.tries.filter(t => t.mode === mode).length < 2 || mode === 'drib'; $('cpm').textContent = '';
}
function home(to) {
  tab = TABS.includes(to) ? to : 'home'; show(tab); const p = me();
  document.querySelectorAll('.wer').forEach(w => { w.innerHTML = S.players.map(q => `<option value="${esc(q.id)}"${q.id === who ? ' selected' : ''}>${esc(q.name)}</option>`).join(''); });
  if (tab === 'home') hero(); if (tab === 'ziele') lernSeite(); if (tab === 'plan') { planMalen(); zieleMalen($('zielliste2')); } if (tab === 'verlauf') verlaufMalen();
  if (tab === 'profil') { zahlen($('pzahlen')); $('pn').value = p.name; $('pc').value = p.cm || ''; $('pr').value = p.reach || ''; }
}
document.querySelectorAll('.wer').forEach(w => { w.onchange = e => { who = e.target.value; offen = null; keep(); home(tab); }; });
$('seg').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) { mode = b.dataset.mode; keep(); verlaufMalen(); } };
$('zuverlauf').onclick = () => home('verlauf'); $('vzur').onclick = () => home('profil');
$('list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) result(S.tries.find(t => t.id === b.dataset.id)); };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => home(b.dataset.tab));
$('pf').onsubmit = e => { e.preventDefault(); if (!$('pf').reportValidity()) return; Object.assign(me(), { name: $('pn').value.trim() || me().name, cm: +$('pc').value, reach: +$('pr').value || null }); keep(); home(); };
$('pa').onclick = () => { const p = { id: 'p' + Date.now(), name: 'Spieler ' + (S.players.length + 1), cm: null, reach: null }; S.players.push(p); who = p.id; keep(); home('profil'); $('pn').select(); };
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
let stream = null, mr = null, run = 0, stopT;
const stopCam = () => { run++; clearTimeout(stopT); if (mr && mr.state !== 'inactive') { mr.onstop = null; mr.stop(); } mr = null; stream?.getTracks().forEach(t => t.stop()); stream = null; $('live').srcObject = null; $('cnt').textContent = ''; $('rec').className = ''; };
function altCam(t) { stopCam(); $('altp').textContent = t; show('alt'); }
async function aufnehmen() {
  if (!me().cm) { home('profil'); $('pc').focus(); return; }
  ki().catch(() => { });
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return altCam('Dieser Browser gibt die Kamera nicht direkt frei. Mit der normalen Handykamera geht es genauso.');
  show('cam'); $('hint').textContent = 'Kamera startet …'; $('tm').textContent = timer ? 'Timer ' + timer + ' s' : 'Timer aus'; const my = ++run;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    if (my !== run) return s.getTracks().forEach(t => t.stop());
    stream = s; $('live').srcObject = s; await $('live').play().catch(() => { }); preview(my);
  } catch (e) {
    if (my !== run) return;
    altCam(e.name === 'NotFoundError' ? 'Ich finde keine Kamera an diesem Gerät.' : 'Die direkte Kamera ist hier nicht freigegeben. Erlaube sie in den Einstellungen des Handys, oder nimm die normale Handykamera.');
  }
}
const small = document.createElement('canvas');
function grab(v, max) { const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)); small.width = Math.round(v.videoWidth * k); small.height = Math.round(v.videoHeight * k); small.getContext('2d').drawImage(v, 0, 0, small.width, small.height); return small; }
async function preview(my) {
  const v = $('live'), c = $('lc'), x = c.getContext('2d'); $('hint').textContent = 'KI wird geladen …';
  while (my === run) {
    if (mr || !v.videoWidth) { x.clearRect(0, 0, c.width, c.height); await wait(120); continue; }
    let p; try { p = await detect(grab(v, 640)); } catch { $('hint').textContent = 'KI lädt nicht. Du kannst trotzdem aufnehmen, prüfe dein Internet.'; await wait(2500); continue; }
    if (my !== run) return;
    c.width = small.width; c.height = small.height;
    if (mr) continue;
    if (p) bones(x, p, 4);
    const full = p && [0, 27, 28].every(k => p[k][2] > .5 && p[k][1] > 0 && p[k][1] < c.height), h = full ? Math.abs(p[0][1] - Math.max(p[27][1], p[28][1])) / c.height : 0;
    $('hint').textContent = !p ? 'Niemand im Bild' : !full ? 'Ganzer Körper muss ins Bild' : h > .72 && mode === 'dunk' ? 'Weiter weg, der Sprung braucht Platz nach oben' : h < .2 ? 'Näher ran' : 'Passt, du kannst aufnehmen';
    const ok = $('hint').textContent.startsWith('Passt'); $('top').classList.toggle('ok', ok); $('cam').classList.toggle('ok', ok);
    await wait(60);
  }
}
$('cx').onclick = () => { stopCam(); home(); };
$('tm').onclick = () => { timer = { 0: 5, 5: 10, 10: 0 }[timer] ?? 0; keep(); $('tm').textContent = timer ? 'Timer ' + timer + ' s' : 'Timer aus'; };
let counting = false;
$('rec').onclick = async () => {
  if (mr) return mr.state !== 'inactive' && mr.stop(); if (!stream || counting) return;
  const my = run; counting = true;
  for (let i = timer; i > 0 && my === run; i--) { $('cnt').textContent = i; await wait(1000); }
  counting = false; $('cnt').textContent = ''; if (my !== run) return;
  const type = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || '', parts = [];
  try { mr = new MediaRecorder(stream, { mimeType: type || undefined, videoBitsPerSecond: 8e6, videoKeyFrameIntervalDuration: 200 }); } catch { mr = new MediaRecorder(stream); }
  const mt = mr.mimeType || type; mr.ondataavailable = e => e.data.size && parts.push(e.data);
  mr.onstop = () => { stopCam(); analyse(new Blob(parts, { type: mt })); };
  mr.start(); $('top').classList.remove('ok'); $('cam').classList.remove('ok'); $('rec').className = 'on'; $('rec').ariaLabel = 'Aufnahme stoppen'; $('hint').textContent = 'Aufnahme läuft, stoppt nach ' + (mode === 'drib' ? 10 : 8) + ' Sekunden'; stopT = setTimeout(() => mr?.state === 'recording' && mr.stop(), mode === 'drib' ? 10000 : 8000);
};
$('retry').onclick = aufnehmen; $('altx').onclick = home;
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
async function scan(a, b, step, prog, my) {
  const out = []; let seen = -1;
  for (let t = a; t <= b; t += step) {
    const mt = await seek(t); if (my !== job) throw new Error('abbruch');
    if (mt !== null && Math.abs(mt - seen) < .002) continue; if (mt !== null) seen = mt;
    const img = grab(wv, 960), p = await detect(img), c = $('bc');
    c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); if (p) bones(x, p, 5);
    if (p) { if (sichtbar(p, img)) out.push({ t: mt ?? t, p }); else out.weg = (out.weg || 0) + 1; } prog((t - a) / (b - a));
  }
  return out;
}
$('bx').onclick = () => { job++; home(); };
async function analyse(blob) {
  const my = ++job, p = me(), md = mode; show('busy'); const bar = $('bar').firstChild; bar.style.width = '2%'; $('bs').textContent = 'KI wird geladen …';
  try {
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    const m = once(wv, 'loadeddata', 15000); wv.src = url; wv.load(); wv.play().then(() => wv.pause()).catch(() => { }); await m; wv.pause();
    if (!isFinite(wv.duration)) { const d = once(wv, 'durationchange', 6000).catch(() => { }); wv.currentTime = 1e7; await d; await wait(150); }
    const D = isFinite(wv.duration) ? wv.duration : wv.currentTime || 8; if (D < .8) throw Object.assign(new Error('Die Aufnahme ist zu kurz.'), { nutzer: true });
    await ki(); if (my !== job) return;
    const prog = (a, b) => q => { bar.style.width = a + (b - a) * Math.min(1, q) + '%'; };
    const zuWenig = q => { if ((q.weg || 0) > q.length * .4) throw Object.assign(new Error('Deine Beine sind nicht durchgehend im Bild. Geh weiter weg, sodass Kopf bis Füße immer zu sehen sind.'), { nutzer: true }); };
    let fr; if (md === 'drib') { $('bs').textContent = 'Zähle deine Dribblings …'; fr = await scan(.2, D - .02, 1 / 20, prog(4, 98), my); zuWenig(fr); } else {
    $('bs').textContent = 'Suche den richtigen Moment …';
    const grob = await scan(0, D - .02, Math.max(.1, D / 100), prog(4, 38), my);
    zuWenig(grob); const t = A.findMoment(grob, md);
    $('bs').textContent = md === 'dunk' ? 'Messe Anlauf, Absprung und Flug …' : 'Messe Arm, Beine und Abwurf …';
    fr = await scan(Math.max(0, t - (md === 'dunk' ? 1.6 : 1.3)), Math.min(D - .01, t + 1), 1 / 60, prog(38, 98), my);
    zuWenig(fr); }
    if (fr.length < 20) throw Object.assign(new Error('Du warst nicht durchgehend zu erkennen. Achte auf gutes Licht und den ganzen Körper im Bild.'), { nutzer: true });
    const r = A[md](fr, p), top = r.metrics.find(x => x.id === r.faults[0]);
    const e = { id: 't' + Date.now(), at: Date.now(), who: p.id, mode: md, metrics: r.metrics, faults: r.faults, urteil: r.urteil, sicher: r.sicher, kurz: top ? top.tip[0] : 'Technik sauber', seq: A.pack(r), t0abs: r.t0, hit: null };
    if (md === 'dunk') Object.assign(e, { jump: r.jump, reach: r.reach, pot: r.pot, miss: r.miss, hand: r.hand, art: r.art }); else if (md === 'drib') Object.assign(e, { proMin: r.proMin, anzahl: r.anzahl, seite: r.seite }); else Object.assign(e, { abwurf: r.abwurf, hand: r.hand });
    S.tries.push(e); keep(); result(e, { frames: r.frames, t0: r.t0, w: small.width, h: small.height });
  } catch (e) {
    if (my !== job || e.message === 'abbruch') return;
    $('bt').textContent = 'Das hat nicht geklappt'; $('bs').textContent = e.nutzer ? e.message : 'Die Auswertung ist abgebrochen. Prüfe dein Internet und nimm nochmal auf.'; console.error(e); $('bx').textContent = 'Zurück';
    return;
  }
}
new MutationObserver(() => { if ($('busy').hidden) { $('bt').textContent = 'Analyse läuft'; $('bx').textContent = 'Abbrechen'; } }).observe($('busy'), { attributes: true });

// ---------- Ergebnis ----------
let cur = null, vid = null, play = 0;
const wert = m => de(m.v, m.digits) + (m.unit === '°' || m.unit === '×' ? '' : ' ') + m.unit;
const ziel = m => m.hi >= 5000 ? 'ab ' + m.lo + ' ' + m.unit : m.unit === '°' && m.hi === 180 ? 'ab ' + m.lo + '°' : de(m.lo, m.digits) + ' bis ' + de(m.hi, m.digits) + (m.unit === '°' ? '°' : ' ' + m.unit);
function balken(m) { const hi = m.hi >= 5000 ? m.lo * 3 : m.hi, a = Math.min(m.v, m.lo) - m.tol, b = Math.max(Math.min(m.v, hi * 3 + 9), hi) + m.tol, q = v => Math.max(0, Math.min(100, (v - a) / (b - a) * 100)); return `<div class="tr"><i style="left:${q(m.lo)}%;width:${q(hi) - q(m.lo)}%"></i><u style="left:${q(m.v)}%"></u></div>`; }
const fault = (m, zu) => `<div class="fault${zu === 1 ? '' : ' karte'}">${zu === 1 ? '' : `<small>Daran zuerst arbeiten</small><h3>${esc(m.tip[0])}</h3>`}<p>${esc(m.tip[1])}</p><b>Übung</b><p style="margin-top:2px">${esc(m.tip[2])}</p><button class="haupt" data-fix="${esc(m.id)}">Korrektur-Video ansehen</button><button data-t="${m.t}" data-n="${esc(m.id)}">In deiner Aufnahme zeigen</button></div>`;
function result(e, v = null) {
  cur = e; vid = v; play++; show('res'); $('rp').textContent = 'Abspielen';
  const nm = S.players.find(p => p.id === e.who)?.name || '';
  $('rh').innerHTML = (e.mode === 'dunk' ? `<div class="num big">${e.jump} <small>cm</small></div><div class="pill">${e.miss > 0 ? 'Noch ' + e.miss + ' cm bis zum Dunk' : 'Hand ' + (e.pot - A.RING) + ' cm über dem Ring'}</div><p>Sprunghöhe ${esc(e.art)}</p>` : e.mode === 'drib' ? `<div class="num big">${e.proMin}</div><div class="pill">Dribblings pro Minute</div><p>${e.anzahl} erkannt, ${esc(e.seite)}</p>` : `<h1 style="font-size:34px">${esc(e.kurz)}</h1><p>Abwurfhöhe etwa ${de(e.abwurf / 100, 2)} m, Wurfhand ${esc(e.hand)}</p>`) + `<p class="s">${esc(nm)}, ${day(e.at)}</p>`;
  const F = e.faults.map(id => e.metrics.find(m => m.id === id));
  $('rb').innerHTML = (e.mode === 'wurf' ? '<h2>Ging er rein?</h2><div class="zwei"><button data-hit="1">Drin</button><button data-hit="0">Daneben</button></div>' : `<h2>Woran es liegt: ${esc(e.urteil[0])}</h2><p style="margin-bottom:16px">${esc(e.urteil[1])}</p>`)
    + (e.sicher ? '' : '<p><b>Messung unsicher.</b> Beide Rechenwege liegen weit auseinander, oder die Landung fehlt im Bild. Nimm den Sprung nochmal auf.</p>')
    + F.slice(0, 1).map(m => fault(m, 0)).join('') + F.slice(1, 3).map(m => `<details class="karte"><summary>${esc(m.tip[0])}</summary>${fault(m, 1)}</details>`).join('')
    + (F.length ? '' : '<div class="karte"><h3>Kein grober Fehler gefunden</h3><p>Alle gemessenen Werte liegen im Zielbereich.</p></div>')
    + '<details class="karte"><summary>Alle Werte</summary>' + e.metrics.map(m => `<div class="m"><div><span>${esc(m.name)}</span><span class="v${e.faults.includes(m.id) ? ' x' : ''}">${wert(m)}</span></div>${balken(m)}<small>Ziel: ${ziel(m)}</small></div>`).join('') + '<p class="s">Die KI schätzt Gelenke aus dem Bild. Einige cm und Grad Abweichung sind normal, die Zielbereiche sind Faustwerte.</p></details>'
    + '<button class="haupt" data-do="neu" style="margin-top:18px">Nächster Versuch</button><div class="zwei" style="margin-top:10px"><button data-do="vs">Vergleichen</button><button data-do="del">Löschen</button></div>';
  hits(); const n = v ? v.frames.length : e.seq.length; $('rs').max = n - 1; const zero = v ? v.frames.findIndex(f => f.t >= v.t0) : e.seq.findIndex(f => f[0] >= 0); $('rs').value = zero; draw(+$('rs').value);
}
const hits = () => document.querySelectorAll('[data-hit]').forEach(b => b.classList.toggle('haupt', cur.hit != null && +b.dataset.hit === +cur.hit));
let drawing = false, next = null;
async function draw(i) {
  if (!vid) { Lernen.buehne($('rc'), [cur], cur.seq[i][0] / 1000, cur.mode !== 'dunk'); return; }
  next = i; if (drawing) return; drawing = true;
  while (next !== null) { const k = next; next = null; const f = vid?.frames[k]; if (!f) break; try { await seek(f.t + .001); } catch { break; } if (!vid) break; const c = $('rc'); c.width = vid.w; c.height = vid.h; const x = c.getContext('2d'); x.drawImage(wv, 0, 0, vid.w, vid.h); bones(x, f.p, 4); }
  drawing = false;
}
$('rs').oninput = e => { play++; $('rp').textContent = 'Abspielen'; draw(+e.target.value); };
$('rp').onclick = async () => {
  if ($('rp').textContent === 'Pause') { play++; $('rp').textContent = 'Abspielen'; return; }
  const my = ++play, s = $('rs'); $('rp').textContent = 'Pause'; if (+s.value >= +s.max) s.value = 0;
  while (my === play && +s.value < +s.max) { s.value = +s.value + 1; await Promise.all([draw(+s.value), wait(vid ? 45 : 60)]); }
  if (my === play) $('rp').textContent = 'Abspielen';
};
$('rb').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.fix) { play++; $('rp').textContent = 'Abspielen'; return korrigieren(cur, b.dataset.fix); }
  if (b.dataset.t) { play++; $('rp').textContent = 'Abspielen'; const m = cur.metrics.find(x => x.id === b.dataset.n), F = vid ? vid.frames.map(f => f.t) : cur.seq.map(f => f[0] / 1000 + cur.t0abs); let k = 0; F.forEach((t, i) => { if (Math.abs(t - m.t) < Math.abs(F[k] - m.t)) k = i; }); $('rs').value = k; draw(k); $('rc').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  if (b.dataset.hit) { cur.hit = b.dataset.hit === '1'; keep(); hits(); }
  const d = b.dataset.do; if (!d) return; play++;
  if (d === 'del') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Wirklich löschen?'; return; } const id = cur.id; S.tries = S.tries.filter(t => t.id !== id); keep(); }
  vid = null; if (d === 'vs') { mode = cur.mode; keep(); return mode === 'drib' ? home('verlauf') : versus(cur.id); } home(); if (d === 'neu') aufnehmen();
};

// ---------- Vergleich ----------
function versus(first) {
  const T = S.tries.filter(t => t.mode === mode); if (T.length < 2) { home(); return; } show('vs'); const own = first ? T.find(t => t.id === first) : T[T.length - 1], other = [...T].reverse().find(t => t.who !== own.who) || [...T].reverse().find(t => t !== own);
  const o = s => [...T].reverse().map(t => `<option value="${esc(t.id)}"${t === s ? ' selected' : ''}>${esc(S.players.find(p => p.id === t.who)?.name || '?')}, ${day(t.at)}${t.jump ? ', ' + t.jump + ' cm' : ''}</option>`).join('');
  $('va').innerHTML = o(own); $('vb').innerHTML = o(other); $('vsl').value = 0; paint(); table();
}
const pair = () => ['va', 'vb'].map(i => S.tries.find(t => t.id === $(i).value));
function paint() { Lernen.buehne($('vc'), pair().map(e => ({ ...e, name: S.players.find(p => p.id === e.who)?.name || '?' })), +$('vsl').value / 1000, mode === 'wurf'); }
function table() { const [a, b] = pair(), nm = e => esc(S.players.find(p => p.id === e.who)?.name || '?'), R = [['Wert', nm(a), nm(b)]]; if (mode === 'dunk') R.push(['Sprunghöhe', a.jump + ' cm', b.jump + ' cm']); a.metrics.forEach(m => { const n = b.metrics.find(q => q.id === m.id); if (n) R.push([m.name, wert(m), wert(n), a.faults.includes(m.id), b.faults.includes(m.id)]); }); $('vt').innerHTML = R.map(r => `<div class="d" style="display:grid;grid-template-columns:minmax(0,1.6fr) 1fr 1fr"><span>${r[0]}</span><b${r[3] ? ' class="x"' : ''}>${r[1]}</b><b${r[4] ? ' class="x"' : ''}>${r[2]}</b></div>`).join(''); }
$('cmp').onclick = () => versus(); $('va').onchange = $('vb').onchange = () => { paint(); table(); };
$('vsl').oninput = () => { play++; $('vp').textContent = 'Abspielen'; paint(); };
$('vp').onclick = async () => { if ($('vp').textContent === 'Pause') { play++; $('vp').textContent = 'Abspielen'; return; } const my = ++play, s = $('vsl'); $('vp').textContent = 'Pause'; if (+s.value >= 690) s.value = -900; while (my === play && +s.value < 690) { s.value = +s.value + 16; paint(); await wait(48); } if (my === play) $('vp').textContent = 'Abspielen'; };
$('vx').onclick = () => { play++; home('verlauf'); }; $('rx').onclick = () => { play++; vid = null; home(); };
// ---------- Lernvideos und Korrektur-Video ----------
const filmH = () => Math.max(400, Math.min(600, innerHeight * .62));
let film = null, laeuft = false, tempo = 1, zurueck = null, phi = .35, ton = load('ton', false), gesagt = '', redet = false;
const TIPPS = { ein: ['Der vorletzte Schritt ist der wichtigste: lang und tief, danach kurz und schnell.', 'Gut für Dunks aus vollem Lauf.'], zwei: ['Die Arme müssen hinten sein, wenn du tief gehst.', 'Gut aus kurzem Anlauf und für beidhändige Dunks.'], wurf: ['Jeder Wurf soll gleich aussehen. Fang nah am Korb an.'],
  langkurz: ['3 × 6 Wiederholungen, dazwischen gut erholen.', 'Sprich „laaang, kurz“ laut mit. Geht auch im Garten.'], cmj: ['4 × 5 Wiederholungen, jede mit voller Kraft.', 'Zwischen den Sätzen 2 Minuten Pause. Bei Müdigkeit aufhören, müde Sprünge bringen nichts.'], drop: ['4 × 5 Wiederholungen von einer niedrigen, festen Stufe.', 'Höchstens zweimal pro Woche und nur aufgewärmt. Bei Knie- oder Sehnenschmerzen weglassen.'], wand: ['3 × 6 Sprünge pro Arm. Marke mit Kreppband kleben.', 'Seitlich zur Wand springen, damit du nicht dagegen läufst.'] };
const stumm = () => { redet = false; try { speechSynthesis.cancel(); } catch { } };
function sagen(t) {
  if (!ton || !t || t === gesagt || !('speechSynthesis' in window)) return; gesagt = t; stumm();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = 1.05; redet = true; const ende = () => { if (gesagt === t) redet = false; }; u.onend = u.onerror = ende; setTimeout(ende, 1200 + t.length * 85); speechSynthesis.speak(u);
}
function bild() { const t = film.malen(Math.min(film.n - 1, Math.floor(film.i))); if ($('kcap').textContent !== t) { $('kcap').textContent = t; if (laeuft) sagen(t); } $('ks').value = film.i; }
function spielen(an) {
  laeuft = an; $('kp').textContent = an ? 'Pause' : 'Abspielen'; if (!an) { stumm(); return; } const f = film; let vor = null; gesagt = ''; sagen($('kcap').textContent);
  // Mit Stimme wartet das Video am Ende eines Schritts, bis der Satz fertig ist
  const takt = z => { if (!laeuft || film !== f || $('clip').hidden) return; if (vor !== null) { const n = f.i + Math.min(.1, (z - vor) / 1000) * 30 * tempo; if (!(redet && (n >= f.n || f.hinweis(Math.min(f.n - 1, Math.floor(n))) !== f.hinweis(Math.floor(f.i))))) f.i = n; } vor = z; if (f.i >= f.n) { f.i = f.schleife ?? 0; gesagt = ''; } bild(); requestAnimationFrame(takt); };
  requestAnimationFrame(takt);
}
function starten(titel, f, unten, weg) { film = { i: 0, ...f }; zurueck = weg; show('clip'); $('kcap').textContent = ''; $('kt').textContent = titel; $('kb').innerHTML = unten; $('ks').max = f.n - 1; $('kd').style.opacity = f.dreh ? 1 : 0; if (f.dreh) setTimeout(() => { $('kd').style.opacity = 0; }, 3500); bild(); spielen(!matchMedia('(prefers-reduced-motion:reduce)').matches); }
function lernen(id, weg) {
  const c = Lernen.clip(id), pl = Lernen.plan(c), d = A.DUNKS.find(x => x[0] === id), t = c.tipps || TIPPS[id], y = scrollY; phi = c.drib ? -.75 : id === 'wand' ? .6 : id === 'langkurz' ? .12 : .35;
  const best = mine('dunk').reduce((m, x) => Math.max(m, x.jump), 0), p = me(), fehlt = d && p.cm ? A.RING + d[1] - reachOf(p) - best : null;
  starten(NAME[id] || id, { n: pl.length, dreh: 1, frei: c.frei, hinweis: i => pl[i][1], malen: i => { const [b, n, u] = pl[i]; Lernen.zeichne($('kc'), c, b, { phi, fokus: c.caps[n][2], puls: u, hoehe: filmH() }); return c.caps[n][1]; } },
    (d && fehlt != null ? `<div class="karte"><h3>${best ? fehlt <= 0 ? 'Deine Höhe reicht dafür' : 'Dir fehlen noch ' + fehlt + ' cm' : 'Dafür brauchst du ' + fehlt + ' cm Sprunghöhe'}</h3><p class="s">Deine Hand muss dafür etwa ${d[1]} cm über den Ring kommen.</p></div>` : '') +
    '<h2>Schritt für Schritt</h2><div class="liste schritte">' + c.caps.map(([, s], k) => `<button class="it" data-spr="${pl.findIndex(q => q[1] === k)}"><span>${s}</span></button>`).join('') + '</div><h2>Tipps</h2>' + t.map(s => `<p>${s}</p>`).join(''), weg || (() => { home('ziele'); scrollTo(0, y); }));
}
function korrigieren(e, id, weg) {
  const m = e.metrics.find(x => x.id === id), K = Lernen.korrektur(e, m), v = vid, y = scrollY, ub = e.mode === 'wurf' ? 'wurf' : e.mode === 'drib' ? (id === 'dkopf' ? 'Crossover' : 'Tiefes Dribbeln') : Lernen.UEBUNG[id], zur = weg || (() => { result(e, v); scrollTo(0, y); });
  const an = i => (i < 135 ? (i < 60 ? 0 : 1) : i < 270 ? (i < 195 ? 2 : 3) : 4);
  starten('Dein Korrektur-Video', { n: 450, schleife: 270, hinweis: an, malen: i => Lernen.zeichneKorrektur($('kc'), K, i / 30, wert(m), ziel(m)) },
    `<div class="karte"><h3>${esc(m.tip[0])}</h3><p>${esc(m.tip[1])}</p><p>Du: <b>${wert(m)}</b>, Ziel: <b>${ziel(m)}</b></p></div><div class="karte fault"><b style="margin:0">Übung</b><p>${esc(m.tip[2])}</p><button id="kueb">Übung als Video</button></div><p class="s">Beim Vergleich bist du links, die Musterbewegung ist rechts.</p><button class="haupt" id="knew" style="margin-top:12px">Nochmal aufnehmen</button>`, zur);
  $('kueb').onclick = () => lernen(ub, () => korrigieren(e, id, zur)); $('knew').onclick = () => { film = null; stumm(); vid = null; mode = e.mode; aufnehmen(); };
}
// Wischen dreht die Kamera um den Spieler
let zug = null; const kc = $('kc');
kc.addEventListener('pointerdown', e => { if (film?.dreh) { zug = { x: e.clientX, p: phi }; try { kc.setPointerCapture(e.pointerId); } catch { } $('kd').style.opacity = 0; } });
kc.addEventListener('pointermove', e => { if (zug && film) { phi = Math.max(film.frei ? -1.5 : -.25, Math.min(1.45, zug.p + (e.clientX - zug.x) / 170)); if (!laeuft) bild(); } });
for (const n of ['pointerup', 'pointercancel']) kc.addEventListener(n, () => { zug = null; });
const tonZeigen = () => { $('kton').setAttribute('aria-pressed', ton); $('kwelle').style.opacity = ton ? 1 : 0; }; tonZeigen(); $('kton').hidden = !('speechSynthesis' in window);
$('kton').onclick = () => { ton = !ton; save('ton', ton); tonZeigen(); if (ton) { gesagt = ''; if (laeuft) sagen($('kcap').textContent); else spielen(true); } else stumm(); };
$('kacheln').onclick = e => { const b = e.target.closest('[data-clip]'); if (b) lernen(b.dataset.clip); };
$('kb').addEventListener('click', e => { const b = e.target.closest('[data-spr]'); if (b) { film.i = +b.dataset.spr; bild(); scrollTo({ top: 0, behavior: 'smooth' }); spielen(true); } });
$('kx').onclick = () => { laeuft = false; film = null; stumm(); zurueck(); };
$('kp').onclick = () => spielen(!laeuft); $('ks').oninput = e => { spielen(false); film.i = +e.target.value; bild(); };
$('kv').onclick = () => { tempo = tempo === 1 ? .5 : tempo === .5 ? 2 : 1; $('kv').textContent = { 1: '1×', .5: '½×', 2: '2×' }[tempo]; };

// ---------- Export und Installation ----------
$('cpy').onclick = async () => {
  const T = mine(mode).slice(-10), p = me();
  const txt = `Basketball Trainer, ${{ dunk: 'Dunk', wurf: 'Wurf', drib: 'Dribbeln' }[mode]}, ${p.name}, ${p.cm} cm groß, Reichhöhe ${reachOf(p)} cm${p.reach ? '' : ' (geschätzt)'}. Werte aus Videoanalyse. Bitte finde Muster und schlag mir einen Trainingsplan vor.\n` + T.map(t => `\n${day(t.at)}: ` + (t.jump ? `Sprung ${t.jump} cm (${t.art}), ` : t.proMin ? t.proMin + ' Dribblings pro Minute, ' : t.hit == null ? '' : t.hit ? 'getroffen, ' : 'daneben, ') + t.metrics.map(m => `${m.name} ${wert(m)}${t.faults.includes(m.id) ? ' (außerhalb Ziel ' + ziel(m) + ')' : ''}`).join('; ')).join('');
  if (!T.length) { $('cpm').textContent = 'Erst einen Versuch aufnehmen.'; return; }
  try { await navigator.clipboard.writeText(txt); $('cpm').textContent = 'Kopiert. Füge es in einen Claude-Chat ein.'; } catch { $('cpm').textContent = 'Kopieren wurde vom Browser blockiert.'; }
};
// Live-Update: beim Öffnen und jede Minute nachsehen, ob eine neue Version online ist
const VERSION = '9';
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
