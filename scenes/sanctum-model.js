// 616 NYC • 177A Bleecker Street. The Sanctum Sanctorum and the block around it, hand-built on the
// real lots of the measured city: the Sanctum takes the lots of 177 and 175 Bleecker (the 1887-88
// Finkle tenements on the north side between MacDougal and Sullivan), and the street wall on both
// sides of Bleecker is rebuilt from the same footprints, so every party wall, cornice line and
// setback matches the survey. Used by the sanctum (2016), thor (2017) and village (2018) scenes.
// window.SANCTUM = { site(D), block(S, D, site, opts), model(A, opts), kit(S), cars(A, ...) }
window.SANCTUM = (() => {
  'use strict';
  const { T, std, rng, cv, tex, C } = K;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const white = '#ffffff';

  // ---------------------------------------------------------------- real-world reference points
  // Bleecker Street centreline (OSM way through MacDougal and past Thompson), and lot centroids from
  // the NYC footprint survey: 177 Bleecker (OSM address point lies in it) and 175 Bleecker.
  const BLEECKER = [[40.729169, -74.001186], [40.728065, -73.998958]];
  const LOT177 = [40.729146, -74.000632], LOT175 = [40.729119, -74.00055];
  // Cross streets, as distances along Bleecker from the first centreline point (metres, measured).
  const STREETS = { macdougal: [-8.4, 6.7], sullivan: [67.4, 83.0], thompson: [143.7, 158.8] };

  function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

  // ---------------------------------------------------------------- the site
  // Frame: origin on the Bleecker centreline at BLEECKER[0]; u along the street (east-south-east,
  // towards Sullivan), v across it (positive = north side, away from the roadway).
  function site(D) {
    if (D._bleecker) return D._bleecker;
    const A = K.ll(D, ...BLEECKER[0]), B = K.ll(D, ...BLEECKER[1]);
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [t[1], -t[0]];
    const uv = (x, z) => [(x - A[0]) * t[0] + (z - A[1]) * t[1], (x - A[0]) * n[0] + (z - A[1]) * n[1]];
    const xz = (u, v) => [A[0] + t[0] * u + n[0] * v, A[1] + t[1] * u + n[1] * v];
    const lots = D.b.map((b, i) => {
      const ring = K.toPts(b[2]); let x = 0, z = 0; ring.forEach(p => { x += p[0]; z += p[1]; });
      // Eave height from the LoD2 survey (largest roof face) where present: the footprint height
      // includes bulkheads and tanks.
      let h = b[0] / 10; const m = D.m && D.m[i];
      if (m && m[0] && m[0].length) { let best = 0, hy = 0; for (const f of m[0]) { const p = []; for (let k = 0; k < f.length; k += 3) p.push([f[k] / 10, f[k + 1] / 10]); const a = Math.abs(K.area(p)); if (a > best) { best = a; hy = f[2] / 10; } } if (best > 20 && hy > 3) h = Math.min(h, hy); }
      const U = ring.map(p => uv(p[0], p[1]));
      return { i, ring, x: x / ring.length, z: z / ring.length, h, y: b[1], U, u0: Math.min(...U.map(p => p[0])), u1: Math.max(...U.map(p => p[0])), v0: Math.min(...U.map(p => p[1])), v1: Math.max(...U.map(p => p[1])) };
    });
    const find = ll => { const p = K.ll(D, ...ll); return lots.find(l => pip(p[0], p[1], l.ring)); };
    const s177 = find(LOT177), s175 = find(LOT175);
    const sanctum = [s177, s175].filter(Boolean);
    const frontN = Math.min(...sanctum.map(l => l.v0)), frontS = frontN - 18.04;
    const su0 = Math.min(...sanctum.map(l => l.u0)), su1 = Math.max(...sanctum.map(l => l.u1));
    // Curbs: walk out from each frontage until the roadway starts.
    const onRoad = (x, z) => (D.road || []).some(p => pip(x, z, K.toPts(p[0])) && !p.slice(1).some(h => pip(x, z, K.toPts(h))));
    const curb = (v0, dir) => { const u = (su0 + su1) / 2; for (let d = 1; d < 9; d += .1) { const [x, z] = xz(u, v0 + dir * d); if (onRoad(x, z)) return v0 + dir * d; } return v0 + dir * 4; };
    const curbN = curb(frontN, -1), curbS = curb(frontS, 1);
    // The hand-built street wall: every lot fronting Bleecker from MacDougal to past Thompson.
    const street = lots.filter(l => l.u0 > -75 && l.u1 < 225 && l.h > 3 && (Math.abs(l.v0 - frontN) < 1.4 || Math.abs(l.v1 - frontS) < 1.6) && (l.v1 - l.v0) < 60 && (l.u1 - l.u0) < 45);
    const own = new Set(street.concat(sanctum).map(l => l.x.toFixed(2) + ',' + l.z.toFixed(2)));
    const ry = Math.atan2(-n[0], -n[1]);
    const S0 = xz((su0 + su1) / 2, frontN);
    return D._bleecker = {
      A, t, n, uv, xz, lots, sanctum, street, frontN, frontS, curbN, curbS, su0, su1, W: su1 - su0, ry,
      x: S0[0], z: S0[1], streets: STREETS, onRoad,
      keep: (x, z) => !own.has(x.toFixed(2) + ',' + z.toFixed(2)),
      // a point in the Sanctum's own frame (x along the front, y up, z out into the street)
      at: (lx, ly, lz) => { const [x, z] = xz((su0 + su1) / 2 + lx, frontN - lz); return [x, ly, z]; },
      // a point on the street frame (u along Bleecker from the first reference point, v across)
      st: (u, y, v) => { const [x, z] = xz(u, v); return [x, y, z]; },
    };
  }

  // ---------------------------------------------------------------- materials
  const cache = new Map();
  const once = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));
  // Running-bond brick with recessed mortar; metre UVs (one tile = 2.4 m x 2.4 m).
  function brickTex(kind) {
    return once('brick' + kind, () => {
      const R = rng(kind === 'flemish' ? 19 : kind === 'stone' ? 31 : 7);
      const t = tex(cv(512, 512, g => {
        const stone = kind === 'stone';
        g.fillStyle = stone ? '#cfc6b8' : '#d8c9b8'; g.fillRect(0, 0, 512, 512);
        const rows = stone ? 8 : 36, h = 512 / rows, w = stone ? 128 : 512 / 12;
        for (let r = 0; r < rows; r++) for (let j = -1; j < 512 / w + 1; j++) {
          const header = kind === 'flemish' && (j % 2 === 1);
          const ww = header ? w * .5 : w, x = j * w + (r % 2) * w * .5 + (header ? w * .25 : 0);
          const l = stone ? 70 + R() * 12 : 52 + R() * 26;
          g.fillStyle = `hsl(${stone ? 32 : 10 + R() * 14},${stone ? 9 : 22 + R() * 10}%,${l}%)`;
          g.fillRect(x + 1.2, r * h + 1.2, ww - 2.4, h - 2.4);
          g.fillStyle = 'rgba(255,240,220,.12)'; g.fillRect(x + 1.2, r * h + 1.2, ww - 2.4, 1);
        }
        for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? 'rgba(20,10,5,.06)' : 'rgba(255,250,235,.05)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); }
        // soot streaks under sills
        for (let i = 0; i < 10; i++) { const x = R() * 512, y = R() * 512; const gr = g.createLinearGradient(0, y, 0, y + 140); gr.addColorStop(0, 'rgba(25,18,14,.14)'); gr.addColorStop(1, 'rgba(25,18,14,0)'); g.fillStyle = gr; g.fillRect(x, y, 26 + R() * 30, 140); }
      }));
      t.repeat.set(1, 1);
      return t;
    });
  }
  function wallMat(kind) {
    return once('wall' + kind, () => { const m = brickTex(kind); return std(white, kind === 'stone' ? .8 : .9, 0, { map: m, bumpMap: m, bumpScale: .02, vertexColors: true }); });
  }

  // ---------------------------------------------------------------- the workshop
  // One instanced draw per geometry and finish; parts carry their own colour. Transforms nest with at().
  function kit(S, o = {}) {
    let parent = new T.Matrix4();
    const groups = new Map(), signs = new Map(), walls = new Map();
    const cube = once('g-cube', () => new T.BoxGeometry()), drum = once('g-drum', () => new T.CylinderGeometry(1, 1, 1, 14)),
      drum6 = once('g-drum6', () => new T.CylinderGeometry(1, 1, 1, 6)), egg = once('g-egg', () => new T.SphereGeometry(1, 14, 10)),
      cone = once('g-cone', () => new T.CylinderGeometry(.02, 1, 1, 12)), wheel = once('g-wheel', () => new T.CylinderGeometry(1, 1, 1, 16).rotateX(half)),
      wedge = once('g-wedge', () => { const g = new T.BufferGeometry(); const p = [-.5, -.5, -.5, .5, -.5, -.5, .5, -.5, .5, -.5, -.5, .5, -.5, .5, -.5, .5, .5, -.5];
        const idx = [0, 1, 2, 0, 2, 3, 0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2]; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); const n = g.toNonIndexed(); n.computeVertexNormals(); return n; });
    const M = {
      matte: once('m-matte', () => std(white, .86)), paint: once('m-paint', () => std(white, .52, .05)),
      metal: once('m-metal', () => std(white, .38, .7)), glass: once('m-glass', () => std(white, .08, .25, { envMapIntensity: 1.25 })),
      lit: once('m-lit', () => new T.MeshBasicMaterial({ color: white, toneMapped: true })), gloss: once('m-gloss', () => std(white, .22, .45)),
      cloth: once('m-cloth', () => std(white, .95, 0, { side: T.DoubleSide })),
    };
    const matrix = (x, y, z, w, h, d, a = 0, b = 0, c = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(a, b, c, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = parent; parent = parent.clone().multiply(matrix(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); parent = prev; }
    function atM(m, fn) { const prev = parent; parent = parent.clone().multiply(m); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.id + '/' + m.id; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const mat = m => typeof m === 'string' ? M[m] : m || M.matte;
    const box = (col, x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0) => part(cube, mat(m), col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const wedgeBox = (col, x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0) => part(wedge, mat(m), col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (col, x, y, z, r, h, m, rx = 0, rz = 0, seg) => part(seg === 6 ? drum6 : drum, mat(m), col, matrix(x, y, z, r, h, r, rx, 0, rz));
    const tyre = (col, x, y, z, r, w, m) => part(wheel, mat(m), col, matrix(x, y, z, r, r, w));
    const cap = (col, x, y, z, r, h, m, rx = 0, rz = 0) => part(cone, mat(m), col, matrix(x, y, z, r, h, r, rx, 0, rz));
    const oval = (col, x, y, z, w, h, d, m, rx = 0, ry = 0, rz = 0) => part(egg, mat(m), col, matrix(x, y, z, w, h, d, rx, ry, rz));
    function rod(col, a, b, r, m) {
      const A = V(...a), B = V(...b), u = B.clone().sub(A), L = u.length(); if (L < 1e-4) return;
      const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize());
      part(drum6, mat(m), col, new T.Matrix4().compose(A.lerp(B, .5), q, V(r, L, r)));
    }
    // A painted sign on a thin board; lit signs glow.
    function sign(text, x, y, z, w, h, o2 = {}) {
      const k = [text, o2.bg, o2.ink, o2.font, o2.lit ? 1 : 0, o2.frame ? 1 : 0].join('|');
      if (!signs.has(k)) {
        const W = 512, H = Math.max(48, Math.min(512, Math.round(512 * h / w)));
        const map = tex(cv(W, H, g => {
          g.fillStyle = o2.bg || '#1b1b1b'; g.fillRect(0, 0, W, H);
          if (o2.frame) { g.strokeStyle = o2.ink || '#f2e6c8'; g.lineWidth = Math.max(2, H * .05); g.strokeRect(H * .08, H * .08, W - H * .16, H - H * .16); }
          const fs = Math.floor(H * (o2.size || .62)); g.font = `${o2.weight || 700} ${fs}px ${o2.font || 'Helvetica, Arial, sans-serif'}`;
          g.fillStyle = o2.ink || '#f2e6c8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * .54, W * .9);
        }));
        signs.set(k, o2.lit ? new T.MeshBasicMaterial({ map, color: '#e8e2d6' }) : std(white, .6, 0, { map, emissiveMap: map, emissive: '#1a1814' }));
      }
      part(cube, signs.get(k), white, matrix(x, y, z, w, h, o2.d || .04, 0, o2.ry || 0, 0));
    }
    // Textured wall pieces merged by material, with metre UVs so brick courses stay true at any size.
    function slab(kind, col, x, y, z, w, h, d, ry = 0) {
      const g = once('g-slab', () => new T.BoxGeometry(1, 1, 1));
      const tr = parent.clone().multiply(matrix(x, y, z, w, h, d, 0, ry, 0));
      const W = walls.get(kind) || (walls.set(kind, { p: [], n: [], u: [], c: [], i: [] }), walls.get(kind));
      const pos = g.attributes.position, nor = g.attributes.normal, uvs = g.attributes.uv, idx = g.index.array, o0 = W.p.length / 3;
      const nm = new T.Matrix3().getNormalMatrix(tr), v = V(0, 0, 0), cc = C(col);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(tr); W.p.push(v.x, v.y, v.z);
        const nn = V(nor.getX(i), nor.getY(i), nor.getZ(i)).applyMatrix3(nm).normalize(); W.n.push(nn.x, nn.y, nn.z);
        const face = Math.floor(i / 4), su = face < 2 ? d : w, sv = face === 2 || face === 3 ? d : h;
        // world-ish offset so neighbouring slabs do not repeat in step
        W.u.push((uvs.getX(i) * su + x * .37) / 2.4, (uvs.getY(i) * sv + y) / 2.4); W.c.push(cc.r, cc.g, cc.b);
      }
      for (const k of idx) W.i.push(o0 + k);
    }
    // Extrude a world-space footprint ring (x,z) from y0 to y1 into the merged walls of a finish.
    function prism(kind, col, ring, y0, y1, roofCol) {
      const W = walls.get(kind) || (walls.set(kind, { p: [], n: [], u: [], c: [], i: [] }), walls.get(kind));
      const cc = C(col); let r = ring.slice(); if (K.area(r) < 0) r.reverse();
      let run = 0;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue;
        const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, o0 = W.p.length / 3;
        W.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
        for (let k = 0; k < 4; k++) { W.n.push(nx, 0, nz); W.c.push(cc.r, cc.g, cc.b); }
        W.u.push(run / 2.4, y0 / 2.4, (run + L) / 2.4, y0 / 2.4, (run + L) / 2.4, y1 / 2.4, run / 2.4, y1 / 2.4); run += L;
        W.i.push(o0, o0 + 1, o0 + 2, o0, o0 + 2, o0 + 3);
      }
      if (roofCol) {
        const R2 = walls.get('roof') || (walls.set('roof', { p: [], n: [], u: [], c: [], i: [] }), walls.get('roof'));
        const tris = T.ShapeUtils.triangulateShape(r.map(p => new T.Vector2(p[0], p[1])), []), rc = C(roofCol), o0 = R2.p.length / 3;
        r.forEach(p => { R2.p.push(p[0], y1, p[1]); R2.n.push(0, 1, 0); R2.u.push(p[0] / 6, p[1] / 6); R2.c.push(rc.r, rc.g, rc.b); });
        tris.forEach(([a, b, c]) => R2.i.push(o0 + a, o0 + c, o0 + b));
      }
    }
    function finish(shadow = true) {
      const out = [];
      for (const { g, m, list } of groups.values()) {
        const mesh = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, b); });
        mesh.castShadow = shadow && m !== M.lit && !m.isMeshBasicMaterial; mesh.receiveShadow = shadow && !m.isMeshBasicMaterial;
        S.add(mesh); out.push(mesh);
      }
      for (const [kind, W] of walls) {
        if (!W.i.length) continue;
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(W.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(W.n, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(W.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(W.c, 3)); g.setIndex(W.i);
        g.computeBoundingSphere();
        const m = kind === 'roof' ? once('m-roof', () => std(white, .95, 0, { vertexColors: true, map: roofTex() })) : wallMat(kind);
        const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; S.add(mesh); out.push(mesh);
      }
      groups.clear(); walls.clear();
      return out;
    }
    return { at, atM, box, wedgeBox, cyl, tyre, cap, oval, rod, sign, slab, prism, finish, M, matrix };
  }
  function roofTex() {
    return once('roofTex', () => { const R = rng(5); const t = tex(cv(256, 256, g => { g.fillStyle = '#9a9a96'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 100 + R() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.35)`; g.fillRect(R() * 256, R() * 256, 2, 2); } g.strokeStyle = 'rgba(40,40,40,.25)'; for (let k = 0; k < 256; k += 43) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 8, 256); g.stroke(); } })); return t; });
  }

  // ---------------------------------------------------------------- the Sanctum
  // Local frame: x along the front (towards Sullivan), y up, z out to the street; the front wall
  // stands on the property line (z = 0), the body runs back to z = -depth.
  // After the films' facade: a stone parlour floor up a short stoop, heavy timber double doors in an
  // arched stone portal, two storeys of dark red-brown brick with stone surrounds, the round Window of
  // the Worlds centred over the door with the Seal of the Vishanti in its iron tracery, a bracketed
  // cornice and a slate mansard with dormers and iron cresting.
  const SAN = { base: 1.55, parlor: 6.3, f2: 10.2, cornice: 15.0, top: 19.6, win: [0, 12.0], winR: 2.15 };
  function model(A, o = {}) {
    const W = o.W || 15.2, Dp = o.depth || 14, w2 = W / 2, lit = o.lit ?? .6;
    const { box, cyl, rod, oval, slab, wedgeBox, cap } = A;
    const brick = '#8a4a3a', brickDark = '#6e3a2f', stone = '#a8957c', stoneLt = '#c4b39a', brown = '#7a5f4c', slate = '#2a3236',
      iron = '#1c1f22', bronze = '#8a6a3a', oak = '#2e1a12', glassC = '#2b3437';
    const glow = '#ffb46a';
    const P = SAN, ctrW = 5.6;
    // --- body: stone base and parlour, brick above, all on the lot
    slab('stone', brown, 0, P.base / 2, -Dp / 2, W, P.base, Dp);
    if (o.open) { // leave the doorway and a foyer open behind it
      const hw = 2.3 / 2, ht = P.base + 3.25 + hw, fd = 4.4;
      for (const s of sides) slab('stone', stone, s * (w2 + hw) / 2, (P.base + P.parlor) / 2, -Dp / 2, w2 - hw, P.parlor - P.base, Dp);
      slab('stone', stone, 0, (ht + P.parlor) / 2, -Dp / 2, hw * 2, P.parlor - ht, Dp);
      slab('stone', stone, 0, (P.base + ht) / 2, -(fd + Dp) / 2, hw * 2, ht - P.base, Dp - fd);
    } else slab('stone', stone, 0, (P.base + P.parlor) / 2, -Dp / 2, W, P.parlor - P.base, Dp);
    slab('brick', brick, 0, (P.parlor + P.cornice) / 2, -Dp / 2, W, P.cornice - P.parlor, Dp);
    // centre pavilion, slightly proud, brick with stone quoins
    slab('brick', brickDark, 0, (P.parlor + P.cornice) / 2, .16, ctrW, P.cornice - P.parlor, .32);
    for (const s of sides) for (let y = P.parlor + .2, k = 0; y < P.cornice - .3; y += .52, k++) box(stoneLt, s * (ctrW / 2 - (k % 2 ? .25 : .32)), y + .23, .33, k % 2 ? .5 : .64, .44, .06);
    for (const s of sides) for (let y = P.parlor + .2, k = 0; y < P.cornice - .3; y += .52, k++) box(stoneLt, s * (w2 - (k % 2 ? .25 : .32)), y + .23, .03, k % 2 ? .5 : .64, .44, .06);
    // rusticated joints on the stone floors
    for (let y = .35; y < P.base; y += .4) box('#5d4a3c', 0, y, .005, W, .04, .02);
    for (let y = P.base + .45; y < P.parlor - .2; y += .55) for (const s of sides) box('#8a7a64', s * (w2 + 1.75) / 2, y, .005, w2 - 1.75, .05, .02);
    // belt courses and water table
    box(stoneLt, 0, P.base + .06, .08, W + .1, .16, .2);
    box(stoneLt, 0, P.parlor, .12, W + .1, .3, .28); box(stone, 0, P.parlor + .2, .22, W + .1, .1, .1);
    box(stoneLt, 0, P.f2 - .05, .07, W, .14, .16);
    // --- the stoop: eight steps up to the parlour floor, cheek walls, railings and lamps
    const steps = 8, run = .34, rise = P.base / steps, sw = 3.3;
    for (let i = 0; i < steps; i++) { const z = .2 + (steps - i) * run - run / 2; box(i % 2 ? '#9b8b76' : '#a39380', 0, rise * (i + .5), z, sw, rise, run + .02); box('#c9bca8', 0, rise * (i + 1) - .01, z + run / 2 - .015, sw + .02, .03, .04); }
    box('#a39380', 0, P.base - .05, .25, sw + .2, .1, .5); // landing
    for (const s of sides) {
      const x = s * (sw / 2 + .2);
      // stone cheek wall stepping down with the stair
      for (let i = 0; i < steps; i++) { const z = .2 + (steps - i) * run - run / 2; box(stone, x, (rise * (i + 1) + .45) / 2, z, .4, rise * (i + 1) + .45, run + .01); }
      box(stoneLt, x, P.base + .48, .3, .5, .1, .6);
      // iron railing and newel lantern
      const zEnd = .2 + steps * run + .05;
      rod(iron, [x, .95, zEnd], [x, P.base + 1.05, .4], .028);
      rod(iron, [x, .5, zEnd], [x, P.base + .6, .4], .016);
      for (let i = 0; i <= 10; i++) { const k = i / 10, z = zEnd + (.4 - zEnd) * k, yb = .45 + (P.base + .5 - .45) * k; rod(iron, [x, yb, z], [x, yb + .52, z], .012); }
      cyl(iron, x, .55, zEnd, .07, 1.1); oval(bronze, x, 1.15, zEnd, .09, .09, .09, 'metal');
      box(iron, x, 1.42, zEnd, .26, .05, .26); box(glow, x, 1.62, zEnd, .2, .34, .2, 'lit'); cap(iron, x, 1.88, zEnd, .2, .18);
    }
    // --- the portal: arched stone surround, fanlight with radial iron, heavy double doors
    const dw = 2.3, dh = 3.25, dy = P.base, ar = dw / 2;
    if (o.open) {
      // doors swung in on a lamplit foyer: panelled walls, a rug, the foot of the great stair
      const fd = 4.2;
      box('#3a2418', 0, dy + dh / 2 + .3, -.12 - fd, dw + .6, dh + .6, .1, 'paint');
      box(glow, 0, dy + dh * .62, -.1 - fd, dw * .7, dh * .5, .04, 'lit');
      for (const s of sides) box('#4a2e1e', s * (dw / 2 + .02), dy + dh / 2 + .3, -.12 - fd / 2, .08, dh + .6, fd, 'paint');
      box('#5a2a22', 0, dy + .02, -.12 - fd / 2, dw * .8, .03, fd * .9, 'cloth');
      box('#2e1d14', 0, dy - .02, -.12 - fd / 2, dw + .1, .05, fd, 'paint');
      for (let i = 0; i < 5; i++) box('#3d2618', .3, dy + .18 * (i + .5), -fd + .4 + i * .3, dw * .6, .18, .32, 'paint');
      box('#ffcf8a', 0, dy + dh - .2, -.12 - fd * .5, .3, .2, .3, 'lit');
      for (const s of sides) { const th = 1.25, lw = dw / 2 - .04; box(oak, s * (dw / 2 - Math.cos(th) * lw / 2), dy + dh / 2, -.08 - Math.sin(th) * lw / 2, lw, dh, .1, 'paint', 0, s < 0 ? th : -th, 0); }
    }
    else box('#141414', 0, dy + dh / 2, -.12, dw, dh, .1);
    if (!o.open) for (const s of sides) { box(oak, s * dw / 4, dy + dh / 2, -.06, dw / 2 - .04, dh, .1, 'paint');
      for (const y of [.7, 1.75, 2.75]) { box('#24140e', s * dw / 4, dy + y, .0, dw / 2 - .3, .78, .05, 'paint'); box('#3a2318', s * dw / 4, dy + y, .025, dw / 2 - .48, .52, .05, 'paint'); }
      box('#1a0f0a', s * .02, dy + dh / 2, -.02, .05, dh, .12);
      oval(bronze, s * .2, dy + 1.5, .06, .07, .07, .07, 'metal'); box(bronze, s * .2, dy + 1.25, .04, .05, .3, .04, 'metal'); }
    // fanlight
    A.at(0, dy + dh, -.05, 0, () => {
      for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; rod(iron, [0, 0, .02], [Math.cos(a) * ar, Math.sin(a) * ar, .02], .02); }
      for (let i = 0; i < 18; i++) { const a0 = PI * i / 18, a1 = PI * (i + 1) / 18; rod(iron, [Math.cos(a0) * ar, Math.sin(a0) * ar, .03], [Math.cos(a1) * ar, Math.sin(a1) * ar, .03], .035); rod(iron, [Math.cos(a0) * .45, Math.sin(a0) * .45, .03], [Math.cos(a1) * .45, Math.sin(a1) * .45, .03], .025); }
    });
    const fan = once('fanGeo', () => new T.CircleGeometry(1, 24, 0, PI));
    A.at(0, dy + dh, -.07, 0, () => { box(glow, 0, ar * .45, 0, dw * .9, ar * .9, .02, 'lit'); });
    // voussoirs and keystone
    for (let i = 0; i < 13; i++) { const a = PI * (i + .5) / 13, r = ar + .3; box(i === 6 ? stoneLt : stone, Math.cos(a) * r, dy + dh + Math.sin(a) * r, .12, i === 6 ? .5 : .38, i === 6 ? .8 : .56, .3, 'matte', 0, 0, a - half); }
    for (const s of sides) { box(stone, s * (dw / 2 + .28), dy + dh / 2, .1, .5, dh, .26); box(stoneLt, s * (dw / 2 + .28), dy + dh - .05, .14, .62, .22, .32); for (let y = .5; y < dh; y += .55) box('#8f7d66', s * (dw / 2 + .28), dy + y, .24, .52, .04, .04); }
    // address plaque beside the door
    A.sign('177A BLEECKER ST.', dw / 2 + 1.05, dy + 1.9, .03, .9, .2, { bg: '#2a241c', ink: '#e6c98a', font: 'Georgia, serif', size: .5, frame: true });
    // --- parlour windows: tall round-headed openings with iron grilles, two each side
    const bays = [-(w2 - 1.35), -(w2 - 3.55), w2 - 3.55, w2 - 1.35];
    function sash(x, y, w, h, z, arch, grille) {
      box(glassC, x, y, z + .01, w, h, .04, 'glass');
      if (o.night || lit > .7) box(glow, x, y - h * .1, z - .02, w * .9, h * .5, .02, 'lit');
      box('#e6dfd2', x, y, z + .035, w, .05, .05, 'paint'); box('#e6dfd2', x, y, z + .035, .05, h, .05, 'paint');
      for (const s of sides) box('#e6dfd2', x + s * w / 2, y, z + .03, .08, h, .07, 'paint');
      box('#e6dfd2', x, y + h / 2, z + .03, w, .08, .07, 'paint'); box('#e6dfd2', x, y - h / 2, z + .03, w, .08, .07, 'paint');
      if (arch) for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9, r = w / 2 + .18; box(stoneLt, x + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r, z + .1, .3, .36, .2, 'matte', 0, 0, a - half); }
      if (arch) A.at(x, y + h / 2, z + .01, 0, () => { box(glassC, 0, w * .2, 0, w * .92, w * .4, .03, 'glass'); });
      if (grille) { for (let i = 0; i <= 6; i++) rod(iron, [x - w / 2 + w * i / 6, y - h / 2, z + .2], [x - w / 2 + w * i / 6, y + h / 2 + .02, z + .2], .013); for (const k of [-.45, -.15, .15, .45]) rod(iron, [x - w / 2, y + h * k, z + .2], [x + w / 2, y + h * k, z + .2], .012); for (let i = 0; i <= 6; i++) oval(iron, x - w / 2 + w * i / 6, y + h / 2 + .06, z + .2, .035, .07, .035); }
      box(stoneLt, x, y - h / 2 - .1, z + .1, w + .4, .14, .3);
    }
    for (const x of bays) sash(x, P.base + 2.1, 1.3, 2.7, 0, true, true);
    // basement lights under the parlour windows
    for (const x of bays) { box('#151515', x, .75, .01, 1.0, .55, .03); for (let i = 0; i <= 5; i++) rod(iron, [x - .5 + i * .2, .45, .1], [x - .5 + i * .2, 1.05, .1], .012); }
    // --- upper floors: stone-framed sash windows, hood moulds and keystones
    function upper(x, y, w, h) {
      sash(x, y, w, h, 0, false, false);
      for (const s of sides) box(stoneLt, x + s * (w / 2 + .12), y, .08, .2, h + .2, .16);
      box(stoneLt, x, y + h / 2 + .2, .1, w + .55, .26, .2); box(stone, x, y + h / 2 + .36, .14, w + .7, .08, .24);
      box(stoneLt, x, y + h / 2 + .2, .2, .28, .34, .1);
    }
    for (const x of bays) { upper(x, P.parlor + 1.75, 1.3, 2.45); upper(x, P.f2 + 1.75, 1.3, 2.4); }
    // centre bay, second floor: a small arched window over the portal, under the great window
    sash(0, P.parlor + 1.15, 1.1, 1.3, .32, true, false);
    // --- the Window of the Worlds
    const [, wy] = P.win, R0 = P.winR;
    A.at(0, wy, .32, 0, () => {
      const glassMat = once('vishantiGlass', () => std('#161c21', .06, .5, { emissive: '#ffa95a', emissiveIntensity: .15, envMapIntensity: 1.6 }));
      const disc = once('vishantiDisc', () => new T.CircleGeometry(1, 64));
      A.atM(new T.Matrix4().makeScale(R0, R0, 1), () => {});
      // glass disc (own mesh so its warm emission can follow the light of each scene)
      o.onWindow?.(disc, glassMat, R0);
      // stone surround: radial voussoirs
      const n = 24;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; box(i % 6 === 0 ? stoneLt : stone, Math.cos(a) * (R0 + .32), Math.sin(a) * (R0 + .32), .08, .5, .62, .3, 'matte', 0, 0, a + half); }
      // iron rims
      for (const [r, th] of [[R0, .1], [R0 * .82, .045], [R0 * .3, .05]]) for (let i = 0; i < 48; i++) { const a0 = i / 48 * PI * 2, a1 = (i + 1) / 48 * PI * 2; rod(iron, [Math.cos(a0) * r, Math.sin(a0) * r, .12], [Math.cos(a1) * r, Math.sin(a1) * r, .12], th); }
      // the Seal of the Vishanti: four sweeping arcs, rotationally arranged
      for (let k = 0; k < 4; k++) {
        const base = k * half + .35, pts = [];
        for (let i = 0; i <= 14; i++) { const s = i / 14, a = base + s * 2.25, r = R0 * (.98 - .78 * Math.sin(s * PI) * .9); pts.push([Math.cos(a) * r, Math.sin(a) * r, .13]); }
        for (let i = 0; i < pts.length - 1; i++) rod(iron, pts[i], pts[i + 1], .065);
      }
    });
    // --- the main cornice: frieze, brackets and crown
    box(stoneLt, 0, P.cornice - .35, .12, W + .1, .5, .24);
    for (let x = -w2 + .4; x <= w2 - .3; x += .78) { box(stone, x, P.cornice - .2, .38, .16, .46, .5); box(stoneLt, x, P.cornice - .02, .55, .2, .1, .3); }
    box(stoneLt, 0, P.cornice + .12, .42, W + .5, .24, .95); box(stone, 0, P.cornice + .3, .52, W + .6, .12, 1.05);
    // centre pavilion: segmental stone pediment rising into the roof
    A.at(0, P.cornice + .36, .3, 0, () => {
      slab('brick', brickDark, 0, .8, -.2, ctrW, 1.6, .5);
      box(stoneLt, 0, 1.66, -.15, ctrW + .3, .16, .7); box(stone, 0, 1.78, -.15, ctrW + .1, .08, .6);
      box(stoneLt, 0, .8, .07, 2.2, 1.1, .1); box(stone, 0, .8, .13, 1.7, .7, .06);
      oval(stoneLt, 0, .8, .17, .3, .3, .06);
      for (const s of sides) { box(stoneLt, s * (ctrW / 2 - .1), .85, -.1, .4, 1.7, .6); cyl(stone, s * (ctrW / 2 - .1), 1.95, -.1, .16, .26); oval(stoneLt, s * (ctrW / 2 - .1), 2.25, -.1, .2, .3, .2); }
    });
    // --- slate mansard with dormers, iron cresting and chimneys at the party walls
    const roofD = Dp - .6, mh = P.top - P.cornice - .4;
    A.at(0, P.cornice + .36, -roofD / 2 + .1, 0, () => {
      // front and back slopes (wedge sections) and flat top
      wedgeBox(slate, 0, mh / 2, roofD / 2 - 1.2, W - .2, mh, 2.4, 'matte', 0, 0, 0);
      box(slate, 0, mh / 2, 0, W - .2, mh, roofD - 4.8);
      wedgeBox(slate, 0, mh / 2, -roofD / 2 + 1.2, W - .2, mh, 2.4, 'matte', 0, PI, 0);
      // slate courses and standing seams on the front slope
      const sl = Math.atan2(mh, 2.4);
      for (let k = 1; k < 12; k++) { const f = k / 12; box('#20272a', 0, mh * f, roofD / 2 - 2.4 * f + .02, W - .25, .03, .05, 'matte', -sl + half); }
      for (let x = -w2 + .4; x < w2 - .2; x += .45) rod('#2b3336', [x, .02, roofD / 2 + .01], [x, mh - .02, roofD / 2 - 2.39], .012);
      box(iron, 0, mh + .04, 0, W - .1, .08, roofD - 4.7);
      for (let x = -w2 + .3; x < w2 - .2; x += .32) { rod(iron, [x, mh, roofD / 2 - 2.4], [x, mh + .5, roofD / 2 - 2.4], .014); oval(iron, x, mh + .54, roofD / 2 - 2.4, .04, .08, .04); }
      rod(iron, [-w2 + .2, mh + .36, roofD / 2 - 2.4], [w2 - .2, mh + .36, roofD / 2 - 2.4], .015);
      // dormers over the outer bays
      for (const x of bays) {
        A.at(x, 0, roofD / 2 - .55, 0, () => {
          slab('stone', stone, 0, 1.25, 0, 1.6, 2.5, .9);
          box(glassC, 0, 1.25, .46, .9, 1.55, .03, 'glass'); box('#e6dfd2', 0, 1.25, .48, .06, 1.55, .04, 'paint'); box('#e6dfd2', 0, 1.25, .48, .9, .06, .04, 'paint');
          if (lit > .7) box(glow, 0, 1.0, .44, .8, .7, .02, 'lit');
          for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; box(stoneLt, Math.cos(a) * .85, 2.5 + Math.sin(a) * .5, .45, .3, .2, .1, 'matte', 0, 0, a - half); }
          box(stoneLt, 0, 2.55, .2, 1.9, .12, 1.2);
          box('#2f3a3e', 0, 2.75, -.2, 1.7, .3, 1.2);
        });
      }
    });
    for (const s of sides) {
      // chimney stacks on both party walls
      for (const z of [-2.5, -Dp + 2.2]) { slab('brick', brickDark, s * (w2 - .55), P.top - 1, z, 1.0, 4.4, 1.6); box(stoneLt, s * (w2 - .55), P.top + 1.25, z, 1.2, .14, 1.8); for (const dz of [-.4, .4]) cyl('#8a4a3a', s * (w2 - .55), P.top + 1.55, z + dz, .14, .5); }
      // parapet ends where the mansard meets the party walls
      slab('brick', brick, s * (w2 - .2), P.cornice + mh / 2 + .3, -roofD / 2, .4, mh + .2, roofD);
      box(stoneLt, s * (w2 - .2), P.cornice + mh + .45, -roofD / 2, .5, .12, roofD + .1);
    }
    // lead downpipe and leader head on the east edge
    rod('#2a2c2e', [w2 - .12, .3, .16], [w2 - .12, P.cornice - .5, .16], .055); box('#2a2c2e', w2 - .12, P.cornice - .45, .2, .32, .32, .24);
  }

  // ---------------------------------------------------------------- the street wall
  // Each lot is its own survey footprint extruded to its surveyed eave; the faces that front a
  // street get a tenement or row-house front of their era: shopfront, sash windows with stone
  // lintels and sills, a fire escape on the 1880-1915 tenements, and a bracketed sheet-metal cornice.
  const SHOPS = {
    sanctum: [['BLEECKER DELI & GROCERY', '#1d4a33'], ['PIZZA', '#7d1d18'], ['VINTAGE', '#2b2b30'], ['CAFÉ', '#4a3626'], ['TATTOO', '#151517'], ['WINE & SPIRITS', '#3c2a42'], ['FLOWERS', '#2c4a2c'], ['BAGELS', '#6b4a1f'], ['CHEESE', '#d8c79b'], ['RECORDS', '#20323f'], ['BOOKS', '#3b2a1f'], ['BAR', '#121b2a'], ['NAILS', '#7b5a7a'], ['FALAFEL', '#2d4f6a'], ['OPTICIAN', '#2a2a2a'], ['JAZZ CLUB', '#1a1018']],
    village: [['NEWS', '#283a52'], ['BODEGA', '#1d4a33'], ['SHOE REPAIR', '#5a2a1e'], ['PSYCHIC', '#3d1f4a'], ['RECORDS', '#20323f'], ['BAKERY', '#6b4a1f'], ['DELI & GROCERY', '#1d4a33'], ['PIZZA', '#7d1d18'], ['TATTOO', '#151517'], ['CAFÉ', '#4a3626'], ['VINTAGE', '#2b2b30'], ['WINE', '#3c2a42'], ['FALAFEL', '#2d4f6a'], ['LAUNDROMAT', '#2f5f7a'], ['JAZZ', '#1a1018'], ['NAILS', '#7b5a7a']],
  };
  const BRICKS = ['#8c4434', '#7d4536', '#9a5a40', '#6f3b31', '#a4664a', '#8a5a48', '#b98a6a', '#c9b28f', '#7a4a3c', '#5e4036'];
  function facades(A, Sx, o) {
    const R = rng(o.seed || 177), pick = a => a[Math.floor(R() * a.length)];
    const shops = SHOPS[o.shops || 'sanctum']; let si = 0;
    const lit = o.lit ?? .2, damage = o.damage || 0;
    for (const l of Sx.street) {
      if (Sx.sanctum.includes(l)) continue;
      const r = rng(Math.round(l.x * 131 + l.z * 17));
      const old = l.y && l.y < 1860, tall = l.h > 26, modern = l.y >= 1990;
      const kind = old ? 'flemish' : 'brick';
      const col = modern ? '#7d7a74' : old ? pick(['#8c4434', '#9a5a40', '#7d4536']) : BRICKS[Math.floor(r() * BRICKS.length)];
      const painted = !old && !modern && r() < .18;
      A.prism(painted ? 'stone' : kind, painted ? pick(['#d9d2c2', '#b8c2c4', '#e0cfa8', '#9fb0a0']) : col, l.ring, 0, l.h, ['#77746f', '#8c8a86', '#5f5d5a', '#9c9890'][Math.floor(r() * 4)]);
      roof(A, l, r, col);
      // which edges face a street: probe out from the middle of each long edge
      const ring = K.area(l.ring) < 0 ? l.ring.slice().reverse() : l.ring;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 3.2) continue;
        const ex = (b[0] - a[0]) / len, ez = (b[1] - a[1]) / len, nx = ez, nz = -ex; // outward for CCW in (x,z) with y up
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        let out = 0; for (const d of [5, 7, 9]) if (Sx.onRoad(mx + nx * d, mz + nz * d) || Sx.onRoad(mx - nx * d, mz - nz * d)) out++;
        if (!out) continue;
        // pick the side that is open: the probe away from the lot's own centroid
        let sx = nx, sz = nz; if ((mx - l.x) * nx + (mz - l.z) * nz < 0) { sx = -nx; sz = -nz; }
        if (!Sx.onRoad(mx + sx * 7, mz + sz * 7) && !Sx.onRoad(mx + sx * 5, mz + sz * 5) && !Sx.onRoad(mx + sx * 9, mz + sz * 9)) continue;
        // local frame: x along the edge, z out to the street
        let p0 = a, dir = [ex, ez]; if (sx * (-ez) + sz * ex < 0) { p0 = b; dir = [-ex, -ez]; }
        const ry = Math.atan2(-dir[1], dir[0]);
        A.at(p0[0], 0, p0[1], ry, () => front(A, len, l, { r, col, old, modern, tall, painted, shop: shops[si++ % shops.length], lit, damage, primary: len > 5 }));
      }
    }
  }
  // Parapet coping, stair bulkhead, chimneys, vents and the odd tank or condenser on each roof.
  function roof(A, l, r, col) {
    const h = l.h, ring = l.ring;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue;
      const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      A.box('#8d8478', (a[0] + b[0]) / 2, h + .28, (a[1] + b[1]) / 2, L + .1, .56, .28, 'matte', 0, ry);
      A.box('#a39a8c', (a[0] + b[0]) / 2, h + .59, (a[1] + b[1]) / 2, L + .14, .07, .36, 'matte', 0, ry);
    }
    if (h < 8) return;
    // bulkhead near the middle of the lot, chimneys towards a party wall
    const rot = Math.atan2(-(ring[1][1] - ring[0][1]), ring[1][0] - ring[0][0]);
    const jx = l.x + (r() - .5) * 2, jz = l.z + (r() - .5) * 2;
    A.box('#857a70', jx, h + 1.4, jz, 2.4, 2.8, 2.8, 'matte', 0, rot); A.box('#5f5d5a', jx, h + 2.85, jz, 2.6, .12, 3.0, 'matte', 0, rot);
    for (let k = 0; k < 2; k++) { const p = ring[Math.floor(r() * ring.length)]; const cx = l.x + (p[0] - l.x) * .82, cz = l.z + (p[1] - l.z) * .82; A.box(col, cx, h + 1.1, cz, .7, 2.2, 1.1, 'matte', 0, rot); A.box('#b9aea0', cx, h + 2.25, cz, .8, .1, 1.2, 'matte', 0, rot); }
    for (let k = 0; k < 3; k++) A.cyl('#6c6e70', l.x + (r() - .5) * 5, h + .5, l.z + (r() - .5) * 5, .09, 1, 'metal');
    if (r() < .35) { const vx = l.x + (r() - .5) * 4, vz = l.z + (r() - .5) * 4; A.box('#c9cbc8', vx, h + .5, vz, 1.1, .9, .9, 'paint', 0, rot); A.cyl('#3a3c3e', vx, h + .98, vz, .32, .05, 'metal'); }
    if (r() < .3) { const sx = l.x + (r() - .5) * 4, sz = l.z + (r() - .5) * 4; A.box('#9fb4bd', sx, h + .35, sz, 1.4, .3, 1.8, 'glass', 0, rot); }
    if (h > 22 && r() < .5) { // a timber water tank on a steel stand
      const tx = l.x + (r() - .5) * 3, tz = l.z + (r() - .5) * 3;
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) A.cyl('#2a2a2a', tx + dx * 1.2, h + 1.6, tz + dz * 1.2, .08, 3.2, 'metal');
      A.cyl('#6e5a44', tx, h + 5, tz, 1.8, 3.6); A.cap('#3a3030', tx, h + 7.2, tz, 2, .9);
      for (let y = 3.5; y < 6.8; y += .6) A.cyl('#2b2b2b', tx, h + y, tz, 1.83, .05, 'metal');
    }
  }
  function front(A, len, l, f) {
    const { box, rod, slab, cyl, oval } = A, r = f.r, h = l.h;
    const trim = f.old ? '#e8e2d4' : f.painted ? '#efe9dd' : ['#d8cdb8', '#c6b9a1', '#b9ad9a', '#e5ddcf'][Math.floor(r() * 4)];
    const iron = '#1a1c1e', shopH = f.old ? 3.6 : 4.3;
    const floors = Math.max(1, Math.round((h - shopH - 1.1) / (f.old ? 3.05 : 3.2)));
    const fh = (h - shopH - (f.old ? .7 : 1.15)) / floors;
    const bays = Math.max(2, Math.min(f.modern ? 8 : 7, Math.round(len / (f.old ? 2.6 : 2.25))));
    const bw = len / bays, ww = Math.min(1.15, bw * .52), wh = Math.min(fh * .62, 2.0);
    const glassC = '#28313a', frame = f.old ? '#ece6d8' : r() < .5 ? '#e9e4da' : r() < .5 ? '#1e2023' : '#5b3a2a';
    // --- shopfront
    if (f.modern) {
      box('#2f3a40', len / 2, shopH / 2, .05, len - .3, shopH - .2, .06, 'glass');
      for (let x = 0; x <= len; x += len / Math.max(2, Math.round(len / 3))) box('#9aa0a2', x, h / 2, .08, .14, h, .12, 'metal');
      for (let y = shopH; y < h; y += 3.2) box('#9aa0a2', len / 2, y, .08, len, .16, .14, 'metal');
      box('#3a4650', len / 2, (shopH + h) / 2, .03, len - .2, h - shopH, .03, 'glass');
    } else {
      const pier = f.old ? '#ddd6c6' : ['#2b2d30', '#6a2b24', '#1f3a2e', '#e9e3d6', '#3b3f45'][Math.floor(r() * 5)];
      for (const x of [.22, len - .22]) box(pier, x, shopH / 2, .1, .44, shopH, .22, 'paint');
      box(pier, len / 2, shopH - .25, .14, len, .5, .26, 'paint');
      // sign band
      const [txt, bg] = f.shop;
      if (f.primary) A.sign(txt, len / 2, shopH - .25, .28, Math.min(len - 1, 6.2), .42, { bg, ink: '#f4ead6', font: r() < .5 ? 'Georgia, serif' : 'Helvetica, Arial, sans-serif', size: .62 });
      const dw = 1.1, dx = r() < .5 ? .9 : len - 1.6;
      box('#2a1e18', dx, 1.15, .02, dw, 2.3, .06, 'paint'); box(glassC, dx, 1.55, .055, dw - .3, 1.1, .02, 'glass');
      // display windows with lit interiors
      const g0 = .5, g1 = len - .5;
      for (let x = g0; x < g1 - .2; x += 2.2) {
        const w = Math.min(2.1, g1 - x); if (Math.abs(x + w / 2 - dx) < 1) continue;
        box('#3b2f28', x + w / 2, .35, .08, w, .7, .1, 'paint');
        box(glassC, x + w / 2, 1.95, .04, w - .1, 2.4, .03, 'glass');
        box('#ffd9a0', x + w / 2, 1.7, -.04, w - .2, 1.7, .02, 'lit');
        box(pier, x + w / 2, 3.2, .06, w, .08, .08, 'paint');
      }
      // awning on some shops
      if (r() < .55 && f.primary) {
        const ac = ['#6b1f1f', '#1f3d2a', '#1d2d4a', '#3a3a3a', '#7a5a1e', '#5a1f3d'][Math.floor(r() * 6)];
        const tilt = f.damage > .5 && r() < .5 ? .9 : .35, aw = Math.min(len - .6, 5.5);
        box(ac, len / 2, shopH - .85, .75, aw, .05, 1.5, 'cloth', tilt);
        box(ac, len / 2, shopH - 1.25 - (tilt > .5 ? .4 : 0), 1.42, aw, .32, .03, 'cloth');
      }
      // residential entrance with transom
      if (len > 6) { const ex2 = dx < len / 2 ? len - .95 : .95; box('#2a2420', ex2, 1.3, .04, 1.05, 2.6, .05, 'paint'); box(glassC, ex2, 2.85, .05, 1.0, .4, .02, 'glass'); box(trim, ex2, 3.15, .1, 1.4, .18, .2); }
    }
    if (!f.modern) {
      // --- upper floors
      const y0 = shopH + (f.old ? .2 : .35);
      box(trim, len / 2, shopH + .05, .16, len, .22, .3);
      for (let k = 0; k < floors; k++) {
        const y = y0 + k * fh + fh * .5;
        for (let b = 0; b < bays; b++) {
          const x = (b + .5) * bw;
          box(glassC, x, y, .02, ww, wh, .03, 'glass');
          if (r() < f.lit) box('#ffcf8f', x, y - wh * .15, -.03, ww * .9, wh * .5, .02, 'lit');
          // shades drawn to different heights
          const sh = r() * .6; if (sh > .1) box(['#e8e0cc', '#d9cfb6', '#b9c0c4', '#f0ece4'][b % 4], x, y + wh / 2 - wh * sh / 2, .035, ww - .1, wh * sh, .01);
          box(frame, x, y, .05, ww, .05, .05, 'paint'); box(frame, x, y, .05, .05, wh, .05, 'paint');
          for (const s of [-1, 1]) box(frame, x + s * ww / 2, y, .04, .07, wh, .08, 'paint');
          box(trim, x, y - wh / 2 - .07, .09, ww + .28, .11, .2);
          if (f.old) box(trim, x, y + wh / 2 + .14, .06, ww + .3, .24, .12);
          else if ((k + b) % 1 === 0 && r() < .35) { for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; box(trim, x + Math.cos(a) * (ww / 2 + .1), y + wh / 2 + Math.sin(a) * .22, .07, .22, .16, .12, 'matte', 0, 0, a - half); } }
          else { box(trim, x, y + wh / 2 + .15, .08, ww + .36, .26, .16); box(trim, x, y + wh / 2 + .15, .14, .22, .3, .06); }
          // window units and plants here and there
          if (r() < .05) box('#d8d8d2', x, y - wh / 2 + .3, .25, ww * .7, .4, .5);
          if (r() < .06) box('#3f6a2f', x, y - wh / 2 + .05, .2, ww, .18, .25);
        }
        // belt courses on the Queen Anne tenements
        if (!f.old && k % 2 === 0) box(trim, len / 2, y0 + k * fh - .02, .06, len, .1, .1);
      }
      // --- fire escape on the 1880-1915 tenements
      if (!f.old && l.y >= 1870 && l.y <= 1916 && len > 5.5 && len < 30 && f.primary && r() < .85) {
        const fw = Math.min(len - 1.2, bw * 2 + .8), fx = len / 2;
        for (let k = 0; k < floors; k++) {
          const y = y0 + k * fh + .05;
          box(iron, fx, y, 1.05, fw, .05, 1.2, 'metal');
          for (let i = 0; i <= fw / .1; i++) box(iron, fx - fw / 2 + i * .1, y + .02, 1.05, .015, .02, 1.15, 'metal');
          rod(iron, [fx - fw / 2, y + .95, 1.63], [fx + fw / 2, y + .95, 1.63], .02, 'metal');
          rod(iron, [fx - fw / 2, y + .5, 1.63], [fx + fw / 2, y + .5, 1.63], .012, 'metal');
          for (let i = 0; i <= fw / .5; i++) rod(iron, [fx - fw / 2 + i * .5, y, 1.63], [fx - fw / 2 + i * .5, y + .95, 1.63], .01, 'metal');
          for (const s of sides) rod(iron, [fx + s * fw / 2, y, .45], [fx + s * fw / 2, y + .95, 1.63], .015, 'metal');
          for (const s of sides) box(iron, fx + s * fw / 2, y - .25, .5, .05, .5, .05, 'metal');
          // stair to the floor below
          if (k > 0) { const s = k % 2 ? 1 : -1; rod(iron, [fx + s * fw * .4, y, 1.0], [fx - s * fw * .1, y - fh, 1.0], .022, 'metal'); rod(iron, [fx + s * fw * .4, y, 1.4], [fx - s * fw * .1, y - fh, 1.4], .022, 'metal'); for (let i = 1; i < 10; i++) { const k2 = i / 10; box(iron, fx + s * fw * .4 + (-s * fw * .5) * k2, y - fh * k2, 1.2, .18, .02, .42, 'metal', 0, 0, 0); } }
        }
        // drop ladder
        rod(iron, [fx + fw / 2 - .3, y0 - 1.5, 1.4], [fx + fw / 2 - .3, y0, 1.4], .015, 'metal'); rod(iron, [fx + fw / 2 - .7, y0 - 1.5, 1.4], [fx + fw / 2 - .7, y0, 1.4], .015, 'metal');
      }
      // --- cornice: frieze, brackets, crown
      const cy = h - .5;
      box(trim, len / 2, cy - .1, .08, len, .5, .12);
      const cc = f.old ? '#e8e2d4' : ['#3a3530', '#6b5c4b', '#d8cdb8', '#4a5a5f', '#2e2c2a', '#8c7660'][Math.floor(r() * 6)];
      for (let x = .35; x < len - .2; x += f.old ? .4 : .75) box(cc, x, cy - .05, .3, f.old ? .1 : .2, f.old ? .25 : .6, f.old ? .25 : .5, 'paint');
      box(cc, len / 2, cy + .32, f.old ? .3 : .5, len + .02, f.old ? .2 : .32, f.old ? .55 : 1.0, 'paint');
      if (!f.old) box(cc, len / 2, cy - .38, .25, len, .14, .4, 'paint');
    }
  }

  // ---------------------------------------------------------------- cars of the late 2010s
  // kind: sedan | suv | taxi | van | nv200 (NYC 'Taxi of Tomorrow') | police; x,z local to the kit frame.
  const CAR = ['#1d1f23', '#c9ccd1', '#e8e6e0', '#22344f', '#6b0f14', '#3d4246', '#8b8f94', '#2e4a3a', '#5a5048', '#101215', '#a8acb0'];
  function car(A, kind, x, z, ry, col, o = {}) {
    const glass = '#1a2026', rubber = '#151515', rim = '#9a9ea2';
    A.at(x, o.y || 0, z, ry, () => {
      const L = kind === 'van' ? 5.4 : kind === 'suv' ? 4.8 : kind === 'nv200' ? 4.4 : 4.75, W = kind === 'suv' || kind === 'van' ? 1.95 : 1.82;
      const hb = kind === 'van' ? 2.05 : kind === 'suv' ? 1.25 : kind === 'nv200' ? 1.1 : 1.02;
      const c = kind === 'taxi' || kind === 'nv200' ? '#f2b705' : kind === 'police' ? '#f2f2f0' : col;
      A.box(c, 0, .42 + (hb - .42) / 2 + .02, 0, L, hb - .42, W, 'gloss');
      A.box('#222', 0, .32, 0, L - .1, .22, W - .05);
      if (kind === 'van') { A.box(glass, L / 2 - .9, 1.5, 0, .05, .7, W - .2, 'glass'); A.box(glass, L / 2 - .3, 1.45, 0, .55, .55, W - .1, 'glass', 0, 0, .5); }
      else {
        const cl = kind === 'suv' || kind === 'nv200' ? L * .62 : L * .48, ch = kind === 'nv200' ? .85 : kind === 'suv' ? .72 : .58, cx = kind === 'nv200' ? -.25 : -.15;
        A.box(glass, cx, hb + ch / 2 - .02, 0, cl, ch, W - .16, 'glass');
        A.box(c, cx, hb + ch - .01, 0, cl - .35, .06, W - .2, 'gloss');
        for (const s of sides) A.box(c, cx + s * (cl / 2 - .05), hb + ch / 2, 0, .1, ch, W - .2, 'gloss', 0, 0, s * .35);
        for (const s of sides) A.box(c, cx, hb + ch / 2, s * (W / 2 - .1), .07, ch, .05, 'gloss');
      }
      for (const s of sides) { A.box('#fff4d6', L / 2 - .02, hb - .15, s * (W / 2 - .3), .04, .14, .35, 'lit'); A.box('#b0141c', -L / 2 + .02, hb - .12, s * (W / 2 - .25), .04, .14, .3, 'gloss'); }
      A.box('#111', L / 2 + .01, .55, 0, .04, .22, W - .6); A.box('#d9dadc', -L / 2 - .01, .6, 0, .04, .14, .5, 'paint');
      for (const s of sides) for (const k of [-1, 1]) { const wx = k * (L / 2 - (kind === 'van' ? .85 : .78)); A.tyre(rubber, wx, .33, s * (W / 2 - .12), .33, .24); A.tyre(rim, wx, .33, s * (W / 2 - .0), .19, .02, 'metal'); }
      if (kind === 'taxi' || kind === 'nv200') { A.box('#f4f4f0', kind === 'nv200' ? -.1 : -.2, hb + (kind === 'nv200' ? .85 : .58) + .12, 0, .55, .18, .2, 'lit'); for (const s of sides) A.box('#111', 0, .78, s * (W / 2 + .005), 1.6, .1, .01); }
      if (kind === 'police') { for (const s of sides) { A.box('#1b3a8a', 0, .75, s * (W / 2 + .005), L * .7, .16, .01); } A.box('#c41e2a', -.2, hb + .66, -.35, .4, .1, .3, 'lit'); A.box('#1d4fd8', -.2, hb + .66, .35, .4, .1, .3, 'lit'); }
    }, o.rx || 0, o.rz || 0);
  }

  // ---------------------------------------------------------------- street dressing for the block
  function dressing(A, Sx, o) {
    const R = rng(o.seed || 2017), { st } = Sx;
    // parked cars along both curbs (Bleecker runs one way, east-bound)
    const cars = [];
    const skip = (u, side) => (u > STREETS.macdougal[0] - 3 && u < STREETS.macdougal[1] + 3) || (u > STREETS.sullivan[0] - 3 && u < STREETS.sullivan[1] + 3) || (u > STREETS.thompson[0] - 3 && u < STREETS.thompson[1] + 3) || (side > 0 && u > Sx.su0 + 1 && u < Sx.su1 - 1) || (o.skip && o.skip(u, side));
    for (const [v, side] of [[Sx.curbN - 1.15, 1], [Sx.curbS + 1.15, -1]]) {
      for (let u = -70; u < 215;) {
        const L = 5.6 + R() * 1.6;
        if (!skip(u, side) && !skip(u + L, side) && R() > .14) cars.push([u + L / 2, v, side]);
        u += L + R() * 1.2;
      }
    }
    for (const [u, v, side] of cars) {
      if (o.carFilter && !o.carFilter(u, v)) continue;
      const k = R(), kind = k < .1 ? 'taxi' : k < .16 ? 'nv200' : k < .38 ? 'suv' : k < .45 ? 'van' : 'sedan';
      const [x, , z] = st(u, 0, v);
      car(A, kind, x, z, -Math.atan2(Sx.t[1], Sx.t[0]) + (side > 0 ? 0 : 0) + (R() - .5) * .03, CAR[Math.floor(R() * CAR.length)]);
    }
    // sidewalk furniture on the Sanctum's block: litter baskets, newspaper boxes, signs, bike racks
    const ry = -Math.atan2(Sx.t[1], Sx.t[0]);
    const put = (u, v, fn) => { const [x, , z] = st(u, 0, v); A.at(x, 0, z, ry, fn); };
    for (const [u, side] of [[20, 1], [33, 1], [62, 1], [88, 1], [120, 1], [16, -1], [47, -1], [74, -1], [130, -1]]) {
      const v = side > 0 ? Sx.curbN + .55 : Sx.curbS - .55;
      if (o.furnitureFilter && !o.furnitureFilter(u, v)) continue;
      const k = Math.abs(u * 7) % 4;
      put(u, v, () => {
        if (k < 1) { // wire litter basket
          A.cyl('#2f5a36', 0, .5, 0, .3, 1, 'metal'); A.cyl('#1f2a22', 0, .98, 0, .31, .05, 'metal');
        } else if (k < 2) { // newspaper boxes
          ['#2a5aa8', '#c62828', '#e8e4da'].forEach((c, i) => { A.box(c, (i - 1) * .55, .6, 0, .5, .9, .45, 'paint'); A.box('#cfd6db', (i - 1) * .55, .9, .23, .38, .28, .02, 'glass'); A.box('#333', (i - 1) * .55, .1, 0, .5, .2, .45); });
        } else if (k < 3) { // inverted-U bike rack with a bike
          for (const dx of [-.5, .5]) { A.rod('#4a4d50', [dx - .3, 0, 0], [dx - .3, .85, 0], .03, 'metal'); A.rod('#4a4d50', [dx + .3, 0, 0], [dx + .3, .85, 0], .03, 'metal'); A.rod('#4a4d50', [dx - .3, .85, 0], [dx + .3, .85, 0], .03, 'metal'); }
          A.tyre('#111', -.55, .34, .25, .34, .04); A.tyre('#111', .5, .34, .25, .34, .04); A.rod('#1f4f8a', [-.55, .34, .25], [0, .8, .25], .02, 'metal'); A.rod('#1f4f8a', [0, .8, .25], [.5, .34, .25], .02, 'metal'); A.rod('#1f4f8a', [0, .8, .25], [.05, .4, .25], .02, 'metal');
        } else { // parking sign pole
          A.cyl('#5d6266', 0, 1.4, 0, .035, 2.8, 'metal');
          A.sign('NO PARKING 8AM-6PM', 0, 2.45, .03, .32, .45, { bg: '#f4f2ea', ink: '#c62828', size: .14 });
          A.sign('ONE WAY →', 0, 2.95, .03, .76, .25, { bg: '#111', ink: '#f4f4f4', size: .55 });
        }
      });
    }
    return cars;
  }

  // ---------------------------------------------------------------- the whole block
  // opts: { lit, shops: 'sanctum'|'village', damage, carFilter(u,v), skip(u), onWindow(disc, mat, r), night }
  function block(S, D, Sx, o = {}) {
    Sx = Sx || site(D);
    const A = kit(S);
    facades(A, Sx, o);
    // the Sanctum on its two lots: the hand-modelled front block, then the rest of the footprint
    // extruded behind it to a lower roof, cut exactly where the front block ends
    const DEPTH = 14;
    const back = [];
    for (const l of Sx.sanctum) {
      // clip each lot ring to v >= frontN + DEPTH (behind the front block)
      const U = l.U, out = [];
      for (let i = 0; i < U.length; i++) {
        const a = U[i], b = U[(i + 1) % U.length], ia = a[1] >= Sx.frontN + DEPTH, ib = b[1] >= Sx.frontN + DEPTH;
        if (ia) out.push(a);
        if (ia !== ib) { const k = (Sx.frontN + DEPTH - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, Sx.frontN + DEPTH]); }
      }
      if (out.length >= 3) back.push(out.map(([u, v]) => Sx.xz(u, v)));
    }
    back.forEach(r => A.prism('brick', '#7a4234', r, 0, 13.4, '#77736e'));
    // the front block
    let windowMesh = null;
    A.at(Sx.x, 0, Sx.z, Sx.ry, () => model(A, { W: Sx.W, depth: DEPTH, lit: o.lit ?? .6, night: o.night, open: o.open, onWindow: (disc, mat, r) => { windowMesh = { disc, mat, r }; } }));
    const cars = o.noDressing ? [] : dressing(A, Sx, o);
    const meshes = A.finish(true);
    // the Window of the Worlds' glass disc
    if (windowMesh) {
      const m = windowMesh.mat.clone(); m.emissiveIntensity = o.windowGlow ?? .12;
      const disc = new T.Mesh(windowMesh.disc, m); disc.scale.setScalar(SAN.winR);
      const p = Sx.at(0, SAN.win[1], .43); disc.position.set(...p); disc.rotation.y = Sx.ry; S.add(disc);
      Sx.windowDisc = disc;
    }
    return { A, cars, meshes };
  }


  // ---------------------------------------------------------------- planned camera loop
  // The engine swings the home view; on top of it the camera eases to each beat (an absolute pose),
  // holds, and eases back, like the film cutting in. Any pointer input hands control back.
  // ?beat=N pins beat N (0 = the wide) for review renders; ?cam= (shot.html) turns the loop off.
  function loop(S, beats, o = {}) {
    if (typeof location === 'undefined' || typeof addEventListener === 'undefined') return;
    const q = new URLSearchParams(location.search), pin = q.get('beat') == null ? null : +q.get('beat');
    const seg = o.seg || 13, lead = o.lead || 9, period = lead + beats.length * seg, ss = T.MathUtils.smoothstep;
    let live = (!matchMedia('(prefers-reduced-motion: reduce)').matches || pin != null) && q.get('cam') == null;
    addEventListener('pointerdown', () => { if (pin == null) live = false; }, { passive: true });
    const saved = { p: new T.Vector3(), q: new T.Quaternion(), fov: 0 }, mine = new T.Vector3(), look = new T.Matrix4(), bq = new T.Quaternion();
    let cam = null, held = false, k = 0, bi = -1;
    S.up(t => {
      if (cam && held && cam.position.equals(mine)) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.updateProjectionMatrix(); }
      held = false;
      if (pin != null) { bi = pin - 1; k = pin > 0 ? 1 : 0; return; }
      const u = t % period; if (u < lead) { k = 0; return; }
      const j = Math.floor((u - lead) / seg), w = u - lead - j * seg; bi = j;
      k = ss(w, 0, 3.6) * (1 - ss(w, seg - 3.6, seg));
    });
    const prev = S.cull;
    S.cull = c => {
      cam = c;
      if (live && k > 0 && beats[bi]) {
        const b = beats[bi];
        saved.p.copy(c.position); saved.q.copy(c.quaternion); saved.fov = c.fov; held = true;
        const P = V(...b.p);
        look.lookAt(P, V(...b.t), V(0, 1, 0)); bq.setFromRotationMatrix(look);
        c.position.lerp(P, k); c.quaternion.slerp(bq, k);
        if (b.fov) { c.fov = c.fov + (b.fov - c.fov) * k; c.updateProjectionMatrix(); }
        c.updateMatrixWorld(); mine.copy(c.position);
      }
      prev?.(c);
    };
  }

  // ---------------------------------------------------------------- sling-ring portal
  // A spinning ring of orange sparks; embers fly off the rim and fall. ry turns its face.
  function sparkRing(S, x, y, z, r, o = {}) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(o.rx || 0, o.ry || 0, 0); S.add(g);
    const n = Math.round(260 * Math.max(1, r)), pos = new Float32Array(n * 3), seed = [], R = K.rng(Math.round(x * 7 + z));
    for (let i = 0; i < n; i++) seed.push([R() * 2 * PI, R(), R()]);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ map: K.dotTex, color: '#ffb04a', size: o.size || .09 * Math.max(1, r * .6), transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    g.add(new T.Points(geo, mat));
    const rim = new T.Mesh(new T.TorusGeometry(r, .035 * Math.max(1, r * .5), 6, 64), new T.MeshBasicMaterial({ color: '#ffc46a', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
    g.add(rim);
    if (o.fill) { const f = new T.Mesh(new T.CircleGeometry(r * .98, 48), new T.MeshBasicMaterial({ color: o.fill, transparent: true, opacity: o.fillOp ?? .55, depthWrite: false, side: T.DoubleSide })); g.add(f); }
    K.glow(S, '#ff9a3a', r * 3.2, x, y, z, .5);
    const L = new T.PointLight('#ffa040', 2.2 * r, 10 * r, 2); g.add(L);
    S.up(t => {
      for (let i = 0; i < n; i++) {
        const [a0, k, p] = seed[i];
        if (k < .7) { const a = a0 + t * (3 + p * 2), rr = r * (1 + (p - .5) * .05); pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = Math.sin(a) * rr; pos[i * 3 + 2] = (p - .5) * .05; }
        else { // embers thrown off the rim, tangent to the spin, falling
          const u = (t * (.9 + p) + p * 7) % 1, a = a0 + t * 3, rr = r + u * r * .5, fall = u * u * r * .9;
          pos[i * 3] = Math.cos(a + u * .6) * rr; pos[i * 3 + 1] = Math.sin(a + u * .6) * rr - fall; pos[i * 3 + 2] = (p - .5) * u * .6;
        }
      }
      geo.attributes.position.needsUpdate = true; L.intensity = 2.2 * r * (.85 + .15 * Math.sin(t * 13));
    });
    return g;
  }

  return { site, block, model, kit, car, CAR, SAN, STREETS, pip, loop, sparkRing };
})();
