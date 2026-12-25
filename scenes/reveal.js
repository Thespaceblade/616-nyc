// 616 NYC | Identity revealed (Spider-Man: Far From Home, mid-credits; summer 2024 in story). Dusk on 8th Avenue at
// West 33rd Street, by Madison Square Garden and the 34th St-Penn Station subway entrance. Spider-Man, in the red-and-black
// suit he built on Stark's jet, swings MJ down the avenue and sets her down on the corner; he hops up onto the lamp post
// as the Garden's big screen cuts from a breaking-news bulletin to the tabloid website's video, the doctored footage
// from London, and his name. The crowd stops and looks up; the avenue's uptown traffic waits at the light.
// The screen is a generic layout in plain type: no channel or website artwork is copied. Metres.
(() => {
  'use strict';
  const { T, std, rng } = K;
  const { base, cam } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  // ------------------------------------------------------------------ instanced workshop
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 16, 11),
    cone = new T.CylinderGeometry(0, 1, 1, 10), rock = new T.DodecahedronGeometry(1, 0);
  const Mt = {
    paint: std('#fff', .5, .12), metal: std('#fff', .32, .75), matte: std('#fff', .86), wood: std('#fff', .9),
    glass: std('#fff', .08, .4, { envMapIntensity: 1.4 }),
    lit: new T.MeshBasicMaterial({ color: '#fff' }), hot: new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
  };
  Mt.lit.userData.noShadow = Mt.hot.userData.noShadow = true;
  function kit() {
    const groups = new Map(); let M = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = M; M = M.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); M = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([M.clone().multiply(tr), new T.Color(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(cube, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, ry, rz) => part(drum, m, col, mat(x, y, z, r, h, r, rx, ry, rz));
    const ball = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(egg, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const stone = (col, x, y, z, s, ry) => part(rock, Mt.matte, col, mat(x, y, z, s, s * .7, s, 0, ry, 0));
    function rod(m, col, a, b, r, g = drum) { const A = V(...a), B = V(...b), u = B.clone().sub(A), L = u.length(); if (L < 1e-4) return; part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize()), V(r, L, r))); }
    const geo = (g, m, col) => part(g, m, col, new T.Matrix4());
    function finish(parent, shadow = true) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); });
        im.castShadow = shadow && !m.userData.noShadow; im.receiveShadow = !m.userData.noShadow; im.frustumCulled = false;
        parent.add(im);
      }
      groups.clear();
    }
    return { at, box, cyl, ball, stone, rod, geo, finish };
  }
  function points(n, size, color, map, add = true, op = 1) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const col = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.PointsMaterial({ map, color, size, vertexColors: true, transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false });
    const o = new T.Points(g, m); o.frustumCulled = false; return { o, pos, col, g, m };
  }
  const flatShape = pts => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; };
  const slabGeo = (pts, y, h) => new T.ExtrudeGeometry(flatShape(pts), { depth: h, bevelEnabled: false }).rotateX(-pi / 2).translate(0, y, 0);


  // ------------------------------------------------------------------ vehicles
  // Local: length along +z (front at +z), x across, on the road at y = 0.
  function vehicle(k, x, y, z, ry, col, type = 'sedan', o = {}) {
    k.at(x, y, z, ry, () => {
      const W = type === 'van' || type === 'truck' || type === 'bus' ? 2.05 : type === 'suv' || type === 'pickup' ? 1.95 : 1.82;
      const wheel = (wx, wz, r = .34) => { k.cyl(Mt.matte, '#151515', wx, r, wz, r, .26, 0, 0, pi / 2); k.cyl(Mt.metal, '#a3a8ad', wx + Math.sign(wx) * .13, r, wz, r * .5, .02, 0, 0, pi / 2); };
      const lights = (hz, tz, hy) => { for (const sx of [-1, 1]) { k.box(Mt.paint, '#e8e6dc', sx * W * .36, hy, hz, .34, .12, .04); k.box(Mt.paint, '#9a1410', sx * W * .38, hy + .04, tz, .28, .16, .04); } };
      if (type === 'sedan' || type === 'taxi' || type === 'police') {
        k.box(Mt.paint, col, 0, .6, 0, W, .58, 4.7); k.box(Mt.paint, col, 0, .93, .15, W - .04, .14, 4.4);
        k.box(Mt.paint, col, 0, 1.22, -.15, W - .26, .44, 2.35); k.box(Mt.glass, '#1b232c', 0, 1.2, -.15, W - .22, .38, 2.2); k.box(Mt.glass, '#1b232c', 0, 1.2, -.15, W - .4, .36, 2.5);
        for (const sx of [-1, 1]) for (const sz of [-1.45, 1.45]) wheel(sx * (W / 2 - .08), sz);
        lights(2.36, -2.36, .8);
        if (type === 'taxi') { k.box(Mt.paint, '#fff6dc', 0, 1.52, -.1, .7, .16, .24); k.box(Mt.paint, '#111', 0, .66, 0, W + .01, .05, 4.71); }
        if (type === 'police') {
          k.box(Mt.paint, '#1d3f8f', 0, .7, 0, W + .01, .14, 3.2);
          k.box(Mt.metal, '#222', 0, 1.47, -.2, 1.3, .1, .3); k.box(Mt.lit, '#ff2a2a', -.38, 1.55, -.2, .5, .1, .26); k.box(Mt.lit, '#2a5cff', .38, 1.55, -.2, .5, .1, .26);
        }
      } else if (type === 'suv') {
        k.box(Mt.paint, col, 0, .78, 0, W, .8, 4.85); k.box(Mt.paint, col, 0, 1.48, -.25, W - .1, .62, 3.4);
        k.box(Mt.glass, '#1b232c', 0, 1.5, -.2, W - .06, .5, 3.1); k.box(Mt.glass, '#1b232c', 0, 1.5, -.2, W - .24, .48, 3.45);
        k.box(Mt.matte, '#222', 0, 1.82, -.3, W - .3, .05, 2.6);
        for (const sx of [-1, 1]) for (const sz of [-1.5, 1.5]) wheel(sx * (W / 2 - .1), sz, .38);
        lights(2.43, -2.43, 1);
      } else if (type === 'pickup') {
        k.box(Mt.paint, col, 0, .78, 0, W, .76, 5.6); k.box(Mt.paint, col, 0, 1.45, .55, W - .1, .62, 2.2);
        k.box(Mt.glass, '#1b232c', 0, 1.47, .6, W - .06, .48, 2); k.box(Mt.matte, '#2a2a2a', 0, 1.17, -1.5, W - .2, .05, 2.4);
        for (const sx of [-1, 1]) k.box(Mt.paint, col, sx * (W / 2 - .05), 1.36, -1.5, .1, .42, 2.5);
        for (const sx of [-1, 1]) for (const sz of [-1.85, 1.75]) wheel(sx * (W / 2 - .1), sz, .4);
        lights(2.8, -2.8, 1);
      } else if (type === 'van') {
        k.box(Mt.paint, col, 0, 1.3, -.3, W, 2.1, 5.2); k.box(Mt.paint, col, 0, .8, 2.45, W - .05, .9, .9);
        k.box(Mt.glass, '#1b232c', 0, 1.75, 2.25, W - .1, .7, .5, -.5);
        for (const sx of [-1, 1]) k.box(Mt.glass, '#1b232c', sx * (W / 2 + .005), 1.8, 1.7, .02, .55, .9);
        for (const sx of [-1, 1]) for (const sz of [-1.9, 1.95]) wheel(sx * (W / 2 - .1), sz, .37);
        lights(2.92, -2.92, .95);
      } else if (type === 'truck') {   // box truck
        k.box(Mt.paint, '#e9e7e0', 0, 2.05, -1.2, 2.4, 2.6, 6.2); k.box(Mt.paint, col, 0, 1.2, 2.9, W, 1.7, 2.1);
        k.box(Mt.glass, '#1b232c', 0, 1.75, 3.9, W - .2, .7, .08); k.box(Mt.matte, '#2b2b2b', 0, .55, -1.2, 2, .4, 6);
        for (const sx of [-1, 1]) for (const sz of [-3.2, -2.1, 2.9]) wheel(sx * (W / 2), sz, .45);
        lights(3.96, -4.31, 1);
      } else if (type === 'flatbed') {
        k.box(Mt.paint, col, 0, 1.25, 4.4, 2.4, 1.9, 2.4); k.box(Mt.glass, '#1b232c', 0, 1.75, 5.62, 2.2, .7, .06);
        k.box(Mt.metal, '#3a3c3f', 0, 1.05, -1.4, 2.5, .3, 9); k.box(Mt.matte, '#1f1f1f', 0, .6, -1.4, 1.6, .5, 9);
        for (const sx of [-1, 1]) for (const sz of [-4.6, -3.4, 4.2]) wheel(sx * 1.15, sz, .48);
        lights(5.62, -5.92, 1.1);
      }
    }, o.rx || 0, o.rz || 0);
  }
  const PAINT = ['#f1f1ee', '#141619', '#2b2e33', '#9aa0a6', '#6a6f74', '#8a1f1f', '#20345e', '#e8e4da', '#4d5a4a', '#1e1f22', '#b5b9bc', '#5e2a2a'];
  const TYPES = ['sedan', 'sedan', 'sedan', 'suv', 'suv', 'suv', 'taxi', 'pickup', 'van', 'sedan', 'suv', 'truck'];
  const LEN = { sedan: 4.7, taxi: 4.7, police: 4.7, suv: 4.85, pickup: 5.6, van: 5.85, truck: 8.6, flatbed: 11.8 };



  // ------------------------------------------------------------------ the broadcast on the big screen
  // A generic breaking-news layout (no channel or site artwork is copied): the anchor bulletin, then the website's
  // video with the doctored footage, then the name. Plain type only.
  function screenTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const g = c.getContext('2d'), tx = new T.CanvasTexture(c);
    tx.encoding = T.sRGBEncoding;
    let shown = -1;
    const draw = (k, t) => {
      g.fillStyle = '#07090c'; g.fillRect(0, 0, 1024, 576);
      if (k === 0) {   // anchor bulletin
        const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, '#16325c'); gr.addColorStop(1, '#0a1428'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
        g.fillStyle = '#26272b'; g.fillRect(330, 300, 360, 276); g.beginPath(); g.ellipse(510, 230, 62, 76, 0, 0, pi * 2); g.fillStyle = '#c99a7c'; g.fill(); g.fillStyle = '#3b3029'; g.fillRect(448, 150, 124, 40);
        g.fillStyle = '#d7d9dc'; g.fillRect(0, 430, 1024, 146); g.fillStyle = '#c4161c'; g.fillRect(0, 430, 300, 146);
        g.fillStyle = '#fff'; g.font = '700 46px Arial, sans-serif'; g.fillText('BREAKING', 28, 500); g.fillText('NEWS', 28, 552);
        g.fillStyle = '#111'; g.font = '700 40px Arial, sans-serif'; g.fillText('LONDON ATTACK: NEW VIDEO', 330, 500); g.font = '400 30px Arial, sans-serif'; g.fillText('Footage surfaces online', 330, 545);
      } else if (k === 1) {   // the website's video: Mysterio's message
        g.fillStyle = '#121418'; g.fillRect(0, 0, 1024, 576); g.fillStyle = '#9c1b1f'; g.fillRect(0, 0, 1024, 70);
        g.fillStyle = '#fff'; g.font = '700 42px Arial Black, Arial, sans-serif'; g.fillText('TheDailyBugle.net', 24, 52);
        const rg = g.createRadialGradient(512, 300, 20, 512, 300, 260); rg.addColorStop(0, '#5fb3d6'); rg.addColorStop(.5, '#1f5b7a'); rg.addColorStop(1, '#0c1820'); g.fillStyle = rg; g.fillRect(80, 100, 864, 380);
        g.fillStyle = '#b7c8d2'; g.beginPath(); g.ellipse(512, 260, 70, 70, 0, 0, pi * 2); g.fill(); g.fillStyle = '#3c6d3c'; g.fillRect(450, 330, 124, 150);
        g.fillStyle = '#ffde00'; g.fillRect(0, 500, 1024, 76); g.fillStyle = '#111'; g.font = '700 40px Arial, sans-serif'; g.fillText('EXCLUSIVE: SPIDER-MAN BEHIND LONDON ATTACK?', 24, 552);
      } else {   // the name
        g.fillStyle = '#121418'; g.fillRect(0, 0, 1024, 576); g.fillStyle = '#9c1b1f'; g.fillRect(0, 0, 1024, 70);
        g.fillStyle = '#fff'; g.font = '700 42px Arial Black, Arial, sans-serif'; g.fillText('TheDailyBugle.net', 24, 52);
        g.fillStyle = '#2a2d33'; g.fillRect(90, 110, 330, 360); g.fillStyle = '#d0a383'; g.beginPath(); g.ellipse(255, 250, 80, 98, 0, 0, pi * 2); g.fill(); g.fillStyle = '#4a3427'; g.fillRect(170, 150, 170, 50);
        g.fillStyle = '#fff'; g.font = '700 30px Arial, sans-serif'; g.fillText('SPIDER-MAN’S', 470, 200); g.fillText('IDENTITY:', 470, 245);
        g.fillStyle = '#ffde00'; g.font = '900 86px Arial Black, Arial, sans-serif'; g.fillText('PETER', 466, 350); g.fillText('PARKER', 466, 440);
      }
      for (let y = 0; y < 576; y += 3) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, 1024, 1); }
      tx.needsUpdate = true;
    };
    return { tx, set(k) { if (k !== shown) { shown = k; draw(k); } } };
  }

  // The still's bulletin: a made-up station ("Hudson 5"), a studio desk with an empty chair graphic, a picture-in-picture
  // of shaky phone footage (a red blur against sky) and the lower third. Nothing is copied from a real channel.
  function stillScreen(tx) {
    const c = tx.image, g = c.getContext('2d'), R = rng(5);
    const bg = g.createLinearGradient(0, 0, 1024, 576); bg.addColorStop(0, '#0d2a4f'); bg.addColorStop(.6, '#123d6e'); bg.addColorStop(1, '#0a1a33'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 576);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(120,190,255,${.05 + R() * .08})`; g.fillRect(0, 30 + i * 44, 1024, 2); }
    g.fillStyle = 'rgba(160,210,255,.12)'; for (let i = 0; i < 14; i++) g.fillRect(40 + i * 72, 60, 3, 330);
    // phone footage panel: sky, roofline, a red-and-black smear swinging through
    g.save(); g.translate(96, 70); g.fillStyle = '#0b0d10'; g.fillRect(-8, -8, 596, 346);
    const sk = g.createLinearGradient(0, 0, 0, 330); sk.addColorStop(0, '#ef9a5a'); sk.addColorStop(.6, '#c9788a'); sk.addColorStop(1, '#3a3f66'); g.fillStyle = sk; g.fillRect(0, 0, 580, 330);
    g.fillStyle = '#1a1c24'; let x = 0; while (x < 580) { const w = 30 + R() * 60, h = 60 + R() * 150; g.fillRect(x, 330 - h, w, h); g.fillStyle = '#f4d58a'; for (let j = 0; j < 6; j++) g.fillRect(x + 4 + R() * (w - 10), 330 - h + 8 + R() * (h - 16), 4, 6); g.fillStyle = '#1a1c24'; x += w + 2; }
    g.strokeStyle = 'rgba(240,244,248,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(520, 0); g.lineTo(318, 150); g.stroke();
    g.translate(300, 168); g.rotate(-.5); for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${200 - i * 12},${30 + i * 4},${34 + i * 4},${.5 - i * .06})`; g.beginPath(); g.ellipse(-i * 9, i * 3, 34 - i * 2, 16, 0, 0, pi * 2); g.fill(); }
    g.restore();
    g.fillStyle = '#d21f26'; g.fillRect(96, 70, 150, 34); g.fillStyle = '#fff'; g.font = '700 22px Arial, sans-serif'; g.fillText('VIEWER VIDEO', 106, 95);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 20px Arial, sans-serif'; g.fillText('REC  00:14', 560, 96); g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(545, 88, 7, 0, pi * 2); g.fill();
    // right column: the station bug, the clock, a column of plain headlines
    g.fillStyle = '#f4c21c'; g.fillRect(730, 70, 230, 64); g.fillStyle = '#0d1a2e'; g.font = '900 44px Arial Black, Arial, sans-serif'; g.fillText('HUDSON 5', 742, 118);
    g.fillStyle = '#fff'; g.font = '700 26px Arial, sans-serif'; g.fillText('LIVE  7:42 PM', 732, 172);
    g.font = '400 24px Arial, sans-serif'; ['Midtown crowds gather', 'Video shared 4M times', 'City Hall: no comment', 'Garden event delayed'].forEach((l, i) => { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(730, 196 + i * 50, 250, 40); g.fillStyle = '#e8eef6'; g.fillText(l, 740, 224 + i * 50); });
    // lower third
    g.fillStyle = '#f2f3f5'; g.fillRect(0, 424, 1024, 110); g.fillStyle = '#d21f26'; g.fillRect(0, 424, 250, 110);
    g.fillStyle = '#fff'; g.font = '900 40px Arial Black, Arial, sans-serif'; g.fillText('BREAKING', 18, 474); g.font = '700 30px Arial, sans-serif'; g.fillText('NEWS', 18, 516);
    g.fillStyle = '#0d1a2e'; g.font = '900 46px Arial Black, Arial, sans-serif'; g.fillText('MASKED HERO UNMASKED', 272, 478); g.font = '400 28px Arial, sans-serif'; g.fillText('Online video names a Queens teenager', 274, 518);
    g.fillStyle = '#0d1a2e'; g.fillRect(0, 534, 1024, 42); g.fillStyle = '#f4c21c'; g.font = '700 24px Arial, sans-serif'; g.fillText('TRAFFIC  8 Av slow at W 33 St   ·   WEATHER  Clear, 81°   ·   TRANSIT  A C E running with delays', 16, 563);
    for (let y = 0; y < 576; y += 3) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, 1024, 1); }
    tx.needsUpdate = true;
  }
  // The corner at the frozen moment: the people nearest the lamp post have turned from the screen to it, and the
  // ordinary furniture of an Eighth Avenue corner by the Garden. a: metres uptown of 33rd St, s: east of the centre line.
  function stillCorner(S, { P, AV, ST, curbW, curbE, perchP, mjP, lampBase, sub, B, crowd }) {
    const k = STK.kit(S, { seed: 833 }), R = k.R, rn = k.rnd, ryUp = Math.atan2(AV.x, AV.z);
    const at = (a, s) => { const p = P(a, s); return [p.x, p.z]; }, camP = innerWidth < 760 ? P(-8.5, -1.5) : P(-7.4, -8.1);
    const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
    // whoever of the standing crowd is in the camera's lap or across its view of the corner steps out of the frame; the
    // ones within a few metres of the lamp turn to it
    const open = p => { if (p.distanceTo(camP) < 4.5) return false; const d = p.clone().sub(camP).setY(0), u = mjP.clone().sub(camP).setY(0), tt = d.dot(u) / u.lengthSq(); return !(tt > 0 && tt < 1.15 && d.sub(u.multiplyScalar(tt)).length() < 1.3); };
    for (const f of crowd) { if (!open(f.position) || f.position.distanceTo(mjP) < 3.6) { f.visible = false; continue; } if (f.position.distanceTo(lampBase) < 9 && R() < .7) f.rotation.y = face(f.position, perchP) + rn(-.2, .2); }
    // the ring round the lamp post and MJ: phones up at him, a few at her, some backing off
    let n = 0;
    for (let i = 0; i < 90 && n < 26; i++) {
      const a = rn(-24, 6), s = i % 4 === 0 ? rn(curbW + .4, curbW + 4.5) : rn(curbW - 5.2, curbW - .5), p = P(a, s);
      if (B.ix.inside(p.x, p.z, .6) || !open(p) || p.distanceTo(mjP) < 3.6 || p.distanceTo(lampBase) < 1.2 || p.distanceTo(sub) < 3) continue;
      const toHim = R() < .72, tgt = toHim ? perchP : mjP;
      k.person(p.x, p.z, face(p, tgt) + rn(-.2, .2), { pose: R() < .8 ? 'watch' : R() < .5 ? 'gesture' : 'stand' }); n++;
    }
    // two officers coming across from the Garden side, a third at the car
    for (const [a, s] of [[-9, -3.5], [-6.5, -1.2]]) { const p = P(a, s); k.person(p.x, p.z, face(p, perchP), { role: 'cop', pose: a < -8 ? 'gesture' : 'run' }); }
    k.car(...at(-16, 7.4), ryUp + .5, { type: 'police' });
    // kerb furniture
    k.hydrant(...at(-2.5, curbW - .5)); k.newsbox(...at(-15.5, curbW - .6), ryUp + pi / 2, '#b3261e'); k.newsbox(...at(-16.3, curbW - .6), ryUp + pi / 2, '#24427c'); k.newsbox(...at(-17.1, curbW - .6), ryUp + pi / 2, '#d9a21c');
    k.bin(...at(-9.5, curbW - .7)); k.bin(...at(-28, curbW - .7)); k.mailbox(...at(-19.5, curbW - .8), ryUp - pi / 2);
    k.signpost(...at(-3.2, curbW - .45), ryUp, '#1f6a3a', 3.1); k.signpost(...at(-21, curbW - .45), ryUp + pi, '#b3261e', 2.7);
    for (const a of [-31, -34.5, -38]) k.meter(...at(a, curbW - .5));
    k.bikeRack(...at(-13.5, curbW - 3.9), ryUp, 3); k.bike(...at(-13.3, curbW - 3.6), ryUp + .1, '#8a2a2a'); k.bike(...at(-14.2, curbW - 4.1), ryUp - .1, '#2f5d8a', -.1);
    k.sandwich(...at(-8.2, curbW - 4.6), ryUp + 1.2); k.planter(...at(-17.5, curbW - 4.4), 1.1); k.planter(...at(-26, curbW - 4.4), 1.1);
    k.scaffold(...at(-38, curbW - 5.6), ryUp, 22, 3.6, 2.4);
    k.barrier(...at(-1.8, curbW + 1.2), ryUp + pi / 2 + .15, 'saw'); k.trafficCone(...at(1.2, curbW + 1.6)); k.trafficCone(...at(-.3, curbW + 3.1), 1);
    // the crosswalk the camera stands in, a manhole steaming, the day's litter, what she dropped
    for (let i = 0; i < 9; i++) { const p = P(5.2, curbW + 1 + i * 1.9); k.slab('#d9d6cc', p.x, p.z, .6, 3.2, ryUp, .03); }
    for (let i = 0; i < 7; i++) { const p = P(1.5 - i * 1.3, curbW - 3.2 - i * .1); k.slab('#cfccc2', p.x, p.z, 2.6, .5, ryUp, .03); }
    k.manhole(...at(-1, -4.2), 1); k.manhole(...at(-14, 2.5)); k.grate(...at(-4.5, curbW + .35), ryUp);
    k.papers(...at(0, curbW - 1.5), 5, 26); k.papers(...at(-10, curbW + 2), 6, 18); k.leaves(...at(-6, curbW + .5), 3.5, 40, ['#5a5c4a', '#7a6a48', '#48483e']);
    k.crack(...at(1, -7), 5, ryUp + .5); k.crack(...at(4, curbW - 2), 3.2, ryUp - 1);
    k.bags(...at(-10.6, curbW - .9), 5); k.crate(...at(-11.4, curbW - 4.7), ryUp, .5, '#8a6a44');
    // parked along the west kerb uptown of the crosswalk, in the foreground's edge
    k.car(...at(11.5, curbW + 1.25), ryUp, { type: 'taxi' }); k.car(...at(17.5, curbW + 1.25), ryUp + .02, { type: 'van', col: '#e8e6e0' });
    k.finish('reveal still');
    STK.hold(S);
  }

  const TOT = 48;
  SC.reveal.build = async function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    await SC._h.pause();
    // the Manhattan grid: avenues run 29 degrees east of true north
    const AV = V(Math.sin(.506), 0, -Math.cos(.506)), ST = V(Math.cos(.506), 0, Math.sin(.506));   // uptown; crosstown east
    const C0 = ll(40.75172, -73.99395);
    await SC._h.pause();
    // no street trees on this stretch of the avenue's kerbs and the corner (the lamp post stands there); points in dm
    { const c = ll(40.75145, -73.99399), tr = D.tr || [], keep = [];
      for (let i = 0; i < tr.length; i += 4) { const dx = tr[i] / 10 - c[0], dz = tr[i + 1] / 10 - c[1], a = dx * AV.x + dz * AV.z, s = dx * ST.x + dz * ST.z; if (Math.abs(s) < 17 && a > -70 && a < 150) continue; keep.push(tr[i], tr[i + 1], tr[i + 2], tr[i + 3]); }
      D.tr = keep; }
    const B = await SC._h.baseA(S, D, 'dusk', { shadow: 110, at: [C0[0], 0, C0[1]] });
    S.near = .2;
    const R = rng(33), q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null, clock = () => pin != null ? (pin < 0 ? 30 : pin) : S.t % TOT;
    let corner = V(C0[0], 0, C0[1]);
    const P = (a, s, y = 0) => corner.clone().addScaledVector(AV, a).addScaledVector(ST, s).setY(y);   // a: metres uptown of 33rd St, s: metres east of the avenue's centre line
    // Fix the corner on the surveyed footprints: the Garden's flat 8th Avenue face and the Farley building's 33rd St
    // line. The avenue is 100 ft between building lines (30.5 m; 18.3 m kerb to kerb), the street 60 ft.
    {
      const M = ll(40.7505, -73.9934), near = (dx, dz) => B.lots.filter(l => l.h > 15).sort((a, b) => Math.hypot(a.x - M[0] - dx, a.z - M[1] - dz) - Math.hypot(b.x - M[0] - dx, b.z - M[1] - dz))[0];
      const msg = near(-7, 1), far = near(-167, -92), dot = (p, v) => p[0] * v.x + p[1] * v.z;
      if (msg && far && msg.ring.length > 12) {
        const sW = Math.min(...msg.ring.map(p => dot(p, ST))) - 15.25, aN = Math.max(...far.ring.map(p => dot(p, AV))) + 9.15;
        if (Math.hypot(sW - dot([C0[0], C0[1]], ST), aN - dot([C0[0], C0[1]], AV)) < 80) corner = AV.clone().multiplyScalar(aN).addScaledVector(ST, sW);
      }
    }
    const east = { s: 15.25 }, west = { s: -15.25 };
    const curbE = 9.15, curbW = -9.15;
    await SC._h.pause();
    // the Garden's screen, on its 8th Avenue face just south of 33rd St
    const scr = screenTex(), SW = 22, SH = 12.4;
    const sg = new T.Group(); sg.position.copy(P(-52, east.s - .6, 9 + SH / 2)); sg.rotation.y = Math.atan2(-ST.x, -ST.z); S.add(sg);
    const wk = kit();
    wk.box(Mt.metal, '#17191d', 0, 0, -.4, SW + 1, SH + 1, .8); wk.box(Mt.metal, '#24272c', 0, -SH / 2 - .9, -.5, SW + 2, .5, 1.2);
    wk.finish(sg, true);
    const face = new T.Mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ map: scr.tx, toneMapped: false })); face.position.z = .02; sg.add(face);
    const idle = new T.Mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ color: '#0b0d12' })); idle.position.z = .03; sg.add(idle);
    const scrL = new T.PointLight('#bcd2ff', 0, 60, 1.6); scrL.position.set(0, -2, 9); sg.add(scrL);
    await SC._h.pause();
    // the lamp post on the west corner (a twin-arm steel pole), its arm out over the avenue
    const k = kit(), lampBase = P(-12, curbW - .7, 0), arm = P(-12, curbW + 3.4, 9.4);
    k.cyl(Mt.metal, '#3d4743', lampBase.x, 4.8, lampBase.z, .13, 9.6); k.cyl(Mt.metal, '#2f3734', lampBase.x, .55, lampBase.z, .24, 1.1);
    k.rod(Mt.metal, '#3d4743', [lampBase.x, 9.4, lampBase.z], [arm.x, arm.y + .15, arm.z], .07);
    k.box(Mt.metal, '#2a312e', arm.x, arm.y, arm.z, .5, .18, .9, 0, Math.atan2(ST.x, ST.z), 0);
    K.glow({ add: o => S.add(o) }, '#ffd9a0', 2.6, arm.x, arm.y - .3, arm.z, .75);
    const lampL = new T.PointLight('#ffd6a0', 1.4, 24, 1.6); lampL.position.set(arm.x, arm.y - .6, arm.z); S.add(lampL);
    await SC._h.pause();
    // a traffic signal on the corner and a street sign
    if (!K.still) { const sp = P(-7, curbW - .6, 0); k.cyl(Mt.metal, '#2e3532', sp.x, 3, sp.z, .1, 6); const h = P(-6, curbW + 4, 6); k.rod(Mt.metal, '#2e3532', [sp.x, 5.9, sp.z], h.toArray(), .06); k.box(Mt.paint, '#c7a51a', h.x, 5.3, h.z, .4, 1.1, .35, 0, Math.atan2(AV.x, AV.z), 0); k.ball(Mt.hot, '#ff3b2a', h.x - AV.x * .2, 5.65, h.z - AV.z * .2, .12, .12, .05, 0, Math.atan2(AV.x, AV.z), 0); }
    await SC._h.pause();
    // the subway entrance at 34th St: stair rails and green globes
    const sub = P(-24, curbW - 3.4, 0);
    for (const s of [-1, 1]) { const e = sub.clone().addScaledVector(ST, s * 1.05); k.box(Mt.metal, '#24382b', e.x, .55, e.z, .06, 1.1, 4.6, 0, Math.atan2(AV.x, AV.z), 0); const g0 = e.clone().addScaledVector(AV, 2.3); k.cyl(Mt.metal, '#24382b', g0.x, 1.4, g0.z, .05, 2.8); k.ball(Mt.hot, '#4fe06a', g0.x, 2.9, g0.z, .2, .2, .2); }
    k.box(Mt.matte, '#101112', sub.x, .03, sub.z, 2, .03, 4.4, 0, Math.atan2(AV.x, AV.z), 0);
    await SC._h.pause();
    // uptown traffic waiting at the 33rd St light, with taxis and a bus
    const ryUp = Math.atan2(AV.x, AV.z);
    [-6, -3, 0, 3, 6].forEach((s, i) => { let a = -11 - R() * 3; while (a > -170) { let type = i === 4 && R() < .35 ? 'bus' : R() < .32 ? 'taxi' : TYPES[R() * TYPES.length | 0]; if (type === 'bus' && !LEN.bus) type = 'van'; const len = LEN[type] || 12, p = P(a - len / 2, s, 0); vehicle(k, p.x, 0, p.z, ryUp, type === 'taxi' ? '#f2c01c' : PAINT[R() * PAINT.length | 0], type); a -= len + 1.6 + R() * 2.4; } });
    await SC._h.pause();
    // sidewalks along the avenue
    for (const [s0, s1] of [[curbW - 5, curbW], [curbE, curbE + 5]]) { const m = P(-20, (s0 + s1) / 2, .07); k.box(Mt.matte, '#7c7a76', m.x, .07, m.z, s1 - s0, .14, 240, 0, ryUp, 0); }
    k.finish({ add: o => S.add(o) }, true);
    await SC._h.pause();
    // the crowd on both corners, stopped and looking up at the screen, phones out
    const look = p => Math.atan2(sg.position.x - p.x, sg.position.z - p.z);
    const mjP0 = P(-5, curbW - 2.4), camMJ = P(-1.2, curbW + 2.2, 1.45);   // the drop-off and the camera that holds on MJ
    const segD = p => { const ab = mjP0.clone().sub(camMJ).setY(0), ap = p.clone().sub(camMJ).setY(0), u = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); return ap.sub(ab.multiplyScalar(u)).length(); };
    const outfits = ['casual', 'student', 'tailored', 'crew', 'casual', 'student', 'uniform'];
    let nCrowd = 0; const crowd = [];
    if (window.CH) for (let i = 0; i < 160 && nCrowd < 54; i++) {
      if ((i & 7) === 7) await SC._h.pause();
      const westSide = R() < .7, a = -46 + R() * 50, s = westSide ? curbW - .6 - R() * 4.2 : curbE + .6 + R() * 4, p = P(a, s);
      if (B.ix.inside(p.x, p.z, .6) || segD(p) < 1.3 || p.distanceTo(sub) < 3 || p.distanceTo(lampBase) < 1 || p.distanceTo(P(-5, curbW - 2.4)) < 2.2) continue;
      try { crowd.push(CH.figure({ add: o => S.add(o), up: f => S.up(f), scene: S.scene }, 'civilian', p.x, p.z, { ry: look(p) + (R() - .5) * .5, pose: R() < .75 ? 'watch' : 'stand', phase: R(), outfit: outfits[nCrowd % outfits.length] })); nCrowd++; } catch (e) { }
    }
    await SC._h.pause();
    // Spider-Man and MJ. The swing in down the avenue (two arcs), the drop on the corner, the hop up to the lamp.
    const mjP = K.still ? (innerWidth < 760 ? P(-18, curbW - 1.85) : P(-22, curbW - .25)) : P(-5, curbW - 2.4);   // the still stands her down the pavement, in the open, where the high camera sees her
    const mkFig = (kind, o) => { const h = new T.Group(); S.add(h); let f = null; try { f = CH.figure({ add: x => h.add(x), up: fn => S.up(fn), scene: S.scene }, kind, 0, 0, o); } catch (e) { console.warn('reveal figure', e); } return { h, f }; };
    const swing = mkFig('spiderman-ffh', { pose: 'swing', carry: true, phase: .2 });
    const held = new T.Group(); swing.h.add(held);
    try { CH.figure({ add: x => held.add(x), up: fn => S.up(fn), scene: S.scene }, 'civilian', 0, 0, { pose: 'cling', outfit: 'mj' }); } catch (e) { }
    held.position.set(-.32, -.15, .28); held.rotation.set(0, .5, 0);
    const land = mkFig('spiderman-ffh', { pose: 'crouch' }), perch = mkFig('spiderman-ffh', { pose: 'crouch' }), mj = mkFig('civilian', { pose: 'watch', outfit: 'mj' });
    await SC._h.pause();
    // arcs: each from a high point to a high point through a low point over the avenue, the web anchored on the west-side buildings
    const ARCS = [[120, 66, 0, 3.4], [66, 14, 3.4, 6.8]], webS = west.s + .4;
    const swingAt = t => {
      if (t < 6.8) { const [a0, a1, t0, t1] = ARCS[t < 3.4 ? 0 : 1], f = (t - t0) / (t1 - t0), a = a0 + (a1 - a0) * f; return { p: P(a, -3.2, 4 + 16 * (2 * f - 1) ** 2), an: P((a0 + a1) / 2, a0 > 100 ? 19 : webS, 42) }; }
      const f = sm((t - 6.8) / 1.4); return { p: P(14 + (mjP.clone().sub(corner).dot(AV) + .8 - 14) * f, -3.2 + (curbW - 2.4 + .9 + 3.2) * f, 20 * (1 - f) ** 2 + .05), an: null };
    };
    const webG = new T.BufferGeometry().setFromPoints([V(), V()]), web = new T.Line(webG, new T.LineBasicMaterial({ color: '#eef1f4' })); S.add(web);
    const perchP = arm.clone().setY(9.53);
    const hop = t => { const v = sm((t - 10.4) / 1.1), a = mjP.clone().addScaledVector(AV, .9).addScaledVector(ST, .8); return a.lerp(perchP, v).add(V(0, Math.sin(pi * v) * 2.6, 0)); };
    function play(t) {
      const sw = t < 8.2, onGround = t >= 8.2 && t < 10.4;
      swing.h.visible = sw; land.h.visible = onGround; perch.h.visible = t >= 10.4; mj.h.visible = !sw;
      if (sw) {
        const { p, an } = swingAt(t), d = swingAt(Math.min(8.19, t + .05)).p.sub(p);
        swing.h.position.copy(p); swing.h.rotation.set(0, Math.atan2(d.x, d.z), 0);
        web.visible = !!an; if (an) { webG.attributes.position.setXYZ(0, p.x, p.y + 1.9, p.z); webG.attributes.position.setXYZ(1, an.x, an.y, an.z); webG.attributes.position.needsUpdate = true; }
      } else web.visible = false;
      if (onGround) { land.h.position.copy(mjP).addScaledVector(AV, .9).addScaledVector(ST, .8); land.h.rotation.y = Math.atan2(-ST.x, -ST.z) + 2.2; }
      if (t >= 10.4) { perch.h.position.copy(hop(t)); perch.h.rotation.y = look(perch.h.position) + (t > 11.5 ? 0 : .6); }
      mj.h.position.copy(mjP); mj.h.rotation.y = t < 12 ? look(mjP) + 2.4 : look(mjP);
      const on = t >= 12.5; idle.visible = !on; scrL.intensity = on ? 2.6 : 0;
      scr.set(t < 21 ? 0 : t < 29 ? 1 : 2);
    }
    S.up(() => play(clock()));
    if (K.still) S.up(() => { mj.h.rotation.y = Math.atan2(perchP.x - mjP.x, perchP.z - mjP.z); });   // she looks up at him
    await SC._h.pause();
    // on the lamp post: crouched, watching; when his name comes up, both hands go to his head
    if (perch.f && perch.f.rig && perch.f.rig.arms && perch.f.rig.arms[1] && perch.f.rig.arms[1].reach) S.up(() => {
      const t = clock(), r = perch.f.rig; if (t < 28.8) return;
      const u = sm((t - 28.8) / .7), sh = .012 * Math.sin(S.t * 9);
      const L = [V(-.37, .026, .39), V(-.15, .8 + sh, .07)], Rr = [V(.42, .27, -.32), V(.15, .8 - sh, .07)];
      const a = L[0].lerp(L[1], u), b = Rr[0].lerp(Rr[1], u);
      r.arms[0].reach(a.x, a.y, a.z, -1, .15, .55); r.arms[1].reach(b.x, b.y, b.z, 1, .15, .55);
      if (r.head) r.head.rotation.x = -.15 + .35 * u;
    });
    await SC._h.pause();
    // camera: the swing in from street level, MJ set down, over his shoulder up at the screen, front on to the lamp, the wide
    const shots = [
      [0, t => { const p = swingAt(Math.min(t, 8.2)).p; const pa = p.clone().sub(corner).dot(AV); return [P(Math.max(-9, pa - 8), 1, 2.5 + p.y * .5), p.clone().add(V(0, .4, 0)), 46]; }],
      [8.2, t => { const u = sm((t - 10.3) / 1.6); return [camMJ.clone().add(V(0, 3.2 * u, 0)), mjP.clone().setY(1.25).lerp(perchP, u), 38 + 6 * u]; }],
      [12.2, t => { const u = sm((t - 12.2) / 8); return [perchP.clone().addScaledVector(ST, -3.4).addScaledVector(AV, 2.6).setY(10.9 + .4 * u), sg.position.clone().lerp(perchP, -.02), 46 - 6 * u]; }],
      [21, t => { const u = sm((t - 21) / 13), f = perchP.clone().add(V(0, .7, 0)), ds = sg.position.clone().sub(perchP).setY(0).normalize(), side = V(-ds.z, 0, ds.x); return [f.clone().addScaledVector(ds, 8.5 - 3.5 * u).addScaledVector(side, 2.5 - 1.5 * u).setY(8.4 + .5 * u), f, 46 - 8 * u]; }],
      [35, t => { const u = sm((t - 35) / 13); return [P(-62 - 20 * u, -2, 6 + 16 * u), P(4, -2, 8), 52]; }],
    ];
    const poseAt = t => { let i = 0; while (i + 1 < shots.length && t >= shots[i + 1][0]) i++; let [p, tg, f] = shots[i][1](t); if (i > 0 && t - shots[i][0] < 1.2) { const [p0, t0, f0] = shots[i - 1][1](shots[i][0]), u = sm((t - shots[i][0]) / 1.2); p = p0.lerp(p, u); tg = t0.lerp(tg, u); f = f0 + (f - f0) * u; } return [p, tg, f]; };
    S.beatPose = t => { const [p, tg, f] = poseAt(t); return { p: p.toArray(), t: tg.toArray(), fov: f }; };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; if (v && v.controls) v.controls.minDistance = 2; }
      const [p, tg, f] = poseAt(clock());
      if (v && v.controls) v.controls.target.copy(tg);
      c.position.copy(p); c.lookAt(tg); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };
    S.label('Madison Square Garden', sg.position.x, sg.position.y + 10, sg.position.z);
    if (perch.f) S.labelObj('Spider-Man', perch.f, 2.2); if (mj.f) S.labelObj('MJ', mj.f, 2.1);
    S.label('8th Avenue', ...P(-60, 0, 3).toArray());
    S.cam = cam(P(-80, -2, 20).toArray(), P(4, -2, 8).toArray(), 52); S.camPlanned = true; S.swing = 1e-6;
    S.anchors.screen = sg;
    if (K.still) {
      // One frame, half a minute in: the name is out. He is on the lamp arm with both hands at his head, MJ on the
      // corner under him, the Garden's screen lit behind them and the corner's crowd turned from the screen to the
      // lamp post with their phones up. From first-floor height a few metres uptown of the lamp, looking downtown past him.
      S.still = 31; S.stillFrom = 31; S.maxPolar = pi * .72;
      S.cam = cam(P(-7.4, -8.1, 10.6).toArray(), P(-16.85, -4.83, 6.9).toArray(), 60); S.orbit = { az: [-.3, .3], dist: [.7, 1.5], polar: [.95, pi * .47] };
      // a phone's upright frame cannot hold him, her and the screen: it looks across from over the avenue, him above and her on the pavement under him
      if (innerWidth < 760) { S.cam = cam(P(-8.5, -1.5, 11.5).toArray(), P(-14.3, -8.1, 7.1).toArray(), 60); S.orbit = { az: [-.3, .3], dist: [.7, 1.5], polar: [.7, pi * .4] }; }
      // the screen at that moment: an invented local bulletin, plain type, no face
      const prev = S.onStill; S.onStill = t => { prev?.(t); idle.visible = false; stillScreen(scr.tx); };
      if (window.STK) { await SC._h.pause(); stillCorner(S, { P, AV, ST, curbW, curbE, perchP, mjP, lampBase, sub, B, crowd }); }
    }
  };
})();
