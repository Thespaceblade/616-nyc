// 616 NYC | district: Greenwich Village round 177A Bleecker Street. Bleecker from Seventh Avenue South, past Father
// Demo Square and the Carmine Street corner, to LaGuardia Place, with half a block of each side street: every lot
// is the city's own surveyed footprint, rebuilt as what stands there, a tenement or a Federal row house with its
// shopfront and sign band (generic trades, no real names), awning, cornice, fire escape or stoop, cafe tables on
// the pavement, parked cars along the kerbs, traffic and passers-by. Father Demo Square with its fountain, and
// Washington Square Park: the paths and lawns as surveyed, the fountain, the arch, trees, benches, lamps, the
// chess tables and the two monuments.
// The Sanctum's two lots (177 and 175 Bleecker) are not here: they belong to the MCU registry (mcu-sites.js),
// which stands scenes/sanctum-model.js on them. The district builds the neighbours either side and leaves the
// kerb before the door clear.
// Survey: lots and roadbed from the shared city (tools/districts/greenwich_city.json), everything else from
// OpenStreetMap (districts/greenwich-data.js, made by tools/districts/osm.py greenwich). District metres about
// 40.7300, -74.0003: x east, y up, z south.
(() => {
  'use strict';
  const DATA = (K.districtData || {}).greenwich; if (!DATA || !K.districts) return;
  const T = THREE, { std, rng, cv, tex, C } = K, pi = Math.PI;
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1e-9))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
  const lineD = (p, l) => { let d = 1e9; for (let i = 0; i < l.length - 1; i++) d = Math.min(d, segD(p, l[i], l[i + 1])); return d; };
  const BLEECKER = pts(DATA.bleecker), SQ = DATA.square, DEMO = DATA.demo;
  const SQ_RING = pts(SQ.ring), DEMO_RING = pts(DEMO.ring);
  const SANCTUM_LL = [40.7290225, -74.0006794];              // the middle of the Sanctum's frontage (mcu-sites.js)

  // ------------------------------------------------------------------ instanced parts
  const GEO = {
    box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, 10), cyl6: new T.CylinderGeometry(1, 1, 1, 6), disc: new T.CylinderGeometry(1, 1, 1, 20),
    blob: new T.IcosahedronGeometry(1, 0), ball: new T.IcosahedronGeometry(1, 1), cone: new T.CylinderGeometry(0, 1, 1, 10),
    get leaf() { return K.leaves.clump(false); }, get crown() { return K.leaves.clump(true); },
  };
  function kit() {
    const groups = new Map(); let parent = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn) { const prev = parent; parent = parent.clone().multiply(mat(x, y, z, 1, 1, 1, 0, ry, 0)); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const put = (g, m, col, x, y, z, w, h, d, rx, ry, rz) => part(GEO[g], m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => put('box', m, col, x, y, z, w, h, d, rx, ry, rz);
    const cyl = (m, col, x, y, z, r, h, g = 'cyl') => put(g, m, col, x, y, z, r, h, r);
    const ball = (m, col, x, y, z, w, h = w, d = w, g = 'ball') => put(g, m, col, x, y, z, w, h, d);
    function rod(m, col, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A); part(GEO.box, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()), new T.Vector3(r, u.length(), r))); }
    function finish(group, name, shadow) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = !!shadow; im.receiveShadow = !m.userData.flat; im.name = name; im.frustumCulled = false; group.add(im);
      }
      groups.clear();
    }
    return { at, put, box, cyl, ball, rod, finish };
  }
  // surfaces: coloured, optionally textured from an atlas (uv given per quad)
  function surf() {
    const P = [], Cc = [], N = [], U = [], c = new T.Color();
    function tri(a, b, d, col, ua, ub, ud) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; c.set(col);
      [[a, ua], [b, ub], [d, ud]].forEach(([p, u]) => { P.push(p[0], p[1], p[2]); Cc.push(c.r, c.g, c.b); N.push(nx, ny, nz); U.push(u ? u[0] : 0, u ? u[1] : 0); });
    }
    const quad = (a, b, d, e, col, uv) => { tri(a, b, d, col, uv && uv[0], uv && uv[1], uv && uv[2]); tri(a, d, e, col, uv && uv[0], uv && uv[2], uv && uv[3]); };
    function cap(ring, y, col) { for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), [])) { const q = f.map(i => ring[i]); if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0) q.reverse(); tri(...q.map(p => [p[0], y, p[1]]), col); } }
    function wall(a, b, y0, y1, col) { quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col); }
    function mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return new T.Mesh(g, mat); }
    return { tri, quad, cap, wall, mesh, get n() { return P.length / 9; } };
  }

  // walls that wear the city's own facades (facades.js): uv in bays and storeys, the wall colour, and
  // per wall [storey height, storeys (0: a blank lot-line wall), seed, top storey]
  function fsurf() {
    const P = [], Cc = [], N = [], U = [], Dd = [], c = new T.Color();
    function quad(a, b, d, e, col, uv, dist) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; c.set(col);
      [[a, 0], [b, 1], [d, 2], [a, 0], [d, 2], [e, 3]].forEach(([p, k]) => { P.push(p[0], p[1], p[2]); Cc.push(c.r, c.g, c.b); N.push(nx, ny, nz); U.push(uv[k][0], uv[k][1]); Dd.push(dist[0], dist[1], dist[2], dist[3]); });
    }
    function mesh(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('district', new T.Float32BufferAttribute(Dd, 4)); return new T.Mesh(g, mat); }
    return { quad, mesh, get n() { return P.length / 9; } };
  }
  const FAC = K.facades && K.facades.material ? K.facades : null, BAY = 2.05, STOREY = 3.3;

  // ------------------------------------------------------------------ atlases (drawn once, shared by every build)
  const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
  const keep = t => { K.shared(t); t.anisotropy = 8; return t; };
  // Walls: 16 cells of 4 bays by 4 floors. [style, wall colour, trim]
  const WALLS = [
    ['ten', '#8c4434', '#d8cdb8'], ['ten', '#7d4536', '#c6b9a1'], ['ten', '#9a5a40', '#e5ddcf'], ['ten', '#6f3b31', '#b9ad9a'],
    ['ten', '#a4664a', '#d8cdb8'], ['ten', '#b98a6a', '#efe6d2'], ['ten', '#c9b28f', '#8a5a48'], ['ten', '#5e4036', '#c6b9a1'],
    ['fed', '#8c4434', '#ece6d8'], ['fed', '#9a5a40', '#ece6d8'], ['fed', '#7a3f33', '#ece6d8'],
    ['pnt', '#d9d2c2', '#f4efe4'], ['pnt', '#b8c2c4', '#eef1f0'], ['pnt', '#e0cfa8', '#f4efe4'], ['pnt', '#9fb0a0', '#eef1ea'],
    ['mod', '#7d7a74', '#5f5d5a'],
  ];
  function wallAtlas(emit) {
    return once('wall' + (emit ? 'e' : ''), () => keep(tex(cv(1024, 1024, g => {
      const R = rng(1811);
      g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
      WALLS.forEach(([style, col, trim], i) => {
        const X = (i % 4) * 256, Y = Math.floor(i / 4) * 256;
        if (!emit) {
          g.fillStyle = col; g.fillRect(X, Y, 256, 256);
          if (style !== 'pnt' && style !== 'mod') { g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < 256; y += 5) g.fillRect(X, Y + y, 256, 1); g.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 220; k++) g.fillRect(X + R() * 250, Y + Math.floor(R() * 51) * 5 + 1, 6, 4); }
          else { g.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 40; k++) g.fillRect(X + R() * 250, Y + R() * 250, 2, 18); }
        }
        for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
          const x = X + b * 64, y = Y + f * 64, wide = style === 'mod', wx = x + (wide ? 8 : 19), ww = wide ? 48 : 26, wy = y + (style === 'fed' ? 14 : 11), wh = style === 'fed' ? 36 : 40;
          if (emit) { if (R() < .3) { g.fillStyle = R() < .6 ? '#ffd9a0' : '#e6ecff'; g.fillRect(wx, wy, ww, wh); if (R() < .5) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(wx, wy, ww, wh * (.3 + R() * .4)); } } continue; }
          g.fillStyle = '#1f2830'; g.fillRect(wx, wy, ww, wh);
          g.fillStyle = 'rgba(160,185,200,.25)'; g.fillRect(wx, wy, ww, wh * .45);
          const blind = R(); if (blind < .5) { g.fillStyle = ['#d8d2c2', '#a9b0b4', '#c9b9a0'][Math.floor(R() * 3)]; g.globalAlpha = .75; g.fillRect(wx, wy, ww, wh * (.2 + R() * .35)); g.globalAlpha = 1; }
          g.fillStyle = style === 'mod' ? '#3a3d40' : trim;
          if (style === 'fed') { g.fillRect(wx + ww / 2 - 1, wy, 2, wh); for (let k = 1; k < 3; k++) g.fillRect(wx, wy + k * wh / 3 - 1, ww, 1.5); g.fillRect(wx - 3, wy - 6, ww + 6, 6); g.fillRect(wx - 2, wy + wh, ww + 4, 3); if (R() < .4) { g.fillStyle = '#1f3a2c'; g.fillRect(wx - 9, wy, 8, wh); g.fillRect(wx + ww + 1, wy, 8, wh); } }
          else if (style === 'mod') { g.fillRect(wx + ww / 2 - 1, wy, 2, wh); g.fillRect(wx, wy + wh, ww, 3); }
          else { g.fillRect(wx, wy + wh / 2 - 1, ww, 2); g.fillRect(wx - 3, wy - 7, ww + 6, 7); g.fillRect(wx - 3, wy + wh, ww + 6, 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 3, wy + wh + 4, ww + 6, 2); if (style === 'ten' && f === 0) { g.fillStyle = trim; g.fillRect(x, y + 60, 64, 2); } }
        }
      });
    }))));
  }
  // Shopfronts: 16 cells, each a whole front under its sign band. [sign, sign colour, glass kind]
  const SHOPS = [
    ['CAFFÈ', '#4a3626', 'cafe'], ['ESPRESSO BAR', '#2d3b33', 'cafe'], ['TAVERN', '#3a1f1a', 'bar'], ['BAR & GRILL', '#1c2a3a', 'bar'],
    ['TRATTORIA', '#6b1f1c', 'food'], ['BISTRO', '#27322b', 'food'], ['PIZZA', '#7d1d18', 'food'], ['DELI & GROCERY', '#1d4a33', 'shop'],
    ['BOOKS', '#3a2a1c', 'shop'], ['RECORDS', '#20323f', 'shop'], ['VINTAGE', '#2b2b30', 'shop'], ['GUITARS', '#4a2a16', 'shop'],
    ['TATTOO', '#151517', 'shop'], ['BAKERY', '#6b4a1f', 'shop'], ['FLOWERS', '#2c4a2c', 'shop'], ['', '#3a2a22', 'home'],
  ];
  const TRADE = { 1: [0, 1], 2: [2, 3], 3: [4, 5], 4: [6, 7], 5: [8, 9, 10, 11, 12, 13, 14] };
  function shopAtlas(emit) {
    return once('shop' + (emit ? 'e' : ''), () => keep(tex(cv(emit ? 1024 : 2048, emit ? 512 : 1024, g => {
      const R = rng(177), Q = rng(2177);                  // Q: the fine joinery and wear, drawn at twice the size
      if (!emit) g.scale(2, 2);
      g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
      SHOPS.forEach(([name, col, kind], i) => {
        const X = (i % 4) * 256, Y = Math.floor(i / 4) * 128, warm = emit ? (kind === 'bar' ? '#c9843a' : kind === 'home' ? '#3a2c1c' : '#f0cf92') : null;
        if (kind === 'home') {           // a house door between two parlour windows
          if (!emit) {
            g.fillStyle = '#7a4a3c'; g.fillRect(X, Y, 256, 128);
            // brickwork: courses, a stretcher bond, bricks that differ
            for (let y = 0, j = 0; y < 128; y += 2.5, j++) { g.fillStyle = 'rgba(205,190,170,.2)'; g.fillRect(X, Y + y, 256, .5); for (let x = (j % 2) * 3.7 - 4; x < 256; x += 7.4) { g.fillStyle = Q() < .5 ? `rgba(0,0,0,${.03 + .16 * Q()})` : `rgba(255,220,190,${.02 + .1 * Q()})`; g.fillRect(X + x, Y + y + .5, 6.9, 2); } }
            g.fillStyle = '#6f675c'; g.fillRect(X, Y + 112, 256, 16); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(X, Y + 112, 256, .8); for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + x, Y + 112, .8, 16); }   // the stone base course
          }
          for (const wx of [26, 176]) {
            g.fillStyle = emit ? (R() < .5 ? '#ffd9a0' : '#000') : '#141b21'; g.fillRect(X + wx, Y + 30, 54, 70);
            if (!emit) {
              const rf = g.createLinearGradient(X + wx, Y + 30, X + wx + 40, Y + 100); rf.addColorStop(0, 'rgba(170,198,220,.34)'); rf.addColorStop(.5, 'rgba(170,198,220,.05)'); rf.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = rf; g.fillRect(X + wx, Y + 30, 54, 70);
              g.fillStyle = 'rgba(214,206,190,.5)'; g.fillRect(X + wx + 2, Y + 32, 9 + Q() * 8, 66); g.fillRect(X + wx + 54 - 11 - Q() * 8, Y + 32, 10, 66);        // curtains drawn back
              g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(X + wx, Y + 30, 54, 3); g.fillRect(X + wx, Y + 30, 2, 70);                                                     // the reveal's shadow
              g.fillStyle = '#b9ae98'; g.fillRect(X + wx - 5, Y + 21, 64, 9); g.fillRect(X + wx - 4, Y + 100, 62, 5);                                                   // stone lintel and sill
              g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(X + wx - 5, Y + 21, 64, .8); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + wx - 5, Y + 29.2, 64, .8); g.fillRect(X + wx - 4, Y + 104.4, 62, 1.2);
              g.fillStyle = '#c4bba8'; for (const fx of [0, 26, 52]) g.fillRect(X + wx + fx, Y + 30, 2, 70); g.fillRect(X + wx, Y + 30, 54, 2); g.fillRect(X + wx, Y + 63, 54, 3); g.fillRect(X + wx, Y + 98, 54, 2);   // the sashes
              g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + wx, Y + 66, 54, 1.2);
              for (let q = 0; q < 5; q++) { const st = g.createLinearGradient(0, Y + 105, 0, Y + 124); st.addColorStop(0, 'rgba(15,10,8,.3)'); st.addColorStop(1, 'rgba(15,10,8,0)'); g.fillStyle = st; g.fillRect(X + wx - 4 + (q < 2 ? q * 2 : q > 2 ? 58 + q : Q() * 56), Y + 105, 1.6, 10 + Q() * 9); }
              // a window box
              g.fillStyle = '#2b3a30'; g.fillRect(X + wx + 2, Y + 95, 50, 5); for (let q = 0; q < 46; q++) { const v = 60 + Q() * 80; g.fillStyle = `rgb(${v * .45 | 0},${v | 0},${v * .3 | 0})`; g.beginPath(); g.arc(X + wx + 4 + Q() * 46, Y + 94 - Q() * 5, 1 + Q() * 1.8, 0, 6.283); g.fill(); }
            }
          }
          if (!emit) {
            g.fillStyle = '#b9ae98'; g.fillRect(X + 100, Y + 14, 56, 114); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 104, Y + 17, 48, 1); g.fillRect(X + 100, Y + 14, 1, 114); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X + 100, Y + 14, 56, .8);
            g.fillStyle = '#1b2f25'; g.fillRect(X + 108, Y + 34, 40, 94); g.fillStyle = '#141b21'; g.fillRect(X + 108, Y + 20, 40, 11); g.fillStyle = 'rgba(170,198,220,.3)'; g.fillRect(X + 108, Y + 20, 40, 4);
            g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = .8; for (const [dx, dy, dw, dh] of [[4, 5, 14, 34], [22, 5, 14, 34], [4, 44, 14, 40], [22, 44, 14, 40]]) { g.strokeRect(X + 108 + dx, Y + 34 + dy, dw, dh); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(X + 108 + dx, Y + 34 + dy, dw, .8); }
            g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X + 127.5, Y + 34, 1, 94); g.fillStyle = '#c9a24a'; g.fillRect(X + 130, Y + 82, 2, 6); g.fillRect(X + 124, Y + 82, 2, 6); g.fillStyle = '#8a7a52'; g.fillRect(X + 109, Y + 120, 38, 6);
          }
          else { g.fillStyle = '#6b5a3c'; g.fillRect(X + 108, Y + 20, 40, 11); }
          return;
        }
        if (!emit) {
          g.fillStyle = col; g.fillRect(X, Y, 256, 128);                                           // painted timber front
          g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(X, Y + 30, 256, 3); g.fillRect(X, Y, 256, 2);
          g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X, Y + 112, 256, 16);                             // stall riser
        }
        // glass: two windows and a recessed door
        const door = 40 + (i % 3) * 70;
        for (const [x0, x1] of [[10, door - 6], [door + 46, 246]]) { if (x1 - x0 < 12) continue; g.fillStyle = emit ? warm : '#1a2329'; g.fillRect(X + x0, Y + 40, x1 - x0, 70); if (!emit) { g.fillStyle = 'rgba(170,195,210,.2)'; g.fillRect(X + x0, Y + 40, x1 - x0, 26); g.fillStyle = 'rgba(240,220,170,.16)'; for (let k = 0; k < 5; k++) g.fillRect(X + x0 + 4 + R() * (x1 - x0 - 16), Y + 80 + R() * 18, 10, 10); } else { g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 4; k++) g.fillRect(X + x0 + R() * (x1 - x0 - 14), Y + 70 + R() * 24, 12, 16); } }
        g.fillStyle = emit ? warm : '#141a1e'; g.fillRect(X + door, Y + 40, 40, 88);
        if (!emit) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(X + door + 3, Y + 43, 34, 82); g.fillStyle = '#c9a24a'; g.fillRect(X + door + 31, Y + 86, 3, 8); }
        if (!emit) {
          // joinery: pilasters, a panelled stall riser, the fascia moulding
          g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(X, Y, 6, 128); g.fillRect(X + 250, Y, 6, 128); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(X + 6, Y + 34, .8, 94); g.fillRect(X + 249.2, Y + 34, .8, 94);
          for (let k = 0; k < 6; k++) { const px = X + 11 + k * 40; if (px + 34 > X + door - 2 && px < X + door + 42) continue; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = .8; g.strokeRect(px + .5, Y + 115.5, 33, 9); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(px + 1, Y + 116, 32, .8); }
          g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X, Y + 33, 256, 1.2); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(X, Y + 36, 256, .7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X, Y + 38.5, 256, 1.5);
          // shelves and stock behind the glass, a lamp over each window, a notice, stickers
          for (const [x0, x1] of [[10, door - 6], [door + 46, 246]]) {
            if (x1 - x0 < 12) continue;
            const lg = g.createRadialGradient(X + (x0 + x1) / 2, Y + 50, 1, X + (x0 + x1) / 2, Y + 50, 30); lg.addColorStop(0, 'rgba(255,225,170,.5)'); lg.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = lg; g.fillRect(X + x0, Y + 40, x1 - x0, 50);
            for (let q = 0; q < 3; q++) { const sy = Y + 60 + q * 15; g.fillStyle = 'rgba(8,6,5,.55)'; g.fillRect(X + x0 + 2, sy + 12, x1 - x0 - 4, 1.2); for (let x = X + x0 + 4; x < X + x1 - 6;) { const w = 1.5 + Q() * 5, h = 3 + Q() * 8, v = 80 + Q() * 90; g.fillStyle = `rgba(${v | 0},${v * (.75 + .2 * Q()) | 0},${v * (.5 + .3 * Q()) | 0},.5)`; g.fillRect(x, sy + 12 - h, w, h); x += w + .8 + Q() * (Q() < .1 ? 12 : 2.5); } }
            if (x1 - x0 > 40) { g.fillStyle = '#e4dece'; g.fillRect(X + x1 - 17, Y + 70, 11, 15); g.fillStyle = 'rgba(30,30,30,.6)'; for (let q = 0; q < 5; q++) g.fillRect(X + x1 - 15.5, Y + 72.5 + q * 2.4, 4 + Q() * 4, .7); }
            const rf = g.createLinearGradient(X + x0, Y + 40, X + x0 + (x1 - x0) * .7, Y + 110); rf.addColorStop(0, 'rgba(180,205,225,.2)'); rf.addColorStop(.5, 'rgba(180,205,225,.02)'); rf.addColorStop(1, 'rgba(0,0,0,.15)'); g.fillStyle = rf; g.fillRect(X + x0, Y + 40, x1 - x0, 70);
            g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X + x0, Y + 40, x1 - x0, 2); g.fillRect(X + x0, Y + 40, 1.2, 70);
          }
          for (let q = 0; q < 3; q++) { g.fillStyle = ['rgba(200,70,60,.7)', 'rgba(220,205,120,.7)', 'rgba(225,225,220,.7)'][q]; g.fillRect(X + door + 6 + Q() * 24, Y + 60 + Q() * 16, 4, 3); }
          g.fillStyle = '#8a7a52'; g.fillRect(X + door + 4, Y + 118, 32, 6);                                     // the door's kick plate
          // weather: streaks down the fascia, chipped paint, dirt thrown up from the pavement
          for (let q = 0; q < 14; q++) { const x = X + Q() * 256, l = 8 + Q() * 22, st = g.createLinearGradient(0, Y, 0, Y + l); st.addColorStop(0, `rgba(10,8,6,${.12 + .2 * Q()})`); st.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = st; g.fillRect(x, Y, 1 + Q() * 2.5, l); }
          for (let q = 0; q < 90; q++) { g.fillStyle = Q() < .6 ? 'rgba(0,0,0,.22)' : 'rgba(255,240,215,.13)'; g.fillRect(X + Q() * 256, Y + Q() * 128, .6 + Q() * 2, .6 + Q() * 1.2); }
          const dg = g.createLinearGradient(0, Y + 104, 0, Y + 128); dg.addColorStop(0, 'rgba(30,24,18,0)'); dg.addColorStop(1, 'rgba(30,24,18,.4)'); g.fillStyle = dg; g.fillRect(X, Y + 104, 256, 24);
        }
        // the sign band
        g.fillStyle = emit ? 'rgba(255,240,210,.55)' : '#eadfc8'; g.font = `700 ${name.length > 10 ? 19 : 23}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, X + 128, Y + 17);
      });
    }))));
  }
  const cell = (i, cols, rows, pad = .004) => { const u0 = (i % cols) / cols, v1 = 1 - Math.floor(i / cols) / rows; return [u0 + pad, v1 - 1 / rows + pad, u0 + 1 / cols - pad, v1 - pad]; };

  // ================================================================== the district
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, year = ctx.year || 9999, thin = ctx.detail < 1, R = rng(1826);
    const some = () => !thin || R() < ctx.detail;
    const D0 = K.districts.get('greenwich'), SAN = D0.fromLL(SANCTUM_LL[0], SANCTUM_LL[1]);
    const gy = ctx.groundY, anchors = { labels: [], sanctum: [SAN[0], 0, SAN[1]], bleecker: BLEECKER };
    const M = { stone: std('#fff', .86), metal: std('#fff', .45, .6), paint: std('#fff', .55, .1), lit: new T.MeshBasicMaterial({ color: '#fff' }), water: std('#fff', .12, .2) };
    M.lit.userData.flat = true;
    const wsurf = () => { const w = FAC ? fsurf() : surf(); w.fac = !!FAC; return w; };
    const A = kit(), Af = kit(), P = surf(), W = wsurf(), SH = surf();      // masses; fronts (the city's facades); shop atlas
    const free = (x, z) => !ctx.clear(x, z) && Math.hypot(x - SAN[0], z - SAN[1]) > 10;
    const AWN = ['#7d1d18', '#1d4a33', '#20323f', '#2b2b30', '#b8862e', '#5a2a1e', '#e8e2d2', '#3d1f4a'];
    const trade = []; for (let i = 0; i < DATA.trade.length; i += 3) trade.push({ k: DATA.trade[i], p: [DATA.trade[i + 1] / 10, DATA.trade[i + 2] / 10], used: false });
    const tables = []; let nextShop = 0;

    // ================================================================ the street walls, lot by lot
    // full: with everything that hangs on a front; otherwise the walls, fronts and roofs alone (the folded copies of a scene)
    function lots(P, W, SH, full, keepLot) {
    for (const [pid, hdm, edm, built, gone, rf, faces0] of DATA.lots) {
      if (!ctx.on(built > 1990 ? built : 0, gone)) continue;
      if (keepLot && !keepLot(rf[0] / 10, rf[1] / 10)) continue;
      let ring = pts(rf), faces = faces0; const n = ring.length, r = rng(pid % 99991), h = edm / 10, top = hdm / 10;
      let area = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
      if (area > 0) { ring = ring.slice().reverse(); faces = faces0.map(i => (2 * n - 2 - i) % n); area = -area; }      // walls wind so their faces look out
      const old = built && built < 1860 && h < 17, modern = built >= 1990, painted = !old && !modern && r() < .2;
      const wi = modern ? 15 : old ? 8 + Math.floor(r() * 3) : painted ? 11 + Math.floor(r() * 4) : Math.floor(r() * 8), col = WALLS[wi][1], trim = WALLS[wi][2];
      const roofCol = ['#77746f', '#8c8a86', '#5f5d5a', '#9c9890'][Math.floor(r() * 4)];
      P.cap(ring, h, roofCol);
      if (!near) { for (let i = 0; i < n; i++) P.wall(ring[i], ring[(i + 1) % n], 0, h + .5, col); continue; }
      const shopH = old ? 3.5 : 4.1, floors = Math.max(1, Math.round((h - shopH - .5) / 3.15)), fh = (h - shopH - .5) / floors;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        P.wall(a, b, h, h + .55, col);                                                      // parapet
        if (!faces.includes(i)) {
          const side = r() < .5 ? col : '#7a6a60';
          // a lot-line wall: brick, render, an old painted sign, pipes and vents (the facade shader's blank wall)
          if (FAC && W.fac) W.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], side, [[i * 7, 0], [i * 7 + L / BAY, 0], [i * 7 + L / BAY, h / STOREY], [i * 7, h / STOREY]], [STOREY, 0, (pid % 9973) / 52 + i * 3, h / STOREY]);
          else P.wall(a, b, 0, h, side);
          continue;
        }
        // the front's own frame: s along it, o out into the street
        let ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, nx = area > 0 ? ez : -ez, nz = area > 0 ? -ex : ex, p0 = a;
        if (ex * nz - ez * nx < 0) { p0 = b; ex = -ex; ez = -ez; }
        const at = (s, y, o) => [p0[0] + ex * s + nx * o, y, p0[1] + ez * s + nz * o];
        const mid = at(L / 2, 0, 0), main = lineD(mid, BLEECKER) < 16;
        // upper floors from the wall atlas, in chunks of up to four bays by four floors
        const bays = Math.max(1, Math.round(L / 1.95)), bw = L / bays, [u0, v0, u1, v1] = cell(wi, 4, 4), du = (u1 - u0) / 4, dv = (v1 - v0) / 4;
        if (FAC && W.fac) {
          // the city's facades: one quad a front, storeys counted from above the shop, no painted crown (the cornice is built)
          const nb = Math.max(1, Math.round(L / BAY)), u0 = (pid % 37) + i * 5;
          W.quad(at(0, shopH, 0), at(L, shopH, 0), at(L, h - .5, 0), at(0, h - .5, 0), col, [[u0, 1], [u0 + nb, 1], [u0 + nb, 1 + floors], [u0, 1 + floors]], [(h - .5 - shopH) / floors, floors + 1, (pid % 9973) / 52, 99]);
        } else for (let b0 = 0; b0 < bays; b0 += 4) for (let f0 = 0; f0 < floors; f0 += 4) {
          const nb = Math.min(4, bays - b0), nf = Math.min(4, floors - f0), s0 = b0 * bw, s1 = s0 + nb * bw, y0 = shopH + f0 * fh, y1 = y0 + nf * fh;
          W.quad(at(s0, y0, 0), at(s1, y0, 0), at(s1, y1, 0), at(s0, y1, 0), '#ffffff', [[u0, v1 - nf * dv], [u0 + nb * du, v1 - nf * dv], [u0 + nb * du, v1], [u0, v1]]);
        }
        P.quad(at(0, h - .5, 0), at(L, h - .5, 0), at(L, h, 0), at(0, h, 0), col);
        // the ground floor: shops under their sign bands, or a house door
        const ns = Math.max(1, Math.round(L / 6.4)), sw = L / ns, ry = Math.atan2(-ez, ex);
        for (let k = 0; k < ns; k++) {
          const c0 = at((k + .5) * sw, 0, 0); let t = null, best = 13;
          for (const q of trade) { const d = Math.hypot(q.p[0] - c0[0], q.p[1] - c0[2]); if (!q.used && d < best) { best = d; t = q; } }
          if (t) t.used = true;
          const home = !t && !main && (old || r() < .35), opts = t ? TRADE[t.k] : TRADE[5];
          const si = home ? 15 : t ? opts[Math.floor(r() * opts.length)] : opts[nextShop++ % opts.length], kind = SHOPS[si][2], [a0, b0, a1, b1] = cell(si, 4, 4);
          SH.quad(at(k * sw, 0, .02), at((k + 1) * sw, 0, .02), at((k + 1) * sw, shopH, .02), at(k * sw, shopH, .02), '#ffffff', [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);
          if (full) Af.at(p0[0] + ex * (k + .5) * sw, 0, p0[1] + ez * (k + .5) * sw, ry, () => {
            if (home) {                                                                     // a stoop with iron rails
              for (let q = 0; q < 3; q++) Af.box(M.stone, '#8d8478', 0, .12 + q * .12, 1.3 - q * .32, 1.5, .24 + q * .24, .34);
              for (const sx of [-.8, .8]) { Af.rod(M.metal, '#1a1c1e', [sx, 1.0, 1.45], [sx, 1.35, .3], .04); Af.box(M.metal, '#1a1c1e', sx, .5, 1.45, .05, 1.0, .05); }
              return;
            }
            if (r() < .55) { const aw = Math.min(sw - .7, 5.2), ac = AWN[Math.floor(r() * AWN.length)]; Af.box(M.paint, ac, 0, 3.0, .68, aw, .05, 1.45, .42); Af.box(M.paint, ac, 0, 2.62, 1.33, aw, .3, .04); }
            else if (kind === 'bar' || r() < .3) { Af.box(M.metal, '#1a1c1e', sw / 2 - .5, 3.3, .5, .05, .05, 1.0); Af.box(M.paint, AWN[Math.floor(r() * AWN.length)], sw / 2 - .5, 2.95, .75, .06, .6, .75); }     // a blade sign
            if (kind === 'shop' && r() < .3) for (const sx of [-1.4, -.8]) Af.box(M.paint, ['#7a5a3a', '#3a4a5a'][Math.floor(r() * 2)], sx, .45, .7, .55, .9, .5);       // crates or a rack outside
          });
          if (full && (kind === 'cafe' || kind === 'food') && r() < .8) for (const ds of [-1.5, 0, 1.5]) if (Math.abs(ds) < sw / 2 - .6) tables.push([...at((k + .5) * sw + ds, 0, 1.25).filter((_, q) => q !== 1), ry, r() < .3]);
        }
        if (full) Af.at(p0[0], 0, p0[1], ry, () => {
          Af.box(M.stone, trim, L / 2, shopH + .08, .08, L, .22, .2);                         // the shop cornice
          Af.box(M.stone, trim, L / 2, h - .05, .2, L + .2, .45, .44); Af.box(M.stone, trim, L / 2, h - .55, .08, L, .5, .18);     // the roof cornice and its frieze
          if (!old && !modern && floors >= 3 && L > 6.2 && some()) {                             // the fire escape
            const fx = L * (r() < .5 ? .3 : .7), fw = Math.min(4.2, L - 1.5), IRON = r() < .7 ? '#1a1c1e' : '#3a2a26';
            for (let f = 1; f < floors; f++) {
              const y = shopH + f * fh + .12, dir = f % 2 ? 1 : -1;
              for (let q = 0; q < 6; q++) Af.box(M.metal, IRON, fx, y, .1 + q * .18, fw, .045, .05);                      // a grating of flat bars
              for (const sx of [-.5, 0, .5]) Af.box(M.metal, IRON, fx + sx * fw, y - .02, .56, .05, .06, 1.0);
              for (const ry2 of [.5, .98]) Af.box(M.metal, IRON, fx, y + ry2, 1.05, fw, .035, .035);
              for (const sx of [-1, 1]) Af.box(M.metal, IRON, fx + sx * fw / 2, y + .5, .56, .035, 1.0, .035, 0, 0, 0);
              if (f < floors - 1) Af.rod(M.metal, IRON, [fx - dir * fw * .32, y, .75], [fx + dir * fw * .12, y + fh, .75], .09);
            }
            Af.box(M.metal, IRON, fx - fw * .3, shopH + fh * .55, .9, .34, fh * .9, .04);       // the drop ladder
            Af.box(M.metal, IRON, fx + fw * .35, shopH + (floors - 1) * fh + (h - shopH - (floors - 1) * fh) / 2 + .6, .3, .34, fh + 1.2, .04);   // the gooseneck to the roof
          }
        });
      }
      // on the roof: the stair bulkhead, chimneys, the odd water tank
      let cx = 0, cz = 0; ring.forEach(p => { cx += p[0] / n; cz += p[1] / n; });
      const rot = Math.atan2(-(ring[1][1] - ring[0][1]), ring[1][0] - ring[0][0]);
      if (full && h > 8 && pip(cx, cz, ring)) {
        A.box(M.stone, '#857a70', cx, h + 1.3, cz, 2.4, 2.6, 2.8, 0, rot);
        const q = ring[Math.floor(r() * n)]; A.box(M.stone, col, cx + (q[0] - cx) * .8, h + 1.0, cz + (q[1] - cz) * .8, .7, 2.0, 1.1, 0, rot);
        if (top > 20 && r() < .4) { const tx = cx + (r() - .5) * 3, tz = cz + (r() - .5) * 3 + 3; for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) Af.box(M.metal, '#2a2a2a', tx + dx * 1.2, h + 1.5, tz + dz * 1.2, .12, 3, .12); A.cyl(M.stone, '#6e5a44', tx, h + 4.7, tz, 1.7, 3.4); A.put('cone', M.stone, '#3a3030', tx, h + 6.9, tz, 1.9, .9, 1.9); }
      }
    }

    }
    lots(P, W, SH, true);

    // ================================================================ Washington Square Park
    const PAVE = '#b5afa3', LAWN = ctx.season === 'winter' ? '#8a8a6a' : '#5f8a45', LEAF = ctx.season === 'winter' ? null : ctx.season === 'autumn' || ctx.season === 'fall' ? ['#b8742e', '#c99a3a', '#8a5a2a'] : ['#4f7a3a', '#5a8a42', '#456e34'];
    function trees(list, scale = 1) {
      list.forEach(([x, z], i) => {
        if (!near && i % 3) return; if (near && !some()) return;
        const q = rng(i * 7 + 3), hgt = (7 + q() * 6) * scale, rr = (2.6 + q() * 1.8) * scale;
        A.cyl(M.stone, '#4a3a2c', x, hgt * .3, z, .2 * scale, hgt * .6, 'cyl6');
        if (!LEAF) { for (let k = 0; k < 3; k++) Af.rod(M.stone, '#4a3a2c', [x, hgt * .55, z], [x + (q() - .5) * rr * 1.6, hgt * (.85 + q() * .2), z + (q() - .5) * rr * 1.6], .1); return; }
        A.put('crown', K.leaves.mat, LEAF[i % 3], x, hgt * .75, z, rr, rr * .8, rr, 0, q() * 6.28);
        if (near) A.put('leaf', K.leaves.mat, LEAF[(i + 1) % 3], x + (q() - .5) * rr, hgt * .95, z + (q() - .5) * rr, rr * .7, rr * .6, rr * .7, 0, q() * 6.28);
      });
    }
    function benches(f) {
      const list = pts(f);
      list.forEach(([x, z], i) => {
        if (!some()) return;
        let bd = 1e9, bx = 1, bz = 0; for (let j = Math.max(0, i - 6); j < Math.min(list.length, i + 7); j++) { if (j === i) continue; const d = Math.hypot(list[j][0] - x, list[j][1] - z); if (d < bd) { bd = d; bx = list[j][0] - x; bz = list[j][1] - z; } }
        Af.at(x, gy, z, Math.atan2(-bz, bx), () => { Af.box(M.paint, '#2f4a36', 0, .45, 0, 1.8, .06, .5); Af.box(M.paint, '#2f4a36', 0, .78, -.24, 1.8, .4, .05, -.15); });
      });
    }
    function lamps(f) { for (const [x, z] of pts(f)) { Af.cyl(M.metal, '#1f2422', x, gy + 1.9, z, .07, 3.8, 'cyl6'); Af.ball(night ? M.lit : M.stone, night ? '#ffe9c0' : '#f1eee4', x, gy + 4.0, z, .26, .34, .26, 'blob'); } }
    {
      P.cap(SQ_RING, gy, PAVE);
      for (const b of SQ.beds) P.cap(pts(b), gy + .04, LAWN);
      for (const b of SQ.fenced) P.cap(pts(b), gy + .05, '#c2b18c');
      // the fountain: a granite basin of steps, the pool, and the jets
      const pool = pts(SQ.pools[0]); let fx = 0, fz = 0; pool.forEach(p => { fx += p[0] / pool.length; fz += p[1] / pool.length; });
      const fr = pool.reduce((s, p) => s + Math.hypot(p[0] - fx, p[1] - fz), 0) / pool.length;
      A.cyl(M.stone, '#a7a39a', fx, gy + .1, fz, fr + 2.4, .2, 'disc'); A.cyl(M.stone, '#b3afa6', fx, gy + .3, fz, fr + 1.2, .25, 'disc'); A.cyl(M.stone, '#bdb9b0', fx, gy + .5, fz, fr + .4, .25, 'disc');
      Af.cyl(M.water, '#6fa6bf', fx, gy + .56, fz, fr - .3, .16, 'disc'); A.cyl(M.stone, '#a7a39a', fx, gy + .7, fz, 1.3, .5, 'disc');
      if (near) {
        const wm = new T.MeshBasicMaterial({ color: '#eaf6fb', transparent: true, opacity: .62, depthWrite: false }), jets = new T.Group(); jets.name = 'Washington Square fountain jets';
        const plume = new T.Mesh(new T.CylinderGeometry(.25, .9, 7, 8, 1, true), wm); plume.position.set(fx, gy + 4.3, fz); jets.add(plume);
        for (let k = 0; k < 12; k++) { const a = k * pi / 6, j = new T.Mesh(GEO.cone, wm); j.scale.set(.28, 2.6, .28); j.position.set(fx + Math.cos(a) * (fr - 1.6), gy + 1.9, fz + Math.sin(a) * (fr - 1.6)); j.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); jets.add(j); }
        G.add(jets); ctx.up(t => { plume.scale.y = 1 + Math.sin(t * 3.1) * .06; plume.position.y = gy + .8 + 3.5 * plume.scale.y; });
      }
      anchors.fountain = [fx, gy, fz]; anchors.fountainR = fr;
      // the arch: marble, 23 m tall, the opening 9 m wide; Washington stands on either pier of the north face
      const ar = pts(SQ.arch), acx = ar.reduce((s, p) => s + p[0], 0) / ar.length, acz = ar.reduce((s, p) => s + p[1], 0) / ar.length, MARBLE = '#d6d1c4', MARBLE2 = '#c4bfb2';
      const AG = new T.Group(); AG.position.set(acx, gy, acz); AG.rotation.y = K.GRID; AG.name = 'Washington Square Arch'; G.add(AG);
      const sh = new T.Shape(); sh.moveTo(-9.6, 0); sh.lineTo(9.6, 0); sh.lineTo(9.6, 17.4); sh.lineTo(-9.6, 17.4); sh.lineTo(-9.6, 0);
      const hole = new T.Path(); hole.moveTo(-4.55, 0); hole.lineTo(4.55, 0); hole.lineTo(4.55, 9.6); hole.absarc(0, 9.6, 4.55, 0, pi, false); hole.lineTo(-4.55, 0); sh.holes.push(hole);
      const body = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 5.6, bevelEnabled: false, curveSegments: near ? 12 : 5 }), std(MARBLE, .8)); body.position.z = -2.8; body.castShadow = body.receiveShadow = true; AG.add(body);
      const Ak = kit();
      Ak.box(M.stone, MARBLE2, 0, 17.9, 0, 20.6, 1.0, 7.0); Ak.box(M.stone, MARBLE, 0, 20.6, 0, 19.0, 4.4, 5.4); Ak.box(M.stone, MARBLE2, 0, 23.0, 0, 19.8, .5, 6.2);
      if (near) {
        for (const sx of [-1, 1]) {
          Ak.box(M.stone, MARBLE2, sx * 7.1, 1.2, 0, 5.4, 2.4, 6.4);                                                  // pier bases
          Ak.box(M.stone, MARBLE2, sx * 7.1, 12.2, -2.9, 3.4, 6.4, .25); Ak.box(M.stone, MARBLE2, sx * 7.1, 12.2, 2.9, 3.4, 6.4, .25);     // panels
          // Washington on a pedestal against the north face (north is -z here)
          Ak.box(M.stone, MARBLE2, sx * 7.1, 3.2, -3.5, 2.2, 1.6, 1.3); Ak.box(M.stone, MARBLE, sx * 7.1, 5.6, -3.5, .95, 3.2, .7); Ak.ball(M.stone, MARBLE, sx * 7.1, 7.5, -3.5, .34, .4, .36);
          for (const w of [-1, 1]) Ak.box(M.stone, MARBLE2, sx * 7.1 + w * 1.15, 5.4, -3.2, .5, 2.6, .4);
        }
        Ak.box(M.stone, MARBLE2, 0, 14.5, -2.95, 1.2, 1.8, .5); Ak.box(M.stone, MARBLE2, 0, 14.5, 2.95, 1.2, 1.8, .5);     // keystones
        Ak.ball(M.stone, MARBLE, 0, 15.9, -3.2, .5, .6, .5); for (const w of [-1, 1]) Ak.box(M.stone, MARBLE, w * 1.0, 16.0, -3.2, 1.6, .5, .15, 0, 0, w * .35);        // the eagle
        for (let x = -9.4; x <= 9.4; x += .94) for (const z of [-3.3, 3.3]) Ak.box(M.stone, MARBLE, x, 17.25, z, .4, .35, .5);     // dentils
        for (let k = 0; k <= 12; k++) { const a = k * pi / 12; for (const z of [-2.86, 2.86]) Ak.box(M.stone, MARBLE2, Math.cos(a) * 5.0, 9.6 + Math.sin(a) * 5.0, z, .5, .9, .14, 0, 0, a - pi / 2); }
      }
      Ak.finish(AG, 'Washington Square Arch', true);
      anchors.arch = [acx, gy, acz]; anchors.labels.push(['Washington Square Arch', acx, 30, acz], ['Washington Square Park', fx, 16, fz]);
      trees(pts(SQ.trees));
      if (near) {
        benches(SQ.benches); lamps(SQ.lamps);
        for (const [x, z] of pts(SQ.tables)) { Af.cyl(M.stone, '#8d8a82', x, gy + .38, z, .12, .76, 'cyl6'); Af.box(M.stone, '#a9a59c', x, gy + .78, z, .8, .06, .8); for (const s of [-1, 1]) Af.cyl(M.stone, '#8d8a82', x + s * .75, gy + .22, z, .2, .44, 'cyl6'); }
        const st = pts(SQ.statues);
        st.forEach(([x, z], i) => { Af.box(M.stone, '#9a958a', x, gy + 1.3, z, 1.6, 2.6, 1.6); if (i === 0) { Af.box(M.metal, '#3d4a40', x, gy + 3.7, z, .8, 2.2, .55); Af.ball(M.metal, '#3d4a40', x, gy + 5.05, z, .28, .33, .3); } else { Af.box(M.metal, '#3d4a40', x, gy + 3.0, z, .7, .8, .45); Af.ball(M.metal, '#3d4a40', x, gy + 3.7, z, .28, .33, .3); } });
      }
    }

    // ================================================================ Father Demo Square
    {
      P.cap(DEMO_RING, gy, '#a98f7a');
      const pool = pts(DEMO.pools[0]); let fx = 0, fz = 0; pool.forEach(p => { fx += p[0] / pool.length; fz += p[1] / pool.length; });
      A.cyl(M.stone, '#8f8b82', fx, gy + .3, fz, 3.6, .6, 'disc'); Af.cyl(M.water, '#6fa6bf', fx, gy + .56, fz, 3.2, .12, 'disc');
      A.cyl(M.stone, '#a39f96', fx, gy + 1.2, fz, .45, 1.8); A.cyl(M.stone, '#a39f96', fx, gy + 2.1, fz, 1.5, .22, 'disc'); A.cyl(M.stone, '#a39f96', fx, gy + 2.7, fz, .25, 1.0); A.cyl(M.stone, '#a39f96', fx, gy + 3.2, fz, .7, .16, 'disc');
      if (near) {
        benches(DEMO.benches);
        let mx = 0, mz = 0; DEMO_RING.forEach(p => { mx += p[0] / DEMO_RING.length; mz += p[1] / DEMO_RING.length; });
        trees(DEMO_RING.filter((_, i) => i % 3 === 0).map(p => [p[0] + (mx - p[0]) * .3, p[1] + (mz - p[1]) * .3]), .8);
        // the low iron fence round the square, open at the corners
        for (let i = 0; i < DEMO_RING.length; i++) { const a = DEMO_RING[i], b = DEMO_RING[(i + 1) % DEMO_RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 7) continue; const k = 2.2 / L; Af.rod(M.metal, '#1a1c1e', [a[0] + (b[0] - a[0]) * k, gy + .85, a[1] + (b[1] - a[1]) * k], [b[0] - (b[0] - a[0]) * k, gy + .85, b[1] - (b[1] - a[1]) * k], .05); Af.rod(M.metal, '#1a1c1e', [a[0] + (b[0] - a[0]) * k, gy + .3, a[1] + (b[1] - a[1]) * k], [b[0] - (b[0] - a[0]) * k, gy + .3, b[1] - (b[1] - a[1]) * k], .05); }
      }
      anchors.demo = [fx, gy, fz]; anchors.labels.push(['Father Demo Square', fx, 12, fz]);
    }

    // ================================================================ the pavement and the street
    if (near) {
      // cafe tables
      for (const [x, z, ry, brolly] of tables) { if (!free(x, z) || !some()) continue; Af.at(x, gy, z, ry, () => { Af.cyl(M.metal, '#2a2c2e', 0, .37, 0, .04, .74, 'cyl6'); Af.cyl(M.paint, '#d8d2c2', 0, .75, 0, .36, .03); for (const sx of [-.62, .62]) { Af.box(M.metal, '#3a3d40', sx, .45, 0, .38, .04, .38); Af.box(M.metal, '#3a3d40', sx + Math.sign(sx) * .19, .68, 0, .03, .46, .38); } if (brolly) { Af.cyl(M.metal, '#2a2c2e', 0, 1.2, 0, .025, 2.4, 'cyl6'); Af.put('cone', M.paint, AWN[Math.floor(R() * AWN.length)], 0, 2.35, 0, 1.25, .45, 1.25); } }); }
      // litter baskets, bike racks and parking signs along Bleecker's kerbs; cars parked at them
      const parked = [], kerb = (list, sg) => {
        for (let i = 0; i + 1 < list.length / 3; i++) {
          const x = list[i * 3] / 10, z = list[i * 3 + 1] / 10, d = list[i * 3 + 2] / 10, x2 = list[i * 3 + 3] / 10, z2 = list[i * 3 + 4] / 10, L = Math.hypot(x2 - x, z2 - z);
          if (!d || d < 2.6 || !L || L > 5 || !list[i * 3 + 5]) continue;
          const ex = (x2 - x) / L, ez = (z2 - z) / L, nx = ez * sg, nz = -ex * sg;
          if (i % 2 === 0 && R() < .8) { const px = x + nx * (d - 1.15), pz = z + nz * (d - 1.15); if (free(px, pz)) parked.push([px, pz, Math.atan2(ex, ez) + (R() - .5) * .04]); }
          if (i % 5 === 2) { const px = x + nx * (d + .55), pz = z + nz * (d + .55); if (!free(px, pz) || !some()) continue; const k = (i / 5 | 0) % 3;
            Af.at(px, gy, pz, Math.atan2(-ez, ex), () => {
              if (k === 0) { Af.cyl(M.metal, '#2f5a36', 0, .5, 0, .3, 1.0); }
              else if (k === 1) { for (const dx of [-.5, .5]) { Af.box(M.metal, '#4a4d50', dx - .3, .43, 0, .05, .85, .05); Af.box(M.metal, '#4a4d50', dx + .3, .43, 0, .05, .85, .05); Af.box(M.metal, '#4a4d50', dx, .85, 0, .65, .05, .05); } }
              else { Af.cyl(M.metal, '#5d6266', 0, 1.4, 0, .035, 2.8, 'cyl6'); Af.box(M.paint, '#f4f2ea', 0, 2.45, .03, .32, .45, .02); Af.box(M.paint, '#111', 0, 2.95, .03, .76, .25, .02); }
            }); }
        }
      };
      kerb(DATA.kerbs[0], 1); kerb(DATA.kerbs[1], -1);
      const life = K.districts.life, yR = ctx.map ? .6 : .05;
      if (life && (ctx.has('traffic') || ctx.has('parked'))) {
        const lines = ctx.has('traffic') ? DATA.drive.map(([cls, lanes, f]) => ({ pts: pts(f), lanes, cls, speed: cls ? 9 : 6, half: cls ? 6 : 3 })) : [];
        life.traffic(G, ctx, { lines, cars: ctx.has('traffic') ? 48 : 0, taxi: .3, buses: 2, parked: ctx.has('parked') ? parked : [], y: yR });
      }
      if (life && ctx.has('crowd')) {
        const paths = DATA.paths.map(p => ({ pts: pts(p[1]), half: 1.2 })).filter(p => p.pts.length > 1);
        const fr = anchors.fountainR + 4, [fx, , fz] = anchors.fountain, ringPath = []; for (let k = 0; k <= 16; k++) ringPath.push([fx + Math.cos(k * pi / 8) * fr, fz + Math.sin(k * pi / 8) * fr]);
        paths.push({ pts: ringPath, half: 1.6 }, { pts: [[anchors.arch[0], anchors.arch[2]], [fx, fz - fr]], half: 2.5 });
        const stand = tables.filter(t => free(t[0], t[1])).filter((_, i) => i % 2 === 0).map(([x, z, ry]) => [x + Math.cos(ry) * .62, z - Math.sin(ry) * .62, ry + pi / 2]);
        life.people(G, ctx, { paths, walkers: 170, stand, y: ctx.map ? .64 : .17 });
      }
      if (night && !ctx.phone) for (const p of [anchors.fountain, anchors.arch, anchors.demo]) { const l = new T.PointLight('#ffe2b8', 1.6, 70, 1.5); l.position.set(p[0], 7, p[2]); G.add(l); }
      anchors.parked = parked;
    }

    // ---- meshes
    const MP = std('#fff', .88, 0, { vertexColors: true, side: T.DoubleSide }), MW = FAC ? FAC.material('brownstone', 0, { batched: true, uvScale: [1, 1], bay: BAY, lit: night ? Math.max(1.2, ctx.lit) : Math.min(.8, ctx.lit) }) : std('#fff', .85, 0, { map: wallAtlas(false), emissiveMap: wallAtlas(true), emissive: '#ffffff', emissiveIntensity: night ? .9 : 0 });
    if (FAC) { FAC.weather(M.stone, { grain: .4 }); FAC.weather(M.paint, { grain: .25 }); FAC.weather(M.metal, { grain: .2, dirt: .8, rust: 1 }); FAC.weather(MP, { grain: .35 }); }
    const MS = std('#fff', .6, 0, { map: shopAtlas(false), emissiveMap: shopAtlas(true), emissive: '#ffffff', emissiveIntensity: night ? 1.15 : .1 });
    if (FAC) FAC.weather(MS, { grain: .2, dirt: .5 });
    let MWL = null;                                   // the fronts of far copies (the folded city): no bricks or rooms to work out
    const meshes = (into, P, W, SH, shadow, far) => {
      { const m = P.mesh(MP); m.castShadow = shadow; m.receiveShadow = true; m.name = 'Greenwich Village masses'; into.add(m); }
      if (W.n) { const m = W.mesh(far && FAC ? MWL || (MWL = FAC.material('brownstone', 0, { batched: true, uvScale: [1, 1], bay: BAY, lite: true, lit: night ? Math.max(1.2, ctx.lit) : Math.min(.8, ctx.lit) })) : MW); m.castShadow = shadow; m.receiveShadow = true; m.name = 'Greenwich Village fronts'; into.add(m); }
      if (SH.n) { const m = SH.mesh(MS); m.receiveShadow = true; m.name = 'Greenwich Village shopfronts'; into.add(m); }
    };
    meshes(G, P, W, SH, true);
    // the street wall alone, for the lots whose first corner passes keep(x, z) (district metres): a scene that folds or copies the street
    if (near) anchors.streetWall = keep => { const g = new T.Group(), p = surf(), w = wsurf(), s = surf(); g.name = 'Greenwich Village street wall (copy)'; lots(p, w, s, false, keep); meshes(g, p, w, s, false, true); return g; };
    A.finish(G, 'Greenwich Village', true); Af.finish(G, 'Greenwich Village details', false);
    anchors.labels.push(['Bleecker Street', SAN[0] + 60, 26, SAN[1] + 30]);
    return anchors;
  }

  const D1 = K.districts.register('greenwich', { name: 'Greenwich Village', at: DATA.at, r: 470, build });       // once for its lat/lon helpers
  const ARCH_LL = (() => { const a = pts(SQ.arch), cx = a.reduce((s, p) => s + p[0], 0) / a.length, cz = a.reduce((s, p) => s + p[1], 0) / a.length; return a.map(([x, z]) => D1.toLL(cx + (x - cx) * 1.35, cz + (z - cz) * 1.35)); })();
  K.districts.register('greenwich', {
    name: 'Greenwich Village', at: DATA.at, r: 470, build,
    lots: DATA.lots.map(l => l[0]),
    ground: [SQ_RING, DEMO_RING],
    footprint: [ARCH_LL],            // the survey has the arch as a building
    budget: { near: 240000, far: 16000, phone: 125000 },
  });
})();
