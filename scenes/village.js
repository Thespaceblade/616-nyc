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
  // After the film (notes in the commit): an upright ring about 310 m across, standing over the Village "as tall
  // as a skyscraper", its band about 40 m deep radially and 48 m along the axis. The hull is one swept cross-section,
  // a raised spine on the outer rim, a grooved outer face, chamfered shoulders, side faces in proud and sunk
  // concentric bands, and an inner face with a recessed light channel ("light inside the hole"). It is armoured in
  // weathered gold-bronze plates over dark structure and hooped by heavy ribs, with raked blades on the rim. A clasp
  // pod clamps the lowest point of the ring (the tail that makes the "Q") and carries the beam emitter.
  // Local frame: ring in the XY plane, axis along Z; a point is (Rc + rho) round the axis at angle a, z along it.
  const QS = { Rc: 132, H: 20, D: 24, N: 288 };
  // half the cross-section, (rho, z), from the rim spine round the +z side to the inner channel; mirrored for -z
  const HALF = [[21.6, 0], [21.6, 2.4], [20, 3.6], [20, 12.5], [18.9, 13.6], [18.9, 16], [17.2, 18.4], [14.4, 22.4], [13.2, 24],
    [9, 24], [8.4, 22.8], [3.4, 22.8], [2.8, 24.6], [-3.4, 24.6], [-4, 22.8], [-9, 22.8], [-9.6, 24], [-13.2, 24],
    [-16.4, 20.8], [-18.8, 16.6], [-20, 14.6], [-20, 6.4], [-18.6, 5.2], [-18.6, 0]];
  // what each facet of HALF is: s spine, d dark structure, o outer plates, c chamfer, a side armour, r sunk band,
  // p proud band, k inner shoulder, i inner face, l light channel
  const FACET = 'sdoddccca' + 'drdpdrda' + 'ckkidl';
  const RIB = [[23, 0], [23, 14.2], [19.2, 20.4], [14.6, 25.6], [-13.4, 25.6], [-17.6, 21.6], [-21.1, 15.6], [-21.1, 0]];
  const loop = half => half.concat(half.slice(1, -1).reverse().map(([r, z]) => [r, -z]));
  const facetOf = (i, m) => { const h = HALF.length - 1; return i < h ? i : m - 1 - i; };   // mirrored facet -> its HALF facet

  // Sweep a closed (rho, z) loop round the axis from a0 to a1 in n steps: hard edges between facets, smooth round the
  // ring, metre UVs (12 m tiles), optional colour per (step, facet).
  function sweep(prof, Rc, a0, a1, n, col) {
    const m = prof.length, P = [], Nn = [], U = [], Cc = [], len = [0];
    for (let i = 1; i <= m; i++) { const a = prof[i - 1], b = prof[i % m]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    let area = 0; for (let i = 0; i < m; i++) { const a = prof[i], b = prof[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1, e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3();
    for (let j = 0; j < n; j++) {
      const aa = a0 + (a1 - a0) * j / n, ab = a0 + (a1 - a0) * (j + 1) / n, ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
      for (let i = 0; i < m; i++) {
        const p = prof[i], q = prof[(i + 1) % m], dr = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dr, dz) || 1, nr = sg * dz / L, nz = -sg * dr / L;
        const A0 = [(Rc + p[0]) * ca, (Rc + p[0]) * sa, p[1]], A1 = [(Rc + q[0]) * ca, (Rc + q[0]) * sa, q[1]];
        const B0 = [(Rc + p[0]) * cb, (Rc + p[0]) * sb, p[1]], B1 = [(Rc + q[0]) * cb, (Rc + q[0]) * sb, q[1]];
        const nA = [nr * ca, nr * sa, nz], nB = [nr * cb, nr * sb, nz], uA = aa * Rc / 12, uB = ab * Rc / 12, v0 = len[i] / 12, v1 = len[i + 1] / 12;
        let tri = [[A0, nA, uA, v0], [B0, nB, uB, v0], [B1, nB, uB, v1], [A0, nA, uA, v0], [B1, nB, uB, v1], [A1, nA, uA, v1]];
        e1.set(B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]); e2.set(B1[0] - A0[0], B1[1] - A0[1], B1[2] - A0[2]); fn.crossVectors(e1, e2);
        if (fn.x * nA[0] + fn.y * nA[1] + fn.z * nA[2] < 0) tri = [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]];
        const c = col ? col(j, i) : null;
        for (const [v, nn, u, w] of tri) { P.push(...v); Nn.push(...nn); U.push(u, w); if (c) Cc.push(c.r, c.g, c.b); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    if (col) g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    return g;
  }
  // A rib: the RIB loop swept over a short arc, closed at both ends (the hull hides the inside of the caps).
  function ribGeo(w) {
    const Rc = QS.Rc, h = w / 2 / (Rc + 20), prof = loop(RIB), side = sweep(prof, Rc, -h, h, 1);
    const tri = T.ShapeUtils.triangulateShape(prof.map(p => new T.Vector2(p[0], p[1])), []);
    const P = Array.from(side.attributes.position.array), Nn = Array.from(side.attributes.normal.array), U = Array.from(side.attributes.uv.array);
    for (const a of [-h, h]) {
      const c = Math.cos(a), s = Math.sin(a), n = a < 0 ? [s, -c, 0] : [-s, c, 0];
      for (const t of tri) {
        const v = t.map(k => new T.Vector3((Rc + prof[k][0]) * c, (Rc + prof[k][0]) * s, prof[k][1]));
        const fn = new T.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]));
        const o = fn.x * n[0] + fn.y * n[1] + fn.z * n[2] < 0 ? [0, 2, 1] : [0, 1, 2];
        for (const k of o) { P.push(v[k].x, v[k].y, v[k].z); Nn.push(...n); U.push(prof[t[k]][0] / 12, prof[t[k]][1] / 12); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return g;
  }
  // A raked blade for the rim: base along the axis, leaning aft, thinning to its tip. Local x out, y across, z along.
  function bladeGeo() {
    const b = [[0, -.8, -9], [0, .8, -9], [0, .8, 9], [0, -.8, 9]], t = [[8, -.25, 1], [8, .25, 1], [8, .25, 6.5], [8, -.25, 6.5]], v = b.concat(t);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3));
    g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
  }
  // Hull plating: seams, hatches, rivets, scorch and streaks, multiplied over each plate's own colour.
  let plateTex = null;
  function hullTex() {
    if (plateTex) return plateTex;
    const R = rng(1801);
    plateTex = K.tex(K.cv(512, 512, g => {
      g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26000; i++) { const v = 150 + R() * 105 | 0; g.fillStyle = `rgba(${v},${v},${v},.18)`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
      // rows of plates of uneven length, each with a faint bevel
      for (let y = 0; y < 512; y += 64) {
        let x = -R() * 80;
        while (x < 512) {
          const w = 50 + R() * 120, l = R();
          g.fillStyle = l < .3 ? 'rgba(0,0,0,.10)' : l > .8 ? 'rgba(255,245,220,.10)' : 'rgba(0,0,0,0)'; g.fillRect(x, y, w, 64);
          g.fillStyle = 'rgba(20,16,12,.55)'; g.fillRect(x, y, 3, 64); g.fillRect(x, y, w, 3);
          g.fillStyle = 'rgba(255,250,235,.22)'; g.fillRect(x + 3, y + 3, w - 3, 1.5); g.fillRect(x + 3, y + 3, 1.5, 61);
          if (R() < .35) { const hw = 14 + R() * 26, hh = 10 + R() * 20, hx = x + 8 + R() * (w - hw - 12), hy = y + 10 + R() * (44 - hh); g.strokeStyle = 'rgba(15,12,10,.45)'; g.lineWidth = 2; g.strokeRect(hx, hy, hw, hh); }
          g.fillStyle = 'rgba(25,20,15,.5)'; for (let k = x + 8; k < x + w - 4; k += 9) { g.fillRect(k, y + 6, 2, 2); g.fillRect(k, y + 57, 2, 2); }
          x += w;
        }
      }
      // weathering: soot and rain streaks, scuffs
      for (let i = 0; i < 40; i++) { const x = R() * 512, y = R() * 512, gr = g.createLinearGradient(0, y, 0, y + 90 + R() * 120); gr.addColorStop(0, 'rgba(30,24,18,.22)'); gr.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = gr; g.fillRect(x, y, 8 + R() * 26, 210); }
      for (let i = 0; i < 18; i++) { const x = R() * 512, y = R() * 512, r = 20 + R() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(20,16,12,.25)'); q.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.strokeStyle = 'rgba(255,248,230,.16)'; g.lineWidth = 1; for (let i = 0; i < 160; i++) { const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 30, y + (R() - .5) * 8); g.stroke(); }
    }));
    plateTex.wrapS = plateTex.wrapT = T.RepeatWrapping; plateTex.anisotropy = 8;
    return plateTex;
  }

  function qship(S, o = {}) {
    const { Rc, H, N } = QS, g = new T.Group(); g.name = 'Q-ship';
    const R = rng(616), map = hullTex();
    const pal = {
      gold: ['#ab925e', '#b69b63', '#a08858', '#c0a56c', '#988257'], bronze: ['#8a7552', '#937c58', '#7c6a4c', '#99845c', '#836f51', '#74654b'],
      dark: ['#2f2a25', '#38322b', '#28241f'], gun: ['#524b40', '#5c5447', '#4a443b', '#443e36'], inner: ['#685a46', '#71614d', '#5e5140', '#55493a'],
    };
    const pick = (a, k) => a[((k % a.length) + a.length) % a.length];
    const tone = new Map();
    const C0 = new T.Color();
    // plates: each band is cut into plates of its own width, staggered band to band; every plate has its own tone
    const hullCol = (j, i) => {
      const f = facetOf(i, loopHull.length), kind = FACET[f], side = i < HALF.length - 1 ? 1 : -1;
      const w = { s: 2, d: 6, o: 3, c: 4, a: 3, r: 2, p: 4, k: 3, i: 3, l: 6 }[kind], plate = Math.floor((j + f * 1.7) / w);
      const key = kind + f + side + ':' + plate;
      if (!tone.has(key)) { const r = R(); tone.set(key, [Math.floor(r * 97), .82 + R() * .26]); }
      const [k, v] = tone.get(key);
      const set = kind === 's' || kind === 'p' ? pal.gold : kind === 'd' || kind === 'r' || kind === 'l' ? pal.dark : kind === 'c' ? (plate % 3 ? pal.bronze : pal.gun) : kind === 'k' ? pal.gun : kind === 'i' ? pal.inner : pal.bronze;
      return C0.set(pick(set, k)).multiplyScalar(v).clone();
    };
    const loopHull = loop(HALF);
    const hullM = std('#ffffff', .52, .45, { vertexColors: true, map, bumpMap: map, bumpScale: .025 });
    const hull = new T.Mesh(sweep(loopHull, Rc, 0, 2 * PI, N, hullCol), hullM); hull.castShadow = hull.receiveShadow = true; g.add(hull);

    const mat4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), s4 = new T.Vector3(), p4 = new T.Vector3(), zAx = new T.Vector3(0, 0, 1);
    // place a part at angle a, radial offset rho, axial z; local x out, y round, z along the axis
    const place = (a, rho, z, sx = 1, sy = 1, sz = 1, rx = 0) => { e4.set(rx, 0, a, 'ZXY'); q4.setFromEuler(e4); p4.set((Rc + rho) * Math.cos(a), (Rc + rho) * Math.sin(a), z); s4.set(sx, sy, sz); return mat4.compose(p4, q4, s4); };
    const inst = (geo, m, list, shadow = false) => {
      const im = new T.InstancedMesh(geo, m, list.length);
      list.forEach(([mm, c], k) => { im.setMatrixAt(k, mm); im.setColorAt(k, C0.set(c)); });
      im.castShadow = shadow; im.receiveShadow = true; g.add(im); return im;
    };
    const POD = -PI / 2, nearPod = a => Math.abs(((a - POD + 3 * PI) % (2 * PI)) - PI) < .2;

    // heavy ribs every 10 degrees, light straps between them
    const ribM = std('#ffffff', .46, .5, { map, bumpMap: map, bumpScale: .02 }), ribs = [];
    for (let k = 0; k < 36; k++) ribs.push([new T.Matrix4().makeRotationZ(k * PI / 18), pick(pal.gold, k * 3 + (k >> 2))]);   // the rib is built at the ring's radius
    inst(ribGeo(2.8), ribM, ribs, true);
    const cube = new T.BoxGeometry(), plateM = std('#ffffff', .55, .45, { map, bumpMap: map, bumpScale: .02 }), straps = [], plates = [];
    for (let k = 0; k < 144; k++) {
      if (k % 4 === 0) continue;
      const a = k * PI / 72, c = pick(pal.bronze, k);
      for (const s of sides) straps.push([place(a, 0, s * 25.1, 22.5, .9, 1).clone(), c]);
      straps.push([place(a, 20.35, 7.9, .7, .9, 8.6).clone(), pick(pal.gun, k)], [place(a, 20.35, -7.9, .7, .9, 8.6).clone(), pick(pal.gun, k + 1)]);
      straps.push([place(a, -20.3, 10.5, .6, .8, 7.6).clone(), pick(pal.gun, k)], [place(a, -20.3, -10.5, .6, .8, 7.6).clone(), pick(pal.gun, k + 2)]);
    }
    // armour plates and machinery on every face, sized to the band they sit on
    const BANDS = [[9.4, 12.8, 24], [3.8, 8, 22.8], [-3, 2.4, 24.6], [-8.6, -4.4, 22.8], [-12.8, -10, 24]];
    for (const s of sides) for (let k = 0; k < 950; k++) {
      const a = R() * 2 * PI, [r0, r1, bz] = BANDS[Math.floor(R() * 5)], w = r1 - r0, rw = w * (.35 + R() * .55), th = .25 + R() * .6;
      const rho = r0 + rw / 2 + R() * (w - rw), tw = 2 + R() * 7;
      plates.push([place(a, rho, s * (bz + th / 2), rw, tw, th).clone(), R() < .15 ? pick(pal.gold, k) : R() < .45 ? pick(pal.gun, k) : R() < .2 ? pick(pal.dark, k) : pick(pal.bronze, k)]);
    }
    for (let k = 0; k < 420; k++) { const a = R() * 2 * PI, z = (4.4 + R() * 7.4) * (R() < .5 ? -1 : 1), th = .3 + R() * .7; plates.push([place(a, 20 + th / 2, z, th, 2 + R() * 6, 1.5 + R() * 3.5).clone(), R() < .3 ? pick(pal.gold, k) : pick(pal.bronze, k)]); }
    for (let k = 0; k < 320; k++) { const a = R() * 2 * PI, z = (7.2 + R() * 6.6) * (R() < .5 ? -1 : 1), th = .3 + R() * .6; plates.push([place(a, -20 - th / 2, z, th, 2 + R() * 5, 1.2 + R() * 3).clone(), R() < .5 ? pick(pal.inner, k) : pick(pal.gun, k)]); }
    inst(cube, plateM, straps.concat(plates));

    // blades on the rim, a tall one on every rib, a short one between; none over the clasp
    const blades = [];
    for (let k = 0; k < 72; k++) {
      const a = k * PI / 36; if (nearPod(a)) continue;
      const big = k % 2 === 0, sc = big ? 1 : .55;
      blades.push([place(a, big ? 22.9 : 21.5, 0, sc, 1, big ? 1 : .7).clone(), big ? pick(pal.gold, k) : pick(pal.bronze, k)]);
    }
    inst(bladeGeo(), std('#ffffff', .42, .7, { map }), blades, true);

    // lights: the channel round the inner face, port slots in the outer grooves and the sunk side bands, and
    // running lights at the blade roots. Pale blue-white, breathing slowly round the ring.
    const lights = [], base = [];
    const cool = new T.Color(1.5, 1.95, 2.6), pale = new T.Color(1.15, 1.45, 1.9), warm = new T.Color(2.4, 1.6, .8);
    for (let k = 0; k < 144; k++) { if (k % 4 === 0) continue; const a = (k + .5) * PI / 72; lights.push([place(a, -18.75, 0, .2, 3.6, 3.4).clone(), a]); base.push(cool); }
    for (let k = 0; k < 72; k++) { const a = (k + .5) * PI / 36; for (const s of sides) { lights.push([place(a, 18.98, s * 14.8, .16, 2.4, 1.1).clone(), a]); base.push(pale); } }
    for (let k = 0; k < 72; k++) { const a = (k + .25) * PI / 36; for (const s of sides) { lights.push([place(a, -6.5, s * 22.86, 3.4, .45, .14).clone(), a]); base.push(pale); } }
    for (let k = 0; k < 36; k++) { const a = k * PI / 18 + .013; if (nearPod(a)) continue; for (const s of sides) { lights.push([place(a, 23.1, s * 7, .3, 1, .9).clone(), a]); base.push(warm); } }
    const lightM = new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), lim = new T.InstancedMesh(cube, lightM, lights.length);
    lights.forEach(([mm], k) => { lim.setMatrixAt(k, mm); lim.setColorAt(k, base[k]); });
    g.add(lim);
    const cc = new T.Color();
    S.up(t => { for (let k = 0; k < lights.length; k++) { const a = lights[k][1]; lim.setColorAt(k, cc.copy(base[k]).multiplyScalar(.78 + .22 * Math.sin(t * .7 - a * 3))); } lim.instanceColor.needsUpdate = true; });

    // the clasp pod on the lowest point, with the beam emitter in its keel
    const A = SANCTUM.kit({ add: m => g.add(m) }), y0 = -(Rc + H);
    const G = k => pick(pal.gold, k), B = k => pick(pal.bronze, k), D = k => pick(pal.dark, k), U = k => pick(pal.gun, k);
    A.at(0, y0, 0, 0, () => {
      A.box(U(0), 0, -2.6, 0, 62, 7, 55, 'metal');                                              // the saddle
      for (const s of sides) {
        // cheeks clamping the ring's side faces: trapezoids, broad at the keel, with sunk bands and a gold cap
        A.box(B(1), 0, 7, s * 26.6, 44, 22, 3.2, 'metal');
        for (const e of sides) A.wedgeBox(B(1), e * 27.5, 7, s * 26.6, 3.2, 22, 11, 'metal', 0, e * half, 0);
        A.box(G(2), 0, 18.6, s * 26.5, 44.6, 1.6, 3.8, 'metal');
        for (const [y, w] of [[2.5, 52], [8, 46], [13.5, 41]]) A.box(D(y), 0, y, s * 28.25, w, 1.3, .5, 'metal');
        for (let k = -2; k <= 2; k++) A.box(G(k), k * 9, -1.2, s * 28.4, 5.6, .9, .9, 'metal');
        for (const x of [-17, 17]) A.box(G(4), x, 8, s * 27.6, 2, 21, 2.6, 'metal');
      }
      A.at(0, -11.5, 0, 0, () => A.frustum(D(1), 0, 0, 0, 52, 11, 48, .62, 'metal'), PI);      // keel, narrowing down
      for (const s of sides) A.at(0, -11.5, s * 22.5, 0, () => A.box(B(5), 0, 0, 0, 44, 1.4, 10.5, 'metal'), s * -.5);
      for (const s of sides) { A.box(U(2), s * 27, -8, 0, 9, 11, 40, 'metal'); A.wedgeBox(B(2), s * 32.5, -8, 0, 11, 2, 40, 'metal', 0, 0, s * half); for (let k = -3; k <= 3; k++) A.box(D(k), s * 31.6, -8 + (k % 2) * 2.6, k * 5.4, .6, 2.2, 3.6); }
      A.box(B(4), 0, -17.6, 0, 30, 2.4, 27, 'metal');
      A.box(G(5), 0, -19.2, 0, 24, 1, 22, 'metal');
      // the emitter: stepped collar, a ring of vanes, a glowing iris and lens
      A.cyl(U(3), 0, -20.6, 0, 10.5, 2, 'metal', 0, 0, 48);
      A.cyl(D(0), 0, -22, 0, 8.6, 1.4, 'metal', 0, 0, 48);
      A.cyl('#cfefff', 0, -22.9, 0, 7.1, .5, 'lit', 0, 0, 48);
      A.cyl(D(2), 0, -23.1, 0, 6.3, .6, 'metal', 0, 0, 48);
      A.cyl('#eefaff', 0, -23.5, 0, 4.8, .35, 'lit', 0, 0, 48);
      for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; A.box(G(k), Math.cos(a) * 9.4, -21.8, Math.sin(a) * 9.4, 1, 3.4, 4.2, 'metal', 0, -a); }
      for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 2 * PI; A.box(U(k), Math.cos(a) * 12.6, -19.6, Math.sin(a) * 12.6, 2.6, 3, 2.6, 'metal', 0, -a); }
      // lit seams on the keel and cheeks
      for (const s of sides) { A.box('#bfe6ff', 0, -13.4, s * 20.6, 34, .35, .2, 'lit'); A.box('#bfe6ff', 0, 1.2, s * 28.3, 58, .3, .2, 'lit'); }
      for (const s of sides) A.box('#ffcf8f', s * 31.7, -12.6, 0, .2, .3, 30, 'lit');
    });
    // the pod's metal takes the hull's plating (a clone: the kit's own materials are shared site-wide)
    const podM = std('#ffffff', .5, .45, { map, bumpMap: map, bumpScale: .025 });
    A.finish(false).forEach(m => { if (m.material === A.M.metal) m.material = podM; });
    g.traverse(m => { if (m.isMesh && m !== hull) m.receiveShadow = true; });
    const lens = y0 - 23.7;
    g.userData = { bottom: lens, outer: Rc + 31, R: Rc, inner: Rc - H, lights: lim, base, lightsAt: lights.map(l => l[1]) };
    return g;
  }

  // ---------------------------------------------------------------- the beam
  // A pale blue-white shaft from the emitter to the roadway. level(): 0..1, idle to full (the descent).
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z); grp.name = 'beam';
    const add = (col, op) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const mk = (r0, r1, col, op) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, h, 40, 1, true), add(col, op)); m.position.y = h / 2; m.userData.op = op; grp.add(m); return m; };
    const tubes = [mk(1.3, 1.05, '#f2fdff', .42), mk(3.6, 3, '#a8dcff', .085), mk(6.4, 4.8, '#86c6ff', .03), mk(11, 7, '#7fbfff', .01)];
    // pulses travelling down the shaft
    const ringG = new T.RingGeometry(.86, 1, 40); ringG.rotateX(-half);
    const pulses = []; for (let i = 0; i < 7; i++) { const m = new T.Mesh(ringG, add('#d8f2ff', .35)); grp.add(m); pulses.push(m); }
    // motes
    const n = 700, pos = new Float32Array(n * 3), seed = [], R = rng(18);
    for (let i = 0; i < n; i++) seed.push([R() * 6.283, .3 + R() * R() * 5.5, R()]);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pm = new T.PointsMaterial({ map: K.dotTex, color: '#d6f1ff', size: .6, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    grp.add(new T.Points(pg, pm));
    // the pool on the road and ripples running out from it
    const pool = new T.Mesh(new T.CircleGeometry(7, 48), add('#a8dcff', .45)); pool.rotation.x = -half; pool.position.y = .12; grp.add(pool);
    const rip = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.RingGeometry(.9, 1, 48), add('#bfe6ff', .3)); m.rotation.x = -half; m.position.y = .15 + i * .01; grp.add(m); rip.push(m); }
    const Lg = new T.PointLight('#a6d8ff', 6, 60, 1.4); Lg.position.y = 4; grp.add(Lg);
    const Le = new T.PointLight('#bfe4ff', 6, 70, 1.3); Le.position.y = h - 6; grp.add(Le);
    S.add(grp);
    const footGlow = K.glow(S, '#bfe7ff', 20, x, y0 + 2, z, .45), topGlow = K.glow(S, '#e4f6ff', 20, x, top - .5, z, .4);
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
  function shipDust(S, q, at) {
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
    for (let i = 0; i < 26; i++) { const u = 150 + R() * 100, v = (R() - .5) * 40; puffs.push([...at(u, 3 + R() * 10, v), 40 + R() * 40]); }
    const hz = new T.BufferGeometry(), hp = new Float32Array(puffs.length * 3); puffs.forEach((p, i) => hp.set(p.slice(0, 3), i * 3));
    hz.setAttribute('position', new T.BufferAttribute(hp, 3));
    S.add(new T.Points(hz, new T.PointsMaterial({ map: K.smokeTex || K.dotTex, color: '#d9cfbc', size: 70, transparent: true, opacity: .2, depthWrite: false })));
    const hull = [];
    for (let i = 0; i < 30; i++) { const a = -PI / 2 + (R() - .5) * 2.2, r = Rc + (R() - .5) * 50; hull.push((Math.cos(a) * r), Math.sin(a) * r, (R() - .5) * 70); }
    for (let i = 0; i < 14; i++) { const a = R() * 6.283, r = Rc - H - 10 - R() * 30; hull.push(Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * 30); }
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hull, 3));
    const hm = new T.Points(hg, new T.PointsMaterial({ map: K.smokeTex || K.dotTex, color: '#d4cab8', size: 110, transparent: true, opacity: .16, depthWrite: false })); q.add(hm);
    // litter and chunks lifting into the updraft
    const ch = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), std('#ffffff', .9), 70), cd = [], m = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), sv = new T.Vector3(), pv = new T.Vector3();
    for (let i = 0; i < 70; i++) { cd.push([R() * 6.283, 6 + R() * 34, R(), .2 + R() * .7]); ch.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'][i % 5])); }
    S.add(ch);
    const foot = at(196, 0, 0);
    S.up(t => {
      for (let i = 0; i < n1; i++) {
        const [a, r, p, sp] = s1[i], u = (p + t * .025 * sp) % 1, y = u * u * 82, rr = r * (1 - .55 * u), aa = a + t * .25 * sp + u * 5;
        p1[i * 3] = foot[0] + Math.cos(aa) * rr; p1[i * 3 + 1] = y; p1[i * 3 + 2] = foot[2] + Math.sin(aa) * rr;
      }
      g1.attributes.position.needsUpdate = true;
      for (let i = 0; i < n2; i++) { const [a, r, z, sp] = s2[i], aa = a + t * sp; p2[i * 3] = Math.cos(aa) * r; p2[i * 3 + 1] = Math.sin(aa) * r; p2[i * 3 + 2] = z + Math.sin(t * .3 + a * 7) * 2; }
      g2.attributes.position.needsUpdate = true;
      for (let i = 0; i < 70; i++) {
        const [a, r, p, s] = cd[i], u = (p + t * .02) % 1, aa = a + t * .3 + u * 4, rr = r * (1 - .5 * u);
        ee.set(t * .7 + p * 9, t * .5 + p * 4, p); qq.setFromEuler(ee); pv.set(foot[0] + Math.cos(aa) * rr, 1 + u * 78, foot[2] + Math.sin(aa) * rr); const k = s * Math.min(1, (1 - u) * 6); sv.set(k, k * (i % 5 === 4 ? .08 : .45), k);
        ch.setMatrixAt(i, m.compose(pv, qq, sv));
      }
      ch.instanceMatrix.needsUpdate = true;
      hm.rotation.z = t * .004;
    });
  }

  // ---------------------------------------------------------------- the scene
  SC.village.data = 'sanctum';
  SC.village.build = function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, ry = Math.atan2(-Sx.t[1], Sx.t[0]);
    const BEAM = 196, FRONT = 150; // beam landing and the heroes' line, metres along Bleecker
    S.streetCut = [[...st(45, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6], [...st(172, 0, 0).filter((_, i) => i !== 1), 34]];
    const B = base(S, D, 'village18', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 330, at: st(150, 0, 0) });
    // Bleecker Street and Washington Square are the city's own (districts/greenwich.js); the stretch under the ship is left
    // clear for this scene's wrecks. The Sanctum comes from the MCU registry.
    const under = st(172, 0, 0);
    K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'], clear: [[under[0], under[2], 60]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .15 }) || {}).windowDisc;
    const A = SANCTUM.kit(S), R = rng(2018);

    // --- the Q-ship, upright, its axis down Bleecker so the street looks into the ring; the emitter 80 m over the road.
    // It holds station with a slow heave and a faint roll, its lights breathing round the ring.
    const q = qship(S), qy = -q.userData.bottom + 80;
    const qc = st(BEAM, qy, 0);
    q.position.set(...qc); q.rotation.y = Math.atan2(Sx.t[0], Sx.t[1]); S.add(q);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .25) * 1.2; q.rotation.z = Math.sin(t * .11) * .0025; });
    const bp = st(BEAM, 0, 0), bm = beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom + .3);
    shipDust(S, q, st);

    // --- wrecked and thrown cars between the two sides
    const wreck = [[126, -2.6, .5, 0], [131, 2.6, -.9, 0], [158.5, -4.6, 2.6, PI], [171, 5.4, .2, 0], [176, -5.2, .9, 0], [208, 3.6, -.6, 0], [216, -3.6, 1.9, 0]];
    wreck.forEach(([u, v, a, roll], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, ['sedan', 'taxi', 'suv', 'nv200', 'sedan', 'van', 'sedan'][i], x, z, ry + a, SANCTUM.CAR[i % SANCTUM.CAR.length], { rz: roll }); });
    // parked cars along the curbs east of Thompson, left where they were
    for (let u = 162; u < 228; u += 6.3) for (const v of [Sx.curbN - 1.15, Sx.curbS + 1.15]) { if (R() < .3) continue; const [x, , z] = st(u, 0, v); SANCTUM.car(A, R() < .2 ? 'taxi' : R() < .3 ? 'suv' : 'sedan', x, z, ry + (R() - .5) * .3, SANCTUM.CAR[Math.floor(R() * 11)]); }
    // debris: asphalt slabs, bricks, paper
    for (let i = 0; i < 160; i++) { const u = 146 + R() * 76, v = (R() - .5) * 16, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    for (let i = 0; i < 80; i++) { const u = 100 + R() * 130, v = (R() - .5) * 18, [x, , z] = st(u, 0, v); A.box('#ece8dc', x, .02, z, .3, .005, .22, 'cloth', 0, R() * 3, 0); }
    A.finish(true);

    // --- cars Maw is holding in the air, turning slowly
    const lifted = [];
    for (const [u, v, y, k] of [[172, -1.5, 7.5, 'sedan'], [178, 3, 11.5, 'taxi'], [166, 4, 4.6, 'suv']]) {
      const g = new T.Group(); const Ak = SANCTUM.kit({ add: m => g.add(m) }); SANCTUM.car(Ak, k, 0, 0, 0, SANCTUM.CAR[Math.floor(R() * 11)]); Ak.finish(true);
      const [x, , z] = st(u, 0, v), r0 = [R() - .5, ry + R() * 2, R() - .5]; g.position.set(x, y, z); g.rotation.set(...r0); S.add(g); lifted.push([g, y, R() * 6, r0]);
    }
    const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 0), std('#fff', .9), 40), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler();
    const cdat = []; for (let i = 0; i < 40; i++) { cdat.push([168 + R() * 16, (R() - .5) * 10, 1 + R() * 12, .15 + R() * .5, R() * 6]); chunks.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90'][i % 4])); }
    chunks.castShadow = true; S.add(chunks);
    // --- the arrival, on the camera loop's clock: Maw and Cull come down the beam from the emitter, step out to their
    // places, Maw lifts the cars; at the end of the loop the beam flares and takes them back up. A pinned camera beat
    // (?beat=) holds the moment it shows: 1 the descent, 2 just under the emitter, any other one the fight.
    const LOOP = 9 + 5 * 13, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
    const pin = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('beat') : null;
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = t => pin != null ? ({ 1: 11, 2: 6 }[pin] ?? 45) : still ? 45 : t % LOOP;
    const order = { maw: null, cullDown: null, cull: null };
    S.up(t => {
      const u = clock(t), hold = ss(u, 27, 31) * (1 - ss(u, LOOP - 4, LOOP - .5));
      const fall = 1 - ss(u, 3, 23), walk = ss(u, 23, 27.5), shown = Math.max(.001, ss(u, 0, 2.5) * (1 - ss(u, LOOP - 2.5, LOOP - .2)));
      bm.userData.level(Math.max(.35, 1 - ss(u, 22, 28), ss(u, LOOP - 3.5, LOOP - 1)));
      const yTop = qc[1] + q.userData.bottom - 4.5;
      if (order.maw) { const [g, s0, s1] = order.maw; g.position.set(mix(s0[0], s1[0], walk), mix(.4, yTop, fall) * (1 - walk) + .4 * walk, mix(s0[2], s1[2], walk)); g.scale.set(.86 * shown, 1.1 * shown, .86 * shown); }
      if (order.cullDown) { const [g, s0] = order.cullDown; g.visible = u < 23; g.position.set(s0[0], mix(0, yTop - 1, fall), s0[2]); g.scale.setScalar(.99 * shown); }
      if (order.cull) { const [g, s0, s1] = order.cull; g.visible = u >= 23; g.position.set(mix(s0[0], s1[0], walk), 0, mix(s0[2], s1[2], walk)); g.scale.setScalar(.99 * shown); }
      lifted.forEach(([g, y, p, r0], i) => { g.position.y = mix(0, y + Math.sin(t * .8 + p) * .6, hold); g.rotation.set(r0[0] * hold + Math.sin(t * .5 + p) * .4 * hold, r0[1] + t * .12 * (i % 2 ? 1 : -1) * hold, r0[2] * hold); });
      cdat.forEach(([u0, v, y, s, p], i) => { const [x, , z] = st(u0, 0, v); ce.set(t * .3 + p, t * .2 + p, p); cq.setFromEuler(ce); cm.compose(V(x, mix(.2, y + Math.sin(t + p) * .5, hold), z), cq, V(s, s * .6, s * .8).multiplyScalar(.2 + .8 * hold)); chunks.setMatrixAt(i, cm); });
      chunks.instanceMatrix.needsUpdate = true;
    });

    // --- the fight: heroes at Thompson Street facing east, the Black Order in the beam's pool
    const face = (u0, v0, u1, v1) => { const a = st(u0, 0, v0), b = st(u1, 0, v1); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const fig = (fn, u, v, y, to, o) => { const [x, , z] = st(u, 0, v); return fn(S, x, z, { y, ry: face(u, v, to[0], to[1]), ...o }); };
    if (window.CH) {
      const at = (k, u, v, y, to, pose, o = {}) => { const [x, , z] = st(u, 0, v); return CH.figure(S, k, x, z, { y, ry: face(u, v, to[0], to[1]), pose, ...o }); };
      order.maw = [fig(maw, 186, -.5, .4, [150, 0], { pose: 'cast' }), st(BEAM, 0, -1.4), st(186, 0, -.5)];
      order.cullDown = [fig(cull, BEAM, 2, 0, [150, 1], { pose: 'stand' }), st(BEAM, 0, 2)];
      order.cull = [fig(cull, 163, 2.5, 0, [150, 1], { pose: 'run' }), st(BEAM - 3, 0, 2.4), st(163, 0, 2.5)];
      at('strange', FRONT, -1.6, 0, [186, 0], 'cast');
      at('wong', FRONT - 1.4, 2.6, 0, [186, 2], 'cast');
      at('ironman-mk50', FRONT + 3.5, .8, .9, [163, 2.5], 'hover');
      fig(banner, FRONT - 9, 4.2, 0, [163, 2], { pose: 'crouch' });
      // Spider-Man swinging in over Thompson Street on a line from the cornice
      const sp = at('spiderman', 154, -5.5, 12.5, [186, 0], 'swing');
      { const a = st(154, 15.3, -5.5), b = st(139, 21.5, -8.6); K.lines(S, [[...a, ...b]], '#eef4ff', .9, false); }
      // people running west, away from the beam
      // (the light crowd build past 30 m behind the heroes, where no camera beat comes near)
      for (let i = 0; i < 16; i++) { const u = 92 + R() * 50, v = (R() - .5) * 15; at('civilian', u, v, 0, [u - 30, v + (R() - .5) * 8], 'run', { phase: R() * 6, lod: u < 120 ? 1 : 0 }); }
      for (let i = 0; i < 5; i++) { const u = 60 + R() * 30, v = (R() - .5) * 15; at('civilian', u, v, 0, [u + 20, v], 'watch', { lod: 1 }); }
    }
    // shields: Strange's great mandala in front of the group, Wong's beside it
    const sh = (u, v, y, r, col, spin) => { const [x, , z] = st(u, 0, v); K.spell(S, x, y, z, r, { ry: ry + half, col, spin }); };
    sh(FRONT + 1.6, -1.6, 1.6, 1.6, '#ff9a30', .9);
    sh(FRONT + .4, 2.6, 1.5, 1.3, '#ffb042', -.7);

    // --- dust and paper blowing west down Bleecker
    const n = 900, dpos = new Float32Array(n * 3), dd = [];
    for (let i = 0; i < n; i++) dd.push([R() * 140, (R() - .5) * 17, R() * R() * 9, R()]);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dpos, 3));
    S.add(new T.Points(dg, new T.PointsMaterial({ color: '#e9e3d4', map: K.dotTex, size: .07, transparent: true, opacity: .8, depthWrite: false })));
    S.up(t => { for (let i = 0; i < n; i++) { const [u0, v, y, p] = dd[i], u = 230 - ((u0 + t * (6 + p * 6)) % 140), [x, , z] = st(u, 0, v + Math.sin(t + p * 9) * .5); dpos[i * 3] = x; dpos[i * 3 + 1] = (y + Math.sin(t * 2 + p * 7)) * (u > 150 ? 1 : .6) + .2; dpos[i * 3 + 2] = z; } dg.attributes.position.needsUpdate = true; });
    K.haze(S, [st(190, 6, 0), st(165, 5, 2), st(140, 4, -2), st(210, 8, 3), st(120, 3, 1)], '#d8cfbd', 46, .3);

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Q-ship', ...st(BEAM, qc[1] + q.userData.outer + 20, 0));
    S.label('Thompson Street', ...st(151, 14, -12));

    // --- camera: the wide down Bleecker from above MacDougal, then into the street
    const aim = st(BEAM, 184, 0);
    S.cam = cam(st(-200, 72, -28), aim, 62); S.swing = .3;
    SANCTUM.loop(S, [
      { p: st(170, 30, -6), t: st(BEAM, 50, 0), fov: 42 },                    // 1 Maw and Cull coming down the beam
      { p: st(128, 52, -44), t: st(BEAM, 80, 0), fov: 40 },                   // 2 the clasp and the emitter
      { p: st(FRONT - 12, 1.9, -3.5), t: st(178, 9, 0), fov: 50 },            // 3 behind the heroes, Maw and Cull in the street
      { p: st(22, 1.6, 1.5), t: st(BEAM, 190, 0), fov: 64 },                  // 4 from the Sanctum's door, up Bleecker into the ring
      { p: st(190.5, 2.1, -3.2), t: st(172, 5.2, 1.2), fov: 54 },             // 5 Maw holding the cars
    ]);
    S.near = .3;
  };
  window.BLACKORDER = { maw, cull, qship, beam, banner };
})();
