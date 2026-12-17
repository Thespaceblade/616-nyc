// 616 NYC • Avengers: Infinity War (2018). Ebony Maw and Cull Obsidian come down out of the Q-ship onto
// Bleecker Street for the Time Stone. A late-morning sky full of dust: the great ring stands upright over
// the Village east of Thompson Street, its beam set down in the roadway; Maw holds cars in the air,
// Cull charges with his hammer, Strange and Wong throw up shields, Tony's nanotech Mark 50 closes over him
// and Bruce Banner, who cannot bring out the Hulk, stays back. Spider-Man swings in from the north.
(() => {
  'use strict';
  const { T, std, rng, C } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // Clear, bright late morning, sun in the south-east; dust and paper in the air thin the far city.
  P.village18 = { ...P.day, sky: { ...P.day.sky, top: '#4a7db6', mid: '#d6dbd6', bot: '#a59f92', sun: [.5, .62, .6], sunCol: '#fff0d4', fog: '#cfc8b6', near: 220, far: 2300 },
    li: { ...P.day.li, dir: [.5, .66, .56], sun: 2.75, hemi: 1.1, sunCol: '#fff0d6', sky: '#dfe6ee' }, lit: .1, exp: 1 };

  // ---------------------------------------------------------------- the Black Order
  // Both are re-cut from the shared articulated figures, so they move and light like every other figure:
  // Maw from the robed sorcerer rig (bald, long sleeves), Cull from the heavy brute rig (bone through hide).
  function recolor(root, map, hideFx) {
    root.traverse(o => {
      if (hideFx && (o.isSprite || (o.material && o.material.blending === T.AdditiveBlending) || o.geometry?.type === 'TorusGeometry')) { o.visible = false; return; }
      if (!o.isMesh || !o.material || !o.material.color) return;
      const k = o.material.color.getHexString(), to = map[k];
      if (to) { const m = o.material.clone(); m.color.set(to.c || to); if (to.r != null) m.roughness = to.r; if (to.m != null) m.metalness = to.m; o.material = m; }
    });
  }
  function skinOf(root) { let best = null; root.traverse(o => { if (o.isMesh && o.material?.color) { const k = o.material.color.getHexString(); if (k === 'bd805f') best = o.material; } }); return best; }
  // Ebony Maw: tall, narrow, ash-grey and noseless, in a long charcoal robe with a high draped collar.
  function maw(S, x, z, o = {}) {
    const f = CH.figure(S, 'wong', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'cast', scale: 1 });
    recolor(f, { '622d31': { c: '#2a2b30', r: .7 }, '382226': '#18191c', 'bd805f': { c: '#8d9192', r: .55 }, 'e2aa48': { c: '#6d6656', m: .4 }, '613b2b': '#26272b', '15171c': '#141518' }, true);
    f.scale.set(.86, 1.1, .86);
    // high collar and long mantle, hanging from the shoulders
    const robe = std('#26272c', .75), collar = new T.Mesh(new T.CylinderGeometry(.2, .26, .34, 14, 1, true, PI * .15, PI * 1.7), robe);
    collar.position.set(0, 1.5, -.02); collar.rotation.y = PI; collar.material.side = T.DoubleSide; f.add(collar);
    const mantle = new T.Mesh(new T.CylinderGeometry(.21, .33, 1.3, 16, 1, true, PI * .62, PI * .76), robe.clone()); mantle.material.side = T.DoubleSide;
    mantle.position.set(0, .86, -.04); f.add(mantle);
    f.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return f;
  }
  // Cull Obsidian: nearly three metres, a vast torso on a narrow waist and huge thighs, grey-brown hide
  // with bone breaking through, dark plate on the shoulders and belt, a hammer-axe on a long chain.
  function cull(S, x, z, o = {}) {
    const f = CH.figure(S, 'abomination', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'run', scale: .99 });
    recolor(f, { '777348': { c: '#57514b', r: .78 }, '938452': '#6d6458', 'c1ac76': '#c6bba0', '545939': '#2e2b28', '221f12': '#d07a2a' });
    const plate = std('#2c2a29', .45, .55), trimM = std('#6a5634', .4, .6);
    const add = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new T.Mesh(geo, m); q.position.set(px, py, pz); q.rotation.set(rx, ry, rz); q.scale.set(sx, sy, sz); q.castShadow = true; f.add(q); return q; };
    const shell = new T.SphereGeometry(1, 14, 10, 0, PI * 2, 0, PI / 2);
    for (const s of sides) { add(shell, plate, s * .33, 1.43, -.05, 0, 0, s * -.5, .2, .14, .2); add(shell, trimM, s * .33, 1.44, -.05, 0, 0, s * -.5, .21, .03, .21); }
    add(new T.CylinderGeometry(.24, .22, .16, 16), plate, 0, .88, .02, 0, 0, 0, 1.15, 1, .9);
    add(new T.BoxGeometry(.2, .26, .05), trimM, 0, .8, .2);
    // chest strap
    add(new T.BoxGeometry(.06, .7, .04), plate, 0, 1.2, .2, 0, 0, .7);
    // the hammer-axe: a heavy head on a short haft, chain looping back to the wrist
    const w = new T.Group(); w.position.set(.62, 1.05, .45); w.rotation.set(-.6, 0, -.3); f.add(w);
    const steel = std('#3a3d42', .35, .8), edge = std('#8d9298', .25, .9);
    w.add(Object.assign(new T.Mesh(new T.CylinderGeometry(.04, .045, .9, 8), steel), { castShadow: true }));
    const head = new T.Mesh(new T.BoxGeometry(.5, .26, .24), steel); head.position.y = .5; head.castShadow = true; w.add(head);
    const blade = new T.Mesh(new T.CylinderGeometry(.34, .34, .05, 20, 1, false, -PI / 3, PI * 2 / 3), edge); blade.rotation.set(half, 0, half); blade.position.set(.28, .5, 0); w.add(blade);
    for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.TorusGeometry(.045, .012, 5, 10), steel); l.position.set(-.05 * i, -.45 - .07 * i, .03 * Math.sin(i)); l.rotation.y = i % 2 ? half : 0; w.add(l); }
    return f;
  }
  // Bruce Banner in borrowed clothes: dark jacket and trousers, the shared civilian rig.
  function banner(S, x, z, o = {}) { return CH.figure(S, 'civilian', x, z, { ry: o.ry || 0, pose: o.pose || 'stand', outfit: 'tailored' }); }

  // ---------------------------------------------------------------- the Q-ship
  // After the film's orbit shots and the owner's references: a smooth, thick ring like a tyre, about 310 m across,
  // with the hole about 60% of the outer diameter. The hull is dark gunmetal with fine panel lines and light
  // weathering. The rim is rounded and the faces gently domed. Inside the hole a recessed channel holds a toothed
  // mechanism glowing amber-orange, with orange running streaks along both lips. A tapered keel-fin (the tail that
  // makes the "Q") sweeps down and back from the lower quarter past the bottom of the ring. The beam emitter sits in
  // the rim at the base.
  // Local frame: ring in the XY plane, axis along Z (the face looks down +Z); a point is (Rc + rho) round the axis
  // at angle a, z along it.
  const QS = { Rc: 124, H: 31, D: 24, N: 360 };
  // half the cross-section, (rho, z), from the rim round the +z side to the floor of the inner channel; mirrored
  // for -z. A rounded superellipse, cut on the inside by the channel.
  const HALF = (() => {
    const { H, D } = QS, n = 2.7, pts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30 * PI, c = Math.cos(t), s = Math.sin(t), r = H * Math.sign(c) * Math.abs(c) ** (2 / n), z = D * Math.abs(s) ** (2 / n);
      if (r < 0 && z < 12.2) break;
      pts.push([r, z]);
    }
    pts.push([-29.4, 11.6], [-29.6, 10.6], [-24, 10], [-22.4, 9.2], [-22.2, 4], [-22.2, 0]);
    return pts;
  })();
  const loop = half => half.concat(half.slice(1, -1).reverse().map(([r, z]) => [r, -z]));

  // Sweep a closed (rho, z) loop round the axis from a0 to a1 in n steps. Normals are smooth round the ring and
  // along the section, except at corners sharper than about 35 degrees. Metre UVs on a 30 m tile.
  function sweep(prof, Rc, a0, a1, n) {
    const m = prof.length, P = [], Nn = [], U = [], len = [0], en = [], vn = [];
    for (let i = 1; i <= m; i++) { const a = prof[i - 1], b = prof[i % m]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    let area = 0; for (let i = 0; i < m; i++) { const a = prof[i], b = prof[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < m; i++) { const p = prof[i], q = prof[(i + 1) % m], dr = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dr, dz) || 1; en.push([sg * dz / L, -sg * dr / L]); }
    // per edge-end normals: blend with the neighbouring edge where the corner is soft
    for (let i = 0; i < m; i++) {
      const e = en[i], pv = en[(i - 1 + m) % m], nx = en[(i + 1) % m], soft = (a, b) => a[0] * b[0] + a[1] * b[1] > .82;
      const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
      vn.push([soft(e, pv) ? avg(e, pv) : e, soft(e, nx) ? avg(e, nx) : e]);
    }
    const e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3();
    for (let j = 0; j < n; j++) {
      const aa = a0 + (a1 - a0) * j / n, ab = a0 + (a1 - a0) * (j + 1) / n, ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
      for (let i = 0; i < m; i++) {
        const p = prof[i], q = prof[(i + 1) % m], [n0, n1] = vn[i];
        const A0 = [(Rc + p[0]) * ca, (Rc + p[0]) * sa, p[1]], A1 = [(Rc + q[0]) * ca, (Rc + q[0]) * sa, q[1]];
        const B0 = [(Rc + p[0]) * cb, (Rc + p[0]) * sb, p[1]], B1 = [(Rc + q[0]) * cb, (Rc + q[0]) * sb, q[1]];
        const nA0 = [n0[0] * ca, n0[0] * sa, n0[1]], nB0 = [n0[0] * cb, n0[0] * sb, n0[1]], nA1 = [n1[0] * ca, n1[0] * sa, n1[1]], nB1 = [n1[0] * cb, n1[0] * sb, n1[1]];
        const uA = aa * Rc / 30, uB = ab * Rc / 30, v0 = len[i] / 30, v1 = len[i + 1] / 30;
        let tri = [[A0, nA0, uA, v0], [B0, nB0, uB, v0], [B1, nB1, uB, v1], [A0, nA0, uA, v0], [B1, nB1, uB, v1], [A1, nA1, uA, v1]];
        e1.set(B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]); e2.set(B1[0] - A0[0], B1[1] - A0[1], B1[2] - A0[2]); fn.crossVectors(e1, e2);
        if (fn.x * nA0[0] + fn.y * nA0[1] + fn.z * nA0[2] < 0) tri = [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]];
        for (const [v, nn, u, w] of tri) { P.push(...v); Nn.push(...nn); U.push(u, w); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return g;
  }
  // The keel-fin: a blade in the ring's plane, canted back, rooted in the lower quarter of the rim, with a ridge
  // down its middle and knife edges. Faceted on purpose, so its edges catch the light.
  function finGeo() {
    const { Rc, H } = QS, Ro = Rc + H, polar = (a, r) => [Math.cos(a * PI / 180) * r, Math.sin(a * PI / 180) * r];
    const path = (pts, k) => { const out = [], seg = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
      for (let s = 0; s <= k; s++) { let d = tot * s / k, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const f = Math.min(1, d / seg[i]); out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]); } return out; };
    const tip = [70, -(Ro + 74)], K = 10;
    const outer = path([polar(-18, Ro - 12), polar(-36, Ro + 10), [98, -(Ro + 36)], tip], K);
    const back = path([polar(-96, Ro - 12), [6, -(Ro + 18)], [40, -(Ro + 50)], tip], K);
    const spine = path([polar(-57, Ro - 16), polar(-64, Ro + 14), [72, -(Ro + 46)], tip], K);
    const out = d => Math.max(0, Math.hypot(...d) - (Ro - 12));
    const zc = p => -6 - .3 * out(p);                                  // canted back, away from the face
    const P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    const V3 = (p, t) => [p[0], p[1], zc(p) + t];
    for (let i = 0; i < K; i++) {
      const ts = k => 5.5 * (1 - k / K) + .6, te = .3;
      for (const side of [1, -1]) for (const edge of [outer, back]) {
        const s0 = V3(spine[i], side * ts(i) / 2), s1 = V3(spine[i + 1], side * ts(i + 1) / 2), e0 = V3(edge[i], side * te / 2), e1 = V3(edge[i + 1], side * te / 2);
        quad(s0, e0, e1, s1);
      }
      for (const edge of [outer, back]) quad(V3(edge[i], te / 2), V3(edge[i + 1], te / 2), V3(edge[i + 1], -te / 2), V3(edge[i], -te / 2));
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    // both windings, so the faceted blade reads from either side without a winding check per quad
    const idx = []; for (let i = 0; i < P.length / 3; i += 3) idx.push(i, i + 1, i + 2, i, i + 2, i + 1);
    g.setIndex(idx); const n = g.toNonIndexed(); n.computeVertexNormals();
    const uv = []; const pa = n.attributes.position; for (let i = 0; i < pa.count; i++) uv.push(pa.getX(i) / 30, pa.getY(i) / 30);
    n.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return n;
  }
  // a blue street banner (blank event-style lettering, no real artwork), and a ONE WAY sign
  let bannerT = null, oneWayT = null;
  function bannerTex() {
    return bannerT || (bannerT = K.tex(K.cv(96, 240, g => {
      const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#3d68b0'); gr.addColorStop(1, '#203e78'); g.fillStyle = gr; g.fillRect(0, 0, 96, 240);
      g.fillStyle = 'rgba(235,242,255,.85)'; g.fillRect(14, 28, 68, 7); g.fillRect(20, 42, 56, 7); g.fillRect(24, 56, 48, 4);
      g.fillStyle = '#9fd0ff'; g.beginPath(); g.arc(48, 150, 26, 0, 2 * Math.PI); g.fill(); g.fillStyle = '#16294f'; g.fillRect(0, 196, 96, 44);
    })));
  }
  function oneWayTex() {
    return oneWayT || (oneWayT = K.tex(K.cv(240, 84, g => {
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 240, 84); g.fillStyle = '#111'; g.fillRect(4, 4, 232, 76); g.fillStyle = '#f4f4f0';
      g.beginPath(); g.moveTo(14, 42); g.lineTo(50, 14); g.lineTo(50, 30); g.lineTo(226, 30); g.lineTo(226, 54); g.lineTo(50, 54); g.lineTo(50, 70); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 140, 43);
    })));
  }
  // Fine panel lines and subtle weathering, multiplied over the dark gunmetal.
  let plateTex = null;
  function hullTex() {
    if (plateTex) return plateTex;
    const R = rng(1801);
    plateTex = K.tex(K.cv(1024, 1024, g => {
      g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 9; i++) { const x = R() * 1024, y = R() * 1024, r = 120 + R() * 260, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < .5 ? 'rgba(40,36,32,.10)' : 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 30000; i++) { const v = 170 + R() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},.12)`; g.fillRect(R() * 1024, R() * 1024, 1 + R() * 2, 1); }
      // long panels in rows, hairline seams; a few hatches and access plates
      g.lineWidth = 1.5;
      for (let y = 0; y < 1024; y += 128) {
        g.strokeStyle = 'rgba(25,25,28,.42)'; g.beginPath(); g.moveTo(0, y + .5); g.lineTo(1024, y + .5); g.stroke();
        let x = -R() * 200;
        while (x < 1024) { const w = 140 + R() * 300; g.beginPath(); g.moveTo(x + .5, y); g.lineTo(x + .5, y + 128); g.stroke();
          if (R() < .5) { const sy = y + 20 + R() * 80; g.strokeStyle = 'rgba(25,25,28,.25)'; g.beginPath(); g.moveTo(x, sy); g.lineTo(x + w, sy); g.stroke(); g.strokeStyle = 'rgba(25,25,28,.42)'; }
          if (R() < .3) { const hw = 20 + R() * 40, hh = 14 + R() * 30; g.strokeStyle = 'rgba(25,25,28,.35)'; g.strokeRect(x + 10 + R() * (w - hw - 20), y + 14 + R() * (100 - hh), hw, hh); g.strokeStyle = 'rgba(25,25,28,.42)'; }
          x += w; }
      }
      for (let i = 0; i < 26; i++) { const x = R() * 1024, y = R() * 1024, gr = g.createLinearGradient(0, y, 0, y + 160 + R() * 200); gr.addColorStop(0, 'rgba(30,26,22,.12)'); gr.addColorStop(1, 'rgba(30,26,22,0)'); g.fillStyle = gr; g.fillRect(x, y, 6 + R() * 18, 360); }
      g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1; for (let i = 0; i < 220; i++) { const x = R() * 1024, y = R() * 1024; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 40, y + (R() - .5) * 6); g.stroke(); }
    }));
    plateTex.wrapS = plateTex.wrapT = T.RepeatWrapping; plateTex.anisotropy = 8;
    return plateTex;
  }

  function qship(S, o = {}) {
    const { Rc, H, N } = QS, Ro = Rc + H, g = new T.Group(); g.name = 'Q-ship';
    const map = hullTex(), hullM = std('#45484c', .36, .72, { map, bumpMap: map, bumpScale: .012, envMapIntensity: 1.1 });
    const hull = new T.Mesh(sweep(loop(HALF), Rc, 0, 2 * PI, N), hullM); hull.castShadow = hull.receiveShadow = true; g.add(hull);
    const fin = new T.Mesh(finGeo(), std('#3e4145', .32, .75, { map, bumpMap: map, bumpScale: .01, envMapIntensity: 1.2 })); fin.castShadow = fin.receiveShadow = true; fin.rotation.z = o.fin || 0; g.add(fin);

    const mat4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), s4 = new T.Vector3(), p4 = new T.Vector3();
    // a part at angle a, radial offset rho, axial z; local x out, y round, z along the axis
    const place = (a, rho, z, sx = 1, sy = 1, sz = 1) => { e4.set(0, 0, a); q4.setFromEuler(e4); p4.set((Rc + rho) * Math.cos(a), (Rc + rho) * Math.sin(a), z); s4.set(sx, sy, sz); return mat4.compose(p4, q4, s4).clone(); };
    const cube = new T.BoxGeometry();
    // the toothed mechanism in the channel: dark teeth over an amber-orange glow
    const teeth = new T.InstancedMesh(cube, std('#26272a', .45, .7), 300);
    for (let k = 0; k < 300; k++) teeth.setMatrixAt(k, place(k / 300 * 2 * PI, -24.6, 0, 4.6, 1.15, 17));
    teeth.receiveShadow = true; g.add(teeth);
    const glowM = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.05, .28), fog: false });
    const glow = new T.Mesh(sweep([[-22.3, 9.4], [-22.3, -9.4], [-22.6, -9.4], [-22.6, 9.4]], Rc, 0, 2 * PI, 300), glowM); g.add(glow);
    // running streaks along both lips of the channel, and a dimmer pair on the faces near the hole
    const lights = [], base = [], hot = new T.Color(2.8, 1.25, .35), dim = new T.Color(1.7, .7, .2);
    for (let k = 0; k < 240; k++) { if (k % 5 === 4) continue; const a = (k + .5) / 240 * 2 * PI; for (const s of sides) { lights.push([place(a, -29.75, s * 11.1, .3, 2.6, .35), a]); base.push(hot); } }
    for (let k = 0; k < 120; k++) { if (k % 3 === 2) continue; const a = (k + .5) / 120 * 2 * PI; for (const s of sides) { lights.push([place(a, -26.8, s * 10.35, 4.6, 3.2, .14), a]); base.push(dim); } }
    const lim = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), lights.length);
    lights.forEach(([mm], k) => { lim.setMatrixAt(k, mm); lim.setColorAt(k, base[k]); }); g.add(lim);
    const cc = new T.Color();
    S.up(t => {
      for (let k = 0; k < lights.length; k++) { const a = lights[k][1]; lim.setColorAt(k, cc.copy(base[k]).multiplyScalar(.75 + .25 * Math.sin(t * .8 - a * 4))); }
      lim.instanceColor.needsUpdate = true; glowM.color.setRGB(2.6, 1.05, .28).multiplyScalar(.85 + .15 * Math.sin(t * 1.3));
    });
    // a warm glow hanging in the hole
    const halo = new T.PointLight('#ff9a48', 9, 160, 1.2); g.add(halo);

    // the emitter in the rim at the base: a sunk collar, an iris and the lens
    const A = SANCTUM.kit({ add: m => g.add(m) }), em = std('#3a3c40', .35, .75, { map });
    A.at(0, -Ro, 0, 0, () => {
      A.cyl('#ffffff', 0, .6, 0, 11, 3, em, 0, 0, 48);
      A.cyl('#222326', 0, -.9, 0, 9, 1.2, 'metal', 0, 0, 48);
      A.cyl('#ffc98a', 0, -1.55, 0, 7.4, .3, 'lit', 0, 0, 48);
      A.cyl('#1d1e21', 0, -1.65, 0, 6.6, .4, 'metal', 0, 0, 48);
      A.cyl('#fff0da', 0, -1.85, 0, 5, .25, 'lit', 0, 0, 48);
      for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; A.box('#2c2e31', Math.cos(a) * 8.2, -1, Math.sin(a) * 8.2, .7, 1.6, 2.6, 'metal', 0, -a); }
    });
    A.finish(false);
    g.userData = { bottom: -Ro - 2, outer: Ro, R: Rc, inner: Rc - H, finTip: -(Ro + 74) };
    return g;
  }

  // ---------------------------------------------------------------- the beam
  // A warm white shaft from the emitter to the roadway, amber at its fringes, to match the ship's orange light. level(): 0..1, idle to full (the descent).
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z); grp.name = 'beam';
    const add = (col, op) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const mk = (r0, r1, col, op) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, h, 40, 1, true), add(col, op)); m.position.y = h / 2; m.userData.op = op; grp.add(m); return m; };
    const tubes = [mk(1.3, 1.05, '#fff4e4', .42), mk(3.6, 3, '#ffd2a0', .085), mk(6.4, 4.8, '#ffb878', .03), mk(11, 7, '#ffa860', .01)];
    // pulses travelling down the shaft
    const ringG = new T.RingGeometry(.86, 1, 40); ringG.rotateX(-half);
    const pulses = []; for (let i = 0; i < 7; i++) { const m = new T.Mesh(ringG, add('#ffe6c8', .35)); grp.add(m); pulses.push(m); }
    // motes
    const n = 700, pos = new Float32Array(n * 3), seed = [], R = rng(18);
    for (let i = 0; i < n; i++) seed.push([R() * 6.283, .3 + R() * R() * 5.5, R()]);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pm = new T.PointsMaterial({ map: K.dotTex, color: '#ffe8cc', size: .6, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    grp.add(new T.Points(pg, pm));
    // the pool on the road and ripples running out from it
    const pool = new T.Mesh(new T.CircleGeometry(7, 48), add('#ffd0a0', .45)); pool.rotation.x = -half; pool.position.y = .12; grp.add(pool);
    const rip = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.RingGeometry(.9, 1, 48), add('#ffd8b0', .3)); m.rotation.x = -half; m.position.y = .15 + i * .01; grp.add(m); rip.push(m); }
    const Lg = new T.PointLight('#ffcf9a', 6, 60, 1.4); Lg.position.y = 4; grp.add(Lg);
    const Le = new T.PointLight('#ffd6a8', 6, 70, 1.3); Le.position.y = h - 6; grp.add(Le);
    S.add(grp);
    const footGlow = K.glow(S, '#ffdcb4', 20, x, y0 + 2, z, .45), topGlow = K.glow(S, '#fff0dc', 20, x, top - .5, z, .4);
    let level = .35;
    S.up(t => {
      const f = (.88 + .12 * Math.sin(t * 9) * Math.sin(t * 3.1)) * (.25 + .75 * level);
      tubes.forEach(m => m.material.opacity = m.userData.op * f);
      const down = level > .6;
      for (let i = 0; i < n; i++) {
        const [a, r, p] = seed[i], u = down ? 1 - (p + t * .07) % 1 : (p + t * .05) % 1, rr = r * (1 + .25 * Math.sin(t + p * 9));
        pos[i * 3] = Math.cos(a + t * .6) * rr; pos[i * 3 + 1] = u * h; pos[i * 3 + 2] = Math.sin(a + t * .6) * rr;
      }
      pg.attributes.position.needsUpdate = true; pm.opacity = .5 + .5 * level;
      pulses.forEach((m, i) => { const u = (i / pulses.length + t * .09) % 1; m.position.y = h * (1 - u); const r = 3.2 + 1.2 * u; m.scale.set(r, 1, r); m.material.opacity = .4 * level * Math.sin(u * PI); });
      rip.forEach((m, i) => { const u = (i / 3 + t * .35) % 1, r = 6 + u * 22; m.scale.set(r, r, 1); m.material.opacity = .32 * (1 - u) * (.3 + .7 * level); });
      pool.material.opacity = .25 + .3 * level;
      Lg.intensity = 3 + 6 * level * f; Le.intensity = 3 + 6 * level;
      footGlow.material.opacity = .25 + .35 * level; topGlow.material.opacity = .22 + .26 * level; topGlow.scale.setScalar(15 + 9 * level);
    });
    grp.userData.level = v => { level = v; };
    return grp;
  }

  // ---------------------------------------------------------------- dust round the ship
  // The ship drags the street's dust and litter up into its ring (Framestore: dust added "to show it pulling in the
  // debris"): a twisting updraft from the road to the keel, a slow ring of grit circling inside the hole, low dust
  // banks along the street under it, and haze hanging round the lower hull.
  function shipDust(S, q, at, F) {
    const R = rng(1804), dust = new T.Color('#cdbfa6');
    // updraft (world frame, round the beam's foot)
    const n1 = 900, p1 = new Float32Array(n1 * 3), s1 = [];
    for (let i = 0; i < n1; i++) s1.push([R() * 6.283, 4 + R() * 46, R(), .4 + R()]);
    const g1 = new T.BufferGeometry(); g1.setAttribute('position', new T.BufferAttribute(p1, 3));
    S.add(new T.Points(g1, new T.PointsMaterial({ map: K.dotTex, color: dust, size: .9, transparent: true, opacity: .55, depthWrite: false })));
    // grit circling in the hole (ring frame)
    const { Rc, H } = QS, n2 = 1400, p2 = new Float32Array(n2 * 3), s2 = [];
    for (let i = 0; i < n2; i++) s2.push([R() * 6.283, Rc - H - 2 - R() * R() * 34, (R() - .5) * 60, .02 + R() * .05]);
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(p2, 3));
    q.add(new T.Points(g2, new T.PointsMaterial({ map: K.dotTex, color: '#d8ccb4', size: 1.8, transparent: true, opacity: .45, depthWrite: false })));
    // haze puffs: banks along the street under the ship, and round the lower hull and keel
    const puffs = [];
    for (let i = 0; i < 26; i++) { const u = F[0] + (R() - .5) * 50, v = F[1] - 120 + R() * 170; puffs.push([...at(u, 3 + R() * 10, v), 40 + R() * 40]); }
    const hz = new T.BufferGeometry(), hp = new Float32Array(puffs.length * 3); puffs.forEach((p, i) => hp.set(p.slice(0, 3), i * 3));
    hz.setAttribute('position', new T.BufferAttribute(hp, 3));
    S.add(new T.Points(hz, new T.PointsMaterial({ map: K.smokeTex || K.dotTex, color: '#d9cfbc', size: 70, transparent: true, opacity: .2, depthWrite: false })));
    const hull = [];
    for (let i = 0; i < 30; i++) { const a = -PI / 2 + (R() - .5) * 1.4, r = Rc + H + 20 + R() * 50; hull.push((Math.cos(a) * r), Math.sin(a) * r, (R() - .5) * 60); }
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hull, 3));
    const hm = new T.Points(hg, new T.PointsMaterial({ map: K.smokeTex || K.dotTex, color: '#d4cab8', size: 110, transparent: true, opacity: .06, depthWrite: false })); q.add(hm);
    // litter and chunks lifting into the updraft
    const ch = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), std('#ffffff', .9), 70), cd = [], m = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), sv = new T.Vector3(), pv = new T.Vector3();
    for (let i = 0; i < 70; i++) { cd.push([R() * 6.283, 6 + R() * 34, R(), .2 + R() * .7]); ch.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'][i % 5])); }
    S.add(ch);
    const foot = at(F[0], 0, F[1]);
    S.up(t => {
      for (let i = 0; i < n1; i++) {
        const [a, r, p, sp] = s1[i], u = (p + t * .025 * sp) % 1, y = u * u * 98, rr = r * (1 - .55 * u), aa = a + t * .25 * sp + u * 5;
        p1[i * 3] = foot[0] + Math.cos(aa) * rr; p1[i * 3 + 1] = y; p1[i * 3 + 2] = foot[2] + Math.sin(aa) * rr;
      }
      g1.attributes.position.needsUpdate = true;
      for (let i = 0; i < n2; i++) { const [a, r, z, sp] = s2[i], aa = a + t * sp; p2[i * 3] = Math.cos(aa) * r; p2[i * 3 + 1] = Math.sin(aa) * r; p2[i * 3 + 2] = z + Math.sin(t * .3 + a * 7) * 2; }
      g2.attributes.position.needsUpdate = true;
      for (let i = 0; i < 70; i++) {
        const [a, r, p, s] = cd[i], u = (p + t * .02) % 1, aa = a + t * .3 + u * 4, rr = r * (1 - .5 * u);
        ee.set(t * .7 + p * 9, t * .5 + p * 4, p); qq.setFromEuler(ee); pv.set(foot[0] + Math.cos(aa) * rr, 1 + u * 96, foot[2] + Math.sin(aa) * rr); const k = s * Math.min(1, (1 - u) * 6); sv.set(k, k * (i % 5 === 4 ? .08 : .45), k);
        ch.setMatrixAt(i, m.compose(pv, qq, sv));
      }
      ch.instanceMatrix.needsUpdate = true;
      hm.rotation.z = t * .004;
    });
  }

  // ---------------------------------------------------------------- the scene
  SC.village.data = 'sanctum';
  SC.village.build = async function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, ry = Math.atan2(-Sx.t[1], Sx.t[0]);
    await SC._h.pause();
    // Thompson Street's centreline (u, measured on the road polygons) and the heroes' line on Bleecker at its corner.
    // After the film frame (the heroes turn the corner and look up the side street): the ring stands edge-on to Thompson,
    // its plane along the street just west of it (RU), low, its bottom about rooftop height, its emitter over
    // Washington Square South (W 4th Street) at RV. From the corner its near rim rises huge on the left.
    const TU = 151.75, RU = 106, RV = 248, FRONT = 150;
    S.streetCut = [[...st(45, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6], [...st(172, 0, 0).filter((_, i) => i !== 1), 34], [...st(TU, 0, 40).filter((_, i) => i !== 1), 26]];
    const B = await SC._h.baseA(S, D, 'village18', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 330, at: st(150, 0, 0) });
    await SC._h.pause();
    // Bleecker Street and Washington Square are the city's own (districts/greenwich.js); the stretch under the ship is left
    // clear for this scene's wrecks. The Sanctum comes from the MCU registry.
    const under = st(172, 0, 0), thom = st(TU, 0, 55), low = st(RU, 0, RV - 14);
    K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'], clear: [[under[0], under[2], 60], [thom[0], thom[2], 50], [low[0], low[2], 48]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .15 }) || {}).windowDisc;
    const A = SANCTUM.kit(S), R = rng(2018);

    await SC._h.pause();
    // --- the Q-ship, upright and edge-on to Thompson Street, its axis across the street (along Bleecker), the keel-fin
    // swung to the south side so it hangs toward the corner; the emitter 30 m over W 4th Street. It holds station with a
    // slow heave and a faint roll, its lights breathing round the ring.
    const q = qship(S, { fin: .7 }), qy = -q.userData.bottom + 30;
    const qc = st(RU, qy, RV);
    q.position.set(...qc); q.rotation.y = Math.atan2(Sx.t[0], Sx.t[1]);
    { const lx = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), q.rotation.y), vd = V(...st(0, 0, 1)).sub(V(...st(0, 0, 0))); if (lx.dot(vd) > 0) q.rotation.y += PI; }
    S.add(q); const qr = q.rotation.y;
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .25) * 1.2; q.rotation.z = Math.sin(t * .11) * .0025; q.rotation.y = qr; });
    const bp = st(RU, 0, RV), bm = beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom + .3);
    shipDust(S, q, st, [RU, RV]);

    await SC._h.pause();
    // --- wrecked and thrown cars between the two sides
    const wreck = [[126, -2.6, .5, 0], [131, 2.6, -.9, 0], [158.5, -4.6, 2.6, PI], [171, 5.4, .2, 0], [176, -5.2, .9, 0], [208, 3.6, -.6, 0], [216, -3.6, 1.9, 0]];
    wreck.forEach(([u, v, a, roll], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, ['sedan', 'taxi', 'suv', 'nv200', 'sedan', 'van', 'sedan'][i], x, z, ry + a, SANCTUM.CAR[i % SANCTUM.CAR.length], { rz: roll }); });
    await SC._h.pause();
    // parked cars along the curbs east of Thompson, left where they were
    for (let u = 162; u < 228; u += 6.3) for (const v of [Sx.curbN - 1.15, Sx.curbS + 1.15]) { if (R() < .3) continue; const [x, , z] = st(u, 0, v); SANCTUM.car(A, R() < .2 ? 'taxi' : R() < .3 ? 'suv' : 'sedan', x, z, ry + (R() - .5) * .3, SANCTUM.CAR[Math.floor(R() * 11)]); }
    await SC._h.pause();
    // debris: asphalt slabs, bricks, paper
    for (let i = 0; i < 160; i++) { const u = 146 + R() * 76, v = (R() - .5) * 16, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    for (let i = 0; i < 80; i++) { const u = 100 + R() * 130, v = (R() - .5) * 18, [x, , z] = st(u, 0, v); A.box('#ece8dc', x, .02, z, .3, .005, .22, 'cloth', 0, R() * 3, 0); }
    await SC._h.pause();
    // Thompson Street north of the corner, where they come down: two wrecks, slabs and paper
    [[TU - 2.2, 48, .3, 'taxi'], [TU + 2.3, 63, -.4, 'sedan']].forEach(([u, v, a, k], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, k, x, z, ry + half + a, SANCTUM.CAR[(i + 3) % SANCTUM.CAR.length]); });
    for (let i = 0; i < 120; i++) { const u = TU + (R() - .5) * 7, v = 10 + R() * 90, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    await SC._h.pause();
    // street furniture at the corner, after the film frame: light poles with blue banners, a ONE WAY sign, and the
    // corner's traffic signal on its mast arm (the head swings in the ship's wind, below)
    const pole = (u, v, h) => { const [x, , z] = st(u, 0, v); A.cyl('#3b3f3d', x, h / 2, z, .11, h, 'metal', 0, 0, 10); A.cyl('#3b3f3d', x, .25, z, .2, .5, 'metal', 0, 0, 10); return [x, z]; };
    const banner = (u, v, y) => { const bt = bannerTex(), m = new T.Mesh(new T.PlaneGeometry(.75, 1.9), new T.MeshStandardMaterial({ map: bt, roughness: .8, side: T.DoubleSide }));
      const [x, , z] = st(u + (u < TU ? .45 : -.45), 0, v); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; S.add(m); return m; };
    pole(147.2, 12, 8.5); pole(156.6, 34, 8.5); pole(147.2, 62, 8.5); pole(156.6, 86, 8.5);
    const banners = [banner(147.2, 12, 5.4), banner(156.6, 34, 5.4), banner(147.2, 62, 5.4), banner(156.6, 86, 5.4)];
    { const sg = new T.Mesh(new T.PlaneGeometry(.92, .32), new T.MeshStandardMaterial({ map: oneWayTex(), roughness: .6, side: T.DoubleSide })); const [x, , z] = st(156.6, 0, 33.85); sg.position.set(x, 2.7, z); sg.rotation.y = ry; S.add(sg); }
    const mast = pole(157.2, 11, 6.8); { const c = st(151.4, 6.6, 11); A.box('#3b3f3d', c[0], 6.6, c[2], 11.6, .16, .16, 'metal', 0, ry, 0); }
    const sig = new T.Group(); { const Ak = SANCTUM.kit({ add: m => sig.add(m) });
      for (const a of [0, PI / 2, PI, -PI / 2]) { const dx = Math.sin(a) * .26, dz = Math.cos(a) * .26; Ak.box('#b5672e', dx, -.62, dz, .34, 1.05, .34, 'matte', 0, a, 0); for (let k = 0; k < 3; k++) Ak.cyl(k === 0 ? '#ff3a24' : '#2a1a12', dx * 1.75, -.28 - k * .34, dz * 1.75, .1, .05, k === 0 ? 'lit' : 'matte', PI / 2, 0, 10); }
      Ak.box('#3b3f3d', 0, -.04, 0, .06, .1, .06, 'metal'); Ak.finish(false); }
    { const c = st(153.5, 0, 11); sig.position.set(c[0], 6.52, c[2]); sig.rotation.y = ry; S.add(sig); }
    await SC._h.pause();
    // grey dust and paper blowing down Thompson toward the corner, and banks of dust rolling along it
    const pn = 240, paper = new T.InstancedMesh(new T.PlaneGeometry(.28, .21), new T.MeshStandardMaterial({ color: '#eae6da', roughness: .9, side: T.DoubleSide }), pn), pd = [];
    for (let i = 0; i < pn; i++) pd.push([TU + (R() - .5) * 14, R() * 150, R() * R() * 14, R(), .6 + R() * .8]);
    S.add(paper);
    const gn = 2600, gp = new Float32Array(gn * 3), gd = [];
    for (let i = 0; i < gn; i++) gd.push([TU + (R() - .5) * 18, R() * 160, R() * R() * 22, R()]);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gp, 3));
    S.add(new T.Points(gg, new T.PointsMaterial({ color: '#6d6a64', map: K.dotTex, size: .16, transparent: true, opacity: .75, depthWrite: false })));
    const bn = 40, bk = new Float32Array(bn * 3), bd = [];
    for (let i = 0; i < bn; i++) bd.push([TU + (R() - .5) * 12, R() * 170, 2 + R() * 14, R()]);
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bk, 3));
    S.add(new T.Points(bg, new T.PointsMaterial({ color: '#a9a49b', map: K.smokeTex || K.dotTex, size: 26, transparent: true, opacity: .2, depthWrite: false })));
    { const pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), one = V(1, 1, 1);
      S.up(t => {
        for (let i = 0; i < pn; i++) { const [u, v0, y, p, s] = pd[i], v = 150 - ((150 - v0 + t * (5 + p * 7)) % 160), [x, , z] = st(u + Math.sin(t * .7 + p * 20) * 2, 0, v);
          pe.set(t * (2 + p * 3) + p * 9, t * 1.3 + p * 4, t * (1.5 + p) + p); pq.setFromEuler(pe); paper.setMatrixAt(i, pm.compose(V(x, .1 + y * (.6 + .4 * Math.sin(t * 1.1 + p * 7) ** 2), z), pq, one.set(s, s, s))); }
        paper.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < gn; i++) { const [u, v0, y, p] = gd[i], v = 160 - ((160 - v0 + t * (9 + p * 9)) % 170), [x, , z] = st(u + Math.sin(t + p * 30) * 1.5, 0, v); gp[i * 3] = x; gp[i * 3 + 1] = .2 + y + Math.sin(t * 1.7 + p * 11) * .8; gp[i * 3 + 2] = z; }
        gg.attributes.position.needsUpdate = true;
        for (let i = 0; i < bn; i++) { const [u, v0, y, p] = bd[i], v = 170 - ((170 - v0 + t * (2 + p * 2)) % 180), [x, , z] = st(u, 0, v); bk[i * 3] = x; bk[i * 3 + 1] = y; bk[i * 3 + 2] = z; }
        bg.attributes.position.needsUpdate = true;
        sig.rotation.z = 1.05 + Math.sin(t * 1.9) * .12 + Math.sin(t * 4.3) * .04; sig.rotation.x = Math.sin(t * 1.3) * .15;
        banners.forEach((b, i) => { b.rotation.x = .25 + Math.sin(t * 3 + i) * .18; });
      });
    }
    A.finish(true);

    await SC._h.pause();
    // --- cars Maw is holding in the air, turning slowly
    const lifted = [];
    for (const [u, v, y, k] of [[TU + 2.2, 24, 7.5, 'sedan'], [TU - 3, 28, 11.5, 'taxi'], [TU + 3.2, 16, 4.6, 'suv']]) {
      const g = new T.Group(); const Ak = SANCTUM.kit({ add: m => g.add(m) }); SANCTUM.car(Ak, k, 0, 0, 0, SANCTUM.CAR[Math.floor(R() * 11)]); Ak.finish(true);
      const [x, , z] = st(u, 0, v), r0 = [R() - .5, ry + R() * 2, R() - .5]; g.position.set(x, y, z); g.rotation.set(...r0); S.add(g); lifted.push([g, y, R() * 6, r0]);
    }
    const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 0), std('#fff', .9), 40), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler();
    const cdat = []; for (let i = 0; i < 40; i++) { cdat.push([TU + (R() - .5) * 10, 14 + R() * 20, 1 + R() * 12, .15 + R() * .5, R() * 6]); chunks.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90'][i % 4])); }
    chunks.castShadow = true; S.add(chunks);
    await SC._h.pause();
    // --- the arrival, on the camera loop's clock: Maw and Cull come down the beam from the emitter, step out to their
    // places, Maw lifts the cars; at the end of the loop the beam flares and takes them back up. A pinned camera beat
    // (?beat=) holds the moment it shows: 1 the descent, 2 just under the emitter, any other one the fight.
    const LOOP = 9 + 7 * 13, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
    const pin = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('beat') : null;
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = t => pin != null ? ({ 1: 11, 2: 6 }[pin] ?? 55) : still ? 55 : t % LOOP;
    const order = { maw: null, cullDown: null, cull: null };
    await SC._h.pause();
    // a point a fraction f of the way along a polyline of world points (east along W 4th, then down Thompson)
    const along = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { L.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); tot += L[i - 1]; }
      let d = f * tot, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; } const k = L[i] ? Math.min(1, d / L[i]) : 1; return [mix(pts[i][0], pts[i + 1][0], k), 0, mix(pts[i][2], pts[i + 1][2], k)]; };
    S.up(t => {
      const u = clock(t), hold = ss(u, 46, 50) * (1 - ss(u, LOOP - 4, LOOP - .5));
      const fall = 1 - ss(u, 3, 23), walk = ss(u, 23, 46), shown = Math.max(.001, ss(u, 0, 2.5) * (1 - ss(u, LOOP - 2.5, LOOP - .2)));
      bm.userData.level(Math.max(.35, 1 - ss(u, 22, 28), ss(u, LOOP - 3.5, LOOP - 1)));
      const yTop = qc[1] + q.userData.bottom - 4.5;
      if (order.maw) { const [g, path] = order.maw, p = along(path, walk); g.position.set(p[0], mix(.4, yTop, fall) * (1 - walk) + .4 * walk, p[2]); g.scale.set(.86 * shown, 1.1 * shown, .86 * shown); }
      if (order.cullDown) { const [g, s0] = order.cullDown; g.visible = u < 23; g.position.set(s0[0], mix(0, yTop - 1, fall), s0[2]); g.scale.setScalar(.99 * shown); }
      if (order.cull) { const [g, path] = order.cull, p = along(path, walk); g.visible = u >= 23; g.position.set(p[0], 0, p[2]); g.scale.setScalar(.99 * shown); }
      lifted.forEach(([g, y, p, r0], i) => { g.position.y = mix(0, y + Math.sin(t * .8 + p) * .6, hold); g.rotation.set(r0[0] * hold + Math.sin(t * .5 + p) * .4 * hold, r0[1] + t * .12 * (i % 2 ? 1 : -1) * hold, r0[2] * hold); });
      cdat.forEach(([u0, v, y, s, p], i) => { const [x, , z] = st(u0, 0, v); ce.set(t * .3 + p, t * .2 + p, p); cq.setFromEuler(ce); cm.compose(V(x, mix(.2, y + Math.sin(t + p) * .5, hold), z), cq, V(s, s * .6, s * .8).multiplyScalar(.2 + .8 * hold)); chunks.setMatrixAt(i, cm); });
      chunks.instanceMatrix.needsUpdate = true;
    });

    await SC._h.pause();
    // --- the fight: heroes at the Bleecker corner looking north up Thompson; the Black Order come down the street
    const face = (u0, v0, u1, v1) => { const a = st(u0, 0, v0), b = st(u1, 0, v1); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const fig = (fn, u, v, y, to, o) => { const [x, , z] = st(u, 0, v); return fn(S, x, z, { y, ry: face(u, v, to[0], to[1]), ...o }); };
    if (window.CH) {
      const at = (k, u, v, y, to, pose, o = {}) => { const [x, , z] = st(u, 0, v); return CH.figure(S, k, x, z, { y, ry: face(u, v, to[0], to[1]), pose, ...o }); };
      order.maw = [fig(maw, TU, 34, .4, [FRONT, 0], { pose: 'cast' }), [st(RU - 1.4, 0, RV), st(TU - .5, 0, RV - 1), st(TU, 0, 34)]];
      order.cullDown = [fig(cull, RU + 2, RV, 0, [FRONT, 0], { pose: 'stand' }), st(RU + 2, 0, RV)];
      order.cull = [fig(cull, 150.5, 18, 0, [FRONT, 0], { pose: 'run' }), [st(RU + 2.4, 0, RV - 1), st(TU + 1, 0, RV - 2), st(150.5, 0, 18)]];
      at('strange', FRONT, -1.6, 0, [TU, 34], 'cast');
      at('wong', FRONT - 1.4, 2.6, 0, [TU, 34], 'cast');
      at('ironman-mk50', TU + 1.5, 5.5, .9, [150.5, 18], 'hover');
      fig(banner, FRONT - 4, -5, 0, [150.5, 18], { pose: 'crouch' });
      await SC._h.pause();
      // Spider-Man swinging in over the corner on a line from the cornice
      const sp = at('spiderman', 154, -5.5, 12.5, [TU, 34], 'swing');
      { const a = st(154, 15.3, -5.5), b = st(139, 21.5, -8.6); K.lines(S, [[...a, ...b]], '#eef4ff', .9, false); }
      // people running down Thompson toward the corner (toward the opening camera) and west along Bleecker, away from
      // the ship (the light crowd build where no camera beat comes near)
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = TU + (R() - .5) * 6, v = 12 + R() * 60; at('civilian', u, v, 0, [u + (R() - .5) * 4, v - 30], 'run', { phase: R() * 6, lod: v > 45 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = 92 + R() * 50, v = (R() - .5) * 15; at('civilian', u, v, 0, [u - 30, v + (R() - .5) * 8], 'run', { phase: R() * 6, lod: u < 120 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 5; i++) { const u = 60 + R() * 30, v = (R() - .5) * 15; at('civilian', u, v, 0, [u + 20, v], 'watch', { lod: 1 }); }
    }
    await SC._h.pause();
    // shields: Strange's great mandala in front of the group, Wong's beside it
    const sh = (u, v, y, r, col, spin) => { const [x, , z] = st(u, 0, v); K.spell(S, x, y, z, r, { ry, col, spin }); };
    sh(FRONT, 0, 1.6, 1.6, '#ff9a30', .9);
    sh(FRONT - 1.4, 4, 1.5, 1.3, '#ffb042', -.7);

    await SC._h.pause();
    // --- dust and paper blowing west down Bleecker
    const n = 900, dpos = new Float32Array(n * 3), dd = [];
    for (let i = 0; i < n; i++) dd.push([R() * 140, (R() - .5) * 17, R() * R() * 9, R()]);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dpos, 3));
    S.add(new T.Points(dg, new T.PointsMaterial({ color: '#e9e3d4', map: K.dotTex, size: .07, transparent: true, opacity: .8, depthWrite: false })));
    S.up(t => { for (let i = 0; i < n; i++) { const [u0, v, y, p] = dd[i], u = 230 - ((u0 + t * (6 + p * 6)) % 140), [x, , z] = st(u, 0, v + Math.sin(t + p * 9) * .5); dpos[i * 3] = x; dpos[i * 3 + 1] = (y + Math.sin(t * 2 + p * 7)) * (u > 150 ? 1 : .6) + .2; dpos[i * 3 + 2] = z; } dg.attributes.position.needsUpdate = true; });
    K.haze(S, [st(TU, 6, 40), st(TU, 5, 20), st(TU - 3, 4, 8), st(TU, 8, 75), st(TU + 2, 7, 110), st(TU - 2, 10, 150), st(TU, 9, 200), st(RU + 10, 8, RV), st(140, 3, 1)], '#b8b3a9', 52, .34);

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Q-ship', ...st(RU, qc[1] + q.userData.outer + 20, RV));
    S.label('Thompson Street', ...st(151, 14, -12));

    await SC._h.pause();
    // --- camera. The opening reproduces the film frame: round the corner from Bleecker, at street level on Thompson's
    // east side, looking north up the side street with the ring's near rim and keel rising huge on the left through
    // the dust. The orbit pivots on a point 30 m down the line of sight, so the viewer's swing stays in the street.
    const eye = V(...st(TU + 1.5, 1.7, 6)), look = V(...st(TU - 4, 44, 100)).sub(eye).normalize();
    S.cam = cam(eye.toArray(), eye.clone().addScaledVector(look, 30).toArray(), 62); S.swing = .1;
    const lens = qc[1] + q.userData.bottom;
    SANCTUM.loop(S, [
      { p: st(RU + 30, 14, RV - 14), t: st(RU, 16, RV), fov: 44 },            // 1 Maw and Cull coming down the beam
      { p: st(RU + 46, 8, RV), t: st(RU, lens - 4, RV), fov: 42 },            // 2 the emitter in the rim
      { p: st(147.5, 1.9, -12), t: st(TU, 9, 30), fov: 50 },                  // 3 behind the heroes, Maw and Cull in the street
      { p: st(TU + 1.5, 1.7, 150), t: st(RU, 200, RV), fov: 72 },             // 4 up Thompson, under the ring, looking up at it
      { p: st(TU + 2.5, 2.1, 40), t: st(150.5, 5.2, 18), fov: 54 },           // 5 Maw holding the cars
      { p: st(-330, 120, 200), t: st(RU, 150, RV), fov: 55 },                 // 6 the wide, face-on from the west over the Village
      { p: st(TU + 40, 140, -380), t: st(RU, 150, RV), fov: 50 },             // 7 edge-on from the south, the keel toward us
    ]);
    S.near = .3;
    await SC._h.pause();
    // The establishing shot looks up from the street, past the viewer's usual polar limit: each view that shows this
    // scene lets the orbit go that far (as the Incursion does for its flat shot).
    const adopted = new WeakSet();
    S.up(() => { for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls && !adopted.has(v)) { adopted.add(v); v.controls.maxPolarAngle = PI * .8; v.controls.minDistance = Math.min(v.controls.minDistance, 10); if (v.home) v.cam.position.copy(v.home.p); } });
  };
  window.BLACKORDER = { maw, cull, qship, beam, banner };
})();
