// 616 NYC | district: Flushing Meadows-Corona Park, Queens. The heart of the 1939 and 1964 World's Fair grounds as
// they stand: the Unisphere in its pool, the avenues and paths that fan out from it, the Fountains of the Fairs
// down the main mall to the Pool of Industry and the Fountain of the Planets, the New York State Pavilion (the Tent
// of Tomorrow's sixteen columns and cable roof, the three observation towers, the round Theaterama), the Queens
// Museum, the tennis centre (Arthur Ashe, Louis Armstrong, the Grandstand, the outer courts), Citi Field (2009;
// Shea Stadium on its own ground beside it until then), the 7 train's viaduct with Mets-Willets Point and a train
// in the station, the Port Washington Branch, and traffic on the parkways round the edge.
// The lawns, trees, lakes and ordinary buildings stay the shared city's; the district replaces only what it names.
// Survey: OpenStreetMap (districts/flushing-data.js, made by tools/districts/osm.py flushing). District metres
// about 40.7495, -73.8450: x east, y up, z south.
(() => {
  'use strict';
  const DATA = (K.districtData || {}).flushing; if (!DATA || !K.districts) return;
  const T = THREE, { std, rng, C } = K, pi = Math.PI, tau = pi * 2;
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const mid = r => { let x = 0, z = 0; r.forEach(p => { x += p[0] / r.length; z += p[1] / r.length; }); return [x, z]; };
  const grow = (r, k, c = mid(r)) => r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
  const circle = (x, z, r, n = 32) => [...Array(n)].map((_, i) => [x + Math.cos(i / n * tau) * r, z + Math.sin(i / n * tau) * r]);
  const UNI = [DATA.unisphere[0] / 10, DATA.unisphere[1] / 10], PLAZA = 96;
  const POOL = pts(DATA.pool), INDUSTRY = pts(DATA.industry), TENT = pts(DATA.tent), MUSEUM = pts(DATA.museum), THEATER = pts(DATA.theater);
  const ASHE = pts(DATA.ashe), ARMSTRONG = pts(DATA.armstrong), GRAND = pts(DATA.grandstand), CITI = pts(DATA.citi);
  const TOWERS = [DATA.towers[0] / 10, DATA.towers[1] / 10];
  const SHEA = [-258, -670], SHEA_R = 108;                 // Shea Stadium (1964-2008), where Citi Field's car park is now
  // the tent's ellipse: centre, half-axes and the turn of its long axis
  const ELL = (() => {
    const [cx, cz] = mid(TENT); let sxx = 0, szz = 0, sxz = 0; TENT.forEach(([x, z]) => { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); });
    const ang = .5 * Math.atan2(2 * sxz, sxx - szz); let A = 0, B = 0;
    TENT.forEach(([x, z]) => { A = Math.max(A, Math.abs((x - cx) * Math.cos(ang) + (z - cz) * Math.sin(ang))); B = Math.max(B, Math.abs(-(x - cx) * Math.sin(ang) + (z - cz) * Math.cos(ang))); });
    return { cx, cz, A, B, ang };
  })();
  const TOWER = [[-8, 0, 69, 10], [5, -9, 46, 9], [6, 9, 18, 8]].map(([dx, dz, h, r]) => [TOWERS[0] + dx, TOWERS[1] + dz, h, r]);

  // ------------------------------------------------------------------ instanced parts and coloured surfaces
  const GEO = { box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, 12), cyl6: new T.CylinderGeometry(1, 1, 1, 6), disc: new T.CylinderGeometry(1, 1, 1, 28), ball: new T.IcosahedronGeometry(1, 1), get crown() { return K.leaves.clump(true); }, ball0: new T.IcosahedronGeometry(1, 0), cone: new T.CylinderGeometry(0, 1, 1, 8) };
  function kit() {
    const groups = new Map();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([tr, C(col)]); }
    const put = (g, m, col, x, y, z, w, h, d, rx, ry, rz) => part(GEO[g], m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => put('box', m, col, x, y, z, w, h, d, rx, ry, rz);
    const cyl = (m, col, x, y, z, r, h, g = 'cyl') => put(g, m, col, x, y, z, r, h, r);
    function rod(m, col, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A); part(GEO.box, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()), new T.Vector3(r, u.length(), r))); }
    function finish(group, name, shadow) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = !!shadow; im.receiveShadow = !m.userData.flat; im.name = name; im.frustumCulled = false; group.add(im);
      }
      groups.clear();
    }
    return { put, box, cyl, rod, finish };
  }
  function surf() {
    const P = [], Cc = [], N = [], c = new T.Color();
    function tri(a, b, d, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (ny < -.001) { const t = b; b = d; d = t; nx = -nx; ny = -ny; nz = -nz; }          // everything here is seen from above
      c.set(col); for (const p of [a, b, d]) { P.push(p[0], p[1], p[2]); Cc.push(c.r, c.g, c.b); N.push(nx, ny, nz); }
    }
    const quad = (a, b, d, e, col) => { tri(a, b, d, col); tri(a, d, e, col); };
    function cap(ring, y, col, holes = []) { const all = ring.concat(...holes); for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), holes.map(h => h.map(p => new T.Vector2(p[0], p[1]))))) tri(...f.map(i => [all[i][0], y, all[i][1]]), col); }
    const wall = (a, b, y0, y1, col) => quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
    function prism(ring, y0, y1, col, top = col) { for (let i = 0; i < ring.length; i++) wall(ring[i], ring[(i + 1) % ring.length], y0, y1, col); cap(ring, y1, top); }
    // a strip of ground along a line
    function ribbon(line, half, y, col) {
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue; const nx = (b[1] - a[1]) / L * half, nz = -(b[0] - a[0]) / L * half;
        quad([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz], col);
        if (i) { const p = line[i - 1], Lp = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1, px = (a[1] - p[1]) / Lp * half, pz = -(a[0] - p[0]) / Lp * half; tri([a[0], y, a[1]], [a[0] + px, y, a[1] + pz], [a[0] + nx, y, a[1] + nz], col); tri([a[0], y, a[1]], [a[0] - px, y, a[1] - pz], [a[0] - nx, y, a[1] - nz], col); }
      }
    }
    // a seating bowl: the outer wall up to h(point), seats raking down to the ring shrunk by f about its middle
    function bowl(ring, h, f, yIn, wallCol, seatCol, skip) {
      const c = mid(ring), n = ring.length;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n]; if (skip && skip(a, b)) continue;
        const ha = h(a), hb = h(b), ia = [c[0] + (a[0] - c[0]) * f, c[1] + (a[1] - c[1]) * f], ib = [c[0] + (b[0] - c[0]) * f, c[1] + (b[1] - c[1]) * f];
        quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], hb, b[1]], [a[0], ha, a[1]], wallCol);
        const ka = [a[0] + (ia[0] - a[0]) * .1, a[1] + (ia[1] - a[1]) * .1], kb = [b[0] + (ib[0] - b[0]) * .1, b[1] + (ib[1] - b[1]) * .1];
        quad([a[0], ha, a[1]], [b[0], hb, b[1]], [kb[0], hb, kb[1]], [ka[0], ha, ka[1]], wallCol);                           // the rim
        quad([ka[0], ha, ka[1]], [kb[0], hb, kb[1]], [ib[0], yIn, ib[1]], [ia[0], yIn, ia[1]], seatCol);
      }
      return grow(ring, f, c);
    }
    function mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return new T.Mesh(g, mat); }
    return { tri, quad, cap, wall, prism, ribbon, bowl, mesh, get n() { return P.length / 9; } };
  }
  // a point at distance s along a line, and its heading
  function along(line, s) {
    for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === line.length - 2) { const k = s / (L || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; } s -= L; }
  }
  const length = line => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);

  // ================================================================== the district
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, thin = ctx.detail < 1, R = rng(1964), some = () => !thin || R() < ctx.detail;
    const gy = ctx.groundY, anchors = { labels: [] }, free = (x, z) => !ctx.clear(x, z);
    const M = { stone: std('#fff', .86), metal: std('#fff', .42, .65), paint: std('#fff', .6, .1), lit: new T.MeshBasicMaterial({ color: '#fff' }), water: std('#fff', .1, .25) };
    M.lit.userData.flat = true;
    const A = kit(), Af = kit(), P = surf(), Wt = surf();                // P: ground and masses; Wt: water
    const PAVE = '#a59f93', PATH = '#8f8a80', CONC = '#cfc9bb', WATER = night ? '#16303d' : '#3f6f86', SHALLOW = night ? '#1b3642' : '#4a7a8c';

    // ================================================================ the Unisphere, its pool and plaza
    {
      const [ux, uz] = UNI;
      P.cap(circle(ux, uz, PLAZA, 48), gy, PAVE, [POOL.slice().reverse()]);
      for (let i = 0; i < POOL.length; i++) { const a = POOL[i], b = POOL[(i + 1) % POOL.length]; P.wall(a, b, gy, gy + .55, '#b7b2a6'); }
      P.cap(grow(POOL, 1.012), gy + .55, '#b7b2a6', [grow(POOL, .985).reverse()]);
      Wt.cap(grow(POOL, .985), gy + .32, WATER);
      if (ctx.has('unisphere')) {
        if (near && K.landmarks && K.landmarks.unisphere) K.landmarks.unisphere({ add: o => G.add(o), up: ctx.up }, ux, uz);
        else if (near && window.L && L.unisphere) L.unisphere({ add: o => G.add(o), up: ctx.up }, ux, uz);
        else {                                                             // from afar: the globe's cage on its tripod
          const cage = new T.Mesh(new T.SphereGeometry(18.3, 12, 8), new T.MeshBasicMaterial({ color: '#aab2ba', wireframe: true })); cage.position.set(ux, 24, uz); cage.rotation.z = .4; cage.name = 'Unisphere'; G.add(cage);
          A.cyl(M.metal, '#aab2ba', ux, 3.5, uz, 2.2, 7, 'cyl6');
        }
        if (near && ctx.has('fountain')) {                                 // the ring of jets that throws water at the globe
          const wm = new T.MeshBasicMaterial({ color: '#eaf6fb', transparent: true, opacity: night ? .3 : .55, depthWrite: false }), jets = new T.InstancedMesh(GEO.cone, wm, 48), m4 = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion();
          for (let k = 0; k < 48; k++) { const a = k / 48 * tau; e.set(Math.sin(a) * -.45, 0, Math.cos(a) * .45); m4.compose(new T.Vector3(ux + Math.cos(a) * 30, gy + 4.6, uz + Math.sin(a) * 30), q.setFromEuler(e), new T.Vector3(.5, 9, .5)); jets.setMatrixAt(k, m4); }
          jets.name = 'Unisphere fountain'; jets.frustumCulled = false; G.add(jets);
        }
      }
      anchors.unisphere = [ux, 0, uz]; anchors.plaza = PLAZA; anchors.labels.push(['Unisphere', ux, 50, uz]);
    }

    // ================================================================ avenues, paths, pools down the mall
    for (const [kind, f] of DATA.walk) { if (!near && kind !== 2) continue; P.ribbon(pts(f), kind === 2 ? 5.5 : kind ? 1.7 : 1.2, gy + (kind === 2 ? .03 : .05), kind === 2 ? PAVE : PATH); }
    for (const f of DATA.areas) { const r = pts(f); if (r.length > 2) P.cap(r, gy + .04, PAVE); }
    if (near) for (const f of DATA.gardens) { const r = pts(f); if (r.length > 2) P.cap(r, gy + .02, ctx.season === 'winter' ? '#7d8060' : '#4f7d3c'); }
    {
      P.cap(grow(INDUSTRY, 1.03), gy + .06, '#b7b2a6', [INDUSTRY.slice().reverse()]); Wt.cap(INDUSTRY, gy + .04, WATER);
      const [px, pz] = [DATA.planets[0] / 10, DATA.planets[1] / 10];
      A.cyl(M.stone, '#9d988c', px, gy + .5, pz, 10, 1, 'disc');
      if (near && ctx.has('fountain')) { const wm = new T.MeshBasicMaterial({ color: '#eaf6fb', transparent: true, opacity: .5, depthWrite: false }), j = new T.Mesh(new T.CylinderGeometry(.4, 2.2, 22, 8, 1, true), wm); j.position.set(px, gy + 12, pz); j.name = 'Fountain of the Planets'; G.add(j); }
      for (const f of DATA.fairs) { const r = pts(f); P.cap(grow(r, 1.04), gy + .07, '#b7b2a6'); Wt.cap(r, gy + .12, SHALLOW); }
      for (const f of DATA.water) { const r = pts(f), c = mid(r); if (Math.hypot(c[0] - UNI[0], c[1] - UNI[1]) > 60 && Math.hypot(c[0] - px, c[1] - pz) > 150 && r.length > 2) Wt.cap(r, gy + .08, SHALLOW); }
      anchors.industry = [px, 0, pz]; anchors.labels.push(['Pool of Industry', px, 16, pz]);
    }

    // ================================================================ the New York State Pavilion
    {
      const { cx, cz, A: a, B: b, ang } = ELL, ca = Math.cos(ang), sa = Math.sin(ang), at = (u, v) => [cx + u * ca - v * sa, cz + u * sa + v * ca];
      P.cap(TENT, gy + .05, '#9a958a');
      const cols = [];
      for (let k = 0; k < 16; k++) { const t = k / 16 * tau, p = at(Math.cos(t) * a * .97, Math.sin(t) * b * .97); cols.push(p); A.cyl(M.stone, CONC, p[0], 15, p[1], 1.5, 30, near ? 'cyl' : 'cyl6'); }
      for (let k = 0; k < 16; k++) { const p = cols[k], q = cols[(k + 1) % 16]; A.rod(M.metal, '#b3893a', [p[0], 29.3, p[1]], [q[0], 29.3, q[1]], 1.1); if (near) A.rod(M.metal, '#b3893a', [p[0], 26.6, p[1]], [q[0], 26.6, q[1]], .5); }
      if (near) {
        for (let k = 0; k < 48; k++) { const t = k / 48 * tau, p = at(Math.cos(t) * a * .95, Math.sin(t) * b * .95), q = at(Math.cos(t) * a * .16, Math.sin(t) * b * .16); Af.rod(M.metal, '#6b6f72', [p[0], 29.2, p[1]], [q[0], 25.6, q[1]], .12); }      // the bare cable roof
        for (let k = 0; k < 16; k++) { const t = k / 16 * tau, t2 = (k + 1) / 16 * tau, p = at(Math.cos(t) * a * .16, Math.sin(t) * b * .16), q = at(Math.cos(t2) * a * .16, Math.sin(t2) * b * .16); Af.rod(M.metal, '#6b6f72', [p[0], 25.6, p[1]], [q[0], 25.6, q[1]], .4); }
        for (let k = 0; k < 32; k++) { const t = (k + .5) / 32 * tau, p = at(Math.cos(t) * a * .84, Math.sin(t) * b * .84); Af.box(M.stone, k % 2 ? '#b9574a' : '#e6e1d4', p[0], 3.1, p[1], (a + b) * pi * .84 / 32, 6.2, .4, 0, -(t + ang) + pi / 2); }        // the mezzanine wall
      }
      for (const [x, z, h, r] of TOWER) {
        A.cyl(M.stone, CONC, x, h / 2, z, 1.7, h, near ? 'cyl' : 'cyl6');
        const decks = h > 60 ? 2 : 1; for (let d = 0; d < decks; d++) { const y = h - 4 - d * 4.6; A.cyl(M.stone, '#dcd6c9', x, y, z, r * (d ? .9 : 1), 2.2, 'disc'); if (near) Af.cyl(M.metal, '#5d7a8c', x, y + 2.0, z, r * .84, 1.9, 'disc'); }
        A.cyl(M.stone, '#e6e1d6', x, h + .5, z, r * 1.04, .8, 'disc');
        if (near) Af.box(M.metal, '#8d9399', x, h / 2, z - 1.9, .5, h - 6, .5);                 // the lift's track up the shaft
      }
      P.prism(THEATER, 0, 16.5, '#c9c3b6', '#8c8a84'); const tc = mid(THEATER);
      if (near) for (let k = 0; k < 36; k++) { const t = k / 36 * tau, r0 = THEATER.reduce((s, p) => s + Math.hypot(p[0] - tc[0], p[1] - tc[1]), 0) / THEATER.length; if (k % 3) Af.box(M.stone, '#ddd7ca', tc[0] + Math.cos(t) * (r0 * .86), 8.2, tc[1] + Math.sin(t) * (r0 * .86), 1.2, 16.4, .7, 0, -t + pi / 2); }
      anchors.tent = { c: [cx, 0, cz], a, b, ang }; anchors.towers = TOWER.map(([x, z, h, r]) => ({ p: [x, 0, z], h, r })); anchors.theater = [tc[0], 0, tc[1]];
      anchors.labels.push(['New York State Pavilion', cx, 42, cz]);
    }

    // ================================================================ the Queens Museum
    if (ctx.has('museum')) {
      P.prism(MUSEUM, 0, 15.3, '#cdc6b6', '#8f8c85'); const c = mid(MUSEUM);
      if (near) for (let i = 0; i < MUSEUM.length; i++) {
        const a = MUSEUM[i], b = MUSEUM[(i + 1) % MUSEUM.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 24) continue;
        const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L; let nx = ez, nz = -ex; if ((a[0] + b[0]) / 2 * nx + (a[1] + b[1]) / 2 * nz - (c[0] * nx + c[1] * nz) < 0) { nx = -nx; nz = -nz; }
        const ry = Math.atan2(-ez, ex), mx = (a[0] + b[0]) / 2 + nx * .15, mz = (a[1] + b[1]) / 2 + nz * .15;
        Af.box(night ? M.lit : M.metal, night ? '#c9b98a' : '#3d5361', mx, 6.5, mz, L * .82, 10.5, .2, 0, ry);                      // the glass front between its piers
        for (let s = L * .09; s <= L * .915; s += 6.2) Af.box(M.stone, '#ddd7c8', a[0] + ex * s + nx * .5, 7.6, a[1] + ez * s + nz * .5, 1.1, 15.2, 1.0, 0, ry);
      }
      anchors.museum = [c[0], 0, c[1]]; anchors.labels.push(['Queens Museum', c[0], 24, c[1]]);
    }

    // ================================================================ the tennis centre
    {
      const court = (r, y) => { P.cap(grow(r, 1.0), y, '#3f7d52'); P.cap(grow(r, .62), y + .02, '#3a62a8'); };
      let in1 = P.bowl(ASHE, () => 37, .3, 2.5, '#9a9da0', '#3b5f9c'); court(grow(in1, 1.0), 2.5); const ac = mid(ASHE);
      if (ctx.on(2016)) {                                                        // the retractable roof on its own eight legs
        const ring = grow(ASHE, 1.16), hole = grow(ASHE, .42); P.cap(ring, 50, '#e6e8ea', [hole.slice().reverse()]);
        for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; P.wall(a, b, 47, 50, '#d2d5d8'); if (i % 2 === 0 || near) A.rod(M.metal, '#c9ccd0', [a[0], 0, a[1]], [a[0] * .97 + ac[0] * .03, 48, a[1] * .97 + ac[1] * .03], 2.2); }
      }
      in1 = P.bowl(ARMSTRONG, () => ctx.on(2018) ? 24 : 19, .32, 2, '#a9a49a', '#3b5f9c'); court(in1, 2);
      if (ctx.on(2018)) { const ring = grow(ARMSTRONG, 1.06), hole = grow(ARMSTRONG, .4); P.cap(ring, 31, '#dfe2e4', [hole.slice().reverse()]); for (let i = 0; i < ring.length; i += 2) A.rod(M.metal, '#c9ccd0', [ring[i][0], 0, ring[i][1]], [ring[i][0], 31, ring[i][1]], 1.4); }
      if (ctx.on(2016)) { in1 = P.bowl(GRAND, () => 14, .36, 1.5, '#b3aea4', '#3b5f9c'); court(in1, 1.5); }
      for (const f of DATA.courts) { const r = pts(f); if (r.length > 2) court(r, gy + .05); }
      if (near) for (const [k, f] of DATA.pitches) { const r = pts(f); if (r.length > 2) P.cap(r, gy + .04, k === 2 ? '#b89a6a' : k === 1 ? '#4c8a3e' : '#7f8a90'); }
      anchors.ashe = [ac[0], 0, ac[1]]; anchors.labels.push(['Arthur Ashe Stadium', ac[0], 60, ac[1]]);
    }

    // ================================================================ baseball: Citi Field from 2009, Shea Stadium before
    if (ctx.on(2009)) {
      const c = mid(CITI), home = [-.62, .78];                                    // home plate towards the station, the outfield open to the north-east
      const toHome = p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return ((p[0] - c[0]) * home[0] + (p[1] - c[1]) * home[1]) / d; };
      const inner = P.bowl(CITI, p => 15 + 15 * Math.max(0, Math.min(1, toHome(p) * .9 + .55)), .5, 3, '#9a5f44', '#1f4a36');
      P.cap(inner, 3, '#4c8f3c'); const hp = [c[0] + home[0] * 52, c[1] + home[1] * 52];
      P.cap([[0, 0], [28, 28], [0, 56], [-28, 28]].map(([u, v]) => [hp[0] - home[0] * v + home[1] * u, hp[1] - home[1] * v - home[0] * u]), 3.03, '#b98f62');        // the infield
      if (near) {
        for (let i = 0; i < CITI.length; i++) { const a = CITI[i], b = CITI[(i + 1) % CITI.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (toHome(a) > -.2) Af.box(M.metal, '#2b2320', (a[0] + b[0]) / 2 + (a[0] + b[0] - 2 * c[0]) * .0008, 6.5, (a[1] + b[1]) / 2 + (a[1] + b[1] - 2 * c[1]) * .0008, L * .86, 9, .5, 0, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); }     // the arcade's arches, in shadow
        const hAt = p => 15 + 15 * Math.max(0, Math.min(1, toHome(p) * .9 + .55)), step = Math.max(1, Math.round(CITI.length / 9));
        for (let i = 0; i < CITI.length; i += step) { const a = CITI[i], x = c[0] + (a[0] - c[0]) * .96, z = c[1] + (a[1] - c[1]) * .96, h = hAt(a), t = Math.atan2(c[0] - x, c[1] - z); A.cyl(M.metal, '#6d7276', x, h + 8, z, .6, 16, 'cyl6'); Af.box(night ? M.lit : M.metal, night ? '#fff6dc' : '#d9dcdf', x, h + 17, z, 16, 5, .6, 0, t); }
        A.cyl(M.stone, '#a76a4c', c[0] + home[0] * 128, 14, c[1] + home[1] * 128, 26, 28, 'disc');                                 // the rotunda behind home plate
      }
      anchors.citi = [c[0], 0, c[1]]; anchors.labels.push(['Citi Field', c[0], 50, c[1]]);
    } else if (ctx.on(1964)) {
      const ring = circle(SHEA[0], SHEA[1], SHEA_R, 40), open = (a, b) => { const t = Math.atan2((a[1] + b[1]) / 2 - SHEA[1], (a[0] + b[0]) / 2 - SHEA[0]); return Math.abs(t + .55) < .75; };      // open beyond centre field
      const inner = P.bowl(ring, () => 31, .52, 3, '#5d7fb0', '#c9692e', open);
      P.cap(circle(SHEA[0], SHEA[1], SHEA_R, 40), 2.6, '#4c8f3c'); P.cap([[-70, 30], [-42, 2], [-14, 30], [-42, 58]].map(([u, v]) => [SHEA[0] + u * .9, SHEA[1] + v * .9 - 20]), 2.65, '#b98f62'); void inner;
      anchors.shea = [SHEA[0], 0, SHEA[1]]; anchors.labels.push(['Shea Stadium', SHEA[0], 46, SHEA[1]]);
    }

    // ================================================================ rails
    {
      const DECK = 8.6;
      for (const f of DATA.viaduct) {
        const line = pts(f); P.ribbon(line, 2.4, DECK, '#55585a');
        for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L * 2.4, nz = -(b[0] - a[0]) / L * 2.4; for (const s of [-1, 1]) P.wall([a[0] + nx * s, a[1] + nz * s], [b[0] + nx * s, b[1] + nz * s], DECK - 1.5, DECK, '#3f5148'); }
        if (near) for (let s = 6, L = length(line); s < L; s += 19) { const [x, z, h] = along(line, s); A.box(M.metal, '#3f5148', x, (DECK - 1.5) / 2, z, .9, DECK - 1.5, .9, 0, h); }
      }
      for (const f of DATA.platforms) { const r = pts(f); if (r.length < 3) continue; P.prism(r, DECK - .6, DECK + 1.0, '#8d8f8c', '#a6a39b'); if (near) P.cap(grow(r, .94), DECK + 4.6, '#56615a'); }
      for (const f of DATA.lirr) { const line = pts(f); P.ribbon(line, 3.6, gy + .1, '#6e6a62'); if (near) for (const o of [-1.9, -.5, .5, 1.9]) { const l2 = line.map((p, i) => { const q = line[Math.min(i + 1, line.length - 1)], p0 = line[Math.max(i - 1, 0)], L = Math.hypot(q[0] - p0[0], q[1] - p0[1]) || 1; return [p[0] + (q[1] - p0[1]) / L * o, p[1] - (q[0] - p0[0]) / L * o]; }); P.ribbon(l2, .09, gy + .22, '#3a3836'); } }
      const st = DATA.platforms.length ? mid(pts(DATA.platforms[0])) : null;
      if (st) {
        anchors.station = [st[0], DECK + 1, st[1]]; anchors.labels.push(['Mets-Willets Point', st[0], 26, st[1]]);
        if (near && ctx.has('train')) {                                            // a 7 train standing in the station: eleven steel cars
          let best = null; for (const f of DATA.viaduct) { const line = pts(f), L = length(line); for (let s = 0; s < L; s += 8) { const p = along(line, s), d = Math.hypot(p[0] - st[0], p[1] - st[1]); if (!best || d < best.d) best = { d, line, s, L }; } }
          if (best) for (let k = 0; k < 11; k++) { const s = best.s + (k - 5) * 15.7; if (s < 2 || s > best.L - 2) continue; const [x, z, h] = along(best.line, s); A.box(M.metal, '#b9bec2', x, DECK + 2.25, z, 2.75, 3.3, 15.3, 0, h); Af.box(night ? M.lit : M.metal, night ? '#ffe9b8' : '#2c3640', x, DECK + 2.75, z, 2.8, .9, 13.4, 0, h); Af.box(M.paint, '#8a2a8c', x, DECK + 3.55, z, 2.8, .25, 15.3, 0, h); }
        }
      }
    }

    // ================================================================ furniture and life
    if (near) {
      const b = pts(DATA.benches); b.forEach(([x, z]) => { if (!free(x, z) || !some()) return; const ry = Math.atan2(x - UNI[0], z - UNI[1]); Af.box(M.paint, '#2f4a36', x, gy + .45, z, 1.8, .07, .5, 0, ry); Af.box(M.paint, '#2f4a36', x, gy + .75, z, 1.8, .4, .06, 0, ry); });
      for (const [x, z] of pts(DATA.lamps)) { if (!free(x, z)) continue; Af.cyl(M.metal, '#2a2e2c', x, gy + 2.4, z, .08, 4.8, 'cyl6'); Af.put('ball', night ? M.lit : M.stone, night ? '#ffe9c0' : '#f1eee4', x, gy + 5, z, .3, .36, .3); }
      for (const [x, z] of pts(DATA.flags)) { if (!free(x, z)) continue; Af.cyl(M.metal, '#c9ccd0', x, gy + 6, z, .07, 12, 'cyl6'); if (some()) Af.box(M.paint, ['#b23a3a', '#2f4f9a', '#e6e1d4'][Math.floor(R() * 3)], x + 1, gy + 11, z, 1.9, 1.2, .04); }
      if (ctx.has('trees')) {                                                  // the park's trees (the city's own survey has only street trees)
        const LEAF = ctx.season === 'winter' ? null : ctx.season === 'autumn' ? ['#b8742e', '#c99a3a', '#8a5a2a'] : ['#4f7a3a', '#5a8a42', '#456e34'];
        pts(DATA.trees).forEach(([x, z], i) => { if (!free(x, z) || !some()) return; const q = rng(i * 7 + 3), h = 8 + q() * 7, r = 3 + q() * 2.2; A.box(M.stone, '#4a3a2c', x, h * .3, z, .45, h * .6, .45); if (LEAF) A.put('crown', K.leaves.mat, LEAF[i % 3], x, h * .78, z, r, r * .85, r, 0, q() * 6.28); });
      }
      const life = K.districts.life;
      if (life && ctx.has('traffic')) life.traffic(G, ctx, { lines: DATA.motor.map(([lanes, f]) => ({ pts: pts(f), lanes: Math.min(3, lanes || 3), cls: 1, speed: 24, half: 5 })), cars: 56, taxi: .25, buses: 0, parked: [], y: ctx.map ? .6 : .05 });
      if (life && ctx.has('crowd')) {
        const paths = DATA.walk.filter(w => w[0] === 2).map(w => ({ pts: pts(w[1]), half: 3.5 })).filter(p => p.pts.length > 1 && Math.hypot(p.pts[0][0] - UNI[0], p.pts[0][1] - UNI[1]) < 520);
        paths.push({ pts: circle(UNI[0], UNI[1], 64, 24).concat([[UNI[0] + 64, UNI[1]]]), half: 8 });
        life.people(G, ctx, { paths, walkers: 150, stand: [], y: ctx.map ? .64 : .1 });
      }
      if (night && !ctx.phone && ctx.has('unisphere')) { const l = new T.PointLight('#dfe9ff', 1.4, 110, 1.5); l.position.set(UNI[0], 6, UNI[1] + 30); G.add(l); }
    }

    // ---- meshes
    { const m = P.mesh(std('#fff', .88, 0, { vertexColors: true, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; m.name = 'Flushing Meadows'; G.add(m); }
    if (Wt.n) { const m = Wt.mesh(std('#fff', .12, .2, { vertexColors: true })); m.receiveShadow = true; m.name = 'Flushing Meadows water'; G.add(m); }
    A.finish(G, 'Flushing Meadows', true); Af.finish(G, 'Flushing Meadows details', false);
    return anchors;
  }

  const def = { name: 'Flushing Meadows', at: DATA.at, r: 1080, build };
  const D1 = K.districts.register('flushing', def);          // once for its lat/lon helpers
  const ll = r => r.map(([x, z]) => D1.toLL(x, z));
  K.districts.register('flushing', {
    ...def,
    footprint: [grow(TENT, 1.06), circle(TOWERS[0], TOWERS[1], 22, 16), grow(THEATER, 1.1), grow(MUSEUM, 1.04), grow(ASHE, 1.2), grow(ARMSTRONG, 1.1), grow(GRAND, 1.08), grow(CITI, 1.04), circle(SHEA[0], SHEA[1], SHEA_R + 6, 24)].map(ll),
    ground: [circle(UNI[0], UNI[1], PLAZA, 48), grow(INDUSTRY, 1.03)],
    budget: { near: 150000, far: 14000, phone: 90000 },
  });
})();
