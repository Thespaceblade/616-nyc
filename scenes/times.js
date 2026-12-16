// 616 NYC • Times Square, spring 2011. Captain America: The First Avenger, the ending:
// Steve Rogers breaks out of the staged 1940s room, runs into the north end of Times Square
// in daylight and stops dead in Seventh Avenue at 47th Street, by the red TKTS steps,
// while black S.H.I.E.L.D. SUVs box him in and Nick Fury walks up through the stopped traffic.
// Metres; x east, z south. Avenue frame: e across the avenues (east), u uptown (north-northeast).
(() => {
  'use strict';
  if (!window.SC || !SC.times) return;
  const { T, std, rng, cv, tex, C, GRID, UP, EAST, Batch } = K;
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
    const f = CH.figure(S0, kind, o.seed || 0, o.seed2 || 0, { pose: o.pose || 'stand', outfit: o.outfit || '', phase: o.phase || 0 });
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

  // ------------------------------------------------------------------ billboards: one atlas of invented 2011 ads
  const ADS = [
    ['show', 'SKYLARK', 'THE NEW MUSICAL', '#0c0a0a', '#e6b84a'], ['show', 'THE LANTERN', 'NOW ON BROADWAY', '#3a0508', '#ffe2a0'],
    ['show', 'CROWN STREET', 'TONY AWARD WINNER', '#0d1830', '#f7f2e8'], ['show', 'MIDNIGHT REVUE', 'TICKETS NOW', '#1b0b2b', '#ff6ad5'],
    ['soda', 'FIZZ', 'OPEN A SMILE', '#d8141c', '#ffffff'], ['soda', 'POLAR', 'ICE COLD', '#0a3c96', '#ffffff'],
    ['tech', 'VANTA 3D', 'SEE IT IN 3D', '#04122e', '#53d2ff'], ['tech', 'KORVA', 'THE NEW SMARTPHONE', '#101010', '#ffffff'],
    ['tech', 'HALCYON HD', 'FULL HD LED TV', '#1a1a1a', '#9cf06b'], ['wireless', 'NOVA', '4G', '#e2007a', '#ffffff'],
    ['wireless', 'ORBIT 7', '4G LTE', '#ff6a00', '#ffffff'], ['fashion', 'ASTOR & LANE', 'NEW YORK', '#f2f0ec', '#111111'],
    ['fashion', 'DENIM 47', 'SPRING 2011', '#24395e', '#f3e9d2'], ['film', 'IRON TIDE', 'JULY 2011', '#0b1c24', '#f28c28'],
    ['film', 'NIGHT HARBOR', 'IN THEATERS FRIDAY', '#161616', '#e9e2cf'], ['film', 'STARFALL', 'SUMMER 2011 IN 3D', '#060b1e', '#9ec4ff'],
    ['bank', 'MERIDIAN BANK', 'BANKING FOR NEW YORK', '#0d6b3a', '#ffffff'], ['bank', 'SUMMIT LIFE', 'PLAN AHEAD', '#003b6f', '#ffd24a'],
    ['news', 'CHANNEL 9', 'LIVE', '#b8000c', '#ffffff'], ['candy', 'CHOCO JOY', 'WORLD', '#ffd200', '#5a2a12'],
    ['watch', 'WESTHOLM', 'GENEVE', '#0a0a0a', '#d9b45a'], ['air', 'BLUE LINE', 'FLY NONSTOP', '#2a8fd6', '#ffffff'],
    ['tv', 'THE PRECINCT', 'TUESDAYS 10/9c', '#2b0f3d', '#ffffff'], ['toy', 'TOYTOWN', 'TIMES SQUARE', '#ffffff', '#e8212b'],
    ['soda', 'GINGER GOLD', 'REFRESH', '#0f5a2a', '#ffe9a6'], ['fashion', 'LUMEN', 'EYEWEAR', '#d9d4cc', '#222222'],
    ['tech', 'PARAGON', 'CAMERAS', '#111111', '#ff2a2a'], ['show', 'BROADWAY BEAT', 'NOW PLAYING', '#000000', '#ffffff'],
  ];
  function paintAd(g, x, y, w, h, ad, R) {
    const [type, title, sub, bg, fg] = ad;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const grd = g.createLinearGradient(x, y, x + w, y + h); grd.addColorStop(0, bg); grd.addColorStop(1, shade(bg, -.35));
    g.fillStyle = grd; g.fillRect(x, y, w, h);
    const big = Math.min(h * .42, w / Math.max(3, title.length * .62));
    const cx = x + w / 2, wide = w / h > 1.6, tall = h / w > 1.4;
    g.globalAlpha = 1;
    if (type === 'soda') { g.strokeStyle = fg; g.lineWidth = h * .05; g.beginPath(); g.moveTo(x, y + h * .72); g.bezierCurveTo(x + w * .3, y + h * .45, x + w * .6, y + h * .95, x + w, y + h * .6); g.stroke(); drawBottle(g, wide ? x + w * .85 : cx, y + h * .55, h * .4, fg); }
    if (type === 'tech') { g.fillStyle = fg; g.globalAlpha = .18; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + w * R(), y + h * R(), h * (.1 + R() * .3), 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#05070a'; g.strokeStyle = fg; g.lineWidth = 3; const pw = wide ? h * .5 : w * .55; g.fillRect(wide ? x + w * .75 - pw / 2 : cx - pw / 2, y + h * .14, pw, pw * .6); g.strokeRect(wide ? x + w * .75 - pw / 2 : cx - pw / 2, y + h * .14, pw, pw * .6); }
    if (type === 'fashion' || type === 'watch' || type === 'film') {   // silhouette of a figure / product, poster style
      g.fillStyle = type === 'film' ? shade(fg, -.2) : fg; g.globalAlpha = type === 'film' ? .55 : .85;
      const fx = wide ? x + w * .78 : cx, fh = h * .78; g.beginPath(); g.arc(fx, y + h * .2, fh * .09, 0, 7); g.fill();
      g.beginPath(); g.moveTo(fx - fh * .16, y + h * .3); g.lineTo(fx + fh * .16, y + h * .3); g.lineTo(fx + fh * .12, y + h); g.lineTo(fx - fh * .12, y + h); g.fill(); g.globalAlpha = 1;
      if (type === 'film') { const gl = g.createRadialGradient(fx, y + h * .4, 2, fx, y + h * .4, h * .7); gl.addColorStop(0, 'rgba(255,170,60,.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h); }
    }
    if (type === 'wireless') { g.fillStyle = shade(bg, .25); g.beginPath(); g.arc(x + w * .8, y + h * .5, h * .6, 0, 7); g.fill(); }
    if (type === 'candy' || type === 'toy') { const cs = ['#e8212b', '#1f5fd6', '#13a34a', '#ff8a00', '#8a2be2']; for (let i = 0; i < 14; i++) { g.fillStyle = cs[i % 5]; g.beginPath(); g.arc(x + w * R(), y + h * R(), h * (.04 + R() * .07), 0, 7); g.fill(); } }
    if (type === 'news') { g.fillStyle = '#111'; g.fillRect(x, y + h * .72, w, h * .28); g.fillStyle = '#fff'; g.font = `700 ${h * .16}px Arial, sans-serif`; g.textAlign = 'left'; g.fillText('BREAKING NEWS  •  WEATHER  •  TRAFFIC', x + w * .03, y + h * .91); }
    if (type === 'show') { g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); for (let i = 0; i < 18; i++) { g.fillStyle = fg; g.globalAlpha = .5; g.beginPath(); g.arc(x + 14 + i * (w - 28) / 17, y + 13, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14 + i * (w - 28) / 17, y + h - 13, 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (type === 'bank' || type === 'air') { g.fillStyle = fg; g.beginPath(); g.arc(wide ? x + h * .5 : cx, wide ? y + h / 2 : y + h * .25, h * (wide ? .3 : .13), 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(wide ? x + h * .5 : cx, wide ? y + h / 2 : y + h * .25, h * (wide ? .17 : .07), 0, 7); g.fill(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tx = wide && type !== 'show' ? x + w * .42 : cx, maxW = wide ? w * .62 : w * .9;
    g.font = `${type === 'show' || type === 'watch' ? 'italic 700' : '900'} ${big}px ${type === 'show' || type === 'watch' ? 'Georgia, serif' : 'Arial Black, Impact, sans-serif'}`;
    g.fillText(title, tx, y + h * (tall ? .62 : .46), maxW);
    g.font = `700 ${Math.max(9, big * .34)}px Arial, sans-serif`;
    g.fillText(sub, tx, y + h * (tall ? .8 : .76), maxW);
    g.restore();
  }
  function shade(hex, k) { const c = C(hex); return '#' + (k > 0 ? c.lerp(C('#ffffff'), k) : c.multiplyScalar(1 + k)).getHexString(); }
  function drawBottle(g, x, y, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - h * .05, y - h * .5); g.lineTo(x + h * .05, y - h * .5); g.lineTo(x + h * .06, y - h * .3); g.quadraticCurveTo(x + h * .15, y - h * .2, x + h * .12, y + h * .5); g.lineTo(x - h * .12, y + h * .5); g.quadraticCurveTo(x - h * .15, y - h * .2, x - h * .06, y - h * .3); g.fill(); }

  function adAtlas() {
    const R = rng(2011), W = 2048, H = 2048, cells = [];
    const rows = [256, 256, 256, 256, 256, 256, 512];
    const c = cv(W, H, g => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      let y = 0, n = 0;
      rows.forEach((rh, ri) => {
        let x = 0;
        const widths = ri === 6 ? [256, 256, 192, 192, 256, 384, 512] : ri % 2 ? [512, 256, 768, 512] : [1024, 256, 384, 384];
        for (const w0 of widths) {
          const w = Math.min(w0, W - x); if (w < 96) break;
          const ad = ADS[(n * 7 + ri * 3) % ADS.length]; n++;
          paintAd(g, x + 2, y + 2, w - 4, rh - 4, ad, R);
          cells.push({ u0: (x + 3) / W, u1: (x + w - 3) / W, v0: 1 - (y + rh - 3) / H, v1: 1 - (y + 3) / H, a: w / rh });
          x += w;
        }
        y += rh;
      });
    });
    const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8;
    return { t, cells };
  }
  // Ground-floor fascias of the period: souvenir shops, delis, electronics, ticket and food counters.
  const STORES = ['NYC GIFTS & SOUVENIRS', 'ELECTRONICS • CAMERAS', 'PHARMACY 24 HRS', 'PIZZA • BY THE SLICE', 'BROADWAY STEAKHOUSE', 'TIMES SQ DELI', 'DISCOUNT THEATRE TICKETS',
    'BURGER HOUSE', 'CANDY WORLD', 'SPORTSWEAR', 'BANK • ATM', 'COFFEE • ESPRESSO', 'HOTEL ENTRANCE', 'DENIM OUTLET', 'SUNGLASSES • HATS', 'BROADWAY CAFE', 'NEWS • SNACKS',
    'COSMETICS', 'SHOES', 'BAGELS • SALADS', 'NEW YORK T-SHIRTS', 'FAMILY RESTAURANT', 'MUSIC • DVD', 'WATCHES • JEWELRY', 'CELL PHONES', 'SEAFOOD GRILL', 'FROZEN YOGURT', 'LUGGAGE', 'TOYS', 'GELATO', 'SPORTS BAR', 'GIFTS'];
  function storeAtlas() {
    const pal = [['#c8102e', '#fff'], ['#0f0f10', '#ffd200'], ['#1d4f9c', '#fff'], ['#ffffff', '#c8102e'], ['#0b6b3a', '#fff'], ['#f2c400', '#111'], ['#5b1a6e', '#fff'], ['#222', '#7fd0ff']];
    const cells = [], c = cv(1024, 1024, g => {
      STORES.forEach((t, i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 64, [bg, fg] = pal[(i * 3) % pal.length];
        g.fillStyle = bg; g.fillRect(x + 1, y + 1, 510, 62); g.strokeStyle = fg; g.globalAlpha = .5; g.strokeRect(x + 5, y + 5, 502, 54); g.globalAlpha = 1;
        g.fillStyle = fg; g.font = '800 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 33, 480);
        cells.push({ u0: (x + 2) / 1024, u1: (x + 510) / 1024, v0: 1 - (y + 63) / 1024, v1: 1 - (y + 1) / 1024 });
      });
    });
    const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return { t, cells };
  }
  // LED video wall frames: each screen shows its own frame and all step together.
  function videoTex() {
    const R = rng(77), F = 8, c = cv(256 * F, 256, g => {
      for (let i = 0; i < F; i++) {
        const x = i * 256, hue = (i * 47) % 360, gr = g.createLinearGradient(x, 0, x + 256, 256);
        gr.addColorStop(0, `hsl(${hue},85%,48%)`); gr.addColorStop(1, `hsl(${(hue + 70) % 360},90%,22%)`);
        g.fillStyle = gr; g.fillRect(x, 0, 256, 256);
        for (let k = 0; k < 7; k++) { g.fillStyle = `hsla(${(hue + k * 30) % 360},100%,${55 + R() * 30}%,.35)`; g.beginPath(); g.arc(x + R() * 256, R() * 256, 20 + R() * 70, 0, 7); g.fill(); }
        g.fillStyle = '#fff'; g.font = '900 54px Arial Black, Impact, sans-serif'; g.textAlign = 'center';
        g.fillText(['LIVE', 'HD', 'NEW', '24/7', 'NYC', 'WOW', 'ON AIR', '3D'][i], x + 128, 150);
      }
    });
    const t = tex(c); t.repeat.set(1 / F, 1); t.wrapS = T.RepeatWrapping; return { t, F };
  }
  function tickerTex(text, col) {
    const c = cv(2048, 64, g => { g.fillStyle = '#050505'; g.fillRect(0, 0, 2048, 64); g.fillStyle = col; g.font = '700 44px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(text, 10, 34); });
    const t = tex(c); t.wrapS = T.RepeatWrapping; return t;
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
  SC.times.build = function (S, D) {
    S.camPlanned = true;
    const R = rng(4711);
    // Clear late-April afternoon (the scene was filmed in Times Square on 23 April 2011): the shared 'day' look.
    // Steve stops in Seventh Avenue at the north end of the square, just south of 47th Street.
    const HE = .5, HU = 148, H = at2(HE, HU);
    const tk = D.b.find(b => b[1] > 2011 && b[0] < 80 && (() => { const p = K.toPts(b[2]); let x = 0, z = 0; p.forEach(q => { x += q[0]; z += q[1]; }); x /= p.length; z /= p.length; return Math.hypot(x - 48, z + 125) < 14; })());
    let TK = { e: -19, u: 133, w: 10.5, l: 21 };
    if (tk) {
      const p = K.toPts(tk[2]).map(([x, z]) => toEU(x, z)); const es = p.map(q => q[0]), us = p.map(q => q[1]);
      TK = { e: (Math.min(...es) + Math.max(...es)) / 2, u: (Math.min(...us) + Math.max(...us)) / 2, w: Math.min(12, Math.max(...es) - Math.min(...es)), l: Math.min(24, Math.max(...us) - Math.min(...us)) };
    }
    const eB = u => -43 - .234 * (u - 150);   // Broadway's line through the bowtie, from the survey
    { const c0 = at2(TK.e, TK.u); S.streetCut = [[H[0], H[1], 14], [c0[0], c0[1], 30]]; for (let u = -240; u <= 110; u += 30) { const q = at2(eB(u), u); S.streetCut.push([q[0], q[1], 12]); } }
    const B = SC._h.base(S, D, 'day', { shadow: 300, at: [H[0], 0, H[1]] });
    const ix = B.ix, ST = surveyTests(D);
    const open = (x, z) => !ix.inside(x, z, .6);

    const A = workshop(S, true), Far = workshop(S, false, .5);

    // ---------------------------------------------------------------- the 2010-11 plaza surface
    // Broadway from 42nd to 47th was a car-free plaza painted with Molly Dilworth's "Cool Water, Hot Island"
    // (July 2010 - June 2011): blocky river of blues and pale tones. Duffy Square: pale granite.
    {
      const pr = rng(19), pal = ['#24507e', '#2f659a', '#4581b4', '#6aa0cb', '#9cc3dc', '#c9dde6', '#1b3c63', '#3a72a6'];
      const map = tex(cv(512, 512, g => { for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) { const n = Math.sin(x * .021 + y * .013) + Math.sin(y * .031 - x * .007) + pr() * 1.2; g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, Math.floor((n + 2) * 1.9)))]; g.fillRect(x, y, 16, 16); } for (let i = 0; i < 9000; i++) { g.fillStyle = pr() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.07)'; g.fillRect(pr() * 512, pr() * 512, 2, 2); } }));
      const gran = tex(cv(256, 256, g => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { const v = 150 + pr() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`; g.fillRect(pr() * 256, pr() * 256, 2, 2); } g.strokeStyle = 'rgba(80,78,72,.4)'; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }));
      const bp = new Batch(), bg = new Batch(), cs = 3;
      for (let u = -262; u < 160; u += cs) {
        let run = null;
        const flush = () => { if (!run) return; const [b, e0, e1] = run; const q = (e, uu) => { const [x, z] = at2(e, uu); return [x, .19, z]; }; const sc = b === bp ? 48 : 8; b.quad(q(e0, u + cs), q(e1, u + cs), q(e1, u), q(e0, u), [0, 1, 0], [[e0 / sc, (u + cs) / sc], [e1 / sc, (u + cs) / sc], [e1 / sc, u / sc], [e0 / sc, u / sc]].map(([a, c]) => [a, -c])); run = null; };
        for (let e = -70; e < 50; e += cs) {
          const [x, z] = at2(e + cs / 2, u + cs / 2);
          let b = null;
          if (!ST.road(x, z) && open(x, z)) {
            if (ST.park(x, z) && Math.hypot(e - TK.e, u - TK.u) < 40) b = bg;
            else if (Math.abs(e + cs / 2 - eB(u)) < 12 && u < 150) b = bp;
          }
          if (run && run[0] === b) run[2] = e + cs; else { flush(); if (b) run = [b, e, e + cs]; }
        }
        flush();
      }
      // quads above were wound for -y; flip them to face up
      for (const b of [bp, bg]) for (let i = 0; i < b.i.length; i += 3) { const t = b.i[i + 1]; b.i[i + 1] = b.i[i + 2]; b.i[i + 2] = t; }
      if (bp.i.length) { const m = bp.mesh(std('#ffffff', .82, 0, { map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false); m.receiveShadow = true; m.name = 'Plaza paint'; S.add(m); }
      if (bg.i.length) { const m = bg.mesh(std('#ffffff', .86, 0, { map: gran, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false); m.receiveShadow = true; m.name = 'Duffy Square paving'; S.add(m); }
    }

    // ---------------------------------------------------------------- Broadway and Seventh Avenue frame
    const bandOf = (u, m = 30) => [Math.min(eB(u), 5) - m, Math.max(eB(u), 5) + m];

    // ---------------------------------------------------------------- billboards and screens
    const atlas = adAtlas(), vid = videoTex();
    const adMat = std('#fff', .5, 0, { map: atlas.t, emissiveMap: atlas.t, emissive: '#ffffff', emissiveIntensity: .95 });
    const vidMat = std('#fff', .4, 0, { map: vid.t, emissiveMap: vid.t, emissive: '#ffffff', emissiveIntensity: 1.25 });
    S.up(t => { vid.t.offset.x = Math.floor(t / 3.2) / vid.F; });
    const bAd = new Batch(), bVid = new Batch(), bSt = new Batch(), frames = workshop(S, false), stores = storeAtlas();
    let nAds = 0; const dbg = { band: 0, open: 0, surf: 0, ok: 0, lots: 0 };
    function quad(batch, c, n, w, h, uv) {   // c centre [x,y,z], n outward normal [nx,nz]
      const r = [n[1], 0, -n[0]], hw = w / 2, hh = h / 2;
      const P = (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a];
      batch.quad(P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh), [n[0], 0, n[1]], uv);
    }
    function sign(c, n, w, h, video) {
      if (video) { const f = (R() * vid.F) | 0; quad(bVid, c, n, w, h, [[f, 0], [f + 1, 0], [f + 1, 1], [f, 1]]); }
      else {
        const a = w / h, fit = atlas.cells.filter(q => q.a / a < 1.45 && a / q.a < 1.45);
        const q = (fit.length ? fit : atlas.cells)[(R() * (fit.length || atlas.cells.length)) | 0];
        quad(bAd, c, n, w, h, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
      }
      // frame and backing box behind the face
      const ry = Math.atan2(n[0], n[1]);
      frames.at(c[0] - n[0] * .35, c[1], c[2] - n[1] * .35, ry, () => frames.box('#1b1c1e', 0, 0, 0, w + .4, h + .4, .6, frames.M.metal));
      nAds++;
    }
    const ots = K.ll(D, 40.75629, -73.98647), otsLot = ix.near(ots[0], ots[1]);
    for (const l of B.lots) {
      const lu = toEU(l.x, l.z)[1];
      if (lu < -285 || lu > 245) continue;
      if (lu < -330 || lu > 290) continue;
      const full = l === otsLot, r = l.ring;
      const top = full ? l.h - 4 : l.h <= 32 ? l.h - .4 : l.h <= 115 ? Math.min(l.h - 2, 30 + R() * 45) : 28 + R() * 28;
      if (top < 8) continue;
      dbg.lots++;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 5.5) continue;
        let nx = dz / L, nz = -dx / L;                               // pick the side that faces out of the lot
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (SC._h.pip(mx + nx * .5, mz + nz * .5, r)) { nx = -nx; nz = -nz; }
        if (SC._h.pip(mx + nx * .5, mz + nz * .5, r)) continue;
        const px = mx + nx * 6, pz = mz + nz * 6, [pe, pu] = toEU(px, pz);
        const bd = bandOf(pu, 42);
        if (pu < -285 || pu > 245 || pe < bd[0] || pe > bd[1]) { dbg.band++; continue; }
        if (!open(px, pz)) { dbg.open++; continue; }
        dbg.ok++;
        // ground-floor fascias along the frontage
        for (let s0 = .6; s0 < L - 4; ) {
          const w = Math.min(L - .6 - s0, 6 + R() * 9), q = stores.cells[(R() * stores.cells.length) | 0], h = Math.min(1.25, w / 7);
          const cxp = a[0] + (dx / L) * (s0 + w / 2) + nx * .62, czp = a[1] + (dz / L) * (s0 + w / 2) + nz * .62;
          quad(bSt, [cxp, 3.75, czp], [nx, nz], w, h, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
          frames.at(cxp - nx * .3, 3.75, czp - nz * .3, Math.atan2(nx, nz), () => frames.box('#202124', 0, 0, 0, w + .2, h + .2, .5, frames.M.metal));
          s0 += w + .4 + R() * 2;
        }
        // rows of panels from above the shopfronts to the top of the sign zone
        const ux = dx / L, uz = dz / L;
        let y = 5.4 + R() * .8;
        while (y < top - 3) {
          const rh = Math.min(top - y, full ? 8 + R() * 10 : 5 + R() * 11);
          let s = .3;
          while (s < L - 2) {
            const w = Math.min(L - .3 - s, (R() < .3 ? L : 5 + R() * 20));
            if (w < 2.5) break;
            const off = .5 + R() * .9, cxp = a[0] + ux * (s + w / 2) + nx * off, czp = a[1] + uz * (s + w / 2) + nz * off;
            const video = R() < .22, gap = .25;
            if (w / rh > 4.2) { const k = Math.ceil(w / rh / 3.5); for (let j = 0; j < k; j++) { const ww = w / k, o2 = -w / 2 + ww * (j + .5); sign([cxp + ux * o2, y + rh / 2, czp + uz * o2], [nx, nz], ww - gap, rh - gap, video); } }
            else if (rh / w > 2.4) { const k = Math.ceil(rh / w / 2); for (let j = 0; j < k; j++) { const hh = rh / k; sign([cxp, y + hh * (j + .5), czp], [nx, nz], w - gap, hh - gap, video); } }
            else sign([cxp, y + rh / 2, czp], [nx, nz], w - gap, rh - gap, video);
            s += w + .25;
          }
          y += rh + (R() < .2 ? .9 : .25);
        }
        // rooftop billboard on low buildings, on a steel frame
        if (!full && l.h < 30 && L > 9 && R() < .65) {
          const w = Math.min(L - 2, 12 + R() * 14), h = 7 + R() * 7, cx = mx - nx * 1.5, cz = mz - nz * 1.5;
          sign([cx + nx * .2, l.h + 1.5 + h / 2, cz + nz * .2], [nx, nz], w, h, false);
          for (let k = -1; k <= 1; k += 2) frames.rod('#3a3c3f', [cx + ux * k * w * .35 - nx * 2, l.h, cz + uz * k * w * .35 - nz * 2], [cx + ux * k * w * .35, l.h + 1.5 + h * .7, cz + uz * k * w * .35], .12, frames.M.metal);
        }
      }
    }
    if (bAd.i.length) { const m = bAd.mesh(adMat, false); m.name = 'Billboards'; S.add(m); }
    if (bVid.i.length) { const m = bVid.mesh(vidMat, false); m.name = 'Video walls'; S.add(m); }
    if (bSt.i.length) { const m = bSt.mesh(std('#fff', .55, 0, { map: stores.t, emissiveMap: stores.t, emissive: '#fff', emissiveIntensity: .55 }), false); m.name = 'Store fascias'; S.add(m); }
    frames.finish('Sign frames');

    // One Times Square: the news zipper round the lower floors, and the New Year's ball on its mast.
    if (otsLot) {
      const zt = tickerTex('  STOCKS CLOSE HIGHER ON STRONG EARNINGS  •  CITY PREPARES FOR MEMORIAL DAY WEEKEND  •  SUNNY, HIGH OF 68  •  SUBWAY SERVICE CHANGES THIS WEEKEND  •  NEW BRIDGE OPENS UPSTATE  •', '#ffb21c');
      const zm = std('#fff', .5, 0, { map: zt, emissiveMap: zt, emissive: '#fff', emissiveIntensity: 1.4 });
      const zb = new Batch(), r = otsLot.ring;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue;
        let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if (SC._h.pip((a[0] + b[0]) / 2 + nx * .5, (a[1] + b[1]) / 2 + nz * .5, r)) { nx = -nx; nz = -nz; }
        const c = [(a[0] + b[0]) / 2 + nx * 1.3, 13.4, (a[1] + b[1]) / 2 + nz * 1.3];
        quad(zb, c, [nx, nz], L + 1.2, 1.3, [[0, 0], [L / 60, 0], [L / 60, 1], [0, 1]]);
      }
      const zmsh = zb.mesh(zm, false); zmsh.name = 'News zipper'; S.add(zmsh);
      S.up(t => { zt.offset.x = t * .045; });
      const ball = new T.Mesh(new T.IcosahedronGeometry(1.85, 2), std('#e4f1ff', .15, .7, { emissive: '#bcd8ff', emissiveIntensity: .25, flatShading: true }));
      ball.position.set(otsLot.x, otsLot.h + 9, otsLot.z); ball.name = 'Times Square ball'; S.add(ball);
      A.cyl('#6b737a', otsLot.x, otsLot.h + 4, otsLot.z, .18, 8, A.M.metal);
    }

    // ---------------------------------------------------------------- Duffy Square: TKTS red steps, Father Duffy, George M. Cohan
    const TKc = at2(TK.e, TK.u), steps = 27, rise = 4.9 / steps, tread = (TK.l - 3.2) / steps;
    A.at(TKc[0], 0, TKc[1], UPT, () => {   // local +z = uptown; the steps rise to the north and face south down the square
      const z0 = -TK.l / 2;
      for (let i = 0; i < steps; i++) {
        const y = (i + 1) * rise, z = z0 + (i + .5) * tread;
        A.box('#c41018', 0, y - rise / 2, z, TK.w, rise, tread, A.M.redglass);
        A.box('#ff3a30', 0, y - rise + .01, z - tread / 2 + .01, TK.w - .1, rise - .02, .02, A.M.lit);   // lit riser
      }
      const zt = z0 + steps * tread;
      A.box('#b50e16', 0, 4.9 - .1, zt + 1.6, TK.w, .2, 3.2, A.M.redglass);                // top landing
      for (const sx of [-1, 1]) {
        A.box('#cfe3ea', sx * (TK.w / 2 + .03), 2.9, 0, .05, 1.0, TK.l - .2, A.M.clear);     // glass balustrade
        A.box('#cfe3ea', sx * (TK.w / 2 + .03), 2.45 + .5, 0, .05, 5.9, .05, A.M.clear);
        A.rod('#c9ced2', [sx * (TK.w / 2 + .03), rise + 1.05, z0], [sx * (TK.w / 2 + .03), 4.9 + 1.05, zt], .03, A.M.metal);
      }
      A.box('#9b0c12', 0, 2.4, zt + 1.5, TK.w - .2, 4.8, 3.0, A.M.paint);                // ticket booth under the top
      for (let k = -3; k <= 3; k++) A.box('#14202a', k * 1.35, 1.75, zt + 3.02, 1.05, 1.3, .04, A.M.glass);
      A.box('#ffffff', 0, 3.35, zt + 3.03, 4.2, .55, .03, A.M.lit);
      // Father Duffy: bronze on a granite plinth in front of the tall Celtic cross, just north of the booth
      A.box('#7f7a73', 0, .8, zt + 6.2, 2.2, 1.6, 1.8, A.M.matte); A.box('#8a857d', 0, 4.4, zt + 7.2, .7, 8.8, .6, A.M.matte);
      A.box('#8a857d', 0, 7.0, zt + 7.2, 2.6, .6, .6, A.M.matte); A.cyl('#8a857d', 0, 7.0, zt + 7.2, .95, .35, A.M.matte, PI / 2);
      // George M. Cohan at the south tip, facing 46th Street
      A.box('#7f7a73', 0, 1.0, z0 - 7.5, 1.6, 2.0, 1.6, A.M.matte);
    });
    const bronze = '#5b4a33';
    const duffy = at2(TK.e, TK.u + TK.l / 2 + 6.2 + 0), cohan = at2(TK.e, TK.u - TK.l / 2 - 7.5);
    for (const [p, y, ry, sc] of [[duffy, 1.6, DOWN, 1.28], [cohan, 2.0, DOWN, 1.3]]) {
      const f = CH.figure(S, 'civilian', p[0], p[1], { y, ry, scale: sc, outfit: 'tailored' });
      f.traverse(o => { if (o.isMesh) o.material = A.M.metal.clone(); });
      const bm = std(bronze, .45, .75); f.traverse(o => { if (o.isMesh) o.material = bm; });
      POSE.rest(f);
    }
    // plaza furniture of the 2009-11 pedestrian plazas: tables, chairs, big steel planters
    for (let k = 0; k < 70; k++) {
      const e = -46 + R() * 44, u = -20 + R() * 150, [x, z] = at2(e, u);
      if (!open(x, z) || ST.road(x, z) || Math.hypot(e - TK.e, u - TK.u) < 15) continue;
      if (Math.hypot(x - H[0], z - H[1]) < 12) continue;
      if (k % 5 === 0) { A.at(x, 0, z, GRID, () => { A.box('#56595c', 0, .45, 0, 1.3, .9, 3.6, A.M.metal); A.ball('#3e6a2e', 0, 1.05, 0, .75, .45, 1.7); }); continue; }
      A.at(x, 0, z, R() * 6, () => {
        A.cyl('#b9bcbe', 0, .72, 0, .38, .03, A.M.metal); A.cyl('#8d9094', 0, .36, 0, .03, .72, A.M.metal);
        for (let j = 0; j < 3; j++) { const a = j * 2.1; A.at(Math.sin(a) * .75, 0, Math.cos(a) * .75, a + PI, () => { A.box('#a7aaad', 0, .45, 0, .42, .03, .42, A.M.metal); A.box('#a7aaad', 0, .7, -.2, .42, .5, .03, A.M.metal); for (const s of [-1, 1]) A.box('#7c8084', s * .18, .22, 0, .03, .45, .03, A.M.metal); }); }
      });
    }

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
    // Seventh Avenue runs downtown: queued south of the SUVs, stopped and skewed north of him
    for (const e0 of lanes) {
      let u = HU - 22 - R() * 5;
      while (u > -300) { const [k, o] = fleet(), len = k === 'bus' ? 12.2 : k === 'truck' ? 8.5 : 5.6; place(e0 + (R() - .5) * .5, u, DOWN + (R() - .5) * .05, k, o, len); u -= len + 1.6 + R() * (u < -150 ? 14 : 5); }
      u = HU + 18 + R() * 4;
      while (u < 270) { const [k, o] = fleet(), len = k === 'bus' ? 12.2 : k === 'truck' ? 8.5 : 5.6; place(e0 + (R() - .5) * .8, u, DOWN + (u < HU + 40 ? (R() - .5) * .5 : (R() - .5) * .06), k, o, len); u += len + 1.6 + R() * 6; }
    }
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

    // ---------------------------------------------------------------- the cast
    const cast = [];
    // Steve Rogers, mid-stop, in his own clothes from the staged room: a tight white crew-neck T-shirt with short sleeves,
    // high-waisted pleated khaki trousers, a brown belt and brown shoes; dark-blond hair cut short at the back and sides,
    // longer on top and parted on his left, combed over (a 1940s cut).
    const steve = CH.figure(S, 'civilian', H[0], H[1], { ry: DOWN - .5, outfit: 'casual' }); steve.name = 'steve';
    const SKIN_S = '#d9a27f', TEE = '#f3f1ea', KHAKI = '#a08c62', HAIR = '#9c7440';
    recolor(steve, h => h === '161922' ? KHAKI : h === '15171c' ? '#3c2617' : h === 'e4e0d8' ? TEE : isSkin(h) ? SKIN_S : null);
    limbsTo(steve, SKIN_S, 'fore'); limbsTo(steve, SKIN_S, 'upper');      // bare arms below the short sleeves
    { const r = steve.rig;
      r.trunk.scale.x *= 1.09; r.trunk.scale.z *= 1.04;                     // the serum build: broad chest and shoulders
      const tee = std(TEE, .78), kh = std(KHAKI, .82), hairM = std(HAIR, .62), belt = std('#4a2e1b', .45, .1), brass = std('#b89a4e', .3, .8);
      const mesh = (g, m, parent, p, sc, rot) => { const o = new T.Mesh(g, m); o.position.set(...p); if (sc) o.scale.set(...sc); if (rot) o.rotation.set(...rot); o.castShadow = true; parent.add(o); return o; };
      const ball = new T.SphereGeometry(1, 20, 14), tube = new T.CylinderGeometry(1, 1, 1, 18, 1, true);
      // short sleeves: open tubes round the top of each upper arm (rest-pose shoulder -> elbow axis in the arm's frame)
      r.arms.forEach((arm, i) => {
        const s = i ? 1 : -1, A0 = new T.Vector3(s * .27, .54, 0), E0 = new T.Vector3(s * .31, .24, .035), d = E0.clone().sub(A0);
        const c = A0.clone().addScaledVector(d, .26), o = mesh(tube, tee, arm.upper, c.toArray(), [.083, d.length() * .5, .083]);
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); o.material.side = T.DoubleSide;
      });
      // crew neck and the tucked-in hem
      mesh(new T.TorusGeometry(.082, .014, 8, 24), tee, r.trunk, [0, .6, .012], null, [PI / 2 - .2, 0, 0]);
      // trousers: high waistband, belt and buckle, front pleats
      mesh(new T.CylinderGeometry(.176, .18, .1, 24), kh, r.trunk, [0, .045, 0], [1, 1, .74]);
      mesh(new T.CylinderGeometry(.18, .182, .035, 24), belt, r.trunk, [0, .075, 0], [1, 1, .75]);
      mesh(new T.BoxGeometry(.045, .032, .012), brass, r.trunk, [0, .075, .136]);
      // hair: hide the stock cap and build the cut
      r.head.children.forEach(o => { if (o.isMesh && o.material.color.getHexString() === 'af8049') o.visible = false; });
      mesh(ball, hairM, r.head, [.004, .108, -.012], [.13, .085, .158]);                 // crown, longer on top
      mesh(ball, hairM, r.head, [-.03, .158, .052], [.085, .036, .07], [.15, -.3, .12]);  // combed-over front swept to his right
      mesh(ball, hairM, r.head, [.06, .148, .03], [.055, .03, .07], [0, 0, -.25]);        // the parting side, lower
      for (const sx of [-1, 1]) mesh(ball, hairM, r.head, [sx * .118, .045, -.03], [.022, .072, .098]);   // short sides
      mesh(ball, hairM, r.head, [0, .05, -.118], [.112, .095, .05]);                      // tapered back
    }
    legs(steve, [-.52, .72, .3, .12], .06);
    steve.rig.trunk.rotation.x = .16;
    steve.rig.arms[0].reach(-.44, .2, .18); steve.rig.arms[1].reach(.46, .26, -.02);
    S.up(t => { const r = steve.rig; r.head.rotation.y = .75 * Math.sin(t * .55) + .2 * Math.sin(t * 1.3); r.trunk.rotation.y = .22 * Math.sin(t * .55 - .4); r.trunk.rotation.x = .16 + .025 * Math.sin(t * 3.1); });
    cast.push(steve);
    // Nick Fury: long black leather coat, black turtleneck, eyepatch, shaved head; walking up through the cars.
    const FU = at2(HE + 2, HU - 16.5), fury = CH.figure(S, 'civilian', FU[0], FU[1], { ry: head(H[0] - FU[0], H[1] - FU[1]), outfit: 'tailored' });
    const fs = '#4b2f22';
    recolor(fury, (h, o) => isSkin(h) ? fs : h === '513227' ? fs : h === '323541' ? '#0d0d0f' : h === '161922' ? '#0c0c0e' : null);
    legs(fury, [-.3, .1, .25, .05], .03);
    fury.rig.arms[0].reach(-.3, -.06, -.1); fury.rig.arms[1].reach(.3, -.06, .14);
    { const coat = std('#111113', .42, .05, { side: T.DoubleSide }), sk = new T.Mesh(new T.CylinderGeometry(.215, .36, .68, 20, 1, true), coat); sk.position.set(0, -.3, -.01); sk.scale.z = .78; fury.rig.trunk.add(sk);
      const col = new T.Mesh(new T.CylinderGeometry(.11, .17, .13, 16, 1, true), coat); col.position.set(0, .62, 0); fury.rig.trunk.add(col);
      const patch = new T.Mesh(new T.SphereGeometry(.05, 12, 8), std('#050505', .5)); patch.position.set(.052, .01, .128); patch.scale.set(1, .85, .35); fury.rig.head.add(patch);
      const strap = new T.Mesh(new T.TorusGeometry(.142, .006, 4, 28), std('#050505', .5)); strap.position.set(0, .03, -.02); strap.rotation.set(PI / 2 - .35, 0, 0); fury.rig.head.add(strap); }
    cast.push(fury);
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

    // ---------------------------------------------------------------- the crowd: same figure style, true scale
    const outfits = [['', 1], ['casual', 2], ['student', 3], ['mj', 4], ['tailored', 5], ['', 6], ['crew', 7], ['', 8], ['mj', 9], ['', 10], ['student', 11], ['', 12]];
    const poses = ['rest', 'phone', 'walk', 'photo', 'point', 'rest', 'hips', 'walk', 'phone', 'rest', 'photo', 'walk'];
    const tints = ['#2b3442', '#7a2c2a', '#c8c1b3', '#3d5f3a', '#1d1f24', '#6e5a7d', '#b46b2c', '#253f66', '#8b8f96', '#d9cfb8', '#5a3b2a', '#a83b5b'];
    const variant = i => near => bake('civilian', {
      seed: 3 + i * 7, seed2: 11 + i * 13, outfit: outfits[i][0], pose: 'stand',
      after: f => POSE[poses[i]](f, i % 2 ? 1 : -1),
      map: h => h === '161922' ? ['#22262e', '#3a3f4a', '#5b4b3a', '#2f3e57', '#111'][i % 5] : (['ac5237', 'c59949', '58848b', '43556f', '927593', '383b40', '747b89', 'e4e0d8', '282b39', '323541', 'be6e1f'].includes(h) ? tints[i] : null),
    }, near === true ? 0 : near || CELL);
    const variants = outfits.map((_, i) => variant(i));
    const seatCols = ['#3b6fb0', '#c2463e', '#e9e4d8', '#2a2c31', '#5d7d3c', '#d68a2e'];
    const seatVs = seatCols.map((col, i) => near => bake('civilian', { seed: 5 + i * 3, seed2: 9 + i, outfit: i % 2 ? 'mj' : 'student', after: POSE.sit, map: h => ['747b89', '282b39'].includes(h) ? col : h === '161922' ? ['#2b3a55', '#23262c', '#5a4a38'][i % 3] : null }, near === true ? 0 : near || CELL));
    const people = [], close = [];
    const toward = (x, z) => head(H[0] - x, H[1] - z);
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
    // people sitting on the red steps, looking down the square
    const seated = [];
    for (let i = 2; i < steps; i += 2) for (let j = 0; j < 9; j++) {
      if (R() < .45) continue;
      const lz = -TK.l / 2 + (i + .5) * tread, lx = -TK.w / 2 + .7 + j * (TK.w - 1.4) / 8 + (R() - .5) * .3;
      const [x, z] = at2(TK.e - lx, TK.u + lz);   // local x is mirrored by the 180-degree turn
      seated.push({ x, z, y: (i + 1) * rise - .44, ry: DOWN + (R() - .5) * .35, v: (R() * 6) | 0 });
    }
    // three tiers: full detail near him, a finer LOD across the square, a coarse one only far off where it is a few pixels
    const mid = people.filter(p => p.d < 55).slice(0, 70), far = people.filter(p => !mid.includes(p));
    let crowdTris = crowd(S, mid, variants, .07) + crowd(S, far, variants, .16) + crowd(S, close, variants, true) + crowd(S, seated, seatVs, .1);

    // ---------------------------------------------------------------- labels
    S.label('Steve Rogers', H[0], 2.6, H[1]);
    S.labelObj('Nick Fury', fury, 2.3);
    const s0 = suvs[2]; S.label('S.H.I.E.L.D. SUVs', s0.x, 3.2, s0.z);
    S.label('TKTS red steps', TKc[0], 7.5, TKc[1]);
    if (otsLot) S.label('One Times Square', otsLot.x, otsLot.h + 14, otsLot.z);
    { const p = at2(HE, HU - 120); S.label('Seventh Avenue', p[0], 3, p[1]); }
    S.stats = { dbg, ads: nAds, crowd: people.length + close.length + seated.length, crowdTris: Math.round(crowdTris) };

    // ---------------------------------------------------------------- camera: wide, push in, circle him, Fury, pull back
    S.near = .3;
    const Hv = new T.Vector3(H[0], 0, H[1]);
    const w0 = at2(5.5, HU - 215), wideP = new T.Vector3(w0[0], 27, w0[1]), wideT = new T.Vector3(H[0], 11, H[1]);
    const blocked = (P, Q) => { for (let k = 1; k < 60; k++) { const u = k / 60, x = P.x + (Q.x - P.x) * u, y = P.y + (Q.y - P.y) * u, z = P.z + (Q.z - P.z) * u; const l = ix.inside(x, z, 1); if (l && l.h + 2 > y) return true; } return false; };
    for (let k = 0; k < 40; k++) { const a = wideP.clone(), d = a.clone().sub(wideT); const pts = [-.04, 0, .04].map(t => new T.Vector3(wideT.x + d.x * Math.cos(t) + d.z * Math.sin(t), a.y, wideT.z - d.x * Math.sin(t) + d.z * Math.cos(t))); if (!pts.some(p => blocked(p, wideT))) break; wideP.y += 2; }
    const p1 = at2(HE + 2, HU - 32), pushP = new T.Vector3(p1[0], 4.5, p1[1]);
    const fv = new T.Vector3(FU[0], 1.6, FU[1]);
    beats(S, { wideP, wideT, pushP, H: Hv, fury: fv, furyFig: fury });
  };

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
