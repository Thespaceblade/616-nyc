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
  // A vertical ring several hundred metres across: a deep box-section hull, chamfered at its four edges,
  // armoured in gold-grey plates over dark structure, its rim crowned with blade-like vanes; the bridge
  // and beam emitter hang under the lowest point. Local frame: ring in the XY plane, axis along Z.
  function qship(S, o = {}) {
    const Rc = o.R || 112, tr = o.t || 22, dz = o.d || 40, N = 180;
    const g = new T.Group(); g.name = 'Q-ship';
    const A = SANCTUM.kit({ add: m => g.add(m) });
    const R = rng(616);
    const bronze = ['#8a7a5a', '#7b6d52', '#94835f', '#6f6550'], gun = '#4f4b44', dark = '#24221e', gold = '#a88f5c', pale = '#b8a77f';
    const r0 = Rc - tr / 2, r1 = Rc + tr / 2, arc = 2 * PI / N, segW = 2 * PI * Rc / N;
    for (let i = 0; i < N; i++) {
      const a = (i + .5) * arc, major = i % 6 === 0, b = bronze[(i + (i >> 2)) % 4];
      A.at(Math.cos(a) * Rc, Math.sin(a) * Rc, 0, 0, () => {
        // structure core; local x radial (out), y tangential, z along the axis
        A.box(dark, 0, 0, 0, tr - 3, segW * 1.01, dz - 5);
        // outer and inner skins
        A.box(b, tr / 2 - 1, 0, 0, 2, segW * .96, dz - 6.5, 'metal');
        A.box(bronze[(i + 1) % 4], -tr / 2 + 1, 0, 0, 2, segW * .96, dz - 6.5, 'metal');
        // the two faces: three concentric bands, alternately proud and recessed, with grooves between
        for (const s of sides) {
          A.box(b, tr * .3, 0, s * (dz / 2 - .9), tr * .34, segW * .95, 1.8, 'metal');
          A.box(gun, 0, 0, s * (dz / 2 - 1.6), tr * .26, segW * .97, 1.8, 'metal');
          A.box(bronze[(i + 2) % 4], -tr * .3, 0, s * (dz / 2 - .7), tr * .34, segW * .95, 1.8, 'metal');
          for (const rr of [-tr * .15, tr * .15]) A.box(dark, rr, 0, s * (dz / 2 - .3), .5, segW, .8);
          if (major) A.box(gold, 0, segW / 2, s * (dz / 2 + .2), tr - 2, .8, 1.6, 'metal');
          if (i % 3 === 1) A.box('#ffd9a0', tr * .3, 0, s * (dz / 2 + .02), .25, segW * .5, .05, 'lit');
        }
        // chamfered edges of the section
        for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) A.box(gun, ex * (tr / 2 - 1.6), 0, ez * (dz / 2 - 1.6), 4.6, segW * .99, 2.2, 'metal', 0, 0, 0);
        for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) A.at(ex * (tr / 2 - 1.1), 0, ez * (dz / 2 - 1.1), 0, () => A.box(bronze[i % 4], 0, 0, 0, 3.2, segW * .98, 1.2, 'metal', 0, ex * ez * PI / 4, 0));
        // blade vanes crowning the outer rim, raked like turbine blades
        const vh = major ? 6.5 : [2.6, 3.8, 3.0, 4.2, 3.2][i % 5];
        A.box(major ? gold : b, tr / 2 + vh / 2, 0, 0, vh, .45, dz * (major ? .7 : .5), 'metal', .38, 0, 0);
        if (major) for (const s of sides) A.box(gold, tr / 2 + 2.2, 0, s * dz * .42, 4.4, .9, 3.4, 'metal');
        // inner rim: a rib per segment and a lit slot every third
        A.box(gun, -tr / 2 - .7, 0, 0, 1.4, .5, dz * .86, 'metal');
        if (i % 3 === 0) A.box('#ffcf8a', -tr / 2 - .05, segW * .3, 0, .1, .3, dz * .5, 'lit');
        // greebles on the faces
        if (R() < .6) { const s = R() < .5 ? -1 : 1; A.box(R() < .5 ? gun : dark, (R() - .5) * (tr - 6), (R() - .5) * segW * .7, s * (dz / 2 + .3), .6 + R() * 2, .5 + R() * 1.2, .8 + R() * .8, 'metal'); }
      }, 0, a);
    }
    // the bridge and emitter under the lowest point of the ring: stepped pod, fins, a downward lens
    A.at(0, -r1, 0, 0, () => {
      A.box(dark, 0, -3, 0, 30, 7, dz * .95);
      A.box(bronze[0], 0, -3.5, 0, 26, 6, dz * 1.02, 'metal');
      A.box(gun, 0, -8, 0, 18, 5, dz * .8, 'metal');
      A.box(bronze[2], 0, -11.5, 0, 11, 3.5, dz * .55, 'metal');
      for (const s of sides) { A.box(gold, s * 14.5, -4, 0, 1.4, 9, dz * 1.04, 'metal'); A.wedgeBox(bronze[1], s * 19, -3, 0, 9, 6, dz * .9, 'metal', 0, 0, s * half); A.box(gold, s * 6, -10, 0, .8, 5, dz * .6, 'metal'); }
      for (const s of sides) for (let k = -2; k <= 2; k++) A.box(dark, k * 4.5, -6.5, s * (dz * .4 + .2), 2.6, 2, .4);
      A.cap(gold, 0, -15, 0, 4.2, 4, 'metal', PI);
      A.cyl(gun, 0, -13.4, 0, 5, 1.2, 'metal');
      A.cyl('#eaf9ff', 0, -17.2, 0, 1.9, .4, 'lit');
      for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; A.box(gold, Math.cos(a) * 4.2, -14.5, Math.sin(a) * 4.2, .5, 3.2, 2.2, 'metal', 0, -a); }
    });
    A.finish(true);
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    g.userData = { bottom: -r1 - 17.4, outer: r1 + 9, R: Rc };
    return g;
  }

  // ---------------------------------------------------------------- the beam
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z);
    const mk = (r0, r1, col, op) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, h, 40, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.y = h / 2; grp.add(m); return m; };
    const core = mk(1.3, 1.1, '#e8fbff', .42), shaft = mk(3.2, 2.4, '#9fd8ff', .11), halo = mk(6.5, 4, '#7fc3ff', .035);
    // motes rising in the shaft
    const n = 500, pos = new Float32Array(n * 3), seed = [];
    const R = rng(18); for (let i = 0; i < n; i++) seed.push([R() * 6.283, R() * 2.8, R()]);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    grp.add(new T.Points(pg, new T.PointsMaterial({ map: K.dotTex, color: '#cfefff', size: .55, transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
    // the pool where it meets the road
    const pool = new T.Mesh(new T.CircleGeometry(6, 40), new T.MeshBasicMaterial({ color: '#a8dcff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -half; pool.position.y = .2; grp.add(pool);
    const L = new T.PointLight('#a6d8ff', 6, 70, 1.4); L.position.y = 5; grp.add(L);
    S.add(grp);
    K.glow(S, '#bfe7ff', 18, x, y0 + 2, z, .45);
    S.up(t => {
      for (let i = 0; i < n; i++) { const [a, r, p] = seed[i], u = (p + t * .08) % 1; pos[i * 3] = Math.cos(a + t * .7) * r; pos[i * 3 + 1] = u * h; pos[i * 3 + 2] = Math.sin(a + t * .7) * r; }
      pg.attributes.position.needsUpdate = true;
      const f = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 3.1); core.material.opacity = .42 * f; shaft.material.opacity = .11 * f; L.intensity = 6 * f;
    });
    return grp;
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

    // --- the Q-ship, upright, its axis down Bleecker so the street looks into the ring
    const q = qship(S), qy = -q.userData.bottom + 88;
    const qc = st(BEAM, qy, 0);
    q.position.set(...qc); q.rotation.y = Math.atan2(Sx.t[0], Sx.t[1]); S.add(q);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .25) * 1.2; });
    const bp = st(BEAM, 0, 0); beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom);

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
      const [x, , z] = st(u, 0, v); g.position.set(x, y, z); g.rotation.set(R() - .5, ry + R() * 2, R() - .5); S.add(g); lifted.push([g, y, R() * 6]);
    }
    const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 0), std('#fff', .9), 40), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler();
    const cdat = []; for (let i = 0; i < 40; i++) { cdat.push([168 + R() * 16, (R() - .5) * 10, 1 + R() * 12, .15 + R() * .5, R() * 6]); chunks.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90'][i % 4])); }
    chunks.castShadow = true; S.add(chunks);
    S.up(t => {
      lifted.forEach(([g, y, p], i) => { g.position.y = y + Math.sin(t * .8 + p) * .6; g.rotation.y += .002 * (i % 2 ? 1 : -1); g.rotation.x = Math.sin(t * .5 + p) * .4; });
      cdat.forEach(([u, v, y, s, p], i) => { const [x, , z] = st(u, 0, v); ce.set(t * .3 + p, t * .2 + p, p); cq.setFromEuler(ce); cm.compose(V(x, y + Math.sin(t + p) * .5, z), cq, V(s, s * .6, s * .8)); chunks.setMatrixAt(i, cm); });
      chunks.instanceMatrix.needsUpdate = true;
    });

    // --- the fight: heroes at Thompson Street facing east, the Black Order in the beam's pool
    const face = (u0, v0, u1, v1) => { const a = st(u0, 0, v0), b = st(u1, 0, v1); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const fig = (fn, u, v, y, to, o) => { const [x, , z] = st(u, 0, v); return fn(S, x, z, { y, ry: face(u, v, to[0], to[1]), ...o }); };
    if (window.CH) {
      const at = (k, u, v, y, to, pose, o = {}) => { const [x, , z] = st(u, 0, v); return CH.figure(S, k, x, z, { y, ry: face(u, v, to[0], to[1]), pose, ...o }); };
      fig(maw, 186, -.5, .4, [150, 0], { pose: 'cast' });
      fig(cull, 163, 2.5, 0, [150, 1], { pose: 'run' });
      at('strange', FRONT, -1.6, 0, [186, 0], 'cast');
      at('wong', FRONT - 1.4, 2.6, 0, [186, 2], 'cast');
      at('ironman-mk50', FRONT + 3.5, .8, .9, [163, 2.5], 'hover');
      fig(banner, FRONT - 9, 4.2, 0, [163, 2], { pose: 'crouch' });
      // Spider-Man swinging in over Thompson Street on a line from the cornice
      const sp = at('spiderman', 154, -5.5, 12.5, [186, 0], 'swing');
      { const a = st(154, 15.3, -5.5), b = st(139, 21.5, -8.6); K.lines(S, [[...a, ...b]], '#eef4ff', .9, false); }
      // people running west, away from the beam
      for (let i = 0; i < 16; i++) { const u = 92 + R() * 50, v = (R() - .5) * 15; at('civilian', u, v, 0, [u - 30, v + (R() - .5) * 8], 'run', { phase: R() * 6 }); }
      for (let i = 0; i < 5; i++) { const u = 60 + R() * 30, v = (R() - .5) * 15; at('civilian', u, v, 0, [u + 20, v], 'watch'); }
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
    const aim = st(176, 168, 0);
    S.cam = cam(st(-150, 64, -26), aim, 62); S.swing = .3;
    SANCTUM.loop(S, [
      { p: st(FRONT - 12, 1.9, -3.5), t: st(178, 9, 0), fov: 50 },        // behind the heroes, Maw and Cull in the beam
      { p: st(128, 1.5, -1.2), t: st(BEAM + 4, 196, 0), fov: 66 },               // looking up from the street at the ring
      { p: st(190.5, 2.1, -3.2), t: st(172, 5.2, 1.2), fov: 54 },              // Maw holding the cars
    ]);
    S.near = .3;
  };
  window.BLACKORDER = { maw, cull, qship, beam, banner };
})();
