// 616 NYC | Doctor Octopus on the bridge (Spider-Man: No Way Home; 2024 in story). A grey autumn afternoon on the
// Alexander Hamilton Bridge, I-95 over the Harlem River, the Cross Bronx traffic at a dead stop. Otto Octavius has
// come up through the deck on his four arms; he stands over the eastbound lanes, two claws planted, throwing cars.
// Peter, in the Iron Spider suit with its four waldoes out, holds the administrator's car as it hangs over the south
// parapet while the suit's nanotech crawls up Ock's arms. The Washington Bridge arches beside it, the High Bridge and
// its water tower down the gorge, Highbridge Park in fall colour; the Goblin's glider comes in at the end.
// Metres. Bridge-local axes: +x along the bridge toward the Bronx, +z to the south (downstream), origin on the
// bridge axis over the middle of the river. Shared-city ground stays at y = 0; the river is set down in its gorge.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, inLand } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ZA = -800, ZB = 600, WY = -32;   // the gorge runs north (-z) to 800 m and south to 600 m, as far as the city's ground data goes
         // the Harlem River, 31 m (103 ft) under the arch crown; shared ground (the bluffs) at 0
  const DY = 4;          // the roadway: about 36 m over the water
  const HALF = 19.6;     // half the deck: 8 lanes, shoulders, median, parapets (widened 30 ft in 2009-13)
  const SPAN = 169;      // main arch, 555 ft between skewbacks
  const XE = 400;        // the deck is modelled out to here each way
  const LANES = [2.825, 6.475, 10.125, 13.775];   // lane centres from the median (3.65 m lanes from 1.0 to 15.6; shoulder to 18.95)

  // ------------------------------------------------------------------ instanced workshop (batches by geometry + finish)
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 12), drum8 = new T.CylinderGeometry(1, 1, 1, 8),
    egg = new T.SphereGeometry(1, 14, 10), rock = new T.DodecahedronGeometry(1, 0), ico = new T.IcosahedronGeometry(1, 1);
  const Mt = {
    paint: std('#fff', .5, .12), metal: std('#fff', .34, .72), matte: std('#fff', .86), conc: std('#fff', .92),
    glass: std('#fff', .07, .45, { envMapIntensity: 1.5 }), leaf: std('#fff', .95, 0, { flatShading: true }),
    lit: new T.MeshBasicMaterial({ color: '#fff' }), hot: new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
  };
  Mt.lit.userData.noShadow = Mt.hot.userData.noShadow = true;
  function kit() {
    const groups = new Map(); let M = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = M; M = M.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); M = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([M.clone().multiply(tr), new T.Color(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(cube, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, ry, rz, g = drum) => part(g, m, col, mat(x, y, z, r, h, r, rx, ry, rz));
    const ball = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(egg, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const stone = (col, x, y, z, s, ry, sy = .7) => part(rock, Mt.conc, col, mat(x, y, z, s, s * sy, s, 0, ry, 0));
    function rod(m, col, a, b, r, g = drum8) { const A = V(...a), B = V(...b), u = B.clone().sub(A), L = u.length(); if (L < 1e-4) return; part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize()), V(r, L, r))); }
    const geo = (g, m, col, x = 0, y = 0, z = 0, ry = 0, s = 1) => part(g, m, col, mat(x, y, z, s, s, s, 0, ry, 0));
    function finish(parent, shadow = true) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); });
        im.castShadow = shadow && !m.userData.noShadow; im.receiveShadow = !m.userData.noShadow; im.frustumCulled = false;
        parent.add(im);
      }
      groups.clear();
    }
    return { at, box, cyl, ball, stone, rod, geo, finish, part, mat };
  }

  // ------------------------------------------------------------------ the gorge: cut the bluffs back from the river
  // The shared city is flat (ground at 0). Around the bridge the Harlem River runs in a valley: steep wooded schist on
  // the Manhattan side (Highbridge Park), a gentler slope on the Bronx side, with the Harlem River Drive and the
  // Metro-North tracks + Major Deegan on terraces at the water. Carve convex bands out of the city's land, park, road
  // and walk polygons, then fill them with a terrain mesh.
  const ringArea = r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  // Clip a simple ring to the half-plane s * cross(b - a, p - a) >= 0. Where the ring leaves and re-enters, the
  // pieces are split apart (paired crossings along the line), so no zero-width bridges are left along the cut.
  function clipHalf(ring, a, b, s) {
    const dx = b[0] - a[0], dz = b[1] - a[1], side = p => s * (dx * (p[1] - a[1]) - dz * (p[0] - a[0])), O = [];
    let any = false, allIn = true;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], sp = side(p), sq = side(q);
      if (sp >= 0) O.push({ p, k: 0 }); else allIn = false;
      if ((sp >= 0) !== (sq >= 0)) { const u = sp / (sp - sq), x = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; O.push({ p: x, k: sp >= 0 ? 2 : 1, t: (x[0] - a[0]) * dx + (x[1] - a[1]) * dz }); any = true; }
    }
    if (!any) return allIn ? [ring] : [];
    const cross = O.map((o, i) => i).filter(i => O[i].k).sort((i, j) => O[i].t - O[j].t), partner = new Map();
    for (let i = 0; i + 1 < cross.length; i += 2) { partner.set(cross[i], cross[i + 1]); partner.set(cross[i + 1], cross[i]); }
    const out = [], seen = new Set();
    for (const st of cross) {
      if (O[st].k !== 1 || seen.has(st)) continue;
      const r = []; let cur = st, guard = 0;
      while (guard++ < O.length * 2) {
        if (O[cur].k === 1) seen.add(cur);
        r.push(O[cur].p);
        if (O[cur].k === 2) { const nx = partner.get(cur); if (nx === undefined || nx === st) break; cur = nx; }
        else cur = (cur + 1) % O.length;
        if (cur === st) break;
      }
      if (r.length > 2) out.push(r);
    }
    return out;
  }
  const toFlat = r => { const f = []; r.forEach(([x, z]) => f.push(Math.round(x * 10), Math.round(z * 10))); return f; };
  function carve(list, Q) {   // list of polygons [outer, ...holes] as flat decimetre rings; Q convex, world metres
    const s = Math.sign(ringArea(Q)), n = Q.length;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; Q.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const out = [];
    for (const poly of list) {
      const rings = poly.map(K.toPts), o = rings[0];
      let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; o.forEach(([x, z]) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); });
      if (bx1 < x0 || bx0 > x1 || bz1 < z0 || bz0 > z1) { out.push(poly); continue; }
      for (let i = 0; i < n; i++) {   // the complement of Q, cut into convex pieces: outside edge i, inside edges 0..i-1
        const clip = r => { let c = clipHalf(r, Q[i], Q[(i + 1) % n], -s); for (let j = 0; j < i && c.length; j++) c = c.flatMap(cr => clipHalf(cr, Q[j], Q[(j + 1) % n], s)); return c.filter(cr => Math.abs(ringArea(cr)) > .5); };
        const outs = clip(o); if (!outs.length) continue;
        const holes = rings.slice(1).flatMap(clip);
        for (const oc of outs) out.push([toFlat(oc), ...holes.filter(h => pip(h[0][0], h[0][1], oc)).map(toFlat)]);
      }
    }
    return out;
  }
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  function segDist(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, u = L2 ? clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L2, 0, 1) : 0; return Math.hypot(px - a[0] - dx * u, pz - a[1] - dz * u); }

  // ------------------------------------------------------------------ vehicles: extruded side profiles, instanced by type
  // Each profile is [x along the car (front +), y]; extruded across the width. Body, greenhouse (dark glass), roof skin.
  const PROF = {
    sedan: { L: 4.9, W: 1.86, r: .34, wb: 2.85, body: [[-2.45, .3], [-2.47, .66], [-2.36, .97], [-1.5, 1.02], [1.15, .95], [2.28, .8], [2.45, .62], [2.42, .3]], glass: [[-1.62, .98], [-.98, 1.43], [.28, 1.46], [1.2, .94]] },
    compact: { L: 4.35, W: 1.8, r: .32, wb: 2.6, body: [[-2.17, .3], [-2.19, .7], [-2.1, 1.0], [1.05, .94], [1.98, .82], [2.17, .62], [2.15, .3]], glass: [[-2.08, .98], [-1.85, 1.44], [.2, 1.48], [1.08, .93]] },
    suv: { L: 4.95, W: 1.95, r: .38, wb: 2.9, body: [[-2.47, .38], [-2.48, .78], [-2.45, 1.12], [1.2, 1.08], [2.3, .98], [2.47, .74], [2.45, .38]], glass: [[-2.4, 1.1], [-2.3, 1.74], [.55, 1.77], [1.25, 1.07]] },
    crossover: { L: 4.65, W: 1.88, r: .36, wb: 2.75, body: [[-2.32, .36], [-2.34, .74], [-2.25, 1.06], [1.1, 1.0], [2.15, .9], [2.32, .68], [2.3, .36]], glass: [[-2.2, 1.03], [-1.95, 1.6], [.4, 1.64], [1.15, 1.0]] },
    minivan: { L: 5.15, W: 1.98, r: .35, wb: 3.05, body: [[-2.57, .34], [-2.6, .76], [-2.55, 1.06], [1.4, 1.02], [2.4, .88], [2.57, .66], [2.55, .34]], glass: [[-2.5, 1.04], [-2.38, 1.76], [.75, 1.8], [1.6, 1.0]] },
    pickup: { L: 5.85, W: 2.0, r: .4, wb: 3.68, body: [[-2.92, .45], [-2.93, 1.15], [-.65, 1.15], [-.6, 1.18], [1.35, 1.18], [2.6, 1.12], [2.92, .86], [2.9, .45]], glass: [[-.6, 1.16], [-.48, 1.88], [.72, 1.9], [1.4, 1.16]], bed: [-2.88, -.62] },
    van: { L: 5.95, W: 2.05, r: .37, wb: 3.66, body: [[-2.97, .38], [-2.98, 2.55], [1.4, 2.6], [1.85, 1.5], [2.85, 1.08], [2.97, .7], [2.95, .38]], glass: [[1.42, 2.25], [1.86, 1.48], [1.86, 1.4], [1.3, 1.4], [1.3, 2.25]] },
    taxi: null,
  };
  PROF.taxi = PROF.sedan; PROF.police = PROF.crossover;
  const GEO = {};
  function extrudeProfile(pts, W, bevel = .05) {
    const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    const g = new T.ExtrudeGeometry(s, { depth: W - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -(W - 2 * bevel) / 2); g.rotateY(-pi / 2); return g;
  }
  function carGeo(type) {
    if (GEO[type]) return GEO[type];
    const p = PROF[type];
    const roofPts = p.glass.length === 4 ? [[p.glass[1][0] + .04, p.glass[1][1] - .02], [p.glass[1][0] + .02, p.glass[1][1] + .05], [p.glass[2][0] - .02, p.glass[2][1] + .05], [p.glass[2][0] - .06, p.glass[2][1] - .02]] : null;
    // Tumblehome: the greenhouse narrows toward the roof, and the body's shoulders roll in, so the cars stop reading as boxes.
    const belt = Math.min(...p.glass.map(q => q[1])), top = Math.max(...p.glass.map(q => q[1]));
    const taper = (g, k0, y0, y1) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const t = clamp((a.getY(i) - y0) / (y1 - y0), 0, 1); a.setX(i, a.getX(i) * (1 - k0 * t)); } g.computeVertexNormals(); return g; };
    const bodyTop = Math.max(...p.body.map(q => q[1]));
    return GEO[type] = {
      p, belt, top, body: taper(extrudeProfile(p.body, p.W, .06), .07, bodyTop - .32, bodyTop + .06),
      glass: taper(extrudeProfile(p.glass, p.W - .14, .03), .2, belt, top + .05),
      roof: roofPts ? taper(extrudeProfile(roofPts, p.W - .12, .02), .2, belt, top + .05) : null,
    };
  }
  // ---- close-range cars: lofted bodies (rounded hood, roof and flanks, cut wheel arches) and a separate greenhouse.
  // z runs along the car (front +z), x across. top: the body's top line rear to front; gl: [rear base, rear top,
  // front top, front base, roof height] of the glass.
  const SHAPE = {
    sedan: { L: 4.9, W: 1.86, r: .34, wb: 2.85, ax: .05, yb: .3, top: [[-2.45, .62], [-2.42, .86], [-2.3, .97], [-1.6, 1.0], [1.05, .97], [1.3, .93], [2.2, .8], [2.45, .6]], gl: [-1.62, -.98, .32, 1.2, 1.44] },
    compact: { L: 4.35, W: 1.8, r: .32, wb: 2.6, ax: .05, yb: .3, top: [[-2.17, .62], [-2.16, .94], [-2.05, 1.0], [1.0, .95], [1.95, .8], [2.17, .6]], gl: [-2.06, -1.82, .22, 1.06, 1.46] },
    suv: { L: 4.95, W: 1.95, r: .38, wb: 2.9, ax: .05, yb: .4, top: [[-2.47, .66], [-2.46, 1.1], [1.2, 1.08], [2.25, .98], [2.47, .72]], gl: [-2.39, -2.25, .55, 1.26, 1.78] },
    crossover: { L: 4.65, W: 1.88, r: .36, wb: 2.75, ax: .05, yb: .36, top: [[-2.32, .62], [-2.31, 1.0], [-2.15, 1.05], [1.1, 1.0], [2.1, .9], [2.32, .66]], gl: [-2.18, -1.9, .4, 1.15, 1.62] },
    minivan: { L: 5.15, W: 1.98, r: .35, wb: 3.05, ax: .1, yb: .34, top: [[-2.57, .62], [-2.56, 1.04], [1.4, 1.02], [2.35, .88], [2.57, .64]], gl: [-2.49, -2.36, .8, 1.6, 1.78] },
    pickup: { L: 5.85, W: 2.0, r: .4, wb: 3.68, ax: .1, yb: .45, top: [[-2.92, .72], [-2.91, 1.15], [-.6, 1.16], [1.35, 1.18], [2.55, 1.12], [2.92, .86]], gl: [-.56, -.46, .74, 1.4, 1.9], bed: [-2.85, -.66] },
  };
  SHAPE.taxi = SHAPE.sedan; SHAPE.police = SHAPE.crossover;
  const HI = {};
  const prof = (pts, z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i], u = (z - a) / (c - a || 1); return lerp(b, d, u); } return pts[pts.length - 1][1]; };
  // A closed loft through cross-sections (rounded rectangles), capped at both ends.
  function loft(stations) {
    const pos = [], idx = [];
    const ring = ({ z, yb, yt, hb, ht, rt, rb }) => {
      const pts = [];
      const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
      arc(hb - rb, yb + rb, rb, -pi / 2, 0, 1); arc(ht - rt, yt - rt, rt, 0, pi / 2, 2);
      arc(-ht + rt, yt - rt, rt, pi / 2, pi, 2); arc(-hb + rb, yb + rb, rb, pi, pi * 1.5, 1);
      return pts.map(([x, y]) => [x, y, z]);
    };
    const rings = stations.map(ring), n = rings[0].length;
    rings.forEach(r => r.forEach(q => pos.push(...q)));
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
    for (const [j, flip] of [[0, true], [rings.length - 1, false]]) {   // end caps: a fan from the section's centre
      const cz = rings[j][0][2], c = pos.length / 3, cy = (stations[j].yb + stations[j].yt) / 2; pos.push(0, cy, cz);
      for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; flip ? idx.push(c, b, a) : idx.push(c, a, b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function hiGeo(type) {
    if (HI[type]) return HI[type];
    const p = SHAPE[type], L2c = p.L / 2, hw0 = p.W / 2, R = p.r + .07, axles = [p.ax - p.wb / 2, p.ax + p.wb / 2];
    const zs = []; for (let z = -L2c; z < L2c - .01; z += .18) zs.push(z); zs.push(L2c);
    axles.forEach(a => { for (let d = -R; d <= R + .001; d += R / 3) zs.push(a + d); }); zs.sort((a, b) => a - b);
    const Z = zs.filter((z, i) => !i || z - zs[i - 1] > .03);
    const plan = z => { const e = Math.max(0, Math.abs(z) - (L2c - .55)) / .55; return hw0 * (1 - .13 * e * e) * (1 - .015 * (z / L2c) ** 2); };
    const body = loft(Z.map(z => {
      let yb = p.yb; axles.forEach(a => { const d = Math.abs(z - a); if (d < R) yb = Math.max(yb, p.r + Math.sqrt(R * R - d * d)); });
      const yt = prof(p.top, z), hb = plan(z), end = Math.abs(z) > L2c - .02;
      return { z, yb: Math.min(yb, yt - .1), yt: end ? yt - .06 : yt, hb: end ? hb - .1 : hb, ht: (end ? hb - .1 : hb) - .07, rt: Math.min(.2, (yt - yb) * .45), rb: .05 };
    }));
    const [zr0, zr1, zf1, zf0, roof] = p.gl, belt = z => prof(p.top, z) - .015;
    const hRoof = z => z < zr1 ? lerp(belt(zr0), roof, Math.sqrt(sm((z - zr0) / (zr1 - zr0)))) : z > zf1 ? lerp(roof, belt(zf0), sm((z - zf1) / (zf0 - zf1)) ** 1.15) : roof + .025 * Math.sin(pi * (z - zr1) / (zf1 - zr1));
    const gz = []; for (let i = 0; i <= 12; i++) gz.push(lerp(zr0, zf0, i / 12));
    const glass = loft(gz.map(z => { const b = belt(z), h = Math.max(b + .03, hRoof(z)), hb = plan(z) - .05; return { z, yb: b - .04, yt: h, hb, ht: hb * .8, rt: Math.min(.1, (h - b) * .4), rb: .01 }; }));
    const rz = []; for (let i = 0; i <= 8; i++) rz.push(lerp(zr1 + .06, zf1 - .06, i / 8));
    const roofG = loft(rz.map(z => { const h = hRoof(z) + .018, hb = (plan(z) - .05) * .8 + .015; return { z, yb: h - .08, yt: h, hb, ht: hb - .02, rt: .06, rb: .01 }; }));
    return HI[type] = { p, body, glass, roof: roofG, axles, belt, hRoof, plan };
  }
  const tyreHi = new T.CylinderGeometry(1, 1, 1, 14).rotateZ(pi / 2), hubHi = new T.CylinderGeometry(1, 1, 1, 10).rotateZ(pi / 2);
  function vehicleHi(k, col, type, o) {
    const G = hiGeo(type), p = G.p, W = p.W, [zr0, zr1, zf1, zf0, roof] = p.gl;
    k.geo(G.body, Mt.paint, col); k.geo(G.glass, Mt.glass, '#26323c'); k.geo(G.roof, Mt.paint, col);
    // pillars in body colour along the glass edges
    const side = (z, y) => (G.plan(z) - .05) * lerp(1, .8, clamp((y - G.belt(z)) / Math.max(.05, roof - G.belt(z)), 0, 1)) + .012;
    for (const sx of [-1, 1]) {
      const A0 = [sx * side(zf0 - .05, G.belt(zf0)), G.belt(zf0 - .05), zf0 - .05], A1 = [sx * side(zf1, roof), roof - .05, zf1];
      k.rod(Mt.paint, col, A0, A1, .045);
      const C0 = [sx * side(zr0 + .05, G.belt(zr0)), G.belt(zr0 + .05), zr0 + .05], C1 = [sx * side(zr1, roof), roof - .06, zr1];
      if (zr1 - zr0 > .2) k.rod(Mt.paint, col, C0, C1, type === 'sedan' || type === 'taxi' ? .12 : .06);
      const bz = lerp(zr1, zf1, type === 'minivan' ? .62 : .5);
      k.rod(Mt.paint, col, [sx * side(bz, G.belt(bz)), G.belt(bz), bz], [sx * side(bz, roof), roof - .05, bz], .05);
      if (type === 'suv' || type === 'minivan' || type === 'crossover') { const dz = lerp(zr0, zr1, .5) + .45; k.rod(Mt.paint, col, [sx * side(dz, G.belt(dz)), G.belt(dz), dz], [sx * side(dz, roof), roof - .05, dz], .06); }
      k.box(Mt.paint, col, sx * (G.plan(zf0 - .25) + .04), G.belt(zf0) + .06, zf0 - .25, .1, .07, .12);   // mirror
    }
    if (p.bed) { k.box(Mt.matte, '#1d1e20', 0, 1.0, (p.bed[0] + p.bed[1]) / 2, W - .26, .05, p.bed[1] - p.bed[0] - .08); k.box(Mt.paint, col, 0, 1.1, -.62, W - .1, .12, .06); }
    k.box(Mt.matte, '#1a1b1c', 0, p.yb - .02, p.ax, W - .22, .03, p.L - .7);   // underbody
    // wheels in their arches, with dark wells so nothing shows through
    for (const za of G.axles) {
      k.box(Mt.matte, '#0f1011', 0, p.r + .1, za, W - .3, p.r * 1.7, (p.r + .07) * 1.9);
      for (const sx of [-1, 1]) {
        k.part(tyreHi, Mt.matte, '#151515', k.mat(sx * (W / 2 - .15), p.r, za, .23, p.r, p.r));
        k.part(hubHi, Mt.metal, o.hub || '#a8adb1', k.mat(sx * (W / 2 - .03), p.r, za, .02, p.r * .62, p.r * .62));
        k.part(hubHi, Mt.matte, '#2a2c2e', k.mat(sx * (W / 2 - .02), p.r, za, .015, p.r * .2, p.r * .2));
      }
    }
    // faces: grille, headlamps wrapping the corners, tail lamps, bumpers, plates
    const fz = p.L / 2, rzE = -p.L / 2, hy = prof(p.top, fz - .12) - .14, ty = prof(p.top, rzE + .1) - .14;
    k.box(Mt.matte, '#141516', 0, hy - .1, fz - .03, W * .42, .16, .06);
    k.box(Mt.matte, '#1e1f21', 0, p.yb + .14, fz - .04, W - .12, .2, .1); k.box(Mt.matte, '#1e1f21', 0, p.yb + .14, rzE + .04, W - .12, .2, .1);
    for (const sx of [-1, 1]) {
      k.box(Mt.lit, '#f3f1ea', sx * W * .34, hy, fz - .07, W * .24, .09, .1, 0, -sx * .18, 0);
      k.box(Mt.lit, '#dfe7ef', sx * W * .43, hy - .02, fz - .2, .05, .07, .25);
      k.box(Mt.lit, o.brake ? '#ff2a1a' : '#8a0f10', sx * W * .37, ty, rzE + .05, W * .22, .1, .08, 0, sx * .15, 0);
      k.box(Mt.lit, o.brake ? '#ff2a1a' : '#7a0e10', sx * (W / 2 - .02), ty, rzE + .22, .04, .09, .28);
    }
    k.box(Mt.paint, '#e9e7dc', 0, p.yb + .3, rzE + .01, .32, .16, .02);
    if (o.door) k.at(-W / 2 + .02, 0, zf0 - .2, -o.door, () => { k.box(Mt.paint, col, -.03, (p.yb + G.belt(zf0)) / 2 + .05, -.55, .06, G.belt(zf0) - p.yb - .05, 1.1); k.box(Mt.glass, '#26323c', -.03, G.belt(zf0) + .2, -.52, .04, .36, .95); });
    if (type === 'taxi') { k.box(Mt.lit, '#fff4c8', 0, roof + .1, (zr1 + zf1) / 2, .62, .2, .26); k.box(Mt.paint, '#111', 0, .66, 0, W + .01, .05, 3.2); }
    if (type === 'police') { k.box(Mt.paint, '#1d3f8f', 0, .78, 0, W + .01, .16, 3.4); k.box(Mt.metal, '#222', 0, roof + .06, zf1 - .4, 1.25, .08, .3); }
  }
  const tyre = new T.CylinderGeometry(1, 1, 1, 8).rotateZ(pi / 2), hub = new T.CylinderGeometry(1, 1, 1, 6).rotateZ(pi / 2);
  // A car on the road at y = 0 in kit-local space, front toward +z.
  function vehicle(k, x, y, z, ry, col, type = 'sedan', o = {}) {
    k.at(x, y, z, ry, () => {
      if (type === 'truck' || type === 'flatbed' || type === 'semi' || type === 'bus') return bigRig(k, col, type, o);
      if (o.hi && SHAPE[type]) return vehicleHi(k, col, type, o);
      const G = carGeo(type), p = G.p, W = p.W;
      k.geo(G.body, Mt.paint, col);
      k.geo(G.glass, Mt.glass, '#2c3a46');
      if (G.roof) k.geo(G.roof, Mt.paint, col);
      if (p.glass.length === 4 && !o.far) {   // B- and C-pillars in body colour, leaning in with the greenhouse
        const g = p.glass, hw = (p.W - .14) / 2 * .9, h = G.top - G.belt, bx = (g[1][0] + g[2][0]) / 2 + .15;
        for (const sx of [-1, 1]) {
          k.box(Mt.paint, col, sx * hw, G.belt + h / 2, bx, .03, h, .12, 0, 0, sx * .2);
          k.box(Mt.paint, col, sx * hw, G.belt + h / 2, lerp(g[1][0], g[0][0], .25), .03, h * .95, .5, 0, 0, sx * .2);
        }
      }
      if (p.bed) { k.box(Mt.matte, '#202224', 0, 1.0, (p.bed[0] + p.bed[1]) / 2, W - .3, .06, p.bed[1] - p.bed[0] - .1); k.box(Mt.paint, col, 0, 1.08, -1.9, W - .32, .2, .04); }
      for (const sx of [-1, 1]) for (const sz of [-p.wb / 2, p.wb / 2]) {
        k.part(tyre, Mt.matte, '#141414', k.mat(sx * (W / 2 - .17), p.r, sz, .25, p.r, p.r));
        if (!o.far) k.part(hub, Mt.metal, '#9fa4a8', k.mat(sx * (W / 2 - .04), p.r, sz, .02, p.r * .62, p.r * .62));
      }
      const fz = p.body[p.body.length - 2][0], rz = p.body[1][0], hy = p.body[p.body.length - 2][1] - .02, ty = p.body[2][1] - .1;
      k.box(Mt.matte, '#1c1d1f', 0, p.r + .1, rz + .04, W + .03, .24, .2); k.box(Mt.matte, '#1c1d1f', 0, p.r + .08, fz - .04, W + .03, .22, .2);
      for (const sx of [-1, 1]) k.box(Mt.matte, '#202224', sx * (W / 2 + .005), p.r + .05, 0, .03, .15, p.wb - p.r * 2.2);
      if (!o.far) k.box(Mt.paint, '#e9e7dc', 0, p.r + .26, rz - .02, .32, .16, .03);
      for (const sx of [-1, 1]) {
        k.box(Mt.lit, '#f4f1e6', sx * W * .34, hy, fz + .01, .42, .1, .05);
        k.box(Mt.lit, o.brake ? '#ff2a1a' : '#8a0f10', sx * W * .37, ty, rz - .03, .36, .12, .05);
        if (!o.far) k.box(Mt.paint, '#15171a', sx * (W / 2 + .02), p.body[2][1] + .06, (p.glass[1][0] + p.glass[2][0]) / 2 + .7, .1, .08, .14);   // mirrors
      }
      if (o.door) k.at(-W / 2, .3, .55, -o.door, () => { k.box(Mt.paint, col, -.02, .38, -.5, .06, .7, 1.05); k.box(Mt.glass, '#141b22', -.02, .9, -.48, .04, .38, .9); });   // driver's door open
      if (type === 'taxi') { k.box(Mt.lit, '#fff4c8', 0, 1.55, -.3, .62, .2, .26); k.box(Mt.paint, '#111', 0, .66, 0, W + .01, .05, 3.2); }
      if (type === 'police') { k.box(Mt.paint, '#1d3f8f', 0, .78, 0, W + .01, .16, 3.4); k.box(Mt.metal, '#222', 0, 1.7, -.15, 1.25, .08, .3); }
    }, o.rx || 0, o.rz || 0);
  }
  function bigRig(k, col, type, o) {
    const wheel = (x, z, r = .5) => { k.part(tyre, Mt.matte, '#141414', k.mat(x, r, z, .3, r, r)); if (!o.far) k.part(hub, Mt.metal, '#a2a5a8', k.mat(x + Math.sign(x) * .16, r, z, .02, r * .6, r * .6)); };
    const cab = (z, c) => {   // a medium-duty cab-over-engine box truck / flatbed cab, front at z
      k.box(Mt.paint, c, 0, 1.55, z - 1.05, 2.35, 2.1, 2.1); k.box(Mt.paint, c, 0, .85, z - .2, 2.3, .7, .5);
      k.box(Mt.glass, '#141b22', 0, 2.0, z - .02, 2.1, .85, .06); k.box(Mt.glass, '#141b22', 0, 2.0, z - 1.0, 2.37, .7, 1.2);
      k.box(Mt.matte, '#2a2c2e', 0, .7, z + .02, 2.2, .3, .06);
      for (const sx of [-1, 1]) { k.box(Mt.lit, '#f4f1e6', sx * .85, 1.0, z + .03, .3, .16, .04); k.box(Mt.matte, '#1d1e20', sx * 1.3, 2.1, z - .3, .06, .4, .18); }
    };
    if (type === 'truck') {   // box truck
      cab(4.3, col); k.box(Mt.paint, o.box || '#ecebe6', 0, 2.25, -1.2, 2.5, 2.9, 6.5); k.box(Mt.matte, '#2b2b2b', 0, .7, -1.2, 1.4, .3, 6.6);
      k.box(Mt.metal, '#b9bcbe', 0, 2.25, -4.47, 2.46, 2.8, .04); k.box(Mt.lit, '#8a0f10', 1.1, .95, -4.5, .2, .2, .04); k.box(Mt.lit, '#8a0f10', -1.1, .95, -4.5, .2, .2, .04);
      for (const sx of [-1, 1]) { wheel(sx * 1.0, 3.0); wheel(sx * 1.0, -3.0); }
    } else if (type === 'flatbed') {   // flatbed hauling concrete pipe: the deck sits at y 1.25
      cab(5.9, col); k.box(Mt.metal, '#3a3c3f', 0, 1.1, -.6, 2.5, .25, 10.6); k.box(Mt.matte, '#1f1f1f', 0, .7, -.4, 1.2, .5, 11);
      for (const sx of [-1, 1]) { k.box(Mt.paint, '#c8a52a', sx * 1.25, 1.3, -.6, .06, .16, 10.6); for (let i = 0; i < 6; i++) k.box(Mt.metal, '#3a3c3f', sx * 1.24, 1.5, -5.4 + i * 1.9, .08, .45, .08); }
      for (const sx of [-1, 1]) { wheel(sx * 1.05, 4.6); wheel(sx * 1.05, -3.6); wheel(sx * 1.05, -4.7); }
    } else if (type === 'semi') {   // tractor + 53 ft trailer
      k.box(Mt.paint, col, 0, 1.7, 6.6, 2.5, 2.5, 2.4); k.box(Mt.paint, col, 0, 1.15, 8.3, 2.4, 1.2, 1.4); k.box(Mt.glass, '#141b22', 0, 2.35, 7.82, 2.25, .8, .05);
      k.box(Mt.paint, col, 0, 3.15, 6.2, 2.4, .5, 1.8); for (const sx of [-1, 1]) k.cyl(Mt.metal, '#b9bcbe', sx * 1.1, 2.5, 5.3, .1, 2.6);
      k.box(Mt.paint, o.box || '#f0efeb', 0, 2.65, -2.4, 2.6, 2.9, 16.2); k.box(Mt.matte, '#2b2b2b', 0, 1.0, -2.4, 1.6, .3, 16);
      for (const sx of [-1, 1]) { wheel(sx * 1.05, 8.2); wheel(sx * 1.05, 5.9); wheel(sx * 1.05, 4.8); wheel(sx * 1.05, -8.3); wheel(sx * 1.05, -9.6); }
    } else if (type === 'bus') {   // MTA articulated? no: a 40 ft local bus, white with the blue band
      k.box(Mt.paint, '#eef0ef', 0, 1.75, 0, 2.55, 2.8, 12.2); k.box(Mt.glass, '#141b22', 0, 2.0, 0, 2.57, .95, 10.6); k.box(Mt.glass, '#141b22', 0, 2.0, 6.1, 2.3, 1.6, .05);
      k.box(Mt.paint, '#1f5aa6', 0, 1.15, 0, 2.58, .22, 12.1); k.box(Mt.lit, '#ffb43a', 0, 2.95, 6.11, 1.6, .2, .03);
      for (const sx of [-1, 1]) { wheel(sx * 1.05, 4.3); wheel(sx * 1.05, -3.2); }
    }
  }
  const PAINT = ['#f2f2ef', '#f2f2ef', '#121417', '#121417', '#2b2e33', '#8e949a', '#aab0b4', '#5d6267', '#7f1a1d', '#1d3360', '#2c4a7a', '#e9e6dd', '#3f4a3d', '#4a4f55', '#b9bdc0', '#6b2427', '#c7c2b4', '#23262a'];
  const MIX = ['sedan', 'sedan', 'sedan', 'suv', 'suv', 'crossover', 'crossover', 'crossover', 'compact', 'compact', 'minivan', 'pickup', 'van', 'taxi', 'sedan', 'suv', 'truck', 'crossover', 'semi', 'van'];
  const LEN = { sedan: 4.9, compact: 4.35, suv: 4.95, crossover: 4.65, minivan: 5.15, pickup: 5.85, van: 5.95, taxi: 4.9, police: 4.65, truck: 9.3, flatbed: 12.5, semi: 19.3, bus: 12.2 };

  // A concrete drainage pipe section (the construction load), hollow, axis along x; 2.4 m long, 2.3 m across.
  const pipeGeo = (() => { const s = new T.Shape(); s.absarc(0, 0, 1.15, 0, pi * 2); const h = new T.Path(); h.absarc(0, 0, .95, 0, pi * 2, true); s.holes.push(h); return new T.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -1.2).rotateY(pi / 2); })();
  // Profiles extruded along x: an F-shape concrete barrier (parapet), a single-slope median wall.
  function extrudeX(pts, L) { const s = new T.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); return new T.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2).rotateY(pi / 2); }
  const parapetProf = [[-.25, 0], [.4, 0], [.4, 1.07], [.15, 1.07], [.1, .33], [-.25, .08]];   // road face toward -z
  const medianProf = [[-.42, 0], [.42, 0], [.37, .08], [.13, .33], [.1, 1.07], [-.1, 1.07], [-.13, .33], [-.37, .08]];

  // A canvas sign face: green panel, white border and type, optional Interstate shield.
  function signTex(lines, o = {}) {
    const w = 1024, h = Math.round(1024 * (o.h || 3.2) / (o.w || 7));
    const c = cv(w, h, g => {
      g.fillStyle = o.bg || '#0f6a3a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f4f4ee'; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32);
      let x = 60;
      if (o.shield) {
        const sx = 60, sy = 44, sw = 150, sh = 150;
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sx, sy + 20); g.quadraticCurveTo(sx + sw / 2, sy - 6, sx + sw, sy + 20); g.lineTo(sx + sw, sy + 70); g.quadraticCurveTo(sx + sw, sy + sh - 10, sx + sw / 2, sy + sh + 8); g.quadraticCurveTo(sx, sy + sh - 10, sx, sy + 70); g.closePath(); g.fill();
        g.fillStyle = '#1f3f94'; g.beginPath(); g.moveTo(sx + 8, sy + 54); g.lineTo(sx + sw - 8, sy + 54); g.lineTo(sx + sw - 8, sy + 72); g.quadraticCurveTo(sx + sw - 8, sy + sh - 16, sx + sw / 2, sy + sh - 2); g.quadraticCurveTo(sx + 8, sy + sh - 16, sx + 8, sy + 72); g.closePath(); g.fill();
        g.fillStyle = '#c8202f'; g.beginPath(); g.moveTo(sx + 8, sy + 26); g.quadraticCurveTo(sx + sw / 2, sy + 4, sx + sw - 8, sy + 26); g.lineTo(sx + sw - 8, sy + 48); g.lineTo(sx + 8, sy + 48); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 72px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.fillText(o.shield, sx + sw / 2, sy + 126);
        g.textAlign = 'left'; x = 250;
        if (o.dir) { g.font = 'bold 54px Arial, Helvetica, sans-serif'; g.fillStyle = '#f4f4ee'; g.fillText(o.dir, x, 96); }
      }
      g.fillStyle = '#f4f4ee';
      lines.forEach((t, i) => { g.font = (i === 0 && !o.shield ? 'bold ' : '') + (o.size || 76) + 'px Arial, Helvetica, sans-serif'; g.fillText(t, o.shield && i === 0 && o.dir ? x : x, (o.shield && o.dir ? 190 : 120) + i * (o.size || 76) * 1.18); });
      if (o.arrow) { g.fillStyle = '#f4f4ee'; const ax = w - 150, ay = h - 60; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - 40, ay - 70); g.lineTo(ax - 14, ay - 70); g.lineTo(ax - 14, ay - 150); g.lineTo(ax + 14, ay - 150); g.lineTo(ax + 14, ay - 70); g.lineTo(ax + 40, ay - 70); g.closePath(); g.fill(); }
      if (o.exit) { g.fillStyle = '#0f6a3a'; g.fillRect(w - 330, 0, 330, 90); g.strokeStyle = '#f4f4ee'; g.lineWidth = 8; g.strokeRect(w - 326, 4, 322, 86); g.fillStyle = '#f4f4ee'; g.font = 'bold 56px Arial'; g.fillText(o.exit, w - 300, 66); }
    });
    return tex(c);
  }
  function deckTex() {   // grooved concrete: transverse tining, slab joints, tyre polish, oil
    const c = cv(512, 512, g => {
      g.fillStyle = '#7a7873'; g.fillRect(0, 0, 512, 512);
      const R = rng(11);
      for (let i = 0; i < 9000; i++) { const v = 120 + R() * 50; g.fillStyle = `rgba(${v},${v},${v - 4},.25)`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
      for (let x = 0; x < 512; x += 4 + (R() * 3 | 0)) { g.fillStyle = 'rgba(40,40,40,.16)'; g.fillRect(x, 0, 1, 512); }   // grooves run across the lane
      g.fillStyle = 'rgba(25,25,25,.5)'; g.fillRect(0, 0, 512, 2);
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(30,28,24,.08)'; g.beginPath(); g.ellipse(R() * 512, R() * 512, 10 + R() * 40, 6 + R() * 16, 0, 0, 7); g.fill(); }
    });
    const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }

  // ------------------------------------------------------------------ Doctor Octopus's arms
  // Four telescoping arms of stacked machined vertebrae (steel with darker gaps and a gold collar every few links),
  // thick at the harness and tapering to the claw: a flared housing, three hinged pincers and the central "eye" lamp
  // (red while the arms run him; blue once Spider-Man's nanotech has them). The suit's red-and-gold nanotech creeps
  // up from the claw.
  const NANO_R = new T.Color('#a8141f'), NANO_G = new T.Color('#c99a35'), STEEL_A = new T.Color('#9aa1a6'), STEEL_B = new T.Color('#646b70'), GOLDC = new T.Color('#b58d3e');
  const vert = new T.CylinderGeometry(1, 1, 1, 12, 1).toNonIndexed();
  { const p = vert.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (Math.abs(y) > .49) { p.setX(i, p.getX(i) * .86); p.setZ(i, p.getZ(i) * .86); } } vert.computeVertexNormals(); }
  const gapG = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
  function tentacle(parent, n = 60) {
    const mSeg = new T.InstancedMesh(vert, std('#ffffff', .26, .9), n), mGap = new T.InstancedMesh(gapG, std('#ffffff', .5, .7), n);
    mSeg.castShadow = mGap.castShadow = true; mSeg.frustumCulled = mGap.frustumCulled = false;
    parent.add(mSeg, mGap);
    const claw = new T.Group(); parent.add(claw);
    const ck = kit();
    ck.cyl(Mt.metal, '#5c6267', 0, .06, 0, .15, .14); ck.cyl(Mt.metal, '#b58d3e', 0, .14, 0, .17, .04);
    ck.part(new T.CylinderGeometry(.22, .15, .22, 12, 1, true), Mt.metal, '#7d8489', ck.mat(0, .27, 0, 1, 1, 1));
    const fingers = [];
    ck.finish(claw, true);
    for (let i = 0; i < 3; i++) {
      const a = i * pi * 2 / 3, hinge = new T.Group(); hinge.position.set(Math.sin(a) * .17, .36, Math.cos(a) * .17); hinge.rotation.y = a; claw.add(hinge);
      const fk = kit();
      fk.box(Mt.metal, '#8b9297', 0, .17, 0, .07, .36, .09); fk.box(Mt.metal, '#b58d3e', 0, .01, 0, .09, .05, .1);
      const tipG = new T.Group(); tipG.position.set(0, .34, 0); hinge.add(tipG);
      const tk = kit(); tk.box(Mt.metal, '#6f767b', 0, .14, -.02, .06, .3, .07, -.25); tk.box(Mt.metal, '#3b4045', 0, .3, -.07, .045, .08, .05, -.6); tk.finish(tipG, true);
      fk.finish(hinge, true); fingers.push([hinge, tipG]);
    }
    const eyeM = new T.MeshBasicMaterial({ color: '#ff3018', toneMapped: false }); eyeM.userData.noShadow = true;
    const eye = new T.Mesh(new T.SphereGeometry(.075, 12, 8), eyeM); eye.position.y = .33; claw.add(eye);
    const halo = K.glow({ add: o => claw.add(o) }, '#ff4020', .7, 0, .36, 0, .75);
    const M = new T.Matrix4(), q = new T.Quaternion(), p = V(), tg = V(), up = V(0, 1, 0), c = new T.Color();
    let lastNano = -1;
    function paint(nano) {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), on = u > 1 - nano;
        mSeg.setColorAt(i, on ? (i % 4 === 0 ? NANO_G : NANO_R) : (i % 5 === 0 ? GOLDC : (i % 2 ? STEEL_A : c.copy(STEEL_A).lerp(STEEL_B, .25))));
        mGap.setColorAt(i, on ? NANO_G : STEEL_B);
      }
      mSeg.instanceColor.needsUpdate = mGap.instanceColor.needsUpdate = true;
    }
    function set(curve, nano = 0, grip = .3, blue = false) {
      const len = curve.getLength() / n;
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n; curve.getPointAt(u, p); curve.getTangentAt(u, tg);
        const r = .15 - .065 * u;
        q.setFromUnitVectors(up, tg); M.compose(p, q, V(r, len * .82, r)); mSeg.setMatrixAt(i, M);
        M.compose(p, q, V(r * .78, len * 1.02, r * .78)); mGap.setMatrixAt(i, M);
      }
      mSeg.instanceMatrix.needsUpdate = mGap.instanceMatrix.needsUpdate = true;
      const nq = Math.round(nano * 40) / 40; if (nq !== lastNano) { paint(nq); lastNano = nq; }
      curve.getPointAt(1, p); curve.getTangentAt(1, tg); claw.position.copy(p); claw.quaternion.setFromUnitVectors(up, tg);
      fingers.forEach(([h, t]) => { h.rotation.x = .25 + grip * .55; t.rotation.x = -.15 - grip * .9; });
      const col = blue ? '#3aa0ff' : '#ff3018'; eyeM.color.set(col); halo.material.color.set(col);
    }
    return { set, claw };
  }
  // A curve from the harness socket to the tip: out and back from his spine, a high bow, then down onto the tip.
  function armCurve(sock, side, back, tip, appr, lift = 1) {
    const p1 = sock.clone().addScaledVector(back, .55).addScaledVector(side, .55).add(V(0, .35, 0));
    const d = p1.distanceTo(tip);
    const p2 = p1.clone().lerp(tip, .38).add(V(0, (.6 + .22 * d) * lift, 0)).addScaledVector(side, d * .12);
    const ap = tip.clone().addScaledVector(appr, Math.min(1.6, .25 * d));
    const p3 = p2.clone().lerp(ap, .55).add(V(0, .3 * lift, 0));
    return new T.CatmullRomCurve3([sock.clone(), p1, p2, p3, ap, tip.clone()], false, 'centripetal', .5);
  }

  // ------------------------------------------------------------------ the Green Goblin's glider (2002 design) and rider
  function goblin(S) {
    const g = new T.Group(), k = kit(), GR = '#3f5a2e', DK = '#232a22', MET = '#545b55';
    // the bat-wing glider: a central body with turbines, swept scalloped wings, a red-lit nose
    k.box(Mt.metal, DK, 0, 0, 0, .55, .28, 1.9); k.box(Mt.metal, MET, 0, .12, -.2, .4, .12, 1.2);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) k.box(Mt.metal, i % 2 ? DK : '#2d362c', s * (.45 + i * .38), -.02 - i * .03, -.1 - i * .16, .42, .05, 1.25 - i * .2, 0, s * .18 * i, s * .08);
      k.box(Mt.metal, DK, s * 1.9, .02, -.55, .12, .22, .7, 0, s * .4, 0);
      k.cyl(Mt.metal, MET, s * .38, -.12, -.6, .14, .5, pi / 2);
    }
    k.ball(Mt.hot, '#ffdc5a', 0, -.05, .95, .1, .06, .06);
    for (const s of [-1, 1]) k.ball(Mt.hot, '#ff7a2a', s * .38, -.12, -.88, .1, .1, .03);
    // the rider, crouched: green armour, the horned mask, yellow eyes, the purple satchel
    k.at(0, .15, 0, 0, () => {
      for (const s of [-1, 1]) { k.box(Mt.paint, GR, s * .15, .32, .15, .16, .5, .18, -.4); k.box(Mt.paint, GR, s * .15, .4, -.22, .15, .45, .16, .5); }
      k.box(Mt.paint, GR, 0, .85, -.05, .46, .55, .3, .25); k.box(Mt.paint, '#4a2e52', .28, .7, -.05, .1, .26, .22);
      for (const s of [-1, 1]) { k.box(Mt.paint, GR, s * .3, .95, .1, .12, .45, .12, -.9, 0, s * .3); }
      k.ball(Mt.paint, GR, 0, 1.25, .08, .13, .15, .14);
      for (const s of [-1, 1]) { k.box(Mt.paint, GR, s * .11, 1.38, .02, .05, .16, .05, -.3, 0, s * .5); k.ball(Mt.hot, '#f2d43a', s * .05, 1.27, .2, .035, .02, .02); }
    });
    k.finish(g, false);
    const jets = [-1, 1].map(s => K.glow({ add: o => g.add(o) }, '#ff9a3a', 1.2, s * .38, -.12, -1.0, .8));
    S.add(g); return { g, jets };
  }
  function pumpkin(parent) {
    const g = new T.Group(), m = std('#d9741f', .45, .3, { emissive: '#ff6a10', emissiveIntensity: .25 });
    const b = new T.Mesh(new T.SphereGeometry(.13, 14, 10), m); b.scale.y = .86; g.add(b);
    for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.TorusGeometry(.13, .012, 4, 16), m); r.rotation.y = i * pi / 6; r.scale.y = .86; g.add(r); }
    const face = new T.Mesh(new T.CircleGeometry(.06, 3), new T.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false })); face.position.z = .128; g.add(face);
    const gl = K.glow({ add: o => g.add(o) }, '#ff8a2a', .9, 0, 0, 0, .7);
    parent.add(g); return { g, gl, m };
  }

  // ------------------------------------------------------------------ the camera loop (bridge-local)
  // A wide aerial of the jam, a push in over Spider-Man's shoulder as Ock rises, a tracking beat with the thrown car,
  // the hanging-car rescue from off the south edge, then back out as the Goblin's glider comes in.
  const SHOTS = [
    { p: [-95, 31, 205], t: [4, -3, -8], fov: 44, hold: 10, drift: .08 },
    { p: [-10.5, DY + 3.4, 17.6], t: [4.5, DY + 3.9, 7.8], fov: 46, hold: 9, drift: .05, move: 7, via: [[-58, DY + 16, 88], [-34, DY + 5, 30]] },
    { p: [22, DY + 6.4, -2], t: [-2, DY + 3.5, 8.5], end: [-7, DY + 4.0], fov: 36, hold: 9, track: 1, move: 4, via: [[-6, DY + 9, 4], [6, DY + 10, -4]] },
    { p: [-12.5, DY + 3.7, 29.5], t: [-4.5, DY + .9, 17.6], fov: 50, hold: 10, drift: .1, move: 6, via: [[-30, DY + 6.5, 8], [-26, DY + 4, 27]] },
    { p: [-95, 31, 205], t: [4, -3, -8], fov: 44, hold: 0, move: 9, via: [[-10, DY + 13, 66], [-52, 29, 150]] },
  ];
  const TOT = SHOTS.reduce((a, s, i) => a + s.hold + (i ? s.move : 0), 0);   // 64 s
  // Action timeline (loop seconds).
  // shots: wide 0-10, move 10-17, Ock rising 17-26, move 26-30, the throw 30-39, move 39-45, the rescue 45-55, out 55-64
  const TL = { sink: [9, 15], grab: [13, 16.5], rise: [16.5, 23], wind: [31, 32.3], rel: 32.8, fly: 2.6, jump: [33.0, 34.2], swap: 39.5, swat: [39.6, 40.8], tip: [40.8, 42.8], reach: [44.3, 48.3], nano: [45.5, 53], blue: 53.5, haul: [48, 54], gob: [54, 64], bomb: 57.6, land: 59.4 };

  // ------------------------------------------------------------------ the scene
  SC.bridge.build = async function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    const origLand = D.land.map(p => { const r = K.toPts(p[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; r.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { r, holes: p.slice(1).map(K.toPts), b: [x0, x1, z0, z1] }; });
    const dry = (x, z) => origLand.some(({ r, holes, b }) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && pip(x, z, r) && !holes.some(h => pip(x, z, h)));
    await SC._h.pause();
    // The bridge axis from the main-span carriageway ends (OpenStreetMap), centred over the river.
    const A = ll(40.84604, -73.93031), Bn = ll(40.84524, -73.92773), uL = Math.hypot(Bn[0] - A[0], Bn[1] - A[1]);
    const dir = [(Bn[0] - A[0]) / uL, (Bn[1] - A[1]) / uL], mid = [(A[0] + Bn[0]) / 2, (A[1] + Bn[1]) / 2];
    let w0 = null, w1 = null;
    for (let t = -300; t <= 300; t += 1) { const wet = !dry(mid[0] + dir[0] * t, mid[1] + dir[1] * t); if (wet && w0 === null) w0 = t; if (!wet && w0 !== null && w1 === null) w1 = t; }
    const tc = w0 !== null ? (w0 + (w1 ?? w0 + 110)) / 2 : 27, C0 = [mid[0] + dir[0] * tc, mid[1] + dir[1] * tc], ang = -Math.atan2(dir[1], dir[0]);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const W2 = (x, z) => [C0[0] + x * ca + z * sa, C0[1] - x * sa + z * ca];             // local -> world (x, z)
    const L2 = (x, z) => { const dx = x - C0[0], dz = z - C0[1]; return [dx * ca - dz * sa, dx * sa + dz * ca]; };   // world -> local
    const toW = p => { const [x, z] = W2(p[0], p[2]); return [x, p[1], z]; };
    const root = new T.Group(); root.position.set(C0[0], 0, C0[1]); root.rotation.y = ang;

    await SC._h.pause();
    // ---- the river's banks in local coordinates, every 25 m along the river
    const ZS = [], XL = [], XR = [];
    let guess = 0;
    for (let z = ZA - 50; z <= ZB + 50; z += 25) {
      let best = null;
      for (let x = -460; x <= 500; x += 2) {
        const [wx, wz] = W2(x, z); if (dry(wx, wz)) continue;
        let a = x; while (x <= 500 && !dry(...W2(x + 2, z))) x += 2;
        const run = [a, x + 1], c = (run[0] + run[1]) / 2;
        if (run[1] - run[0] > 40 && (!best || Math.abs(c - guess) < Math.abs((best[0] + best[1]) / 2 - guess))) best = run;
      }
      if (!best) best = [guess - 57, guess + 57];
      guess = (best[0] + best[1]) / 2; ZS.push(z); XL.push(best[0]); XR.push(best[1]);
    }
    const shore = (arr, z) => { const f = clamp((z - ZS[0]) / 25, 0, ZS.length - 1.001), i = Math.floor(f); return lerp(arr[i], arr[i + 1], f - i); };
    const xl = z => shore(XL, z), xr = z => shore(XR, z);
    await SC._h.pause();
    // ---- carve bands: Manhattan bluff (60 m: slope + Harlem River Drive terrace), Bronx (95 m: slope, Major Deegan, Metro-North)
    const GM = 60, GB = 95, SM = 36, SB = 42, TER = -26.6;
    const quads = [], edges = [];
    for (let z = ZA; z < ZB; z += 200) {
      const z1 = z + 200, c0 = (xl(z) + xr(z)) / 2, c1 = (xl(z1) + xr(z1)) / 2;
      const qm = [[xl(z) - GM, z], [c0, z], [c1, z1], [xl(z1) - GM, z1]], qb = [[c0, z], [xr(z) + GB, z], [xr(z1) + GB, z1], [c1, z1]];
      quads.push(qm, qb); edges.push([qm[0], qm[3]], [qb[1], qb[2]]);
      if (z === ZA) edges.push([qm[0], qm[1]], [qb[0], qb[1]]);
      if (z1 === ZB) edges.push([qm[3], qm[2]], [qb[2], qb[3]]);
    }
    const inQuad = (x, z) => quads.some(q => pip(x, z, q));
    const dOut = (x, z) => { let d = 1e9; for (const [a, b] of edges) d = Math.min(d, segDist(x, z, a, b)); return d; };
    const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v) * 2 - 1; };
    await SC._h.pause();
    // Terrain height in local coordinates (0 on the bluffs, the terraces at TER, the river bed under WY).
    function hgt(x, z, info) {
      if (!inQuad(x, z)) return 0;
      const L0 = xl(z), R0 = xr(z);
      if (x > L0 && x < R0) return WY - .8 - Math.min(2.5, Math.min(x - L0, R0 - x) * .3);
      const man = x <= L0, dW = man ? L0 - x : x - R0, d = dOut(x, z), sl = man ? SM : SB;
      const u = sm(d / sl), n = (noise(x * .09, z * .09) * 1.4 + noise(x * .31, z * .31) * .5) * Math.sin(pi * Math.min(1, d / sl));
      let y = TER * u + n * 2.2;
      if (dW < 4.5) y = lerp(WY + .4, y, sm(dW / 4.5));
      y *= sm(Math.min(z - ZA, ZB - z) / 170);   // the gorge eases back up to the city's ground toward the band ends, far off in the haze
      if (info) { info.man = man; info.dW = dW; info.d = d; info.slope = d < sl; }
      return Math.min(0, y);
    }
    await SC._h.pause();
    // carve the shared ground and drop what stood in the gorge
    const Qw = quads.map(q => q.map(([x, z]) => W2(x, z)));
    for (const key of ['land', 'parks', 'road', 'walk']) if (D[key]) for (const q of Qw) D[key] = carve(D[key], q);
    { const tr = []; for (let i = 0; i < D.tr.length; i += 4) { const [lx, lz] = L2(D.tr[i] / 10, D.tr[i + 1] / 10); if (!inQuad(lx, lz) && !(Math.abs(lz) < 24 && Math.abs(lx) < 430)) tr.push(D.tr[i], D.tr[i + 1], D.tr[i + 2], D.tr[i + 3]); } D.tr = tr; }

    await SC._h.pause();
    // ---- the Washington Bridge (1888) and the High Bridge (1848/1928) axes, for their corridors
    const WBa = ll(40.84794, -73.93057), WBb = ll(40.84440, -73.92331), HBa = ll(40.84242, -73.93158), HBb = ll(40.84203, -73.92737);
    const corr = (P0, P1, half, x, z) => { const dx = P1[0] - P0[0], dz = P1[1] - P0[1], Lc = Math.hypot(dx, dz), u = ((x - P0[0]) * dx + (z - P0[1]) * dz) / Lc; return u > -30 && u < Lc + 30 && Math.abs(((x - P0[0]) * dz - (z - P0[1]) * dx) / Lc) < half; };
    const keep = (x, z) => { const [lx, lz] = L2(x, z); return !inQuad(lx, lz) && !(Math.abs(lz) < 26 && Math.abs(lx) < 430) && !corr(WBa, WBb, 16, x, z) && !corr(HBa, HBb, 9, x, z); };

    S.lookAs = 'overcast';   // the film's grey autumn daylight; look.js lights it
    await SC._h.baseA(S, D, 'grey', { shadow: 90, at: toW([-4, DY, 10]), land: { wy: WY }, filter: (x, z) => keep(x, z) });
    S.near = .2; S.add(root);
    await SC._h.pause();
    // The carve splits the shared land into pieces, and lib.js raises a shore wall on every ring edge: keep only the walls
    // that face real water outside the gorge (seams and band edges have land, or the gorge terrain, on both sides).
    {
      const inBand = (x, z) => quads.some(q => pip(x, z, q)) || quads.some(q => q.some(([a, b], i) => { const [c, d] = q[(i + 1) % 4]; return segDist(x, z, [a, b], [c, d]) < 2; }));
      S.scene.traverse(m => {
        if (!m.isMesh || !m.material?.color || m.material.color.getHexString() !== '283941' || !m.geometry.index) return;
        const P = m.geometry.attributes.position, I = m.geometry.index.array, out = [];
        const drop = new Map();
        const bad = q => {
          if (drop.has(q)) return drop.get(q);
          const ax = P.getX(4 * q), az = P.getZ(4 * q), bx = P.getX(4 * q + 1), bz = P.getZ(4 * q + 1);
          const len = Math.hypot(bx - ax, bz - az) || 1, nx = (az - bz) / len * 1.5, nz = (bx - ax) / len * 1.5, mx = (ax + bx) / 2, mz = (az + bz) / 2;
          const [lx, lz] = L2(mx, mz);
          const r = inBand(lx, lz) || (dry(mx + nx, mz + nz) && dry(mx - nx, mz - nz));
          drop.set(q, r); return r;
        };
        for (let i = 0; i < I.length; i += 3) if (!bad(Math.floor(I[i] / 4))) out.push(I[i], I[i + 1], I[i + 2]);
        m.geometry.setIndex(out);
      });
    }
    const R = rng(616), k = kit();

    await SC._h.pause();
    // ================================================================ the gorge
    {
      // 3 m cells near the bridge, 6 m rows toward the band ends (far off in the haze)
      const step = 3, X0 = Math.floor((Math.min(...XL) - GM - 6) / 3) * 3, X1 = Math.ceil((Math.max(...XR) + GB + 6) / 3) * 3, ZR = [];
      for (let z = ZA; z <= ZB; z += Math.abs(z) < 450 ? 3 : 6) ZR.push(z);
      const nx = Math.round((X1 - X0) / step) + 1, nz = ZR.length;
      const H = new Float32Array(nx * nz), IN = new Uint8Array(nx * nz), info = {}, C = new Float32Array(nx * nz * 3);
      const rockC = new T.Color('#6f685d'), litter = new T.Color('#6b5233'), litter2 = new T.Color('#7c5d2c'), grass = new T.Color('#59603f'), rip = new T.Color('#8a857b'), mud = new T.Color('#4d4a40'), c = new T.Color();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = X0 + i * step, z = ZR[j], q = j * nx + i, inside = inQuad(x, z);
        IN[q] = inside; if (!inside) { H[q] = dry(...W2(x, z)) ? -.08 : WY - 3; c.copy(litter); }   // no dam across the river at the band ends
        else {
          H[q] = hgt(x, z, info);
          if (H[q] <= WY - .5) c.copy(mud);
          else if (info.dW < 4.5) c.copy(rip);
          else if (info.slope) { const r = sm((noise(x * .2, z * .2) + .3) * 1.4); c.copy(litter).lerp(litter2, hash(x, z) * .6).lerp(rockC, r * .85); }
          else c.copy(grass).lerp(litter, hash(x * .3, z * .3) * .3);
        }
        C[q * 3] = c.r; C[q * 3 + 1] = c.g; C[q * 3 + 2] = c.b;
      }
      const pos = [], col = [], idx = [], map = new Int32Array(nx * nz).fill(-1);
      const vid = q => { if (map[q] < 0) { const i = q % nx, j = (q / nx) | 0; map[q] = pos.length / 3; pos.push(X0 + i * step, H[q], ZR[j]); col.push(C[q * 3], C[q * 3 + 1], C[q * 3 + 2]); } return map[q]; };
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, cq = a + nx, d = cq + 1;
        if (!(IN[a] || IN[b] || IN[cq] || IN[d])) continue;
        if (H[a] < WY - 1.5 && H[b] < WY - 1.5 && H[cq] < WY - 1.5 && H[d] < WY - 1.5) continue;
        idx.push(vid(a), vid(cq), vid(b), vid(b), vid(cq), vid(d));
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const terr = new T.Mesh(g, std('#ffffff', .96, 0, { vertexColors: true })); terr.receiveShadow = true; terr.castShadow = true; root.add(terr);
      S.terrainH = hgt;
      await SC._h.pause();
      // Highbridge Park and the Bronx slope in fall colour: oaks, maples, tulip trees; a few still green
      const tk = kit(), FALL = ['#9a5a32', '#a8783a', '#b8973f', '#7d6534', '#8e4a2e', '#5f6a3a', '#a88f45', '#7a4329', '#4f5a33', '#93774a', '#6b5a3a', '#86612f'];
      const crown = K.leaves.clump(true), crown2 = K.leaves.clump(false), trunk = new T.CylinderGeometry(.5, .7, 1, 4, 1, true);
      const tree = (x, y, z, s, far) => {
        const cc = FALL[R() * FALL.length | 0], h = (5 + R() * 9) * s;
        tk.part(trunk, Mt.matte, '#4a3b2e', tk.mat(x, y + h * .3, z, .35 * s, h * .6, .35 * s));
        // a main mass and, near, three smaller ones round and above it, so no crown is a ball
        const g = far ? crown2 : crown, sx = .85 + R() * .35, sy = .85 + R() * .4;
        tk.part(g, K.leaves.mat, cc, tk.mat(x, y + h * .68, z, h * .27 * sx, h * .27 * sy, h * .27 / sx, R() * .4, R() * 6.28, R() * .4));
        if (!far) for (let i = 0, a = R() * 6.28; i < 3; i++, a += 2.1) { const k = .13 + R() * .07; tk.part(crown2, K.leaves.mat, cc, tk.mat(x + Math.cos(a) * h * .19, y + h * (.55 + R() * .36), z + Math.sin(a) * h * .19, h * k, h * k * .9, h * k, R() * .5, R() * 6.28, R() * .5)); }
      };
      let nt = 0;
      for (let z = ZA + 40; z < ZB - 40; z += Math.abs(z) < 450 ? 5 : 8) for (let s of [-1, 1]) {
        const L0 = xl(z), R0 = xr(z);
        for (let d = 4; d < (s < 0 ? GM : GB); d += 5) {
          const x = (s < 0 ? L0 - d : R0 + d) + (R() - .5) * 3, zz = z + (R() - .5) * 3;
          const yy = hgt(x, zz, info); if (!info.slope || info.dW < 6) continue;
          if (Math.abs(zz) < 26 && Math.abs(x) < 430) continue;   // under the deck: rubble and shade only
          if (R() < (s < 0 ? .7 : .45)) { tree(x, yy, zz, .8 + R() * .5, Math.abs(zz) > 450); nt++; }
        }
      }
      await SC._h.pause();
      // the park on the bluff tops (the city's own park polygons), within reach of the camera
      for (const p of D.parks) {
        const r = K.toPts(p[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; r.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
        const [cxl, czl] = L2((x0 + x1) / 2, (z0 + z1) / 2); if (Math.abs(czl) > 900 || Math.abs(cxl) > 700) continue;
        const A2 = (x1 - x0) * (z1 - z0);
        for (let i = 0; i < Math.min(500, A2 / 130); i++) {
          const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!pip(x, z, r)) continue;
          const [lx, lz] = L2(x, z); if (Math.abs(lz) < 26 && Math.abs(lx) < 430) continue;
          tree(lx, 0, lz, .9 + R() * .5); nt++;
        }
      }
      tk.finish(root, true);
      S.treeCount = nt;
    }

    await SC._h.pause();
    // ================================================================ the riverside: Harlem River Drive, Metro-North, the Major Deegan
    const ribbonGeo = (off, w, man) => {   // a strip along the river at a distance off from the shore
      const pos = [], uv = [], idx = [];
      for (let z = ZA + 10, i = 0; z <= ZB - 10; z += 10, i++) {
        const c = man ? xl(z) - off : xr(z) + off, c2 = man ? xl(z + 1) - off : xr(z + 1) + off, tx = 1, tz = c2 - c, Lt = Math.hypot(tx, tz), nxv = tx / Lt, nzv = -tz / Lt;
        pos.push(c - nxv * w / 2, 0, z - nzv * w / 2, c + nxv * w / 2, 0, z + nzv * w / 2); uv.push(0, z / 8, w / 8, z / 8);
        if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const strip = (off, w, man, y, m) => { const ms = new T.Mesh(ribbonGeo(off, w, man), m); ms.position.y = y; ms.receiveShadow = true; root.add(ms); return ms; };
    const asph = std('#3b3c3e', .9), ballast = std('#6d6458', .97), conc2 = std('#9b978d', .9);
    strip(13, 15.5, true, TER + .06, asph);              // Harlem River Drive, two lanes each way
    strip(10, 8, false, TER + .05, ballast);             // Metro-North Hudson Line, two tracks
    strip(38, 30, false, TER + .06, asph);               // Major Deegan Expressway, three lanes each way
    const along = (fn) => { for (let z = ZA + 20; z < ZB - 20; z += 12) fn(z); };
    along(z => {
      for (const [off, man, col, dash] of [[13, true, '#d8b43a', 0], [9.2, true, '#e8e6df', 1], [16.8, true, '#e8e6df', 1], [38, false, '#d8b43a', 0], [28.7, false, '#e8e6df', 1], [33.3, false, '#e8e6df', 1], [42.7, false, '#e8e6df', 1], [47.3, false, '#e8e6df', 1]]) {
        const c = man ? xl(z) - off : xr(z) + off, c2 = man ? xl(z + 6) - off : xr(z + 6) + off;
        k.box(Mt.paint, col, (c + c2) / 2, TER + .08, z + 3, .14, .02, dash ? 3 : 12, 0, Math.atan2(c2 - c, 6), 0);
      }
      for (const off of [8, 12]) for (const g of [-.72, .72]) { const c = xr(z) + off + g, c2 = xr(z + 12) + off + g; k.box(Mt.metal, '#5a5550', (c + c2) / 2, TER + .2, z + 6, .08, .14, 12.02, 0, Math.atan2(c2 - c, 12), 0); }
      { const c = xr(z) + 38, c2 = xr(z + 12) + 38; k.box(Mt.conc, '#a9a59b', (c + c2) / 2, TER + .5, z + 6, .6, .9, 12.02, 0, Math.atan2(c2 - c, 12), 0); }
      { const c = xl(z) - 13, c2 = xl(z + 12) - 13; k.box(Mt.conc, '#a9a59b', (c + c2) / 2, TER + .45, z + 6, .5, .8, 12.02, 0, Math.atan2(c2 - c, 12), 0); }
    });
    await SC._h.pause();
    // moving traffic on the riverside roads (the jam is up on the Cross Bronx)
    const flows = [];
    {
      const types = ['sedan', 'suv', 'crossover', 'compact'], lanesF = [[11, true, 1], [7.3, true, 1], [15, true, -1], [18.7, true, -1], [26.4, false, 1], [31, false, 1], [35.6, false, 1], [40.4, false, -1], [45, false, -1], [49.6, false, -1]];
      const ims = types.map(ty => { const G = carGeo(ty), n = 40; const b = new T.InstancedMesh(G.body, Mt.paint, n), gl = new T.InstancedMesh(G.glass, Mt.glass, n); b.castShadow = true; b.frustumCulled = gl.frustumCulled = false; root.add(b, gl); return { b, gl, n, used: 0 }; });
      const cc = new T.Color();
      for (const [off, man, sgn] of lanesF) for (let i = 0; i < 9; i++) {
        const im = ims[R() * ims.length | 0]; if (im.used >= im.n) continue;
        const id = im.used++; im.b.setColorAt(id, cc.set(PAINT[R() * PAINT.length | 0])); im.gl.setColorAt(id, cc.set('#141b22'));
        flows.push({ im, id, off, man, sgn, s: R() * (ZB - ZA - 40), v: 13 + R() * 6 });
      }
      ims.forEach(im => { im.b.count = im.gl.count = im.used; });
      const M4 = new T.Matrix4(), Q = new T.Quaternion(), P3 = V(), S1 = V(1, 1, 1), Yax = V(0, 1, 0);
      S.up((t) => {
        for (const f of flows) {
          const FL = ZB - ZA - 40, z = ZA + 20 + ((f.s + f.sgn * f.v * t) % FL + FL) % FL, c = f.man ? xl(z) - f.off : xr(z) + f.off, c2 = f.man ? xl(z + 1) - f.off : xr(z + 1) + f.off;
          P3.set(c, TER + .06, z); Q.setFromAxisAngle(Yax, Math.atan2(c2 - c, 1) + (f.sgn > 0 ? 0 : pi)); M4.compose(P3, Q, S1);
          f.im.b.setMatrixAt(f.id, M4); f.im.gl.setMatrixAt(f.id, M4);
        }
        ims.forEach(im => { im.b.instanceMatrix.needsUpdate = im.gl.instanceMatrix.needsUpdate = true; });
      });
    }

    await SC._h.pause();
    // ================================================================ the Alexander Hamilton Bridge
    const AC = -8;                                                     // the arch is centred 8 m toward Manhattan
    const dy = x => Math.abs(x) < 262 ? DY : lerp(DY, .25, sm((Math.abs(x) - 262) / 138));
    const STEEL = '#7d8b88', STEEL2 = '#6c7976', CONC = '#a6a39b';
    const groundAt = (x) => Math.min(...[-16, -8, 0, 8, 16].map(z => hgt(x, z)));
    const deckM = std('#d6d4cf', .9, 0, { map: deckTex() }); deckM.map.repeat.set(1, 1);
    const roadG = new T.PlaneGeometry(10, 37.9).rotateX(-pi / 2); { const uv = roadG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.5, uv.getY(i) * 9.5); }
    const paraG = extrudeX(parapetProf, 10), medG = extrudeX(medianProf, 10);
    const BREAK = [-7.2, -1.2];   // where the administrator's car goes through the south parapet
    for (let x0 = -XE; x0 < XE; x0 += 10) {
      const xc = x0 + 5, y = dy(xc), pitch = Math.atan2(dy(xc + 5) - dy(xc - 5), 10);
      k.at(xc, y, 0, 0, () => {
        k.box(Mt.conc, '#9c9890', 0, -.56, 0, 10.02, 1.1, 39.3);
        const hole = xc > 0 && xc < 20;
        if (!hole) k.geo(roadG, deckM, '#ffffff', 0, .004, 0);
        for (const s of [-1, 1]) {
          if (s > 0 && x0 === -10) { k.part(paraG, Mt.conc, '#b3afa5', k.mat(-8.6, 0, 19.2, .28, 1, 1)); k.part(paraG, Mt.conc, '#b3afa5', k.mat(-.6, 0, 19.2, .12, 1, 1)); }
          else k.part(paraG, Mt.conc, '#b3afa5', k.mat(0, 0, s * 19.2, 1, 1, 1, 0, s > 0 ? 0 : pi, 0));
          for (let i = 0; i < 4; i++) { const px = -3.75 + i * 2.5; if (s > 0 && x0 === -10 && px > BREAK[0] + 5 && px < BREAK[1] + 5) continue; k.box(Mt.metal, '#8d9496', px, 1.25, s * 19.35, .08, .36, .08); }
          if (!(s > 0 && x0 === -10)) { k.box(Mt.metal, '#8d9496', 0, 1.43, s * 19.35, 10.02, .07, .12); k.box(Mt.metal, '#8d9496', 0, 1.2, s * 19.35, 10.02, .05, .06); }
          // markings: yellow at the median, white edge line, dashed lane lines
          k.box(Mt.paint, '#d9b13a', 0, .012, s * 1.05, 10.02, .01, .13); k.box(Mt.paint, '#e9e7e0', 0, .012, s * 15.65, 10.02, .01, .14);
          if (!hole) for (const zl of [4.65, 8.3, 11.95]) k.box(Mt.paint, '#e9e7e0', ((xc + 400) % 12 < 6 ? -2.5 : 2.5), .012, s * zl, 3, .01, .12);
          for (const gz of [2.4, 7.2, 12, 16.8]) { k.box(Mt.paint, STEEL, 0, -2.0, s * gz, 10.02, 1.8, .3); k.box(Mt.paint, STEEL2, 0, -2.88, s * gz, 10.02, .06, .62); }
          k.box(Mt.paint, STEEL2, 0, -1.11, s * 19.05, 10.02, .55, .4);   // the fascia under the parapet
        }
        k.part(medG, Mt.conc, '#b6b2a8', k.mat(0, 0, 0, 1, 1, 1));
        k.box(Mt.paint, STEEL2, 0, -1.9, 0, .3, 1.5, 37.5);   // floor beam / diaphragm
      }, 0, pitch);
    }
    await SC._h.pause();
    // the torn-up deck where Ock came up through it: lanes 1-2 eastbound around x 11
    {
      const H0 = [8.2, 13.4], Hz = [2.2, 8.6];
      const sub = (xa, xb, za, zb) => { const w = xb - xa, d = zb - za; const g = new T.PlaneGeometry(w, d).rotateX(-pi / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4); const m = new T.Mesh(g, deckM); m.position.set((xa + xb) / 2, DY + .004, (za + zb) / 2); m.receiveShadow = true; root.add(m); };
      sub(0, 20, -18.95, Hz[0]); sub(0, 20, Hz[1], 18.95); sub(0, H0[0], Hz[0], Hz[1]); sub(H0[1], 20, Hz[0], Hz[1]);
      k.box(Mt.matte, '#141414', 10.8, DY - .6, 5.4, 5.1, 1.2, 6.3);   // the dark through the hole
      for (let i = 0; i < 26; i++) { const a = i / 26 * pi * 2, rx = Math.cos(a) * 2.8, rz = Math.sin(a) * 3.4; k.stone('#9a968e', 10.8 + rx * (1 + R() * .15), DY + .1 + R() * .3, 5.4 + rz * (1 + R() * .15), .35 + R() * .5, R() * 3, .5); }
      for (let i = 0; i < 18; i++) { const a = R() * pi * 2, r = 2.5 + R() * .6; k.rod(Mt.metal, '#5a4a3c', [10.8 + Math.cos(a) * r, DY - .3, 5.4 + Math.sin(a) * r * 1.2], [10.8 + Math.cos(a) * (r - .9 - R()), DY + .2 + R() * .8, 5.4 + Math.sin(a) * (r - .9) * 1.2], .018); }
      for (let i = 0; i < 40; i++) k.stone('#a29d94', 4 + R() * 18, DY + .08, 1.5 + R() * 13, .1 + R() * .28, R() * 3, .6);
    }
    await SC._h.pause();
    // finger joints at the ends of the arch span and of the level deck
    for (const x of [AC - 86, AC + 86, -262, 262]) k.box(Mt.metal, '#2c2d2e', x, dy(x) + .014, 0, .55, .02, 37.6);
    await SC._h.pause();
    // light poles on the median: twin davit arms, cobra-head lanterns
    for (let x = -372; x <= 385; x += 45) {   // poles at -12, 33: clear of Ock and the tracking camera
      const y = dy(x);
      k.box(Mt.metal, '#80878a', x, y + 1.12, 0, .55, .1, .55); k.cyl(Mt.metal, '#80878a', x, y + 1.07 + 6, 0, .13, 12, 0, 0, 0, drum8);
      for (const s of [-1, 1]) {
        k.rod(Mt.metal, '#80878a', [x, y + 12.6, 0], [x, y + 13.2, s * 1.4], .075); k.rod(Mt.metal, '#80878a', [x, y + 13.2, s * 1.4], [x, y + 13.05, s * 3.6], .07);
        k.box(Mt.metal, '#5d6366', x, y + 12.95, s * 4.0, .48, .2, 1.0, 0, 0, 0); k.box(Mt.lit, '#e8ecef', x, y + 12.84, s * 4.0, .36, .03, .8);
      }
    }
    await SC._h.pause();
    // overhead sign bridges: Bronx-bound at x 58 (facing Manhattan), Manhattan-bound at x -62
    const signs = [];
    const gantry = (x, s, list) => {
      const y = dy(x), face = s > 0 ? -1 : 1;
      for (const z of [s * .9, s * 19.9]) { k.cyl(Mt.metal, '#868d90', x, y + 3.9, z, .2, 7.8); k.box(Mt.metal, '#6e7578', x, y + .25, z, .8, .5, .8); }
      for (const yy of [6.9, 8.4]) k.box(Mt.metal, '#868d90', x, y + yy, s * 10.4, .18, .18, 19.4);
      for (let i = 0; i < 12; i++) { const z0 = s * (1.3 + i * 1.55); k.rod(Mt.metal, '#868d90', [x, y + 6.9, z0], [x, y + 8.4, z0 + s * 1.55], .05); }
      list.forEach(([tx, o, zc, w]) => { const m = new T.Mesh(new T.PlaneGeometry(w, 3.2), std('#ffffff', .6, 0, { map: signTex(tx, { ...o, w, h: 3.2 }), emissive: '#ffffff', emissiveIntensity: .05 })); m.position.set(x + face * .2, y + 7.65, s * zc); m.rotation.y = face > 0 ? pi / 2 : -pi / 2; root.add(m); k.box(Mt.metal, '#7a8184', x - face * .02, y + 7.65, s * zc, .2, 3.26, w + .06); signs.push(m); });
    };
    gantry(58, 1, [[['Major Deegan Expwy', 'Albany'], { shield: '87', dir: 'NORTH', exit: 'EXIT 1C', arrow: 1 }, 13.6, 7.2], [['Cross Bronx Expwy', 'New Haven'], { shield: '95', dir: 'NORTH' }, 5.4, 7.6]]);
    gantry(-62, -1, [[['George Washington Br', 'New Jersey'], { shield: '95', dir: 'SOUTH' }, 5.4, 7.6], [['Harlem River Dr', 'Amsterdam Av'], { exit: 'EXIT 1', arrow: 1, size: 82 }, 13.6, 7.2]]);

    await SC._h.pause();
    // ---- the arch: two parallel steel arches (one per carriageway), each a pair of box ribs, braced, with open spandrels
    const YS = -24.5, YC = -.6, HS = SPAN / 2;
    const arch = x => YS + (YC - YS) * (1 - ((x - AC) / HS) ** 2), depth = x => 3.2 + 1.1 * ((x - AC) / HS) ** 2;
    const RIBS = [-15.4, -4.6, 4.6, 15.4], NS = 56;
    for (const z of RIBS) for (let i = 0; i < NS; i++) {
      const xa = AC - HS + SPAN * i / NS, xb = xa + SPAN / NS, xm = (xa + xb) / 2, ya = arch(xa), yb = arch(xb), Ls = Math.hypot(xb - xa, yb - ya), rz = Math.atan2(yb - ya, xb - xa), dp = depth(xm);
      k.at(xm, (ya + yb) / 2, z, 0, () => {
        k.box(Mt.paint, STEEL, 0, 0, 0, Ls + .04, dp, 1.5);
        for (const sy of [-1, 1]) k.box(Mt.paint, STEEL2, 0, sy * dp / 2, 0, Ls + .04, .12, 1.9);
        if (i % 2 === 0) for (const sz of [-1, 1]) k.box(Mt.paint, STEEL2, 0, 0, sz * .78, .14, dp - .1, .06);
      }, 0, rz);
    }
    for (let i = 0; i <= NS; i += 2) {   // lateral bracing in each pair, struts across all four ribs
      const x = AC - HS + SPAN * i / NS, y = arch(x) + depth(x) / 2 - .3, x2 = AC - HS + SPAN * Math.min(NS, i + 2) / NS, y2 = arch(x2) + depth(x2) / 2 - .3;
      for (const [za, zb] of [[-15.4, -4.6], [4.6, 15.4]]) { if (i < NS) { k.rod(Mt.paint, STEEL2, [x, y, za], [x2, y2, zb], .14); k.rod(Mt.paint, STEEL2, [x, y, zb], [x2, y2, za], .14); } }
      k.box(Mt.paint, STEEL2, x, y - .4, 0, .4, .7, 31);
    }
    for (let j = 1; j <= 7; j++) for (const s of [-1, 1]) {   // spandrel columns every 11.6 m
      const x = AC + s * j * 11.6; if (Math.abs(x - AC) > HS - 2) continue;
      const y0 = arch(x) + depth(x) / 2, y1 = DY - 2.95, h = y1 - y0; if (h < .4) continue;
      for (const z of RIBS) { k.box(Mt.paint, STEEL, x, y0 + h / 2, z, .9, h, 1.2); k.box(Mt.paint, STEEL2, x, y1 - .15, z, 1.5, .3, 1.7); k.box(Mt.paint, STEEL2, x, y0 + .15, z, 1.5, .3, 1.7); }
      if (h > 3.5) for (const [za, zb] of [[-15.4, -4.6], [4.6, 15.4]]) { k.rod(Mt.paint, STEEL2, [x, y0 + .4, za], [x, y1 - .4, zb], .12); k.rod(Mt.paint, STEEL2, [x, y0 + .4, zb], [x, y1 - .4, za], .12); k.box(Mt.paint, STEEL2, x, y0 + h * .5, (za + zb) / 2, .35, .4, 10.8); }
    }
    for (const s of [-1, 1]) {   // skewbacks on the bank slopes, and the end towers that carry the deck over them
      const x = AC + s * (HS + 2.5), g0 = groundAt(x) - 3;
      k.box(Mt.conc, CONC, x, (g0 + YS + 1.5) / 2, 0, 9, YS + 1.5 - g0, 38);
      const xt = AC + s * (HS + 4.5), top = DY - 2.95, yb = YS + 1.4;
      for (const z of [-15.4, -4.6, 4.6, 15.4]) k.box(Mt.conc, CONC, xt, (yb + top) / 2, z, 2.6, top - yb, 2.6);
      k.box(Mt.conc, CONC, xt, top - 1.1, 0, 3, 2.2, 39); k.box(Mt.conc, CONC, xt, (yb + top) / 2, 0, 1.2, 3, 31);
    }
    await SC._h.pause();
    // approach spans: concrete pier bents every 34 m out to the deck ends
    for (const s of [-1, 1]) for (let j = 1; ; j++) {
      const x = AC + s * (HS + 4.5 + j * 34); if (Math.abs(x) > XE - 6) break;
      const g0 = groundAt(x) - .5, top = dy(x) - 2.95 - 1.6; if (top - g0 < .3) continue;
      for (const z of [-13, 0, 13]) k.box(Mt.conc, CONC, x, (g0 + top) / 2, z, 2.2, top - g0, 2.2);
      k.box(Mt.conc, CONC, x, top + .8, 0, 2.6, 1.6, 38.6);
    }

    await SC._h.pause();
    // ================================================================ the Washington Bridge (1888), just upstream
    // Two 510 ft two-hinged steel arches of six riveted plate-girder ribs (13 ft deep, 14 ft apart) on granite piers,
    // the west arch over the river, the east one over the railroad and the Major Deegan; masonry arch approaches;
    // an 80 ft deck with cornices and balustrades; 134 ft clearance.
    const bridgeFrame = (Pa, Pb) => {
      const dx = Pb[0] - Pa[0], dz = Pb[1] - Pa[1], Lb = Math.hypot(dx, dz), ux = dx / Lb, uz = dz / Lb;
      const at = s => { const [lx, lz] = L2(Pa[0] + ux * s, Pa[1] + uz * s); return [lx, lz]; };
      let a0 = null, a1 = null;
      for (let s = 0; s <= Lb; s += 1) { const [lx, lz] = at(s), wet = lx > xl(lz) && lx < xr(lz); if (wet && a0 === null) a0 = s; if (!wet && a0 !== null && a1 === null) a1 = s; }
      const g = new T.Group(); g.position.set(Pa[0], 0, Pa[1]); g.rotation.y = -Math.atan2(uz, ux); S.add(g);
      const gnd = (s, p) => { const wx = Pa[0] + ux * s - uz * p, wz = Pa[1] + uz * s + ux * p, [lx, lz] = L2(wx, wz); return hgt(lx, lz); };
      return { g, Lb, a0: a0 ?? Lb * .4, a1: a1 ?? Lb * .55, gnd, at };
    };
    {
      const F = bridgeFrame(WBa, WBb), wk = kit(), WD = 12.8, ST = '#4e5753', ST2 = '#3f4744', GR = '#b7b09f', GR2 = '#a39c8b';
      const sM = F.a0 - 5, sC = sM + 6 + 155 + 6, sE = sC + 6 + 155 + 6, Lb = F.Lb;
      const wy = s => s < sM - 6 ? lerp(.3, WD, sm(s / (sM - 6))) : s > sE + 6 ? lerp(WD, .3, sm((s - sE - 6) / (Lb - sE - 6))) : WD;
      for (let s = 0; s < Lb; s += 8) {
        const sc = s + 4, y = wy(sc), pitch = Math.atan2(wy(sc + 4) - wy(sc - 4), 8);
        wk.at(sc, y, 0, 0, () => {
          wk.box(Mt.conc, '#8f8b84', 0, -.6, 0, 8.04, 1.2, 24.4); wk.box(Mt.matte, '#46474a', 0, .01, 0, 8.04, .04, 18.6);
          wk.box(Mt.conc, '#b8b2a5', 0, .12, 0, 8.04, .24, .8);
          for (const p of [-1, 1]) {
            wk.box(Mt.conc, '#9e988b', 0, .12, p * 10.8, 8.04, .24, 2.6);
            wk.box(Mt.paint, GR, 0, -.95, p * 12.35, 8.04, .9, .5); wk.box(Mt.paint, GR2, 0, -.45, p * 12.5, 8.04, .25, .6);   // the cornice
            for (let i = 0; i < 4; i++) wk.box(Mt.paint, GR2, -3 + i * 2, -1.5, p * 12.45, .3, .3, .4);                          // modillions
            wk.box(Mt.metal, '#2f3533', 0, 1.1, p * 12.1, 8.04, .08, .1); wk.box(Mt.metal, '#2f3533', 0, .3, p * 12.1, 8.04, .08, .1);
            for (let i = 0; i < 4; i++) wk.box(Mt.metal, '#2f3533', -3 + i * 2, .7, p * 12.1, .1, 1.1, .1);
            wk.box(Mt.matte, '#7b8180', 0, 1.9, p * 12.1, 8.04, 1.5, .03);   // chain-link above the old balustrade
          }
        }, 0, pitch);
      }
      // the ribs
      const span = 155, YSw = WD - 30, YCw = WD - 1.2 - 2.2, archW = (s, s0) => YSw + (YCw - YSw) * (1 - ((s - s0 - span / 2) / (span / 2)) ** 2);
      for (const s0 of [sM + 6, sC + 6]) {
        for (const p of [-10.75, -6.45, -2.15, 2.15, 6.45, 10.75]) for (let i = 0; i < 44; i++) {
          const a = s0 + span * i / 44, b = a + span / 44, ya = archW(a, s0), yb = archW(b, s0);
          wk.at((a + b) / 2, (ya + yb) / 2, p, 0, () => { wk.box(Mt.paint, ST, 0, 0, 0, Math.hypot(b - a, yb - ya) + .04, 4, .5); for (const sy of [-1, 1]) wk.box(Mt.paint, ST2, 0, sy * 2, 0, Math.hypot(b - a, yb - ya) + .04, .1, .9); }, 0, Math.atan2(yb - ya, b - a));
        }
        for (let s = s0 + 4.6; s < s0 + span - 2; s += 4.6) {
          const y0 = archW(s, s0) + 2, y1 = WD - 1.3, h = y1 - y0;
          if (h > .4) for (const p of [-10.75, -6.45, -2.15, 2.15, 6.45, 10.75]) wk.box(Mt.paint, ST, s, y0 + h / 2, p, .35, h, .35);
          if (h > 2.5) wk.box(Mt.paint, ST2, s, y0 + h * .5, 0, .25, .3, 21.5);
          wk.box(Mt.paint, ST2, s, archW(s, s0) + 1.6, 0, .3, .4, 21.5);
          if (Math.round((s - s0) / 4.6) % 2) for (const [pa, pb] of [[-10.75, -6.45], [-6.45, -2.15], [-2.15, 2.15], [2.15, 6.45], [6.45, 10.75]]) wk.rod(Mt.paint, ST2, [s - 2.3, archW(s - 2.3, s0) + 1.8, pa], [s + 2.3, archW(s + 2.3, s0) + 1.8, pb], .08);
        }
      }
      // the three granite main piers with their balconies
      for (const s of [sM, sC, sE]) {
        const g0 = Math.min(F.gnd(s, -12), F.gnd(s, 0), F.gnd(s, 12)) - 2;
        wk.box(Mt.conc, GR, s, (g0 + WD - 1.2) / 2, 0, 12, WD - 1.2 - g0, 29);
        wk.box(Mt.conc, GR2, s, YSw + 1, 0, 13, 1.2, 30); wk.box(Mt.conc, GR2, s, WD - 1.6, 0, 13.4, .8, 31);
        for (const p of [-1, 1]) for (let i = 0; i < 6; i++) wk.box(Mt.conc, GR, s - 5 + i * 2, WD + .55, p * 15, .35, 1.1, .35);
        for (const p of [-1, 1]) wk.box(Mt.conc, GR, s, WD + 1.15, p * 15, 12.6, .2, .45);
      }
      // masonry arch approaches: granite piers and round-arched spandrel walls
      const bayG = (() => { const sh = new T.Shape(); sh.moveTo(-9, -9.5); sh.lineTo(-7, -9.5); sh.absarc(0, -9.5, 7, pi, 0, true); sh.lineTo(9, -9.5); sh.lineTo(9, 0); sh.lineTo(-9, 0); sh.closePath(); return new T.ExtrudeGeometry(sh, { depth: 22.6, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -11.3); })();
      for (const [sa, sb] of [[8, sM - 6], [sE + 6, Lb - 8]]) for (let s = sa; s + 18 <= sb + 1; s += 18) {
        const sc = s + 9, top = wy(sc) - 1.2; if (top < 4) continue;
        wk.at(sc, top, 0, 0, () => wk.geo(bayG, Mt.conc, GR), 0, Math.atan2(wy(sc + 9) - wy(sc - 9), 18));
        for (const se of [s, s + 18]) { const yb = Math.min(F.gnd(se, -10), F.gnd(se, 10)) - 1, yt = wy(se) - 1.2 - 9.5; if (yt - yb > .2) wk.box(Mt.conc, GR2, se, (yb + yt) / 2, 0, 4, yt - yb, 22.6); }
      }
      // light traffic, slowed by the jam next door
      for (let i = 0; i < 34; i++) {
        const s = 20 + R() * (Lb - 40), p = (R() < .5 ? -1 : 1) * (2.2 + (R() * 2 | 0) * 3.2 + 1.2), ty = MIX[R() * 12 | 0];
        vehicle(wk, s, wy(s) + .02, p, p > 0 ? pi / 2 : -pi / 2, ty === 'taxi' ? '#f2c21b' : PAINT[R() * PAINT.length | 0], ty === 'semi' || ty === 'truck' ? 'van' : ty, { far: 1 });
      }
      wk.finish(F.g, true);
      S.label('Washington Bridge', ...(() => { const P = [WBa[0] + (WBb[0] - WBa[0]) * (sC / Lb), WBa[1] + (WBb[1] - WBa[1]) * (sC / Lb)]; return [P[0], WD + 16, P[1]]; })());
    }
    await SC._h.pause();
    // ================================================================ the High Bridge (1848; steel arch 1928) and its water tower
    {
      const F = bridgeFrame(HBa, HBb), hk = kit(), HD = WY + 43, GR = '#b3ab9a', GR2 = '#9f9785', ST = '#8a8f8b';
      const mid = (F.a0 + F.a1) / 2, span = 137, s0 = mid - span / 2, s1 = mid + span / 2, Lb = F.Lb;
      for (let s = -20; s < Lb + 10; s += 8) {
        hk.box(Mt.conc, '#a79f8f', s + 4, HD - .5, 0, 8.04, 1, 7.4); hk.box(Mt.matte, '#8c857a', s + 4, HD + .01, 0, 8.04, .03, 5.6);
        for (const p of [-1, 1]) { hk.box(Mt.metal, '#2e3331', s + 4, HD + 1.15, p * 3.55, 8.04, .06, .06); for (let i = 0; i < 4; i++) hk.box(Mt.metal, '#2e3331', s + 1 + i * 2, HD + .6, p * 3.55, .05, 1.15, .05); hk.box(Mt.metal, '#2e3331', s + 4, HD + 2.2, p * 3.6, 8.04, .05, .05); hk.box(Mt.matte, '#808683', s + 4, HD + 1.7, p * 3.6, 8.04, 1, .02); }
      }
      const YSh = WY + 5, YCh = HD - 3.3, ar = s => YSh + (YCh - YSh) * (1 - ((s - mid) / (span / 2)) ** 2);
      for (const p of [-2.8, 2.8]) for (let i = 0; i < 40; i++) {
        const a = s0 + span * i / 40, b = a + span / 40;
        for (const off of [0, 2.4]) hk.at((a + b) / 2, (ar(a) + ar(b)) / 2 + off, p, 0, () => hk.box(Mt.paint, ST, 0, 0, 0, Math.hypot(b - a, ar(b) - ar(a)) + .04, .5, .6), 0, Math.atan2(ar(b) - ar(a), b - a));
        hk.rod(Mt.paint, ST, [a, ar(a), p], [b, ar(b) + 2.4, p], .07);
      }
      for (let s = s0 + 6; s < s1 - 4; s += 6) { const y0 = ar(s) + 2.6, h = HD - 1 - y0; if (h > .3) for (const p of [-2.8, 2.8]) hk.box(Mt.paint, ST, s, y0 + h / 2, p, .3, h, .3); hk.box(Mt.paint, ST, s, ar(s) + 1.2, 0, .25, .3, 5.8); }
      // the granite arches either side, on piers 20 x 40 ft
      for (const [sa, sb] of [[-12, s0], [s1, Lb + 4]]) for (let s = sa; s < sb - 2; s += 15.2) {
        const g0 = Math.min(F.gnd(s, -3), F.gnd(s, 3)) - 1, top = HD - 1;
        hk.box(Mt.conc, GR2, s, (g0 + top) / 2, 0, 6.1, top - g0, 7.6);
        if (s + 15.2 < sb + 1) { hk.box(Mt.conc, GR, s + 7.6, top - 1.7, 0, 15.2, 3.4, 7.4); hk.part(new T.TorusGeometry(4.55, .9, 5, 14, pi), Mt.conc, GR2, hk.mat(s + 7.6, top - 3.4, 0, 1, 1, 7.4 / 1.8)); }
      }
      hk.finish(F.g, true);
      // the water tower (1872): an octagonal granite shaft, belfry stage, pyramidal roof and lantern, on the Manhattan bluff
      let st = -40; for (; st > -200; st -= 4) { const [lx, lz] = F.at(st); if (!inQuad(lx, lz)) break; }
      const tw = new T.Group(), [tx, tz] = [HBa[0] + (HBb[0] - HBa[0]) / Lb * (st - 30), HBa[1] + (HBb[1] - HBa[1]) / Lb * (st - 30)];
      tw.position.set(tx, 0, tz); S.add(tw);
      const wk2 = kit(), oct = new T.CylinderGeometry(1, 1, 1, 8), pyr = new T.ConeGeometry(1, 1, 8);
      wk2.part(oct, Mt.conc, '#b0a795', wk2.mat(0, 4, 0, 9, 8, 9)); wk2.part(oct, Mt.conc, '#a89f8c', wk2.mat(0, 28, 0, 6.6, 40, 6.6));
      for (const y of [8.5, 22, 36]) wk2.part(oct, Mt.conc, '#9a917e', wk2.mat(0, y, 0, 7.1, .8, 7.1));
      wk2.part(oct, Mt.conc, '#b6ad9a', wk2.mat(0, 52, 0, 7.6, 8, 7.6)); wk2.part(oct, Mt.conc, '#9a917e', wk2.mat(0, 56.4, 0, 8.2, .9, 8.2));
      for (let i = 0; i < 8; i++) { const a = i * pi / 4 + pi / 8; wk2.box(Mt.matte, '#2a2724', Math.sin(a) * 7.05, 52, Math.cos(a) * 7.05, 2.2, 5, .3, 0, a, 0); for (const y of [16, 30, 42]) wk2.box(Mt.matte, '#3a3530', Math.sin(a) * 6.2, y, Math.cos(a) * 6.2, .8, 2.2, .2, 0, a, 0); }
      wk2.part(pyr, Mt.paint, '#5b4a3c', wk2.mat(0, 62.5, 0, 8.4, 11.5, 8.4)); wk2.part(oct, Mt.paint, '#6d5b4a', wk2.mat(0, 68.6, 0, 1.6, 2.4, 1.6)); wk2.part(pyr, Mt.paint, '#5b4a3c', wk2.mat(0, 71, 0, 1.9, 2.6, 1.9));
      wk2.finish(tw, true);
    }

    await SC._h.pause();
    // ================================================================ the jam: the Cross Bronx at a dead stop, both ways
    const OCK = V(10.6, DY + 1.35, 5.6);            // Ock walking on his arms, body 2-3 m up, over the hole he came up through
    const SPA = V(-6, DY, LANES[2]);                // Spider-Man's perch: a white SUV in lane 3, facing Ock
    const VC = V(-4, DY, LANES[3]);                  // the administrator's car, lane 4
    const PICK = V(1.5, DY, LANES[1]);               // the car Ock picks up and throws
    const LAND = V(-41.5, DY + .78, 5.0);            // where it comes down, into the water barrels
    const keepOut = (x, z, len, ty) => {
      if (z > 0 && x > -3 && x < 24) return true;                                    // Ock, the hole, his planted arms
      if (z > 0 && z < 9 && x < -38 && x > -100) return true;                         // the work zone (lanes 1-2 closed)
      if (z > 12 && x > -35 && x < 3) return true;                                     // the camera's lane, the rescue
      if (z > 9 && z < 12 && x > -17 && x < -1) return true;                           // Spider-Man's car and landing
      if (z < 0 && z > -4.5 && x > -48 && x < 12 && (ty === 'semi' || ty === 'truck' || ty === 'van' || ty === 'bus')) return true;   // under the tracking camera
      if (z > 0 && z < 9 && x > -38 && x < -3 && Math.abs(x + 30) > 3) return R() < .5; // thinned where the car flies
      return false;
    };
    const doors = [], abandoned = [];
    for (const s of [-1, 1]) for (const lz of LANES) {
      let x = -XE + 3 + R() * 5;
      while (x < XE - 6) {
        let ty = MIX[R() * MIX.length | 0]; if (lz === LANES[0] && (ty === 'semi' || ty === 'truck')) ty = 'sedan';
        const len = LEN[ty], cx = x + len / 2, z = s * lz + (R() - .5) * .35, near = Math.abs(cx) < 60;
        if (!keepOut(cx, z, len, ty)) {
          const col = ty === 'taxi' ? '#f2c21b' : PAINT[R() * PAINT.length | 0];
          const door = near && R() < .35 && ty !== 'semi' && ty !== 'truck' ? .9 + R() * .3 : 0;
          vehicle(k, cx, dy(cx), z, s * pi / 2 + (R() - .5) * .08, col, ty, { far: Math.abs(cx) > 110, hi: Math.abs(cx) < 75, hub: R() < .3 ? '#2b2d30' : '#a8adb1', brake: R() < .35, door, box: ['#ecebe6', '#d9d6cc', '#f1efe9', '#b9c3c9'][R() * 4 | 0] });
          if (door) abandoned.push([cx, z, s]);
        }
        x += len + 1.4 + R() * 2.6;
      }
    }
    await SC._h.pause();
    // police cruisers working up the Manhattan-bound shoulder from the Bronx end
    const bars = [];
    for (const x of [64, 74]) { vehicle(k, x, DY, -17.1, -pi / 2, '#f4f4f2', 'police', { hi: 1 }); bars.push(x); }
    await SC._h.pause();
    // Spider-Man's SUV and the administrator's sedan sit in their lanes until the action needs them
    vehicle(k, SPA.x, DY, SPA.z, pi / 2, '#eeeeec', 'suv', { hi: 1 });
    await SC._h.pause();
    // ---- the work zone: water-filled barrels, drums and cones closing lanes 1-2, the pipe truck, an arrow board
    for (let x = -46; x > -100; x -= 3.2) { const z = 8.4 - Math.max(0, (x + 60) / 14 * 0) ; k.cyl(Mt.paint, '#ef6a1d', x, DY + .5, z, .29, 1); for (const yy of [.3, .7]) k.cyl(Mt.paint, '#f3f0e8', x, DY + yy, z, .295, .1); k.cyl(Mt.matte, '#1c1c1c', x, DY + .05, z, .38, .1); }
    for (let x = -100; x < -46; x += 2.6) k.at(x, DY, 1.4, 0, () => { k.box(Mt.matte, '#1c1c1c', 0, .02, 0, .36, .04, .36); k.part(new T.ConeGeometry(.15, .72, 8), Mt.paint, '#ff6a1a', k.mat(0, .4, 0, 1, 1, 1)); k.cyl(Mt.paint, '#f2f2ee', 0, .42, 0, .1, .07); });
    vehicle(k, -72, DY, LANES[1], pi / 2, '#d9dcde', 'flatbed');
    const pipeAt = (x, y, z, ry, rz = 0) => k.at(x, y, z, ry, () => k.geo(pipeGeo, Mt.conc, '#a7a399'), 0, rz);
    for (const [px, py, pz] of [[-74.5, 0, -1.2], [-74.5, 0, 1.2], [-71.6, 0, -1.2], [-71.6, 0, 1.2], [-73, 2.05, 0]]) pipeAt(px, DY + 2.4 + py, LANES[1] + pz, pi / 2);
    pipeAt(-57, DY + 1.15, 3.2, .5);                                     // one rolled off across lane 1
    // the "taco": a sedan folded under a dropped pipe section
    vehicle(k, -30, DY - .02, LANES[0], pi / 2 + .12, '#8e949a', 'sedan', { rx: 0, rz: 0, hi: 1 });
    pipeAt(-30.2, DY + 1.55, LANES[0] + .2, pi / 2 + 1.35);
    vehicle(k, -23, DY + 1.48, LANES[1] - .3, pi / 2 - .4, '#1d3360', 'crossover', { rz: pi - .1, hi: 1 });   // one on its roof
    // arrow board trailer at the taper, amber lamps
    k.box(Mt.paint, '#f2a516', -102, DY + 1.6, 4.2, .2, 1.6, 3); k.box(Mt.matte, '#151515', -101.9, DY + 1.6, 4.2, .05, 1.4, 2.8); k.box(Mt.paint, '#f2a516', -102.5, DY + .55, 4.2, 2, .5, 1.6);
    const arrowLamps = []; for (let i = 0; i < 7; i++) arrowLamps.push(K.glow({ add: o => root.add(o) }, '#ffb020', .5, -101.8, DY + 1.6, 4.2 + 1.2 - i * .4, .9));
    await SC._h.pause();
    // glass and grit where cars have been thrown
    for (let i = 0; i < 70; i++) k.box(Mt.glass, '#b9c6cc', -44 + R() * 60, DY + .02, 1 + R() * 17, .05 + R() * .2, .02, .05 + R() * .2, 0, R() * 3, 0);
    k.finish(root, true);

    await SC._h.pause();
    // ---- the parapet section the administrator's car goes through: whole until it is hit, then broken
    const paraWhole = new T.Group(), paraBroken = new T.Group(); root.add(paraWhole, paraBroken);
    { const pk = kit(); pk.part(paraG, Mt.conc, '#b3afa5', pk.mat(-4.2, DY, 19.2, .6, 1, 1)); pk.box(Mt.metal, '#8d9496', -4.2, DY + 1.43, 19.35, 6, .07, .12); pk.box(Mt.metal, '#8d9496', -4.2, DY + 1.2, 19.35, 6, .05, .06); for (let i = 0; i < 3; i++) pk.box(Mt.metal, '#8d9496', -6.2 + i * 2, DY + 1.25, 19.35, .08, .36, .08); pk.finish(paraWhole, true); }
    { const pk = kit(); for (let i = 0; i < 9; i++) pk.stone('#aaa69c', -7 + R() * 6, DY + .2 + R() * .6, 18.9 + R() * .7, .2 + R() * .35, R() * 3); pk.part(paraG, Mt.conc, '#b3afa5', pk.mat(-6.6, DY, 19.2, .12, .6, 1)); pk.part(paraG, Mt.conc, '#b3afa5', pk.mat(-1.7, DY, 19.2, .1, .75, 1));
      pk.box(Mt.metal, '#8d9496', -6.3, DY + 1.3, 19.9, 2.6, .07, .12, 0, .5, -.3); pk.box(Mt.metal, '#8d9496', -2.2, DY + 1.0, 20.0, 2.2, .07, .12, 0, -.6, .4);
      for (let i = 0; i < 8; i++) pk.rod(Mt.metal, '#5a4a3c', [-6.8 + i * .75, DY + .1, 19.1], [-6.9 + i * .75 + R() * .3, DY - .2 - R() * .5, 19.5 + R() * .5], .016); pk.finish(paraBroken, true); }

    await SC._h.pause();
    // ---- the water barrels (they burst when the thrown car lands)
    const barrels = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const g = new T.Group(), bk = kit(); bk.cyl(Mt.paint, '#f2c21a', 0, .55, 0, .45, 1.1); bk.cyl(Mt.matte, '#1d1d1d', 0, 1.12, 0, .4, .06); bk.cyl(Mt.paint, '#e2b414', 0, .3, 0, .46, .06); bk.finish(g, true);
      const p0 = V(-42.2 - i * 1.0, DY, 2.6 + j * 1.0 + (i % 2) * .5); g.position.copy(p0); root.add(g);
      barrels.push({ g, p0, v: V((R() - .9) * 9, 3 + R() * 4, (R() - .5) * 7), spin: V(R() * 6, R() * 3, R() * 6) });
    }
    const spray = (() => { const n = 260, pos = new Float32Array(n * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.PointsMaterial({ map: K.dotTex, color: '#dfe9ee', size: .32, transparent: true, opacity: .85, depthWrite: false }); const o = new T.Points(geo, m); o.frustumCulled = false; root.add(o); const vel = []; for (let i = 0; i < n; i++) vel.push(V((R() - .8) * 10, 1 + R() * 6, (R() - .5) * 8)); return { o, pos, geo, vel, m, n }; })();

    await SC._h.pause();
    // ---- the cars that move: the one Ock throws, the administrator's, the one in his claw while he rises
    const mkCar = (ty, col) => { const g = new T.Group(), ck = kit(); vehicle(ck, 0, 0, 0, 0, col, ty, { brake: true, hi: 1 }); ck.finish(g, true); root.add(g); return g; };
    const thrown = mkCar('sedan', '#b9bdc0'), vcar = mkCar('compact', '#3d434b');
    const hooks = [V(-.55, 1.32, -.9), V(.55, 1.32, -.9)].map(p => { const o = new T.Object3D(); o.position.copy(p); vcar.add(o); return o; });
    const strands = [V(-.8, .9, -2.0), V(.8, .9, -2.0), V(-.75, .45, .4), V(.75, .45, .4)].map(p => { const o = new T.Object3D(); o.position.copy(p); vcar.add(o); return o; });

    await SC._h.pause();
    // ================================================================ the cast
    const q0 = new URLSearchParams(location.search), pin = q0.has('bt') ? +q0.get('bt') : null;
    let clock = 0;   // loop time, shared by the action and the camera
    const fig = (parent, kind, o) => { try { return CH.figure({ add: x => parent.add(x), up: f => S.up(f), scene: S.scene }, kind, 0, 0, o); } catch (e) { console.warn('bridge figure', kind, e); return null; } };
    await SC._h.pause();
    // ---- Doctor Octopus: long dark coat, round dark glasses, the harness at his back; raised on his arms
    const og = new T.Group(); root.add(og);
    const ock = window.CH ? fig(og, 'docock', { pose: 'hover', externalArms: true, phase: .6 }) : null;
    if (ock && og.children[0]) {   // Alfred Molina's build: broad and solid at 1.8 m; hair swept back to the collar
      og.children[0].scale.set(1.1, 1, 1.12);
      const hd = ock.rig && ock.rig.head;
      if (hd) { const hm = std('#1d1a1a', .8); for (const [x, y, z, sx, sy, sz] of [[0, -.02, -.09, .125, .12, .08], [.075, -.05, -.06, .05, .09, .07], [-.075, -.05, -.06, .05, .09, .07]]) { const m = new T.Mesh(egg, hm); m.position.set(x, y, z); m.scale.set(sx, sy, sz); hd.add(m); } }
    }
    const arms = [0, 1, 2, 3].map(() => tentacle(root, 64));
    const SIDE = [-1, 1, 1, -1], UPPER = [true, false, true, false];
    await SC._h.pause();
    // ---- Spider-Man, Iron Spider, waldoes out: on the SUV (crouched), then at the broken parapet (pulling)
    const spA = new T.Group(), spAflip = new T.Group(), spC = new T.Group(); root.add(spA, spC); spA.add(spAflip);
    const peterA = window.CH ? fig(spAflip, 'spiderman-iron', { pose: 'crouch', spiderLegs: true, phase: .2 }) : null;
    if (peterA) { peterA.position.y = -.65; spAflip.position.y = .65; }
    const SPC = V(-4.3, DY, 17.3);
    spC.position.copy(SPC);
    const peterC = window.CH ? fig(spC, 'spiderman-iron', { pose: 'web-pull', spiderLegs: true, phase: .3, targets: hooks }) : null;
    await SC._h.pause();
    // the waldoes planted: the lower pair braced on the deck behind him, the upper pair on the parapet stubs
    if (peterC && peterC.rig && peterC.rig.spiderLegs) S.up(() => peterC.rig.spiderLegs.forEach(({ socket, knee, tip, s }, i) => { const hi = i % 2 === 0; socket.rotation.set(hi ? -.35 : .55, s * (hi ? .5 : -.2), 0); knee.rotation.z = s * (hi ? -.25 : .35); tip.rotation.x = hi ? .5 : .9; }));
    await SC._h.pause();
    // ---- drivers abandoning their cars, running for the Manhattan end
    const runners = [];
    if (window.CH) {
      const Rp = rng(5), spots = abandoned.filter(([x]) => x < 40).slice(0, 10).map(([x, z, s]) => [x - 1.5, z + s * 1.6]).concat([[-6, 16.8], [-11, 17.2], [-18, 16.6], [-3, -17.0], [-15, -16.8], [8, -17.4], [-30, 15.9], [-26, -1.6], [-40, 9.2], [-12, -9.1]]);
      spots.forEach(([x, z], i) => { const g = new T.Group(); root.add(g); const f = fig(g, 'civilian', { pose: i % 6 === 5 ? 'watch' : 'run', phase: Rp() * 3, outfit: ['casual', 'tailored', 'student', 'uniform', 'crew', ''][i % 6] }); if (f) runners.push({ g, x, z, v: i % 6 === 5 ? 0 : 3.6 + Rp() * 1.8, ph: Rp() * 40 }); });
    }
    await SC._h.pause();
    // ---- the Goblin and his pumpkin bomb
    const gob = goblin(S), bomb = pumpkin(root);
    const gPath = new T.CatmullRomCurve3([[300, DY + 50, 330], [120, DY + 30, 150], [10, DY + 15, 30], [-30, DY + 13, -5], [-140, DY + 30, -160], [-320, DY + 70, -330]].map(p => V(...toW(p))), false, 'centripetal');
    await SC._h.pause();
    // ---- web lines (Spider-Man's hands to the car come from the figure; these pin the car to the deck)
    const webM = std('#eef3f6', .5, 0, { emissive: '#8a9096', emissiveIntensity: .35, transparent: true, opacity: .92 });
    const webG = new T.CylinderGeometry(1, 1, 1, 6, 1, true), webs = [];
    const anchors = [V(-7.6, DY + .05, 16.8), V(-1.0, DY + .05, 16.4), V(-6.4, DY + 1.0, 19.0), V(-2.0, DY + .9, 19.1)];
    strands.forEach((s, i) => { const m = new T.Mesh(webG, webM); m.scale.set(.02, 1, .02); root.add(m); webs.push([s, anchors[i], m]); });
    anchors.forEach(a => { const sp = new T.Mesh(new T.CircleGeometry(.32, 10), webM); sp.rotation.x = -pi / 2; sp.position.copy(a).add(V(0, .01, 0)); root.add(sp); webs.push([null, null, sp]); });
    await SC._h.pause();
    // ---- nanotech: gold flecks pouring off the suit up the arms that hold him
    const NN = 160, nanoPts = new Float32Array(NN * 3), nanoG = new T.BufferGeometry(); nanoG.setAttribute('position', new T.BufferAttribute(nanoPts, 3));
    const nanoM = new T.PointsMaterial({ map: K.dotTex, color: '#ffb84a', size: .1, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    const nanoP = new T.Points(nanoG, nanoM); nanoP.frustumCulled = false; root.add(nanoP);
    const nanoSeed = []; for (let i = 0; i < NN; i++) nanoSeed.push([R(), (R() - .5) * .4, (R() - .5) * .4, (R() - .5) * .4, R() < .5 ? 2 : 3]);
    await SC._h.pause();
    // ---- police lights, flashing
    const glows = [];
    bars.forEach(x => { for (const [dz, col] of [[-.38, '#ff2a2a'], [.38, '#2a5cff']]) glows.push([K.glow({ add: o => root.add(o) }, col, 2.2, x - .15, DY + 1.85, -17.1 + dz, .9), col]); });

    await SC._h.pause();
    // ================================================================ the action, on one loop clock
    const ph = (t, a, b) => sm((t - a) / (b - a));
    const back = V(), side = V(), sock = V(), tip = V(), tmp = V(), Yv = V(0, 1, 0), Dn = V(0, -1, 0);
    const heldPos = V(), heldRot = new T.Euler(0, 0, 0, 'YXZ');
    function armTargets(t, i) {   // returns [tip, approach dir, grip, lift]
      if (i === 0) return [V(10.5, DY + 1.07, .1), Yv, .9, 1];                                     // gripping the median wall
      if (i === 1) return [V(18.5, DY + .05, 15.5), Yv, .8, 1];                                     // planted in lane 4
      if (i === 2) {                                                                                // the thrower
        const grab = ph(t, TL.grab[0], TL.grab[1]), lift = ph(t, TL.rise[0], TL.rise[1]), wind = ph(t, TL.wind[0], TL.wind[1]), sw = ph(t, TL.wind[1], TL.rel), back2 = ph(t, TL.rel + .3, TL.rel + 2.5);
        const rest = V(14.5, DY + 4.2, 11), over = V(9.5 + 1.2 * wind - 4 * sw, DY + 8.4 + .4 * Math.sin(t * .9) - 1.5 * sw, 6.6);
        let p = rest.clone().lerp(PICK.clone().add(V(0, 1.6, 0)), grab).lerp(over, lift);
        if (t > TL.rel) p = over.clone().lerp(rest, back2);
        const reach = ph(t, TL.reach[0], TL.reach[1]);
        if (reach > 0) p.lerp(SPC.clone().add(V(-.5 + .1 * Math.sin(t * 3), 1.35, -.45)), reach);
        return [p, reach > .5 ? V(1, .2, -.4).normalize() : Yv, t > TL.grab[1] - .4 && t < TL.rel ? 1 : .35, 1];
      }
      // i === 3: swats the administrator's car through the parapet, then tears at the suit
      const sw = ph(t, TL.swat[0] - .8, TL.swat[0]), hit = ph(t, TL.swat[0], TL.swat[1]), rec = ph(t, TL.swat[1], TL.swat[1] + 1.5), reach = ph(t, TL.reach[0] + .8, TL.reach[1] + .8);
      let p = V(13, DY + 3.5, 13);
      p.lerp(V(-1, DY + 1.4, 12.2), sw).lerp(V(-6.5, DY + 1.0, 17.0), hit).lerp(V(4, DY + 4.0, 15), rec);
      if (reach > 0) p.lerp(SPC.clone().add(V(.45 + .1 * Math.sin(t * 2.6), 1.15, -.5)), reach);
      return [p, reach > .5 ? V(1, .3, .3).normalize() : V(1, .2, 0).normalize(), .5, 1];
    }
    function ockPose(t) {
      const sink = ph(t, TL.sink[0], TL.sink[1]) * (1 - ph(t, TL.rise[0], TL.rise[1]));
      og.position.set(OCK.x + .25 * Math.sin(t * .7), OCK.y - 3.8 * sink + .12 * Math.sin(t * 1.1), OCK.z + .2 * Math.cos(t * .5));
      const toSp = t > 36 ? SPC.clone().sub(og.position) : V(-1, 0, .05);
      og.rotation.set(0, Math.atan2(toSp.x, toSp.z), .04 * Math.sin(t * .8));
      og.updateMatrixWorld(true);
    }
    function update(t) {
      // Ock and his arms
      ockPose(t);
      const trunk = ock && ock.rig && ock.rig.trunk;
      back.set(0, 0, -1).applyQuaternion(og.quaternion); side.set(1, 0, 0).applyQuaternion(og.quaternion);
      const nanoAll = ph(t, TL.nano[1] - 3, TL.nano[1] + 1.5), blue = t > TL.blue;
      arms.forEach((a, i) => {
        if (trunk) root.worldToLocal(trunk.localToWorld(sock.set(SIDE[i] * .085, UPPER[i] ? .36 : .25, -.15)));
        else sock.copy(og.position).add(V(0, 1.2, 0)).addScaledVector(side, SIDE[i] * .1);
        const [tp, ap, grip, lift] = armTargets(t, i);
        const nano = i >= 2 ? Math.max(ph(t, TL.nano[0], TL.nano[1]), nanoAll) * (i === 2 ? 1 : .9) : nanoAll * .8;
        a.set(armCurve(sock, side.clone().multiplyScalar(SIDE[i]), back, tp, ap, lift), nano, grip, blue);
        if (i === 2) heldPos.copy(tp).add(V(0, .55, 0));
      });
      // the thrown car: in its lane, lifted, held overhead, thrown, through the barrels, sliding to rest
      const tRel = TL.rel, tHit = TL.rel + TL.fly;
      if (t < TL.grab[1]) { thrown.position.copy(PICK); thrown.rotation.set(0, pi / 2, 0); }
      else if (t < tRel) { const u = ph(t, TL.grab[1], TL.grab[1] + 2.5); thrown.position.copy(PICK).lerp(heldPos, u); thrown.rotation.set(-.3 * u + .1 * Math.sin(t), pi / 2 + .9 * u, .5 * u); }
      else if (t < tHit) {
        const u = (t - tRel) / TL.fly, P0 = V(6.7, DY + 7.1, 6.6);
        thrown.position.set(lerp(P0.x, LAND.x, u), lerp(P0.y, LAND.y, u * u), lerp(P0.z, LAND.z, u));   // flung flat, falling faster as it goes
        thrown.rotation.set(-.3 + 1.2 * u, pi / 2 + .9 - .7 * u, .5 + pi * 1.4 * u);
      } else { const u = ph(t, tHit, tHit + 1.8), e = 1 - (1 - u) * (1 - u); thrown.position.set(lerp(LAND.x, -53, e), DY + .78 + .9 * Math.sin(pi * Math.min(1, u * 2.2)) * (1 - u), lerp(LAND.z, 3.6, e)); thrown.rotation.set(-.3 + 1.2 + .2 * e, pi / 2 + .2 + 1.2 * e, .5 + pi * 1.4 + pi * .6 * e); }
      // the barrels and the burst of water
      const since = t - tHit;
      barrels.forEach(b => { if (since < 0) { b.g.position.copy(b.p0); b.g.rotation.set(0, 0, 0); } else { const s = Math.min(since, 1.4); b.g.position.set(b.p0.x + b.v.x * s * .6, Math.max(DY, DY + b.v.y * s - 4.9 * s * s), b.p0.z + b.v.z * s * .6); b.g.rotation.set(b.spin.x * s, b.spin.y * s, Math.min(pi / 2, b.spin.z * s)); } });
      spray.o.visible = since > 0 && since < 2.6;
      if (spray.o.visible) { for (let i = 0; i < spray.n; i++) { const v = spray.vel[i], s = since * (.7 + (i % 7) * .06); spray.pos[i * 3] = LAND.x - 1 + v.x * s; spray.pos[i * 3 + 1] = Math.max(DY + .05, DY + .8 + v.y * s - 4.9 * s * s); spray.pos[i * 3 + 2] = LAND.z - .5 + v.z * s; } spray.geo.attributes.position.needsUpdate = true; spray.m.opacity = .85 * (1 - since / 2.6); }
      // Spider-Man on the SUV: braced, then up and over the car as it comes, landing in lane 3
      spA.visible = t < TL.swap; spC.visible = !spA.visible;
      if (spA.visible) {
        const j = ph(t, TL.jump[0], TL.jump[1]), up = Math.sin(pi * j);
        spA.position.set(lerp(SPA.x, -13, j), DY + lerp(1.92, 0, j) + 7.0 * up, lerp(SPA.z, 11.2, j)); spA.rotation.y = pi / 2;   // facing +x, toward Ock
        spAflip.rotation.x = j > 0 && j < 1 ? -pi * 2 * sm(j) : 0;
      }
      // the administrator's car: in lane 4, swatted to the edge, over it, held on webs, hauled back a little
      const sw = ph(t, TL.swat[0], TL.swat[1]), tip2 = ph(t, TL.tip[0], TL.tip[1]), haul = ph(t, TL.haul[0], TL.haul[1]);
      paraWhole.visible = t < TL.swat[0] + .5; paraBroken.visible = !paraWhole.visible;
      if (sw <= 0) { vcar.position.copy(VC); vcar.rotation.set(0, pi / 2, 0, 'YXZ'); }
      else {
        const pivot = V(VC.x, DY, 19.55), th = (1.08 + .06 * Math.sin(t * 1.3)) * tip2 - .32 * haul;
        const hang = pivot.clone().sub(V(0, .05, -1.3).applyEuler(new T.Euler(th, 0, .05 * Math.sin(t * .9), 'YXZ')));
        if (tip2 <= 0) { vcar.position.copy(VC).lerp(V(VC.x, DY, 18.2), sw); vcar.rotation.set(0, lerp(pi / 2, 0, sw), 0, 'YXZ'); }
        else { vcar.position.copy(V(VC.x, DY, 18.2)).lerp(hang, sm(tip2 * 1.6)); vcar.rotation.set(th, 0, .05 * Math.sin(t * .9), 'YXZ'); }
      }
      const webOn = t > TL.tip[0] + 1.6; webs.forEach(([a, b, m]) => { m.visible = webOn; });
      if (webOn) { root.updateMatrixWorld(true); webs.forEach(([a, b, m]) => { if (!a) return; root.worldToLocal(a.getWorldPosition(tmp)); const d = b.clone().sub(tmp), Ln = d.length(); m.position.copy(tmp).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Yv, d.normalize()); m.scale.y = Ln; }); }
      // nanotech flecks
      nanoP.visible = t > TL.nano[0] - 1 && t < TL.blue + 1;
      if (nanoP.visible) { const pA = arms[2].claw.position, pB = arms[3].claw.position; for (let i = 0; i < NN; i++) { const [p0, dx, dy2, dz, w] = nanoSeed[i], u = (p0 + t * .45) % 1, src = SPC.clone().add(V(0, 1.3, -.2)), dst = (w === 2 ? pA : pB).clone().add(V(0, 1.5 * u, 0)); tmp.lerpVectors(src, dst, u); nanoPts[i * 3] = tmp.x + dx * (1 - u); nanoPts[i * 3 + 1] = tmp.y + dy2 * (1 - u); nanoPts[i * 3 + 2] = tmp.z + dz * (1 - u); } nanoG.attributes.position.needsUpdate = true; }
      // runners
      runners.forEach(r => { const d = r.v ? ((t + r.ph) * r.v) % 60 : 0; r.g.position.set(r.x - d, DY, r.z); r.g.rotation.y = r.v ? -pi / 2 : pi / 2; r.g.visible = !r.v || d < 52; });
      // the Goblin: in from the south over the High Bridge, a pumpkin bomb onto the deck by Spider-Man, away north
      const gu = (t - TL.gob[0]) / (TL.gob[1] - TL.gob[0] - .5); gob.g.visible = gu > 0 && gu < 1;
      if (gob.g.visible) { const p = gPath.getPointAt(gu), q = gPath.getTangentAt(gu); gob.g.position.copy(p); gob.g.lookAt(p.clone().add(q)); gob.g.rotateZ(.25 * Math.sin(t * 1.3)); }
      const bu = (t - TL.bomb) / (TL.land - TL.bomb);
      bomb.g.visible = t > TL.bomb - .01 && t < TOT - .2;
      if (bomb.g.visible) {
        const start = root.worldToLocal(gPath.getPointAt(clamp((TL.bomb - TL.gob[0]) / (TL.gob[1] - TL.gob[0] - .5), 0, 1)).clone()), end = V(-1.8, DY + .14, 14.2);
        if (bu < 1) { bomb.g.position.lerpVectors(start, end, bu); bomb.g.position.y += 4 * Math.sin(pi * bu); bomb.g.rotation.set(bu * 9, bu * 4, 0); }
        else { bomb.g.position.copy(end); bomb.g.rotation.set(0, 0, 0); }
        const blink = Math.sin(t * (bu < 1 ? 6 : 14)) > 0; bomb.gl.material.opacity = blink ? .95 : .25; bomb.m.emissiveIntensity = blink ? .9 : .2;
      }
      glows.forEach(([g, col], i) => { g.material.opacity = Math.sin(S.t * 9 + (col === '#ff2a2a' ? 0 : pi) + i * .3) > 0 ? .95 : .1; });
      arrowLamps.forEach((g, i) => { g.material.opacity = ((S.t * 2.2) % 1) * 8 > i ? .95 : .1; });
    }
    S.up(() => { clock = pin != null ? pin : ((S.t % TOT) + TOT) % TOT; update(clock); });
    update(0);

    await SC._h.pause();
    // ================================================================ labels, camera
    S.label('Alexander Hamilton Bridge', ...toW([-150, DY + 16, 0]));
    S.label('Harlem River', ...toW([0, WY + 4, 70]));
    S.label('High Bridge', ...toW([10, WY + 50, 420]));
    if (peterA) S.labelObj('Spider-Man', spA, 2.4);
    if (ock) S.labelObj('Doctor Octopus', og, 2.8);
    S.cam = cam(toW(SHOTS[0].p), toW(SHOTS[0].t), SHOTS[0].fov); S.camPlanned = true; S.swing = 1e-6;
    loop(S, toW, () => clock, () => thrown.position, () => spA.visible ? spA.position : spC.position);
    S.anchors.bridge = root; if (ock) S.anchors.ock = og; if (peterA) S.anchors.spidey = spA;
    if (K.still) {
      // One frame from the scene's own clock, a few seconds after he has the car over his head: from the empty lane on
      // the Bronx-bound side at knee height, the white SUV and the figure on its roof a few metres off, the arms and
      // the lifted car beyond over the torn deck, drivers coming past between the stopped cars.
      S.still = 27; S.stillFrom = 24; S.maxPolar = pi * .7;
      const SPS = V(3.8, DY, 12.3);   // the still brings him down off the SUV onto the open deck, squared up to Ock
      S.cam = cam(toW([-.6, DY + .8, 13.2]), toW([10.7, DY + 3.4, 9.1]), 52); S.orbit = { az: [-.25, .3], dist: [.6, 1], polar: [1.2, 1.82] };   // no lower: the far end of the orbit would go under the deck
      // a phone's upright frame: from behind his shoulder, Ock and the car straight over him
      if (innerWidth < 760) S.cam = cam(toW([2.5, DY + .9, 16.1]), toW([7.7, DY + 3.5, 6.4]), 60);
      { const prev = S.onStill; S.onStill = t => { prev?.(t); spA.position.copy(SPS); spA.rotation.y = Math.atan2(OCK.x - SPS.x, OCK.z - SPS.z); }; }
      if (window.STK) {
        await SC._h.pause();
        const into = { add: o => root.add(o), up: f => S.up(f), scene: S.scene }, kk = STK.kit(into, { seed: 181 }), Rk = kk.R, rn = kk.rnd;
        const cams = [V(-.6, 0, 13.2), V(2.5, 0, 16.1)], clear = (x, z) => { for (const camL of cams) { const d = V(x - camL.x, 0, z - camL.z); if (d.length() < 4.6) return false; for (const q of [SPS, OCK]) { const u = V(q.x - camL.x, 0, q.z - camL.z), tt = d.dot(u) / u.lengthSq(); if (tt > 0 && tt < 1 && d.clone().sub(u.multiplyScalar(tt)).length() < 1.2) return false; } } return true; };
        // drivers and passengers on foot between the lanes, making for the Manhattan end; a few stopped, looking back
        const gaps = [4.65, 8.3, 11.95, 15.2, 17.6, -4.65, -8.3, -11.95, -17.2]; let n = 0;
        for (let i = 0; i < 120 && n < 30; i++) {
          const z = gaps[i % gaps.length] + rn(-.25, .25), x = z > 11 ? rn(1, 30) : z < 0 ? rn(-6, 30) : rn(23, 36);
          if (!clear(x, z) || Math.hypot(x - SPS.x, z - SPS.z) < 2.4) continue;
          const back = Rk() < .22;
          kk.person(x, z, back ? Math.atan2(OCK.x - x, OCK.z - z) + rn(-.2, .2) : -pi / 2 + rn(-.35, .35), { y: DY, into, pose: back ? (Rk() < .5 ? 'crouch' : 'watch') : 'run' }); n++;
        }
        // an officer waving them on from the shoulder
        kk.person(-20, 17.9, pi / 2 - .5, { y: DY, into, role: 'cop', pose: 'gesture' });
        kk.push(0, DY, 0);
        // what the deck is covered in: glass and grit from the thrown cars, concrete from the hole, things dropped
        kk.shards(-9, 12.6, 3.5, 70); kk.shards(-2, 8.2, 3, 50); kk.shards(3, 13, 4, 60);
        kk.rubble(8.5, 9.6, 3.2, 46, ['#8a8680', '#9b968c', '#6f6b66', '#55524e', '#3a3a3c'], { big: 1.1, bars: 5, heap: .4 });
        kk.rubble(2.5, 12.2, 2.2, 22, ['#8a8680', '#6f6b66', '#3a3a3c'], { dust: false });
        kk.rubble(-6.5, 14.2, 1.6, 14, ['#8a8680', '#6f6b66', '#3a3a3c'], { dust: false });
        kk.crack(4, 11, 7, pi / 2 + .3); kk.crack(5, 14, 6, pi / 2 - .2); kk.crack(-3, 12.6, 5, pi / 2 + .1);
        for (const [x, z, r] of [[-11, 13.2, .3], [-7.5, 15.8, -.2], [-17, 12.4, .1]]) { kk.slab('#1a1a1c', x, z, .22, 7, pi / 2 + r, .027); kk.slab('#1a1a1c', x, z + 1.5, .22, 7, pi / 2 + r, .027); }
        kk.papers(-10, 14, 5, 22); kk.papers(-22, 9, 6, 16);
        kk.bags(-12.4, 16.4, 2, '#5a3a2a'); kk.bags(-16.2, 12.9, 1, '#27324a'); kk.bags(-8.6, 16.9, 1, '#7a2a2a');
        kk.trafficCone(-12, 12.2, 1); kk.trafficCone(-17.5, 16.3, 0); kk.trafficCone(-9.2, 17.6, 1);
        // a hubcap, a bumper and a wing mirror torn off on the way
        kk.cyl('metal', '#b9bdc1', -11.2, .02, 15.6, .24, .03, 12); kk.box('paint', '#22344f', -6.8, .0, 13.1, 1.7, .16, .3, .5, 0, .08); kk.box('matte', '#17181a', -13.4, 0, 13.2, .22, .12, .14, 1.1);
        // a motorbike dropped on its side and a courier's bicycle against the barrier
        kk.bike(-19.5, 18.2, .1, '#b3261e', .1); kk.bike(-24, 13.2, 1.4, '#2e2e2e', 1.35);
        // low dust drifting off the broken deck
        kk.dust(8, 9, 5, 9, { y: .6, h: 2, size: 3.5, shade: .7, alpha: .16 });
        kk.pop();
        kk.finish('bridge still', root);
        STK.hold(S);
      }
    }
  };

  // A loop through SHOTS: hold (with a slow drift, or tracking the thrown car), then a spline move to the next.
  function loop(S, toW, clockOf, carOf, spOf) {
    const q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null;
    const W = a => V(...toW(a));
    const legs = []; let tot = 0;
    SHOTS.forEach((s, i) => {
      if (i > 0) { const a = SHOTS[i - 1], path = new T.CatmullRomCurve3([a.p, ...(s.via || []), s.p].map(W), false, 'centripetal'); legs.push({ kind: 'move', a, b: s, path, t0: tot, d: s.move }); tot += s.move; }
      if (s.hold) { legs.push({ kind: 'hold', s, t0: tot, d: s.hold }); tot += s.hold; }
    });
    const P0 = V(), Q0 = V(), tmp = V(), car = V();
    function held(s, u, out, look) {
      if (s.track) {   // ride along the median shoulder with the thrown car
        // from behind Ock along the westbound lanes, closing on Spider-Man as the car goes over him, then on to where it lands
        const lt = u * s.hold, c = carOf ? car.copy(carOf()) : car.set(0, 0, 0), sp = spOf ? spOf() : c, e = sm(clamp((lt - .8) / 4.4, 0, 1));
        const p = V(lerp(s.p[0], s.end[0], e), lerp(s.p[1], s.end[1], e), s.p[2]);
        out.copy(W(p.toArray()));
        const mid = V((c.x + sp.x) / 2, (c.y + sp.y) / 2 + .9, (c.z + sp.z) / 2);
        const tl = V(...s.t).lerp(mid, sm(clamp((lt - .6) / 1.6, 0, 1))).lerp(V(c.x + 3, c.y + .5, c.z), sm(clamp((lt - 5.6) / 1.6, 0, 1)));
        look.copy(W(tl.toArray())); return;
      }
      const t = W(s.t), p = W(s.p), a = (u - .5) * (s.drift || 0), d = p.clone().sub(t);
      out.set(t.x + d.x * Math.cos(a) + d.z * Math.sin(a), p.y, t.z - d.x * Math.sin(a) + d.z * Math.cos(a)); look.copy(t);
    }
    let pose = function (t) {
      t = ((t % tot) + tot) % tot;
      const Lg = legs.find(l => t >= l.t0 && t < l.t0 + l.d) || legs[0], u = (t - Lg.t0) / Lg.d;
      if (Lg.kind === 'hold') { held(Lg.s, u, P0, Q0); return Lg.s.fov; }
      const e = sm(u); Lg.path.getPointAt(e, P0);
      held(Lg.a, 1, tmp, Q0); const qa = Q0.clone(); held(Lg.b, 0, tmp, Q0); Q0.lerpVectors(qa, Q0.clone(), sm(Math.min(1, u * 1.2)));
      return Lg.a.fov + (Lg.b.fov - Lg.a.fov) * e;
    };
    const bc = q.has('bc') ? q.get('bc').split(',').map(Number) : null;   // a fixed bridge-local camera for checking details
    if (bc) { const f0 = pose; pose = t => { f0(t); P0.copy(W(bc.slice(0, 3))); Q0.copy(W(bc.slice(3, 6))); return bc[6] || 40; }; }
    S.beatPose = t => { const f = pose(t); return { p: P0.toArray(), t: Q0.toArray(), fov: f }; };
    if (pin === -1) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; if (v && v.controls) v.controls.minDistance = 2; }
      const f = pose(clockOf());
      if (v && v.controls) v.controls.target.copy(Q0);
      c.position.copy(P0); c.lookAt(Q0); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };
  }
})();
