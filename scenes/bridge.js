// 616 NYC | Doctor Octopus on the bridge (Spider-Man: No Way Home, 2024 in story). A sunny afternoon on the
// Alexander Hamilton Bridge, I-95 over the Harlem River, the Cross Bronx traffic at a standstill. Otto Octavius rides
// his four tentacles above the eastbound lanes with a car held overhead; Peter, in the Iron Spider suit with its
// four waldoes out, holds the administrator's car as it tips over the south parapet, and one tentacle is already
// tearing gold-and-red nanotech off his suit. The Washington Bridge arches behind, the river and Highbridge below.
// Metres. Bridge-local axes: +x along the bridge toward the Bronx, +z to the south side, origin over the arch crown.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, P, inLand } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const AXIS = -.3867;   // the bridge's bearing (OpenStreetMap way 46593907 / 121787381)
  const DY = 31;         // roadway above the river: the deck stands about 31 m (103 ft) over the water
  const HALF = 18;       // half-width of the deck
  const SPAN = 170;      // the steel arch spans 555 ft

  P.bridgeDay = {
    sky: { top: '#3f78bd', mid: '#c4d6e6', bot: '#9fb0bd', sun: [-.55, .55, .6], sunCol: '#fff3dc', fog: '#bccbd8', near: 600, far: 4200 },
    li: { sky: '#dce8f4', ground: '#4f4a40', hemi: 1.1, sunCol: '#fff2dc', sun: 2.8, dir: [-.55, .62, .55] }, lit: .1, exp: 1,
  };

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

  // A concrete drainage pipe section (the construction zone's stack), hollow, local axis along x.
  const pipeGeo = (() => { const s = new T.Shape(); s.absarc(0, 0, 1.2, 0, pi * 2); const h = new T.Path(); h.absarc(0, 0, .98, 0, pi * 2, true); s.holes.push(h); return new T.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -1.2).rotateY(pi / 2); })();
  // The New Jersey barrier profile, extruded along x.
  const jersey = (L) => { const s = new T.Shape(); [[-.31, 0], [.31, 0], [.28, .08], [.1, .33], [.08, 1.07], [-.08, 1.07], [-.1, .33], [-.28, .08]].forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); return new T.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2).rotateY(pi / 2); };

  // ------------------------------------------------------------------ Doctor Octopus's tentacles
  // Each arm: a chain of machined steel segments with gold collars, thick at his back and tapering to the
  // three-fingered claw with its red-lit eye. Nanotech the suit has shed creeps up from the claw.
  function tentacle(S, parent, n = 54, nano = 0) {
    const seg = new T.CylinderGeometry(1, 1, 1, 12), ring = new T.TorusGeometry(1, .22, 6, 16);
    const mSeg = new T.InstancedMesh(seg, std('#ffffff', .28, .92), n), mRing = new T.InstancedMesh(ring, std('#ffffff', .3, .9), n);
    mSeg.castShadow = mRing.castShadow = true; mSeg.frustumCulled = mRing.frustumCulled = false;
    const c = new T.Color();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), nanoOn = u > 1 - nano;
      mSeg.setColorAt(i, c.set(nanoOn ? (i % 3 ? '#a3121c' : '#c8952f') : '#a4abb1'));
      mRing.setColorAt(i, c.set(nanoOn ? '#d6a43c' : i % 4 ? '#6d7378' : '#c79a41'));
    }
    parent.add(mSeg, mRing);
    const claw = new T.Group(); parent.add(claw);
    const ck = kit();
    ck.cyl(Mt.metal, '#3b4045', 0, .1, 0, .2, .3); ck.cyl(Mt.metal, '#c49a45', 0, .26, 0, .22, .05);
    for (let i = 0; i < 3; i++) { const a = i * pi * 2 / 3; ck.at(Math.sin(a) * .16, .28, Math.cos(a) * .16, a, () => { ck.box(Mt.metal, '#5d6368', 0, .2, .05, .09, .42, .08, .5); ck.box(Mt.metal, '#c49a45', 0, .38, .13, .1, .05, .1, .5); ck.box(Mt.metal, '#494e53', 0, .55, .1, .07, .36, .06, -.35); }); }
    ck.ball(Mt.hot, '#ff3a14', 0, .34, 0, .09, .09, .09);
    ck.finish(claw, true);
    const eye = K.glow({ add: o => claw.add(o) }, '#ff4a1a', .9, 0, .36, 0, .8);
    const M = new T.Matrix4(), q = new T.Quaternion(), p = V(), tg = V(), up = V(0, 1, 0);
    function set(curve) {
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n; curve.getPointAt(u, p); curve.getTangentAt(u, tg);
        const r = .16 - .07 * u, len = curve.getLength() / n;
        q.setFromUnitVectors(up, tg); M.compose(p, q, V(r, len * 1.04, r)); mSeg.setMatrixAt(i, M);
        M.compose(p, q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), pi / 2)), V(r * 1.12, r * 1.12, r * 1.12)); mRing.setMatrixAt(i, M);
      }
      mSeg.instanceMatrix.needsUpdate = mRing.instanceMatrix.needsUpdate = true;
      curve.getPointAt(1, p); curve.getTangentAt(1, tg); claw.position.copy(p); claw.quaternion.setFromUnitVectors(up, tg);
    }
    return { set, claw, eye };
  }

  // ------------------------------------------------------------------ camera
  const SHOTS = [
    { p: [-118, 20, 128], t: [6, 27, 4], fov: 46, hold: 12, drift: .1 },
    { p: [-21, DY + 4.2, 31], t: [-2.5, DY + 3, 11], fov: 50, hold: 11, drift: .18, move: 8, via: [[-50, DY + 8, 70]] },
    { p: [17, DY + 3.6, -5.5], t: [1.5, DY + 4.2, 8.5], fov: 52, hold: 11, drift: .16, move: 9, via: [[28, DY + 10, 28]] },
    { p: [-118, 20, 128], t: [6, 27, 4], fov: 46, hold: 0, move: 10, via: [[60, DY + 20, -40], [40, 40, 120]] },
  ];
  function loop(S, toW) {
    const q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null;
    const W = a => V(...toW(a)), sm = x => x * x * (3 - 2 * x);
    const legs = []; let tot = 0;
    SHOTS.forEach((s, i) => {
      if (i > 0) { const a = SHOTS[i - 1], path = new T.CatmullRomCurve3([a.p, ...(s.via || []), s.p].map(W), false, 'centripetal'); legs.push({ kind: 'move', a, b: s, path, t0: tot, d: s.move }); tot += s.move; }
      if (s.hold) { legs.push({ kind: 'hold', s, t0: tot, d: s.hold }); tot += s.hold; }
    });
    const P0 = V(), Q0 = V(), tmp = V();
    function held(s, u, out, look) { const t = W(s.t), p = W(s.p), a = (u - .5) * (s.drift || 0), d = p.clone().sub(t); out.set(t.x + d.x * Math.cos(a) + d.z * Math.sin(a), p.y, t.z - d.x * Math.sin(a) + d.z * Math.cos(a)); look.copy(t); }
    function pose(t) {
      t = ((t % tot) + tot) % tot;
      const L = legs.find(l => t >= l.t0 && t < l.t0 + l.d) || legs[0], u = (t - L.t0) / L.d;
      if (L.kind === 'hold') { held(L.s, u, P0, Q0); return L.s.fov; }
      const e = sm(u); L.path.getPointAt(e, P0);
      held(L.a, 1, tmp, Q0); const qa = Q0.clone(); held(L.b, 0, tmp, Q0); Q0.lerpVectors(qa, Q0.clone(), sm(Math.min(1, u * 1.25)));
      return L.a.fov + (L.b.fov - L.a.fov) * e;
    }
    S.beatPose = t => { const f = pose(t); return { p: P0.toArray(), t: Q0.toArray(), fov: f }; };
    if (pin === -1) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; if (v && v.controls) v.controls.minDistance = 2; }
      const f = pose(pin != null ? pin : S.t - s.t0);
      if (v && v.controls) v.controls.target.copy(Q0);
      c.position.copy(P0); c.lookAt(Q0); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };
  }

  // ------------------------------------------------------------------ the scene
  SC.bridge.build = function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    // Main-span carriageway ends (OSM) and the river crossing: the arch is centred over the water
    const A = ll(40.84604, -73.93031), Bn = ll(40.84524, -73.92773), ux = Bn[0] - A[0], uz = Bn[1] - A[1], uL = Math.hypot(ux, uz);
    const dir = [ux / uL, uz / uL], mid = [(A[0] + Bn[0]) / 2, (A[1] + Bn[1]) / 2];
    let w0 = null, w1 = null;
    for (let t = -300; t <= 300; t += 2) { const wet = !inLand(D, mid[0] + dir[0] * t, mid[1] + dir[1] * t); if (wet && w0 === null) w0 = t; if (!wet && w0 !== null && w1 === null) w1 = t; }
    const tc = w0 !== null ? (w0 + (w1 ?? w0 + 110)) / 2 : 32, C0 = [mid[0] + dir[0] * tc, mid[1] + dir[1] * tc], ang = -Math.atan2(dir[1], dir[0]);
    const root = new T.Group(); root.position.set(C0[0], 0, C0[1]); root.rotation.y = ang;
    const toW = p => V(...p).applyAxisAngle(V(0, 1, 0), ang).add(V(C0[0], 0, C0[1])).toArray();
    base(S, D, 'bridgeDay', { shadow: 80, at: toW([2, DY, 6]) });
    S.near = .25; S.add(root);
    const R = rng(616), k = kit(), STEEL = '#64736d', CONC = '#a29e95', L = 640;

    // ---- deck: concrete slab, asphalt, lanes, barriers, rail, lights, steel framing below
    k.box(Mt.paint, CONC, 0, DY - .6, 0, L, 1.1, HALF * 2);
    k.box(Mt.matte, '#46484c', 0, DY - .02, 0, L, .06, HALF * 2 - 1);
    for (let i = 0; i < 9; i++) k.box(Mt.matte, i % 2 ? '#3f4145' : '#4c4e52', -L / 2 + 30 + i * 70 + R() * 20, DY + .012, (R() - .5) * 30, 8 + R() * 20, .01, 3 + R() * 3);
    for (const s of [-1, 1]) {
      k.box(Mt.paint, '#d9b13a', 0, DY + .016, s * 1.6, L, .01, .14);
      k.box(Mt.paint, '#e8e6df', 0, DY + .016, s * 16, L, .01, .15);
      for (const z of [5.2, 8.8, 12.4]) for (let x = -L / 2; x < L / 2; x += 12) k.box(Mt.paint, '#e8e6df', x, DY + .016, s * z, 3, .01, .14);
    }
    const jg = jersey(L);
    for (const z of [-17.65, 0, 17.65]) k.at(0, DY, z, 0, () => k.geo(jg, Mt.paint, '#bab5aa'));
    for (const s of [-1, 1]) {
      for (const y of [1.42, 1.8]) k.box(Mt.metal, STEEL, 0, DY + y, s * 17.68, L, .09, .09);
      for (let x = -L / 2; x <= L / 2; x += 2.5) k.box(Mt.metal, STEEL, x, DY + 1.45, s * 17.68, .07, .75, .07);
    }
    const lampHeads = [];
    for (let x = -L / 2 + 20; x < L / 2; x += 40) {
      k.cyl(Mt.metal, '#7d8285', x, DY + 1.07 + 5.5, 0, .13, 11); k.cyl(Mt.metal, '#7d8285', x, DY + 1.3, 0, .26, .5);
      for (const s of [-1, 1]) { k.rod(Mt.metal, '#7d8285', [x, DY + 12, 0], [x, DY + 12.6, s * 3.2], .07); k.box(Mt.metal, '#5b6064', x, DY + 12.55, s * 3.5, .5, .18, 1.1); k.box(Mt.paint, '#dfe6ea', x, DY + 12.44, s * 3.5, .38, .03, .9); }
    }
    for (const s of [-1, 1]) k.box(Mt.paint, STEEL, 0, DY - 2.05, s * (HALF - .4), L, 2.9, .3);
    for (const z of [-13, -7.8, -2.6, 2.6, 7.8, 13]) k.box(Mt.paint, STEEL, 0, DY - 2.05, z, L, 2.9, .45);
    for (let x = -L / 2; x <= L / 2; x += 7) k.box(Mt.paint, '#5a6863', x, DY - 1.9, 0, .4, 2, HALF * 2 - 1);

    // ---- the arch: two steel box ribs with lateral X-bracing, spandrel columns carrying the deck
    const arch = x => 3 + 24.2 * (1 - (x / (SPAN / 2)) ** 2), slope = x => -2 * 24.2 * x / (SPAN / 2) ** 2;
    const NS = 52;
    for (const z of [-11, 11]) for (let i = 0; i < NS; i++) {
      const xa = -SPAN / 2 + SPAN * i / NS, xb = xa + SPAN / NS, xm = (xa + xb) / 2, ya = arch(xa), yb = arch(xb), Ls = Math.hypot(xb - xa, yb - ya), rz = Math.atan2(yb - ya, xb - xa);
      k.box(Mt.paint, STEEL, xm, (ya + yb) / 2, z, Ls + .05, 3.6, 1.7, 0, 0, rz);
      for (const sy of [-1, 1]) k.at(xm, (ya + yb) / 2, z, 0, () => k.box(Mt.paint, '#566560', 0, sy * 1.8, 0, Ls + .05, .14, 2.1), 0, rz);
      if (i % 3 === 0) k.at(xm, (ya + yb) / 2, z, 0, () => k.box(Mt.paint, '#566560', 0, 0, z > 0 ? .86 : -.86, .25, 3.4, .06), 0, rz);
    }
    for (let i = 0; i < NS; i += 2) {
      const xa = -SPAN / 2 + SPAN * i / NS, xb = -SPAN / 2 + SPAN * (i + 2) / NS, ya = arch(xa) + 1.8, yb = arch(xb) + 1.8;
      k.rod(Mt.paint, '#5c6a65', [xa, ya, -10.2], [xb, yb, 10.2], .2); k.rod(Mt.paint, '#5c6a65', [xa, ya, 10.2], [xb, yb, -10.2], .2);
      k.box(Mt.paint, '#5c6a65', xa, ya, 0, .5, .6, 21);
    }
    for (let x = -SPAN / 2 + 8.5; x < SPAN / 2 - 4; x += 8.5) {
      const y0 = arch(x) + 1.8, y1 = DY - 3.5, h = y1 - y0; if (h < .6) continue;
      for (const z of [-11, 11]) { k.box(Mt.paint, STEEL, x, y0 + h / 2, z, .9, h, 1.1); k.box(Mt.paint, '#566560', x, y1 - .2, z, 1.6, .5, 1.6); }
      if (h > 3) { k.box(Mt.paint, '#5c6a65', x, y0 + h * .55, 0, .4, .5, 22); k.rod(Mt.paint, '#5c6a65', [x, y0 + .5, -10.6], [x, y1 - .4, 10.6], .14); k.rod(Mt.paint, '#5c6a65', [x, y0 + .5, 10.6], [x, y1 - .4, -10.6], .14); }
    }
    for (const s of [-1, 1]) { k.box(Mt.paint, CONC, s * (SPAN / 2 + 3), 2.5, 0, 12, 7, 30); k.box(Mt.paint, '#8f8b83', s * (SPAN / 2 + 3), 6.2, 0, 13, .4, 31); }
    // ---- approach viaduct: concrete bents
    for (let k2 = 1; k2 <= 8; k2++) for (const s of [-1, 1]) {
      const x = s * (SPAN / 2 + 3 + k2 * 28.5); if (Math.abs(x) > L / 2 - 4) continue;
      for (const z of [-10.5, 10.5]) k.box(Mt.paint, CONC, x, (DY - 3.5) / 2, z, 2.6, DY - 3.5, 2.6);
      k.box(Mt.paint, CONC, x, DY - 4.7, 0, 3, 2.4, 35);
    }

    // ---- traffic: the Cross Bronx at a dead stop, both directions
    const people = [];
    const busy = (x, z) => (z > 0 && x > -16 && x < 36 && z > 4.5) || (z > 0 && x > -16 && x < 2) || (z < 0 && x > 22 && x < 44);
    for (const s of [-1, 1]) for (const lz of [3.4, 7.0, 10.6, 14.2]) {
      let x = -L / 2 + 6 + R() * 6;
      while (x < L / 2 - 8) {
        const type = TYPES[R() * TYPES.length | 0], len = LEN[type];
        const cx = x + len / 2, z = s * lz + (R() - .5) * .5;
        if (!busy(cx, z)) vehicle(k, cx, DY, z, s * pi / 2 + (R() - .5) * .06, type === 'taxi' ? '#f4c21b' : PAINT[R() * PAINT.length | 0], type);
        else if (R() < .25) people.push([cx, z]);
        x += len + 1.2 + R() * 2.4;
      }
    }
    // the construction zone: a flatbed of concrete pipe sections, barrels and cones; loose pipes across the lanes
    vehicle(k, -26, DY, 3.4, pi / 2, '#e1e3e4', 'flatbed');
    const pipes = [[-27.4, 0, -1.2], [-27.4, 0, 1.2], [-24.9, 0, -1.2], [-24.9, 0, 1.2], [-26.15, 2.1, 0]];
    pipes.forEach(([x, y, z]) => k.at(x, DY + 2.4 + y, 3.4 + z, pi / 2, () => k.geo(pipeGeo, Mt.matte, '#a9a59c')));
    for (const [x, z, ry, up] of [[4.5, 14.2, .35, 0], [12, 4.4, 1.25, 0], [27, 13, .9, 1], [-6, 6, .1, 0]]) k.at(x, DY + (up ? 1.2 : 1.2), z, ry, () => k.geo(pipeGeo, Mt.matte, '#aaa69d'), 0, up ? pi / 2 : 0);
    for (let x = -70; x < -32; x += 4) { k.cyl(Mt.paint, '#f0661c', x, DY + .5, 5.2, .3, 1); k.cyl(Mt.paint, '#f4f1ea', x, DY + .55, 5.2, .305, .12); k.cyl(Mt.paint, '#f4f1ea', x, DY + .8, 5.2, .305, .12); }
    for (let x = -32; x < -10; x += 3) k.at(x, DY, 1.9, 0, () => { k.box(Mt.paint, '#ff6a1a', 0, .02, 0, .4, .04, .4); k.cyl(Mt.paint, '#ff6a1a', 0, .4, 0, .12, .75); });
    // what Ock has done: a stack of crushed cars against the median, one on its roof, one on its side
    vehicle(k, 31, DY, -4.2, -pi / 2 + .3, '#9aa0a6', 'sedan');
    vehicle(k, 31.6, DY + 1.55, -4.6, -pi / 2 + .1, '#20345e', 'sedan', { rz: pi - .12 });
    vehicle(k, 37, DY + .9, -8.2, .4, '#f1f1ee', 'suv', { rz: pi / 2 + .05 });
    vehicle(k, 26, DY + 1.0, 13.2, 1.1, '#8a1f1f', 'sedan', { rz: pi / 2 - .1 });
    for (let i = 0; i < 40; i++) k.box(Mt.glass, '#b9c6cc', 2 + R() * 34, DY + .03, 2 + R() * 14, .05 + R() * .2, .02, .05 + R() * .2, 0, R() * 3, 0);
    // NYPD cruisers coming up the westbound shoulder from the Bronx side
    const bars = [];
    for (const x of [68, 77]) { vehicle(k, x, DY, -16.6, -pi / 2, '#f4f4f2', 'police'); bars.push(x); }

    // ---- the Washington Bridge (1888), upstream: two steel arch spans on granite piers, its deck higher
    {
      const P1 = ll(40.84758, -73.9294), P2 = ll(40.84507, -73.92441), wd = [P2[0] - P1[0], P2[1] - P1[1]], wl = Math.hypot(...wd), wu = [wd[0] / wl, wd[1] / wl];
      let a0 = null, a1 = null;
      for (let t = 0; t <= wl; t += 2) { const wet = !inLand(D, P1[0] + wu[0] * t, P1[1] + wu[1] * t); if (wet && a0 === null) a0 = t; if (!wet && a0 !== null && a1 === null) a1 = t; }
      if (a0 !== null) {
        const pierT = (a1 ?? a0 + 100) + 4, c = [P1[0] + wu[0] * pierT, P1[1] + wu[1] * pierT], wa = -Math.atan2(wu[1], wu[0]);
        const g = new T.Group(); g.position.set(c[0], 0, c[1]); g.rotation.y = wa; S.add(g);
        const wk = kit(), WY = 40.5, WS = 155, ST = '#56605e', GR = '#b2a995';
        wk.box(Mt.paint, '#8f8b84', 0, WY - .5, 0, 560, 1, 26); wk.box(Mt.matte, '#4a4b4e', 0, WY + .01, 0, 560, .04, 25);
        for (const s of [-1, 1]) { wk.box(Mt.paint, GR, 0, WY + .6, s * 12.8, 560, 1.2, .5); wk.box(Mt.paint, ST, 0, WY - 1.8, s * 12.6, 560, 2.2, .3); }
        for (const cx of [-WS / 2, WS / 2]) for (const z of [-10, -3.5, 3.5, 10]) for (let i = 0; i < 40; i++) {
          const xa = -WS / 2 + WS * i / 40, xb = xa + WS / 40, ar = x => 8 + 26 * (1 - (x / (WS / 2)) ** 2), ya = ar(xa), yb = ar(xb);
          wk.box(Mt.paint, ST, cx + (xa + xb) / 2, (ya + yb) / 2, z, Math.hypot(xb - xa, yb - ya) + .05, 2.6, .9, 0, 0, Math.atan2(yb - ya, xb - xa));
          if (i % 4 === 2 && z === 10) { const h = WY - 2.9 - ya; for (const zz of [-10, -3.5, 3.5, 10]) wk.box(Mt.paint, ST, cx + xa, ya + h / 2, zz, .6, h, .6); wk.box(Mt.paint, ST, cx + xa, ya + h * .6, 0, .3, .3, 20); }
        }
        for (const x of [-WS - 6, 0, WS + 6]) { wk.box(Mt.paint, GR, x, (WY - 1) / 2, 0, 12, WY - 1, 28); wk.box(Mt.paint, '#9d9582', x, WY + .3, 0, 13, .8, 29); }
        for (let i = 0; i < 26; i++) { const x = -250 + i * 19 + R() * 6, z = (R() < .5 ? -1 : 1) * (2.2 + (R() * 3 | 0) * 3.2); vehicle(wk, x, WY, z, z > 0 ? pi / 2 : -pi / 2, PAINT[R() * PAINT.length | 0], TYPES[R() * 10 | 0]); }
        wk.finish(g, true);
        S.label('Washington Bridge', c[0], WY + 14, c[1]);
      }
    }
    k.finish(root, true);

    // ---- the administrator's car, tipped over the south parapet, held by Spider-Man's webs
    const carG = new T.Group(); carG.position.set(-8, DY - .45, 19.37); carG.rotation.set(.72, -.06, .03, 'YXZ'); root.add(carG);
    { const ck = kit(); vehicle(ck, 0, 0, 0, 0, '#3d434b', 'sedan'); ck.finish(carG, true); }
    const hooks = [V(-.62, 1.05, -2.25), V(.62, 1.05, -2.25)].map(p => { const o = new T.Object3D(); o.position.copy(p); carG.add(o); return o; });
    // a bent section of rail where it went over
    { const bk = kit(); bk.box(Mt.metal, STEEL, -8, DY + 1.3, 18.2, 6, .09, .09, .5, 0, .12); bk.box(Mt.metal, STEEL, -8.5, DY + 1.0, 18.5, 4, .09, .09, .9, 0, -.2); bk.finish(root, true); }
    S.up(t => { carG.rotation.x = .72 + .025 * Math.sin(t * 1.4); carG.rotation.z = .03 + .02 * Math.sin(t * .9); });

    // ---- Spider-Man, Iron Spider, waldoes out, braced against the pull
    let spidey = null;
    const SP = V(-2.6, DY, 11.6);
    if (window.CH) {
      try {
        const h = new T.Group(); h.position.copy(SP); root.add(h);
        spidey = CH.figure({ add: o => h.add(o), up: f => S.up(f), scene: S.scene }, 'spiderman-iron', 0, 0, { pose: 'web-pull', phase: .3, spiderLegs: true, targets: hooks });
        const place = () => { const d = root.worldToLocal(carG.localToWorld(V(0, 1, -2.2))).sub(SP); h.rotation.set(-.22, Math.atan2(d.x, d.z), 0, 'YXZ'); };
        place(); S.up(place);
        S.up(t => { const r = spidey.rig; if (!r) return; (r.knees || []).forEach((kk, i) => { kk.rotation.x = .55 + .05 * Math.sin(t * 3 + i); }); (r.legs || []).forEach((l, i) => { l.rotation.x = -.4 + (i ? .3 : -.1); l.rotation.z = (i ? 1 : -1) * .15; }); });
      } catch (e) { console.warn('bridge spidey', e); }
    }

    // ---- web lines: from his hands to the car's tail, and a fan of strands pinning it to the deck
    { const wm = std('#eef3f6', .5, 0, { emissive: '#8a9096', emissiveIntensity: .35, transparent: true, opacity: .92 });
      const geo = new T.CylinderGeometry(1, 1, 1, 6, 1, true), lines = [];
      const line = (a, b, r) => { const m = new T.Mesh(geo, wm); m.scale.set(r, 1, r); root.add(m); lines.push([a, b, m]); };
      const deckPts = [V(-11.5, DY + .05, 15.2), V(-9.2, DY + .05, 14.4), V(-6.5, DY + .05, 14.6), V(-4.6, DY + .05, 15.6)];
      deckPts.forEach((d, i) => { const o = new T.Object3D(); o.position.set(-.8 + i * .55, .9, -2.3 + (i % 2) * .5); carG.add(o); line(o, d, .022); });
      const hp = [V(), V()];
      if (spidey && spidey.rig) spidey.rig.hands.forEach((hnd, i) => { line(hnd, hooks[i], .03); line(hnd, hooks[1 - i], .018); });
      const A0 = V(), B0 = V(), U = V(0, 1, 0);
      S.up(() => { root.updateMatrixWorld(true); lines.forEach(([a, b, m]) => {
        if (a.isObject3D) root.worldToLocal(a.getWorldPosition(A0)); else A0.copy(a);
        if (b.isObject3D) root.worldToLocal(b.getWorldPosition(B0)); else B0.copy(b);
        const d = B0.clone().sub(A0), Ln = d.length(); m.position.copy(A0).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(U, d.normalize()); m.scale.y = Ln; }); });
      deckPts.forEach(d => { const sp = new T.Mesh(new T.CircleGeometry(.35, 10), wm); sp.rotation.x = -pi / 2; sp.position.copy(d).add(V(0, .01, 0)); root.add(sp); });
    }
    // ---- Doctor Octopus, raised on his arms above the eastbound lanes
    let ock = null; const OCK = V(5, DY + 4.1, 6.4);
    const og = new T.Group(); og.position.copy(OCK); root.add(og);
    const yaw = Math.atan2(SP.x - OCK.x, SP.z - OCK.z) + .25; og.rotation.y = yaw;
    if (window.CH) {
      try { ock = CH.figure({ add: o => og.add(o), up: f => S.up(f), scene: S.scene }, 'docock', 0, 0, { pose: 'hover', externalArms: true, phase: .6 }); } catch (e) { console.warn('bridge ock', e); }
    }
    const arms = [0, 1, 2, 3].map(i => tentacle(S, root, 56, i === 3 ? .42 : i === 2 ? .12 : 0));
    // the car he holds overhead
    const heldG = new T.Group(); root.add(heldG);
    { const hk = kit(); vehicle(hk, 0, 0, 0, 0, '#b5b9bc', 'suv'); hk.finish(heldG, true); }
    const fx = V(Math.cos(yaw), 0, -Math.sin(yaw)), fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    // planted on the median, planted on the road, holding the car, tearing at Spider-Man
    const tips = [V(-.5, DY + 1.12, 0), V(11.5, DY + .05, 10.8), V(7.5, DY + 10.2, 2.6), V(-1.5, DY + 1.55, 10.8)];
    const sideOf = [-1, 1, -1, 1];
    const approach = [V(0, 1, 0), V(0, 1, 0), V(0, -1, 0), null];
    const tip = V(), sock = V(), tmp = V();
    S.up(t => {
      og.position.y = OCK.y + .18 * Math.sin(t * 1.1); og.rotation.z = .04 * Math.sin(t * .8);
      og.updateMatrixWorld(true);
      const trunk = ock && ock.rig && ock.rig.trunk;
      arms.forEach((a, i) => {
        const s = sideOf[i];
        if (trunk) root.worldToLocal(trunk.localToWorld(sock.set(s * .084, .31, -.14))); else sock.copy(og.position).add(V(0, 1.3, 0)).addScaledVector(fx, s * .1);
        tip.copy(tips[i]);
        if (i === 2) tip.add(V(.6 * Math.sin(t * .7), .4 * Math.sin(t * 1.1), .5 * Math.cos(t * .6)));
        if (i === 3) { tip.add(V(.15 * Math.sin(t * 5), .1 * Math.sin(t * 7), .1 * Math.cos(t * 4))); }
        const p1 = sock.clone().addScaledVector(fwd, -.7).addScaledVector(fx, s * .8).add(V(0, .45, 0));
        const dist = p1.distanceTo(tip), p2 = p1.clone().lerp(tip, .45).add(V(0, .9 + .16 * dist + (i === 2 ? -1.2 : 0), 0)).addScaledVector(fx, s * dist * .1);
        const ap = approach[i] ? tip.clone().addScaledVector(approach[i], 1.3) : tip.clone().add(og.position.clone().sub(tip).setY(0).normalize().multiplyScalar(1.4)).add(V(0, .5, 0));
        const pts = [sock.clone(), p1, p2, ap, tip.clone()];
        if (i < 2) pts.splice(3, 0, p2.clone().lerp(ap, .5).add(V(0, .6, 0)));
        a.set(new T.CatmullRomCurve3(pts, false, 'centripetal', .5));
        if (i === 2) { heldG.position.copy(tip).add(V(0, .12, 0)); heldG.rotation.set(.35 + .1 * Math.sin(t * .7), 1.2 + .2 * Math.sin(t * .4), .4, 'YXZ'); }
      });
    });
    // nanotech flecks streaming from Spider-Man's suit up the tearing arm
    const nn = 120, np = new Float32Array(nn * 3), ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(np, 3));
    const nano = new T.Points(ng, new T.PointsMaterial({ map: K.dotTex, color: '#ffb84a', size: .09, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); nano.frustumCulled = false; root.add(nano);
    const nl = []; for (let i = 0; i < nn; i++) nl.push([R(), (R() - .5) * .5, (R() - .5) * .5, (R() - .5) * .5]);
    S.up(t => { const a = tips[3], b = V(SP.x, DY + 1.35, SP.z); for (let i = 0; i < nn; i++) { const [p, dx, dy, dz] = nl[i], u = (p + t * .5) % 1; tmp.lerpVectors(b, a, u); np[i * 3] = tmp.x + dx * (1 - u); np[i * 3 + 1] = tmp.y + dy * (1 - u); np[i * 3 + 2] = tmp.z + dz * (1 - u); } ng.attributes.position.needsUpdate = true; });

    // ---- drivers abandoning their cars, running west
    if (window.CH) {
      const Rp = rng(5), spots = [[-22, 5.2], [-30, 8.8], [-19, 12.4], [-40, 5.3], [-36, 12.3], [-48, 8.9], [-27, -5.2], [-44, -8.8], [-14, 1.0], [-58, 5.2]];
      spots.forEach(([x, z], i) => { try { CH.figure({ add: o => root.add(o), up: f => S.up(f), scene: S.scene }, 'civilian', x, z, { y: DY, ry: -pi / 2 + (Rp() - .5) * .5, pose: i % 4 === 3 ? 'watch' : 'run', phase: Rp(), outfit: ['casual', 'tailored', 'student', 'uniform'][i % 4] }); } catch (e) { } });
    }
    // police lights
    const glows = [];
    bars.forEach(x => { for (const [dz, col] of [[-.38, '#ff2a2a'], [.38, '#2a5cff']]) glows.push([K.glow({ add: o => root.add(o) }, col, 2.2, x - .2, DY + 1.6, -16.6 + dz, .9), col]); });
    S.up(t => glows.forEach(([g, col], i) => { g.material.opacity = (Math.sin(t * 9 + (col === '#ff2a2a' ? 0 : pi) + i * .3) > 0) ? .95 : .1; }));

    S.label('Alexander Hamilton Bridge', ...toW([-120, DY + 16, 0]));
    S.label('Harlem River', ...toW([0, 4, 60]));
    if (spidey) S.labelObj('Spider-Man', spidey, 2.4); else S.label('Spider-Man', ...toW([SP.x, DY + 3, SP.z]));
    if (ock) S.labelObj('Doctor Octopus', ock, 2.8); else S.label('Doctor Octopus', ...toW([OCK.x, OCK.y + 3, OCK.z]));

    S.cam = cam(toW(SHOTS[0].p), toW(SHOTS[0].t), SHOTS[0].fov); S.camPlanned = true; S.swing = 1e-6;
    loop(S, toW);
    S.anchors.bridge = root; if (ock) S.anchors.ock = ock; if (spidey) S.anchors.spidey = spidey;
  };
})();
