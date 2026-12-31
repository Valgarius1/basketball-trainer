// Echte 3D-Szene: Halle, Korb, Ball und Spieler. Maße in cm, x = zum Korb, y = hoch, z = zur Kamera.
(function (root) {
  let bereit = false, R, S, cam, daten, korb, netz, kugel, boden, kiste, wand, schluessel, spieler = {}, wartet = null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), leinwand = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let saat = 11; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;

  async function laden() {
    if (bereit) return true; if (wartet) return wartet;
    return wartet = (async () => {
      const b = await (await fetch('spieler.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true); daten = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); daten.b = b; daten.o = 4 + n;
      R = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
      S = new THREE.Scene(); S.background = new THREE.Color('#07080d'); S.fog = new THREE.Fog('#0a0b12', 1500, 3600); cam = new THREE.Camera();
      halle(); licht(); korbBauen(); bereit = true; return true;
    })().catch(e => { console.warn('3D aus:', e); wartet = null; return false; });
  }
  function licht() {
    // Spiegelungen aus einer kleinen Lichtkammer
    const k = new THREE.Scene(), p = (w, h, x, y, z, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: f, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); k.add(m); };
    k.background = new THREE.Color('#14151c'); for (const x of [-6, -2, 2, 6]) p(2.4, 1.2, x, 7, 1.5, new THREE.Color(9, 9, 9.6)); p(3, 5, -8, 2, -5, new THREE.Color(.6, .9, 2.4)); p(3, 5, 8, 2, -5, new THREE.Color(2.6, 1.1, .4)); p(12, 12, 0, -5, 0, new THREE.Color(.34, .2, .1)); p(6, 4, 0, 3, 9, new THREE.Color(1.1, 1.1, 1.2));
    const g = new THREE.PMREMGenerator(R); S.environment = g.fromScene(k, .03).texture; S.environmentIntensity = .62; g.dispose();
    S.add(new THREE.HemisphereLight('#cfd8ff', '#8a5228', .55));
    schluessel = new THREE.DirectionalLight('#fff3e2', 2.7); schluessel.castShadow = true; schluessel.shadow.mapSize.set(2048, 2048); const c = schluessel.shadow.camera; c.left = -330; c.right = 330; c.top = 430; c.bottom = -120; c.near = 50; c.far = 1500; schluessel.shadow.bias = -.0006; schluessel.shadow.normalBias = 1.2; schluessel.shadow.radius = 5; S.add(schluessel, schluessel.target);
    const r = new THREE.DirectionalLight('#7fa2ff', 1.7); r.position.set(-500, 420, -700); S.add(r); const r2 = new THREE.DirectionalLight('#ff9b5a', 1.1); r2.position.set(700, 260, -500); S.add(r2);
  }
  function halle() {
    const X = 2400, Z = 1500; // cm
    const t = leinwand(2048, 1280, (x, w, h) => {
      const sx = w / X, sz = h / Z; for (let i = 0; i < Z / 7; i++) for (let q = -zufall() * 200; q < X; q += 150 + zufall() * 110) { const l = 50 + zufall() * 11; x.fillStyle = `hsl(${27 + zufall() * 5} ${50 + zufall() * 9}% ${l}%)`; x.fillRect(q * sx, i * 7 * sz, 260 * sx, 7 * sz + .6); x.fillStyle = '#00000022'; x.fillRect(q * sx, i * 7 * sz, 1, 7 * sz); }
      const u = a => a * sx + w * .7, v = a => a * sz + h / 2; // Ring liegt bei u(0), v(0)
      x.fillStyle = '#17213ad0'; x.fillRect(u(-422), v(-245), 582 * sx, 490 * sz); x.strokeStyle = '#fff'; x.lineWidth = 5.4 * sx; x.strokeRect(u(-422), v(-245), 582 * sx, 490 * sz); x.strokeRect(u(-1240), v(-700), 1400 * sx, 1400 * sz);
      const bg = (r, a, b, d) => { x.beginPath(); x.ellipse(u(d || 0), v(0), r * sx, r * sz, 0, a, b); x.stroke(); }; bg(125, Math.PI / 2, Math.PI * 1.5); bg(180, 0, 7, -422); bg(675, Math.PI * .5, Math.PI * 1.5);
    });
    boden = new THREE.Mesh(new THREE.PlaneGeometry(X, Z), new THREE.MeshLambertMaterial({ map: t })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; S.add(boden);
    const aussen = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: '#0d0e14', roughness: .8 })); aussen.rotation.x = -Math.PI / 2; aussen.position.y = -1; S.add(aussen);
    // Tribüne mit Zuschauern
    const pub = leinwand(1024, 256, (x, w, h) => { x.scale(.5, .5); w *= 2; h *= 2;
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05060a'); g.addColorStop(1, '#171923'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let r = 0; r < 13; r++) { const y = 150 + r * 28; x.fillStyle = '#0a0b10'; x.fillRect(0, y + 17, w, 9); for (let i = 0; i < w / 15; i++) { if (zufall() < .12) continue; const px = i * 15 + zufall() * 6, l = .3 + r * .045, f = zufall(); x.globalAlpha = l; x.fillStyle = f > .8 ? '#d2571a' : f > .62 ? '#c9ccd8' : f > .35 ? '#3c4258' : '#262a38'; x.beginPath(); x.ellipse(px, y + 14, 7, 9, 0, 0, 7); x.fill(); x.fillStyle = f > .5 ? '#8a5d42' : '#b98a68'; x.beginPath(); x.arc(px, y + 2, 4, 0, 7); x.fill(); } } x.globalAlpha = 1;
      for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,255,${.2 + zufall() * .6})`; x.beginPath(); x.arc(zufall() * w, 170 + zufall() * 300, 1.4, 0, 7); x.fill(); }
    }); pub.wrapS = THREE.RepeatWrapping; pub.repeat.x = 4;
    const rund = new THREE.Mesh(new THREE.CylinderGeometry(2050, 1500, 900, 64, 1, true), new THREE.MeshBasicMaterial({ map: pub, side: THREE.BackSide, fog: false, color: '#62626e' })); rund.position.y = 520; S.add(rund); S.userData.rund = rund;
    const led = leinwand(2048, 64, (x, w, h) => { x.fillStyle = '#0b0c11'; x.fillRect(0, 0, w, h); x.font = '800 40px sans-serif'; x.fillStyle = '#ff6a13'; for (let i = 0; i < 4; i++) x.fillText('BASKETBALL TRAINER   •', i * 512 + 10, 46); }); led.wrapS = THREE.RepeatWrapping; led.repeat.x = 5;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1495, 1495, 80, 64, 1, true), new THREE.MeshBasicMaterial({ map: led, side: THREE.BackSide, fog: false, color: '#c0c0c0' })); band.position.y = 40; led.repeat.x = -5; pub.repeat.x = -4; S.add(band); rund.add(band); band.position.y = 40 - 520;
    // Scheinwerfer mit Schein
    const glut = leinwand(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.16, '#dfe7ffcc'); g.addColorStop(.5, '#8fa6ff22'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
    S.userData.lampen = []; for (let i = -3; i <= 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glut, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: .8 })); s.scale.set(300, 300, 1); S.add(s); S.userData.lampen.push(s); }
  }
  function korbBauen() {
    korb = new THREE.Group(); S.add(korb); const M = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; korb.add(q); return q; }, stahl = new THREE.MeshStandardMaterial({ color: '#23252e', roughness: .45, metalness: .6 }), orange = new THREE.MeshStandardMaterial({ color: '#ff5a08', roughness: .35, metalness: .35 }), weiss = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5 });
    const ring = M(new THREE.TorusGeometry(23.4, 1.05, 14, 64), orange, 0, 305, 0); ring.rotation.x = Math.PI / 2; M(new THREE.BoxGeometry(15, 4, 12), orange, 31, 304, 0); M(new THREE.BoxGeometry(3, 16, 14), orange, 38, 301, 0);
    const glas = new THREE.Mesh(new THREE.BoxGeometry(2, 105, 180), new THREE.MeshPhysicalMaterial({ color: '#b9d2ff', transparent: true, opacity: .16, roughness: .06, metalness: 0, clearcoat: 1 })); glas.position.set(40.5, 342.5, 0); korb.add(glas);
    for (const [y, z, a, b] of [[395, 0, 5, 184], [290, 0, 7, 184], [342, 91, 109, 5], [342, -91, 109, 5]]) M(new THREE.BoxGeometry(4.5, a, b), y === 290 ? orange : weiss, 40.5, y, z);
    for (const [y, z, a, b] of [[350, 0, 3.4, 62], [305, 0, 3.4, 62], [327.5, 29.5, 45, 3.4], [327.5, -29.5, 45, 3.4]]) M(new THREE.BoxGeometry(2.6, a, b), weiss, 39.6, y, z);
    const arm = M(new THREE.BoxGeometry(150, 14, 14), stahl, 118, 330, 0); arm.rotation.z = .1; M(new THREE.BoxGeometry(24, 345, 24), stahl, 196, 172, 0); M(new THREE.BoxGeometry(26, 180, 30), new THREE.MeshStandardMaterial({ color: '#d9500c', roughness: .8 }), 183, 95, 0); M(new THREE.BoxGeometry(110, 22, 90), stahl, 225, 11, 0);
    netz = new THREE.Group(); netz.position.y = 304; korb.add(netz); const garn = new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: .9 }), N = 12, r = [22.6, 19.5, 16.3, 13.8, 12.6];
    for (let i = 0; i < N; i++) for (const d of [.5, -.5]) { const p = r.map((q, k) => { const w = (i + d * k) / N * 2 * Math.PI; return V(Math.cos(w) * q, -k * 10.5, Math.sin(w) * q); }), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 8, .5, 4), garn); m.castShadow = true; netz.add(m); }
    const bt = leinwand(1024, 512, (x, w, h) => { x.fillStyle = '#d75a14'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = zufall() > .5 ? '#f07a2c30' : '#8a300830'; x.beginPath(); x.arc(zufall() * w, zufall() * h, 2.4, 0, 7); x.fill(); } x.strokeStyle = '#160b05'; x.lineWidth = 9; const l = (f) => { x.beginPath(); f(); x.stroke(); }; l(() => { x.moveTo(0, h / 2); x.lineTo(w, h / 2); }); for (const u of [0, .5, 1]) l(() => { x.moveTo(u * w, 0); x.lineTo(u * w, h); }); for (const u of [.25, .75]) l(() => { x.ellipse(u * w, h / 2, w * .135, h * .29, 0, 0, 7); }); });
    kugel = new THREE.Mesh(new THREE.SphereGeometry(12.1, 40, 28), new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: .5, roughness: .62 })); kugel.castShadow = true; S.add(kugel);
    kiste = new THREE.Mesh(new THREE.BoxGeometry(58, 30, 64), new THREE.MeshStandardMaterial({ color: '#2e3140', roughness: .7 })); kiste.position.set(-5, 15, 0); kiste.castShadow = kiste.receiveShadow = true; S.add(kiste);
    wand = new THREE.Group(); const wp = new THREE.Mesh(new THREE.BoxGeometry(4, 390, 200), new THREE.MeshStandardMaterial({ color: '#8f97b8', transparent: true, opacity: .32, roughness: .5 })); wp.position.y = 195; wand.add(wp); const st = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 90), new THREE.MeshBasicMaterial({ color: '#4be07a' })); wand.add(st); wand.userData.st = st; S.add(wand);
  }

  // ---------- Spieler ----------
  const TEAM = { orange: ['#e8530a', '#ffffff', '#16171d'], weiss: ['#eceef3', '#e8530a', '#e6e8ee'], blau: ['#1746d1', '#ffffff', '#16171d'] };
  function spielerBauen(name) {
    if (spieler[name]) return spieler[name]; const [tr, zahl, hose] = TEAM[name], g = new THREE.Group(), K = daten.knochen.map(n => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = false; g.add(b); return b; }), inv = daten.knochen.map(n => { const p = daten.gelenk[n][0]; return new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); }), sk = new THREE.Skeleton(K, inv);
    const stoff = leinwand(1024, 1024, (x, w, h) => { for (const s of [0, 1]) { const o = s * w / 2, m = o + w / 4; x.fillStyle = tr; x.fillRect(o, 0, w / 2, h); x.textAlign = 'center'; x.fillStyle = zahl; x.font = '800 ' + (s ? 330 : 210) + 'px "Arial Narrow",Impact,sans-serif'; x.save(); x.translate(m, s ? 560 : 500); x.scale(1, 1.25); x.fillText('1', 0, 0); x.restore(); if (!s) { x.font = '800 62px "Arial Narrow",sans-serif'; x.fillText('TRAINER', m, 285); } } });
    const std = (f, r, e = {}) => new THREE.MeshStandardMaterial({ color: f, roughness: r, ...e });
    const mat = { haut: new THREE.MeshPhysicalMaterial({ color: '#8a5434', roughness: .56, clearcoat: .22, clearcoatRoughness: .5, sheen: .25, sheenColor: new THREE.Color('#ff9a6a'), sheenRoughness: .5 }), trikot: std('#fff', .82, { map: stoff, side: THREE.DoubleSide }), hose: std(hose, .85, { side: THREE.DoubleSide }), haar: std('#120d0b', .95), band: std(tr, .8), braue: std('#1a100b', .9), schuh: std('#f4f5f8', .5), sohle: std(tr === '#eceef3' ? '#e8530a' : tr, .55), socke: std('#f2f2f4', .95), schweiss: std(tr === '#eceef3' ? '#e8530a' : '#fff', .95) };
    for (const t of daten.teile) {
      let o = daten.o + t.o; const p = new Int16Array(daten.b.slice(o, o + t.v * 6)); o += t.v * 6 + (t.v * 6 % 4 ? 2 : 0); const n = new Int8Array(daten.b, o, t.v * 3); o += t.v * 3 + (-t.v * 3 & 3); const bi = new Uint8Array(daten.b, o, t.v * 4); o += t.v * 4; const bw = new Uint8Array(daten.b, o, t.v * 4); o += t.v * 4; const ix = new Uint16Array(daten.b.slice(o, o + t.t * 6));
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(p.length); p.forEach((q, i) => { pos[i] = q / 100; }); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4, true)); geo.setIndex(new THREE.BufferAttribute(ix, 1));
      if (t.name === 'trikot') { const flach = geo.toNonIndexed(); for (const q in flach.attributes) geo.setAttribute(q, flach.attributes[q]); geo.setIndex(null); const N = ix.length, uv = new Float32Array(N * 2), pos = geo.attributes.position.array, vo = j => n[ix[j] * 3]; for (let i = 0; i < N; i++) { const b3 = i - i % 3, vorn = vo(b3) + vo(b3 + 1) + vo(b3 + 2) >= 0, u = Math.max(0, Math.min(1, (vorn ? -1 : 1) * -pos[i * 3 + 2] / 46 + .5)); uv[i * 2] = (vorn ? 0 : .5) + (.004 + (vorn ? 1 - u : 1 - u) * .992) * .5; uv[i * 2 + 1] = (pos[i * 3 + 1] - 100) / 72; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      const m = new THREE.SkinnedMesh(geo, mat[t.name]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    const at = leinwand(256, 128, (x, w, h) => { x.fillStyle = '#efeae4'; x.fillRect(0, 0, w, h); const c = w / 2; x.fillStyle = '#24140b'; x.beginPath(); x.ellipse(c, h / 2, 17, 17, 0, 0, 7); x.fill(); x.fillStyle = '#050303'; x.beginPath(); x.ellipse(c, h / 2, 8, 8, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(c + 5, h / 2 - 6, 3, 0, 7); x.fill(); }), kb = K[daten.knochen.indexOf('kopf')], ko = daten.gelenk.kopf[0];
    for (const a of daten.augen) { const m = new THREE.Mesh(new THREE.SphereGeometry(a[3] * .985, 24, 16), std('#fff', .2, { map: at })); m.position.set(a[0] - ko[0], a[1] - ko[1], a[2] - ko[2]); kb.add(m); }
    const sp = { g, K, sk, ruhe: {} }; const quer = V(0, 0, 1); daten.knochen.forEach(n => { const [a, b] = daten.gelenk[n]; sp.ruhe[n] = { p: V(...a), l: V(...b).distanceTo(V(...a)), r: rahmen(V(...b).sub(V(...a)), quer) }; }); S.add(g); return spieler[name] = sp;
  }
  function rahmen(d, q) { const a = d.clone().normalize(), s = q.clone().addScaledVector(a, -q.dot(a)).normalize(), c = new THREE.Vector3().crossVectors(a, s); return new THREE.Matrix4().makeBasis(a, s, c); }
  // Gelenkpunkte auf das Skelett übertragen
  function stellen(sp, o, dx) {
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
      setz('oarm' + s, sR, e2.clone().sub(sR), qS, k1); setz('uarm' + s, e2, w2.clone().sub(e2), qS, k1); setz('hand' + s, w2, ha.clone().sub(wr).lengthSq() < 1 ? w2.clone().sub(e2) : ha.clone().sub(wr), qS);
      const hR = mit(mb, 'becken', 'obein' + s), B1 = ruhe['obein' + s].l, B2 = ruhe['ubein' + s].l, bw = an.clone().sub(hR), BD = bw.length(), bd = bw.clone().normalize(); let bb = kn.clone().sub(hR); bb.addScaledVector(bd, -bb.dot(bd)); if (bb.length() < .5) bb = V(qH.z, 0, -qH.x); bb.normalize(); const kk = Math.min(1.12, Math.max(.94, BD / (B1 + B2) > 1 ? BD / (B1 + B2) : 1)), b1 = B1 * kk, b2 = B2 * kk, cc = Math.max(-1, Math.min(1, (b1 * b1 + BD * BD - b2 * b2) / (2 * b1 * BD))), k2 = hR.clone().addScaledVector(bd, b1 * cc).addScaledVector(bb, b1 * Math.sqrt(1 - cc * cc));
      setz('obein' + s, hR, k2.clone().sub(hR), qH, kk); setz('ubein' + s, k2, an.clone().sub(k2), qH, kk); const f = ze.clone().sub(fe); if (f.lengthSq() < 9) f.set(1, 0, 0); setz('fuss' + s, an, f, qH);
    }
    sp.g.updateMatrixWorld(true); for (const b of sp.K) { b.matrixWorld.copy(b.matrix); b.children.forEach(c => c.updateMatrixWorld(true)); } sp.sk.update();
  }

  // Eine Ansicht zeichnen. Die Kamera entspricht genau der Projektion der 2D-Ebene darüber.
  function zeichnen(x, w, h, d, a) {
    if (!bereit) return false; const { k, mitte, phi = 0, bodenY = h - 42, auge = 150, dist = 700 } = a;
    R.setPixelRatio(1); const W = Math.round(w * d), H = Math.round(h * d), c = R.domElement; if (c.width !== W || c.height !== H) R.setSize(W, H, false);
    const n = 40, f = 5200, s = n / dist, hz = bodenY - auge * k; cam.position.set(mitte - Math.sin(phi) * dist, auge, Math.cos(phi) * dist); cam.lookAt(mitte, auge, 0); cam.projectionMatrix.makePerspective(-(w / 2) / k * s, (w / 2) / k * s, hz / k * s, -(h - hz) / k * s, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
    const ring = a.rim ?? mitte + 9000; korb.visible = a.rim != null; korb.position.x = ring; netz.scale.set(1 + (a.wackel || 0) * .25, 1 - (a.wackel || 0) * .22, 1 + (a.wackel || 0) * .25); boden.position.x = (a.rim ?? mitte + 330) - 2400 * .2; S.userData.rund.position.x = mitte;
    S.userData.lampen.forEach((l, i) => { const v = (i - 3) * 260; l.position.set(mitte + Math.sin(phi) * 1200 + Math.cos(phi) * v, 760, -Math.cos(phi) * 1200 + Math.sin(phi) * v); });
    schluessel.position.set(mitte - 220, 760, 430); schluessel.target.position.set(mitte, 120, 0); schluessel.target.updateMatrixWorld();
    kugel.visible = !!a.ball; if (a.ball) { kugel.position.set(...a.ball); kugel.rotation.set(.5, .3, -(a.dreh || 0)); }
    kiste.visible = !!a.kiste; wand.visible = !!a.marke; if (a.marke) { wand.position.x = a.marke[0]; wand.userData.st.position.set(-1, a.marke[1], 0); }
    for (const q in spieler) spieler[q].g.visible = false; for (const q of a.figuren) { const sp = spielerBauen(q.team); sp.g.visible = true; stellen(sp, q.o, q.dx || 0); }
    R.render(S, cam); x.drawImage(c, 0, 0, w, h); return true;
  }
  root.Szene = { laden, zeichnen, get bereit() { return bereit; } };
})(window);
