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
    const ownS = new Set(sanctum.map(l => l.x.toFixed(2) + ',' + l.z.toFixed(2)));
    const ry = Math.atan2(-n[0], -n[1]);
    const S0 = xz((su0 + su1) / 2, frontN);
    return D._bleecker = {
      A, t, n, uv, xz, lots, sanctum, street, frontN, frontS, curbN, curbS, su0, su1, W: su1 - su0, ry,
      x: S0[0], z: S0[1], streets: STREETS, onRoad,
      keep: (x, z) => !own.has(x.toFixed(2) + ',' + z.toFixed(2)),
      // with the street wall the city's own (districts/greenwich.js), a scene clears only the Sanctum's two lots
      keepStreet: (x, z) => !ownS.has(x.toFixed(2) + ',' + z.toFixed(2)),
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
  // soot, streaks and a mineral grain on the flat-coloured parts, as on the city's own trim (facades.js)
  const aged = (m, o) => K.facades && K.facades.weather ? K.facades.weather(m, o) : m;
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
    return once('wall' + kind, () => { const m = brickTex(kind); return aged(std(white, kind === 'stone' ? .8 : .9, 0, { map: m, bumpMap: m, bumpScale: .02, vertexColors: true }), { grain: .3, dirt: .9 }); });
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
      matte: once('m-matte', () => aged(std(white, .86), { grain: .34 })), paint: once('m-paint', () => aged(std(white, .52, .05), { grain: .22, dirt: .75 })),
      metal: once('m-metal', () => aged(std(white, .38, .7), { grain: .16, dirt: .6, rust: .7 })), glass: once('m-glass', () => std(white, .08, .25, { envMapIntensity: 1.25 })),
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
    const drum48 = once('g-drum48', () => new T.CylinderGeometry(1, 1, 1, 48));
    const cyl = (col, x, y, z, r, h, m, rx = 0, rz = 0, seg) => part(seg === 6 ? drum6 : seg === 48 ? drum48 : drum, mat(m), col, matrix(x, y, z, r, h, r, rx, 0, rz));
    // A square frustum (hipped pavilion roof): base w x d, top shrunk by k, height h.
    const frustumGeo = k => once('g-fr' + k, () => { const g = new T.BufferGeometry(), b = .5, t = .5 * k;
      const p = [-b, -.5, -b, b, -.5, -b, b, -.5, b, -b, -.5, b, -t, .5, -t, t, .5, -t, t, .5, t, -t, .5, t];
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5, 0, 3, 7, 0, 7, 4, 2, 1, 5, 2, 5, 6]);
      const n = g.toNonIndexed(); n.computeVertexNormals(); return n; });
    const frustum = (col, x, y, z, w, h, d, k, m) => part(frustumGeo(k), mat(m), col, matrix(x, y, z, w, h, d));
    // A hipped block w x h x d whose four faces all slope in by the same inset (a mansard storey).
    const hipGeo = (w, h, d, i) => once(['g-hip', w, h, d, i].map(v => typeof v === 'number' ? v.toFixed(3) : v).join(), () => { const g = new T.BufferGeometry(), a = w / 2, b = d / 2, y = h / 2, c = a - i, e = b - i;
      const p = [-a, -y, -b, a, -y, -b, a, -y, b, -a, -y, b, -c, y, -e, c, y, -e, c, y, e, -c, y, e];
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5, 0, 3, 7, 0, 7, 4, 2, 1, 5, 2, 5, 6]);
      const n = g.toNonIndexed(); n.computeVertexNormals(); return n; });
    const hipped = (col, x, y, z, w, h, d, i, m) => part(hipGeo(w, h, d, i), mat(m), col, matrix(x, y, z, 1, 1, 1));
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
        const m = kind === 'roof' ? once('m-roof', () => aged(std(white, .95, 0, { vertexColors: true, map: roofTex() }), { grain: .3 })) : wallMat(kind);
        const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = shadow; S.add(mesh); out.push(mesh);
      }
      groups.clear(); walls.clear();
      return out;
    }
    return { at, atM, box, wedgeBox, cyl, tyre, cap, oval, rod, frustum, hipped, sign, slab, prism, finish, M, matrix };
  }
  function roofTex() {
    return once('roofTex', () => { const R = rng(5); const t = tex(cv(256, 256, g => { g.fillStyle = '#9a9a96'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const v = 100 + R() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.35)`; g.fillRect(R() * 256, R() * 256, 2, 2); } g.strokeStyle = 'rgba(40,40,40,.25)'; for (let k = 0; k < 256; k += 43) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 8, 256); g.stroke(); } })); return t; });
  }

  // ---------------------------------------------------------------- the Sanctum
  // Local frame: x along the front (towards Sullivan), y up, z out to the street; the front wall
  // stands on the property line (z = 0), the body runs back to z = -depth.
  // After the films (Doctor Strange 2016 concept art and aerial plate, Infinity War close-ups of the
  // roof, No Way Home's wide shot; notes in research/sanctum-exterior.md): a Beaux-Arts mansion of
  // four storeys. A rusticated limestone ground floor with the door up two low steps between urns;
  // two tall storeys of red-brown brick dressed in pale limestone (stacked pilasters, window
  // architraves and hoods, a round rose window over the door, an arched window on a balustraded
  // balcony above it, iron balconettes); a deep bracketed cornice; and a steep verdigris copper
  // mansard storey in which the Window of the Worlds stands as a great round bronze dormer between
  // arched dormers with iron balconies. The end bay rises into a steep pavilion roof with a chimney,
  // the films' corner pavilion.
  // o: { W, depth, lit, night, open (doors open on the foyer), far (light version for distant views),
  //      onWindow(disc, mat, r) }
  const SAN = { base: .62, parlor: 5.6, f2: 10.6, f3top: 14.6, cornice: 15.6, top: 21.0, pav: 24.2, win: [0, 18.35], winR: 2.15 };
  function model(A, o = {}) {
    const W = o.W || 15.2, Dp = o.depth || 14, w2 = W / 2, lit = o.lit ?? .6, hi = !o.far;
    const { box, cyl, rod, oval, slab, cap, frustum, hipped } = A;
    const P = SAN, T0 = .5; // T0: thickness of the facade skin (the depth of every window reveal)
    const brick = '#7c4135', brickDk = '#633429', lime = '#b2aa9b', limeLt = '#c9c1b1', limeDk = '#857c6e', granite = '#6d6863',
      copper = '#33594e', copperDk = '#27463c', copperLt = '#507d6c', roofTop = '#3d403f', bronze = '#8a693a', bronzeDk = '#5c4426',
      iron = '#16181a', oak = '#2e1a12', glassC = '#253037', sashC = '#2b2a27', glow = '#ffb46a', stepC = '#9a9285';
    const warm = o.night || lit > .7;
    // bays: a wide centre bay (door, rose window, arched window, Window of the Worlds) and two each side
    const cb = 2.55, xi = cb + 1.3, xo = w2 - 1.55, wx = [-xo, -xi, xi, xo], endP = w2 - .38;

    // A storey of facade skin with real openings ([x, w, y0, y1]): piers, panels under the sills and over
    // the heads. deco(x0, x1, y0, y1) dresses each solid piece. body: also fill the storey behind it.
    function skin(kind, col, y0, y1, ops, deco, body = true) {
      const s = ops.slice().sort((a, b) => a[0] - b[0]); let x = -w2;
      const piece = (xa, xb, ya, yb) => { if (xb - xa < .01 || yb - ya < .01) return; slab(kind, col, (xa + xb) / 2, (ya + yb) / 2, -T0 / 2, xb - xa, yb - ya, T0); deco && deco(xa, xb, ya, yb); };
      for (const [cx, w, oy0, oy1] of s) { piece(x, cx - w / 2, y0, y1); piece(cx - w / 2, cx + w / 2, y0, oy0); piece(cx - w / 2, cx + w / 2, oy1, y1); x = cx + w / 2; }
      piece(x, w2, y0, y1);
      if (body) slab(kind, col, 0, (y0 + y1) / 2, -(Dp + T0) / 2, W, y1 - y0, Dp - T0);
    }
    // Glazing set back in a reveal: dark sash frames, meeting rail, mullion and glazing bars; an arched
    // head gets a fanlight and stone fill outside the arc. f: { arch, panes, fill, z, fz, fd }
    function pane(x, y0, w, h, f = {}) {
      const z = f.z ?? -.36, arch = f.arch ? w / 2 : 0, hr = h - arch, tr = f.tr ?? .7;
      box(glassC, x, y0 + h / 2, z - .03, w, h, .03, 'glass');
      if (warm) box(glow, x, y0 + h * .45, z - .08, w * .9, h * .55, .02, 'lit');
      for (const s of sides) box(sashC, x + s * (w / 2 - .04), y0 + hr / 2, z, .08, hr, .08, 'paint');
      box(sashC, x, y0 + .04, z, w, .08, .08, 'paint');
      if (!arch) box(sashC, x, y0 + h - .04, z, w, .08, .08, 'paint');
      else box(sashC, x, y0 + hr, z, w, .07, .08, 'paint');
      box(sashC, x, y0 + hr * tr, z, w, .07, .08, 'paint');
      box(sashC, x, y0 + hr / 2, z + .01, .06, hr, .06, 'paint');
      if (hi) {
        const n = f.panes || 3;
        for (let i = 1; i < n; i++) box(sashC, x, y0 + hr * tr * i / n, z + .015, w, .03, .04, 'paint');
        for (const s of sides) box(sashC, x + s * w / 4, y0 + hr * tr / 2, z + .015, .03, hr * tr, .04, 'paint');
        box(sashC, x, y0 + hr * (1 + tr) / 2, z + .015, w, .03, .04, 'paint');
      }
      if (arch) {
        const cy = y0 + hr, r = arch - .04;
        if (hi) for (let i = 1; i < 4; i++) { const a = PI * i / 4; rod(sashC, [x, cy, z], [x + Math.cos(a) * r, cy + Math.sin(a) * r, z], .022); }
        for (let i = 0; i < 10; i++) { const a0 = PI * i / 10, a1 = PI * (i + 1) / 10; rod(sashC, [x + Math.cos(a0) * r, cy + Math.sin(a0) * r, z], [x + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], .035); }
        const fz = f.fz ?? -T0 / 2, fd = f.fd ?? T0 - .02;
        for (const s of sides) for (let k = 0; k < 5; k++) { const yy = (k + .5) / 5 * arch, xx = Math.sqrt(arch * arch - yy * yy), fw = arch - xx + .03; box(f.fill || lime, x + s * (arch - fw / 2), cy + yy, fz, fw, arch / 5 + .01, fd); }
      }
    }
    // Stone architrave on the wall face: jambs, flat head or voussoir arch with keystone, sill on corbels,
    // and optionally an entablature hood on consoles (hood) with a pediment (ped).
    function surround(x, y0, w, h, f = {}) {
      const arch = f.arch ? w / 2 : 0, hr = h - arch, b = .2, pz = .1, col = f.col || limeLt;
      for (const s of sides) box(col, x + s * (w / 2 + b / 2), y0 + hr / 2, pz / 2, b, hr, pz);
      if (!arch) box(col, x, y0 + h + b / 2, pz / 2, w + 2 * b, b, pz);
      else { const n = 11; for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, r = arch + b / 2, key = i === 5; box(key ? limeLt : col, x + Math.cos(a) * r, y0 + hr + Math.sin(a) * r, pz / 2 + (key ? .04 : 0), key ? .3 : PI * r / n + .03, key ? b + .3 : b, pz + (key ? .08 : 0), 'matte', 0, 0, a - half); } }
      box(limeLt, x, y0 - .07, .12, w + .45, .14, .3);
      if (hi) for (const s of sides) box(lime, x + s * (w / 2 + .05), y0 - .23, .1, .16, .18, .2);
      if (f.key && !arch) box(limeLt, x, y0 + h + .12, pz + .03, .32, .44, .12);
      if (f.hood) {
        const yh = y0 + h + b;
        box(lime, x, yh + .14, .08, w + .5, .28, .16);
        box(limeLt, x, yh + .34, .18, w + .8, .12, .36); box(limeLt, x, yh + .43, .2, w + .7, .06, .3);
        for (const s of sides) { box(limeLt, x + s * (w / 2 + .3), yh + .02, .16, .18, .5, .3); if (hi) oval(lime, x + s * (w / 2 + .3), yh - .24, .2, .09, .12, .1); }
        if (f.ped) { const hs = (w + .8) / 2, sl = .3, rise = hs * Math.tan(sl);
          for (const s of sides) box(limeLt, x + s * hs / 2, yh + .49 + rise / 2, .18, hs / Math.cos(sl) + .05, .12, .34, 'matte', 0, 0, -s * sl);
          for (let k = 0; k < 3; k++) box(lime, x, yh + .5 + rise * (k + .5) / 3 * .9, .1, hs * 2 * (1 - (k + .5) / 3) * .95, rise / 3, .1); }
      }
    }
    function pilaster(x, y0, y1, w = .55) {
      box(lime, x, y0 + .3, .14, w + .16, .6, .28); box(limeLt, x, y0 + .62, .16, w + .22, .08, .32);
      const s0 = y0 + .66, s1 = y1 - .45;
      box(limeLt, x, (s0 + s1) / 2, .1, w, s1 - s0, .2);
      if (hi) for (const s of [-1, 0, 1]) box(lime, x + s * w * .28, (s0 + s1) / 2, .205, .05, s1 - s0 - .2, .02);
      box(lime, x, y1 - .4, .14, w + .1, .1, .26); box(limeLt, x, y1 - .22, .16, w + .3, .3, .32);
      if (hi) for (const s of sides) box(limeLt, x + s * (w / 2 + .05), y1 - .24, .3, .14, .18, .1);
    }
    function balconette(x, y, w) {
      box(limeLt, x, y - .02, .28, w + .5, .1, .56);
      if (!hi) { box(iron, x, y + .45, .54, w + .4, .8, .03); return; }
      const xa = x - w / 2 - .2, xb = x + w / 2 + .2;
      rod(iron, [xa, y + .9, .54], [xb, y + .9, .54], .022); rod(iron, [xa, y + .14, .54], [xb, y + .14, .54], .016); rod(iron, [xa, y + .78, .54], [xb, y + .78, .54], .012);
      for (let i = 0; i <= 12; i++) { const xx = xa + (xb - xa) * i / 12; rod(iron, [xx, y + .04, .54], [xx, y + .9, .54], .01); }
      for (let i = 0; i < 4; i++) lozenge(xa + (xb - xa) * (i + .5) / 4, y + .46, .54, .1, .26);
      for (const s of sides) rod(iron, [s < 0 ? xa : xb, y + .9, .54], [s < 0 ? xa : xb, y + .9, .02], .016);
    }
    // a lozenge of thin iron bar (the scrolled panels of the railings, read at a distance)
    const lozenge = (x, y, z, w, h) => { const p = [[x - w, y], [x, y + h], [x + w, y], [x, y - h]]; for (let i = 0; i < 4; i++) rod(iron, [p[i][0], p[i][1], z], [p[(i + 1) % 4][0], p[(i + 1) % 4][1], z], .009); };
    const lattice = (x, y0, y1, z, w, n) => { // iron window guard over the lower part of a ground-floor window
      if (!hi) return;
      rod(iron, [x - w / 2, y1, z], [x + w / 2, y1, z], .02); rod(iron, [x - w / 2, y0 + .08, z], [x + w / 2, y0 + .08, z], .02);
      for (let i = 0; i <= n; i++) { const xx = x - w / 2 + w * i / n; rod(iron, [xx, y0 + .02, z], [xx, y1 + .14, z], .012); box(iron, xx, y1 + .17, z, .04, .09, .04); }
      for (let i = 0; i < n; i += 2) lozenge(x - w / 2 + w * (i + 1) / n, (y0 + y1) / 2, z, .07, .2);
    };

    // ================================================================ ground floor
    const dw = 2.2, dh = 3.7, rd = .9, fd = o.open ? 4.4 : 0, dy = P.base, dTop = dy + dh;
    const gWin = [1.35, 4.3];
    skin('stone', lime, 0, P.parlor, wx.map(x => [x, 1.3, gWin[0], gWin[1]]).concat([[0, dw, 0, dTop]]),
      hi ? (xa, xb, ya, yb) => { for (let y = Math.ceil((ya + .01) / .55) * .55; y < yb - .05; y += .55) if (y > .7) box(limeDk, (xa + xb) / 2, y, .006, xb - xa, .045, .02); } : null, false);
    // body behind, carved for the door recess (and the foyer when the doors stand open)
    for (const s of sides) slab('stone', lime, s * (w2 + dw / 2) / 2, P.parlor / 2, -(Dp + T0) / 2, w2 - dw / 2, P.parlor, Dp - T0);
    slab('stone', lime, 0, (dTop + P.parlor) / 2, -(Dp + T0) / 2, dw, P.parlor - dTop, Dp - T0);
    slab('stone', lime, 0, dy / 2, -(Dp + T0) / 2, dw, dy, Dp - T0);
    slab('stone', lime, 0, (dy + dTop) / 2, -(Dp + rd + fd) / 2, dw, dh, Dp - rd - fd);
    // granite plinth, ground-floor entablature
    for (const s of sides) box(granite, s * (w2 + 1.75) / 2, .34, .04, w2 - 1.75, .68, .08);
    box(lime, 0, P.parlor - .32, .08, W + .04, .5, .16); box(limeLt, 0, P.parlor - .02, .2, W + .1, .16, .4); box(limeLt, 0, P.parlor + .08, .16, W + .06, .06, .32);
    for (const x of wx) {
      pane(x, gWin[0], 1.3, gWin[1] - gWin[0], { panes: 3 });
      surround(x, gWin[0], 1.3, gWin[1] - gWin[0], { key: true });
      lattice(x, gWin[0], gWin[0] + 1.15, -.12, 1.3, 8);
      if (hi) { box('#1d1d1d', x, .36, .085, .8, .3, .02); for (let i = 0; i < 6; i++) rod(iron, [x - .35 + i * .14, .22, .1], [x - .35 + i * .14, .5, .1], .01); }
    }
    // the steps: a stone landing in the recess, two low steps, cheek blocks with urns
    box(stepC, 0, dy / 2, (.6 - T0) / 2 - .001, 3.4, dy, .6 + T0);
    box('#a8a093', 0, dy - .01, .58, 3.42, .03, .05);
    for (const [k, z] of [[2, .775], [1, 1.125]]) { const hgt = dy * k / 3; box(stepC, 0, hgt / 2, z, 3.4, hgt, .35); box('#a8a093', 0, hgt - .01, z + .16, 3.42, .03, .05); }
    for (const s of sides) {
      const x = s * 1.95;
      box(lime, x, .55, .65, .5, 1.1, 1.3); box(limeLt, x, 1.15, .66, .62, .1, 1.42);
      if (hi) { box(limeDk, x + s * .252, .55, .65, .01, .55, .85); box(limeLt, x + s * .256, .55, .65, .01, .4, .7); }
      // urn on a pedestal
      box(lime, x, 1.38, .95, .42, .36, .42); box(limeLt, x, 1.58, .95, .48, .06, .48);
      cyl(limeLt, x, 1.7, .95, .12, .2); oval(lime, x, 2.0, .95, .3, .26, .3);
      if (hi) { cyl(limeLt, x, 2.24, .95, .3, .07); cyl(lime, x, 2.3, .95, .2, .06); oval(limeLt, x, 2.4, .95, .1, .12, .1); cyl(limeDk, x, 1.92, .95, .305, .04); }
    }
    // the portal: deep reveal, eared architrave, entablature on consoles
    for (const s of sides) { box(limeLt, s * (dw / 2 + .2), dy + dh / 2, .08, .4, dh, .16); box(limeLt, s * (dw / 2 + .26), dTop - .1, .1, .52, .2, .2); }
    box(limeLt, 0, dTop + .2, .08, dw + .8, .4, .16);
    box(lime, 0, dTop + .62, .12, dw + 1.2, .44, .2); box(limeLt, 0, dTop + .92, .28, dw + 1.6, .16, .56); box(limeLt, 0, dTop + 1.03, .3, dw + 1.5, .07, .5);
    for (const s of sides) { box(limeLt, s * (dw / 2 + .55), dTop + .35, .2, .26, .9, .4); if (hi) oval(lime, s * (dw / 2 + .55), dTop - .15, .26, .12, .16, .14); }
    if (hi) { box(limeLt, 0, dTop + .62, .25, .7, .38, .08); oval(lime, 0, dTop + .62, .3, .2, .16, .05); }
    const zd = -rd; // door plane
    // transom light over the doors
    box(glassC, 0, dTop - .38, zd - .04, dw, .7, .03, 'glass'); if (warm || o.open) box(glow, 0, dTop - .38, zd - .08, dw * .9, .6, .02, 'lit');
    box(oak, 0, dTop - .76, zd, dw, .1, .14, 'paint');
    if (hi) for (let i = 1; i < 8; i++) rod(iron, [-dw / 2 + dw * i / 8, dTop - .72, zd + .02], [-dw / 2 + dw * i / 8, dTop - .04, zd + .02], .015);
    const leafH = dh - .8;
    if (o.open) {
      // doors swung in on a lamplit foyer: panelled walls, a rug, the foot of the great stair
      const fz = zd - fd;
      box('#3a2418', 0, dy + dh / 2, fz + .05, dw + .6, dh, .1, 'paint');
      box(glow, 0, dy + dh * .6, fz + .12, dw * .7, dh * .5, .04, 'lit');
      for (const s of sides) box('#4a2e1e', s * (dw / 2 - .02), dy + dh / 2, zd - fd / 2, .06, dh, fd, 'paint');
      box('#5a2a22', 0, dy + .02, zd - fd / 2, dw * .8, .03, fd * .9, 'cloth');
      box('#2e1d14', 0, dy - .02, zd - fd / 2, dw, .05, fd, 'paint');
      for (let i = 0; i < 5; i++) box('#3d2618', .3, dy + .18 * (i + .5), fz + .5 + i * .3, dw * .6, .18, .32, 'paint');
      box('#ffcf8a', 0, dy + dh - .3, zd - fd * .5, .3, .2, .3, 'lit');
      for (const s of sides) { const th = 1.25, lw = dw / 2 - .04; box(oak, s * (dw / 2 - Math.cos(th) * lw / 2), dy + leafH / 2, zd - Math.sin(th) * lw / 2, lw, leafH, .1, 'paint', 0, s < 0 ? th : -th, 0); }
    } else {
      box('#141414', 0, dy + leafH / 2, zd - .1, dw, leafH, .05);
      for (const s of sides) {
        box(oak, s * dw / 4, dy + leafH / 2, zd, dw / 2 - .04, leafH, .1, 'paint');
        for (const y of [.62, 1.55, 2.45]) { box('#24140e', s * dw / 4, dy + y, zd + .06, dw / 2 - .3, .74, .05, 'paint'); if (hi) box('#3a2318', s * dw / 4, dy + y, zd + .085, dw / 2 - .48, .5, .05, 'paint'); }
        oval(bronze, s * .2, dy + 1.45, zd + .1, .07, .07, .07, 'metal'); box(bronze, s * .2, dy + 1.2, zd + .08, .05, .3, .04, 'metal');
      }
      box('#1a0f0a', 0, dy + leafH / 2, zd + .03, .05, leafH, .12);
    }
    // address plaque and wall lanterns
    A.sign('177A BLEECKER ST.', 2.45, 2.3, .03, .62, .3, { bg: '#5a4526', ink: '#f0d9a0', font: 'Georgia, serif', size: .3, frame: true, d: .03 });
    for (const s of sides) {
      const x = s * 2.42, y = 3.55;
      if (hi) { rod(iron, [x, y + .45, .02], [x, y + .45, .4], .02); rod(iron, [x, y + .1, .02], [x, y + .42, .36], .014); }
      box(iron, x, y + .32, .42, .26, .05, .26); box(glow, x, y + .08, .42, .2, .42, .2, 'lit'); box(iron, x, y - .16, .42, .24, .05, .24);
      if (hi) for (const dx of [-.11, .11]) for (const dz of [-.11, .11]) rod(iron, [x + dx, y - .14, .42 + dz], [x + dx, y + .3, .42 + dz], .01);
      cap(iron, x, y + .45, .42, .17, .2); oval(iron, x, y + .58, .42, .04, .06, .04);
    }

    // ================================================================ second floor (piano nobile)
    const y2 = P.parlor + .1, w2Win = [P.parlor + .85, P.parlor + .85 + 3.1], roseY = P.parlor + 2.55, roseR = 1.05;
    skin('brick', brick, y2, P.f2, wx.map(x => [x, 1.3, w2Win[0], w2Win[1]]).concat([[0, 2 * roseR + .06, roseY - roseR - .03, roseY + roseR + .03]]));
    for (const x of wx) {
      pane(x, w2Win[0], 1.3, w2Win[1] - w2Win[0], { panes: 3 });
      surround(x, w2Win[0], 1.3, w2Win[1] - w2Win[0], { hood: true, ped: Math.abs(x) < xo - .1 });
    }
    // the rose window over the door
    cyl(glassC, 0, roseY, -.39, roseR, .03, 'glass', half, 0, 48);
    if (warm) cyl(glow, 0, roseY, -.44, roseR * .9, .02, 'lit', half);
    for (const sx of sides) for (const sy of sides) for (let k = 0; k < 5; k++) { const yy = (k + .5) / 5 * roseR, xx = Math.sqrt(roseR * roseR - yy * yy), fw = roseR - xx + .06; box(limeLt, sx * (roseR + .03 - fw / 2), roseY + sy * yy, -T0 / 2, fw, roseR / 5 + .01, T0 - .02); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, key = i % 5 === 0; box(key ? limeLt : lime, Math.cos(a) * (roseR + .22), roseY + Math.sin(a) * (roseR + .22), .06 + (key ? .03 : 0), key ? .42 : .36, key ? .6 : .44, .12 + (key ? .06 : 0), 'matte', 0, 0, a + half); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; rod(limeLt, [Math.cos(a) * .32, roseY + Math.sin(a) * .32, -.34], [Math.cos(a) * roseR, roseY + Math.sin(a) * roseR, -.34], .04); }
    { const ring = (r, th, z, col, n) => { for (let i = 0; i < n; i++) { const a0 = i / n * 2 * PI, a1 = (i + 1) / n * 2 * PI; rod(col, [Math.cos(a0) * r, roseY + Math.sin(a0) * r, z], [Math.cos(a1) * r, roseY + Math.sin(a1) * r, z], th); } };
      ring(.32, .05, -.34, limeLt, 16); if (hi) ring(.72, .03, -.34, limeLt, 24); }
    // carved drops either side of the rose
    if (hi) for (const s of sides) { box(lime, s * 1.62, roseY + .35, .06, .26, .3, .12); for (let k = 0; k < 4; k++) box(lime, s * 1.62, roseY + .05 - k * .26, .06, .2 - k * .03, .2, .1); }
    // stacked pilasters
    for (const x of [-endP, -cb, cb, endP]) pilaster(x, y2, P.f2 - .1);

    // ================================================================ third floor
    box(limeLt, 0, P.f2, .14, W + .06, .3, .28); box(lime, 0, P.f2 - .21, .08, W + .02, .1, .16);
    const y3 = P.f2 + .15, w3Win = [P.f2 + .75, P.f2 + .75 + 2.75], arW = 1.7, arWin = [P.f2 + .82, P.f2 + .82 + 3.0];
    skin('brick', brick, y3, P.f3top, wx.map(x => [x, 1.3, w3Win[0], w3Win[1]]).concat([[0, arW, arWin[0], arWin[1]]]));
    for (const x of wx) {
      pane(x, w3Win[0], 1.3, w3Win[1] - w3Win[0], { panes: 3 });
      surround(x, w3Win[0], 1.3, w3Win[1] - w3Win[0], { key: true });
      balconette(x, w3Win[0], 1.3);
    }
    pane(0, arWin[0], arW, arWin[1] - arWin[0], { arch: true, panes: 3, fill: brick });
    surround(0, arWin[0], arW, arWin[1] - arWin[0], { arch: true });
    if (hi) { box(limeLt, 0, arWin[1] + .02, .16, .5, .5, .14); oval(lime, 0, arWin[1] + .02, .24, .16, .2, .06); }
    // the balustraded balcony on its consoles
    { const by = P.f2 + .72, bw = 2.9, bz = .72;
      box(limeLt, 0, by, .42, bw, .16, .84); box(lime, 0, by - .12, .38, bw - .1, .08, .76);
      for (const s of sides) { box(limeLt, s * 1.05, by - .45, .3, .24, .6, .56); if (hi) oval(lime, s * 1.05, by - .78, .34, .12, .14, .2); }
      for (const s of sides) box(limeLt, s * (bw / 2 - .12), by + .44, bz, .24, .72, .24);
      box(limeLt, 0, by + .86, bz, bw, .1, .22); box(limeLt, 0, by + .12, bz, bw - .2, .08, .2);
      if (hi) for (let i = 0; i < 9; i++) { const x = -1.12 + 2.24 * i / 8; cyl(limeLt, x, by + .3, bz, .045, .2); oval(limeLt, x, by + .52, bz, .085, .16, .085); cyl(limeLt, x, by + .73, bz, .05, .16); }
      else box(limeLt, 0, by + .46, bz, bw - .3, .7, .14); }
    for (const x of [-endP, -cb, cb, endP]) pilaster(x, y3, P.f3top);
    // corner dressing where the side walls show over the low neighbours
    for (const s of sides) { box(limeLt, s * (w2 + .02), (P.parlor + P.f3top) / 2, -.45, .05, P.f3top - P.parlor, .9); box(limeLt, s * (w2 + .03), P.f2, -.45, .06, .3, .9); }

    // ================================================================ main cornice
    box(lime, 0, P.f3top + .24, .06, W + .06, .5, .12);
    if (hi) for (let x = -w2 + .1; x < w2; x += .22) box(limeLt, x, P.f3top + .42, .18, .11, .12, .16);
    for (let x = -w2 + .3; x < w2 - .1; x += .55) { box(limeLt, x, P.f3top + .58, .38, .2, .24, .62); if (hi) box(lime, x, P.f3top + .47, .64, .14, .12, .14); }
    box(limeLt, 0, P.f3top + .78, .5, W + .3, .2, 1.02); box(lime, 0, P.f3top + .92, .54, W + .4, .1, 1.1); box(limeDk, 0, P.cornice - .02, .48, W + .3, .04, .96);

    // ================================================================ the mansard storey
    const mh = P.top - P.cornice, setb = 1.35, mz0 = -.15, mz1 = mz0 - setb, eastX = w2 - 1.9;
    hipped(copper, 0, P.cornice + mh / 2, -Dp / 2, W - .02, mh, Dp + 2 * mz0, setb);
    box(roofTop, 0, P.top + .03, -Dp / 2, W - 2 * setb, .06, Dp + 2 * mz1);
    box(copperLt, (eastX - w2 + setb) / 2, P.top - .04, mz1 + .02, eastX + w2 - setb, .14, .16);
    box(copperLt, -w2 + setb - .02, P.top - .04, -Dp / 2, .16, .14, Dp + 2 * mz1);
    // the cornice returns along both side walls (the house stands clear of its low neighbours)
    for (const s of sides) { box(lime, s * (w2 + .06), P.f3top + .24, -Dp / 2, .12, .5, Dp); box(limeLt, s * (w2 + .25), P.f3top + .78, -Dp / 2 + .25, .5, .2, Dp + .5); box(lime, s * (w2 + .28), P.f3top + .92, -Dp / 2 + .25, .56, .1, Dp + .6); }
    if (hi) {
      const sl = Math.atan2(setb, mh);
      for (let x = -w2 + setb + .1; x < eastX; x += .46) rod(copperLt, [x, P.cornice + .02, mz0 + .03], [x, P.top - .05, mz1 + .03], .016);
      for (let k = 1; k < 4; k++) { const f = k / 4, x0 = -w2 + setb * f; box(copperDk, (x0 + eastX) / 2, P.cornice + mh * f, mz0 - setb * f + .02, eastX - x0, .035, .04, 'matte', -sl); }
      // iron cresting along the curb
      for (let x = -w2 + setb + .1; x < eastX - .1; x += .3) { rod(iron, [x, P.top, mz1 + .04], [x, P.top + .5, mz1 + .04], .013); box(iron, x, P.top + .56, mz1 + .04, .07, .14, .07); }
      rod(iron, [-w2 + setb, P.top + .34, mz1 + .04], [eastX - .1, P.top + .34, mz1 + .04], .014);
      rod(iron, [-w2 + setb, P.top + .12, mz1 + .04], [eastX - .1, P.top + .12, mz1 + .04], .014);
      for (let x = -w2 + setb + .2; x < eastX - .2; x += .6) lozenge(x + .15, P.top + .23, mz1 + .04, .1, .09);
      // a skylight on the flat
      box('#7d8f96', -1, P.top + .3, -Dp / 2, 2.4, .5, 3.2, 'glass'); box(copperDk, -1, P.top + .06, -Dp / 2, 2.6, .12, 3.4);
    }
    // chimney stacks rising through the roof by the west party wall
    for (const z of [-2.4, -Dp + 2.4]) {
      const x = -(w2 - 1.75), hgt = P.top + 2.3 - P.cornice;
      slab('brick', brickDk, x, P.cornice + hgt / 2, z, 1.05, hgt, 1.6); box(limeLt, x, P.top + 2.35, z, 1.25, .16, 1.8); box(lime, x, P.top + 2.1, z, 1.15, .1, 1.7);
      for (const dz of [-.45, 0, .45]) { cyl('#8a4a3a', x, P.top + 2.65, z + dz, .13, .5); if (hi) cyl('#6a3a30', x, P.top + 2.92, z + dz, .15, .06); }
    }
    // the end pavilion: a steep hipped roof over the east bay, crested, with a chimney on top
    { const pw = 2.75, pd = 5.4, px = w2 - pw / 2, pz = mz0 - pd / 2, k = .36, ph = P.pav - P.cornice, tw = pw * k, td = pd * k;
      frustum(copper, px, P.cornice + ph / 2, pz, pw, ph, pd, k);
      box(copperLt, px, P.pav + .06, pz, tw + .1, .12, td + .1);
      if (hi) {
        const sl = Math.atan2((pw - tw) / 2, ph);
        for (let i = 1; i < 6; i++) { const xx = px - pw / 2 + pw * i / 6, xt = px - tw / 2 + tw * i / 6; rod(copperLt, [xx, P.cornice + .02, mz0 + .03], [xt, P.pav - .02, pz + td / 2 + .03], .016); }
        for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
          const n = 6; for (let i = 0; i <= n; i++) { const f = i / n, cx = px + (ax + (bx - ax) * f) * tw / 2, cz = pz + (az + (bz - az) * f) * td / 2; rod(iron, [cx, P.pav + .1, cz], [cx, P.pav + .6, cz], .013); box(iron, cx, P.pav + .66, cz, .07, .14, .07); }
        }
        void sl;
      }
      slab('brick', brickDk, px, P.pav + .9, pz, .8, 1.8, 1.0); box(limeLt, px, P.pav + 1.85, pz, .98, .14, 1.18);
      for (const dz of [-.25, .25]) cyl('#8a4a3a', px, P.pav + 2.15, pz + dz, .12, .46);
      // finials on the corners of the pavilion curb
      for (const sx of sides) for (const sz of sides) { cyl(bronzeDk, px + sx * tw / 2, P.pav + .45, pz + sz * td / 2, .03, .8, 'metal'); oval(bronze, px + sx * tw / 2, P.pav + .9, pz + sz * td / 2, .07, .1, .07, 'metal'); }
    }
    // dormers: arched lights in stone frames under copper bonnets, iron balconies on the cornice
    function dormer(x) {
      const dwd = 1.5, dhh = 2.7, ww = .9, wh = 1.75, wy0 = .5;
      A.at(x, P.cornice, 0, 0, () => {
        box(copperDk, 0, (dhh - .25) / 2, -.85, dwd, dhh - .25, 1.3);
        box(limeLt, 0, wy0 / 2, -.04, ww + .1, wy0, .32); box(limeLt, 0, (wy0 + wh + dhh - .25) / 2, -.04, ww + .1, dhh - .25 - wy0 - wh, .32);
        oval(copper, 0, dhh - .45, -.75, dwd / 2 + .06, .5, .8);
        box(copper, 0, dhh - .45, -.75, dwd + .12, .06, 1.6);
        for (const s of sides) box(limeLt, s * (dwd / 2 - .14), (dhh - .4) / 2, -.04, .28, dhh - .55, .32);
        box(limeLt, 0, wy0 - .08, .08, dwd, .16, .18);
        const n = 9; for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, r = ww / 2 + .14, key = i === 4; box(key ? limeLt : lime, Math.cos(a) * r, wy0 + wh - ww / 2 + Math.sin(a) * r, .08 + (key ? .03 : 0), key ? .22 : .2, key ? .4 : .26, .16, 'matte', 0, 0, a - half); }
        box(limeLt, 0, wy0 + wh + .2, .1, dwd + .1, .1, .22);
        pane(0, wy0, ww, wh, { arch: true, panes: 2, z: -.1, fz: -.06, fd: .2, fill: limeLt, tr: .62 });
        // the iron balcony standing on the cornice
        if (hi) {
          const xa = -dwd / 2 - .05, xb = dwd / 2 + .05, z = .62;
          rod(iron, [xa, .88, z], [xb, .88, z], .02); rod(iron, [xa, .1, z], [xb, .1, z], .016);
          for (let i = 0; i <= 10; i++) { const xx = xa + (xb - xa) * i / 10; rod(iron, [xx, .02, z], [xx, .88, z], .01); }
          for (let i = 0; i < 3; i++) lozenge(xa + (xb - xa) * (i + .5) / 3, .48, z, .12, .28);
          for (const s of sides) rod(iron, [s < 0 ? xa : xb, .88, z], [s < 0 ? xa : xb, .88, .05], .016);
        } else box(iron, 0, .45, .62, dwd + .1, .85, .03);
      });
    }
    for (const x of wx) dormer(x);
    // --- the Window of the Worlds: a round bronze dormer standing on the cornice, the Seal of the
    // Vishanti in its lattice
    const R0 = P.winR, wy = P.win[1];
    A.at(0, wy, 0, 0, () => {
      const glassMat = once('vishantiGlass', () => std('#161c21', .06, .5, { emissive: '#ffa95a', emissiveIntensity: .15, envMapIntensity: 1.6 }));
      const disc = once('vishantiDisc', () => new T.CircleGeometry(1, 64));
      o.onWindow?.(disc, glassMat, R0);
      cyl(copperDk, 0, 0, -.12, R0 + .5, 1.04, 'matte', half, 0, 48);
      const n = hi ? 64 : 28;
      const ring = (r, z, th, col) => { for (let i = 0; i < n; i++) { const a0 = i / n * 2 * PI, a1 = (i + 1) / n * 2 * PI; rod(col, [Math.cos(a0) * r, Math.sin(a0) * r, z], [Math.cos(a1) * r, Math.sin(a1) * r, z], th, 'metal'); } };
      for (let i = 0; i < n / 2; i++) { const a = (i + .5) / (n / 2) * 2 * PI, r = R0 + .34; box(bronzeDk, Math.cos(a) * r, Math.sin(a) * r, .48, 2 * PI * r / (n / 2) + .03, .62, .1, 'metal', 0, 0, a + half); }
      ring(R0 + .04, .5, .07, bronzeDk); ring(R0 + .2, .62, .12, bronze); ring(R0 + .4, .69, .14, bronze); ring(R0 + .58, .6, .12, bronzeDk); ring(R0 + .67, .45, .08, bronze);
      if (hi) {
        for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; rod(bronzeDk, [Math.cos(a) * .5, Math.sin(a) * .5, .47], [Math.cos(a) * R0, Math.sin(a) * R0, .47], .014, 'metal'); }
        for (const r of [.5, 1.05, 1.6]) { const m = Math.round(r * 24); for (let i = 0; i < m; i++) { const a0 = i / m * 2 * PI, a1 = (i + 1) / m * 2 * PI; rod(bronzeDk, [Math.cos(a0) * r, Math.sin(a0) * r, .47], [Math.cos(a1) * r, Math.sin(a1) * r, .47], .016, 'metal'); } }
      }
      // the Seal: two arcs bowing out left and right from top to bottom, two bowing up and down from
      // side to side, crossing round a curved square; the figure turned a little off true
      const rot = -.28, c = Math.cos(rot), sn = Math.sin(rot), a = .28 * R0, b = .55 * R0, yt = Math.sqrt(R0 * R0 - a * a), m = hi ? 20 : 10;
      const bar = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1]; box(bronze, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .58, Math.hypot(dx, dy) + .04, .16, .11, 'metal', 0, 0, Math.atan2(dy, dx)); };
      for (const k of [0, 1]) for (const s of sides) {
        const pts = [];
        for (let i = 0; i <= m; i++) { const t = i / m, x = s * (a + (b - a) * Math.sin(PI * t)), y = yt * Math.cos(PI * t), X = k ? y : x, Y = k ? x : y; pts.push([X * c - Y * sn, X * sn + Y * c]); }
        for (let i = 0; i < m; i++) bar(pts[i], pts[i + 1]);
      }
      if (hi) oval(bronze, 0, R0 + .72, .5, .2, .26, .12, 'metal');
    });
    // lead downpipe and leader head at the east party wall
    rod('#2a2c2e', [w2 - .12, .7, .16], [w2 - .12, P.f3top - .2, .16], .055); box('#2a2c2e', w2 - .12, P.f3top - .1, .2, .32, .32, .24);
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
