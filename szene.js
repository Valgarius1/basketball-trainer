// Echte 3D-Szene: Platz, Korb, Ball und Spieler. Maße in cm, x = zum Korb, y = hoch, z = zur Kamera.
(function (root) {
  let bereit = false, R, S, cam, daten, korb, reif, netz, kugel, kugel2, boden, kiste, wand, schluessel, spieler = {}, wartet = null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), leinwand = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let saat = 11; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;

  async function laden() {
    if (bereit) return true; if (wartet) return wartet;
    return wartet = (async () => {
      const [b, bew] = await Promise.all(['spieler.bin', 'bewegung.bin'].map(async f => (await fetch(f)).arrayBuffer())); root.Lernen.einlesen(bew); const n = new DataView(b).getUint32(0, true); daten = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); daten.b = b; daten.o = 4 + n; feinKnochen();
      R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.18; R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
      S = new THREE.Scene(); cam = new THREE.Camera();
      platz(); licht(); korbBauen(); bereit = true; return true;
    })().catch(e => { console.warn('3D aus:', e); wartet = null; return false; });
  }
  function licht() {
    // Spiegelungen aus einer kleinen Lichtkammer
    const k = new THREE.Scene(), p = (w, h, x, y, z, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: f, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); k.add(m); };
    k.background = new THREE.Color('#8f9cb8'); for (const x of [-6, -2, 2, 6]) p(2.4, 1.2, x, 7, 1.5, new THREE.Color(9, 9, 9.6)); p(3, 5, -8, 2, -5, new THREE.Color(1.6, 1.9, 2.6)); p(3, 5, 8, 2, -5, new THREE.Color(2.4, 2, 1.7)); p(12, 12, 0, -5, 0, new THREE.Color(.5, .5, .56)); p(6, 4, 0, 3, 9, new THREE.Color(1.1, 1.1, 1.2));
    const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(k, .03).texture; S.environmentIntensity = .7; g.dispose();
    S.add(new THREE.HemisphereLight('#ffffff', '#9aa0b4', .5));
    schluessel = new THREE.DirectionalLight('#fff3e2', 2.7); schluessel.castShadow = true; schluessel.shadow.mapSize.set(2048, 2048); const c = schluessel.shadow.camera; c.left = -330; c.right = 330; c.top = 430; c.bottom = -120; c.near = 50; c.far = 1500; schluessel.shadow.bias = -.0006; schluessel.shadow.normalBias = 1.2; schluessel.shadow.radius = 5; S.add(schluessel, schluessel.target);
    const r = new THREE.DirectionalLight('#dfe8ff', 1.5); r.position.set(-500, 420, -700); S.add(r); const r2 = new THREE.DirectionalLight('#fff0dc', .9); r2.position.set(700, 260, -500); S.add(r2);
  }
  // Der Platz: eine flache Farbfläche bis zum Horizont mit weißen Linien. Der Himmel ist die Farbe der Seite.
  let linien, grund;
  function platz() {
    const flach = (g, o, y) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ toneMapped: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, ...o })); m.rotation.x = -Math.PI / 2; m.position.y = 0; m.renderOrder = y; return m; };
    grund = flach(new THREE.PlaneGeometry(90000, 90000), { color: '#1a30c8', transparent: false }, -9); S.add(grund);
    linien = new THREE.Group(); S.add(linien); const L = (w, h, x, z) => { const m = flach(new THREE.PlaneGeometry(w, h), { color: '#ffffff' }, -7); m.position.set(x, 0, z); linien.add(m); }, B = (r, a, b, x = 0) => { const m = flach(new THREE.RingGeometry(r - 3.5, r + 3.5, 90, 1, a, b), { color: '#ffffff' }, -7); m.position.x = x; linien.add(m); };
    const zone = flach(new THREE.PlaneGeometry(582, 490), { color: '#ffffff', opacity: .13 }, -8); zone.position.x = -131; linien.add(zone);
    L(582, 7, -131, -245); L(582, 7, -131, 245); L(7, 497, -422, 0); B(125, Math.PI / 2, Math.PI); B(180, 0, Math.PI * 2, -422);
    boden = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2400), new THREE.ShadowMaterial({ opacity: .3 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; boden.renderOrder = -6; boden.material.depthWrite = false; S.add(boden);
  }
  function korbBauen() {
    korb = new THREE.Group(); S.add(korb); const M = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; korb.add(q); return q; }, stahl = new THREE.MeshStandardMaterial({ color: '#12141c', roughness: .5, metalness: .2 }), orange = new THREE.MeshStandardMaterial({ color: '#f0331c', roughness: .4, metalness: .1 }), weiss = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5 });
    reif = new THREE.Group(); reif.position.set(38, 305, 0); korb.add(reif); const ring = M(new THREE.TorusGeometry(23.4, 1.05, 14, 64), orange, -38, 0, 0), halt = M(new THREE.BoxGeometry(15, 4, 12), orange, -7, -1, 0); ring.rotation.x = Math.PI / 2; reif.add(ring, halt); M(new THREE.BoxGeometry(3, 16, 14), orange, 38, 301, 0);
    const glas = new THREE.Mesh(new THREE.BoxGeometry(2, 105, 180), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .3, roughness: .06, metalness: 0, clearcoat: 1 })); glas.position.set(40.5, 342.5, 0); korb.add(glas);
    for (const [y, z, a, b] of [[395, 0, 5, 184], [290, 0, 7, 184], [342, 91, 109, 5], [342, -91, 109, 5]]) M(new THREE.BoxGeometry(4.5, a, b), y === 290 ? orange : weiss, 40.5, y, z);
    for (const [y, z, a, b] of [[350, 0, 3.4, 62], [305, 0, 3.4, 62], [327.5, 29.5, 45, 3.4], [327.5, -29.5, 45, 3.4]]) M(new THREE.BoxGeometry(2.6, a, b), weiss, 39.6, y, z);
    const arm = M(new THREE.BoxGeometry(150, 14, 14), stahl, 118, 330, 0); arm.rotation.z = .1; M(new THREE.BoxGeometry(24, 345, 24), stahl, 196, 172, 0);
    korb.userData.weiss = weiss;
    netz = new THREE.Group(); netz.position.set(-38, -1, 0); reif.add(netz); const garn = new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: .9 }), N = (korb.userData.garn = garn, 12), r = [22.6, 19.5, 16.3, 13.8, 12.6];
    for (let i = 0; i < N; i++) for (const d of [.5, -.5]) { const p = r.map((q, k) => { const w = (i + d * k) / N * 2 * Math.PI; return V(Math.cos(w) * q, -k * 10.5, Math.sin(w) * q); }), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 8, .5, 4), garn); m.castShadow = true; netz.add(m); }
    const bt = leinwand(1024, 512, (x, w, h) => { x.fillStyle = '#d75a14'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = zufall() > .5 ? '#f07a2c30' : '#8a300830'; x.beginPath(); x.arc(zufall() * w, zufall() * h, 2.4, 0, 7); x.fill(); } x.strokeStyle = '#160b05'; x.lineWidth = 9; const l = (f) => { x.beginPath(); f(); x.stroke(); }; l(() => { x.moveTo(0, h / 2); x.lineTo(w, h / 2); }); for (const u of [0, .5, 1]) l(() => { x.moveTo(u * w, 0); x.lineTo(u * w, h); }); for (const u of [.25, .75]) l(() => { x.ellipse(u * w, h / 2, w * .135, h * .29, 0, 0, 7); }); });
    kugel = new THREE.Mesh(new THREE.SphereGeometry(12.1, 40, 28), new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: .5, roughness: .62 })); kugel.castShadow = true; S.add(kugel); kugel2 = kugel.clone(); S.add(kugel2);
    kiste = new THREE.Mesh(new THREE.BoxGeometry(58, 30, 64), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .7 })); kiste.position.set(-5, 15, 0); kiste.castShadow = kiste.receiveShadow = true; S.add(kiste);
    wand = new THREE.Group(); const wp = new THREE.Mesh(new THREE.BoxGeometry(4, 390, 200), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .45, roughness: .5 })); wp.position.y = 195; wand.add(wp); const st = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 90), new THREE.MeshBasicMaterial({ color: '#f0331c', toneMapped: false })); wand.add(st); wand.userData.st = st; S.add(wand);
  }

  // Finger (zwei Glieder) und Zehen gibt es im Modell nicht als Knochen: hier werden sie aus Hand und Fuß abgeteilt
  const HANDFL = V(-.378, -.707, -.598), FEIN = {};
  function feinKnochen() {
    for (const s of ['L', 'R']) {
      const [a, b] = daten.gelenk['hand' + s].map(p => V(...p)), hd = b.clone().sub(a).normalize(), pn = V(HANDFL.x, HANDFL.y, s === 'R' ? HANDFL.z : -HANDFL.z), quer = V(0, 0, 0).crossVectors(hd, pn).normalize(), an = l => a.clone().addScaledVector(hd, l), z = daten.gelenk['fuss' + s][0], F = [['hand' + s, 'fing' + s, an(8.6), quer], ['fing' + s, 'spitz' + s, an(14).addScaledVector(pn, .8), quer], ['fuss' + s, 'zeh' + s, V(z[0] + 13, 2.8, z[2]), V(0, 0, 1)]];
      for (const [von, n, p, ax] of F) { FEIN[n] = { von, ax, ab: p.clone().sub(V(...daten.gelenk[von][0])), s }; daten.knochen.push(n); daten.gelenk[n] = [p.toArray(), p.clone().add(von[0] === 'f' && n[0] === 'z' ? V(8, 0, 0) : hd).toArray()]; }
    }
  }
  const stufe = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function feinGewichte(name, pos, bi, bw) {
    const nr = Object.fromEntries(daten.knochen.map((n, i) => [n, i])), N = pos.length / 3; if (!['haut', 'schuh', 'sohle'].includes(name)) return;
    for (const s of ['L', 'R']) {
      const h = nr['hand' + s], f = nr['fuss' + s], a = daten.gelenk['hand' + s][0], hd = V(...daten.gelenk['hand' + s][1]).sub(V(...a)).normalize(), ax = FEIN['fing' + s].ax, z = daten.gelenk['fuss' + s][0];
      for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const j = i * 4 + k; if (!bw[j]) continue; const frei = [0, 1, 2, 3].filter(q => !bw[i * 4 + q]);
        if (bi[j] === h && name === 'haut') { const r = V(pos[i * 3] - a[0], pos[i * 3 + 1] - a[1], pos[i * 3 + 2] - a[2]), l = r.dot(hd), q = r.dot(ax), dau = stufe(4.8, 5.8, q * (s === 'R' ? 1 : -1)) * (1 - stufe(13, 14, l)), w1 = stufe(7.6, 9.8, l) * (1 - dau), w2 = stufe(13, 15.2, l) * (1 - dau); if (!w1 || frei.length < 2) continue; const g = bw[j], g2 = Math.round(g * w2), g1 = Math.round(g * (w1 - w2)); bw[j] = g - g1 - g2; bi[i * 4 + frei[0]] = nr['fing' + s]; bw[i * 4 + frei[0]] = g1; bi[i * 4 + frei[1]] = nr['spitz' + s]; bw[i * 4 + frei[1]] = g2; }
        else if (bi[j] === f && name !== 'haut') { const w = stufe(10.5, 15, pos[i * 3] - z[0]); if (!w || !frei.length) continue; const g = bw[j], g1 = Math.round(g * w); bw[j] = g - g1; bi[i * 4 + frei[0]] = nr['zeh' + s]; bw[i * 4 + frei[0]] = g1; } }
    }
  }

  // ---------- Spieler ----------
  const TEAM = { weiss: ['#f6f7fa', '#12141c', '#16181f', '#f0331c'], schwarz: ['#1b1d26', '#ffffff', '#f1f2f6', '#ffc21a'], hell: ['#f6f7fa', '#12141c', '#dfe1e6', '#f0701f'], dunkel: ['#20232b', '#ffffff', '#20232b', '#f0701f'], rot: ['#c92a18', '#ffffff', '#c92a18', '#ffffff'], gelb: ['#f4bd3a', '#12141c', '#16181f', '#ffffff'] };
  function spielerBauen(name) {
    if (spieler[name]) return spieler[name]; const [tr, zahl, hose, extra] = TEAM[name], g = new THREE.Group(), K = daten.knochen.map(n => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = false; g.add(b); return b; }), inv = daten.knochen.map(n => { const p = daten.gelenk[n][0]; return new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); }), sk = new THREE.Skeleton(K, inv);
    const stoff = leinwand(1024, 1024, (x, w, h) => { for (const s of [0, 1]) { const o = s * w / 2, m = o + w / 4; x.fillStyle = tr; x.fillRect(o, 0, w / 2, h); x.textAlign = 'center'; x.fillStyle = zahl; x.font = '800 ' + (s ? 400 : 270) + 'px Mona,sans-serif'; x.save(); x.translate(m, s ? 590 : 540); x.scale(1, 1.12); x.fillText('1', 0, 0); x.restore(); if (!s) {  } } });
    const std = (f, r, e = {}) => new THREE.MeshStandardMaterial({ color: f, roughness: r, ...e });
    const mat = { haut: new THREE.MeshPhysicalMaterial({ color: '#8a5434', roughness: .56, clearcoat: .22, clearcoatRoughness: .5, sheen: .25, sheenColor: new THREE.Color('#ff9a6a'), sheenRoughness: .5 }), trikot: std('#fff', .82, { map: stoff, side: THREE.DoubleSide }), hose: std(hose, .85, { side: THREE.DoubleSide }), haar: std('#120d0b', .95), band: std(extra, .8), braue: std('#1a100b', .9), schuh: std('#f4f5f8', .5), sohle: std(extra, .55), socke: std('#f2f2f4', .95), schweiss: std(extra, .95) };
    for (const t of daten.teile) {
      let o = daten.o + t.o; const p = new Int16Array(daten.b.slice(o, o + t.v * 6)); o += t.v * 6 + (t.v * 6 % 4 ? 2 : 0); const n = new Int8Array(daten.b, o, t.v * 3); o += t.v * 3 + (-t.v * 3 & 3); const bi = new Uint8Array(daten.b.slice(o, o + t.v * 4)); o += t.v * 4; const bw = new Uint8Array(daten.b.slice(o, o + t.v * 4)); o += t.v * 4; const ix = new Uint16Array(daten.b.slice(o, o + t.t * 6));
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(p.length); p.forEach((q, i) => { pos[i] = q / 100; }); feinGewichte(t.name, pos, bi, bw); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4, true)); geo.setIndex(new THREE.BufferAttribute(ix, 1));
      if (t.name === 'trikot') { const flach = geo.toNonIndexed(); for (const q in flach.attributes) geo.setAttribute(q, flach.attributes[q]); geo.setIndex(null); const N = ix.length, uv = new Float32Array(N * 2), pos = geo.attributes.position.array, vo = j => n[ix[j] * 3]; for (let i = 0; i < N; i++) { const b3 = i - i % 3, vorn = vo(b3) + vo(b3 + 1) + vo(b3 + 2) >= 0, u = Math.max(0, Math.min(1, (vorn ? -1 : 1) * -pos[i * 3 + 2] / 46 + .5)); uv[i * 2] = (vorn ? 0 : .5) + (.004 + (vorn ? 1 - u : 1 - u) * .992) * .5; uv[i * 2 + 1] = (pos[i * 3 + 1] - 100) / 72; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      const m = new THREE.SkinnedMesh(geo, mat[t.name]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    const at = leinwand(256, 128, (x, w, h) => { x.fillStyle = '#efeae4'; x.fillRect(0, 0, w, h); const c = w / 2; x.fillStyle = '#24140b'; x.beginPath(); x.ellipse(c, h / 2, 17, 17, 0, 0, 7); x.fill(); x.fillStyle = '#050303'; x.beginPath(); x.ellipse(c, h / 2, 8, 8, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(c + 5, h / 2 - 6, 3, 0, 7); x.fill(); }), kb = K[daten.knochen.indexOf('kopf')], ko = daten.gelenk.kopf[0];
    for (const a of daten.augen) { const m = new THREE.Mesh(new THREE.SphereGeometry(a[3] * .985, 24, 16), std('#fff', .2, { map: at })); m.position.set(a[0] - ko[0], a[1] - ko[1], a[2] - ko[2]); kb.add(m); }
    const sp = { g, K, sk, ruhe: {} }; const quer = V(0, 0, 1); daten.knochen.forEach(n => { const [a, b] = daten.gelenk[n]; sp.ruhe[n] = { p: V(...a), l: V(...b).distanceTo(V(...a)), r: rahmen(V(...b).sub(V(...a)), quer) }; }); sp.nr = Object.fromEntries(daten.knochen.map((n, i) => [n, i])); sp.fest = {}; sp.fest2 = {}; sp.quer = {}; const vek = n => V(...daten.gelenk[n][1]).sub(V(...daten.gelenk[n][0]));
    for (const z of ['L', 'R']) { const h = V(0, 0, 0).crossVectors(vek('oarm' + z), vek('uarm' + z)).normalize(), pn = V(HANDFL.x, HANDFL.y, z === 'R' ? HANDFL.z : -HANDFL.z), inv = (n, q) => rahmen(vek(n), q).transpose(); sp.fest['oarm' + z] = inv('oarm' + z, h); sp.fest['uarm' + z] = inv('uarm' + z, h); sp.fest['hand' + z] = inv('hand' + z, pn); sp.quer['uarm' + z] = pn.clone().addScaledVector(vek('uarm' + z).normalize(), -pn.dot(vek('uarm' + z).normalize())).normalize(); sp.fest2['uarm' + z] = inv('uarm' + z, sp.quer['uarm' + z]); for (const n of ['obein', 'ubein', 'fuss']) sp.fest[n + z] = inv(n + z, quer); }
    S.add(g); return spieler[name] = sp;
  }
  function rahmen(d, q) { const a = d.clone().normalize(), s = q.clone().addScaledVector(a, -q.dot(a)).normalize(), c = new THREE.Vector3().crossVectors(a, s); return new THREE.Matrix4().makeBasis(a, s, c); }
  // Gerechnete Bewegung: alle Knochen liegen genau fest (33 bis 40: Becken, Brustkorb, Kopf und Handflächen)
  const ds = Array.from({ length: 24 }, () => V(0, 0, 0)), mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
  function genau(sp, o, dx) {
    const P = (k, n) => ds[n].set(o[k][0] + dx, o[k][1], o[k][2]), R0 = sp.ruhe, G = daten.gelenk, lege = (n, ort, m) => { m.setPosition(ort); const b = sp.K[sp.nr[n]]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; }, voll = (m, f, h) => { const r = ds[20].crossVectors(f, h).normalize(); ds[21].crossVectors(h, r).normalize(); return m.makeBasis(ds[21], ds[22].copy(h).normalize(), r); };
    // Knochen mit Richtung d und Scharnier q; Ruhelage: Richtung und Scharnier r0
    const dreh = (n, d, q) => mA.copy(rahmen(d, q)).multiply(sp.fest[n]), H = P(23, 0).add(P(24, 1)).multiplyScalar(.5), qH = V(o[24][0] - o[23][0], o[24][1] - o[23][1], o[24][2] - o[23][2]).normalize(), oben = P(33, 1).sub(H).normalize(), T = P(34, 2), oB = P(35, 3).sub(T).normalize(), qB = P(36, 4).sub(T).normalize(), vB = ds[5].crossVectors(oB, qB), vH = ds[6].crossVectors(oben, qH);
    lege('becken', H, voll(mA, vH, oben)); const bau = ds[7].set(...G.bauch[0]).sub(R0.becken.p).applyMatrix4(mA); lege('bauch', bau, voll(mA, ds[8].copy(vH).add(vB), ds[9].copy(oben).add(oB))); lege('brust', T, voll(mA, vB, oB));
    const ko = ds[7].set(...G.kopf[0]).sub(R0.brust.p).applyMatrix4(mA), kO = P(37, 8).sub(ko).normalize(), kV = P(38, 9).sub(ko).normalize(); lege('kopf', ko, voll(mA, kV, kO));
    for (const [s, a] of [['L', 0], ['R', 1]]) {
      const sh = V(o[11 + a][0] + dx, o[11 + a][1], o[11 + a][2]), el = V(o[13 + a][0] + dx, o[13 + a][1], o[13 + a][2]), wr = V(o[15 + a][0] + dx, o[15 + a][1], o[15 + a][2]), d1 = el.clone().sub(sh), d2 = wr.clone().sub(el), h = V(0, 0, 0).crossVectors(d1, d2).normalize(), hd = P(19 + a, 10).sub(wr).clone(), pn = P(39 + a, 11).sub(wr).clone();
      lege('oarm' + s, sh, dreh('oarm' + s, d1, h));
      // Unterarm dreht zur Hälfte mit der Hand
      const m1 = rahmen(d2, h).multiply(sp.fest['uarm' + s]), m2 = rahmen(hd, pn).multiply(sp.fest['hand' + s]), u = d2.clone().normalize(), q1 = V(0, 0, 0), q2 = V(0, 0, 0), qr = sp.quer['uarm' + s]; q1.copy(qr).transformDirection(m1); q2.copy(qr).transformDirection(m2); q2.addScaledVector(u, -q2.dot(u)); if (q2.lengthSq() < .05) q2.copy(q1); else q2.normalize(); if (q1.dot(q2) < -.3) q2.addScaledVector(q1, .8 + -q1.dot(q2)); q1.lerp(q2, .55);
      lege('uarm' + s, el, mA.copy(rahmen(d2, q1)).multiply(sp.fest2['uarm' + s])); lege('hand' + s, wr, m2);
      const hu = V(o[23 + a][0] + dx, o[23 + a][1], o[23 + a][2]), kn = V(o[25 + a][0] + dx, o[25 + a][1], o[25 + a][2]), an = V(o[27 + a][0] + dx, o[27 + a][1], o[27 + a][2]), b1 = kn.clone().sub(hu), b2 = an.clone().sub(kn), g = V(0, 0, 0).crossVectors(b2, b1), beug = Math.min(1, Math.max(0, (g.length() / (b1.length() * b2.length()) - .15) / .35)), f = V(o[31 + a][0] - o[29 + a][0], o[31 + a][1] - o[29 + a][1], o[31 + a][2] - o[29 + a][2]), qF = V(-f.z, 0, f.x).normalize(), qK = qH.clone().lerp(qF, .35).lerp(g.normalize(), beug * .8);
      lege('obein' + s, hu, dreh('obein' + s, b1, qK.clone().lerp(qH, .25))); lege('ubein' + s, kn, dreh('ubein' + s, b2, qK.lerp(qF, .3))); lege('fuss' + s, an, dreh('fuss' + s, f, qF));
    }
    fertigStellen(sp, [39, 40].map(k => Math.max(0, Math.min(1, (10 - Math.hypot(o[k][0] - o[k - 24][0], o[k][1] - o[k - 24][1], o[k][2] - o[k - 24][2])) / 5)) * .42 + .33)); // Länge der Handnormalen: 10 = am Ball, 5 = locker
  }
  function fertigStellen(sp, krumm = [.55, .55]) {
    for (const n in FEIN) { const f = FEIN[n], v = sp.K[sp.nr[f.von]].matrix, b = sp.K[sp.nr[n]]; let w; // Finger krümmen sich ohne Ball, Zehen bleiben am Boden
      if (n[0] === 'z') { const j = ds[12].copy(f.ab).applyMatrix4(v), p = Math.asin(Math.max(-1, Math.min(1, ds[13].set(1, 0, 0).transformDirection(v).y))); w = Math.max(0, Math.min(1.1, Math.asin(Math.max(-1, Math.min(1, (2.7 - j.y) / 11))) - p)); } else w = krumm[f.s === 'R' ? 1 : 0] * (n[0] === 'f' ? .8 : 1.15) * (f.s === 'R' ? 1 : 1);
      b.matrix.copy(v).multiply(mB.makeTranslation(f.ab.x, f.ab.y, f.ab.z)).multiply(mB.makeRotationAxis(f.ax, w)); b.matrixWorldNeedsUpdate = true; }
     sp.g.updateMatrixWorld(true); for (const b of sp.K) { b.matrixWorld.copy(b.matrix); b.children.forEach(c => c.updateMatrixWorld(true)); } sp.sk.update(); }
  // Gelenkpunkte auf das Skelett übertragen
  function stellen(sp, o, dx) {
    if (o[40]) return genau(sp, o, dx);
    const p = k => V(o[k][0] + dx, o[k][1], o[k][2] || 0), i = n => daten.knochen.indexOf(n), S0 = p(11).add(p(12)).multiplyScalar(.5), H0 = p(23).add(p(24)).multiplyScalar(.5), hoch = S0.clone().sub(H0), qS = p(12).sub(p(11)), qH = p(24).sub(p(23)); if (qS.length() < 3) qS.set(0, 0, 1); if (qH.length() < 3) qH.copy(qS); qS.y *= .3;
    // Schulterheben gehört zum Arm, nicht zum Rumpf
    const ruhe = sp.ruhe, rumpfL = ruhe.becken.l; const setz = (n, ort, d, q, streck = 1, dick = 1) => { const m = rahmen(d, q), inv = ruhe[n].r.clone().transpose(), e = new THREE.Matrix4().makeScale(streck, dick, dick); m.multiply(e).multiply(inv); m.setPosition(ort); const b = sp.K[i(n)]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; return m; }, mit = (m, von, n) => V(...daten.gelenk[n][0]).sub(ruhe[von].p).applyMatrix4(m);
    const lot = V(0, 1, 0), dR = hoch.clone().normalize(), dB = dR.clone().multiplyScalar(.72).addScaledVector(lot, .28).normalize(), qM = qS.clone().normalize().add(qH.clone().normalize()).multiplyScalar(.5), versatz = v => v;
    const hBasis = ruhe.becken.r, dBecken = V(...daten.gelenk.becken[1]).sub(ruhe.becken.p).normalize(); void hBasis; void dBecken; void versatz;
    const mb = setz('becken', H0, dB, qH), pB = mit(mb, 'becken', 'bauch'), ma = setz('bauch', pB, dR.clone().lerp(dB, .4), qM), pT = mit(ma, 'bauch', 'brust'), mt = setz('brust', pT, dR, qS), pK = mit(mt, 'brust', 'kopf');
    const blick = dR.clone().multiplyScalar(.45).addScaledVector(lot, .55).normalize(); const nach = V(qS.z, 0, -qS.x).normalize(); const heben = Math.max(-.1, Math.min(.3, o._blick ?? .08)); blick.addScaledVector(nach, -heben).normalize(); setz('kopf', pK, blick, qS);
    for (const [s, a] of [['L', 0], ['R', 1]]) {
      const sh = p(11 + a), el = p(13 + a), wr = p(15 + a), ha = p(19 + a), hf = p(23 + a), kn = p(25 + a), an = p(27 + a), fe = p(29 + a), ze = p(31 + a);
      // Schulter sitzt am Brustkorb; hebt sich der Arm, wandert sie mit nach oben
      const sR = mit(mt, 'brust', 'oarm' + s), rauf = Math.max(0, Math.min(9, (el.y - sh.y) * .28)); sR.y += rauf; const d1 = el.clone().sub(sh), ziel = wr.clone(), L1 = ruhe['oarm' + s].l, L2 = ruhe['uarm' + s].l;
      // Ellenbogen so legen, dass die Hand wirklich am Zielpunkt ist
      const w = ziel.clone().sub(sR), D = Math.min(w.length(), (L1 + L2) * 1.06), wd = w.clone().normalize(); let beuge = el.clone().sub(sR); beuge.addScaledVector(wd, -beuge.dot(wd)); if (beuge.length() < .5) beuge = V(-.3, -1, 0).addScaledVector(wd, .3); beuge.normalize(); const k1 = Math.min(1.1, Math.max(1, D / (L1 + L2))), a1 = L1 * k1, a2 = L2 * k1, c = Math.max(-1, Math.min(1, (a1 * a1 + D * D - a2 * a2) / (2 * a1 * D))), e2 = sR.clone().addScaledVector(wd, a1 * c).addScaledVector(beuge, a1 * Math.sqrt(1 - c * c)), w2 = sR.clone().addScaledVector(wd, D); void d1;
      setz('oarm' + s, sR, e2.clone().sub(sR), qS, k1); setz('uarm' + s, e2, w2.clone().sub(e2), qS, k1); const hd = ha.clone().sub(wr).lengthSq() < 1 ? w2.clone().sub(e2) : ha.clone().sub(wr), innen = V(0, 0, 0).crossVectors(e2.clone().sub(sR), w2.clone().sub(e2)); if (innen.lengthSq() < 60) innen.copy(qS); innen.normalize().multiplyScalar(s === 'R' ? -1 : 1); { const d = hd.clone().normalize(); innen.addScaledVector(d, -innen.dot(d)).normalize(); innen.multiplyScalar(.85).addScaledVector(V(0, 0, 0).crossVectors(d, innen), s === 'R' ? -.5 : .5); const m = rahmen(hd, innen).multiply(sp.fest['hand' + s]); m.setPosition(w2); const b = sp.K[i('hand' + s)]; b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; }
      const hR = mit(mb, 'becken', 'obein' + s), B1 = ruhe['obein' + s].l, B2 = ruhe['ubein' + s].l, bw = an.clone().sub(hR), BD = bw.length(), bd = bw.clone().normalize(); let bb = kn.clone().sub(hR); bb.addScaledVector(bd, -bb.dot(bd)); if (bb.length() < .5) bb = V(qH.z, 0, -qH.x); bb.normalize(); const kk = Math.min(1.12, Math.max(.94, BD / (B1 + B2) > 1 ? BD / (B1 + B2) : 1)), b1 = B1 * kk, b2 = B2 * kk, cc = Math.max(-1, Math.min(1, (b1 * b1 + BD * BD - b2 * b2) / (2 * b1 * BD))), k2 = hR.clone().addScaledVector(bd, b1 * cc).addScaledVector(bb, b1 * Math.sqrt(1 - cc * cc));
      setz('obein' + s, hR, k2.clone().sub(hR), qH, kk); setz('ubein' + s, k2, an.clone().sub(k2), qH, kk); const f = ze.clone().sub(fe); if (f.lengthSq() < 9) f.set(1, 0, 0); setz('fuss' + s, an, f, qH);
    }
    fertigStellen(sp);
  }

  // Eine Ansicht zeichnen. Die Kamera entspricht genau der Projektion der 2D-Ebene darüber.
  function zeichnen(x, w, h, d, a) {
    if (!bereit) return false; const { k, mitte, phi = 0, bodenY = h - 42, auge = 70, dist = 700, mz = 0, neig = 0, F = k * dist, hz = bodenY - auge * k } = a;
    R.setPixelRatio(1); const W = Math.round(w * d), H = Math.round(h * d), c = R.domElement; if (c.width !== W || c.height !== H) R.setSize(W, H, false);
    const n = 40, f = 60000, s = n / F; cam.position.set(mitte - Math.sin(phi) * dist, auge, mz + Math.cos(phi) * dist); cam.lookAt(mitte, auge + Math.tan(neig) * dist, mz); cam.projectionMatrix.makePerspective(-w / 2 * s, w / 2 * s, hz * s, (hz - h) * s, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
    const ring = a.rim ?? mitte + 9000; korb.visible = a.rim != null; korb.position.x = ring; reif.rotation.z = (a.zug || 0) * .045; netz.scale.set(1 + (a.wackel || 0) * .25, 1 - (a.wackel || 0) * .22, 1 + (a.wackel || 0) * .25); linien.position.x = a.rim ?? mitte + 330; linien.visible = grund.visible = boden.visible = a.grund !== false; boden.position.x = mitte; grund.position.x = mitte; grund.material.color.set(a.boden || '#181818'); korb.userData.weiss.color.set(a.brett || '#ffffff'); korb.userData.garn.color.set(a.brett || '#f4f4f4');
    schluessel.position.set(mitte - 220, 760, 430); schluessel.target.position.set(mitte, 120, 0); schluessel.target.updateMatrixWorld();
    kugel.visible = !!a.ball; if (a.ball) { kugel.position.set(...a.ball); kugel.rotation.set(.5, .3, -(a.dreh || 0)); } kugel2.visible = !!a.ball2; if (a.ball2) { kugel2.position.set(...a.ball2); kugel2.rotation.copy(kugel.rotation); }
    kiste.visible = !!a.kiste; wand.visible = !!a.marke; if (a.marke) { wand.position.x = a.marke[0]; wand.userData.st.position.set(-1, a.marke[1], 0); }
    for (const q in spieler) spieler[q].g.visible = false; for (const q of a.figuren) { const sp = spielerBauen(q.team); sp.g.visible = true; stellen(sp, q.o, q.dx || 0); }
    R.render(S, cam); x.clearRect(0, 0, w, h); x.globalAlpha = a.deckung ?? 1; x.drawImage(c, 0, 0, w, h); x.globalAlpha = 1; return true;
  }
  root.Szene = { laden, zeichnen, get bereit() { return bereit; } };
})(window);
