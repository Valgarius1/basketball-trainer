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
const TABS = ['home', 'verlauf', 'ziele', 'profil'];
let tab = 'home';
const show = id => { for (const k of [...TABS, 'cam', 'alt', 'busy', 'res', 'vs', 'clip']) $(k).hidden = k !== id;
  const t = TABS.includes(id); $('tabs').hidden = $('head').hidden = !t; $('seg').hidden = id !== 'home' && id !== 'verlauf';
  if (t) document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (id !== 'cam') scrollTo(0, 0); };

// ---------- Startseite ----------
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [15, 19], [16, 20], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30]];
const PLAY = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="17" fill="#ff6a13"/><path d="M13 10l12 7-12 7z" fill="#000"/></svg>';
let heldAn = 0;
function hero() {
  const p = me(), best = mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), R = reachOf(p) || 255, need = A.RING + A.UEBER_RING - R, f = need - best;
  if (mode === 'dunk') {
    if (!p.cm) { $('hl').textContent = 'Wie groß bist du?'; $('hs').textContent = 'Trag im Profil die Größe ein, dann rechnet die App die fehlenden Zentimeter aus.'; }
    else if (!best) { $('hl').textContent = need > 0 ? need + ' cm Sprung' : 'Du kommst im Stand hin'; $('hs').textContent = 'So hoch musst du für einen einhändigen Dunk springen. Zeig, wo du stehst.'; }
    else { $('hl').textContent = f > 0 ? 'Noch ' + f + ' cm' : 'Höhe reicht'; $('hs').textContent = 'Bester Sprung ' + best + ' cm. ' + (f > 0 ? 'Für den Dunk brauchst du ' + need + ' cm.' : 'Deine Hand kommt ' + (15 - f) + ' cm über den Ring.'); }
  } else {
    const z = mine('wurf').filter(t => t.hit != null);
    $('hl').textContent = z.length ? z.filter(t => t.hit).length + ' von ' + z.length : p.cm ? 'Erster Wurf' : 'Wie groß bist du?';
    $('hs').textContent = !p.cm ? 'Trag im Profil die Größe ein, dann kann die App messen.' : z.length ? 'Treffer bei deinen Aufnahmen.' : 'Ein Wurf pro Aufnahme, gefilmt von der Seite deiner Wurfhand.';
  }
  const o = { mode, hand: mode === 'dunk' && best ? R + best : 0, hoehe: Math.max(230, Math.min(400, innerHeight * .44)) }, my = ++heldAn, ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const takt = z => { if (my !== heldAn || $('home').hidden) return; Lernen.held($('pic'), { ...o, t: ruhig ? 0 : z / 1000 }); if (o.hand && !ruhig) requestAnimationFrame(takt); }; if (!$('home').hidden) takt(0);
  const l = mine(mode).filter(t => t.faults.length).pop(), m = l && l.metrics.find(x => x.id === l.faults[0]); $('fokus').hidden = !m;
  if (m) { $('fokus').innerHTML = PLAY + `<span><small>Dein Fokus, ${day(l.at)}</small>${esc(m.tip[0])}</span>`; $('fokus').onclick = () => korrigieren(l, m.id, () => home()); }
}
addEventListener('resize', () => { if (!$('home').hidden) hero(); });
// Vorschaubilder einmal zeichnen und merken
const bilder = {}, NAME = { ein: 'Absprung mit einem Bein', zwei: 'Absprung mit zwei Beinen', wurf: 'Sprungwurf', langkurz: 'Lang-kurz-Schritt', cmj: 'Sprung aus dem Stand', drop: 'Drop Jump', wand: 'Wandtippen' };
const kachel = (id, w = '', an) => `<button class="kach" data-clip="${esc(id)}"><img alt="" data-bild="${esc(id)}"${bilder[id] ? ` src="${bilder[id]}"` : ''}>${PLAY}<span>${NAME[id] || id}${w ? `<small${an ? ' class="an"' : ''}>${w}</small>` : ''}</span></button>`;
async function bilderMalen() {
  for (const e of document.querySelectorAll('#ziele [data-bild]')) { const id = e.dataset.bild; if (!bilder[id]) { await new Promise(r => setTimeout(r, 0)); const c = document.createElement('canvas'), k = Lernen.clip(id); c.width = 420; const t = id === 'langkurz' ? k.tT - .22 : id === 'drop' ? .5 : id === 'Tomahawk' ? k.tT + k.T * .4 : id === 'Windmill' ? k.tT + k.T * .42 : id === 'Durch die Beine' ? k.tT + k.T * .3 : id === '360' ? k.tT + k.T * .3 : id === 'Double Clutch' ? k.tT + k.T * .37 : k.fr[k.iD].t; Lernen.zeichne(c, k, Math.round(t * 60), { hoehe: 460, phi: id === 'wand' ? .6 : id === 'langkurz' ? .1 : .38 }); const d = c.width / 420, z = document.createElement('canvas'), nah = k.frei, [sx, sy, sb] = id === 'langkurz' ? [70, 175, 265] : nah ? [75, 118, 300] : id === 'wurf' ? [0, 60, 330] : [135, 50, 285]; z.width = 340; z.height = 357; z.getContext('2d').drawImage(c, sx * d, sy * d, sb * d, sb * 1.05 * d, 0, 0, 340, 357); bilder[id] = z.toDataURL('image/jpeg', .85); } e.src = bilder[id]; }
}
function streuung() {
  const w = mine('wurf').slice(-10); if (w.length < 3) return '<h2>Gleichmäßigkeit</h2><p>Ab drei Würfen siehst du hier, was bei dir von Wurf zu Wurf am meisten schwankt.</p>';
  const ids = ['beuge', 'knie', 'streck', 'arm', 'lehne'], rows = ids.map(id => {
    const v = w.map(t => t.metrics.find(m => m.id === id)).filter(Boolean), a = v.reduce((s, m) => s + m.v, 0) / v.length;
    return { n: v[0].name, sd: Math.sqrt(v.reduce((s, m) => s + (m.v - a) ** 2, 0) / v.length) };
  }).sort((a, b) => b.sd - a.sd);
  return `<h2>Schwankung der letzten ${w.length} Würfe</h2>` + '<div class="list">' + rows.map(r => `<div class="d"><span>${r.n}</span><b>± ${de(r.sd)}°</b></div>`).join('') + '</div>';
}
function home(to) {
  tab = TABS.includes(to) ? to : 'home'; show(tab); $('ttl').textContent = { home: 'Basketball Trainer', verlauf: 'Verlauf', ziele: 'Lernen', profil: 'Profil' }[tab]; $('mD').setAttribute('aria-pressed', mode === 'dunk'); $('mW').setAttribute('aria-pressed', mode === 'wurf');
  $('who').innerHTML = S.players.map(p => `<option value="${esc(p.id)}"${p.id === who ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
  hero(); const p = me(), T = mine(mode);
  $('go').textContent = mode === 'dunk' ? 'Dunk aufnehmen' : 'Wurf aufnehmen';
  $('how').textContent = mode === 'dunk' ? 'Handy hochkant und still auf Hüfthöhe, etwa 5 bis 7 Meter seitlich vom Absprung. Anlauf, Sprung und Landung müssen ins Bild. Im Garten geht es auch ohne Korb.' : 'Handy still auf Brusthöhe, etwa 3 bis 4 Meter neben dem Werfer.';
  const best = mine('dunk').reduce((m, t) => Math.max(m, t.jump), 0), over = reachOf(p) + best - A.RING;
  $('zt').textContent = !p.cm ? 'Trag im Profil zuerst die Größe ein.' : best ? 'Ausgehend von deinem besten Sprung mit ' + best + ' cm.' : 'So hoch musst du für jeden Dunk springen.';
  $('dunks').innerHTML = p.cm ? A.DUNKS.map(([n, c]) => { const f = c - over; return kachel(n, best ? f <= 0 ? 'Höhe reicht' : 'noch ' + f + ' cm' : A.RING + c - reachOf(p) + ' cm Sprung', best && f <= 0); }).join('') : A.DUNKS.map(([n]) => kachel(n)).join('');
  $('basis').innerHTML = ['ein', 'zwei', 'wurf'].map(i => kachel(i)).join('');
  $('uebung').innerHTML = [['langkurz', 'für den Anlauf'], ['cmj', 'für mehr Kraft'], ['drop', 'für schnellen Absprung'], ['wand', 'für Timing und Reichweite']].map(([i, w]) => kachel(i, w)).join('');
  if (tab === 'ziele') bilderMalen();
  $('trend').hidden = mode === 'dunk' ? T.length < 2 : false;
  if (mode === 'wurf') $('trend').innerHTML = streuung();
  else if (T.length > 1) { const v = T.slice(-12), mx = Math.max(...v.map(t => t.jump)); $('trend').innerHTML = '<h2>Sprunghöhe in cm</h2><div class="card" style="display:flex;align-items:end;gap:6px;height:165px">' + v.map(t => `<div style="flex:1;max-width:60px;text-align:center"><b>${t.jump}</b><div style="height:${Math.round(t.jump / mx * 95)}px;background:var(--court);border-radius:5px 5px 0 0"></div></div>`).join('') + '</div>'; }
  $('list').innerHTML = T.length ? [...T].reverse().slice(0, 15).map(t => `<button class="it" data-id="${esc(t.id)}"><b class="num">${t.mode === 'dunk' ? t.jump + ' cm' : t.hit == null ? 'Wurf' : t.hit ? 'Drin' : 'Vorbei'}</b><span>${esc(t.kurz)}<small>${day(t.at)}</small></span></button>`).join('') : '<p style="padding:16px 0">Noch keine Aufnahme in diesem Modus.</p>';
  $('cmp').hidden = S.tries.filter(t => t.mode === mode).length < 2;
  $('pn').value = p.name; $('pc').value = p.cm || ''; $('pr').value = p.reach || '';
}
$('mD').onclick = () => { mode = 'dunk'; keep(); home(tab); }; $('mW').onclick = () => { mode = 'wurf'; keep(); home(tab); };
$('who').onchange = e => { who = e.target.value; keep(); home(tab); };
$('list').onclick = e => { const b = e.target.closest('[data-id]'); if (b) result(S.tries.find(t => t.id === b.dataset.id)); };
const saveP = () => { if (!$('pf').reportValidity()) return false; const p = me(); Object.assign(p, { name: $('pn').value.trim() || p.name, cm: +$('pc').value, reach: +$('pr').value || null }); keep(); return true; };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => home(b.dataset.tab)); $('pf').onsubmit = e => { e.preventDefault(); if (saveP()) home(); };
$('pa').onclick = () => { const p = { id: 'p' + Date.now(), name: 'Spieler ' + (S.players.length + 1), cm: null, reach: null }; S.players.push(p); who = p.id; keep(); home('profil'); $('pn').select(); };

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
function bones(c, p, w, ok = '#ff6a13') {
  c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = ok;
  for (const [a, b] of BONES) if (p[a] && p[b]) { c.beginPath(); c.moveTo(p[a][0], p[a][1]); c.lineTo(p[b][0], p[b][1]); c.stroke(); }
  if (p[0]) { c.fillStyle = ok; c.beginPath(); c.arc(p[0][0], p[0][1], w * 2, 0, 7); c.fill(); }
}

// ---------- Kamera ----------
let stream = null, mr = null, run = 0, stopT;
const stopCam = () => { run++; clearTimeout(stopT); if (mr && mr.state !== 'inactive') { mr.onstop = null; mr.stop(); } mr = null; stream?.getTracks().forEach(t => t.stop()); stream = null; $('live').srcObject = null; $('cnt').textContent = ''; $('rec').className = ''; };
function altCam(t) { stopCam(); $('altp').textContent = t; show('alt'); }
$('go').onclick = async () => {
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
};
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
  mr.start(); $('top').classList.remove('ok'); $('cam').classList.remove('ok'); $('rec').className = 'on'; $('rec').ariaLabel = 'Aufnahme stoppen'; $('hint').textContent = 'Aufnahme läuft, stoppt nach 8 Sekunden'; stopT = setTimeout(() => mr?.state === 'recording' && mr.stop(), 8000);
};
$('retry').onclick = () => $('go').click(); $('altx').onclick = home;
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
    $('bs').textContent = 'Suche den richtigen Moment …';
    const grob = await scan(0, D - .02, Math.max(.1, D / 100), prog(4, 38), my);
    const zuWenig = q => { if ((q.weg || 0) > q.length * .4) throw Object.assign(new Error('Deine Beine sind nicht durchgehend im Bild. Geh weiter weg, sodass Kopf bis Füße immer zu sehen sind.'), { nutzer: true }); };
    zuWenig(grob); const t = A.findMoment(grob, md);
    $('bs').textContent = md === 'dunk' ? 'Messe Anlauf, Absprung und Flug …' : 'Messe Arm, Beine und Abwurf …';
    const fr = await scan(Math.max(0, t - (md === 'dunk' ? 1.6 : 1.3)), Math.min(D - .01, t + 1), 1 / 60, prog(38, 98), my);
    zuWenig(fr);
    if (fr.length < 20) throw Object.assign(new Error('Du warst nicht durchgehend zu erkennen. Achte auf gutes Licht und den ganzen Körper im Bild.'), { nutzer: true });
    const r = A[md](fr, p), top = r.metrics.find(x => x.id === r.faults[0]);
    const e = { id: 't' + Date.now(), at: Date.now(), who: p.id, mode: md, metrics: r.metrics, faults: r.faults, urteil: r.urteil, sicher: r.sicher, kurz: top ? top.tip[0] : 'Technik sauber', seq: A.pack(r), t0abs: r.t0, hit: null };
    if (md === 'dunk') Object.assign(e, { jump: r.jump, reach: r.reach, pot: r.pot, miss: r.miss, hand: r.hand, art: r.art }); else Object.assign(e, { abwurf: r.abwurf, hand: r.hand });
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
const fault = (m, zu) => `<div class="fault${zu === 1 ? '' : ' card'}">${zu === 1 ? '' : `<small>Daran zuerst arbeiten</small><h3>${esc(m.tip[0])}</h3>`}<p>${esc(m.tip[1])}</p><b>Übung</b><p style="margin-top:2px">${esc(m.tip[2])}</p><button class="main w" data-fix="${esc(m.id)}">Korrektur-Video ansehen</button><button class="w" data-t="${m.t}" data-n="${esc(m.id)}">In deiner Aufnahme zeigen</button></div>`;
function result(e, v = null) {
  cur = e; vid = v; play++; show('res'); $('rp').textContent = 'Abspielen';
  const nm = S.players.find(p => p.id === e.who)?.name || '';
  $('rh').innerHTML = (e.mode === 'dunk' ? `<div class="num big">${e.jump} cm</div><div class="pill">${e.miss > 0 ? 'Noch ' + e.miss + ' cm bis zum Dunk' : 'Hand ' + (e.pot - A.RING) + ' cm über dem Ring'}</div><p>Sprunghöhe ${esc(e.art)}</p>` : `<h1 class="num" style="font-size:42px">${esc(e.kurz)}</h1><p>Abwurfhöhe etwa ${de(e.abwurf / 100, 2)} m, Wurfhand ${esc(e.hand)}</p>`) + `<p class="s">${esc(nm)}, ${day(e.at)}</p>`;
  const F = e.faults.map(id => e.metrics.find(m => m.id === id));
  $('rb').innerHTML = (e.mode === 'wurf' ? '<h2>Ging er rein?</h2><div class="row" style="margin-bottom:22px"><button class="g" data-hit="1">Drin</button><button class="g" data-hit="0">Daneben</button></div>' : `<h2>Woran es liegt: ${esc(e.urteil[0])}</h2><p style="margin-bottom:16px">${esc(e.urteil[1])}</p>`)
    + (e.sicher ? '' : '<p><b>Messung unsicher.</b> Beide Rechenwege liegen weit auseinander, oder die Landung fehlt im Bild. Nimm den Sprung nochmal auf.</p>')
    + F.slice(0, 1).map(m => fault(m, 0)).join('') + F.slice(1, 3).map(m => `<details class="card"><summary>${esc(m.tip[0])}</summary>${fault(m, 1)}</details>`).join('')
    + (F.length ? '' : '<div class="card"><h3>Kein grober Fehler gefunden</h3><p>Alle gemessenen Werte liegen im Zielbereich.</p></div>')
    + '<details class="card"><summary>Alle Werte</summary>' + e.metrics.map(m => `<div class="m"><div><span>${esc(m.name)}</span><span class="v${e.faults.includes(m.id) ? ' x' : ''}">${wert(m)}</span></div>${balken(m)}<small>Ziel: ${ziel(m)}</small></div>`).join('') + '<p class="s">Die KI schätzt Gelenke aus dem Bild. Einige cm und Grad Abweichung sind normal, die Zielbereiche sind Faustwerte.</p></details>'
    + '<button class="main w" data-do="neu" style="margin-top:8px">Nächster Versuch</button><div class="row" style="margin-top:10px"><button class="g" data-do="vs">Vergleichen</button><button class="g" data-do="del">Löschen</button></div>';
  hits(); const n = v ? v.frames.length : e.seq.length; $('rs').max = n - 1; const zero = v ? v.frames.findIndex(f => f.t >= v.t0) : e.seq.findIndex(f => f[0] >= 0); $('rs').value = zero; draw(+$('rs').value);
}
const hits = () => document.querySelectorAll('[data-hit]').forEach(b => b.classList.toggle('main', cur.hit != null && +b.dataset.hit === +cur.hit));
let drawing = false, next = null;
async function draw(i) {
  if (!vid) { Lernen.buehne($('rc'), [cur], cur.seq[i][0] / 1000, cur.mode === 'wurf'); return; }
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
  vid = null; if (d === 'vs') { mode = cur.mode; return versus(cur.id); } home(); if (d === 'neu') $('go').click();
};

// ---------- Vergleich ----------
const COL = ['#ffffff', '#ff6a13'];
function versus(first) {
  const T = S.tries.filter(t => t.mode === mode); if (T.length < 2) { home(); return; } show('vs'); const own = first ? T.find(t => t.id === first) : T[T.length - 1], other = [...T].reverse().find(t => t.who !== own.who) || [...T].reverse().find(t => t !== own);
  const o = s => [...T].reverse().map(t => `<option value="${esc(t.id)}"${t === s ? ' selected' : ''}>${esc(S.players.find(p => p.id === t.who)?.name || '?')}, ${day(t.at)}${t.jump ? ', ' + t.jump + ' cm' : ''}</option>`).join('');
  $('va').innerHTML = o(own); $('vb').innerHTML = o(other); $('vsl').value = 0; paint(); table();
}
const pair = () => ['va', 'vb'].map(i => S.tries.find(t => t.id === $(i).value));
function paint() { Lernen.buehne($('vc'), pair().map(e => ({ ...e, name: S.players.find(p => p.id === e.who)?.name || '?' })), +$('vsl').value / 1000, mode === 'wurf'); }
function table() { const [a, b] = pair(), nm = e => esc(S.players.find(p => p.id === e.who)?.name || '?'), R = [['Wert', nm(a), nm(b)]]; if (mode === 'dunk') R.push(['Sprunghöhe', a.jump + ' cm', b.jump + ' cm']); a.metrics.forEach(m => { const n = b.metrics.find(q => q.id === m.id); if (n) R.push([m.name, wert(m), wert(n), a.faults.includes(m.id), b.faults.includes(m.id)]); }); $('vt').innerHTML = R.map(r => `<div class="d" style="display:grid;grid-template-columns:minmax(0,1.6fr) 1fr 1fr"><span>${r[0]}</span><b${r[3] ? ' style="color:var(--bad)"' : ''}>${r[1]}</b><b${r[4] ? ' style="color:var(--bad)"' : ''}>${r[2]}</b></div>`).join(''); }
$('cmp').onclick = () => versus(); $('va').onchange = $('vb').onchange = () => { paint(); table(); };
$('vsl').oninput = () => { play++; $('vp').textContent = 'Abspielen'; paint(); };
$('vp').onclick = async () => { if ($('vp').textContent === 'Pause') { play++; $('vp').textContent = 'Abspielen'; return; } const my = ++play, s = $('vsl'); $('vp').textContent = 'Pause'; if (+s.value >= 690) s.value = -900; while (my === play && +s.value < 690) { s.value = +s.value + 16; paint(); await wait(48); } if (my === play) $('vp').textContent = 'Abspielen'; };
$('vx').onclick = () => { play++; home('verlauf'); }; $('rx').onclick = () => { play++; vid = null; home(); };
// ---------- Lernvideos und Korrektur-Video ----------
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
  const c = Lernen.clip(id), pl = Lernen.plan(c), d = A.DUNKS.find(x => x[0] === id), t = c.tipps || TIPPS[id], y = scrollY; phi = id === 'wand' ? .6 : id === 'langkurz' ? .12 : .35;
  const best = mine('dunk').reduce((m, x) => Math.max(m, x.jump), 0), p = me(), fehlt = d && p.cm ? A.RING + d[1] - reachOf(p) - best : null;
  starten(NAME[id] || id, { n: pl.length, dreh: 1, hinweis: i => pl[i][1], malen: i => { const [b, n, u] = pl[i]; Lernen.zeichne($('kc'), c, b, { phi, fokus: c.caps[n][2], puls: u }); return c.caps[n][1]; } },
    (d && fehlt != null ? `<div class="card"><h3>${best ? fehlt <= 0 ? 'Deine Höhe reicht dafür' : 'Dir fehlen noch ' + fehlt + ' cm' : 'Dafür brauchst du ' + fehlt + ' cm Sprunghöhe'}</h3><p class="s">Deine Hand muss dafür etwa ${d[1]} cm über den Ring kommen.</p></div>` : '') +
    '<h2 style="margin-top:8px">Schritt für Schritt</h2><div class="list">' + c.caps.map(([, s], k) => `<button class="it" data-spr="${pl.findIndex(q => q[1] === k)}"><span>${s}</span></button>`).join('') + '</div><h2>Tipps</h2>' + t.map(s => `<p>${s}</p>`).join(''), weg || (() => { home('ziele'); scrollTo(0, y); }));
}
function korrigieren(e, id, weg) {
  const m = e.metrics.find(x => x.id === id), K = Lernen.korrektur(e, m), v = vid, y = scrollY, ub = e.mode === 'wurf' ? 'wurf' : Lernen.UEBUNG[id], zur = weg || (() => { result(e, v); scrollTo(0, y); });
  const an = i => (i < 135 ? (i < 60 ? 0 : 1) : i < 270 ? (i < 195 ? 2 : 3) : 4);
  starten('Dein Korrektur-Video', { n: 450, schleife: 270, hinweis: an, malen: i => Lernen.zeichneKorrektur($('kc'), K, i / 30, wert(m), ziel(m)) },
    `<div class="card"><h3>${esc(m.tip[0])}</h3><p>${esc(m.tip[1])}</p><p>Du: <b>${wert(m)}</b>, Ziel: <b>${ziel(m)}</b></p></div><div class="card fault"><b style="margin:0">Übung</b><p>${esc(m.tip[2])}</p><button class="w" id="kueb">Übung als Video</button></div><p class="s">Weiß bist du aus deiner Aufnahme, Orange ist die Musterbewegung.</p><button class="main w" id="knew" style="margin-top:12px">Nochmal aufnehmen</button>`, zur);
  $('kueb').onclick = () => lernen(ub, () => korrigieren(e, id, zur)); $('knew').onclick = () => { film = null; stumm(); vid = null; mode = e.mode; home(); $('go').click(); };
}
// Wischen dreht die Kamera um den Spieler
let zug = null; const kc = $('kc');
kc.addEventListener('pointerdown', e => { if (film?.dreh) { zug = { x: e.clientX, p: phi }; try { kc.setPointerCapture(e.pointerId); } catch { } $('kd').style.opacity = 0; } });
kc.addEventListener('pointermove', e => { if (zug && film) { phi = Math.max(-.25, Math.min(1.45, zug.p + (e.clientX - zug.x) / 170)); if (!laeuft) bild(); } });
for (const n of ['pointerup', 'pointercancel']) kc.addEventListener(n, () => { zug = null; });
const tonZeigen = () => { $('kton').setAttribute('aria-pressed', ton); $('kton').style.color = ton ? '#ff6a13' : '#8f8f99'; $('kwelle').style.opacity = ton ? 1 : 0; }; tonZeigen(); $('kton').hidden = !('speechSynthesis' in window);
$('kton').onclick = () => { ton = !ton; save('ton', ton); tonZeigen(); if (ton) { gesagt = ''; if (laeuft) sagen($('kcap').textContent); else spielen(true); } else stumm(); };
$('ziele').onclick = e => { const b = e.target.closest('[data-clip]'); if (b) lernen(b.dataset.clip); };
$('kb').addEventListener('click', e => { const b = e.target.closest('[data-spr]'); if (b) { film.i = +b.dataset.spr; bild(); scrollTo({ top: 0, behavior: 'smooth' }); spielen(true); } });
$('kx').onclick = () => { laeuft = false; film = null; stumm(); zurueck(); };
$('kp').onclick = () => spielen(!laeuft); $('ks').oninput = e => { spielen(false); film.i = +e.target.value; bild(); };
$('kv').onclick = () => { tempo = tempo === 1 ? .5 : tempo === .5 ? 2 : 1; $('kv').textContent = { 1: '1×', .5: '½×', 2: '2×' }[tempo]; };

// ---------- Export und Installation ----------
$('cpy').onclick = async () => {
  const T = mine(mode).slice(-10), p = me();
  const txt = `Basketball Trainer, ${mode === 'dunk' ? 'Dunk' : 'Wurf'}, ${p.name}, ${p.cm} cm groß, Reichhöhe ${reachOf(p)} cm${p.reach ? '' : ' (geschätzt)'}. Werte aus Videoanalyse. Bitte finde Muster und schlag mir einen Trainingsplan vor.\n` + T.map(t => `\n${day(t.at)}: ` + (t.jump ? `Sprung ${t.jump} cm (${t.art}), ` : t.hit == null ? '' : t.hit ? 'getroffen, ' : 'daneben, ') + t.metrics.map(m => `${m.name} ${wert(m)}${t.faults.includes(m.id) ? ' (außerhalb Ziel ' + ziel(m) + ')' : ''}`).join('; ')).join('');
  if (!T.length) { $('cpm').textContent = 'Erst einen Versuch aufnehmen.'; return; }
  try { await navigator.clipboard.writeText(txt); $('cpm').textContent = 'Kopiert. Füge es in einen Claude-Chat ein.'; } catch { $('cpm').textContent = 'Kopieren wurde vom Browser blockiert.'; }
};
// Live-Update: beim Öffnen und jede Minute nachsehen, ob eine neue Version online ist
const VERSION = '5';
let neu = false;
const frei = () => ['home', 'verlauf', 'ziele'].some(k => !$(k).hidden);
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
let start = 'home'; try { start = sessionStorage.getItem('dt.tab') || 'home'; sessionStorage.removeItem('dt.tab'); } catch { }
home(start);
}
