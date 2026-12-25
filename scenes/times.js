// 616 NYC • Times Square, spring 2011. Captain America: The First Avenger, the ending:
// Steve Rogers breaks out of the staged 1940s room, runs into the north end of Times Square
// in daylight and stops dead in Seventh Avenue at 47th Street, by the red TKTS steps,
// while black S.H.I.E.L.D. SUVs box him in and Nick Fury walks up through the stopped traffic.
// Metres; x east, z south. Avenue frame: e across the avenues (east), u uptown (north-northeast).
(() => {
  'use strict';
  if (!window.SC || !SC.times) return;
  const { T, std, rng, C, GRID, UP, EAST } = K;
  const PI = Math.PI;
  const at2 = (e, u) => [EAST[0] * e + UP[0] * u, EAST[1] * e + UP[1] * u];
  const toEU = (x, z) => [x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1]];
  const head = (dx, dz) => Math.atan2(dx, dz);          // ry that faces a figure/vehicle (local +z) along (dx, dz)
  const DOWN = GRID, UPT = GRID + PI, EASTW = GRID + PI / 2, WESTW = GRID - PI / 2;

  // ------------------------------------------------------------------ instanced parts
  // One draw per geometry/finish (as in rebirth43.js): vehicles, steps, furniture.
  function workshop(S, shadow = true, lod = 1) {
    const groups = new Map(); let parent = new T.Matrix4();
    const wheel = new T.CylinderGeometry(1, 1, 1, lod < 1 ? 8 : 18); wheel.rotateZ(PI / 2);
    const G = { box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, lod < 1 ? 7 : 14), wheel, ball: new T.SphereGeometry(1, lod < 1 ? 8 : 14, lod < 1 ? 6 : 10) };
    const M = {
      paint: std('#fff', .26, .35, { envMapIntensity: 1.25 }), matte: std('#fff', .84), metal: std('#fff', .32, .85),
      glass: std('#fff', .05, .3, { envMapIntensity: 1.7 }), rubber: std('#fff', .92),
      lit: new T.MeshBasicMaterial({ color: '#fff' }),
      redglass: std('#fff', .12, .05, { emissive: '#ff1d22', emissiveIntensity: .55, envMapIntensity: 1.4 }),
      clear: std('#fff', .04, .1, { transparent: true, opacity: .28, envMapIntensity: 1.8, depthWrite: false }),
    };
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = parent; parent = parent.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const box = (col, x, y, z, w, h, d, m = M.matte, rx = 0, ry = 0, rz = 0) => part(G.box, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (col, x, y, z, r, h, m = M.matte, rx = 0, rz = 0) => part(G.cyl, m, col, mat(x, y, z, r, h, r, rx, 0, rz));
    const whl = (col, x, y, z, r, w, m = M.rubber) => part(G.wheel, m, col, mat(x, y, z, w, r, r));
    const ball = (col, x, y, z, w, h, d, m = M.matte) => part(G.ball, m, col, mat(x, y, z, w, h, d));
    function rod(col, a, b, r, m = M.metal) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize());
      part(G.cyl, m, col, new T.Matrix4().compose(A.lerp(B, .5), q, new T.Vector3(r, u.length(), r)));
    }
    function finish(name) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = shadow && m !== M.lit && m !== M.clear; im.receiveShadow = shadow && m !== M.lit;
        im.name = name || 'Times Square props'; S.add(im);
      }
      groups.clear();
    }
    return { at, box, cyl, whl, ball, rod, finish, M };
  }

  // ------------------------------------------------------------------ 2011 vehicles (local +z forward)
  function vehicle(A, kind, x, z, ry, o = {}) {
    const M = A.M, glass = '#151c23', tyre = '#151516', black = '#0b0c0e';
    A.at(x, 0, z, ry, () => {
      if (kind === 'bus') return bus(A, o);
      if (kind === 'truck') return truck(A, o);
      const suv = kind === 'suv', van = kind === 'van';
      const L = suv ? 5.65 : van ? 5.08 : 5.38, W = suv ? 2.0 : 1.96, r = suv ? .41 : .35, ax = suv ? 1.72 : van ? 1.5 : 1.45;
      const col = o.col || (kind === 'nypd' ? '#f2f3f4' : kind === 'taxi' || van ? '#f2be0b' : '#30343a');
      const low = suv ? .95 : van ? .78 : .62, y0 = suv ? .42 : van ? .32 : .32, top = y0 + low;
      for (const sx of [-1, 1]) for (const sz of [ax + (suv ? .1 : .05), -ax]) {
        A.whl(tyre, sx * (W / 2 - .13), r, sz, r, .25);
        A.whl(suv ? '#202226' : '#a4a8ad', sx * (W / 2 - .07), r, sz, r * .58, .12, M.metal);
      }
      A.box(col, 0, y0 + low / 2, 0, W, low, L - .1, M.paint);
      A.box(black, 0, y0 + .1, 0, W + .02, .2, L - 1.6, M.matte);                 // sills / lower cladding
      // greenhouse: glass block, roof, slanted screens
      const gl = suv ? 3.75 : van ? 3.45 : 2.25, gz = suv ? -.55 : van ? -.35 : -.35, gh = suv ? .58 : van ? .62 : .48;
      A.box(suv ? '#07090c' : glass, 0, top + gh / 2, gz, W - .16, gh, gl, M.glass);
      A.box(col, 0, top + gh + .035, gz - (suv ? 0 : .05), W - .2, .07, gl - (suv ? .05 : .45), M.paint);
      A.box(suv ? '#07090c' : glass, 0, top + gh * .5, gz + gl / 2 + .27, W - .2, .05, gh * 1.35, M.glass, suv ? .75 : van ? .62 : .95);
      if (!suv && !van) A.box(glass, 0, top + gh * .5, gz - gl / 2 - .3, W - .24, .05, gh * 1.35, M.glass, -.95);
      for (const sx of [-1, 1]) {
        A.box(col, sx * (W / 2 - .07), top + gh / 2, gz + .2, .05, gh + .02, .09, M.paint);   // B-pillar
        A.box(black, sx * (W / 2 + .1), top + .05, gz + gl / 2 - .1, .2, .12, .09);          // mirror
        A.box(suv ? '#101214' : '#d8dadd', sx * (W / 2 - .3), y0 + low * .72, L / 2 - .03, .38, .14, .05, M.lit);   // headlamp
        A.box('#b0141b', sx * (W / 2 - .2), y0 + low * .75, -L / 2 + .03, .3, .18, .05, M.lit);                    // tail lamp
      }
      A.box(suv ? '#3a3d42' : black, 0, y0 + low * .62, L / 2 - .01, W * .55, low * .35, .06, suv ? M.metal : M.matte);   // grille
      A.box(black, 0, y0 + .12, L / 2 - .02, W, .22, .14); A.box(black, 0, y0 + .12, -L / 2 + .02, W, .22, .14);
      if (kind === 'taxi' || van) {   // roof advertising topper and medallion light
        A.box('#f4f3ee', 0, top + gh + .25, gz + .1, .25, .34, 1.1);
        A.box(o.ad || '#c3242b', .135, top + gh + .25, gz + .1, .01, .26, 1.0, M.lit); A.box(o.ad2 || '#1d55b8', -.135, top + gh + .25, gz + .1, .01, .26, 1.0, M.lit);
        A.box('#fff5c8', 0, top + gh + .47, gz + .58, .2, .1, .12, M.lit);
        for (const sx of [-1, 1]) A.box('#141414', sx * (W / 2 + .003), y0 + low * .55, .3, .01, .2, 1.3);   // door legend band
      }
      if (kind === 'nypd') {
        for (const sx of [-1, 1]) A.box('#1f47a0', sx * (W / 2 + .004), y0 + low * .62, 0, .01, .14, L - .4);
        A.box('#e01822', .32, top + gh + .14, gz + .15, .55, .11, .28, M.lit); A.box('#1f4dff', -.32, top + gh + .14, gz + .15, .55, .11, .28, M.lit);
      }
      if (suv) {
        for (const sx of [-1, 1]) A.box('#111', sx * .72, top + gh + .1, gz, .05, .05, gl - .3, M.metal);   // roof rails
        if (o.doors) for (const [sx, dz, len] of [[1, 1.32, 1.15], [-1, 1.32, 1.15], [1, .1, 1.05]]) {
          if (!o.doors.includes(sx * 10 + (dz > 1 ? 1 : 2))) continue;
          A.at(sx * W / 2, 0, dz, -sx * 1.05, () => {
            A.box(col, sx * .04, y0 + low / 2 + .05, -len / 2, .07, low - .1, len, M.paint);
            A.box('#07090c', sx * .04, top + gh / 2 - .02, -len / 2 + .05, .04, gh - .06, len - .15, M.glass);
          });
        }
      }
    });
  }
  function bus(A, o) {   // 40 ft MTA bus of the period: white, blue skirt band, dark window band
    const M = A.M;
    for (const sx of [-1, 1]) for (const z of [3.6, -2.6]) { A.whl('#151516', sx * 1.12, .5, z, .5, .3); A.whl('#9aa0a6', sx * 1.27, .5, z, .27, .04, M.metal); }
    A.box('#eceeed', 0, 1.75, 0, 2.59, 2.7, 12.1, M.paint);
    A.box('#1d4ea0', 0, 1.0, 0, 2.6, .34, 12.11, M.paint);
    A.box('#1a2027', 0, 2.25, -.4, 2.61, .98, 10.6, M.glass);
    A.box('#1a2027', 0, 2.05, 6.06, 2.3, 1.6, .05, M.glass);
    A.box('#ffb21c', 0, 2.88, 6.08, 1.8, .26, .03, M.lit);
    A.box('#d9dbdc', 0, 3.25, -1, 2.0, .35, 3.4, M.matte);
    A.box('#202225', 0, .62, 6.05, 2.5, .3, .1); A.box('#202225', 0, .62, -6.05, 2.5, .3, .1);
    for (const sx of [-1, 1]) A.box('#e9e9e2', sx * .85, .95, 6.07, .32, .14, .03, M.lit);
  }
  function truck(A, o) {
    const M = A.M, col = o.col || '#f1f1ee';
    for (const sx of [-1, 1]) for (const z of [2.6, -1.9, -2.9]) A.whl('#151516', sx * 1.02, .45, z, .45, .3);
    A.box(o.cab || '#d9dadb', 0, 1.35, 2.9, 2.3, 1.9, 1.9, M.paint);
    A.box('#1a2027', 0, 1.85, 3.86, 2.1, .8, .04, M.glass);
    A.box(col, 0, 2.05, -1.15, 2.45, 2.7, 5.6, M.matte);
    A.box('#2a2b2d', 0, .6, .5, 1.2, .3, 8.2);
    if (o.band) for (const sx of [-1, 1]) A.box(o.band, sx * 1.232, 2.25, -1.15, .01, .9, 5.2, M.matte);
  }

  // ------------------------------------------------------------------ figures
  const CELL = .085;
  const SKIN = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e', '#774835', '#bd805f'];
  const hexOf = m => m.color ? m.color.getHexString() : '000000';
  // Recolour a CH figure in place with cloned materials (CH caches its materials by colour).
  function recolor(root, fn) {
    const cache = new Map();
    root.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material, to = fn(hexOf(m), o, m);
      if (!to) return;
      const k = m.uuid + to;
      if (!cache.has(k)) { const n = m.clone(); n.color.set(to); cache.set(k, n); }
      o.material = cache.get(k);
    });
  }
  const isSkin = h => SKIN.includes('#' + h);
  function limbsTo(f, col, part = 'fore') { f.rig.arms.forEach(a => a[part].traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(col); } })); }
  // Set a static stride: [hipL, kneeL, hipR, kneeR], body drop
  function legs(f, q, drop) { const r = f.rig; r.legs[0].rotation.x = q[0]; r.knees[0].rotation.x = q[1]; r.legs[1].rotation.x = q[2]; r.knees[1].rotation.x = q[3]; r.feet[0].rotation.x = -(q[0] + q[1]) * .6; r.feet[1].rotation.x = -(q[2] + q[3]) * .6; r.body.position.y = -drop; }

  // Bake a posed CH figure into one vertex-coloured geometry; `cell` > 0 clusters vertices (crowd LOD).
  function bake(kind, o, cell) {
    const holder = new T.Group(), S0 = { add: x => holder.add(x), up() {} };
    // Clustered (far) crowd variants start from the figure's light build.
    const f = CH.figure(S0, kind, o.seed || 0, o.seed2 || 0, { pose: o.pose || 'stand', outfit: o.outfit || '', phase: o.phase || 0, lod: cell ? 1 : 0 });
    f.position.set(0, 0, 0); f.rotation.set(0, 0, 0);
    if (o.after) o.after(f);
    holder.updateMatrixWorld(true);
    const pos = [], col = [], tmp = new T.Color();
    f.traverse(m => {
      if (!m.isMesh || !m.visible) return;
      const g0 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g0.applyMatrix4(m.matrixWorld);
      const mm = Array.isArray(m.material) ? m.material[0] : m.material;
      const hx = hexOf(mm), to = o.map && o.map(hx, m);
      tmp.copy(to ? C(to) : mm.color || C('#808080'));
      const p = g0.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); col.push(tmp.r, tmp.g, tmp.b); }
      g0.dispose();
    });
    if (cell) return cluster(pos, col, cell);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals(); return g;
  }
  // Vertex-clustering LOD that keeps each surviving triangle's own colour and flat shading,
  // so collars, sleeves, hair and trousers stay crisp instead of bleeding into one another.
  function cluster(pos, col, cell) {
    const map = new Map(), P = [], N = [], ids = new Int32Array(pos.length / 3);
    for (let i = 0; i < pos.length / 3; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const k = Math.round(x / cell) + ',' + Math.round(y / (cell * .8)) + ',' + Math.round(z / cell);
      let id = map.get(k);
      if (id == null) { id = N.length; map.set(k, id); N.push(0); P.push(0, 0, 0); }
      N[id]++; P[id * 3] += x; P[id * 3 + 1] += y; P[id * 3 + 2] += z; ids[i] = id;
    }
    for (let id = 0; id < N.length; id++) { P[id * 3] /= N[id]; P[id * 3 + 1] /= N[id]; P[id * 3 + 2] /= N[id]; }
    const seen = new Set(), out = [], oc = [];
    for (let t = 0; t < ids.length; t += 3) {
      const a = ids[t], b = ids[t + 1], c = ids[t + 2];
      if (a === b || b === c || a === c) continue;
      const k = [a, b, c].sort((p, q) => p - q).join(','); if (seen.has(k)) continue; seen.add(k);
      for (const v of [a, b, c]) { out.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); oc.push(col[t * 3], col[t * 3 + 1], col[t * 3 + 2]); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.setAttribute('color', new T.Float32BufferAttribute(oc, 3));
    g.computeVertexNormals(); return g;
  }
  // Crowd poses on top of the CH rig (applied before baking)
  const POSE = {
    walk: (f, k) => { legs(f, [-.32 * k, .12, .28 * k, .16], .03); f.rig.arms[0].reach(-.27, -.06, .15 * k); f.rig.arms[1].reach(.27, -.06, -.13 * k); },
    phone: f => { f.rig.arms[1].reach(.12, .42, .36); f.rig.arms[0].reach(-.27, -.07, .05); f.rig.head.rotation.x = .1; },
    photo: f => { f.rig.arms[1].reach(.1, .64, .42); f.rig.arms[0].reach(-.08, .62, .42); f.rig.head.rotation.x = -.12; },
    point: f => { f.rig.arms[1].reach(.3, .62, .5); f.rig.arms[0].reach(-.27, -.07, .05); },
    hips: f => { for (const s of [0, 1]) f.rig.arms[s].reach((s ? 1 : -1) * .36, .16, -.02, s ? 1 : -1, -1, .5); },
    sit: f => { legs(f, [-1.45, 1.5, -1.38, 1.3], .45); f.rig.trunk.rotation.x = .05; f.rig.arms[0].reach(-.24, .02, .3); f.rig.arms[1].reach(.24, .02, .3); },
    rest: f => { f.rig.arms[0].reach(-.28, -.08, .04); f.rig.arms[1].reach(.28, -.08, .04); },
  };

  // Instanced crowd: variants x instances. near = full-detail figures with shadows, far = clustered.
  function crowd(S, list, variants, near) {   // near: true = full-detail figures with shadows, a number = LOD cell size
    const mat = std('#fff', .8, 0, { vertexColors: true });
    const byV = new Map();
    list.forEach(p => { const v = p.v % variants.length; if (!byV.has(v)) byV.set(v, []); byV.get(v).push(p); });
    const Mx = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P = new T.Vector3(), Sc = new T.Vector3();
    let tris = 0;
    for (const [v, ps] of byV) {
      const g = variants[v](near);
      const im = new T.InstancedMesh(g, mat, ps.length);
      ps.forEach((p, i) => { Q.setFromAxisAngle(Y, p.ry); const s = p.s || 1; Mx.compose(P.set(p.x, p.y || 0, p.z), Q, Sc.set(s, s, s)); im.setMatrixAt(i, Mx); im.setColorAt(i, C('#ffffff').multiplyScalar(.86 + ((i * 37) % 23) / 100)); });
      im.castShadow = near === true; im.receiveShadow = true; im.name = near === true ? 'Crowd near' : 'Crowd'; S.add(im);
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * ps.length;
    }
    return tris;
  }

  // ------------------------------------------------------------------ geometry tests on the survey
  function surveyTests(D) {
    const prep = list => (list || []).map(p => p.map(r => { const pts = K.toPts(r); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { pts, bb: [x0, x1, z0, z1] }; }));
    const inR = (x, z, r) => x >= r.bb[0] && x <= r.bb[1] && z >= r.bb[2] && z <= r.bb[3] && SC._h.pip(x, z, r.pts);
    const test = list => (x, z) => list.some(p => inR(x, z, p[0]) && !p.slice(1).some(h => inR(x, z, h)));
    const road = prep(D.road), walk = prep(D.walk), parks = prep(D.parks);
    return { road: test(road), walk: test(walk), park: test(parks) };
  }

  // ================================================================== the scene
  SC.times.data = 'times';
  SC.times.build = async function (S, D) {
    S.camPlanned = true;
    const R = rng(4711);
    await SC._h.pause();
    // Clear late-April afternoon (the scene was filmed in Times Square on 23 April 2011): the shared 'day' look.
    // Steve stops in Seventh Avenue at the north end of the square, just south of 47th Street.
    const HE = .5, HU = 148, H = at2(HE, HU);
    let TK = { e: -19, u: 133, w: 10.5, l: 21 };          // the red steps (the district's survey replaces this below)
    const eB = u => -43 - .234 * (u - 150);   // Broadway's line through the bowtie, from the survey
    { const c0 = at2(TK.e, TK.u); S.streetCut = [[H[0], H[1], 14], [c0[0], c0[1], 30]]; for (let u = -240; u <= 110; u += 30) { const q = at2(eB(u), u); S.streetCut.push([q[0], q[1], 12]); } }
    const B = await SC._h.baseA(S, D, 'day', { shadow: 300, at: [H[0], 0, H[1]] });
    const ix = B.ix, ST = surveyTests(D);
    const open = (x, z) => !ix.inside(x, z, .6);

    const A = workshop(S, true), Far = workshop(S, false, .5);

    await SC._h.pause();
    // ---------------------------------------------------------------- the place
    // Times Square is a district of the shared city (districts/times.js): the plazas, the signs and screens, One
    // Times Square, the red steps and Duffy Square are its. This scene brings only the afternoon Steve ran into:
    // the stopped traffic, the SUVs, the cast and the onlookers.
    const TS = K.districts.use(S, D, 'times', { without: ['traffic', 'crowd'] });
    if (TS.anchors.tkts) TK = TS.anchors.tkts;

    await SC._h.pause();
    // ---------------------------------------------------------------- Broadway and Seventh Avenue frame
    const bandOf = (u, m = 30) => [Math.min(eB(u), 5) - m, Math.max(eB(u), 5) + m];

    const TKc = at2(TK.e, TK.u), steps = TK.steps || 27, rise = TK.rise || 4.9 / steps, tread = TK.tread || (TK.l - 3.2) / steps;

    await SC._h.pause();
    // ---------------------------------------------------------------- traffic: stopped dead around him
    const SUV = [   // e, u, heading (rad), open doors — six black Suburbans box him in at the 47th Street crossing
      [HE - 5.2, HU + 6.5, UPT + 1.15, [11]], [HE + 5.4, HU + 7.2, UPT - 1.0, [-11]], [HE + 10.5, HU + .8, WESTW + .25, [11, 12]],
      [HE - 10.5, HU - .2, EASTW - .3, [-11]], [HE + 3.2, HU - 8.2, DOWN + .32, [11, -11]], [HE - 2.6, HU - 9.8, DOWN - .28, [-11, 12]],
    ];
    const suvs = SUV.map(([e, u, ry, doors]) => { const [x, z] = at2(e, u); vehicle(A, 'suv', x, z, ry, { col: '#08090b', doors }); return { x, z, ry }; });
    const near = [];
    const lanes = [-4.4, -1.2, 2, 5.2];
    const fleet = () => { const r = R(); return r < .5 ? ['taxi'] : r < .62 ? ['van'] : r < .66 ? ['nypd'] : r < .72 ? ['truck', { col: ['#f1f1ee', '#ffffff', '#c22b2b'][(R() * 3) | 0], band: R() < .5 ? '#1d55b8' : null }] : r < .76 ? ['bus'] : ['sedan', { col: ['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#8f9499'][(R() * 7) | 0] }]; };
    const occupied = suvs.map(s => [s.x, s.z, 4]);
    function place(e, u, ry, kind, o, len) {
      const [x, z] = at2(e, u);
      if (occupied.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + len / 2)) return false;
      if (!ST.road(x, z) || !open(x, z)) return false;
      occupied.push([x, z, len / 2]); vehicle(Math.hypot(x - H[0], z - H[1]) < 90 ? A : Far, kind, x, z, ry, o || {});
      near.push([x, z]); return true;
    }
    await SC._h.pause();
    // Seventh Avenue runs downtown: queued south of the SUVs, stopped and skewed north of him
    for (const e0 of lanes) {
      let u = HU - 22 - R() * 5;
      while (u > -300) { const [k, o] = fleet(), len = k === 'bus' ? 12.2 : k === 'truck' ? 8.5 : 5.6; place(e0 + (R() - .5) * .5, u, DOWN + (R() - .5) * .05, k, o, len); u -= len + 1.6 + R() * (u < -150 ? 14 : 5); }
      u = HU + 18 + R() * 4;
      while (u < 270) { const [k, o] = fleet(), len = k === 'bus' ? 12.2 : k === 'truck' ? 8.5 : 5.6; place(e0 + (R() - .5) * .8, u, DOWN + (u < HU + 40 ? (R() - .5) * .5 : (R() - .5) * .06), k, o, len); u += len + 1.6 + R() * 6; }
    }
    await SC._h.pause();
    // cross streets: a few queued blocks each way from the avenue
    for (const [uS, dir] of [[151, 1], [70, -1], [-4, 1], [-84, -1], [-162, 1], [231, -1]]) {
      for (const side of [-1.8, 1.8]) {
        for (const sgn of [-1, 1]) {
          let e = (sgn < 0 ? Math.min(eB(uS), 5) - 14 : 20) * 1;
          for (let k = 0; k < 6; k++) { const [kk, o] = fleet(); if (kk === 'bus') continue; const len = kk === 'truck' ? 8.5 : 5.6; place(e, uS + side, dir > 0 ? EASTW : WESTW, kk, o, len); e += sgn * (len + 1.5 + R() * 6); }
        }
      }
    }
    A.finish('Times Square vehicles near'); Far.finish('Times Square vehicles');

    await SC._h.pause();
    // ---------------------------------------------------------------- the cast
    const cast = [];
    await SC._h.pause();
    // Steve Rogers, mid-stop, in his own clothes from the staged room: a tight white crew-neck T-shirt with short sleeves,
    // high-waisted pleated khaki trousers, a brown belt and brown shoes; dark-blond hair cut short at the back and sides,
    // longer on top and parted on his left, combed over (a 1940s cut).
    const steve = CH.figure(S, 'civilian', H[0], H[1], { ry: DOWN - .5, outfit: 'casual', build: 'heroic', hair: 'side' }); steve.name = 'steve';
    const SKIN_S = '#d9a27f', TEE = '#f3f1ea', KHAKI = '#a08c62', HAIR = '#9c7440';
    recolor(steve, h => h === '161922' || h === '3d5577' ? KHAKI : h === '15171c' ? '#3c2617' : h === 'e4e0d8' ? TEE : isSkin(h) ? SKIN_S : null);
    limbsTo(steve, SKIN_S, 'fore'); limbsTo(steve, SKIN_S, 'upper');      // bare arms below the short sleeves
    { const r = steve.rig;
      r.trunk.scale.x *= 1.09; r.trunk.scale.z *= 1.04;                     // the serum build: broad chest and shoulders
      const tee = std(TEE, .78), kh = std(KHAKI, .82), hairM = std(HAIR, .62), belt = std('#4a2e1b', .45, .1), brass = std('#b89a4e', .3, .8);
      const mesh = (g, m, parent, p, sc, rot) => { const o = new T.Mesh(g, m); o.position.set(...p); if (sc) o.scale.set(...sc); if (rot) o.rotation.set(...rot); o.castShadow = true; parent.add(o); return o; };
      const ball = new T.SphereGeometry(1, 20, 14), tube = new T.CylinderGeometry(.96, 1.04, 1, 18, 1, false);
      // short sleeves: closed tubes round the top of each upper arm (rest-pose shoulder -> elbow axis in the arm's frame)
      r.arms.forEach((arm, i) => {
        const s = i ? 1 : -1, wide = r.build ? r.build.wide : .27;
        const A0 = new T.Vector3(s * wide, .518, 0), E0 = arm.bindE ? new T.Vector3(...arm.bindE) : new T.Vector3(s * .31, .24, .035), d = E0.clone().sub(A0);
        const c = A0.clone().addScaledVector(d, .1), o = mesh(tube, tee, arm.upper, c.toArray(), [.097, d.length() * .6, .097]);
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); o.material.side = T.DoubleSide;
      });
      // crew neck and the tucked-in hem
      mesh(new T.TorusGeometry(.082, .014, 8, 24), tee, r.trunk, [0, .6, .012], null, [PI / 2 - .2, 0, 0]);
      // trousers: high waistband, belt and buckle, front pleats
      mesh(new T.CylinderGeometry(.176, .18, .1, 24), kh, r.trunk, [0, .045, 0], [1, 1, .74]);
      mesh(new T.CylinderGeometry(.18, .182, .035, 24), belt, r.trunk, [0, .075, 0], [1, 1, .75]);
      mesh(new T.BoxGeometry(.045, .032, .012), brass, r.trunk, [0, .075, .136]);
      // his own belt and buckle replace the stock ones
      r.trunk.children.forEach(o => { if (o.isMesh && ['2a211c', 'acbdc9'].includes(o.material.color.getHexString())) o.visible = false; });
      // hair: the figure's side-parted cut (short back and sides, longer on top), in his colour
      r.head.children.forEach(o => { if (o.isMesh && o.material.color.getHexString() === 'af8049') o.material = hairM; });
    }
    legs(steve, [-.52, .72, .3, .12], .06);
    steve.rig.trunk.rotation.x = .16;
    steve.rig.arms[0].reach(-.44, .2, .18); steve.rig.arms[1].reach(.46, .26, -.02);
    S.up(t => { const r = steve.rig; r.head.rotation.y = .75 * Math.sin(t * .55) + .2 * Math.sin(t * 1.3); r.trunk.rotation.y = .22 * Math.sin(t * .55 - .4); r.trunk.rotation.x = .16 + .025 * Math.sin(t * 3.1); });
    cast.push(steve);
    await SC._h.pause();
    // Nick Fury: long black leather coat, black turtleneck, eyepatch, shaved head; walking up through the cars.
    const FU = K.still ? at2(HE + 2.4, HU - 1.3) : at2(HE + 2, HU - 16.5);   // the still has him already through the cars, a few steps from Steve
    const fury = CH.figure(S, 'civilian', FU[0], FU[1], { ry: head(H[0] - FU[0], H[1] - FU[1]), outfit: 'tailored' });
    const fs = '#4b2f22';
    recolor(fury, (h, o) => isSkin(h) ? fs : h === '513227' ? fs : h === '323541' ? '#0d0d0f' : h === '161922' ? '#0c0c0e' : null);
    legs(fury, [-.3, .1, .25, .05], .03);
    fury.rig.arms[0].reach(-.3, -.06, -.1); fury.rig.arms[1].reach(.3, -.06, .14);
    { const coat = std('#111113', .42, .05, { side: T.DoubleSide }), sk = new T.Mesh(new T.CylinderGeometry(.215, .36, .68, 20, 1, true), coat); sk.position.set(0, -.3, -.01); sk.scale.z = .78; fury.rig.trunk.add(sk);
      const col = new T.Mesh(new T.CylinderGeometry(.11, .17, .13, 16, 1, true), coat); col.position.set(0, .62, 0); fury.rig.trunk.add(col);
      const patch = new T.Mesh(new T.SphereGeometry(.05, 12, 8), std('#050505', .5)); patch.position.set(.052, .01, .128); patch.scale.set(1, .85, .35); fury.rig.head.add(patch);
      const strap = new T.Mesh(new T.TorusGeometry(.142, .006, 4, 28), std('#050505', .5)); strap.position.set(0, .03, -.02); strap.rotation.set(PI / 2 - .35, 0, 0); fury.rig.head.add(strap); }
    cast.push(fury);
    await SC._h.pause();
    // S.H.I.E.L.D. agents at the open doors: dark suits and tactical black, sidearms up
    const agents = [[HE - 3.2, HU + 4.2, 1], [HE + 3.6, HU + 4.6, 1], [HE + 7.8, HU - .6, 1], [HE - 7.6, HU + 1.6, 1], [HE + 5.6, HU - 6.2, 1], [HE - 4.9, HU - 7.6, 0], [HE + 8.8, HU + 3.2, 0], [HE - 1.2, HU + 9.8, 1], [HE + .2, HU - 6.4, 0]];
    agents.forEach(([e, u, aim], i) => {
      const [x, z] = at2(e, u), f = CH.figure(S, 'civilian', x, z, { ry: head(H[0] - x, H[1] - z) + (R() - .5) * .3, outfit: 'tailored', pose: 'stand' });
      const tac = i % 3 === 2;
      recolor(f, h => h === '323541' ? (tac ? '#141518' : '#1a1c21') : h === '161922' ? '#121316' : h === '513227' ? '#1b1410' : null);
      if (aim) { f.rig.arms[1].reach(.06, .5, .58); f.rig.arms[0].reach(-.02, .48, .55); const gun = new T.Mesh(new T.BoxGeometry(.04, .12, .2), std('#151515', .4, .6)); gun.position.set(0, .06, .1); f.rig.hands[1].add(gun); legs(f, [-.28, .2, .22, .12], .03); }
      else { f.rig.arms[0].reach(-.28, -.08, .04); f.rig.arms[1].reach(.18, .1, .3); }
      cast.push(f);
    });

    await SC._h.pause();
    // ---------------------------------------------------------------- the crowd: same figure style, true scale
    const outfits = [['', 1], ['casual', 2], ['student', 3], ['mj', 4], ['tailored', 5], ['', 6], ['crew', 7], ['', 8], ['mj', 9], ['', 10], ['student', 11], ['', 12]];
    const poses = ['rest', 'phone', 'walk', 'photo', 'point', 'rest', 'hips', 'walk', 'phone', 'rest', 'photo', 'walk'];
    const tints = ['#2b3442', '#7a2c2a', '#c8c1b3', '#3d5f3a', '#1d1f24', '#6e5a7d', '#b46b2c', '#253f66', '#8b8f96', '#d9cfb8', '#5a3b2a', '#a83b5b'];
    const variant = i => near => bake('civilian', {
      seed: 3 + i * 7, seed2: 11 + i * 13, outfit: outfits[i][0], pose: 'stand',
      after: f => POSE[poses[i]](f, i % 2 ? 1 : -1),
      map: h => h === '161922' || h === '3d5577' ? ['#22262e', '#3a3f4a', '#5b4b3a', '#2f3e57', '#111'][i % 5] : (['ac5237', 'c59949', '58848b', '43556f', '927593', '383b40', '747b89', 'e4e0d8', '282b39', '323541', 'be6e1f'].includes(h) ? tints[i] : null),
    }, near === true ? 0 : near || CELL);
    const variants = outfits.map((_, i) => variant(i));
    const seatCols = ['#3b6fb0', '#c2463e', '#e9e4d8', '#2a2c31', '#5d7d3c', '#d68a2e'];
    const seatVs = seatCols.map((col, i) => near => bake('civilian', { seed: 5 + i * 3, seed2: 9 + i, outfit: i % 2 ? 'mj' : 'student', after: POSE.sit, map: h => ['747b89', '282b39'].includes(h) ? col : h === '161922' ? ['#2b3a55', '#23262c', '#5a4a38'][i % 3] : null }, near === true ? 0 : near || CELL));
    const people = [], close = [];
    const toward = (x, z) => head(H[0] - x, H[1] - z);
    await SC._h.pause();
    // onlookers along the curbs and on Duffy Square, many turned towards him, phones up
    for (let k = 0; k < 4200 && people.length < 340; k++) {
      const a = R() * 6.283, d = 10 + Math.pow(R(), 1.6) * 230, x = H[0] + Math.cos(a) * d, z = H[1] + Math.sin(a) * d;
      const [e, u] = toEU(x, z), band = bandOf(u);
      const inSquare = e > band[0] + 18 && e < band[1] - 18 && u > -270 && u < 200;
      if (!inSquare && R() < .75) continue;
      if (!open(x, z)) continue;
      if (ST.road(x, z)) continue;
      if (Math.hypot(e - TK.e, u - TK.u) < Math.max(TK.w, TK.l) / 2 + 1.5) continue;
      if (people.some(p => Math.hypot(p.x - x, p.z - z) < .9)) continue;
      const looks = d < 60 ? .85 : .35;
      const v = (R() * variants.length) | 0;
      const ry = R() < looks ? toward(x, z) + (R() - .5) * .5 : (R() < .5 ? DOWN : UPT) + (R() - .5) * .4;
      const p = { x, z, ry, v, s: .93 + R() * .12 };
      p.d = d; (d < 15 && close.length < 16 ? close : people).push(p);
    }
    await SC._h.pause();
    // people sitting on the red steps, looking down the square
    const seated = [];
    for (let i = 2; i < steps; i += 2) for (let j = 0; j < 9; j++) {
      if (R() < .45) continue;
      const lz = -TK.l / 2 + (i + .5) * tread, lx = -TK.w / 2 + .7 + j * (TK.w - 1.4) / 8 + (R() - .5) * .3;
      const [x, z] = at2(TK.e - lx, TK.u + lz);   // local x is mirrored by the 180-degree turn
      seated.push({ x, z, y: (i + 1) * rise - .44, ry: DOWN + (R() - .5) * .35, v: (R() * 6) | 0 });
    }
    await SC._h.pause();
    // three tiers: full detail near him, a finer LOD across the square, a coarse one only far off where it is a few pixels
    const mid = people.filter(p => p.d < 55).slice(0, 70), far = people.filter(p => !mid.includes(p));
    let crowdTris = crowd(S, mid, variants, .07);
    await SC._h.pause();
    crowdTris += crowd(S, far, variants, .16);
    await SC._h.pause();
    crowdTris += crowd(S, close, variants, true);
    await SC._h.pause();
    crowdTris += crowd(S, seated, seatVs, .1);

    await SC._h.pause();
    // ---------------------------------------------------------------- labels
    S.label('Steve Rogers', H[0], 2.6, H[1]);
    S.labelObj('Nick Fury', fury, 2.3);
    const s0 = suvs[2]; S.label('S.H.I.E.L.D. SUVs', s0.x, 3.2, s0.z);
    for (const [name, x, y, z] of TS.anchors.labels || []) { const q = TS.at([x, y, z]); S.label(name, q[0], q[1], q[2]); }
    { const p = at2(HE, HU - 120); S.label('Seventh Avenue', p[0], 3, p[1]); }
    S.stats = { ads: TS.anchors.signs, crowd: people.length + close.length + seated.length, crowdTris: Math.round(crowdTris) };

    await SC._h.pause();
    // ---------------------------------------------------------------- camera: wide, push in, circle him, Fury, pull back
    S.near = .3;
    const Hv = new T.Vector3(H[0], 0, H[1]);
    const w0 = at2(5.5, HU - 215), wideP = new T.Vector3(w0[0], 27, w0[1]), wideT = new T.Vector3(H[0], 11, H[1]);
    const blocked = (P, Q) => { for (let k = 1; k < 60; k++) { const u = k / 60, x = P.x + (Q.x - P.x) * u, y = P.y + (Q.y - P.y) * u, z = P.z + (Q.z - P.z) * u; const l = ix.inside(x, z, 1); if (l && l.h + 2 > y) return true; } return false; };
    for (let k = 0; k < 40; k++) { const a = wideP.clone(), d = a.clone().sub(wideT); const pts = [-.04, 0, .04].map(t => new T.Vector3(wideT.x + d.x * Math.cos(t) + d.z * Math.sin(t), a.y, wideT.z - d.x * Math.sin(t) + d.z * Math.cos(t))); if (!pts.some(p => blocked(p, wideT))) break; wideP.y += 2; }
    const p1 = at2(HE + 2, HU - 32), pushP = new T.Vector3(p1[0], 4.5, p1[1]);
    const fv = new T.Vector3(FU[0], 1.6, FU[1]);
    beats(S, { wideP, wideT, pushP, H: Hv, fury: fv, furyFig: fury });
    // the still's frame: x east across the avenue from Steve, z uptown
    S.frameAt = (le, y, lu) => { const q = at2(HE + le, HU + lu); return [q[0], y, q[1]]; };
    if (K.still) {
      // One frame: Steve stopped in the avenue, head turned to the man walking up, the SUVs either side and the
      // signs standing over all of it. From knee height, a few steps downtown of him, looking uptown.
      S.still = 2.2; S.maxPolar = PI * .7;
      S.cam = { p: S.frameAt(-1.5, 1, -5.8), t: S.frameAt(2.3, 4.2, 12), fov: 64 }; S.orbit = { az: [-.7, .7], dist: [.4, 2.2], polar: [.7, PI * .64] };
      if (window.STK) { await SC._h.pause(); dress(S, { H, HE, HU, ST, open, suvs }); }
    }
  };

  // The avenue at the frozen moment: what a stopped Seventh Avenue has on it at this distance, and the precinct
  // holding the kerbs. Local frame: x east of Steve, z downtown (metres).
  function dress(S, c) {
    const k = STK.kit(S, { seed: 2011 }), rnd = k.rnd, on = (e, u) => { const q = at2(c.HE + e, c.HU + u); return c.ST.road(q[0], q[1]); };
    const kerb = (u, sg) => { let e = 0; while (Math.abs(e) < 30 && on(e, u)) e += sg * .25; return e; };
    k.push(c.H[0], 0, c.H[1], GRID);
    // the roadway: utility patches, sealed cracks, covers, a steaming one uptown, tyre marks where the SUVs stopped hard
    for (let i = 0; i < 34; i++) { const e = rnd(-7, 8), u = rnd(-30, 34); if (!on(e, u) || !on(e + 1.5, u) || !on(e - 1.5, u)) continue; k.slab(k.pick(['#3b3d41', '#4a4c50', '#414347', '#35373a']), e, -u, rnd(.8, 2.6), rnd(1.2, 5), rnd(-.04, .04), .012); }
    for (let i = 0; i < 26; i++) { const e = rnd(-7, 8), u = rnd(-28, 30); if (on(e, u)) k.crack(e, -u, rnd(2, 7), rnd(-.5, .5) + (i % 3 ? 0 : 1.5), '#232427'); }
    for (const [e, u, st] of [[-2.6, -2.8, 0], [3.4, 5.5, 0], [.8, -13.5, 0], [1.6, 10.5, 1], [-4.5, 15, 0], [4.8, -21, 1], [-1.5, 24, 0]]) if (on(e, u)) k.manhole(e, -u, st);
    for (const [e, u] of [[-3.6, 2.2], [4.4, -1.2], [5.6, 12]]) if (on(e, u)) k.grate(e, -u);
    for (const s of c.suvs) { const [e0, u0] = toEU(s.x - c.H[0], s.z - c.H[1]), dx = Math.sin(s.ry), dz = Math.cos(s.ry), [de, du] = toEU(dx, dz), a = Math.atan2(de, -du);
      for (const w of [-.8, .8]) { const L = rnd(5, 9), be = e0 - de * (2.6 + L / 2) + du * w, bu = u0 - du * (2.6 + L / 2) - de * w; k.slab('#17181a', be, -bu, .24, L, a, .016); } }
    k.papers(0, 0, 9, 22); k.papers(3, 10, 8, 14);
    // both kerbs: sawhorses, officers keeping people on the pavement, and the furniture of the square
    for (const sg of [-1, 1]) for (let u = -26; u <= 30; u += 3.4) {
      const e = kerb(u, sg); if (Math.abs(e) > 28 || Math.abs(kerb(u + 1.5, sg) - e) > 1.2) continue;
      const i = Math.round((u + 26) / 3.4);
      if (Math.abs(u) < 22) k.barrier(e - sg * .45, -u, rnd(-.08, .08) + (i % 5 === 4 ? .5 : 0));
      const w = e + sg * .9;
      if (i % 4 === 0) k.signpost(w, -u, sg * PI / 2, k.pick(['#1f6a3a', '#b3261e', '#24427c']));
      else if (i % 4 === 1) k.bin(w, -u);
      else if (i % 7 === 2) k.newsbox(w, -u - .5, -sg * PI / 2, '#b3261e'), k.newsbox(w, -u + .1, -sg * PI / 2, '#24427c'), k.newsbox(w, -u + .7, -sg * PI / 2, '#d9a520');
      else if (i % 7 === 5) k.hydrant(w, -u);
    }
    k.trafficCone(-5.2, 4.4); k.trafficCone(5.9, -3.6); k.trafficCone(6.4, 3.1, 1);
    k.pop();
    const P = (e, u, face, o) => { const q = at2(c.HE + e, c.HU + u); return k.person(q[0], q[1], face == null ? head(c.H[0] - q[0], c.H[1] - q[1]) : face, o); };
    for (const [sg, u, pose] of [[-1, -9, 'gesture'], [-1, 2.5, 'stand'], [-1, 13, 'watch'], [1, -12, 'stand'], [1, -1.5, 'gesture'], [1, 9.5, 'watch']]) {
      const e = kerb(u, sg); if (Math.abs(e) > 28) continue; const q = at2(c.HE + e + sg * .2, c.HU + u);
      P(e - sg * 1.1, u, pose === 'gesture' ? head(q[0] - at2(c.HE + e - sg * 1.1, c.HU + u)[0], q[1] - at2(c.HE + e - sg * 1.1, c.HU + u)[1]) : null, { role: 'cop', pose, lod: 1 });
    }
    k.finish('Seventh Avenue, still');
    STK.hold(S);
  }

  // Planned loop: wide down the bowtie (16 s) -> push in along Seventh Avenue (8 s) -> low circle round Steve,
  // looking up past him at the signs (16 s) -> over his shoulder to Fury walking in (6 s) -> rise back to the wide (8 s).
  // Dragging or zooming hands the camera to the viewer; reset starts the loop again. ?beat=<s> pins it (review renders).
  function beats(S, c) {
    const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
    const D = { wide: 16, push: 8, circle: 16, fury: 6, back: 8 }, per = D.wide + D.push + D.circle + D.fury + D.back;
    const P = new T.Vector3(), Q = new T.Vector3(), tmp = new T.Vector3();
    const R0 = 7.5, a0 = Math.atan2(c.pushP.x - c.H.x, c.pushP.z - c.H.z);
    const ring = (a, out, y = 1.05) => out.set(c.H.x + Math.sin(a) * R0, y, c.H.z + Math.cos(a) * R0);
    const sway = (k, out) => { const d = c.wideP.clone().sub(c.wideT), a = Math.sin(k * PI * 2) * .04; out.set(c.wideT.x + d.x * Math.cos(a) + d.z * Math.sin(a), c.wideP.y, c.wideT.z - d.x * Math.sin(a) + d.z * Math.cos(a)); };
    const look = new T.Vector3(c.H.x, 2.6, c.H.z), ringStart = new T.Vector3(); ring(a0, ringStart);
    const toF = c.fury.clone().sub(c.H).setY(0).normalize(), shoulder = new T.Vector3(c.H.x - toF.x * 2.2 + toF.z * .7, 1.95, c.H.z - toF.z * 2.2 - toF.x * .7);
    function pose(t) {
      if (t < D.wide) { sway(t / D.wide, P); Q.copy(c.wideT); return 48; }
      t -= D.wide;
      if (t < D.push) { const u = sm(t / D.push); sway(1, tmp); P.lerpVectors(tmp, c.pushP, Math.min(1, u * 1.6)); if (u > .62) P.lerpVectors(c.pushP, ringStart, (u - .62) / .38); P.y = lerp(tmp.y, 1.05, Math.min(1, u * 1.1)); Q.lerpVectors(c.wideT, look, u); return lerp(48, 56, u); }
      t -= D.push;
      if (t < D.circle) { ring(a0 + sm(t / D.circle) * PI * 2, P); Q.copy(look); return 56; }
      t -= D.circle;
      if (t < D.fury) { const u = sm(Math.min(1, t / 2.5)); ring(a0, tmp); P.lerpVectors(tmp, shoulder, u); Q.lerpVectors(look, c.fury, u); return lerp(56, 42, u); }
      t -= D.fury;
      const u = sm(t / D.back); sway(0, tmp); P.lerpVectors(shoulder, tmp, u); P.y = lerp(1.95, tmp.y, u); Q.lerpVectors(c.fury, c.wideT, u); return lerp(42, 48, u);
    }
    sway(0, P);
    S.cam = { p: P.toArray(), t: c.wideT.toArray(), fov: 48 };
    S.swing = 1e-6;
    const pin = typeof location !== 'undefined' && new URLSearchParams(location.search).get('beat');
    if (pin != null && pin !== '') { const f = pose(+pin); S.cam = { p: P.toArray(), t: Q.toArray(), fov: f }; return; }
    const cq = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cam');
    if (cq) { const v = cq.split(',').map(Number); S.cam = { p: v.slice(0, 3), t: v.slice(3, 6), fov: v[6] || 50 }; return; }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    S.beatPose = t => { const f = pose(((t % per) + per) % per); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    const st = new WeakMap();
    S.scene.onBeforeRender = (r, sc, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S); if (!v || !v.controls) return;
      let s = st.get(v); if (!s) { s = { on: false }; st.set(v, s); }
      if (!v.swing) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; v.controls.minDistance = 2; }
      const f = pose(S.beatT != null ? S.beatT : (S.t - s.t0) % per);
      v.controls.target.copy(Q); cam.position.copy(P); cam.lookAt(Q); cam.updateMatrixWorld();
      if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }
  // shared with scenes/harlem.js (loaded after this file)
  SC._kit616 = { workshop, vehicle, recolor, limbsTo, legs, bake, cluster, crowd, POSE, SKIN, isSkin, at2, toEU, head };
})();
