// 616 NYC | Coney Island, the district: the beach, the Riegelmann Boardwalk and Steeplechase Pier, the amusement
// parks between the boardwalk and Surf Avenue (Luna Park, Deno's Wonder Wheel Park, the Cyclone, the Thunderbolt,
// the Parachute Jump), the Cyclones' ballpark, the boardwalk buildings west to the old Childs Restaurant, and the
// Stillwell Avenue terminal with its elevated lines. Built once for the whole site (districts.js): the map shows
// it, the Coney Island scene stands in it.
//
// Surveyed (OpenStreetMap contributors, ODbL; districts/coney-data.js): the coastline, the boardwalk centreline,
// the pier outline, the groynes, every building footprint and the heights OSM carries, the plan of every coaster
// track, the position of every ride, bench and street lamp, the ballpark and its field, the subway viaducts and
// platforms. From the record: Wonder Wheel 1920, 45.7 m, 24 cars of which 16 slide; Cyclone 1927, 26 m lift,
// twelve drops; Parachute Jump 1939, 80 m (76 m to the canopy frame); the boardwalk 24 m wide (1923); ballpark
// 2001; terminal shed 2005; Luna Park 2010; Scream Zone 2011; B&B Carousell pavilion and the T-headed pier 2013;
// Thunderbolt 2014, 35 m vertical lift, 30 m loop; the amphitheatre beside Childs 2016.
// Drawn by eye (not surveyed): heights along the coaster tracks, the shape of each flat ride, colours, signs
// (generic words, no trade dress), the terminal's vaults, the stands' rake, stairs and ramps of the boardwalk.
//
// District metres about [40.5740, -73.9810]: x east, z south (the ocean is +z), y up. Street level is y = 0.
(() => {
  'use strict';
  const T = THREE, { std, rng, cv, tex } = K, pi = Math.PI;
  const DATA = K.districtData && K.districtData.coney; if (!DATA || !K.districts) return;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const lin = (pl, x) => { if (x <= pl[0][0]) return pl[0][1]; for (let i = 1; i < pl.length; i++) if (x <= pl[i][0]) { const [a, A] = pl[i - 1], [b, B] = pl[i]; return b > a ? A + (B - A) * (x - a) / (b - a) : B; } return pl[pl.length - 1][1]; };
  const WALK = pts(DATA.walk), SURF = pts(DATA.surf);
  const COAST = pts(DATA.coast).map((p, i, a) => [p[0], (a[Math.max(0, i - 1)][1] + 2 * p[1] + a[Math.min(a.length - 1, i + 1)][1]) / 4]);
  const walkZ = x => lin(WALK, x), coastZ = x => lin(COAST, x), surfZ = x => lin(SURF, x);
  const DECK = 1.6, HALF = 12, X0 = -1000, X1 = 900;
  const centre = r => { let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); return [x / r.length, z / r.length]; };
  const area2 = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const near2 = (p, x, z, d) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d;

  // ------------------------------------------------------------------ workshop
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 12), drum6 = new T.CylinderGeometry(1, 1, 1, 6), egg = new T.SphereGeometry(1, 12, 8), eggLo = new T.IcosahedronGeometry(1, 1),
    cone = new T.CylinderGeometry(0, 1, 1, 12), rock = new T.DodecahedronGeometry(1, 0), disc = new T.CylinderGeometry(1, 1, 1, 24);
  [cube, drum, drum6, egg, cone, rock, disc].forEach(g => K.shared(g));
  function materials(night) {
    const M = {
      paint: std('#fff', .55, .1), metal: std('#fff', .35, .7), matte: std('#fff', .9), wood: std('#fff', .88),
      glass: std('#fff', .1, .3, { transparent: true, opacity: .45, envMapIntensity: 1.3 }),
      lit: new T.MeshBasicMaterial({ color: '#fff' }),
    };
    if (!night) M.lit = std('#fff', .5, 0);
    M.lit.userData.noShadow = M.glass.userData.noShadow = true;
    return M;
  }
  // Instanced parts by geometry and finish, one colour each.
  let LO = false;           // a phone's build: rounder things get fewer sides
  const drum8 = new T.CylinderGeometry(1, 1, 1, 7), drum4 = new T.CylinderGeometry(1, 1, 1, 4), disc12 = new T.CylinderGeometry(1, 1, 1, 12);
  function kit(lo = LO) {
    const groups = new Map(); let M = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = M; M = M.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); M = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([M.clone().multiply(tr), new T.Color(col)]); }
    let odd = 0;        // a phone's build keeps every other one of the smallest members (balusters, ties, lattice bracing)
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => { if (lo && Math.max(w, h, d) < .9 && (odd++ & 1)) return; part(cube, m, col, mat(x, y, z, w, h, d, rx, ry, rz)); };
    const cyl = (m, col, x, y, z, r, h, rx, ry, rz, g = drum) => part(lo ? (g === drum ? drum8 : g === disc ? disc12 : g) : g, m, col, mat(x, y, z, r, h, r, rx, ry, rz));
    const ball = (m, col, x, y, z, w, h = w, d = w) => part(lo ? eggLo : egg, m, col, mat(x, y, z, w, h, d));
    const tip = (m, col, x, y, z, r, h) => part(cone, m, col, mat(x, y, z, r, h, r));
    const stone = (m, col, x, y, z, s, ry) => part(rock, m, col, mat(x, y, z, s, s * .7, s, 0, ry, 0));
    // A square beam (or a round rod) between two points.
    function beam(m, col, a, b, w, g = cube) { const A = V(...a), B = V(...b), u = B.clone().sub(A), L = u.length(); if (L < 1e-4) return; if (lo && w < .14 && L < 7 && (odd++ & 1)) return; part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize()), V(w, L, w))); }
    const rod = (m, col, a, b, r) => beam(m, col, a, b, r, lo ? drum4 : drum6);
    function finish(parent, shadow = true) {
      const out = [];
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); });
        im.castShadow = shadow && !m.userData.noShadow; im.receiveShadow = !m.userData.noShadow; im.frustumCulled = false;
        parent.add(im); out.push(im);
      }
      groups.clear(); return out;
    }
    const crown = (col, x, y, z, w, h, full) => part(K.leaves.clump(full), K.leaves.mat, col, mat(x, y, z, w, h, w, 0, x + z));
    return { at, box, cyl, ball, crown, tip, stone, beam, rod, finish, count: () => { let n = 0; groups.forEach(g => { n += g.list.length; }); return n; } };
  }
  // Merged flat-shaded faces with a colour each: prisms over footprints, ribbons, slopes.
  function poly() {
    const P = [], N = [], C = [], U = [], c = new T.Color(), a3 = V(), b3 = V(), n3 = V();
    function tri(a, b, d, col, ua, ub, ud) {
      a3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); b3.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); n3.crossVectors(a3, b3).normalize();
      c.set(col);
      for (const v of [a, b, d]) { P.push(v[0], v[1], v[2]); N.push(n3.x, n3.y, n3.z); C.push(c.r, c.g, c.b); }
      if (ua) U.push(ua[0], ua[1], ub[0], ub[1], ud[0], ud[1]); else U.push(0, 0, 0, 0, 0, 0);
    }
    const quad = (a, b, d, e, col, uv) => { tri(a, b, d, col, uv && uv[0], uv && uv[1], uv && uv[2]); tri(a, d, e, col, uv && uv[0], uv && uv[2], uv && uv[3]); };
    // A horizontal (or per-vertex height) cap over a ring, facing up.
    function cap(ring, y, col, down) {
      const h = typeof y === 'function' ? y : () => y;
      for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), [])) {
        let [i, j, k] = f; const A = ring[i], B = ring[j], D = ring[k];
        const up = (B[1] - A[1]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[1] - A[1]) > 0;
        if (up === !!down) [j, k] = [k, j];
        const q = n => [ring[n][0], h(ring[n], n), ring[n][1]];
        tri(q(i), q(j), q(k), col);
      }
    }
    function walls(ring, y0, y1, col) {
      const cw = area2(ring) > 0, h0 = typeof y0 === 'function' ? y0 : () => y0, h1 = typeof y1 === 'function' ? y1 : () => y1;
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length, a = cw ? ring[j] : ring[i], b = cw ? ring[i] : ring[j], ia = cw ? j : i, ib = cw ? i : j;
        quad([a[0], h0(a, ia), a[1]], [b[0], h0(b, ib), b[1]], [b[0], h1(b, ib), b[1]], [a[0], h1(a, ia), a[1]], typeof col === 'function' ? col(i) : col);
      }
    }
    const prism = (ring, y0, y1, wall, roof) => { walls(ring, y0, y1, wall); cap(ring, y1, roof || wall); };
    // A flat strip of given width along a line of [x, y, z].
    function ribbon(line, w, col, dy = 0) {
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
        quad([a[0] + nx, a[1] + dy, a[2] + nz], [b[0] + nx, b[1] + dy, b[2] + nz], [b[0] - nx, b[1] + dy, b[2] - nz], [a[0] - nx, a[1] + dy, a[2] - nz], col);
      }
    }
    function mesh(mat, shadow = true) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
    }
    return { tri, quad, cap, walls, prism, ribbon, mesh, get n() { return P.length / 9; } };
  }
  const tube = (curve, n, r, mat, closed, seg = 5) => { const m = new T.Mesh(new T.TubeGeometry(curve, n, r, seg, closed), mat); m.castShadow = true; return m; };

  // ------------------------------------------------------------------ textures
  function sandMap() {
    const t = tex(cv(1024, 1024, g => {
      const R = rng(31); g.fillStyle = '#c9b996'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const v = R(); g.fillStyle = v < .5 ? `rgba(92,78,58,${.05 + R() * .1})` : `rgba(246,238,215,${.05 + R() * .1})`; g.fillRect(R() * 1024, R() * 1024, 1 + R() * 2.5, 1 + R() * 2); }
      g.strokeStyle = 'rgba(120,104,80,.13)'; g.lineWidth = 2; for (let y = 0; y < 1024; y += 13) { g.beginPath(); g.moveTo(0, y + R() * 2); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * .01 + y) * 2); g.stroke(); }   // the beach rake
      for (let k = 0; k < 3; k++) {   // beach-cleaner tyre tracks
        const y0 = 120 + k * 330 + R() * 60, amp = 30 + R() * 60, ph = R() * 6;
        for (const off of [0, 58]) for (let x = 0; x < 1024; x += 3) { const y = y0 + off + Math.sin(x / 1024 * pi * 2 + ph) * amp; g.fillStyle = 'rgba(88,74,54,.08)'; g.fillRect(x, y, 3, 16); if (x % 9 === 0) { g.fillStyle = 'rgba(70,58,42,.1)'; g.fillRect(x, y + 2, 2, 12); } }
      }
      for (let i = 0; i < 260; i++) { const x = R() * 1024, y = R() * 1024; g.fillStyle = 'rgba(96,80,60,.18)'; g.beginPath(); g.ellipse(x, y, 4, 7, R() * 3, 0, pi * 2); g.fill(); }  // footprints
    }));
    t.anisotropy = 8; return t;
  }
  // The deck: boards laid on the diagonal in alternating bands, a straight lane down the middle.
  function deckMap() {
    const t = tex(cv(512, 512, g => {
      const R = rng(5); g.fillStyle = '#8a7358'; g.fillRect(0, 0, 512, 512);
      const band = 128;
      for (let b = 0; b < 4; b++) {
        g.save(); g.beginPath(); g.rect(0, b * band, 512, band); g.clip();
        g.translate(256, b * band + band / 2); g.rotate((b % 2 ? 1 : -1) * pi / 4); g.translate(-400, -400);
        for (let i = 0; i < 100; i++) { const v = 108 + R() * 44 | 0; g.fillStyle = `rgb(${v + 22},${v},${v - 26})`; g.fillRect(i * 8, 0, 7, 800); if (R() < .3) { g.fillStyle = 'rgba(40,30,20,.25)'; g.fillRect(i * 8, R() * 800, 7, 2); } }
        g.restore();
        g.fillStyle = 'rgba(46,36,26,.55)'; g.fillRect(0, b * band, 512, 2);
      }
      g.fillStyle = 'rgba(255,240,210,.05)'; for (let i = 0; i < 900; i++) g.fillRect(R() * 512, R() * 512, 2 + R() * 10, 1);
    }));
    t.anisotropy = 8; return t;
  }
  function foamMap() {
    const t = tex(cv(512, 128, g => { const R = rng(8); g.clearRect(0, 0, 512, 128); for (let i = 0; i < 420; i++) { const x = R() * 512, y = 20 + R() * 88 * R(), w = 6 + R() * 60; g.fillStyle = `rgba(255,255,255,${.2 + R() * .6})`; g.fillRect(x, y, w, 1 + R() * 3); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < 512; x += 2) g.fillRect(x, 14 + Math.sin(x * .05) * 4 + Math.sin(x * .21) * 2, 2, 5); }));
    return t;
  }
  // Painted and lit signs: plain words in fairground lettering, no trade dress.
  function signs(night) {
    const cache = new Map();
    return (text, fg = '#fff', bg = '#b3262a', o = {}) => {
      const key = text + fg + bg + (o.bulbs ? 1 : 0);
      if (!cache.has(key)) {
        const W = 512, H = o.h || 96, map = tex(cv(W, H, g => {
          g.fillStyle = bg; g.fillRect(0, 0, W, H);
          if (o.bulbs) { g.fillStyle = '#ffe9a8'; for (let x = 8; x < W; x += 16) { g.beginPath(); g.arc(x, 6, 3, 0, 7); g.arc(x, H - 6, 3, 0, 7); g.fill(); } }
          g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          let size = H * .68; g.font = `700 ${size}px Anton, Impact, "Arial Narrow", sans-serif`;
          const w = g.measureText(text).width; if (w > W - 30) { size *= (W - 30) / w; g.font = `700 ${size}px Anton, Impact, "Arial Narrow", sans-serif`; }
          g.fillText(text, W / 2, H / 2 + 2);
        }));
        map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
        cache.set(key, std('#fff', .6, 0, { map, emissiveMap: map, emissive: '#fff', emissiveIntensity: night ? (o.glow ?? .85) : .04 }));
      }
      return cache.get(key);
    };
  }

  // ------------------------------------------------------------------ the build
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, on = ctx.on, R = rng(616);
    const Mt = materials(night), sign = signs(night);
    const thin = ctx.detail < 1; LO = thin; const keep = () => !thin || R() < ctx.detail;   // phones: fewer of the things that repeat
    const k = kit(thin), kn = kit(thin);              // kn: parts that never cast shadows (small furniture, lattice far from the action)
    const A = poly(), B = poly();             // A: buildings and structures. B: ground-level surfaces (no shadow casting)
    const bulbs = [], lamps = [];             // [x, y, z, colour, size] glow points; lamps are the warm white ones
    const labels = [], anchors = {};
    const sea = ctx.sea, lift = ctx.map ? .3 : 0, padY = ctx.map ? .1 : .03;
    const flat = (m, col, x, y, z, w, d, ry = 0) => k.box(m, col, x, y, z, w, .06, d, 0, ry, 0);
    const plane = (w, h, mat, x, y, z, ry, two) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); if (two) { const b = m.clone(); b.rotation.y = ry + pi; G.add(b); } return m; };

    // ---- the beach: one sand surface from under the boardwalk to under the surf
    const ripple = (x, z) => Math.sin(x * .31 + z * .07) * Math.sin(z * .23 - x * .05) + .5 * Math.sin(x * .9 + z * 1.3);
    const mound = (x, z) => Math.max(0, Math.sin(x * .021 + 1.3) * Math.sin(x * .047 + z * .03));
    const DEEP = -sea + .65, FALL = ctx.map ? .3 : .078;
    const endF = x => { const f = Math.min(1, Math.min(x - X0, X1 - x) / 160); return f <= 0 ? 0 : f * f * (3 - 2 * f); };
    const sandY = (x, z) => {
      const zw = walkZ(x) + 10, zc = coastZ(x), v = Math.max(0, (z - zw) / (zc + 24 - zw));
      if (v > 1) return .05 + lift * Math.max(0, 1 - (z - zc - 24) / 6) - Math.min(DEEP, (z - zc - 24) * FALL);
      const e = endF(x);          // the berm and the mounds settle to the flat of the city's own beach at either end
      return .05 + lift + (.42 * Math.pow(1 - v, 1.6) + mound(x, z) * Math.pow(Math.max(0, 1 - v * 1.8), 2) * .5) * e + ripple(x, z) * .035 * (v < .86 ? 1 : 0) * e;
    };
    const sandTex = near ? sandMap() : null;
    {
      const step = near ? (thin ? 8 : 4) : 20, xs = []; for (let x = X0; x <= X1; x += step) xs.push(x);
      const NA = near ? 38 : 9, NB = near ? 6 : 3, NR = NA + NB, P = [], C = [], UV = [], I = [], c = new T.Color(), dry = new T.Color(ctx.map ? (near ? '#fff4dc' : '#d6caaa') : '#c3b291'), damp = new T.Color('#9a8a6c'), wet = new T.Color('#5f5444'), deep = new T.Color('#3a342a'), edge = new T.Color(ctx.map ? '#bfb59b' : '#9c9079');
      xs.forEach(x => {
        const zw = walkZ(x) + 10, zc = coastZ(x), out = DEEP / FALL / NB + .4;
        for (let r = 0; r <= NR; r++) {
          const z = r <= NA ? zw + (zc + 24 - zw) * (r / NA) ** .9 : zc + 24 + (r - NA) * out, v = (z - zw) / (zc + 24 - zw);
          P.push(x, sandY(x, z), z); UV.push(x / 44, z / 44);
          if (v < .72) c.copy(dry).lerp(damp, Math.max(0, (v - .55) / .17) * .5); else if (v < .9) c.copy(dry).lerp(damp, .5).lerp(wet, (v - .72) / .18); else c.copy(wet).lerp(deep, Math.min(1, (v - .9) / .3));
          // the last stretch at either end takes the colour of the city's own beach, so the two meet without a seam
          const f = Math.min(1, Math.min(x - X0, X1 - x) / 160); if (f < 1 && v < 1.05) c.lerp(edge, (1 - f * f * (3 - 2 * f)) * (v < .9 ? 1 : .6));
          const n = .95 + .1 * Math.sin(x * .13 + z * .11) * f; C.push(c.r * n, c.g * n, c.b * n);
        }
      });
      for (let i = 0; i < xs.length - 1; i++) for (let r = 0; r < NR; r++) { const a = i * (NR + 1) + r, b = a + NR + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      const m = new T.Mesh(g, std('#ffffff', .96, 0, { map: sandTex, vertexColors: true })); m.receiveShadow = true; m.name = 'Coney Island beach'; G.add(m);
      // Either end: a wash of the city's own beach colour over the last stretch, thickening to the edge, so the
      // district's textured sand and the plain beach beyond it meet without a seam.
      if (near) {
        const P3 = [], C3 = [], I3 = [], ec = new T.Color(ctx.map ? '#c2b89f' : '#8f8672'); let cols = 0, prev = -9;
        xs.forEach((x, i) => {
          const e = endF(x); if (e >= 1) { prev = -9; return; }
          const zw = walkZ(x) + 10, zc = coastZ(x);
          for (let r = 0; r <= NA; r++) { const z = zw + (zc + 24 - zw) * (r / NA) ** .9, v = (z - zw) / (zc + 24 - zw); P3.push(x, sandY(x, z) + .02, z); C3.push(ec.r, ec.g, ec.b, (1 - e) * Math.min(1, Math.max(0, (1 - v) / .12))); }
          if (prev === i - 1) for (let r = 0; r < NA; r++) { const a = (cols - 1) * (NA + 1) + r, b2 = a + NA + 1; I3.push(a, a + 1, b2, b2, a + 1, b2 + 1); }
          prev = i; cols++;
        });
        const g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.Float32BufferAttribute(P3, 3)); g3.setAttribute('color', new T.Float32BufferAttribute(C3, 4)); g3.setIndex(I3); g3.computeVertexNormals();
        const m3 = new T.Mesh(g3, std('#ffffff', .98, 0, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m3.receiveShadow = true; m3.name = 'Coney Island beach ends'; G.add(m3);
      }
      // the glassy band the swash has just drained from, then the foam: swash sliding up and back, surf rolling in
      const P2 = [], C2 = [], I2 = [];
      xs.forEach(x => { const zc = coastZ(x); [[4, 0], [12, .55], [20, .8], [27, .85]].forEach(([o, a]) => { const z = zc + o; P2.push(x, sandY(x, z) + .012, z); C2.push(.24, .21, .17, a); }); });
      for (let i = 0; i < xs.length - 1; i++) for (let r = 0; r < 3; r++) { const a = i * 4 + r, b = a + 4; I2.push(a, a + 1, b, b, a + 1, b + 1); }
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(C2, 4)); g2.setIndex(I2); g2.computeVertexNormals();
      G.add(new T.Mesh(g2, std('#ffffff', .18, .1, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.5 })));
      const foamTex = foamMap();
      const strip = (w, op) => {
        const n = xs.length, P3 = new Float32Array(n * 2 * 3), U3 = [], I3 = []; for (let i = 0; i < n; i++) U3.push(xs[i] * .035, 1, xs[i] * .035, 0);
        for (let i = 0; i < n - 1; i++) { const a = i * 2; I3.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        const g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.BufferAttribute(P3, 3)); g3.setAttribute('uv', new T.Float32BufferAttribute(U3, 2)); g3.setIndex(I3);
        const o = new T.Mesh(g3, new T.MeshBasicMaterial({ map: foamTex, color: night ? '#dfe8ea' : '#f4f8f8', transparent: true, opacity: op, depthWrite: false, fog: true })); o.frustumCulled = false; G.add(o);
        return { o, set(off, y = null) { const p = g3.attributes.position.array; xs.forEach((x, i) => { const zc = coastZ(x) + off + 1.5 * Math.sin(x * .05 + off * .3), yy = y ?? sandY(x, zc) + .03; p.set([x, yy, zc, x, yy, zc + w], i * 6); }); g3.attributes.position.needsUpdate = true; } };
      };
      const swash = strip(5, .55), surf = (near ? [0, 1, 2, 3] : [0, 1]).map(() => strip(near ? 4 : 7, .5));
      const waves = t => {
        const sw = Math.sin(t * .62); swash.set(17 - 6 * sw); swash.o.material.opacity = .35 + .25 * Math.max(0, -sw);
        surf.forEach((f, j) => { const u = ((t / 9 + j / surf.length) % 1); f.set(80 - u * 54, sea + .08); f.o.material.opacity = Math.sin(u * pi) * .55; });
      };
      waves(2.6); if (near) ctx.up(waves);
    }
    // the rock groynes, at their surveyed lines, stepping out into the surf
    for (const gr of DATA.groynes.map(pts)) {
      A.ribbon(gr.map(([x, z]) => [x, Math.max(sandY(x, z), sea) + (near ? .12 : .5), z]), near ? 9 : 5, near ? '#3a3835' : '#45433f'); if (!near) continue;
      for (let s = 0; s < gr.length - 1; s++) {
        const [ax, az] = gr[s], [bx, bz] = gr[s + 1], n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 1.3));
        for (let i = 0; i < n; i++) for (const off of [-1.5, 0, 1.5]) {
          const u = i / n, x = ax + (bx - ax) * u + (R() - .5) * 1.4 + off * (bz - az) / Math.hypot(bx - ax, bz - az), z = az + (bz - az) * u + (R() - .5) * 1.4 - off * (bx - ax) / Math.hypot(bx - ax, bz - az);
          if (keep()) kn.stone(Mt.matte, R() < .5 ? '#3e3c38' : '#4b4842', x, Math.max(sandY(x, z), sea) + (off ? -.05 : .35) + R() * .3, z, 1 + R() * .9, R() * 6);
        }
      }
    }

    // Where the shared city's land runs out past the shoreline under the groynes (flat, at street level), the
    // district lays wet sand over it and heaps rock along its seaward edges, so no bare land shows in the surf.
    for (const r of (DATA.spits || []).map(pts)) {
      B.cap(r, lift + .11, '#7d6f59');
      if (!near) continue;
      for (let i = 0; i < r.length - 1; i++) {
        const [ax, az] = r[i], [bx, bz] = r[i + 1]; if (az < coastZ(ax) + 34 && bz < coastZ(bx) + 34) continue;
        const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5));
        for (let q = 0; q <= n; q++) { const u = q / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (z > coastZ(x) + 30 && keep()) kn.stone(Mt.matte, R() < .5 ? '#3e3c38' : '#4b4842', x + (R() - .5) * 1.6, lift + .15 + R() * .3, z + (R() - .5) * 1.6, 1.1 + R() * .9, R() * 6); }
      }
    }

    // ---- the Riegelmann Boardwalk: 24 m of timber deck on piles, 1.6 m over the street and a step above the sand
    const walk = WALK.filter(p => p[0] >= X0 && p[0] <= X1);
    const wn = walk.map((p, i) => { const a = walk[Math.max(0, i - 1)], b = walk[Math.min(walk.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
    const deckMat = std('#fff', .86, 0, { map: near ? deckMap() : null, vertexColors: true });
    {
      const D = poly(); let u = 0;
      for (let i = 0; i < walk.length - 1; i++) {
        const a = walk[i], b = walk[i + 1], na = wn[i], nb = wn[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u1 = u + L / 16;
        const al = [a[0] - na[0] * HALF, a[1] - na[1] * HALF], ar = [a[0] + na[0] * HALF, a[1] + na[1] * HALF], bl = [b[0] - nb[0] * HALF, b[1] - nb[1] * HALF], br = [b[0] + nb[0] * HALF, b[1] + nb[1] * HALF];
        D.quad([ar[0], DECK, ar[1]], [br[0], DECK, br[1]], [bl[0], DECK, bl[1]], [al[0], DECK, al[1]], near ? '#b3a58f' : '#8a7358', [[u, 0], [u1, 0], [u1, 1.5], [u, 1.5]]);
        A.quad([br[0], .2, br[1]], [br[0], DECK, br[1]], [ar[0], DECK, ar[1]], [ar[0], .2, ar[1]], '#5b4631');      // seaward fascia
        A.quad([al[0], 0, al[1]], [al[0], DECK, al[1]], [bl[0], DECK, bl[1]], [bl[0], 0, bl[1]], '#6a5a48');       // landward wall
        u = u1;
      }
      const m = D.mesh(deckMat, false); m.name = 'Riegelmann Boardwalk'; G.add(m);
    }
    // a point on the boardwalk: s metres along from its west end, off metres seaward of the centreline
    const along = [0]; for (let i = 1; i < walk.length; i++) along.push(along[i - 1] + Math.hypot(walk[i][0] - walk[i - 1][0], walk[i][1] - walk[i - 1][1]));
    const LEN = along[along.length - 1];
    const onWalk = (s, off) => { let i = 1; while (i < walk.length - 1 && along[i] < s) i++; const a = walk[i - 1], b = walk[i], u = (s - along[i - 1]) / (along[i] - along[i - 1]), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return { x: a[0] + dx * u - dz / L * off, z: a[1] + dz * u + dx / L * off, ry: Math.atan2(-dz, dx) }; };
    if (near) {
      const steel = '#98a2a6', stairs = []; for (let s = 46; s < LEN; s += 92) stairs.push(s);
      for (let s = 0; s < LEN; s += 2.5) {
        if (stairs.some(q => Math.abs(q - s - 1) < 3.6)) continue;
        const p = onWalk(s, HALF - .25), q = onWalk(Math.min(LEN, s + 2.5), HALF - .25);
        kn.box(Mt.metal, steel, p.x, DECK + .55, p.z, .07, 1.1, .07);
        for (const y of [.35, .72, 1.08]) kn.beam(Mt.metal, steel, [p.x, DECK + y, p.z], [q.x, DECK + y, q.z], .05);
      }
      for (let s = 2; s < LEN; s += 5) for (const off of [HALF - 1, 5, -4]) { const p = onWalk(s, off); kn.box(Mt.wood, '#3f3223', p.x, DECK / 2 - .1, p.z, .36, DECK, .36); }
      // stairs down to the sand
      for (const s of stairs) { const p = onWalk(s, HALF); kn.at(p.x, 0, p.z, p.ry, () => { for (let i = 0; i < 7; i++) kn.box(Mt.wood, '#75603f', 0, DECK - .09 - i * .17, .2 + i * .34, 6, .12, .36); for (const sx of [-3, 3]) { kn.beam(Mt.metal, steel, [sx, DECK + 1, 0], [sx, .5 + 1, 2.5], .05); kn.box(Mt.metal, steel, sx, DECK + .5, 0, .07, 1.1, .07); kn.box(Mt.metal, steel, sx, 1, 2.5, .07, 1.1, .07); } }); }
      // lamp standards down both edges: a tall post with twin pendant lanterns
      for (let s = 14, i = 0; s < LEN; s += 27, i++) {
        const p = onWalk(s, i % 2 ? HALF - 1.2 : -HALF + 1.2);
        kn.at(p.x, DECK, p.z, p.ry + pi / 2, () => { kn.cyl(Mt.metal, '#2a3134', 0, 3.7, 0, .09, 7.4); kn.cyl(Mt.metal, '#2a3134', 0, .4, 0, .16, .8); kn.box(Mt.metal, '#2a3134', 0, 7.3, 0, 2.3, .07, .07); for (const sx of [-1.1, 1.1]) { kn.box(Mt.metal, '#2a3134', sx, 7.1, 0, .05, .4, .05); kn.ball(Mt.lit, night ? '#fff1d2' : '#e9e6dc', sx, 6.85, 0, .24, .3, .24); } });
        lamps.push([p.x, DECK + 6.9, p.z, 3.4]);
      }
      // benches where they are surveyed (facing the sea), litter barrels between
      for (const [x, z] of pts(DATA.benches)) {
        if (Math.abs(z - walkZ(x)) > HALF - .5) continue;
        const ry = Math.atan2(-(walkZ(x + 1) - walkZ(x - 1)), 2);
        kn.at(x, DECK, z, ry, () => { kn.box(Mt.wood, '#6b5236', 0, .45, 0, 1.9, .07, .5); kn.box(Mt.wood, '#6b5236', 0, .78, -.26, 1.9, .42, .06, -.15); for (const sx of [-.8, .8]) kn.box(Mt.metal, '#2c3134', sx, .22, 0, .06, .44, .46); });
      }
      for (let s = 30; s < LEN; s += 54) { const p = onWalk(s, HALF - 1.4); kn.cyl(Mt.paint, '#2f5a3c', p.x, DECK + .45, p.z, .3, .9); }
      // on the sand: lifeguard chairs at the water's edge side, wire litter baskets in a line
      for (let x = X0 + 60; x < X1; x += 95) {
        const z = walkZ(x) + 12 + .62 * (coastZ(x) - walkZ(x) - 12), y = sandY(x, z);
        kn.at(x, y, z, 0, () => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) kn.box(Mt.wood, '#e8e2d6', sx * .8, 1.4, sz * .7, .14, 2.8, .14, sz * .12, 0, -sx * .1); kn.box(Mt.wood, '#e8e2d6', 0, 2.9, 0, 1.5, .1, 1.2); kn.box(Mt.wood, '#d9622b', 0, 3.5, -.55, 1.5, 1.1, .1); for (const sx of [-.7, .7]) kn.box(Mt.wood, '#e8e2d6', sx, 3.3, 0, .1, .7, 1.1); });
      }
      for (let x = X0 + 20; x < X1; x += 30) { const z = walkZ(x) + 26 + 4 * Math.sin(x); kn.cyl(Mt.paint, x % 60 ? '#3d6248' : '#c86a2e', x, sandY(x, z) + .45, z, .32, .9); }
    }
    // ramps up from the streets that end at the boardwalk
    for (const x of [-520, -350, -172, -86, 6, 111, 258, 372, 520]) {
      const p0 = [x, walkZ(x) - HALF], w = 7;
      A.quad([x - w, DECK, p0[1]], [x + w, DECK, p0[1]], [x + w, 0, p0[1] - 19], [x - w, 0, p0[1] - 19], '#77654c');
      for (const sx of [-w, w]) A.tri([x + sx, DECK, p0[1]], sx < 0 ? [x + sx, 0, p0[1]] : [x + sx, 0, p0[1] - 19], sx < 0 ? [x + sx, 0, p0[1] - 19] : [x + sx, 0, p0[1]], '#6a5a48');
    }

    // ---- Steeplechase Pier (rebuilt with its T head in 2013): level with the boardwalk, 300 m out over the surf
    const pier = pts(DATA.pier);
    {
      A.walls(pier, DECK - .35, DECK + .02, '#5b4631'); B.cap(pier, DECK + .02, '#7d6850');
      const stem = [[-252.7, 157.4], [-206.1, 427.4], [-196.3, 489]];
      anchors.pierEnd = [-196, DECK, 489]; anchors.pierRoot = [-253, DECK, 157];
      if (near) {
        for (let i = 0; i < pier.length; i++) {
          const a = pier[i], b = pier[(i + 1) % pier.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.5 || (a[1] < 162 && b[1] < 162)) continue;
          for (const y of [.4, .75, 1.1]) kn.beam(Mt.metal, '#98a2a6', [a[0], DECK + y, a[1]], [b[0], DECK + y, b[1]], .05);
          for (let s = 0; s < L; s += 2.6) kn.box(Mt.metal, '#98a2a6', a[0] + (b[0] - a[0]) * s / L, DECK + .55, a[1] + (b[1] - a[1]) * s / L, .07, 1.1, .07);
        }
        for (let z = 165; z < 495; z += 6.5) for (let x = -262; x < -168; x += 4.4) if (pip(x, z, pier)) kn.box(Mt.wood, '#3a2e22', x, (DECK + sea - 1.5) / 2, z, .4, DECK - sea + 1.5, .4);
        for (let s = 0; s < 2; s++) { const [a, b] = [stem[s], stem[s + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 12; d < L; d += 30) for (const off of [-4.3, 4.3]) { const x = a[0] + (b[0] - a[0]) * d / L + off * (b[1] - a[1]) / L, z = a[1] + (b[1] - a[1]) * d / L - off * (b[0] - a[0]) / L; kn.cyl(Mt.metal, '#2a3134', x, DECK + 2.6, z, .08, 5.2); kn.ball(Mt.lit, night ? '#fff1d2' : '#e9e6dc', x, DECK + 5.3, z, .3); lamps.push([x, DECK + 5.3, z, 3]); } }
      }
    }

    // ---- the paved ground of the amusement blocks, between Surf Avenue and the boardwalk
    {
      const ring = []; for (let x = -350; x <= 385; x += 35) ring.push([x, surfZ(x) + 12]);
      for (let x = 385; x >= -350; x -= 35) ring.push([x, walkZ(x) - HALF]);
      B.cap(ring, padY, '#56534f');
      for (const g of DATA.gardens.map(pts)) { A.walls(g, 0, .45, '#8d8778'); B.cap(g, .45, '#48653a'); }
    }

    // ---- the Parachute Jump (1939): open steel tower, 76 m to the twelve-armed canopy frame, 80 m to the tip
    function parachuteJump(x, z) {
      const red = '#b8352a', legs = [], g = new T.Group(); g.position.set(x, 0, z); G.add(g);
      const kk = kit(), kb = near ? kk : kit();
      for (let i = 0; i < 6; i++) { const a = i / 6 * pi * 2; legs.push([V(Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5), V(Math.cos(a) * 2.4, 62, Math.sin(a) * 2.4)]); }
      legs.forEach(([a, b]) => kk.beam(Mt.paint, red, a.toArray(), b.toArray(), .46));
      const dy = near ? 5.2 : 10.4;
      for (let y = 0; y < 62; y += dy) {
        const u0 = y / 62, u1 = Math.min(1, (y + dy) / 62);
        for (let i = 0; i < 6; i++) {
          const a0 = legs[i][0].clone().lerp(legs[i][1], u0), b0 = legs[(i + 1) % 6][0].clone().lerp(legs[(i + 1) % 6][1], u0), a1 = legs[i][0].clone().lerp(legs[i][1], u1), b1 = legs[(i + 1) % 6][0].clone().lerp(legs[(i + 1) % 6][1], u1);
          kk.beam(Mt.paint, red, a0.toArray(), b0.toArray(), .18); kk.beam(Mt.paint, red, a0.toArray(), b1.toArray(), .12); if (near) kk.beam(Mt.paint, red, b0.toArray(), a1.toArray(), .12);
        }
      }
      kk.beam(Mt.paint, red, [0, 0, 0], [0, 80, 0], .8);
      const ringM = std(red, .5, .12);
      const ring = new T.Mesh(new T.TorusGeometry(15.2, .3, 5, near ? 48 : 20), ringM); ring.rotation.x = pi / 2; ring.position.y = 64; g.add(ring);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * pi * 2, c = Math.cos(a), s = Math.sin(a);
        kk.beam(Mt.paint, red, [0, 76, 0], [c * 15.2, 66, s * 15.2], .26); kk.beam(Mt.paint, red, [c * 2.4, 62, s * 2.4], [c * 15.2, 64, s * 15.2], .18); kk.beam(Mt.paint, red, [c * 15.2, 66, s * 15.2], [c * 15.2, 64, s * 15.2], .16);
        if (near) { kk.beam(Mt.paint, red, [c * 15.2, 64, s * 15.2], [c * 15.2, 57, s * 15.2], .06); kk.beam(Mt.paint, red, [c * 8, 70.7, s * 8], [c * 8, 63.2, s * 8], .1); }
      }
      // the round base pavilion
      kb.cyl(Mt.paint, '#d9d1c2', 0, 1.6, 0, 9.4, 3.2, 0, 0, 0, disc); kb.cyl(Mt.paint, '#7a2a24', 0, 3.35, 0, 9.9, .3, 0, 0, 0, disc);
      kk.finish(g, near);
      if (night && near) {   // the LED show (since 2006): colours washing slowly up the frame
        const pp = [];
        for (let i = 0; i < 12; i++) { const a = i / 12 * pi * 2; for (let u = 0; u <= 1; u += .1) pp.push(V(Math.cos(a) * 15.2 * u, 76 - 10 * u, Math.sin(a) * 15.2 * u)); }
        for (let i = 0; i < 96; i++) { const a = i / 96 * pi * 2; pp.push(V(Math.cos(a) * 15.2, 64, Math.sin(a) * 15.2)); }
        for (const [a, b] of legs) for (let u = 0; u <= 1; u += .04) pp.push(a.clone().lerp(b, u));
        const geo = new T.BufferGeometry(), pos = new Float32Array(pp.length * 3), col = new Float32Array(pp.length * 3); pp.forEach((q, i) => pos.set([q.x, q.y, q.z], i * 3));
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
        const o = new T.Points(geo, new T.PointsMaterial({ map: K.glowTex, size: 1.6, vertexColors: true, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false })); o.frustumCulled = false; g.add(o);
        const c = new T.Color(); ctx.up(t => { pp.forEach((q, i) => { c.setHSL(((q.y / 80) * .5 + t * .03) % 1, .85, .6); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }); geo.attributes.color.needsUpdate = true; });
      }
      anchors.jump = [x, 80, z]; labels.push(['Parachute Jump', x, 86, z]);
    }

    // ---- Deno's Wonder Wheel (1920): 45.7 m, 24 cars; the 16 red and blue ones roll on curved rails inside the rim
    function wonderWheel(x, z) {
      const g = new T.Group(); g.position.set(x, 0, z); G.add(g);
      const HUB = 24.4, RO = 20.6, RI = 12.2, wheel = new T.Group(); wheel.position.y = HUB; g.add(wheel);
      const wk = kit(), white = '#e6e0d2', green = '#2f6f52', rimM = std(white, .6, .1), seg = near ? 96 : 32;
      for (const zz of [-1.7, 1.7]) { const t = new T.Mesh(new T.TorusGeometry(RO, .28, 5, seg), rimM); t.position.z = zz; wheel.add(t); const t2 = new T.Mesh(new T.TorusGeometry(RI, .2, 5, seg), rimM); t2.position.z = zz; wheel.add(t2); }
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * pi * 2, c = Math.cos(a), s = Math.sin(a);
        for (const zz of [-1.7, 1.7]) { wk.beam(Mt.paint, white, [0, 0, zz * .5], [c * RO, s * RO, zz], .2); if (near) { wk.beam(Mt.paint, white, [c * RI, s * RI, zz], [Math.cos(a + .39) * RO, Math.sin(a + .39) * RO, zz], .12); wk.beam(Mt.paint, white, [Math.cos(a + .39) * RI, Math.sin(a + .39) * RI, zz], [c * RO, s * RO, zz], .12); } }
        if (near) { wk.beam(Mt.paint, white, [c * RO, s * RO, -1.7], [c * RO, s * RO, 1.7], .16); wk.beam(Mt.paint, white, [c * RI, s * RI, -1.7], [c * RI, s * RI, 1.7], .14); }
      }
      wk.cyl(Mt.metal, '#6a6e72', 0, 0, 0, 1.2, 4.6, pi / 2, 0, 0);
      wk.finish(wheel, near);
      const lk = kit();
      for (const s of [-1, 1]) for (const zz of [-1, 1]) { lk.beam(Mt.paint, green, [s * 13, 0, zz * 6.2], [0, HUB, zz * 2.5], .6); if (near) lk.beam(Mt.paint, green, [s * 6.5, HUB / 2, zz * 4.35], [-s * 3, HUB * .78, zz * 3.3], .3); }
      for (const s of [-1, 1]) lk.beam(Mt.paint, green, [s * 13, .3, -6.2], [s * 13, .3, 6.2], .5);
      // loading platform and the fascia under the wheel
      lk.box(Mt.paint, '#c5352f', 0, 1.3, 7.4, 26, 2.6, 2.4); lk.box(Mt.paint, '#efe7d4', 0, 2.75, 7.4, 26.6, .3, 3);
      lk.finish(g, near);
      plane(13, 2, sign('WONDER WHEEL', '#fff3c8', '#1d4f8a', { bulbs: 1 }), x, HUB, z + 2.6, 0);
      plane(13, 2, sign('WONDER WHEEL', '#fff3c8', '#1d4f8a', { bulbs: 1 }), x, HUB, z - 2.6, pi);
      plane(20, 1.7, sign("THRILLS · WONDER WHEEL PARK · KIDDIE RIDES", '#ffe9a8', '#c5352f', { bulbs: 1 }), x, 3.8, z + 8.65, 0);
      const cars = [];
      for (let i = 0; i < 24; i++) {
        const fixed = i % 3 === 0, ck = kit(), c = new T.Group(), col = fixed ? '#ece7da' : i % 2 ? '#c8262b' : '#1f5fae';
        ck.box(Mt.paint, col, 0, -1.9, 0, 2.3, 2.2, 3); ck.box(Mt.paint, '#f0eadc', 0, -.7, 0, 2.5, .22, 3.2); ck.box(Mt.metal, '#3a3d40', 0, -.3, 0, .1, .7, .1);
        if (near) { ck.box(Mt.lit, night ? '#ffe9b0' : '#2b3238', 0, -1.6, 1.51, 1.7, .9, .03); ck.box(Mt.lit, night ? '#ffe9b0' : '#2b3238', 0, -1.6, -1.51, 1.7, .9, .03); }
        ck.finish(c, false); g.add(c); cars.push([c, !fixed]);
      }
      const turn = t => {
        wheel.rotation.z = t * .045;
        cars.forEach(([c, slide], i) => { const a = i / 24 * pi * 2 + t * .045, r = slide ? (RO + RI) / 2 - .6 + 3.6 * Math.sin(a - .4) : RO; c.position.set(Math.cos(a) * r, HUB + Math.sin(a) * r, 0); });
      };
      turn(0); if (near) ctx.up(turn);
      if (night && near) {
        const pp = []; for (let i = 0; i < 180; i++) { const a = i / 180 * pi * 2; pp.push(Math.cos(a) * RO, Math.sin(a) * RO, 1.95); } for (let i = 0; i < 100; i++) { const a = i / 100 * pi * 2; pp.push(Math.cos(a) * RI, Math.sin(a) * RI, 1.95); }
        for (let i = 0; i < 16; i++) { const a = i / 16 * pi * 2; for (let u = .12; u < 1; u += .07) pp.push(Math.cos(a) * RO * u, Math.sin(a) * RO * u, 1.9); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
        const o = new T.Points(geo, new T.PointsMaterial({ map: K.glowTex, size: 1.15, color: '#ffd690', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); o.frustumCulled = false; wheel.add(o);
      }
      anchors.wheel = [x, HUB, z]; labels.push(['Wonder Wheel', x, 52, z]);
    }

    // ---- coasters: a track along its surveyed plan with heights by eye
    // path: [[x, y, z]]. o: { col, sup, gauge, r, wood, closed, chase }
    function coaster(path, o = {}) {
      const g = new T.Group(); G.add(g);
      const curve = new T.CatmullRomCurve3(path.map(p => V(...p)), o.closed !== false, 'centripetal'), L = curve.getLength();
      const n = Math.max(24, Math.round(L / (near ? 1.6 : 5))), gauge = o.gauge ?? .6, railM = std(o.col || '#d8452a', .45, .3), tmp = V(), tan = V(), side = V();
      const frames = [];
      for (let i = 0; i <= n; i++) { curve.getPointAt(Math.min(1, i / n), tmp); curve.getTangentAt(Math.min(1, i / n), tan); side.set(-tan.z, 0, tan.x); if (side.lengthSq() < .01) side.copy(frames.length ? frames[frames.length - 1].s : V(1, 0, 0)); side.normalize(); frames.push({ p: tmp.clone(), s: side.clone(), t: tan.clone() }); }
      if (near) for (const off of [-gauge, gauge]) g.add(tube(new T.CatmullRomCurve3(frames.map(f => f.p.clone().addScaledVector(f.s, off)), false), n, o.r || .11, railM, false, 4));
      if (!o.wood) g.add(tube(curve, n, near ? (o.spine || .22) : .5, near ? std(o.spineCol || o.col || '#9a9ea2', .45, .4) : railM, o.closed !== false, near ? 6 : 4));
      const kk = kit(), every = Math.max(1, Math.round((o.span || 9) / (L / n)));
      if (o.wood) {
        // timber bents every three metres, ledgers and cross braces between, a walkway and handrail beside the rails
        const w = '#e9e4d8', step = Math.max(1, Math.round(3 / (L / n))), lev = 3.3;
        let prev = null;
        for (let i = 0; i < n; i += step) {
          const f = frames[i], top = f.p.y - .3; if (top < .6) { prev = null; continue; }
          const a = f.p.clone().addScaledVector(f.s, -1.7), b = f.p.clone().addScaledVector(f.s, 1.7);
          kk.box(Mt.wood, w, a.x, top / 2, a.z, .26, top, .26); kk.box(Mt.wood, w, b.x, top / 2, b.z, .26, top, .26);
          kk.beam(Mt.wood, w, [a.x, top, a.z], [b.x, top, b.z], .24);
          if (near) for (let y = lev; y < top - 1; y += lev) { kk.beam(Mt.wood, w, [a.x, y, a.z], [b.x, y, b.z], .14); if (prev) for (const [q, q0] of [[a, prev.a], [b, prev.b]]) { kk.beam(Mt.wood, w, [q0.x, y - lev, q0.z], [q.x, Math.min(y, prev.top), q.z], .11); kk.beam(Mt.wood, w, [q0.x, y, q0.z], [q.x, y, q.z], .12); } }
          if (prev) { kk.beam(Mt.wood, w, [prev.a.x, prev.top, prev.a.z], [a.x, top, a.z], .2); kk.beam(Mt.wood, w, [prev.b.x, prev.top, prev.b.z], [b.x, top, b.z], .2); if (near) kk.beam(Mt.paint, '#b8262a', [prev.b.x, prev.top + 1.1, prev.b.z], [b.x, top + 1.1, b.z], .09); }
          prev = { a, b, top };
        }
        if (near) { const ties = poly(); ties.ribbon(frames.map(f => [f.p.x, f.p.y - .12, f.p.z]), 1.5, '#4a3628'); g.add(ties.mesh(Mt.wood.clone(), true)); g.children[g.children.length - 1].material.vertexColors = true; g.children[g.children.length - 1].material.side = T.DoubleSide; }
        else g.add(tube(curve, n, .7, std('#d9d3c6', .8), true, 4));
      } else {
        for (let i = 0; i < n; i += every) { const f = frames[i]; if (f.p.y < 1.4 || Math.abs(f.t.y) > .85) continue; kk.cyl(Mt.paint, o.sup || '#e8e8e4', f.p.x + f.s.x * (o.lean || 0), f.p.y / 2 - .1, f.p.z + f.s.z * (o.lean || 0), o.col_r || .28, f.p.y - .2, 0, 0, 0, drum6); }
        if (near) for (let i = 0; i < n; i += 2) { const f = frames[i]; kk.beam(Mt.metal, o.col || '#d8452a', f.p.clone().addScaledVector(f.s, -gauge).toArray(), f.p.clone().addScaledVector(f.s, gauge).toArray(), .07); }
      }
      kk.finish(g, near);
      if (night && near && o.chase) for (let i = 0; i < n; i += o.chase) { const f = frames[i]; bulbs.push([f.p.x + f.s.x * 1.8, f.p.y + .9, f.p.z + f.s.z * 1.8, o.chaseCol || '#ffe2a8', .95]); }
      return { g, curve, frames };
    }
    // heights along a plan: keys [[u, y]] by fraction of plan length, smoothed
    function lifted(plan, keys, closed = true) {
      const acc = [0]; for (let i = 1; i < plan.length; i++) acc.push(acc[i - 1] + Math.hypot(plan[i][0] - plan[i - 1][0], plan[i][1] - plan[i - 1][1]));
      const tot = acc[acc.length - 1] + (closed ? Math.hypot(plan[0][0] - plan[plan.length - 1][0], plan[0][1] - plan[plan.length - 1][1]) : 0);
      const y = u => { if (u <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const [a, A] = keys[i - 1], [b, Bv] = keys[i], t = (u - a) / (b - a), s = t * t * (3 - 2 * t); return A + (Bv - A) * s; } return keys[keys.length - 1][1]; };
      // resample evenly so the hills are carried by enough points
      const out = [], N = Math.max(plan.length, Math.round(tot / 4));
      const ring = closed ? plan.concat([plan[0]]) : plan, racc = closed ? acc.concat([tot]) : acc;
      for (let i = 0; i < N; i++) { const s = tot * i / (closed ? N : N - 1); let j = 1; while (j < ring.length - 1 && racc[j] < s) j++; const t = (s - racc[j - 1]) / Math.max(1e-6, racc[j] - racc[j - 1]); out.push([ring[j - 1][0] + (ring[j][0] - ring[j - 1][0]) * t, y(s / tot), ring[j - 1][1] + (ring[j][1] - ring[j - 1][1]) * t]); }
      return out;
    }
    const trackOf = (name, min = 0) => DATA.tracks.filter(t => t[0] === name && t[2].length / 2 >= min).map(t => pts(t[2]));

    // The Cyclone (1927): out-and-back timber twister, six turnarounds and twelve drops in 800 m, the lift 26 m.
    function cyclone() {
      const w = trackOf('Coney Island Cyclone', 20); if (w.length < 2) return;
      const plan = w[0].slice(0, -1).concat(w[1].slice(0, -1));
      // from the station on the West 10th Street side: the chain lift north to Surf Avenue, then hills losing height
      const keys = [[0, 3], [.03, 3], [.115, 26], [.14, 26], [.2, 3.2], [.255, 21.5], [.285, 21], [.33, 4], [.385, 18.5], [.42, 18], [.465, 5], [.52, 15.5], [.55, 15], [.6, 4.5], [.65, 12.5], [.69, 12], [.735, 5.5], [.78, 10], [.815, 6], [.86, 8.5], [.9, 5.5], [.94, 5], [1, 3]];
      const c = coaster(lifted(plan, keys), { wood: true, col: '#8a8f93', gauge: .55, chase: 2 });
      const top = c.frames.reduce((a, f) => f.p.y > a.p.y ? f : a, c.frames[0]);
      const sm = sign('CYCLONE', '#c8262b', '#f3eee2', { h: 128, glow: 1 });
      plane(24, 4.6, sm, top.p.x, top.p.y + 4.2, top.p.z, 0, true);
      k.box(Mt.paint, '#e9e4d8', top.p.x - 10, top.p.y + 1.2, top.p.z, .3, 2.4, .3); k.box(Mt.paint, '#e9e4d8', top.p.x + 10, top.p.y + 1.2, top.p.z, .3, 2.4, .3);
      anchors.cyclone = [top.p.x, top.p.y, top.p.z]; labels.push(['Cyclone', top.p.x, top.p.y + 10, top.p.z]);
    }
    // The Thunderbolt (2014): steel, orange track on white columns. A 35 m vertical lift beside the station at the
    // boardwalk end, a vertical drop, a 30 m loop, a zero-g roll, the overbanked turnaround at Surf Avenue, hills home.
    function thunderbolt() {
      const by = n => DATA.tracks.filter(t => t[0] === '' && t[1] === n).map(t => pts(t[2]))[0];
      const w3 = by(3), w4 = by(4), w1 = by(1), w2 = by(2); if (!w3 || !w4 || !w1 || !w2) return;
      // direction of travel: station (north along the east rail), lift, out north along w3, back south along w2, w1, w4
      const st = w4.slice().reverse();                              // ... -> hairpin at the boardwalk -> station -> lift kink
      const kink = st.findIndex(p => near2(p, -100.8, 36.9, 1.5));
      const home = st.slice(0, kink > 0 ? kink : st.length - 4), outb = w3.slice().reverse(), back = w2.slice().reverse().concat(w1.slice().reverse());
      const P = [];
      const run = (plan, keys) => lifted(plan, keys, false).forEach(p => P.push(p));
      run(back.concat(home), [[0, 16], [.1, 6], [.2, 11], [.3, 4], [.4, 9], [.5, 3.5], [.62, 6], [.72, 3], [.86, 2.6], [1, 2.6]]);
      // the lift: straight up, over the top, straight down
      const L0 = P[P.length - 1], lx = -99.4, lz = 41;
      P.push([L0[0] - .6, 2.6, L0[2] - 6], [lx + 1.3, 5, lz + 1.5], [lx + .4, 20, lz + .9], [lx + .2, 32, lz + .4], [lx, 35.2, lz - 1.2], [lx - .1, 33, lz - 3.4], [lx - .2, 18, lz - 4.6], [lx - .4, 6, lz - 6.5], [lx - .8, 2.2, lz - 12]);
      // the loop, in the vertical plane of the run north
      const lp = outb.find(p => p[1] < 12) || outb[3], lq = outb.find(p => p[1] < -12) || outb[6], dx = lq[0] - lp[0], dz = lq[1] - lp[1], dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl, cx = (lp[0] + lq[0]) / 2, cz = (lp[1] + lq[1]) / 2;
      for (let i = 1; i < 16; i++) { const a = -pi / 2 + i / 16 * pi * 2, r = 13.5, off = -1.2 + 2.4 * i / 16; P.push([cx + ux * Math.cos(a) * r * .82 - uz * off, 16 + Math.sin(a) * r, cz + uz * Math.cos(a) * r * .82 + ux * off]); }
      const rest = outb.filter(p => (p[0] - cx) * ux + (p[1] - cz) * uz > 16);
      run(rest, [[0, 2.5], [.12, 22], [.2, 24], [.3, 8], [.42, 13], [.55, 5], [.7, 12], [.84, 19], [.93, 20], [1, 17]]);
      const c = coaster(P, { col: '#e8672a', sup: '#ecebe6', spineCol: '#e8672a', span: 10, gauge: .5 });
      // the lift tower and the station canopy
      k.box(Mt.paint, '#ecebe6', lx + 1.6, 17.5, lz - 1.6, .9, 35, .9); k.box(Mt.paint, '#ecebe6', lx - 1.6, 17.5, lz - 1.6, .9, 35, .9);
      if (near) for (let y = 4; y < 34; y += 5) { k.beam(Mt.paint, '#ecebe6', [lx + 1.6, y, lz - 1.6], [lx - 1.6, y + 5, lz - 1.6], .25); k.beam(Mt.paint, '#ecebe6', [lx - 1.6, y, lz - 1.6], [lx + 1.6, y, lz - 1.6], .25); }
      plane(11, 2, sign('THUNDERBOLT', '#fff', '#e8672a', { glow: 1 }), -92, 6.4, 103.6, 0);
      anchors.thunderbolt = [lx, 35, lz]; labels.push(['Thunderbolt', lx, 41, lz]);
      return c;
    }
    // The smaller tracks, each at its surveyed plan.
    const SMALL = {
      'Steeplechase': { keys: [[0, 2], [.2, 7], [.4, 3], [.6, 6], [.8, 2.5], [1, 2]], col: '#c7372f', sup: '#f0d24a', from: 2011 },
      "Soarin' Eagle": { keys: [[0, 3], [.25, 16], [.45, 9], [.6, 13], [.8, 5], [1, 3]], col: '#d9c22e', sup: '#c7372f', from: 2011, span: 6 },
      'The Tickler': { keys: [[0, 3], [.2, 9.5], [.5, 8.5], [.75, 5], [1, 3]], col: '#7a3fa0', sup: '#f0d24a', from: 2010, span: 5 },
      'Circus Coaster': { keys: [[0, 1.5], [.3, 4], [.6, 2], [1, 1.5]], col: '#d1392f', sup: '#2f6fb3', from: 2010, span: 5 },
      'Sea Serpent': { keys: [[0, 1.5], [.25, 5.5], [.5, 2.5], [.75, 4.5], [1, 1.5]], col: '#2f8f55', sup: '#e8e8e4', span: 6 },
      'The Phoenix': { keys: [[0, 4], [.2, 20], [.45, 9], [.7, 14], [1, 4]], col: '#e8872a', sup: '#ecebe6', from: 2021, span: 7 },
      "Tony's Express": { keys: [[0, 2], [.3, 9], [.6, 4], [.8, 7], [1, 2]], col: '#2f6fb3', sup: '#e8e8e4', from: 2022, span: 6 },
      'Super Flume': { keys: [[0, 1], [.35, 12], [.5, 12], [.62, 1.2], [1, 1]], col: '#2c8aa6', sup: '#d8d4c8', from: 2022, span: 6, r: .5, gauge: .8 },
    };

    // ---- flat rides, each a recognisable type at its surveyed spot
    const pal = ['#d1392f', '#f0c53a', '#2f6fb3', '#2f8f55', '#e8872a', '#7a3fa0', '#e25a9a', '#27a3a3'];
    function rideGroup(x, z, y = 0) { const g = new T.Group(); g.position.set(x, y, z); G.add(g); return g; }
    const RIDES = {
      // a round canopy over a turning platform: carousels, kiddie rides, tea cups
      canopy(x, z, o) {
        const r = o.r || 4.2, c1 = pal[o.i % 8], c2 = pal[(o.i + 3) % 8], g = rideGroup(x, z), kk = kit();
        kk.cyl(Mt.paint, '#8d8778', 0, .15, 0, r + .6, .3, 0, 0, 0, disc); kk.cyl(Mt.metal, '#d8d2c4', 0, 2.2, 0, .22, 4);
        kk.tip(Mt.paint, c1, 0, 4.6, 0, r + .4, 1.6); kk.cyl(Mt.paint, c2, 0, 3.7, 0, r + .45, .5, 0, 0, 0, disc); kk.ball(Mt.paint, '#f0c53a', 0, 5.5, 0, .3);
        const spin = new T.Group(); g.add(spin); const sk = kit();
        for (let i = 0; i < 8; i++) { const a = i / 8 * pi * 2; sk.box(Mt.paint, pal[(i + o.i) % 8], Math.cos(a) * r * .72, .95, Math.sin(a) * r * .72, 1.5, .8, .9, 0, -a, 0); sk.cyl(Mt.metal, '#d8d2c4', Math.cos(a) * r * .72, 2.3, Math.sin(a) * r * .72, .04, 2.6); }
        sk.finish(spin, false); kk.finish(g, true);
        ctx.up(t => { spin.rotation.y = t * (.3 + (o.i % 3) * .12); });
        if (night) for (let i = 0; i < 14; i++) { const a = i / 14 * pi * 2; bulbs.push([x + Math.cos(a) * (r + .45), 3.6, z + Math.sin(a) * (r + .45), '#ffe2a8', .7]); }
      },
      // a swinging ship between two A-frames
      ship(x, z, o) {
        const g = rideGroup(x, z), kk = kit(), c = pal[o.i % 8]; g.rotation.y = o.i * 1.1;
        for (const s of [-1, 1]) { kk.beam(Mt.paint, '#ecebe6', [-4.5, 0, s * 2.2], [0, 10.5, s * 1.3], .35); kk.beam(Mt.paint, '#ecebe6', [4.5, 0, s * 2.2], [0, 10.5, s * 1.3], .35); }
        kk.cyl(Mt.metal, '#6a6e72', 0, 10.5, 0, .3, 3.2, pi / 2, 0, 0); kk.finish(g, true);
        const arm = new T.Group(); arm.position.y = 10.5; g.add(arm); const ak = kit();
        ak.beam(Mt.paint, '#ecebe6', [0, 0, 0], [-3, -7.5, 0], .22); ak.beam(Mt.paint, '#ecebe6', [0, 0, 0], [3, -7.5, 0], .22);
        ak.box(Mt.paint, c, 0, -8.2, 0, 10, 1.3, 2.2); ak.box(Mt.paint, c, -5.6, -7.4, 0, 2, 1.1, 1.6, 0, 0, -.6); ak.box(Mt.paint, c, 5.6, -7.4, 0, 2, 1.1, 1.6, 0, 0, .6); ak.box(Mt.paint, '#f0c53a', 0, -7.5, 0, 9.6, .12, 2.3);
        ak.finish(arm, true);
        ctx.up(t => { arm.rotation.z = 1.05 * Math.sin(t * .9 + o.i); });
        if (night) for (const s of [-1, 1]) for (let u = .1; u <= 1; u += .15) bulbs.push([x + Math.cos(g.rotation.y) * s * 4.5 * (1 - u), 10.5 * u, z - Math.sin(g.rotation.y) * s * 4.5 * (1 - u), '#fff0c0', .8]);
      },
      // a swing tower: the crown climbs the mast turning, chairs flying out on chains
      swing(x, z, o) {
        const H = o.h || 30, g = rideGroup(x, z), kk = kit();
        kk.cyl(Mt.paint, '#e9e6de', 0, H / 2, 0, .9, H); kk.cyl(Mt.paint, '#c5352f', 0, 1, 0, 3.2, 2, 0, 0, 0, disc); kk.ball(Mt.paint, '#f0c53a', 0, H + .8, 0, 1.2);
        if (near) for (let y = 4; y < H; y += 4) kk.cyl(Mt.paint, y % 8 ? '#2f6fb3' : '#c5352f', 0, y, 0, .95, .5);
        kk.finish(g, true);
        const top = new T.Group(); g.add(top); const tk = kit(), r = Math.min(7, H * .22);
        tk.cyl(Mt.paint, '#c5352f', 0, 0, 0, r, .7, 0, 0, 0, disc); tk.tip(Mt.paint, '#f0c53a', 0, 1.2, 0, r * .9, 1.8);
        const n = near ? 12 : 6; for (let i = 0; i < n; i++) { const a = i / n * pi * 2, c = Math.cos(a), s = Math.sin(a); tk.beam(Mt.metal, '#b8bcc0', [c * r, -.3, s * r], [c * (r + 3.2), -5.2, s * (r + 3.2)], .04); tk.box(Mt.paint, pal[i % 8], c * (r + 3.3), -5.5, s * (r + 3.3), .7, .7, .7); }
        tk.finish(top, near);
        const move = t => { top.position.y = H * (.62 + .3 * Math.sin(t * .25 + o.i)); top.rotation.y = t * .8; };
        move(0); if (near) ctx.up(move);
        if (night) for (let y = 3; y < H; y += 1.5) bulbs.push([x + .95, y, z, y % 3 ? '#9fd0ff' : '#ffd690', .9]);
      },
      // a drop tower: a ring of seats falling down a lattice mast
      drop(x, z, o) {
        const H = o.h || 40, g = rideGroup(x, z), kk = kit(), w = H > 20 ? 1.3 : .7, c = H > 20 ? '#e9e6de' : pal[o.i % 8];
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) kk.box(Mt.paint, c, sx * w, H / 2, sz * w, .3, H, .3);
        if (near) for (let y = 0; y < H; y += 3) { kk.beam(Mt.paint, c, [w, y, w], [-w, y + 3, w], .14); kk.beam(Mt.paint, c, [w, y, -w], [-w, y + 3, -w], .14); kk.beam(Mt.paint, c, [w, y, w], [w, y + 3, -w], .14); kk.beam(Mt.paint, c, [-w, y, w], [-w, y + 3, -w], .14); }
        kk.cyl(Mt.paint, '#2f6fb3', 0, .8, 0, w * 3, 1.6, 0, 0, 0, disc); kk.ball(Mt.paint, '#c5352f', 0, H + .8, 0, w);
        kk.finish(g, true);
        const car = new T.Group(); g.add(car); const ck = kit(); ck.cyl(Mt.paint, '#c5352f', 0, 0, 0, w * 2.4, 1.1, 0, 0, 0, disc); ck.cyl(Mt.paint, '#f0c53a', 0, .7, 0, w * 2.6, .2, 0, 0, 0, disc); ck.finish(car, near);
        const move = t => { const u = (t * .07 + o.i * .37) % 1; car.position.y = 2.5 + (H - 6) * (u < .7 ? u / .7 : Math.max(0, 1 - ((u - .7) / .08) ** 2)); };
        move(3); if (near) ctx.up(move);
        if (night) for (let y = 2; y < H; y += 1.6) bulbs.push([x + w + .2, y, z + w + .2, y % 3.2 > 1.6 ? '#ff7ad0' : '#8fd8ff', 1]);
      },
      // a pendulum: a ring of seats on an arm swinging from an A-frame
      pend(x, z, o) {
        const H = o.h || 16, g = rideGroup(x, z), kk = kit(); g.rotation.y = o.i * .7;
        for (const s of [-1, 1]) { kk.beam(Mt.paint, '#e8872a', [-H * .45, 0, s * 3], [0, H, s * 1.2], .5); kk.beam(Mt.paint, '#e8872a', [H * .45, 0, s * 3], [0, H, s * 1.2], .5); }
        kk.cyl(Mt.metal, '#6a6e72', 0, H, 0, .4, 3.2, pi / 2, 0, 0); kk.finish(g, true);
        const arm = new T.Group(); arm.position.y = H; g.add(arm); const ak = kit(), spin = new T.Group(); spin.position.y = -H + 2.4; arm.add(spin);
        ak.beam(Mt.paint, '#2f6fb3', [0, 0, 0], [0, -H + 2.6, 0], .5); ak.finish(arm, true);
        const sk = kit(); sk.cyl(Mt.paint, '#c5352f', 0, 0, 0, 4.2, .5, 0, 0, 0, disc); for (let i = 0; i < 12; i++) { const a = i / 12 * pi * 2; sk.box(Mt.paint, pal[i % 8], Math.cos(a) * 4.2, -.4, Math.sin(a) * 4.2, .8, 1.2, .8, 0, -a, 0); } sk.finish(spin, true);
        ctx.up(t => { arm.rotation.z = 1.25 * Math.sin(t * .8 + o.i); spin.rotation.y = t * 1.4; });
        if (night) for (let u = .1; u <= 1; u += .12) for (const s of [-1, 1]) bulbs.push([x + Math.cos(g.rotation.y) * s * H * .45 * (1 - u), H * u, z - Math.sin(g.rotation.y) * s * H * .45 * (1 - u), '#ffd690', .9]);
      },
      // a long arm with a gondola at each end, turning end over end
      boost(x, z, o) {
        const H = o.h || 36, g = rideGroup(x, z), kk = kit(); g.rotation.y = .4;
        kk.cyl(Mt.paint, '#e9e6de', 0, H / 4, 0, 1.1, H / 2); kk.cyl(Mt.paint, '#2f6fb3', 0, .6, 0, 4, 1.2, 0, 0, 0, disc); kk.finish(g, true);
        const arm = new T.Group(); arm.position.set(0, H / 2, 1.6); g.add(arm); const ak = kit();
        ak.box(Mt.paint, '#c5352f', 0, 0, 0, 1, H * .96, .8); for (const s of [-1, 1]) { ak.box(Mt.paint, '#f0c53a', 0, s * H * .48, .9, 3.4, 1.6, 1.4); }
        ak.finish(arm, true); arm.rotation.z = .5;
        ctx.up(t => { arm.rotation.z = t * .9; });
        if (night) for (let u = -1; u <= 1; u += .1) bulbs.push([x, H / 2 + u * H * .42, z + 2, '#ff9ad8', 1]);
      },
      // two masts and a capsule on elastic ropes
      sling(x, z, o) {
        const H = o.h || 46, g = rideGroup(x, z), kk = kit(); g.rotation.y = .3;
        for (const s of [-1, 1]) { kk.cyl(Mt.paint, '#e9e6de', s * 11, H / 2, 0, .55, H); kk.ball(Mt.paint, '#c5352f', s * 11, H + .5, 0, .9); kk.beam(Mt.metal, '#c8ccd0', [s * 11, H, 0], [0, 4, 0], .06, drum6); if (near) kk.beam(Mt.paint, '#e9e6de', [s * 11, H * .6, 0], [s * 16, 0, 0], .2); }
        kk.ball(Mt.paint, '#f0c53a', 0, 3.2, 0, 1.5); kk.cyl(Mt.paint, '#2f6fb3', 0, .5, 0, 3, 1, 0, 0, 0, disc);
        kk.finish(g, true);
        if (night) for (const s of [-1, 1]) for (let y = 3; y < H; y += 2) bulbs.push([x + Math.cos(.3) * s * 11, y, z - Math.sin(.3) * s * 11, '#8fd8ff', 1]);
      },
      // a disc of seats rocking along a half-pipe of track
      disk(x, z, o) {
        const g = rideGroup(x, z), kk = kit(); g.rotation.y = .2;
        const P = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1; P.push(V(u * 15, 1 + 7.5 * u * u, 0)); }
        for (const off of [-1, 1]) g.add(tube(new T.CatmullRomCurve3(P.map(p => p.clone().add(V(0, 0, off)))), 24, .16, std('#2f6fb3', .45, .3), false, 4));
        for (const u of [-1, -.6, .6, 1]) kk.cyl(Mt.paint, '#e9e6de', u * 15, (1 + 7.5 * u * u) / 2, 0, .3, 1 + 7.5 * u * u);
        kk.finish(g, true);
        const car = new T.Group(); g.add(car); const ck = kit(); ck.cyl(Mt.paint, '#c5352f', 0, .9, 0, 3.6, .5, 0, 0, 0, disc); for (let i = 0; i < 10; i++) { const a = i / 10 * pi * 2; ck.box(Mt.paint, pal[i % 8], Math.cos(a) * 3.6, 1.5, Math.sin(a) * 3.6, .8, 1.1, .8, 0, -a, 0); } ck.finish(car, true);
        ctx.up(t => { const u = .92 * Math.sin(t * .9); car.position.set(u * 15, 1 + 7.5 * u * u, 0); car.rotation.set(0, t * 1.6, Math.atan(u), 'ZYX'); });
      },
    };
    const RIDE = {
      'Brooklyn Flyer': ['swing', { h: 30 }], "Lynn's Trapeze": ['swing', { h: 11 }], '': ['canopy', {}],
      'Astro Tower': ['drop', { h: 42 }, 2023], 'Coney Tower': ['drop', { h: 13 }], 'Sky Tykes': ['drop', { h: 9 }, 2022],
      'Zenobio': ['boost', { h: 36 }, 2011], 'Slingshot': ['sling', { h: 46 }, 2011],
      'Coney Clipper': ['ship', {}], 'Seaside Swing': ['ship', {}], 'Brooklyn Barge': ['ship', {}],
      'Clockworkz': ['pend', { h: 15 }], 'Endeavor': ['pend', { h: 19 }, 2016], 'Electro Spin': ['disk', {}],
      'Wonder Wheel': null, 'Sideshows by the Seashore': null, 'Eldorado Auto Skooter': null, 'Sea Serpent': null,
    };
    const TALL = { swing: 1, drop: 1, boost: 1, sling: 1 };

    // ---- buildings on their surveyed footprints
    const wallPal = ['#e9e2d0', '#d9c9a0', '#c44a3a', '#2f7f8a', '#e3b23c', '#d8d4cc', '#7fa6b8', '#b9523f', '#efe6d2', '#5b8c5a', '#d77a3a', '#3f6fa8'];
    const WORDS = {
      food: ['CLAMS · FRIES · BEER', 'PIZZA', 'HOT DOGS', 'ICE CREAM', 'SEAFOOD', 'FUNNEL CAKES', 'BAR & GRILL', 'TACOS', 'LEMONADE', 'CORN DOGS', 'RAW BAR', 'KNISHES'],
      arcade: ['ARCADE', 'SKEE·BALL', 'GAMES'], shop: ['GIFTS', 'BEACH SHOP', 'CANDY'], ticket: ['TICKETS'], bumper: ['BUMPER CARS'],
      b: ['GAMES', 'WIN A PRIZE', 'ARCADE', 'SOUVENIRS', 'COTTON CANDY', 'WATER RACE', 'BALLOON DARTS', 'RING TOSS', 'SODA', 'T-SHIRTS', 'FORTUNES', 'PHOTO BOOTH'],
    };
    const shop = poly();          // storefront glazing: lit at night
    // the edge of a footprint that faces the public: the boardwalk, Surf Avenue, or the widest side
    function frontOf(ring, cx, cz) {
      const dir = cz > walkZ(cx) - 60 && cz < walkZ(cx) ? [0, 1] : cz < surfZ(cx) + 48 ? [0, -1] : null, cw = area2(ring) > 0;
      let best = null;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 2) continue;
        const n = cw ? [dz / L, -dx / L] : [-dz / L, dx / L], score = L * (dir ? Math.max(.05, n[0] * dir[0] + n[1] * dir[1]) : 1);
        if (!best || score > best.score) best = { a, b, L, n, score };
      }
      return best;
    }
    const SIGN_BG = ['#b3262a', '#1d3f7a', '#1f6a45', '#161616', '#c9741a', '#6a2f8a', '#0f6f7a'];
    // The public face of a building: shop bays under awnings along the front, sign boards over them, windows above.
    // text: one sign for the whole front; o.words: a list, one board per bay.
    function storefront(ring, cx, cz, h, text, o = {}) {
      const f = frontOf(ring, cx, cz); if (!f || !near) return f;
      const { a, b, L, n } = f, sgn = area2(ring) > 0 ? -1 : 1, ux = (b[0] - a[0]) / L * sgn, uz = (b[1] - a[1]) / L * sgn, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, y0 = o.y0 || 0, i = o.i || 0;
      const at = (u, y, off) => [mx + ux * u + n[0] * off, y, mz + uz * u + n[1] * off], ry = Math.atan2(n[0], n[1]);
      const W = Math.min(L - .6, o.max || 1e3), nb = Math.max(1, Math.round(W / (o.bay || 6.5))), bw = W / nb, tall = h - y0 > 6.6;
      for (let q = 0; q < nb; q++) {
        const u = -W / 2 + (q + .5) * bw, w = bw - .9;
        if (h - y0 > 3.2) {
          shop.quad(at(u - w / 2, y0 + .5, .06), at(u + w / 2, y0 + .5, .06), at(u + w / 2, y0 + 2.55, .06), at(u - w / 2, y0 + 2.55, .06), night ? (o.dark || (i + q) % 5 === 4 ? '#3a3632' : '#ffffff') : '#46545c');
          A.quad(at(u - w / 2, y0, .05), at(u + w / 2, y0, .05), at(u + w / 2, y0 + .5, .05), at(u - w / 2, y0 + .5, .05), '#5a5650');
          const aw = o.awning || pal[(i + q * 3) % 8];
          A.quad(at(u - w / 2 - .2, y0 + 2.5, 1.4), at(u + w / 2 + .2, y0 + 2.5, 1.4), at(u + w / 2 + .2, y0 + 3.05, .05), at(u - w / 2 - .2, y0 + 3.05, .05), aw);
          A.quad(at(u - w / 2 - .2, y0 + 2.2, 1.4), at(u + w / 2 + .2, y0 + 2.2, 1.4), at(u + w / 2 + .2, y0 + 2.5, 1.4), at(u - w / 2 - .2, y0 + 2.5, 1.4), '#f3eee2');
        }
        const word = o.words ? o.words[(i * 5 + q * 3 + 2) % o.words.length] : (q === (nb >> 1) ? text : null);
        if (word) {
          const sw = Math.min(o.words ? bw - .8 : W, o.sw || 10), sh = Math.min(o.sh || 1.25, sw / 4.6), uu = o.words || nb % 2 ? u : u - bw / 2;
          const y = o.signY ?? (tall ? y0 + 3.85 : Math.max(y0 + 3.3, h - .2) + sh * .15), bg = o.bg || SIGN_BG[(i + q * 2) % SIGN_BG.length];
          const m = new T.Mesh(new T.PlaneGeometry(sw, sh), sign(word, o.fg || (bg === '#161616' || (i + q) % 2 ? '#f6d23a' : '#fff3d8'), bg, { bulbs: o.bulbs ?? (sw > 6) })); m.position.set(...at(uu, y, .14)); m.rotation.y = ry; G.add(m);
          if (!tall) k.box(Mt.matte, '#2b2826', ...at(uu, y, .05), sw + .2, sh + .2, .12, 0, ry, 0);
        }
        // upper floors: a row of windows to each storey
        if (tall) for (let yy = y0 + 4.9; yy < h - 2.4; yy += 3.3) for (let v = -w / 2 + 1; v < w / 2 - .6; v += 2.6) {
          const lit = night && ((i * 7 + q * 3 + Math.round(v * 3) + Math.round(yy)) % 5 < 2);
          shop.quad(at(u + v, yy, .05), at(u + v + 1.3, yy, .05), at(u + v + 1.3, yy + 1.7, .05), at(u + v, yy + 1.7, .05), night ? (lit ? '#f2e2c0' : '#2a2c30') : '#46545c');
        }
      }
      return f;
    }
    function posts(ring, h, col, w = .22) { if (near) for (const p of ring) kn.box(Mt.paint, col, p[0], h / 2, p[1], w, h, w); }
    const BUILD = [];
    DATA.b.forEach((b, i) => { const ring = pts(b[3]), c = centre(ring); BUILD.push({ h: b[0] / 10, kind: b[1], lv: b[2], ring, x: c[0], z: c[1], a: Math.abs(area2(ring)), i }); });
    const SPECIAL = [
      ['nathans', -42, -140, 9], ['sideshow', 96, -135, 9], ['childs', -558, 134, 12], ['bbcarousel', -191, 100, 10], ['terminal', 4, -207, 12],
      ['shed', -22, -390, 30], ['rink', -406, 140, 12], ['amphi', -610, 141, 12], ['ballpark', -295, -53, 30], ['toms', 35, 64, 8],
    ];
    for (const [name, x, z, d] of SPECIAL) { const b = BUILD.filter(q => !q.sp && near2([q.x, q.z], x, z, d)).sort((p, q) => q.a - p.a)[0]; if (b) b.sp = name; }
    const lightAt = [];        // [x, y, z, colour, strength]: the few real lights (night, near)

    function generic(b) {
      const { ring, x, z, a, i, kind } = b; let h = b.h || (b.lv ? b.lv * 3.5 + .8 : a > 400 ? 5.6 : a < 12 ? 2.7 : a < 40 ? 3.1 : 4.2);
      // a building that fronts the boardwalk stands on the deck's level
      const onDeck = z > walkZ(x) - 46 && z < walkZ(x) - HALF + 4, y0 = onDeck ? DECK : 0;
      if (kind === 'roof' || kind === 'shelter' || kind === 'station') {
        h = b.h || 4.2; const col = kind === 'station' ? '#e8672a' : kind === 'shelter' ? '#3f6b55' : pal[i % 8];
        const yy = z > walkZ(x) + HALF - 2 ? sandY(x, z) : z > walkZ(x) - HALF ? DECK : 0;
        A.walls(ring, yy + h - .35, yy + h, col); A.cap(ring, yy + h, '#d8d4cc'); A.cap(ring, yy + h - .35, '#b9b4aa', true); posts(ring, yy + h - .2, '#ecebe6'); return;
      }
      if (kind === 'toilets') {
        // brick comfort station on the boardwalk's seaward side, a hipped tile roof
        const yy = z > walkZ(x) + HALF - 4 ? .3 : 0; h = b.h || 5;
        A.walls(ring, yy, yy + h * .72, '#93604a'); A.walls(ring, yy + h * .72, yy + h * .78, '#e2d8c4');
        const c = [x, z]; A.walls(ring.map(p => [p[0] + (p[0] - c[0]) * .06, p[1] + (p[1] - c[1]) * .06]), yy + h * .78, p => yy + h * .78 + .01, '#6d3d30');
        for (let q = 0; q < ring.length; q++) { const p = ring[q], n = ring[(q + 1) % ring.length]; A.tri([p[0], yy + h * .78, p[1]], [n[0], yy + h * .78, n[1]], [x, yy + h, z], '#7d4636'); A.tri([n[0], yy + h * .78, n[1]], [p[0], yy + h * .78, p[1]], [x, yy + h, z], '#7d4636'); }
        return;
      }
      if (kind === 'carousel' || (a < 80 && ring.length > 14)) { if (near) RIDES.canopy(x, z, { r: Math.sqrt(a / pi) * .9, i }); return; }
      if (kind === 'ticket' || a < 12) { A.prism(ring, y0, y0 + h, pal[i % 8], '#f3eee2'); if (near) k.tip(Mt.paint, pal[(i + 1) % 8], x, y0 + h + .5, z, Math.sqrt(a) * .8, 1); return; }
      const roof = ['#8f8c86', '#6f6c68', '#a7a39b', '#5d5a57'][i % 4];
      if (h > 10.5 && !onDeck) {
        // an ordinary city building among the amusements: brick, a stone cornice, windows on every side
        const brick = ['#8a5a44', '#9c6b50', '#b3a38c', '#7d6a5c', '#a3907c'][i % 5];
        A.walls(ring, 0, h - .7, brick); A.walls(ring, h - .7, h, '#d8cfbd'); A.cap(ring, h - .15, roof);
        if (near) { const cw = area2(ring) > 0; ring.forEach((p, q) => {
          const c = ring[(q + 1) % ring.length], L = Math.hypot(c[0] - p[0], c[1] - p[1]); if (L < 5) return;
          const ux = (c[0] - p[0]) / L, uz = (c[1] - p[1]) / L, nx = cw ? uz : -uz, nz = cw ? -ux : ux, at = (u, y) => [p[0] + ux * u + nx * .05, y, p[1] + uz * u + nz * .05];
          for (let yy = 4.6; yy < h - 2.6; yy += 3.3) for (let u = 1.2; u < L - 2.2; u += 2.7) { const lit = night && ((i * 7 + q * 3 + Math.round(u * 3) + Math.round(yy)) % 5 < 2); const A0 = at(u, yy), A1 = at(u + 1.4, yy), A2 = at(u + 1.4, yy + 1.8), A3 = at(u, yy + 1.8); cw ? shop.quad(A1, A0, A3, A2, night ? (lit ? '#f2e2c0' : '#2a2c30') : '#46545c') : shop.quad(A0, A1, A2, A3, night ? (lit ? '#f2e2c0' : '#2a2c30') : '#46545c'); }
        }); }
        storefront(ring, x, z, 4.2, null, { i, words: WORDS.b });
        return;
      }
      const wall = wallPal[(i * 7 + 3) % wallPal.length], band = pal[(i * 3 + 1) % 8];
      A.walls(ring, y0, y0 + h - 1.1, wall); A.walls(ring, y0 + h - 1.1, y0 + h, band); A.cap(ring, y0 + h - .15, roof);
      const words = WORDS[kind] || WORDS.b;
      const f = storefront(ring, x, z, y0 + h, null, { i, y0, words: a > 28 ? (kind === 'b' && a > 320 ? WORDS.b.concat(WORDS.food) : words) : null });
      if (f && night && near && a > 200 && lightAt.length < 40) lightAt.push([(f.a[0] + f.b[0]) / 2 + f.n[0] * 3, y0 + 3.2, (f.a[1] + f.b[1]) / 2 + f.n[1] * 3, '#ffd9a0', a > 500 ? 1 : .6]);
      if (near && a > 150 && R() < .5) k.box(Mt.metal, '#9a9ea2', x, y0 + h + .5, z, 2.2, 1, 1.6, 0, R() * 3, 0);   // rooftop unit
    }
    // Nathan's at Surf and Stillwell: the white corner stand under stacked green and yellow sign boards.
    function nathans(b) {
      const { ring, x, z } = b, h = b.h || 8.3;
      A.walls(ring, 0, 4.4, '#efe9d8'); A.walls(ring, 4.4, 5.6, '#2f7a3f'); A.walls(ring, 5.6, 6.6, '#f0c53a'); A.walls(ring, 6.6, h, '#2f7a3f'); A.cap(ring, h - .2, '#77746f');
      const f = frontOf(ring, x, z);
      if (near) {
        const cw = area2(ring) > 0;
        ring.forEach((a, q) => {
          const c = ring[(q + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 6) return;
          const n = cw ? [(c[1] - a[1]) / L, -(c[0] - a[0]) / L] : [-(c[1] - a[1]) / L, (c[0] - a[0]) / L], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, ry = Math.atan2(n[0], n[1]);
          const text = ['FAMOUS FRANKFURTERS', 'HOT DOGS · FRIES · CLAMS', 'SEA FOOD · LOBSTER ROLLS', 'ORIGINAL SINCE 1916'][q % 4];
          plane(Math.min(L * .9, 16), 1.05, sign(text, '#f6d23a', '#2f7a3f', { bulbs: 1 }), mx + n[0] * .1, 5, mz + n[1] * .1, ry);
          plane(Math.min(L * .9, 16), .85, sign(['FRANKFURTERS', 'HAMBURGERS', 'CORN ON THE COB', 'SOFT DRINKS'][q % 4], '#b3262a', '#f0c53a'), mx + n[0] * .1, 6.1, mz + n[1] * .1, ry);
          shop.quad([a[0] + n[0] * .06, .9, a[1] + n[1] * .06], [c[0] + n[0] * .06, .9, c[1] + n[1] * .06], [c[0] + n[0] * .06, 3.4, c[1] + n[1] * .06], [a[0] + n[0] * .06, 3.4, a[1] + n[1] * .06], '#ffffff');
          if (night) for (let u = .05; u < 1; u += 1.2 / L) bulbs.push([a[0] + (c[0] - a[0]) * u + n[0] * .3, 4.3, a[1] + (c[1] - a[1]) * u + n[1] * .3, '#fff0c0', .6]);
        });
        // the big sign on the roof, facing Surf Avenue
        if (f) { const ry = Math.atan2(f.n[0], f.n[1]); plane(13, 3.4, sign('FAMOUS', '#f6d23a', '#2f7a3f', { h: 128, bulbs: 1, glow: 1 }), x + f.n[0] * 2, h + 2.3, z + f.n[1] * 2, ry, true); k.box(Mt.metal, '#3a3d40', x + f.n[0] * 2, h + .4, z + f.n[1] * 2, 12, .8, .2, 0, ry, 0); }
      }
      if (night && near) lightAt.push([x, 6, z - 16, '#ffe6b0', 1.4]);
      anchors.nathans = [x, 0, z]; labels.push(["Nathan's, Surf and Stillwell", x, h + 7, z]);
    }
    // Coney Island USA, Surf Avenue at West 12th: the white 1917 Childs building with the sideshow banner line.
    function sideshow(b) {
      const { ring, x, z } = b, h = b.h || 9.5;
      A.walls(ring, 0, h - .9, '#ece6d6'); A.walls(ring, h - .9, h, '#c9bfa6'); A.cap(ring, h - .15, '#7a7772');
      const f = storefront(ring, x, z, h, 'SIDESHOWS BY THE SEASHORE', { i: 0, sw: 15, sh: 1.5, signY: 7.4, fg: '#f6d23a', bg: '#b3262a', bulbs: 1, awning: '#b3262a' });
      if (f && near) {
        const { a, b: c, L, n } = f, ry = Math.atan2(n[0], n[1]), words = ['FIRE EATER', 'SWORD SWALLOWER', 'SNAKE CHARMER', 'THE BLOCKHEAD', 'ILLUSIONS', 'MUSEUM'];
        const cols = ['#1f5fae', '#d9a514', '#2f8f55', '#7a3fa0', '#c5352f', '#27a3a3'], N = Math.min(6, Math.floor(L / 3.2));
        for (let q = 0; q < N; q++) { const u = (q + .5) / N, px = a[0] + (c[0] - a[0]) * u + n[0] * .12, pz = a[1] + (c[1] - a[1]) * u + n[1] * .12; plane(L / N - .5, 2.2, sign(words[q], '#fff3c8', cols[q], { h: 160 }), px, 4.6, pz, ry); }
      }
      anchors.sideshow = [x, 0, z];
    }
    // The old Childs Restaurant on the boardwalk (1923): stucco, arcades, coloured terracotta of the sea.
    function childs(b) {
      const { ring, x, z } = b, h = b.h || 12.9, cw = area2(ring) > 0;
      A.walls(ring, 0, h - .8, '#e7dabd'); A.walls(ring, h - .8, h, '#b5553a'); A.cap(ring, h - .2, '#8b6a58');
      if (near) ring.forEach((a, q) => {
        const c = ring[(q + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 14) return;
        const n = cw ? [(c[1] - a[1]) / L, -(c[0] - a[0]) / L] : [-(c[1] - a[1]) / L, (c[0] - a[0]) / L], ry = Math.atan2(n[0], n[1]);
        for (let s = 4; s < L - 3; s += 6.2) {
          const px = a[0] + (c[0] - a[0]) * s / L + n[0] * .08, pz = a[1] + (c[1] - a[1]) * s / L + n[1] * .08;
          k.box(Mt.matte, '#2c2a28', px, 3.2 + DECK * .5, pz, 3.6, 5, .1, 0, ry, 0); k.cyl(Mt.matte, '#2c2a28', px, 5.7 + DECK * .5, pz, 1.8, .1, pi / 2, ry, 0, disc);
          k.cyl(Mt.paint, ['#2f8f8a', '#d9a514', '#b5553a'][Math.round(s) % 3], px, 9.6, pz, .8, .14, pi / 2, ry, 0, disc);
        }
      });
      anchors.childs = [x, 0, z]; labels.push(['The old Childs Restaurant', x, h + 6, z]);
    }
    // The amphitheatre beside Childs (2016): a white fabric roof drawn up to masts.
    function amphi(b) {
      if (!on(2016)) return;
      const { ring, x, z } = b;
      A.walls(ring, 0, 5, '#cfc9bb');
      const c2 = [x, z]; A.cap(ring.concat([]), (p) => 9, '#f1efe8');
      for (let q = 0; q < ring.length; q++) { const p = ring[q], n = ring[(q + 1) % ring.length]; for (const [P1, P2] of [[p, n], [n, p]]) A.tri([P1[0], 5, P1[1]], [P2[0], 5, P2[1]], [c2[0] + (P1[0] + P2[0] - 2 * c2[0]) * .22, 17, c2[1] + (P1[1] + P2[1] - 2 * c2[1]) * .22], '#f4f2ec'); }
      k.cyl(Mt.metal, '#d8d8d4', x, 10, z, .5, 20);
    }
    // Abe Stark rink (1970): a blank concrete drum of a building, ribbed.
    function rink(b) {
      const { ring, x, z } = b, h = b.h || 14, cw = area2(ring) > 0;
      A.walls(ring, 0, h - 2, '#bdb7ab'); A.walls(ring, h - 2, h, '#8f897c'); A.cap(ring, h - .2, '#6f6c68');
      if (near) ring.forEach((a, q) => { const c = ring[(q + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 10) return; for (let s = 3; s < L; s += 6) k.box(Mt.matte, '#a8a296', a[0] + (c[0] - a[0]) * s / L, (h - 2) / 2, a[1] + (c[1] - a[1]) * s / L, .9, h - 2, .9, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]), 0); });
    }
    // The B&B Carousell (1906 frame; its glass pavilion on the boardwalk since 2013).
    function bbcarousel(b) {
      if (!on(2013)) return;
      const { ring, x, z } = b, h = 7.5;
      const glass = poly(); glass.walls(ring, DECK, DECK + h, '#bcd3da');
      const gm = glass.mesh(std('#fff', .1, .2, { vertexColors: true, transparent: true, opacity: night ? .5 : .55, emissive: night ? '#ffd9a0' : '#000', emissiveIntensity: night ? .5 : 0, side: T.DoubleSide, depthWrite: false }), false); G.add(gm);
      A.walls(ring, 0, DECK, '#8d8778'); B.cap(ring, DECK + .02, '#b9b4aa');
      const c = [x, z]; A.walls(ring.map(p => [p[0] + (p[0] - c[0]) * .08, p[1] + (p[1] - c[1]) * .08]), DECK + h, DECK + h + .5, '#f3f1ea'); A.cap(ring.map(p => [p[0] + (p[0] - c[0]) * .08, p[1] + (p[1] - c[1]) * .08]), DECK + h + .5, '#e3e0d8');
      if (near) {
        const g = rideGroup(x, z, DECK), kk = kit(); kk.cyl(Mt.paint, '#b3262a', 0, .25, 0, 8.2, .5, 0, 0, 0, disc); kk.cyl(Mt.paint, '#efe3c0', 0, 3, 0, 1.4, 5.5); kk.tip(Mt.paint, '#b3262a', 0, 6.3, 0, 8.4, 1.3); kk.cyl(Mt.paint, '#f0c53a', 0, 5.5, 0, 8.5, .45, 0, 0, 0, disc);
        const spin = new T.Group(); g.add(spin); const sk = kit();
        for (let q = 0; q < 28; q++) { const a = q / 28 * pi * 2, r = q % 2 ? 6.8 : 5; sk.box(Mt.paint, ['#f3eee2', '#3a2a22', '#c9a26a', '#8a8f93'][q % 4], Math.cos(a) * r, 1.5, Math.sin(a) * r, 1.5, .8, .4, 0, -a + pi / 2, 0); sk.cyl(Mt.metal, '#e2c66a', Math.cos(a) * r, 3, Math.sin(a) * r, .04, 5); }
        sk.finish(spin, false); kk.finish(g, false); ctx.up(t => { spin.rotation.y = -t * .35; });
        if (night) { for (let q = 0; q < 40; q++) { const a = q / 40 * pi * 2; bulbs.push([x + Math.cos(a) * 8.5, DECK + 5.4, z + Math.sin(a) * 8.5, '#ffe2a8', .8]); } lightAt.push([x, DECK + 4.5, z, '#ffd9a0', 1.2]); }
      }
      anchors.carousel = [x, DECK, z];
    }
    // The Cyclones' ballpark (2001): stands raked down to the field from the Surf Avenue side, the outfield open to the sea.
    function ballpark(b) {
      const { ring } = b, pitch = pts(DATA.pitch), pc = centre(pitch), H0 = pitch.slice().sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]))[0];
      if (!on(2001)) return;
      const dField = p => { let d = 1e9; for (let i = 0; i < pitch.length; i++) { const a = pitch[i], c = pitch[(i + 1) % pitch.length], L2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / (L2 || 1))); d = Math.min(d, Math.hypot(p[0] - a[0] - t * (c[0] - a[0]), p[1] - a[1] - t * (c[1] - a[1]))); } return d; };
      const top = p => 1.6 + Math.min(1, dField(p) / 34) * 11.5;
      // the building polygon, cut finer so the rake reads, as one sloped bowl of seats
      const fine = []; ring.forEach((a, i) => { const c = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 12)); for (let q = 0; q < n; q++) fine.push([a[0] + (c[0] - a[0]) * q / n, a[1] + (c[1] - a[1]) * q / n]); });
      A.walls(fine, 0, top, '#c9b08a');
      if (!near) A.cap(fine, top, '#2f6b52');
      else {
        // The seating bowl: a concrete rake with row upon row of green seats stepping up from the field, aisles
        // between the sections, a cross-walk half-way up, and a canopy on posts over the back rows.
        A.cap(fine, q => top(q) - .14, '#a9a69d');
        const n0 = pitch.length, stand = pitch.map((a, i) => { const c = pitch[(i + 1) % n0], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, L = Math.hypot(c[0] - a[0], c[1] - a[1]); let nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L; if ((mx - pc[0]) * nx + (mz - pc[1]) * nz < 0) { nx = -nx; nz = -nz; } return pip(mx + nx * 9, mz + nz * 9, fine) ? [nx, nz, L] : null; });
        let i0 = stand.findIndex(e => !e); if (i0 < 0) i0 = 0;
        const side = [];        // samples along the stand side of the field's edge: [x, z, nx, nz]
        for (let q = 1; q <= n0; q++) {
          const i = (i0 + q) % n0, e = stand[i]; if (!e) { if (side.length && side[side.length - 1]) side.push(null); continue; }
          const a = pitch[i], c = pitch[(i + 1) % n0], m = Math.max(1, Math.round(e[2] / 4.2));
          for (let j = 0; j <= m; j++) side.push([a[0] + (c[0] - a[0]) * j / m, a[1] + (c[1] - a[1]) * j / m, e[0], e[1]]);
          const nx = stand[(i + 1) % n0];
          if (nx && (nx[0] !== e[0] || nx[1] !== e[1])) for (let j = 1; j < 5; j++) { const u = j / 5, vx = e[0] + (nx[0] - e[0]) * u, vz = e[1] + (nx[1] - e[1]) * u, vl = Math.hypot(vx, vz) || 1; side.push([c[0], c[1], vx / vl, vz / vl]); }
        }
        const seat = ['#2f7a55', '#2a6f4d', '#34805a'], at = (sm, d) => [sm[0] + sm[2] * d, sm[1] + sm[3] * d];
        for (let row = 0, d = 2.6; d < 33.5; d += .92, row++) {
          const walkway = d > 15.4 && d < 17.6;
          for (let i = 0; i < side.length - 1; i++) {
            const a = side[i], c = side[i + 1]; if (!a || !c) continue;
            const p = at(a, d), q = at(c, d), p2 = at(a, d + .66), q2 = at(c, d + .66); if (!pip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, fine) || !pip((p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2, fine)) continue;
            const y = top(p) + .12, aisle = i % 6 === 0 || walkway, col = aisle ? '#b9b6ad' : seat[(Math.floor(i / 6) + (d > 17.6 ? 1 : 0)) % 3];
            A.quad([p[0], y, p[1]], [q[0], y, q[1]], [q2[0], y, q2[1]], [p2[0], y, p2[1]], col);
            if (!aisle) A.quad([p2[0], y, p2[1]], [q2[0], y, q2[1]], [q2[0], y + .42, q2[1]], [p2[0], y + .42, p2[1]], '#235c41');
          }
        }
        for (let i = 0; i < side.length - 1; i++) {
          const a = side[i], c = side[i + 1]; if (!a || !c) continue;
          const p = at(a, 27), q = at(c, 27), p2 = at(a, 38), q2 = at(c, 38); if (!pip((p2[0] + q2[0]) / 2 - a[2] * 4, (p2[1] + q2[1]) / 2 - a[3] * 4, fine)) continue;
          A.quad([p[0], 19.4, p[1]], [q[0], 19.4, q[1]], [q2[0], 17.8, q2[1]], [p2[0], 17.8, p2[1]], '#e3e0d8'); A.quad([p2[0], 17.8, p2[1]], [q2[0], 17.8, q2[1]], [q[0], 19.4, q[1]], [p[0], 19.4, p[1]], '#c9c6be');
          if (i % 3 === 0) { const f = at(a, 36.5); kn.cyl(Mt.metal, '#d9d6cf', f[0], 15.6, f[1], .16, 4.6); }
        }
        // the press box over home plate
        const hs = side.filter(Boolean).sort((a, c) => Math.hypot(a[0] - H0[0], a[1] - H0[1]) - Math.hypot(c[0] - H0[0], c[1] - H0[1]))[0];
        if (hs) { const u0 = [pc[0] - H0[0], pc[1] - H0[1]], ul = Math.hypot(...u0), bx = H0[0] - u0[0] / ul * 30, bz = H0[1] - u0[1] / ul * 30; k.box(Mt.paint, '#274f7a', bx, 15.2, bz, 22, 3.2, 5, 0, Math.atan2(u0[0], u0[1]), 0); k.box(Mt.glass || Mt.metal, '#1a2630', bx + u0[0] / ul * 2.55, 15.5, bz + u0[1] / ul * 2.55, 21, 1.6, .1, 0, Math.atan2(u0[0], u0[1]), 0); }
      }
      B.cap(pitch, padY + .1, '#3f7a3a');
      // the diamond: home plate in the north-west corner, second base toward the sea
      const home = pitch.slice().sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]))[0], H = [home[0] + 9, home[1] + 9], ax = pc[0] - H[0], az = pc[1] - H[1], al = Math.hypot(ax, az), u = [ax / al, az / al], v = [-u[1], u[0]];
      const dia = s => [[H[0] - u[0] * s * .12, H[1] - u[1] * s * .12], [H[0] + (u[0] + v[0]) * s * .707, H[1] + (u[1] + v[1]) * s * .707], [H[0] + u[0] * s * 1.414, H[1] + u[1] * s * 1.414], [H[0] + (u[0] - v[0]) * s * .707, H[1] + (u[1] - v[1]) * s * .707]];
      B.cap(dia(36), padY + .13, '#a8794f'); B.cap(dia(27).map((p, i) => i ? p : [H[0] + u[0] * 3, H[1] + u[1] * 3]), padY + .16, '#437f3d');
      k.cyl(Mt.matte, '#a8794f', H[0] + u[0] * 18.4, padY + .2, H[1] + u[1] * 18.4, 2.7, .12, 0, 0, 0, disc);
      // outfield wall and the scoreboard beyond right-centre
      for (let i = 0; i < pitch.length; i++) { const a = pitch[i], c = pitch[(i + 1) % pitch.length]; if (dField([(a[0] + c[0]) / 2 + .01, (a[1] + c[1]) / 2]) < 1 && Math.min(...fine.map(f => Math.hypot(f[0] - (a[0] + c[0]) / 2, f[1] - (a[1] + c[1]) / 2))) > 14) A.ribbon([[a[0], 1.5, a[1]], [c[0], 1.5, c[1]]], .3, '#1f4f7a', 0), A.walls([[a[0], a[1]], [c[0], c[1]], [c[0] + .3, c[1] + .3], [a[0] + .3, a[1] + .3]], 0, 3, '#1f4f7a'); }
      const sb = [H[0] + u[0] * 118 + v[0] * 34, H[1] + u[1] * 118 + v[1] * 34], sry = Math.atan2(-u[0], -u[1]);
      k.box(Mt.matte, '#14181c', sb[0], 10, sb[1], 20, 9, 1.2, 0, sry, 0); k.box(Mt.paint, '#1f4f7a', sb[0], 15.3, sb[1], 21, 1.6, 1.4, 0, sry, 0); for (const s of [-8, 8]) k.box(Mt.metal, '#5a5e62', sb[0] + Math.cos(sry) * s, 3, sb[1] - Math.sin(sry) * s, .6, 6, .6);
      // light towers with their neon rings
      const ringG = new T.TorusGeometry(2.6, .14, 5, 20);
      [[-338, -96], [-262, -118], [-212, -121], [-330, -8], [-180, -72], [-176, 10], [-262, 44]].forEach(([x, z], i) => {
        k.cyl(Mt.metal, '#c9ccd0', x, 15, z, .32, 30); const ry = Math.atan2(pc[0] - x, pc[1] - z);
        k.box(Mt.metal, '#3a3f44', x, 30.5, z, 6, 3, .5, 0, ry, 0);
        if (near) { for (let r = 0; r < 4; r++) { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: night ? ['#ff4fa0', '#ffd23a', '#3ad0ff', '#7dff6a'][(i + r) % 4] : ['#c9628f', '#c9b05a', '#5aa9c4', '#7dbd72'][(i + r) % 4] })); m.rotation.x = pi / 2; m.position.set(x, 12 + r * 3.6, z); G.add(m); } }
      });
      anchors.ballpark = [pc[0], 0, pc[1]]; labels.push(['Brooklyn Cyclones ballpark', pc[0], 26, pc[1]]);
    }
    // Stillwell Avenue terminal: the terracotta headhouse on Surf Avenue (1919 facade, rebuilt 2005) and the
    // triple-vaulted solar shed over eight tracks, with the elevated lines swinging out east and north.
    function terminal() {
      const hb = BUILD.find(b => b.sp === 'terminal'), sb = BUILD.find(b => b.sp === 'shed'), RAIL = { 2: 7.4, 3: 13.4 }, steel = '#31403a';
      if (hb) {
        const h = hb.h || 13.4; A.walls(hb.ring, 0, 4.2, '#b9a98a'); A.walls(hb.ring, 4.2, h - 1.4, '#e2d6b8'); A.walls(hb.ring, h - 1.4, h - .7, '#3f7a62'); A.walls(hb.ring, h - .7, h, '#e2d6b8'); A.cap(hb.ring, h - .2, '#6f6c68');
        storefront(hb.ring, hb.x, hb.z, h, 'SUBWAY · STILLWELL AVENUE TERMINAL', { sw: 22, sh: 1.5, signY: h - 2.6, fg: '#f3ecd6', bg: '#2f5f4c', bulbs: false, awning: '#2f5f4c', max: 30 });
        if (night && near) lightAt.push([hb.x, 5, hb.z + 22, '#ffe6c0', 1]);
        anchors.terminal = [hb.x, 0, hb.z]; labels.push(['Stillwell Avenue terminal', hb.x, 26, hb.z - 60]);
      }
      const inShed = (x, z) => sb && pip(x, z, sb.ring);
      if (sb) {
        A.walls(sb.ring, 0, 6.5, '#a39b8c'); B.cap(sb.ring, 6.5, '#77746e');
        // three barrel vaults along the tracks
        const s0 = [-8, -302], n0 = [-24, -412], dx = n0[0] - s0[0], dz = n0[1] - s0[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, vx = -uz, vz = ux, ry = Math.atan2(-uz, ux);
        const glass = std('#9db6c4', .15, .3, { transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.2, emissive: night ? '#ffe2b0' : '#000', emissiveIntensity: night ? .18 : 0 });
        const rib = new T.TorusGeometry(10.4, .22, 4, near ? 14 : 8, pi);
        [-21, 0, 21].forEach((off, q) => {
          const len = q === 2 ? L + 4 : L + 40, cx = s0[0] + ux * (len / 2 - 2) + vx * off, cz = s0[1] + uz * (len / 2 - 2) + vz * off;
          const m = new T.Mesh(new T.CylinderGeometry(10.4, 10.4, len, near ? 18 : 8, 1, true, 0, pi), glass); m.rotation.set(0, ry, pi / 2, 'YXZ'); m.position.set(cx, 9.5, cz); m.renderOrder = 2; G.add(m);
          for (let s = 0; s <= len; s += near ? 9 : 27) { const r = new T.Mesh(rib, Mt.metal); r.material = std('#e8e6df', .5, .3); r.position.set(cx + ux * (s - len / 2), 9.5, cz + uz * (s - len / 2)); r.rotation.y = ry + pi / 2; G.add(r); }
          for (const sd of [-10.4, 10.4]) A.ribbon([[cx - ux * len / 2 + vx * sd, 9.5, cz - uz * len / 2 + vz * sd], [cx + ux * len / 2 + vx * sd, 9.5, cz + uz * len / 2 + vz * sd]], .6, '#e8e6df');
          if (near) for (let s = 0; s <= len; s += 9) for (const sd of [-10.4, 10.4]) k.box(Mt.paint, '#e8e6df', cx + ux * (s - len / 2) + vx * sd, 8, cz + uz * (s - len / 2) + vz * sd, .4, 3, .4);
        });
      }
      // viaducts: a deck of girders under each surveyed track, bents down to the street
      for (const [lv, flatLine] of DATA.rail) {
        const line = pts(flatLine), y = RAIL[lv] || 7.4, l3 = line.map(([x, z]) => [x, y, z]);
        A.ribbon(l3, 3.4, steel, -.5); if (near) for (const off of [-.72, .72]) { for (let i = 0; i < line.length - 1; i++) { const a = line[i], c = line[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L * off, nz = (c[0] - a[0]) / L * off; kn.beam(Mt.metal, '#8a8f93', [a[0] + nx, y - .38, a[1] + nz], [c[0] + nx, y - .38, c[1] + nz], .09); } }
        for (let i = 0; i < line.length - 1; i++) {
          const a = line[i], c = line[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L * 1.7, nz = (c[0] - a[0]) / L * 1.7;
          A.quad([a[0] + nx, y - 1.5, a[1] + nz], [c[0] + nx, y - 1.5, c[1] + nz], [c[0] + nx, y - .45, c[1] + nz], [a[0] + nx, y - .45, a[1] + nz], steel);
          A.quad([c[0] - nx, y - 1.5, c[1] - nz], [a[0] - nx, y - 1.5, a[1] - nz], [a[0] - nx, y - .45, a[1] - nz], [c[0] - nx, y - .45, c[1] - nz], steel);
          for (let s = 6; s < L; s += 14) { const x = a[0] + (c[0] - a[0]) * s / L, z = a[1] + (c[1] - a[1]) * s / L; if (!inShed(x, z)) k.box(Mt.metal, steel, x, (y - 1.5) / 2, z, .7, y - 1.5, .7, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]), 0); }
        }
      }
      for (const [lv, ringF] of DATA.platforms) {
        const ring = pts(ringF), y = (RAIL[lv] || 7.4) + .55, c = centre(ring);
        A.walls(ring, y - .5, y, '#b9b4aa'); B.cap(ring, y, '#8f8c86'); B.cap(ring, y - .5, '#6f6c68', true);
        if (!inShed(c[0], c[1]) && lv === 3) { A.walls(ring, y + 3.4, y + 3.7, '#3f5f52'); A.cap(ring, y + 3.7, '#5a6a62'); if (near) ring.forEach((p, i) => { if (i % 2 === 0) kn.box(Mt.metal, steel, p[0], y + 1.7, p[1], .2, 3.4, .2); }); }
      }
      // trains laid up in the shed: stainless cars, a band of lit windows
      if (sb) [[[4, -415], [21, -297]], [[-13, -451], [9, -295]], [[-22, -486], [5, -304]], [[-42, -417], [-22, -274]]].forEach(([a, c], q) => {
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, ry = Math.atan2(-uz, ux), y = RAIL[2];
        for (let car = 0; car < (near ? 5 : 3); car++) {
          const s = L - 12 - q * 9 - car * 18.6, x = a[0] + ux * s, z = a[1] + uz * s; if (s < 10) break;
          k.box(Mt.metal, '#b9bec2', x, y + 2, z, 18.2, 3.5, 3, 0, ry, 0);
          if (near) { k.box(Mt.lit, night ? '#ffe9c0' : '#39424a', x, y + 2.5, z, 16.6, .9, 3.04, 0, ry, 0); k.box(Mt.matte, '#2b2f33', x, y + .25, z, 17.6, .5, 2.6, 0, ry, 0); }
        }
      });
    }

    // ---- put it all up
    for (const b of BUILD) {
      if (b.kind === 'jump') { parachuteJump(b.x, b.z); continue; }
      if (b.kind === 'stadium' || b.sp === 'ballpark') { ballpark(b); continue; }
      if (b.sp === 'nathans') nathans(b); else if (b.sp === 'sideshow') sideshow(b); else if (b.sp === 'childs') childs(b); else if (b.sp === 'amphi') amphi(b);
      else if (b.sp === 'rink') rink(b); else if (b.sp === 'bbcarousel') bbcarousel(b); else if (b.sp === 'terminal' || b.sp === 'shed') continue;
      else if (near) generic(b);
      else if (b.kind !== 'roof' && b.kind !== 'shelter' && b.kind !== 'station' && b.kind !== 'carousel' && b.a > 30) { const h = b.h || (b.lv ? b.lv * 3.5 + .8 : 4.5); A.prism(b.ring, 0, h, wallPal[(b.i * 7 + 3) % wallPal.length], '#8f8c86'); }
    }
    terminal();
    const ww = DATA.rides.find(r => r[0] === 'Wonder Wheel'); if (ww) wonderWheel(ww[3] / 10, ww[4] / 10);
    cyclone();
    if (on(2014)) thunderbolt();
    for (const name in SMALL) {
      const o = SMALL[name]; if (!on(o.from) || !near) continue;
      for (const plan of trackOf(name, 5)) { const closed = near2(plan[0], plan[plan.length - 1][0], plan[plan.length - 1][1], 1.5); coaster(lifted(closed ? plan.slice(0, -1) : plan, o.keys, closed), { ...o, closed }); }
    }
    if (on(2022) && near) DATA.tracks.filter(t => t[0] === '' && t[1] === 0).forEach((t, i) => { const plan = pts(t[2]), closed = near2(plan[0], plan[plan.length - 1][0], plan[plan.length - 1][1], 1.5); coaster(lifted(closed ? plan.slice(0, -1) : plan, [[0, 1.5], [.3, 5 + i * 2], [.6, 2.5], [.8, 4 + i], [1, 1.5]], closed), { col: pal[(i + 2) % 8], sup: '#e8e8e4', closed, span: 6 }); });
    if (on(2010)) DATA.rides.forEach(([name, type, hgt, x10, z10], i) => {
      const x = x10 / 10, z = z10 / 10; let spec = RIDE[name];
      if (spec === null) return;
      if (!spec) spec = type === 'swinging_ship' ? ['ship', {}] : type === 'drop_tower' ? ['drop', { h: hgt || 30 }] : type === 'swing_carousel' ? ['swing', { h: 12 }] : type === 'roller_coaster' ? null : ['canopy', { r: 3.2 + (i % 4) * .5 }];
      if (!spec || !on(spec[2])) return;
      if (!near && !TALL[spec[0]]) return;
      RIDES[spec[0]](x, z, { ...spec[1], i });
    });
    if (near) {
      // the karting track and the mini golf between Stillwell Avenue and West 15th Street
      for (const line of DATA.karts.map(pts)) B.ribbon(line.map(([x, z]) => [x, padY + .05, z]), 6, '#2c2d30');
      for (const g of DATA.golf.map(pts)) B.cap(g, padY + .04, '#4f8a4a');
      // flagpoles, beach showers, splash pads, as surveyed
      for (const [x, z] of pts(DATA.flags)) { kn.cyl(Mt.metal, '#d8d8d4', x, 5, z, .06, 10); kn.box(Mt.paint, (x * 7 | 0) % 3 ? '#b3262a' : '#2f5fa8', x + .75, 9.2, z, 1.5, .9, .03); }
      for (const [x, z] of pts(DATA.showers)) { const y = z > walkZ(x) + HALF ? sandY(x, z) : z > walkZ(x) - HALF ? DECK : 0; kn.cyl(Mt.metal, '#9aa4a8', x, y + 1.1, z, .06, 2.2); kn.box(Mt.metal, '#9aa4a8', x + .2, y + 2.15, z, .45, .06, .06); }
      for (const [x, z] of pts(DATA.splash)) kn.cyl(Mt.paint, '#3f8fb0', x, (z > walkZ(x) + HALF ? sandY(x, z) : z > walkZ(x) - HALF ? DECK : 0) + .06, z, 2.6, .08, 0, 0, 0, disc);
      // Surf Avenue and the side streets: cobra-head lamps where they are surveyed, and the amusement-area trees
      for (const [x, z] of pts(DATA.lamps)) {
        if (Math.abs(z - walkZ(x)) < HALF + 2 || x < -700 || x > 450) continue;
        const toRoad = z < surfZ(x) ? 1 : -1, by = Math.abs(z - surfZ(x)) < 16;
        kn.cyl(Mt.metal, '#3a4044', x, 4.4, z, .1, 8.8); if (by) { kn.box(Mt.metal, '#3a4044', x, 8.75, z + toRoad * 1.1, .09, .09, 2.2); kn.box(Mt.lit, night ? '#ffd9a0' : '#d8d4cc', x, 8.66, z + toRoad * 2.1, .32, .1, .7); lamps.push([x, 8.5, z + toRoad * 2.1, 3.6]); } else { kn.ball(Mt.lit, night ? '#fff1d2' : '#e9e6dc', x, 8.9, z, .3); lamps.push([x, 8.9, z, 3]); }
      }
      const leaf = ctx.season === 'fall' ? ['#b0762c', '#c79a36', '#8f6a2a', '#a8522a'] : ctx.season === 'winter' ? null : ['#3f5b2c', '#4d6a33', '#36502a', '#5a7438'];
      for (const [x, z] of pts(DATA.trees)) {
        if (z < surfZ(x) + 20 || x < -660 || x > 385) continue;       // the surveyed street trees along Surf Avenue stay with the city
        const y = z > walkZ(x) - HALF ? DECK : 0, s = .8 + ((x * 13 + z * 7) % 10 + 10) % 10 * .05;
        k.cyl(Mt.wood, '#3b2d22', x, y + 1.6 * s, z, .16 * s, 3.2 * s); if (leaf) { k.crown(leaf[(x * 3 | 0) & 3], x, y + 4.6 * s, z, 2.3 * s, 2 * s, true); k.crown(leaf[(z * 5 | 0) & 3], x + .7 * s, y + 5.6 * s, z - .4 * s, 1.5 * s, 1.4 * s); }
      }
      // festoons of bulbs over the amusement walks and across the parks
      if (night) {
        const string = (a, b, y, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s <= L; s += 1.1) { const u = s / L; bulbs.push([a[0] + (b[0] - a[0]) * u, y - 1.6 * Math.sin(u * pi), a[1] + (b[1] - a[1]) * u, col || '#ffe2a8', .6]); } };
        for (const line of DATA.walks.map(pts)) for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 16)), nx = -(b[1] - a[1]) / L * 4, nz = (b[0] - a[0]) / L * 4; for (let q = 0; q < n; q++) { const p = [a[0] + (b[0] - a[0]) * q / n + nx * (q % 2 ? 1 : -1), a[1] + (b[1] - a[1]) * q / n + nz * (q % 2 ? 1 : -1)], p2 = [a[0] + (b[0] - a[0]) * (q + 1) / n - nx * (q % 2 ? 1 : -1), a[1] + (b[1] - a[1]) * (q + 1) / n - nz * (q % 2 ? 1 : -1)]; string(p, p2, 6.2); kn.cyl(Mt.metal, '#3a4044', p[0], 3.1, p[1], .07, 6.2); } }
        const RL = rng(5), cols = ['#ffd690', '#ff9ad8', '#8fd8ff', '#ffe2a8', '#a8ff9a'];
        for (let q = 0; q < 26; q++) { const a = [170 + RL() * 75, -95 + RL() * 150], an = RL() * 6.3, len = 14 + RL() * 16; string(a, [a[0] + Math.cos(an) * len, a[1] + Math.sin(an) * len], 7 + RL() * 2, cols[q % 5]); }
        for (let q = 0; q < 14; q++) { const a = [118 + RL() * 45, 8 + RL() * 62], an = RL() * 6.3, len = 10 + RL() * 12; string(a, [a[0] + Math.cos(an) * len, a[1] + Math.sin(an) * len], 6 + RL() * 2, cols[(q + 2) % 5]); }
        for (let q = 0; q < 12; q++) { const a = [-60 + RL() * 150, 0 + RL() * 80], an = RL() * 6.3, len = 12 + RL() * 14; string(a, [a[0] + Math.cos(an) * len, a[1] + Math.sin(an) * len], 7 + RL() * 2, cols[(q + 1) % 5]); }
      }
    }

    // ---- meshes
    // ---- Surf Avenue: lane paint, crosswalks at the side streets, traffic, parked cars, people on the pavements
    // and along the boardwalk (K.districts.life). A scene that brings its own leaves them out.
    if (near) {
      const SX = [-170, -85, 6, 111, 258, 380], atX = x => SX.some(q => Math.abs(x - q) < 13), yP = ctx.map ? .66 : .07;
      const cl = []; for (let x = -640; x <= 440; x += 8) cl.push([x, surfZ(x)]);
      for (let i = 0; i < cl.length - 1; i++) {
        const [ax, az] = cl[i], [bx, bz] = cl[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; if (atX((ax + bx) / 2)) continue;
        for (const o of [-.16, .16]) B.ribbon([[ax + nx * o, yP, az + nz * o], [bx + nx * o, yP, bz + nz * o]], .12, '#d6ae3a');
        for (const o of [-3.3, 3.3]) B.ribbon([[ax + nx * o, yP, az + nz * o], [ax + (bx - ax) * .4 + nx * o, yP, az + (bz - az) * .4 + nz * o]], .12, '#e8e6df');
      }
      for (const q of SX) for (const sd of [-11, 11]) { const x = q + sd, z0 = surfZ(x); for (let o = -8.4; o <= 8.4; o += 1.2) B.ribbon([[x - 1.5, yP, z0 + o], [x + 1.5, yP, z0 + o]], .6, '#e8e6df'); B.ribbon([[x + Math.sign(sd) * 2.6, yP, z0 + (sd < 0 ? .3 : -8.6)], [x + Math.sign(sd) * 2.6, yP, z0 + (sd < 0 ? 8.6 : -.3)]], .45, '#e8e6df'); }
      const life = K.districts.life;
      if (life && ctx.has('traffic')) {
        const parked = []; for (let x = -620; x < 430; x += 6.4) for (const sd of [-1, 1]) if (!atX(x) && !atX(x + 5) && R() < .62) parked.push([x, surfZ(x) + sd * 8.5, sd > 0 ? pi / 2 : -pi / 2]);
        life.traffic(G, ctx, { lines: [{ pts: cl, lanes: 2, cls: 1, speed: 9, shift: 3.4 }, { pts: cl.slice().reverse(), lanes: 2, cls: 1, speed: 9, shift: 3.4 }], cars: 30, taxi: .15, buses: 1, parked: parked.filter(keep), y: ctx.map ? .6 : .05 });
      }
      if (life && ctx.has('crowd')) {
        const bw = []; for (let x = -640; x <= 520; x += 20) bw.push([x, walkZ(x)]);
        life.people(G, ctx, { paths: [{ pts: bw, half: 8.5 }, { pts: cl.map(([x, z]) => [x, z + 12.6]), half: 1.3 }, { pts: cl.map(([x, z]) => [x, z - 12.6]), half: 1.3 }], walkers: 230, y: (x, z) => z > walkZ(x) - HALF - .5 ? DECK : (ctx.map ? .64 : .17) });
      }
    }
    const mA = A.mesh(std('#fff', .82, .02, { vertexColors: true }), true); mA.name = 'Coney Island buildings'; G.add(mA);
    const mB = B.mesh(std('#fff', .92, 0, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false); mB.name = 'Coney Island ground'; G.add(mB);
    if (shop.n) G.add(shop.mesh(night ? new T.MeshBasicMaterial({ vertexColors: true, color: '#e0a860' }) : std('#fff', .15, .5, { vertexColors: true }), false));
    k.finish(G, near); kn.finish(G, false);
    if (night && near) {
      const cloud = (list, size, op) => {
        if (!list.length) return; const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), c = new T.Color();
        list.forEach((q, i) => { pos.set([q[0], q[1], q[2]], i * 3); c.set(q[3]); col.set([c.r, c.g, c.b], i * 3); });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
        const o = new T.Points(g, new T.PointsMaterial({ map: K.glowTex, size, vertexColors: true, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); o.frustumCulled = false; G.add(o); return o;
      };
      const tw = cloud(bulbs, .95, .9); if (tw) ctx.up(t => { tw.material.opacity = .78 + .12 * Math.sin(t * 3); });
      cloud(lamps.map(q => [q[0], q[1], q[2], '#ffdca8']), 3.2, .6);
      // a few real lights where the crowd would be: local pools only
      const spots = [[157, 9, 12, '#ffd9a0', 1.5], [205, 9, -20, '#ffc890', 1.5], [135, 7, 48, '#ffd9a0', 1.2], [20, DECK + 6, 100, '#ffe6c0', 1.2], [-95, 7, 86, '#ffd0a0', 1.2], [30, 8, 22, '#ffc8a0', 1.2], [275, 9, -60, '#ffe2b0', 1.2]]
        .concat(lightAt.sort((a, b) => b[4] - a[4]).slice(0, ctx.phone ? 2 : 7));
      for (const [x, y, z, col, s] of spots.slice(0, ctx.phone ? 6 : 14)) { const l = new T.PointLight(col, 5 * s, 60, 1.6); l.position.set(x, y, z); G.add(l); }
    }

    // ---- what event code can stand on
    anchors.deckY = DECK; anchors.halfWidth = HALF;
    anchors.sandY = sandY; anchors.walkZ = walkZ; anchors.coastZ = coastZ; anchors.surfZ = surfZ; anchors.onWalk = onWalk;
    anchors.sandTex = sandTex; anchors.labels = labels;
    anchors.boardwalk = [20, DECK, walkZ(20)]; anchors.beach = [-56, sandY(-56, 205), 205]; anchors.surfAndStillwell = [0, 0, surfZ(0)];
    return anchors;
  }

  const D0 = K.districts.register('coney', { name: 'Coney Island', at: DATA.at, r: 1080, build });
  // the footprints are surveyed in district metres
  K.districts.register('coney', {
    name: 'Coney Island', at: DATA.at, r: 1080, build,
    footprint: DATA.foot.map(f => pts(f).map(([x, z]) => D0.toLL(x, z))),
    keepTree: (x, z) => z < surfZ(x) + 20 && x > -360 && x < 390,
    // terrain: the boardwalk's deck, the sand beyond it
    height: (x, z, a) => x < X0 || x > X1 ? 0 : z > walkZ(x) + HALF ? Math.max(0, a.sandY ? a.sandY(x, z) : 0) : z > walkZ(x) - HALF ? DECK : 0,
    budget: { near: 540000, far: 40000, phone: 310000 },
  });
})();
