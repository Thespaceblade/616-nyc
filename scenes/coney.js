// 616 NYC | Moving-day crash (Spider-Man: Homecoming, autumn 2016 in story). Night on Coney Island beach, one loop:
// the cloaked Stark cargo jet, Peter riding its back, comes in low over Surf Avenue past the Parachute Jump, belly-
// lands on the sand east of the Steeplechase Pier, skids east ploughing a burning furrow, breaks its back and throws
// its crates. The Vulture rises out of the wreck in his Mark 2 wings, slashes at Peter, takes the crate of arc
// reactors; Peter hauls him back on two web lines, the unstable wings blow, and Peter drags Toomes out of the fire
// and webs him to the crate for the police. The place is the Coney Island district (districts/coney.js).
// Metres. Beach-local axes: +x east along the beach, +z out to sea.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, P } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const BEACH = .147;   // the shore runs a little north of east here (Riegelmann Boardwalk, OSM)


  // ------------------------------------------------------------------ instanced workshop
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 16, 11),
    cone = new T.CylinderGeometry(0, 1, 1, 10), rock = new T.DodecahedronGeometry(1, 0);
  const Mt = {
    paint: std('#fff', .5, .12), metal: std('#fff', .32, .75), matte: std('#fff', .86), wood: std('#fff', .9),
    glass: std('#fff', .08, .4, { envMapIntensity: 1.4 }),
    lit: new T.MeshBasicMaterial({ color: '#fff' }), hot: new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
  };
  Mt.lit.userData.noShadow = Mt.hot.userData.noShadow = true;
  // a tapered blade with a raked point: unit width (x), thickness (y), length back along -z from the root
  const bladeGeo = (() => { const sh = new T.Shape([[-.5, 0], [.5, 0], [.5, .7], [.1, 1], [-.5, .86]].map(([x, y]) => new T.Vector2(x, y)));
    return new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateX(-pi / 2); })();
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
    const blade = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(bladeGeo, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    function finish(parent, shadow = true) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); });
        im.castShadow = shadow && !m.userData.noShadow; im.receiveShadow = !m.userData.noShadow; im.frustumCulled = false;
        parent.add(im);
      }
      groups.clear();
    }
    return { at, box, cyl, ball, stone, rod, geo, blade, finish };
  }
  function points(n, size, color, map, add = true, op = 1) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const col = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.PointsMaterial({ map, color, size, vertexColors: true, transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false });
    const o = new T.Points(g, m); o.frustumCulled = false; return { o, pos, col, g, m };
  }
  const flatShape = pts => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; };
  const slabGeo = (pts, y, h) => new T.ExtrudeGeometry(flatShape(pts), { depth: h, bevelEnabled: false }).rotateX(-pi / 2).translate(0, y, 0);

  // ------------------------------------------------------------------ the Stark cargo jet
  // Imageworks built it as a modified C-17 (shoulder wing, four turbofans on pylons, T-tail, upswept rear fuselage
  // over the cargo ramp) skinned in interlocking LED cloaking tiles after BAE's Adaptiv system. C-17 dimensions:
  // 53 m long, 51.8 m span, 16.8 m high. Plane-local: nose toward -x, z across the span, belly at y = -1.
  let tileMap;
  function tiles() {
    if (tileMap) return tileMap;
    const R = rng(3);
    tileMap = tex(cv(512, 512, g => {
      g.fillStyle = '#7d858e'; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 112 + R() * 34 | 0, b = R() < .05; g.fillStyle = b ? `rgb(${150 + R() * 50 | 0},${175 + R() * 50 | 0},${190 + R() * 50 | 0})` : `rgb(${v},${v + 5},${v + 11})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
      g.strokeStyle = 'rgba(28,31,36,.75)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); }
      g.strokeStyle = 'rgba(12,13,16,.95)'; g.lineWidth = 4; for (const i of [0, 8]) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); }   // panel seams
    }));
    tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping;
    return tileMap;
  }
  const lin = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, A] = pts[i - 1], [b, Bv] = pts[i]; return A + (Bv - A) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
  // fuselage: radius and centre height along x
  const FR = [[-26.6, .25], [-26, 1.2], [-24.6, 2.15], [-22.5, 2.9], [-20, 3.3], [-17, 3.45], [12, 3.45], [15, 3.3], [18, 2.9], [21, 2.4], [24, 1.8], [26.5, 1], [27.3, .3]];
  const FC = [[-26.6, 1.3], [-26, 1.55], [-24.6, 1.9], [-22.5, 2.1], [-20, 2.2], [12, 2.2], [15, 2.5], [18, 3], [21, 3.6], [24, 4.3], [26.5, 4.8], [27.3, 4.9]];
  const roofY = x => lin(FC, x) + lin(FR, x) * 1.04;
  const ring = (x, th) => { const r = lin(FR, x), c = lin(FC, x); return [x, Math.max(c + r * 1.04 * Math.sin(th), c - r * .93), r * Math.cos(th)]; };
  // fuselage section between x0 and x1; ragged: jag the cut end(s) like torn skin
  function fuselage(x0, x1, rag0, rag1, R) {
    const xs = [], N = 32; for (let x = x0; x < x1 - .01; x += .7) xs.push(x); xs.push(x1);
    FR.forEach(([x]) => { if (x > x0 && x < x1 && !xs.includes(x)) xs.push(x); }); xs.sort((a, b) => a - b);
    const P = [], UV = [], I = [];
    xs.forEach((x, i) => { for (let j = 0; j <= N; j++) { const th = j / N * pi * 2; let xx = x; if (i === 0 && rag0) xx += (R() - .5) * 1.6; if (i === xs.length - 1 && rag1) xx += (R() - .5) * 1.6; const p = ring(xx, th); P.push(...p); UV.push(x / 8, th * 3.4 / 8); } });
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // a lifting surface through spanwise stations {o: leading edge, c: chord, t: thickness ratio}; chord along +x,
  // thickness along n. Closed at both ends.
  function surface(st, n, nu = 12) {
    const P = [], UV = [], I = [], M = nu * 2, us = [...Array(nu + 1)].map((_, i) => (1 - Math.cos(i / nu * pi)) / 2);
    const yt = (u, t) => 5 * t * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4);
    st.forEach(({ o, c, t }, k) => {
      for (let m = 0; m < M; m++) { const top = m < nu, u = top ? us[nu - m] : us[m - nu], h = yt(u, t) * c * (top ? 1 : -.75);
        P.push(o[0] + u * c + n[0] * h, o[1] + n[1] * h, o[2] + n[2] * h); UV.push((o[0] + u * c) / 8, (o[2] + o[1] * (1 - Math.abs(n[1]))) / 8); } });
    for (let k = 0; k < st.length - 1; k++) for (let m = 0; m < M; m++) { const a = k * M + m, b = k * M + (m + 1) % M, c2 = a + M, d = b + M; I.push(a, c2, b, b, c2, d); }
    for (const k of [0, st.length - 1]) { const c0 = P.length / 3, o = st[k]; P.push(o.o[0] + o.c * .4, o.o[1], o.o[2]); UV.push(0, 0); for (let m = 0; m < M; m++) I.push(c0, k * M + m, k * M + (m + 1) % M); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // the wing (z > 0 side; mirrored for the other): 25 degrees of sweep, a little anhedral, winglets
  const wLE = z => -11.5 + (Math.abs(z) - 3) * .47, wC = z => 10.5 - (Math.abs(z) - 3) * .3, wY = z => 5.15 - (Math.abs(z) - 3) * .055;
  const ENG = [9.8, 17];
  function jet(R, glitch, blink) {
    const skin = new T.MeshStandardMaterial({ map: tiles(), roughness: .5, metalness: .28, color: '#a9b1ba', envMapIntensity: 1, side: T.DoubleSide });
    const inner = std('#3a3c40', .8, .25, { emissive: '#ff5a1a', emissiveIntensity: .06 }); inner.side = T.BackSide;
    const mesh = (geo, m, parent) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const front = new T.Group(), rear = new T.Group(), torn = new T.Group(), innerL = new T.Group(); torn.add(innerL);
    mesh(fuselage(-26.6, -.6, false, true, R), skin, front);
    mesh(fuselage(.8, 27.3, true, false, R), skin, rear);
    const wingSt = s => [3, 6, 12, 18, 23.5, 26].map(z => ({ o: [wLE(z), wY(z), s * z], c: wC(z), t: z < 6 ? .13 : .13 - (z - 6) * .0015 }));
    mesh(surface(wingSt(1), [0, 1, 0]), skin, front);
    mesh(surface(wingSt(-1), [0, 1, 0]), skin, torn);
    // T-tail: the fin and the stabiliser on top
    mesh(surface([{ o: [16.2, 5.2, 0], c: 9, t: .12 }, { o: [20.5, 11, 0], c: 6.6, t: .12 }, { o: [24.6, 16.6, 0], c: 4.6, t: .12 }], [0, 0, 1]), skin, rear);
    for (const s of [1, -1]) mesh(surface([0, 4, 9.5].map(z => ({ o: [23.2 + z * .58, 16.7 - z * .05, s * z], c: 5.2 - z * .29, t: .1 })), [0, 1, 0]), skin, rear);
    // parts kit per piece
    const fk = kit(), rk = kit(), tk = kit(), ik = kit();
    // wing-root fairing, landing-gear sponsons, nose radome seam
    fk.ball(Mt.paint, '#9aa2ab', -6, 5.55, 0, 7.5, .75, 2.9);
    for (const s of [-1, 1]) {   // gear sponsons: long blisters faired into the lower hull, tapering at each end, a gear-door seam along the bottom
      fk.cyl(Mt.paint, '#959ca5', -4.3, .25, s * 3.0, 1.0, 6.2, 0, 0, pi / 2); fk.ball(Mt.paint, '#959ca5', -7.4, .25, s * 3.0, 2.2, 1.0, 1.0);
      rk.cyl(Mt.paint, '#959ca5', 4.5, .25, s * 3.0, 1.0, 6.2, 0, 0, pi / 2); rk.ball(Mt.paint, '#959ca5', 7.6, .25, s * 3.0, 2.8, 1.0, 1.0);
      fk.box(Mt.matte, '#2b2f34', -4.3, -.62, s * 3.35, 5.6, .03, .05); rk.box(Mt.matte, '#2b2f34', 4.5, -.62, s * 3.35, 5.6, .03, .05); }
    // nose radome, crew-entry door, flight-deck glazing with its frames and eyebrow windows
    fk.ball(Mt.paint, '#646b74', -25.9, 1.6, 0, 1.05, 1.15, 1.2);
    fk.box(Mt.matte, '#3b4047', -18.6, .9, -3.42, 1.1, 1.9, .04); fk.box(Mt.glass, '#0c141b', -18.6, 1.35, -3.44, .32, .32, .03);
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) fk.box(Mt.matte, '#1a1d21', -23.15 + i * .95, 4.32 - i * .12, sx * (.78 + i * .55), .05, .55, .05, 0, sx * (.62 - i * .22), -.35);
    for (const sx of [-1, 1]) fk.box(Mt.glass, '#0c141b', -22.3, 4.95, sx * .9, .5, .2, .55, 0, 0, -.15);
    // panel lines: lap joints along the fuselage and frames round it
    for (const [x0, x1, grp, k] of [[-21, -1.2, front, fk], [1.4, 24, rear, rk]]) {
      for (const th of [.55, 1.15, 1.95, 2.6, -.35, -2.8]) for (let x = x0; x < x1 - .1; x += 2) { const a = ring(x, th), b = ring(Math.min(x1, x + 2), th); k.rod(Mt.matte, '#3b4047', a.map((v, i) => i ? v * 1.004 + (i === 1 ? -2.2 * .004 : 0) : v), b.map((v, i) => i ? v * 1.004 + (i === 1 ? -2.2 * .004 : 0) : v), .025); }
      for (let x = x0 + 1.5; x < x1; x += 4) for (let j = 0; j < 16; j++) { const a = ring(x, j / 16 * pi * 2), b = ring(x, (j + 1) / 16 * pi * 2); k.rod(Mt.matte, '#3b4047', [a[0], 2.2 + (a[1] - 2.2) * 1.004, a[2] * 1.004], [b[0], 2.2 + (b[1] - 2.2) * 1.004, b[2] * 1.004], .022); }
    }
    // the rear cargo ramp and the clamshell doors under the upswept tail: hinge line, sides, the split
    { const R0 = -pi / 2, w = .62, pt = (x, th) => { const q = ring(x, th); return [q[0], 2.2 + (q[1] - 2.2) * 1.006, q[2] * 1.006]; };
      for (let j = 0; j < 6; j++) { const a = R0 - w + j / 6 * 2 * w, b = R0 - w + (j + 1) / 6 * 2 * w; rk.rod(Mt.matte, '#1c1f23', pt(14.2, a), pt(14.2, b), .05); rk.rod(Mt.matte, '#1c1f23', pt(21, a), pt(21, b), .045); }
      for (const sd of [-1, 1]) for (let x = 14.2; x < 26; x += 1.5) rk.rod(Mt.matte, '#1c1f23', pt(x, R0 + sd * w), pt(Math.min(26, x + 1.5), R0 + sd * w * (x > 21 ? .9 : 1)), .045);
      for (let x = 21; x < 26; x += 1.25) rk.rod(Mt.matte, '#1c1f23', pt(x, R0), pt(Math.min(26, x + 1.25), R0), .04); }
    // formation strip lights (the C-17's green night bands) on the forward fuselage and the fin
    for (const sd of [-1, 1]) { fk.box(Mt.hot, '#6dff9c', -15, 3.3, sd * 3.5, 3.2, .1, .04); rk.box(Mt.hot, '#6dff9c', 22.6, 12.4, sd * .42, .1, 3.6, .04, 0, 0, -.62); }
    // torn skin from the fight in the air: holes into the frames, panels peeled back, loose stringers
    for (const [grp, k, x, th] of [[front, fk, -13, 1.25], [front, fk, -6.5, .35], [front, fk, -17, 2.4], [rear, rk, 7.5, 2.1], [rear, rk, 12, .9]]) {
      const c = ring(x, th), n = V(0, Math.sin(th), Math.cos(th)).normalize();
      k.at(c[0], c[1], c[2], 0, () => {
        k.box(Mt.matte, '#111214', 0, 0, 0, 2.2, .14, 1.4, pi / 2 - th, 0, 0);
        for (let i = 0; i < 3; i++) k.box(Mt.metal, '#2b2e33', -.8 + i * .8, 0, 0, .1, .3, 1.5, pi / 2 - th, 0, 0);
        for (let i = 0; i < 3; i++) k.box(Mt.paint, '#a9b1ba', (i - 1) * .75, n.y * .25, n.z * .25, .7, .04, .9, pi / 2 - th + (R() - .5) * .9 + .6, 0, (R() - .5) * .6);
      });
    }
    // flight-deck glazing, the faint glow of the panels behind it
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) fk.box(Mt.glass, '#0c141b', -23.6 + i * .95, 4.3 - i * .12, s * (1.05 + i * .55), .85, .52, .06, 0, s * (.62 - i * .22), -.35);
    fk.box(Mt.glass, '#0c141b', -23.9, 4.35, 0, .8, .5, 1.7, 0, 0, -.55);
    // wings: flap and aileron hinge lines, leading-edge slats, winglets, engines on pylons
    const wingKit = (k, s, grp, skip) => {
      for (const [z0, z1] of [[4, 13], [13, 20], [20, 25]]) { k.rod(Mt.matte, '#2a2d31', [wLE(z0) + wC(z0) * .74, wY(z0) + .05 * wC(z0), s * z0], [wLE(z1) + wC(z1) * .74, wY(z1) + .05 * wC(z1), s * z1], .05);
        k.rod(Mt.paint, '#c4cad0', [wLE(z0) + .05, wY(z0), s * z0], [wLE(z1) + .05, wY(z1), s * z1], .12); }
      k.blade(Mt.paint, '#9aa2ab', wLE(26) + 1.7, wY(26) + .1, s * 26.1, 2.6, .12, 2.9, pi / 2 + s * .22, 0, 0);   // winglet: tapered, raked, canted out
      for (const z of ENG) { if (skip && skip(z)) continue;
        const x = wLE(z) + .8, y = wY(z) - 2.05, kk = k;
        kk.cyl(Mt.paint, '#8e959d', x, y, s * z, 1.18, 5.9, 0, 0, pi / 2); kk.cyl(Mt.metal, '#c9cfd4', x - 2.95, y, s * z, 1.2, .3, 0, 0, pi / 2);
        kk.cyl(Mt.matte, '#08090a', x - 3.02, y, s * z, 1.02, .12, 0, 0, pi / 2); kk.ball(Mt.metal, '#6c737a', x - 2.95, y, s * z, .32, .32, .32);
        kk.cyl(Mt.metal, '#3b4045', x + 3.25, y, s * z, .85, .9, 0, 0, pi / 2); kk.box(Mt.paint, '#8e959d', x + .6, y + 1.35, s * z, 5.4, 1.1, .38);
        for (let b = 0; b < 18; b++) { const a = b / 18 * pi * 2; kk.at(x - 2.9, y, s * z, 0, () => kk.box(Mt.metal, '#4a5056', 0, Math.cos(a) * .62, Math.sin(a) * .62, .05, .62, .14, a, 0, 0)); }   // fan blades
        kk.cyl(Mt.metal, '#c9cfd4', x - 3.12, y, s * z, .3, .25, 0, 0, pi / 2); kk.ball(Mt.metal, '#d5dade', x - 3.25, y, s * z, .3, .22, .22);   // spinner
        kk.cyl(Mt.matte, '#2c3034', x + .7, y, s * z, 1.19, .06, 0, 0, pi / 2); kk.cyl(Mt.matte, '#2c3034', x + 2, y, s * z, 1.19, .06, 0, 0, pi / 2);   // reverser seams
        kk.ball(Mt.metal, '#565c62', x + 3.75, y, s * z, .7, .5, .5);   // exhaust plug
        kk.box(Mt.paint, '#8e959d', x + 2.8, y + 1.05, s * z, 2.6, .55, .3, 0, 0, -.25);   // pylon fairing, sloping up to the trailing edge
        if (grp) burners.push([grp, V(x + 3.72, y, s * z)]); }
    };
    const burners = [];
    wingKit(fk, 1, front); wingKit(tk, -1, torn, z => z === ENG[0]); wingKit(ik, -1, innerL, z => z !== ENG[0]);
    // tail: rudder and elevator hinge lines, the fin-tip fairing, the cargo-ramp seams on the upswept belly
    rk.rod(Mt.matte, '#2a2d31', [21.6, 5.8, .32], [27.2, 16.4, .25], .05); rk.ball(Mt.paint, '#9aa2ab', 26.5, 16.7, 0, 3.4, .55, .7);
    for (const s of [1, -1]) rk.rod(Mt.matte, '#2a2d31', [26.8, 16.7, s * .6], [29.2, 16.3, s * 9.3], .05);
    for (const s of [1, -1]) rk.rod(Mt.matte, '#1f2226', [14, lin(FC, 14) - lin(FR, 14) * .9, s * 2.4], [25, lin(FC, 25) - lin(FR, 25) * .7, s * 1.2], .05);
    // the open fuselage either side of the break: a dark lining, the cargo floor, frames, torn stringers
    for (const [grp, k, x, s] of [[front, fk, -.6, -1], [rear, rk, .8, 1]]) {
      const sh = new T.Mesh(new T.CylinderGeometry(3.25, 3.25, 5, 24, 1, true), inner); sh.rotation.z = pi / 2; sh.position.set(x + s * 2.5, 2.25, 0); grp.add(sh);
      k.box(Mt.metal, '#3e4146', x + s * 3, -.15, 0, 6, .15, 5.4);
      for (let i = 1; i < 5; i++) for (let j = 0; j < 14; j++) { const a0 = ring(x + s * i * 1.2, j / 14 * pi * 2), a1 = ring(x + s * i * 1.2, (j + 1) / 14 * pi * 2); k.rod(Mt.metal, '#2b2e33', [a0[0], 2.2 + (a0[1] - 2.2) * .93, a0[2] * .93], [a1[0], 2.2 + (a1[1] - 2.2) * .93, a1[2] * .93], .09); }
      for (let i = 0; i < 22; i++) { const th = i / 22 * pi * 2, p = ring(x, th); k.box(Mt.matte, R() < .5 ? '#16181a' : '#5a6068', x - s * R() * .5, p[1], p[2], .2 + R() * .9, .1, .5 + R() * .7, 0, th, (R() - .5) * .8); }
      for (let i = 0; i < 8; i++) { const th = R() * pi * 2, p = ring(x, th); k.rod(Mt.metal, '#6e757b', p, [x - s * (1 + R() * 1.6), p[1] - R() * .8, p[2] * (1 + R() * .2)], .04); }
    }
    fk.finish(front, true); rk.finish(rear, true); tk.finish(torn, true); ik.finish(innerL, true);
    const nozzle = new T.MeshBasicMaterial({ color: '#ff9a4a', toneMapped: false, transparent: true, opacity: .55 });
    burners.forEach(([grp, p]) => { const m = new T.Mesh(new T.CircleGeometry(.7, 18), nozzle); m.position.copy(p); m.rotation.y = pi / 2; grp.add(m); });
    // the jet's own lights: red and green at the wingtips, white on the tail, red anti-collision beacons, white
    // strobes; landing lights in the nose-gear bay; lights inside the open bay once it breaks
    const lamp = (grp, col, size, p, period = 0, duty = 1, ph = 0) => { const gl = K.glow({ add: o => grp.add(o) }, col, size, p[0], p[1], p[2], .95); gl.renderOrder = 3; blink.push({ gl, period, duty, ph }); return gl; };
    lamp(torn, '#ff3326', 3.5, [wLE(26) + .6, wY(26), -26.6]); lamp(front, '#33ff6a', 3.5, [wLE(26) + .6, wY(26), 26.6]);
    lamp(torn, '#ffffff', 6, [wLE(26) + 1.2, wY(26), -26.6], 1.3, .07); lamp(front, '#ffffff', 6, [wLE(26) + 1.2, wY(26), 26.6], 1.3, .07, .02);
    lamp(rear, '#ffffff', 2.6, [27.4, 4.9, 0]); lamp(rear, '#ff2a1a', 4.5, [27.6, 16.9, 0], 1.1, .14, .4);
    lamp(front, '#ff2a1a', 4.5, [-8, roofY(-8) + .35, 0], 1.1, .14); lamp(front, '#ff2a1a', 4.5, [-10, -1.05, 0], 1.1, .14, .55);
    const land = [];
    for (const s of [-1, 1]) {
      const sp = new T.SpotLight('#fff3dc', 3.2, 220, .42, .5, 1.2); sp.position.set(-21, -.4, s * 1.1); const tg = new T.Object3D(); tg.position.set(-60, -9, s * 4); front.add(sp, tg); sp.target = tg; land.push(sp);
      land.push(lamp(front, '#fff6e6', 4, [-21.3, -.5, s * 1.1]));
    }
    const bay = [];
    for (const [grp, x] of [[front, -2.4], [rear, 2.6]]) { const L = new T.PointLight('#d6ecff', 0, 16, 1.6); L.position.set(x, 3.6, 0); grp.add(L); bay.push(L); }
    // LED cloaking tiles: one instanced, additive mesh per piece; tiles light in patches, the patches flickering
    // (on in flight, failing after the crash). A patch exposes opacity like a material so the timeline drives it.
    const gl = [], tq = new T.PlaneGeometry(1.05, 1.05), per = new Map([[front, []], [rear, []], [torn, []]]), pats = [];
    for (let i = 0; i < 80; i++) {
      const onWing = i % 3 === 0, col = new T.Color(['#4fd8ff', '#6f9cff', '#45e2d2', '#93bcff'][i % 4]), n = 2 + (R() * 3 | 0);
      let grp, p, nrm;
      if (onWing) { const sd = R() < .5 ? 1 : -1, z = 5 + R() * 19, u = .1 + R() * .55; grp = sd > 0 ? front : torn; p = V(wLE(z) + u * wC(z), wY(z) + .06 * wC(z) * (1 - Math.abs(u - .3)) + .05, sd * z); nrm = V(0, 1, 0); }
      else { const x = -21 + R() * 44; if (x > -.8 && x < 1) continue; const th = .15 + R() * (pi - .3); grp = x < 0 ? front : rear; p = V(...ring(x, th)); nrm = V(0, Math.sin(th), Math.cos(th)).normalize(); p.addScaledVector(nrm, .05); }
      const o = new T.Object3D(); o.position.copy(p); o.lookAt(p.clone().add(nrm)); o.updateMatrix();
      const list = per.get(grp), pat = { grp, ids: [], col };
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const m = new T.Matrix4().makeTranslation((a - n / 2) * 1.1, (b - n / 2) * 1.1, 0); pat.ids.push(list.length); list.push(o.matrix.clone().multiply(m)); }
      pats.push(pat);
    }
    const ims = new Map();
    for (const [grp, list] of per) { if (!list.length) continue; const im = new T.InstancedMesh(tq, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, depthWrite: false }), list.length);
      list.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, new T.Color(0, 0, 0)); }); im.frustumCulled = false; im.renderOrder = 2; grp.add(im); ims.set(grp, im); }
    const cTmp = new T.Color();
    pats.forEach(pat => { const im = ims.get(pat.grp); let last = -1;
      gl.push([{ material: { set opacity(v) { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - last) < .02) return; last = v; cTmp.copy(pat.col).multiplyScalar(v * .75); pat.ids.forEach(i => im.setColorAt(i, cTmp)); im.instanceColor.needsUpdate = true; } } }, R() * 10, 1.5 + R() * 5]); });
    glitch.push(gl);
    // cargo crates: Damage Control's yellow-banded containers
    const crate = (open) => {
      const g = new T.Group(), k = kit();
      k.box(Mt.metal, '#b9bdc0', 0, 0, 0, 2.4, 1.6, 1.6);
      for (const sx of [-1, 1]) { k.box(Mt.paint, '#d5ab18', sx * 1.1, 0, 0, .14, 1.62, 1.62); k.box(Mt.paint, '#141414', sx * 1.1, 0, 0, .15, .2, 1.63); }
      k.box(Mt.paint, '#2c3a52', 0, .2, .81, 1.2, .5, .02);
      if (open) { k.box(Mt.metal, '#b9bdc0', 0, .95, -1.1, 2.4, .08, 1.6, -1.1); k.ball(Mt.metal, '#b3202a', .3, .55, .1, .3, .32, .34); k.ball(Mt.metal, '#d7a643', .38, .55, .36, .2, .14, .06); }
      k.finish(g, true); return g;
    };
    const crates = [[1.5, 9, .4, 0], [-1, 13, 1.2, .2], [16, 15, -.5, 0, 1], [24, 6, .3, .4], [36, 4, 2, 0], [47, 1, .8, .3], [61, 5, -.3, 0], [76, 3, 1.4, .25], [-6, -11, .2, 0]]
      .map(([x, z, ry, tilt, open]) => ({ g: crate(open), end: [x, .82, z], rot: [tilt, ry, tilt * .5] }));
    // debris down the furrow, revealed as the jet passes
    const debris = [];
    for (let i = 0; i < 90; i++) { const x = 14 + Math.pow(R(), .7) * 140, z = (R() - .5) * (8 + x * .08); debris.push({ x, m: new T.Matrix4().compose(V(x, .14 + R() * .25, z), new T.Quaternion().setFromEuler(new T.Euler(R() * .5, R() * 6, R() * .4)), V(.5 + R() * 2.4, .06 + R() * .2, .4 + R() * 1.8)), c: R() < .35 ? '#1b1a19' : '#7b828a' }); }
    // the left inner engine, torn off its pylon and left in the furrow
    const engine = new T.Group(); { const k = kit(); k.cyl(Mt.paint, '#8e959d', 0, 0, 0, 1.18, 5.9, 0, 0, pi / 2); k.cyl(Mt.matte, '#08090a', -2.98, 0, 0, 1.02, .1, 0, 0, pi / 2); k.cyl(Mt.metal, '#3b4045', 3.25, 0, 0, .85, .9, 0, 0, pi / 2); k.box(Mt.metal, '#2a2d31', .6, 1.2, 0, 4, .7, .3, 0, 0, .3); k.finish(engine, true); }
    // the right inner engine on fire from the fight: flame streaming back off the nacelle, a glow, a small light
    const burn = new T.Group(); front.add(burn);
    { const x = wLE(ENG[0]) + .8, y = wY(ENG[0]) - 2.05, z = ENG[0];
      burn.position.set(x + 3.9, y + .2, z);
      const fl = new T.Mesh(new T.ConeGeometry(.75, 5.5, 12, 1, true), new T.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      fl.rotation.z = -pi / 2; fl.position.x = 2.6; burn.add(fl);
      const core = new T.Mesh(new T.ConeGeometry(.4, 3, 10, 1, true), new T.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      core.rotation.z = -pi / 2; core.position.x = 1.4; burn.add(core);
      K.glow({ add: o => burn.add(o) }, '#ff7a2a', 9, .5, 0, 0, .8);
      const L = new T.PointLight('#ff8a3a', 1.2, 24, 2); L.position.set(.5, .8, 0); burn.add(L);
      burn.userData = { fl, core, L }; }
    return { front, rear, torn, innerL, crates, debris, engine, skin, land, bay, burn, burnAt: V(wLE(ENG[0]) + .8 + 4.5, wY(ENG[0]) - 1.9, ENG[0]) };
  }

  // ------------------------------------------------------------------ the Vulture, Mark 2 wing suit
  // Brown shearling-collared flight jacket over a dark flight suit, the green-eyed helmet, talon boots, and the big
  // second-generation wings: about 9.8 m tip to tip (fxguide), steel blade feathers on articulated spars, turbines.
  function vulture(S, R) {
    const g = new T.Group(); let body = null;
    const jacket = std('#4d3322', .82), suitM = std('#2f332b', .7), fur = std('#d8ccb4', .95), gun = std('#3a3e40', .35, .8), gunD = std('#24282b', .4, .7),
      blade = std('#5d6463', .38, .82), bladeE = std('#8a918f', .3, .85), eye = new T.MeshBasicMaterial({ color: '#7dff5a', toneMapped: false });
    if (window.CH) {
      body = CH.figure({ add: o => g.add(o), up: f => S.up(f), scene: S.scene }, 'civilian', 0, 0, { pose: 'hover', outfit: 'tailored' });
      body.traverse(o => {
        if (!o.isMesh || !o.material || !o.material.color) return;
        const h = '#' + o.material.color.getHexString();
        o.material = h === '#323541' ? jacket : o.material.roughness > .5 && o.material.color.getHSL({}).l < .12 ? suitM : o.material;
      });
      const head = body.rig.head;
      head.children.forEach(c => { if (c.isMesh) c.visible = false; });
      const hk = new T.Group(); head.add(hk);
      const add = (geo, m, p, s, r = [0, 0, 0]) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; hk.add(o); return o; };
      add(egg, gun, [0, .1, .01], [.2, .22, .235]);
      add(egg, gunD, [0, .19, -.02], [.06, .1, .24]);                                  // crest
      add(cone, gun, [0, .05, .23], [.07, .16, .07], [pi / 2 + .25, 0, 0]);              // beak
      for (const s of [-1, 1]) add(egg, eye, [s * .085, .13, .19], [.07, .045, .04], [0, s * .45, s * -.25]);
      add(egg, gunD, [0, -.04, .14], [.13, .08, .1]);                                   // respirator
      // shearling collar
      const col = new T.Mesh(new T.TorusGeometry(.17, .06, 8, 18), fur); col.rotation.x = pi / 2; col.position.set(0, .62, -.01); body.rig.trunk.add(col);
      // talon boots: three claws forward and a spur
      for (const f of body.rig.feet) for (const [x, ry] of [[-.05, -.3], [0, 0], [.05, .3], [0, pi]]) { const c = new T.Mesh(cone, gun); c.scale.set(.025, .14, .025); c.position.set(x, -.06, ry === pi ? -.08 : .14); c.rotation.set(ry === pi ? -pi / 2 - .4 : pi / 2 + .5, ry, 0); f.add(c); }
    }
    // Harness and wing rig on the back (upper body frame)
    const rig = new T.Group(); rig.position.set(0, 1.42, -.2); g.add(rig);
    const rk = kit();
    rk.box(Mt.metal, '#30353a', 0, 0, -.1, .52, .62, .22); rk.box(Mt.metal, '#3e4448', 0, -.36, -.08, .3, .14, .2);
    for (const s of [-1, 1]) { rk.rod(Mt.metal, '#2a2e32', [s * .16, .28, .02], [s * .2, -.3, .14], .03); rk.box(Mt.lit, '#7dff5a', s * .12, .1, -.22, .05, .05, .01); }
    rk.finish(rig, true);
    const wings = [];
    // Mark 2 wings, about 9.8 m tip to tip (fxguide's 32 ft): an articulated steel spar (shoulder, elbow, wrist)
    // carrying rows of separate knife-like blade feathers that overlap like a bird's, secondaries along the arm,
    // long primaries fanning out from the wrist, a row of short coverts on top; two ducted turbines on each wing's
    // back, glowing, and lit seams along the spar.
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.set(s * .3, .15, -.25); rig.add(w);
      const wk = kit();
      const P0 = V(0, 0, 0), P1 = V(s * 1.5, .35, .15), P2 = V(s * 3.1, .62, .1), P3 = V(s * 4.6, .55, -.12);
      const along = u => u < .48 ? P0.clone().lerp(P1, u / .48) : P1.clone().lerp(P2, (u - .48) / .52);
      wk.rod(Mt.metal, '#3b423f', P0.toArray(), P1.toArray(), .085); wk.rod(Mt.metal, '#3b423f', P1.toArray(), P2.toArray(), .07); wk.rod(Mt.metal, '#3b423f', P2.toArray(), P3.toArray(), .05);
      for (const p of [P1, P2]) { wk.ball(Mt.metal, '#2c3230', p.x, p.y, p.z, .13, .13, .13); wk.ball(Mt.hot, '#ffb24a', p.x, p.y + .1, p.z + .06, .045, .045, .045); }
      // spar armour: overlapping plates along the leading edge, lit seams between them
      for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, a = along(u); wk.at(a.x, a.y + .05, a.z + .06, 0, () => { wk.box(Mt.metal, i % 2 ? '#56605b' : '#4a534f', 0, 0, 0, .42, .09, .3); wk.box(Mt.hot, '#ffa640', s * .2, .02, .1, .03, .03, .2); }, 0, s * (.12 + u * .1)); }
      const feather = (a, L, wd, phi, col, dy, droop) => wk.at(a.x, a.y + dy, a.z, -s * phi, () => {
        wk.blade(Mt.metal, col, 0, 0, 0, wd, .035, L);
        wk.box(Mt.metal, '#a7afab', s * wd * .44, .012, -L * .42, .035, .04, L * .78);       // bright bevel on the cutting edge
        wk.box(Mt.metal, '#262b29', 0, .02, -.08, wd * 1.05, .07, .18);                    // root clamp
      }, droop);
      // secondaries along the arm
      for (let i = 0; i < 12; i++) { const u = .06 + i / 11 * .94; feather(along(u), 1.25 + .5 * u, .4, .05 + u * .3, i % 2 ? '#5b635f' : '#515955', -.01 * i, -.1 - .05 * u); }
      // primaries from the wrist to the tip, fanning out
      for (let i = 0; i < 8; i++) { if (s < 0 && i === 5) continue;                        // one blade shot away on the left wing
        const u = i / 7, a = P2.clone().lerp(P3, u); feather(a, 2 + .55 * Math.sin(u * pi * .9), .33, .45 + u * .95, i % 2 ? '#5f6763' : '#545c58', -.12 - .012 * i, -.12); }
      // coverts over the roots
      for (let i = 0; i < 10; i++) { const u = .05 + i / 9 * .9; feather(along(u), .72, .42, .1 + u * .3, '#3f4643', .06, -.05); }
      // two ducted turbines on the back of each wing
      for (const [u, r] of [[.3, .3], [.6, .25]]) {
        const c = along(u).add(V(0, .3, -.35));
        wk.at(c.x, c.y, c.z, 0, () => { wk.cyl(Mt.metal, '#2c3230', 0, 0, 0, r, .62, pi / 2, 0, 0); wk.cyl(Mt.matte, '#0a0b0b', 0, 0, .02, r * .84, .6, pi / 2, 0, 0); wk.cyl(Mt.hot, '#ffcf7a', 0, 0, -.28, r * .62, .04, pi / 2, 0, 0); wk.cyl(Mt.metal, '#8c9490', 0, 0, .3, r * .22, .1, pi / 2, 0, 0); for (const k of [0, 1, 2, 3]) wk.box(Mt.metal, '#3e4542', Math.cos(k * pi / 2) * r * .9, Math.sin(k * pi / 2) * r * .9, 0, .05, .05, .6); });
        const gl = K.glow({ add: o => w.add(o) }, s < 0 && u > .5 ? '#ff7a2a' : '#ffc070', r * 6, c.x, c.y, c.z - .45, .8);
        wings.push({ gl, s, t: u });
      }
      wk.finish(w, true);
      wings.push({ w, s });
    }
    g.userData.swipe = 0; g.userData.over = 0;
    S.up(t => wings.forEach(o => {
      const sw = g.userData.swipe, ov = g.userData.over;
      if (o.w) { o.w.rotation.set(-.08 + .06 * Math.sin(t * 2.2 + 1) + sw * .25, -o.s * sw * .9 * (.55 + .45 * Math.sin(t * 13)), o.s * (.32 + .14 * Math.sin(t * 2.2) + ov * .12 * Math.sin(t * 31))); }
      else o.gl.material.opacity = ov ? JIT() : (o.s < 0 && o.t > .5 ? .5 + .5 * Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)) : .7 + .1 * Math.sin(t * 9));
    }));
    return { g, body };
  }

  // ------------------------------------------------------------------ the crash and the fight, one 60 s loop
  // Old-frame (the wreck group, mirrored so the jet travels east): +x is back along the furrow, nose toward -x.
  const JIT = K.rng(538);   // seeded flicker, so a frozen moment is the same every visit
  const TOT = 60, TA = 6, V0 = 55, SD = 150, AC = V0 * V0 / (2 * SD), TS = 2 * SD / V0, TD = TA, TR = TA + TS;
  const TB = TD + (V0 - Math.sqrt(V0 * V0 - 2 * AC * (SD - 70))) / AC;      // the back breaks at 70 m from rest
  const T_EX = 38.4;
  const skidS = t => t < TD ? SD : t > TR ? 0 : SD - (V0 * (t - TD) - .5 * AC * (t - TD) ** 2);
  const speed = t => t < TD ? 75 : t > TR ? 0 : V0 - AC * (t - TD);
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

  // The beach at the frozen moment: what a September night leaves on the sand, and what the crash has added.
  // Beach-local metres (x along the shore, z toward the sea); everything is set on the sand's own height.
  function stillBeach(S, W0, c) {
    const k = STK.kit(S, { seed: 2016 }), rnd = k.rnd;
    let sand = null; S.scene.traverse(o => { if (o.isMesh && o.name === 'Coney Island beach') sand = o; });
    const rc = new T.Raycaster(), org = V(), dn = V(0, -1, 0), ax = V(0, 1, 0);
    const yAt = (x, z) => { if (!sand) return .05; org.set(x, 0, z).applyAxisAngle(ax, BEACH); org.x += W0[0]; org.z += W0[1]; org.y = 30; rc.set(org, dn); const h = rc.intersectObject(sand, false)[0]; return h ? h.point.y : .05; };
    const at = (x, z, f, ry = 0) => { k.push(x, yAt(x, z), z, ry); f(); k.pop(); };
    if (sand) sand.updateWorldMatrix(true, false);
    k.push(W0[0], 0, W0[1], BEACH);
    // footprints: his run up the beach from the wreck, and the scuffed ring where he has braced against the pull
    const trail = [c.L1, c.SPF, c.SP];
    for (let i = 0; i + 1 < trail.length; i++) { const a = trail[i], b = trail[i + 1], L = a.distanceTo(b), ry = Math.atan2(b.x - a.x, b.z - a.z);
      for (let d = .4, n = 0; d < L - .3; d += .62, n++) { const u = d / L, sd = n % 2 ? .13 : -.13; at(a.x + (b.x - a.x) * u + Math.cos(ry) * sd, a.z + (b.z - a.z) * u - Math.sin(ry) * sd, () => { k.slab('#57452f', 0, 0, .11, .27, 0, .012); k.slab('#6b563a', 0, .16, .1, .08, 0, .014); }, ry); } }
    for (let i = 0; i < 16; i++) { const a = rnd(6.3), d = rnd(.2, 1.1); at(c.SP.x + Math.cos(a) * d, c.SP.z + Math.sin(a) * d, () => k.slab('#5b4932', 0, 0, rnd(.1, .2), rnd(.25, .6), 0, .012), rnd(6.3)); }
    // the beach rake's last pass: two pairs of ribbed tracks along the shore
    for (const z0 of [41.2, 47.6]) for (const dz of [0, 1.7]) for (let x = -44; x < 60; x += 1.1) at(x, z0 + dz + Math.sin(x * .07) * .5, () => { for (let j = 0; j < 3; j++) k.slab('#7a654a', -.37 + j * .37, 0, .05, .26, .5, .012); });
    // the wrack line and the water's leavings: weed, shells, driftwood, a few cans
    for (let x = -50; x < 64; x += .8) { const z = 55.2 + Math.sin(x * .13) * 1.2 + Math.sin(x * .41) * .5 + rnd(-.3, .3); at(x, z, () => { k.slab(k.pick(['#1e2a1c', '#2a3322', '#32301f', '#1a2420']), 0, 0, rnd(.4, 1.3), rnd(.12, .4), rnd(-.3, .3), .012); if (rnd(1) < .35) k.rock('matte', k.pick(['#d8d0bf', '#b9ad98', '#8f8676']), rnd(-.4, .4), 0, rnd(-.3, .3), rnd(.04, .09), .03, rnd(.04, .08), rnd(6)); }, rnd(-.2, .2)); }
    at(-1.2, 53.6, () => { k.cyl('matte', '#5e5142', 0, .02, 0, .2, 2.6, 7, 0, pi / 2, 0); k.cyl('matte', '#54483a', .5, .1, .3, .08, .9, 6, .6, pi / 2 - .5, 0); }, .4);
    at(11, 52.4, () => k.cyl('matte', '#66584a', 0, .02, 0, .14, 1.8, 7, 0, pi / 2, 0), -.5);
    for (let i = 0; i < 14; i++) at(rnd(-14, 16), rnd(40, 54), () => k.cyl('metal', k.pick(['#b9bec4', '#c2392f', '#2f6fb0', '#d9d4c6']), 0, .0, 0, .033, .12, 7, 0, pi / 2, 0), rnd(6.3));
    // the lifeguards' gear, left for the morning: a chair, an upturned boat, a rescue board, the red flag post
    at(14, 38, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rod('paint', '#e9e6dc', [sx * 1.0, 0, sz * 1.1], [sx * .62, 2.5, sz * .5], .055);
      for (const sx of [-1, 1]) { k.rod('paint', '#e9e6dc', [sx * .95, .8, 1.02], [sx * .85, 1.5, -.9], .035); k.rod('paint', '#e9e6dc', [sx * .62, 2.5, .5], [sx * .62, 3.5, -.55], .045); k.rod('paint', '#e9e6dc', [sx * .62, 3.0, .5], [sx * .62, 3.0, -.45], .03); }
      k.box('paint', '#e9e6dc', 0, 2.45, 0, 1.5, .08, 1.15); k.box('paint', '#e9e6dc', 0, 2.5, -.5, 1.4, 1.05, .06, 0, -.12);
      for (let i = 0; i < 6; i++) k.box('paint', '#e9e6dc', 0, .35 + i * .37, 1.08 - i * .1, 1.5 - i * .1, .05, .1);
      k.box('paint', '#c2392f', 0, 3.05, -.58, 1.0, .34, .02, 0, -.12);
    }, -.5);
    at(18.5, 41.5, () => { k.add('paint', 'ball', '#d9641c', 0, 0, 0, 1.25, 1.1, 4.4); k.box('paint', '#e9e6dc', 0, .5, 0, .08, .1, 4.0); k.box('matte', '#3a332a', 0, 0, 0, 1.36, .07, 4.5); }, .9);
    at(12.2, 40.6, () => k.box('paint', '#e8d23a', 0, .05, 0, .55, .09, 3.0, 0, 0, .04), .3);
    at(9.5, 51, () => { k.cyl('paint', '#e9e6dc', 0, 0, 0, .04, 3.2, 6); k.box('paint', '#c2392f', .32, 2.6, 0, .6, .45, .015, 0, 0, 0); });
    // park barrels along the back of the beach, one knocked over by the blast; what somebody forgot
    for (const [x, z, tip] of [[-22, 30, 0], [-2, 27.5, 1], [24, 29, 0], [44, 31, 0]]) at(x, z, () => { k.push(0, tip ? .3 : 0, 0, 0, 1, tip ? 1.5 : 0); k.cyl('paint', '#2c5a3a', 0, 0, 0, .3, .9, 10); k.cyl('matte', '#101210', 0, .88, 0, .27, .03, 10); k.pop(); if (tip) k.papers(.6, .9, 1.4, 9); }, rnd(6));
    at(1.8, 47.4, () => { k.box('paint', '#2f6fb0', 0, .28, 0, .55, .03, .5); k.box('paint', '#2f6fb0', 0, .3, -.24, .55, .6, .03, 0, -.35); for (const sx of [-1, 1]) { k.rod('metal', '#b9bec4', [sx * .27, 0, .26], [sx * .27, .32, -.2], .012); k.rod('metal', '#b9bec4', [sx * .27, 0, -.3], [sx * .27, .32, .2], .012); } k.slab('#b8413a', .9, .3, .8, 1.7, .2, .012); }, 2.4);
    // what is still burning: embers and scorched sand thrown seaward of the wreck
    for (let i = 0; i < 46; i++) { const x = rnd(-22, 20), z = rnd(8, 46) ; at(x, z, () => { const r = rnd(.08, .22); k.disc('#3a2e22', 0, 0, r, .012); if (i % 3 < 2) k.glow(k.pick(['#ff7a1e', '#ff9a2e', '#ff5a12']), 0, .02, 0, rnd(.04, .12), .03, rnd(.04, .12), rnd(2.5, 6)); else k.rock('metal', '#2a2c30', 0, 0, 0, rnd(.1, .3), .06, rnd(.1, .25), rnd(6), rnd(-.3, .3)); }); }
    k.pop();
    // two who were walking the tide line when it came down
    for (const [x, z, pose] of [[23, 33, 'watch'], [24.1, 33.6, 'hold']]) { const y = yAt(x, z), q = V(x, 0, z).applyAxisAngle(ax, BEACH); k.person(q.x + W0[0], q.z + W0[1], BEACH + Math.atan2(-x, -z + 5), { y, pose, lod: 1 }); }
    k.finish('Coney Island beach, still');
    STK.hold(S);
  }

  SC.coney.build = async function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    const W0 = ll(40.5721, -73.9817);
    const root = new T.Group(); root.position.set(W0[0], 0, W0[1]); root.rotation.y = BEACH;
    const toW = p => V(...p).applyAxisAngle(V(0, 1, 0), BEACH).add(V(W0[0], 0, W0[1])).toArray();
    await SC._h.baseA(S, D, 'night', { shadow: 90, at: toW([-20, 0, 10]), land: { park: '#28301f' } });
    S.near = .2; S.add(root);
    const R = rng(77);
    const q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null;
    const clock = () => pin != null ? (pin < 0 ? 56 : pin) : S.t % TOT;

    await SC._h.pause();
    // ---- the place: Coney Island is a district of the shared city (districts/coney.js). The beach, the surf, the
    // boardwalk, the pier, the groynes and the rides are its; this scene only brings the crash.
    const CI = K.districts.use(S, D, 'coney', { night: true, without: ['crowd'] }), sandTex = CI.anchors.sandTex;

    await SC._h.pause();
    // ---- the wreck group: mirrored old frame so the jet comes in from the west and ploughs east
    const wreck = new T.Group(); wreck.scale.x = -1; root.add(wreck);
    const wW = p => toW([-p[0], p[1], p[2]]);
    const glitch = [], blink = [], J = jet(rng(9), glitch, blink);
    [J.front, J.rear, J.torn].forEach(g => { g.matrixAutoUpdate = false; wreck.add(g); });
    const FIN = { front: [V(-1.5, 1.1, 0), new T.Quaternion().setFromEuler(new T.Euler(.07, .05, -.035))], rear: [V(3.4, 1.9, 3.2), new T.Quaternion().setFromEuler(new T.Euler(-.11, -.3, .06))], torn: [V(26, .55, -26), new T.Quaternion().setFromEuler(new T.Euler(pi - .04, .55, .02))] };
    const TC = V(-2.6, 4.5, -14.5);   // the torn wing's own middle, its spin pivot
    // approach path (old frame): in over Surf Avenue past the Parachute Jump, down onto the sand east of the pier
    const path = new T.CatmullRomCurve3([V(600, 105, -250), V(410, 62, -112), V(270, 24, -28), V(196, 6, -3), V(SD, 1.1, 0)], false, 'centripetal');
    const Mtmp = new T.Matrix4(), U0 = V(0, 1, 0);
    function planePose(t, out) {   // [pos, quat] of the whole jet
      if (t < TD) {
        // The nose is plane-local -x, so local +x points back along the path (against the direction of travel);
        // the bank drops the wing on the inside of the turn.
        const u = t / TA, p = path.getPointAt(u), d = path.getTangentAt(u), d2 = path.getTangentAt(Math.min(1, u + .04));
        const X = d.clone().negate(), Z = X.clone().cross(U0).normalize(), Y = Z.clone().cross(X);
        const roll = Math.max(-.35, Math.min(.35, d2.clone().sub(d).dot(Z) * 9)) * (1 - sm((u - .8) / .2));
        const q = new T.Quaternion().setFromRotationMatrix(Mtmp.makeBasis(X, Y, Z)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
        // flare: the nose comes up over the last second
        q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -.12 * sm((u - .82) / .18)));
        out[0].copy(p); out[1].copy(q); return;
      }
      const s = skidS(t), k = speed(t) / V0;
      out[0].set(s, 1.1 + .12 * Math.sin(t * 21) * k, .8 * Math.sin((t - TD) * .9) * k);
      out[1].setFromEuler(new T.Euler(.05 * Math.sin(t * 17) * k, .04 * Math.sin(t * 2.1) * k, -.06 * k + .02 * Math.sin(t * 13) * k));
    }
    const pp = [V(), new T.Quaternion()], pb = [V(), new T.Quaternion()];
    const setM = (g, p, qq, piv) => { g.matrix.compose(p, qq, V(1, 1, 1)); if (piv) g.matrix.multiply(new T.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z)); g.matrixWorldNeedsUpdate = true; };
    const frontPose = (t, out) => { planePose(t, out); if (t >= TD) { const u = sm((t - TD) / TS); out[0].lerp(FIN.front[0].clone().add(V(skidS(t), 0, 0)), u); out[1].slerp(FIN.front[1], u); } };
    frontPose(TB, pb);
    await SC._h.pause();
    // the burning engine's smoke trail, laid along where it has been (sampled from the pose at earlier times)
    const NT = 120, trail = points(NT, 7, '#3a3532', K.smokeTex, false, .55); wreck.add(trail.o);
    const tpq = [V(), new T.Quaternion()], tM = new T.Matrix4(), tv = [];
    for (let i = 0; i < NT; i++) tv.push([R(), (R() - .5) * 2, (R() - .5) * 2]);
    function placeTrail(t) {
      trail.o.visible = t < TR + 4;
      if (!trail.o.visible) return;
      for (let i = 0; i < NT; i++) { const [p, a, b] = tv[i], age = ((p + S.t * .35) % 1) * 4, tp = t - age;
        if (tp < 0 || tp > TR) { trail.pos[i * 3 + 1] = -99; continue; }
        frontPose(tp, tpq); tM.compose(tpq[0], tpq[1], V(1, 1, 1)); const q = J.burnAt.clone().applyMatrix4(tM);
        trail.pos.set([q.x + a * age * 1.2, q.y + age * (1.2 + .5 * b) + age * age * .3, q.z + b * age * 1.2], i * 3); }
      trail.g.attributes.position.needsUpdate = true; trail.m.opacity = .55 * Math.min(1, Math.max(0, (TR + 4 - t) / 4));
    }
    function placeJet(t) {
      frontPose(t, pp); setM(J.front, pp[0], pp[1]);
      if (t < TB) { setM(J.rear, pp[0], pp[1]); setM(J.torn, pp[0].clone().add(TC.clone().applyQuaternion(pp[1])), pp[1], TC); return; }
      const v1 = Math.min(1, (t - TB) / (TR + .8 - TB)), e1 = 1 - (1 - v1) ** 2;
      setM(J.rear, pb[0].clone().lerp(FIN.rear[0], e1).add(V(0, Math.sin(pi * v1) * 1.4, 0)), pb[1].clone().slerp(FIN.rear[1], e1).multiply(new T.Quaternion().setFromAxisAngle(U0, .55 * Math.sin(pi * v1))));
      const v2 = Math.min(1, (t - TB) / (TR + 1.4 - TB)), e2 = 1 - (1 - v2) ** 2, P0 = pb[0].clone().add(TC.clone().applyQuaternion(pb[1])), P1 = FIN.torn[0].clone().add(TC.clone().applyQuaternion(FIN.torn[1]));
      setM(J.torn, P0.lerp(P1, e2).add(V(0, Math.sin(pi * v2) * 9, 0)), pb[1].clone().slerp(FIN.torn[1], e2).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), pi * 2 * e2)), TC);
    }
    await SC._h.pause();
    // crates thrown from the bay
    J.crates.forEach((c, i) => { c.g.matrixAutoUpdate = true; wreck.add(c.g); c.t0 = TB + .2 + i * .22; c.h = 3 + R() * 5; c.spin = (R() - .5) * 10; c.from = pb[0].clone().add(V(1, 1.6, (R() - .5) * 4).applyQuaternion(pb[1])); });
    function placeCrates(t) { J.crates.forEach(c => { const v = (t - c.t0) / 2.2; c.g.visible = v >= 0; if (v < 0) return; const e = Math.min(1, v), end = V(...c.end);
      c.g.position.copy(c.from).lerp(end, 1 - (1 - e) ** 1.6).add(V(0, Math.sin(pi * e) * c.h, 0)); c.g.rotation.set(c.rot[0] * e + c.spin * (1 - e), c.rot[1] + c.spin * .5 * (1 - e), c.rot[2]); }); }
    await SC._h.pause();
    // debris, revealed behind the jet
    const dIM = new T.InstancedMesh(cube, Mt.metal, J.debris.length); dIM.castShadow = dIM.receiveShadow = true; dIM.frustumCulled = false; wreck.add(dIM);
    J.debris.forEach((d, i) => dIM.setColorAt(i, new T.Color(d.c)));
    const ZERO = new T.Matrix4().makeScale(0, 0, 0); let dShown = -1;
    function placeDebris(t) { const s = t < TD ? 1e9 : skidS(t) + 10; let n = 0; J.debris.forEach((d, i) => { const on = d.x > s; dIM.setMatrixAt(i, on ? d.m : ZERO); n += on; }); if (n !== dShown) { dIM.instanceMatrix.needsUpdate = true; dShown = n; } }
    await SC._h.pause();
    // a torn-off engine left behind in the furrow
    J.engine.position.set(54, 1.05, -3.5); J.engine.rotation.set(0, .5, .08); wreck.add(J.engine);
    await SC._h.pause();
    // the furrow, columns ordered from the touchdown point toward the wreck so it can be drawn as it is cut
    const FX0 = 12, FX1 = SD + 12, FN = 150, FZ = 40, FW = 26;
    const furrow = (() => {
      const P = [], C = [], I = [], c = new T.Color(), Rf = rng(12);
      for (let i = 0; i <= FN; i++) { const x = FX1 - (FX1 - FX0) * i / FN, fade = Math.max(.15, Math.min(1, (FX1 - x) / 25)) * Math.max(.4, 1 - (FX1 - x) / 400);
        for (let j = 0; j <= FZ; j++) { const z = -FW / 2 + FW * j / FZ, w = 4.2 + 1.1 * Math.sin(x * .07) + (x - FX0) * .008, a = Math.abs(z - .6 * Math.sin(x * .02)) / w;
          const ridge = Math.exp(-((a - 1.05) ** 2) * 9) * (.9 * fade + .1), trough = a < 1 ? -.16 * (1 - a * a) : 0, edge = Math.max(0, 1 - Math.abs(z) / (FW / 2));
          P.push(x, (ridge + trough + (Rf() - .5) * .07) * Math.min(1, edge * 3), z);
          const burn = a < 1 ? .78 : Math.max(0, 1 - (a - 1) * 2) * .25; c.set('#9a8a6c').lerp(new T.Color('#231e1a'), burn); C.push(c.r, c.g, c.b); } }
      for (let i = 0; i < FN; i++) for (let j = 0; j < FZ; j++) { const a = i * (FZ + 1) + j, b = a + FZ + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      const m = new T.Mesh(g, std('#ffffff', .97, 0, { vertexColors: true, map: sandTex, polygonOffset: true, polygonOffsetFactor: -1 })); m.position.y = .34; m.receiveShadow = true; m.frustumCulled = false; wreck.add(m); return m; })();
    const placeFurrow = t => { const s = t < TD ? FX1 : skidS(t) + 12, cols = Math.max(0, Math.min(FN, Math.floor((FX1 - s) / (FX1 - FX0) * FN))); furrow.geometry.setDrawRange(0, cols * FZ * 6); };
    { const g = new T.SphereGeometry(1, 28, 10, 0, pi * 2, 0, pi / 2), m = new T.Mesh(g, std('#8d7d62', .98, 0, { map: sandTex })); m.scale.set(3.2, .9, 8); m.position.set(-27.6, .1, 0); m.receiveShadow = m.castShadow = true; wreck.add(m); J.heap = m; }
    await SC._h.pause();
    // fires: captured so they only burn once the jet is down
    const fireSet = (p, k, o, when, dark) => { const n0 = S.scene.children.length; K.fire(S, p[0], p[1], p[2], k, o); let objs = S.scene.children.slice(n0); if (dark) objs = objs.filter(x => { if (x.isLight) { S.scene.remove(x); return false; } return true; }); return { objs, when }; };   // dark: no light of its own
    const fires = [];
    [[-6.5, 7.2, 6, .9], [5, 7.4, 3, .85], [26, 1.4, -26, .9], [12, 3, -6, .65], [57, 1, -2, .6], [-6, 3.8, 9.8, .7]].forEach(([x, y, z, k], i) => fires.push(fireSet(wW([x, y, z]), k, { smokeCol: '#151312' }, t => t > TR - .4 + i * .3)));
    await SC._h.pause();
    // burning debris thrown seaward toward where the fight happens
    [[-10, .3, 27, .45], [13, .3, 42, .4], [-15, .3, 46, .35]].forEach(([x, y, z, k], i) => fires.push(fireSet(toW([x, y, z]), k, { smoke: i === 0, smokeCol: '#141210' }, t => t > TR + .6 + i * .4, i > 0)));
    await SC._h.pause();
    // the firelight off the burning wreck, spilling over the sand toward the sea
    const wash = [[wW([0, 10, 4]), 2.4, 80], [toW([0, 6, 22]), 1.3, 46]].map(([p, I, d]) => { const L = new T.PointLight('#ff9a52', 0, d, 1.2); L.position.set(...p); S.add(L); return [L, I]; });
    [52, 92, 130].forEach((x, i) => fires.push(fireSet(wW([x, .4, (R() - .5) * 5]), .5, { smoke: i !== 1, smokeCol: '#141210' }, t => t > TD && skidS(t) < x - 6, true)));
    await SC._h.pause();
    // sand thrown up and sparks off the belly while it skids
    const NSP = 900, sand = points(NSP, 3.2, '#cdb892', K.smokeTex, false, .55), spark = points(260, .32, '#ffc070', K.dotTex, true, 1);
    wreck.add(sand.o, spark.o);
    const sp = []; for (let i = 0; i < NSP; i++) sp.push([R(), (R() - .5) * 2, R(), R(), R()]);
    const kp = []; for (let i = 0; i < 260; i++) kp.push([R(), (R() - .5) * 2, R(), R(), R()]);
    function placeSpray(t) {
      const emit = (arr, pts, life, up, out, spread) => { for (let i = 0; i < arr.length; i++) { const [b, side, a, c, d] = arr[i], tb = TD + b * (TS - .4), dt = t - tb;
        if (dt < 0 || dt > life || t > TR + life) { pts.pos[i * 3 + 1] = -99; continue; }
        const s0 = skidS(tb), v = speed(tb), x = s0 - 18 + a * 30, z = side * (4 + c * spread), vx = -v * (.15 + .35 * d), vy = up * (.5 + a), vz = side * out * (.3 + c);
        pts.pos.set([x + vx * dt, Math.max(.05, .4 + vy * dt - 4.9 * dt * dt), z + vz * dt], i * 3); } pts.g.attributes.position.needsUpdate = true; };
      emit(sp, sand, 1.6, 7, 9, 22); emit(kp, spark, .7, 4, 6, 10);
    }

    await SC._h.pause();
    // ---- Spider-Man (homemade suit): one figure per beat
    const fig = (pose, o = {}) => { const h = new T.Group(); root.add(h); h.visible = false; let f = null; try { f = CH.figure({ add: x => h.add(x), up: fn => S.up(fn), scene: S.scene }, 'spiderman-homemade', 0, 0, { pose, phase: R(), ...o }); } catch (e) { console.warn('coney figure', e); } return { h, f }; };
    const vul = vulture(S, R); vul.g.visible = false; root.add(vul.g);
    const hookA = new T.Object3D(), hookB = new T.Object3D(); vul.g.add(hookA, hookB); hookA.position.set(.2, 1.3, .1); hookB.position.set(-.2, 1.25, .1);
    await SC._h.pause();
    // Toomes after the explosion: the jacket, no wings, face down in the sand
    const toomes = new T.Group(); toomes.visible = false; root.add(toomes);
    const tHook = new T.Object3D(); toomes.add(tHook); tHook.position.set(0, .2, 1.3);
    try { const tb = CH.figure({ add: x => toomes.add(x), up: fn => S.up(fn), scene: S.scene }, 'civilian', 0, 0, { pose: 'stand', outfit: 'tailored' }); tb.traverse(o => { if (o.isMesh && o.material && o.material.color && '#' + o.material.color.getHexString() === '#323541') o.material = std('#4d3322', .82); }); tb.rotation.x = pi / 2; tb.position.set(0, .22, -.9); } catch (e) { }
    const sCrouch = window.CH ? fig('crouch') : null, sFight = window.CH ? fig('fight') : null, sPull = window.CH ? fig('web-pull', { targets: [hookB, hookA] }) : null,
      sRun = window.CH ? fig('run') : null, sDrag = window.CH ? fig('web-pull', { targets: [tHook, tHook] }) : null;
    const lean = (F, amt) => F && F.f && S.up(t => { const r = F.f.rig; if (!r || !F.h.visible) return; (r.knees || []).forEach((k2, i) => { k2.rotation.x = .5 + .05 * Math.sin(t * 3 + i); }); (r.legs || []).forEach((l, i) => { l.rotation.x = -.35 + (i ? .25 : -.1); l.rotation.z = (i ? 1 : -1) * .14; }); });
    lean(sPull); lean(sDrag);
    await SC._h.pause();
    // the arc reactor crate
    const crate = new T.Group(); root.add(crate);
    { const ck = kit(); ck.box(Mt.metal, '#7e8488', 0, 0, 0, 1.8, 1.2, 1.2); for (const sx of [-1, 1]) ck.box(Mt.paint, '#d5ab18', sx * .85, 0, 0, .12, 1.22, 1.22);
      for (let i = 0; i < 3; i++) { ck.cyl(Mt.lit, '#8ff0ff', -.5 + i * .5, .1, .61, .17, .03, pi / 2, 0, 0); ck.cyl(Mt.metal, '#d0d6da', -.5 + i * .5, .1, .62, .2, .02, pi / 2, 0, 0); } ck.finish(crate, true); }
    { const cl = new T.PointLight('#7fe8ff', .5, 8, 1.6); crate.add(cl); cl.position.set(0, .3, 1.8); K.glow({ add: o => crate.add(o) }, '#8ff0ff', 1.3, 0, .1, .7, .55); }
    const CR0 = V(8.5, .75, 30.5), CRF = V(8.8, .62, 33.2), VP = V(6, 5.6, 36), SP = V(-3.2, .07, 44.5), SPF = V(-4.5, .07, 40), L1 = V(-6, .07, 37.5), FS = V(4.6, .2, 31), SS = V(3.2, .2, 38);
    const fsFire = fireSet(toW([FS.x, .3, FS.z - 1.2]), .55, { smokeCol: '#151312' }, t => t > T_EX);
    fires.push(fsFire);
    await SC._h.pause();
    // the explosion
    const boom = K.glow({ add: o => root.add(o) }, '#ffb35a', 1, 0, 0, 0, 0), boomL = new T.PointLight('#ffb060', 0, 55, 1.8); root.add(boomL);
    const NB = 240, burst = points(NB, .22, '#ffb060', K.dotTex, true, 1); root.add(burst.o);
    const bv = []; for (let i = 0; i < NB; i++) { const a = R() * pi * 2, e = R() * pi - pi / 2, s = 6 + R() * 14; bv.push([Math.cos(a) * Math.cos(e) * s, Math.abs(Math.sin(e)) * s + 2, Math.sin(a) * Math.cos(e) * s]); }
    const shards = []; for (let i = 0; i < 14; i++) { const m = new T.Mesh(cube, std('#5d6463', .4, .8)); m.scale.set(.3, 2 + R() * 1.5, .04); m.castShadow = true; m.visible = false; root.add(m); shards.push([m, V((R() - .5) * 9, 2 + R() * 5, (R() - .5) * 9), V(R(), R(), R()).multiplyScalar(8)]); }
    const sparks = points(160, .12, '#ffd08a', K.dotTex); root.add(sparks.o);
    const sv = []; for (let i = 0; i < 160; i++) sv.push([R(), (R() - .5) * 3, R() * 2, (R() - .5) * 3, .5 + R()]);
    await SC._h.pause();
    // web lines tying Toomes to the crate, for the police
    const webM = std('#eef3f6', .5, 0, { emissive: '#8a9096', emissiveIntensity: .3 }), ties = [];
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 5, 1, true), webM); m.visible = false; root.add(m); ties.push(m); }
    const line = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(U0, d.clone().normalize()); m.scale.y = d.length(); };
    const face = (h, p) => { const d = p.clone().sub(h.position); h.rotation.y = Math.atan2(d.x, d.z); };
    const tmp = V(), tmp2 = V();

    await SC._h.pause();
    // ---- the timeline
    let release = null;
    function play(t) {
      placeJet(t); placeCrates(t); placeDebris(t); placeFurrow(t); placeSpray(t); placeTrail(t);
      { const b = J.burn, u = b.userData, f = .8 + .2 * Math.sin(S.t * 23) * Math.sin(S.t * 7.7); b.visible = t < TR + .5; u.fl.scale.set(1, f * (t < TD ? 1.25 : .8), 1); u.core.scale.y = .8 + .3 * f; u.L.intensity = 1.2 * f; }
      // the jet's own lights: landing lights until it stops, the bay lights once it breaks open, flashing beacons
      const lit = t < TR - .6;
      J.land.forEach(l => { l.visible = lit; });
      J.bay.forEach((l, i) => { l.intensity = t > TB ? 1.4 * (.75 + .25 * Math.sin(S.t * (i ? 23 : 31))) * (Math.sin(S.t * 3.1 + i) > -.85 ? 1 : .2) : 0; });
      blink.forEach(b => { if (!b.period) return; const ph = ((S.t / b.period + b.ph) % 1); b.gl.visible = ph < b.duty; });
      wash.forEach(([L, I]) => { L.intensity = t > TR - .4 ? I * (.85 + .1 * Math.sin(S.t * 11) + .05 * Math.sin(S.t * 23)) : 0; });
      J.innerL.visible = t < TD || skidS(t) > 58; J.engine.visible = t > TD && skidS(t) < 50;
      root.updateMatrixWorld(true);
      fires.forEach(f => { const on = f.when(t); f.objs.forEach(o => { o.visible = on; }); });
      glitch.forEach(gl => gl.forEach(([m, ph, spd]) => { m.material.opacity = t < TD ? .25 + .3 * Math.max(0, Math.sin(S.t * spd * 2 + ph)) : Math.max(0, Math.sin(S.t * spd + ph) - .65) * 2.4; }));
      J.heap.visible = t > TR - .5;
      // Spider-Man
      [sCrouch, sFight, sPull, sRun, sDrag].forEach(F => F && (F.h.visible = false));
      if (sCrouch) {
        const H = sCrouch.h;
        if (t < TB) { H.visible = true; root.worldToLocal(J.front.localToWorld(H.position.set(-15, roofY(-15) + .02, 0))); root.worldToLocal(J.front.localToWorld(tmp.set(-18, roofY(-15), 0))); face(H, tmp); H.rotation.x = 0; release = null; }
        else if (t < 24) { if (!release) release = H.position.clone(); const v = Math.min(1, (t - TB) / 1.8); H.visible = true; H.position.copy(release).lerp(L1, sm(v)).add(V(0, Math.sin(pi * v) * 7, 0)); H.rotation.x = v < 1 ? -v * pi * 2 : 0; if (v >= 1) face(H, V(-4, 2, 6)); }
        else if (t > 50) { H.visible = true; H.position.set(SS.x - 1.6, .07, SS.z + 1.4); face(H, SS); H.rotation.x = 0; }
      }
      // Vulture
      let vp = null; vul.g.visible = false; vul.g.userData.swipe = 0; vul.g.userData.over = 0;
      if (t >= 20 && t < T_EX) {
        vul.g.visible = true;
        if (t < 24) { const u = sm((t - 20) / 4); vp = V(-14, 1.5, 6).lerp(V(-3, 5.5, 26), u); }
        else if (t < 30) { const tau = t - 24, Lg = Math.exp(-(((tau - 1.6) / .45) ** 2)) + Math.exp(-(((tau - 4.2) / .45) ** 2)); vp = V(-2 + 2.5 * Math.sin(.9 * tau), 4.4 + .6 * Math.sin(1.7 * tau), 32 + 1.8 * Math.cos(.9 * tau)); vp.lerp(SPF.clone().add(V(0, 1.6, -1)), .55 * Lg); vul.g.userData.swipe = Lg; }
        else if (t < 32) { const u = sm((t - 30) / 2); vp = V(-2 + 2.5 * Math.sin(5.4), 4.4, 32 + 1.8 * Math.cos(5.4)).lerp(CR0.clone().add(V(0, 2.3, 0)), u); }
        else { const u = sm((t - 32) / 2.5); vp = CR0.clone().add(V(0, 2.3, 0)).lerp(VP, u).add(V(0, .25 * Math.sin(t * 2.2), 0)); }
        if (t > 37) { vul.g.userData.over = 1; vp.add(V((JIT() - .5) * .25, (JIT() - .5) * .25, (JIT() - .5) * .25)); }
        vul.g.position.copy(vp);
        const target = t < 30 ? (t < 24 ? L1 : SPF) : SP; tmp2.copy(target).setY(vp.y); vul.g.lookAt(tmp2); vul.g.rotateX(.12);
      }
      // crate
      if (t >= 32 && t < T_EX && vp) { crate.position.copy(vp).add(V(0, -2.1, .1)); crate.rotation.set(0, vul.g.rotation.y, .04 * Math.sin(t * 2)); }
      else if (t >= T_EX) { const v = Math.min(1, (t - T_EX) / .8); crate.position.copy(VP.clone().add(V(0, -2.1, 0))).lerp(CRF, v * v); crate.rotation.set(.1 * v, -.85, .3 * v); }
      else { crate.position.copy(CR0); crate.rotation.set(0, .4, 0); }
      crate.visible = t > TR;
      // the fight beats
      if (t >= 24 && t < 30 && sFight) { const H = sFight.h, tau = t - 24, Lg = Math.exp(-(((tau - 1.6) / .45) ** 2)) - Math.exp(-(((tau - 4.2) / .45) ** 2)); H.visible = true; H.position.copy(SPF).add(V(1.4 * Lg, 0, .6 * Math.abs(Lg))); face(H, vul.g.position); }
      if (t >= 30 && t < T_EX && sPull) { const H = sPull.h; H.visible = true; H.position.copy(SP); face(H, vul.g.position); H.rotation.set(-.24, H.rotation.y, 0, 'YXZ'); }
      if (t >= T_EX + .2 && t < 44 && sRun) { const H = sRun.h, u = sm((t - T_EX - .2) / 5); H.visible = true; H.position.copy(SP).lerp(V(FS.x - 2.2, .07, FS.z + 4.2), u); face(H, FS); }
      // after the explosion: Toomes in the fire, hauled clear, webbed to the crate
      toomes.visible = t >= T_EX;
      if (toomes.visible) { const u = sm((t - 44) / 6); toomes.position.copy(FS).lerp(SS, u); toomes.rotation.y = -.9 + .3 * u; }
      if (t >= 44 && t < 50 && sDrag) { const H = sDrag.h, u = sm((t - 44) / 6); H.visible = true; H.position.copy(V(FS.x - 2.2, .07, FS.z + 4.2)).lerp(V(SS.x - 2.8, .07, SS.z + 5.6), u); face(H, toomes.position); H.rotation.set(-.22, H.rotation.y, 0, 'YXZ'); }
      ties.forEach((m, i) => { m.visible = t > 50; if (m.visible) line(m, toomes.position.clone().add(V(-.3 + i * .3, .25, .2 * i)), CRF.clone().add(V(-.6 + i * .6, .3, -.4))); });
      // overload sparks, the explosion and the blades
      const tau = t - T_EX;
      boom.visible = boomL.visible = burst.o.visible = tau > 0 && tau < 3;
      if (boom.visible) { const f = Math.exp(-tau * 1.8); boom.scale.setScalar(6 + 30 * (1 - Math.exp(-tau * 6))); boom.material.opacity = f; boom.position.copy(VP); boomL.position.copy(VP); boomL.intensity = 22 * f;
        for (let i = 0; i < NB; i++) { const [vx, vy, vz] = bv[i]; burst.pos.set([VP.x + vx * tau, Math.max(.05, VP.y + vy * tau - 4.9 * tau * tau), VP.z + vz * tau], i * 3); } burst.g.attributes.position.needsUpdate = true; burst.m.opacity = Math.max(0, 1 - tau / 3); }
      shards.forEach(([m, v, w]) => { m.visible = tau > 0; if (!m.visible) return; const tl = (v.y + Math.sqrt(v.y * v.y + 19.6 * (VP.y - .06))) / 9.8, d = Math.min(tau, tl); m.position.set(VP.x + v.x * d, Math.max(.06, VP.y + v.y * d - 4.9 * d * d), VP.z + v.z * d); if (tau < tl) m.rotation.set(w.x * tau, w.y * tau, w.z * tau); else m.rotation.set(pi / 2, w.y, 0); });
      sparks.o.visible = vul.g.visible && t > 31;
      if (sparks.o.visible) { const tb = vul.g.position, k = vul.g.userData.over ? 2.2 : 1; for (let i = 0; i < 160; i++) { const [p, vx, vy, vz, l] = sv[i], u = ((p + S.t / l * k) % 1) * l; sparks.pos.set([tb.x - 1.6 + vx * u * k, tb.y + 1.4 + vy * u - 4.9 * u * u, tb.z + 1.5 + vz * u * k], i * 3); } sparks.g.attributes.position.needsUpdate = true; }
    }
    S.up(() => play(clock()));

    await SC._h.pause();
    // ---- camera: follow the jet in, track the skid, crane over the wreck, circle the fight, push in on the rescue
    const plane = V();
    await SC._h.pause();
    // over Spider-Man's shoulder toward whoever he faces: back, side and up in metres, bias toward the other
    const shoulder = (sp, en, back, side, up, bias, fov) => { const d = en.clone().sub(sp).setY(0).normalize(), pr = V(-d.z, 0, d.x), a = sp.clone().setY(sp.y + 1.2);
      return [a.clone().addScaledVector(d, -back).addScaledVector(pr, side).add(V(0, up - 1.2, 0)), a.lerp(en, bias), fov]; };
    const posOf = (F, fb) => F && F.h ? F.h.position.clone() : fb.clone();
    const CAM0 = V(-300, 2.4, 38);
    const shots = [
      // the approach on a long lens from the beach, the jet held large in frame all the way in
      [0, t => { const d = CAM0.distanceTo(plane); return [CAM0.clone(), plane.clone(), Math.max(26, Math.min(50, 2 * Math.atan(40 / d) * 180 / pi))]; }],
      [TD + .2, t => [V(Math.min(plane.x + 30, 40), 5, 33), plane.clone().add(V(-4, 2, 0)), 48]],
      [13, t => { const u = sm((t - 13) / 7); return [V(42, 9, 50).lerp(V(66, 20, 54), u), V(-4, 4, 4), 48]; }],
      [20, t => shoulder(L1, vul.g.position, 4.6, 2.2, 1.9, .45, 50)],
      [24, t => shoulder(posOf(sFight, SPF), vul.g.position, 4.2, -2.4, 1.7, .4, 48)],
      [30, t => { const u = sm((t - 30) / 8); return shoulder(SP, vul.g.position, 3.6 + 1.2 * u, 2.8, 1.5 + .6 * u, .45, 50); }],
      [T_EX - 1.4, t => shoulder(SP, VP, 4.6, 2.2, 1.6, .55, 52)],
      [T_EX + .9, t => { const p = posOf(sRun, SP); return [p.clone().add(V(-3.6, 2, 3.8)), p.clone().add(V(0, 1, 0)).lerp(FS, .4), 48]; }],
      [44, t => { const p = posOf(sDrag, SS); return [p.clone().add(V(-4.6, 1.8, 3)), p.clone().lerp(toomes.position, .5).add(V(0, .8, 0)), 46]; }],
      [50, t => { const u = sm((t - 50.5) / 9.5); return [V(-3, 1.7, 44).lerp(V(64, 26, 70), u), V(2.6, .8, 38.4).lerp(V(-20, 8, -6), u), 44 + 6 * u]; }],
    ];
    let poseAt = t => { root.worldToLocal(J.front.localToWorld(plane.set(-2, 4, 0))); let i = 0; while (i + 1 < shots.length && t >= shots[i + 1][0]) i++; let [p, tg, f] = shots[i][1](t);
      if (i > 0 && t - shots[i][0] < 1.3) { const [p0, t0, f0] = shots[i - 1][1](shots[i][0]), u = sm((t - shots[i][0]) / 1.3); p = p0.lerp(p, u); tg = t0.lerp(tg, u); f = f0 + (f - f0) * u; }
      return [p, tg, f]; };
    await SC._h.pause();
    // review renders: ?cv=px,py,pz,tx,ty,tz,fov (beach-local metres) holds a fixed camera with the loop pinned by ?bt
    if (q.get('cv')) { const c = q.get('cv').split(',').map(Number), base0 = poseAt; poseAt = () => [V(c[0], c[1], c[2]), V(c[3], c[4], c[5]), c[6] || 40]; poseAt.base = base0; }
    S.beatPose = t => { const [p, tg, f] = poseAt(t); return { p: toW(p.toArray()), t: toW(tg.toArray()), fov: f }; };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; if (v && v.controls) v.controls.minDistance = 2; }
      const [p, tg, f] = poseAt(clock()), P = V(...toW(p.toArray())), Q = V(...toW(tg.toArray()));
      if (v && v.controls) v.controls.target.copy(Q);
      c.position.copy(P); c.lookAt(Q); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };

    S.label('Stark cargo jet', ...wW([0, 14, 0]));
    S.labelObj('Vulture', vul.g, 3);
    if (sPull && sPull.f) S.labelObj('Spider-Man', sPull.f, 2.2);
    for (const [t, x, y, z] of CI.anchors.labels.filter(l => /Jump|Wheel|Cyclone/.test(l[0]))) S.label(t, ...CI.at([x, y, z]));
    S.cam = cam(toW([92, 30, 62]), toW([-24, 8, -14]), 48); S.camPlanned = true; S.swing = 1e-6;
    S.anchors.jet = root; S.anchors.vulture = vul.g;
    S.frameAt = (x, y, z) => toW([x, y, z]);
    if (K.still) {
      // One frame, half a minute after the jet stops: Spider-Man on the sand with both lines on the Vulture's wings
      // as the rig starts to spark, the wreck burning behind them and the rides lit along the boardwalk. Seen from
      // knee height on the seaward side.
      S.still = 36.5; S.maxPolar = pi * .7;
      S.cam = cam(toW([-6.5, 1, 49.5]), toW([5.5, 5.3, 32]), 62); S.orbit = { az: [-.7, .6], dist: [.5, 2.6], polar: [.8, pi * .64] };
      if (window.STK) { await SC._h.pause(); stillBeach(S, W0, { SP, SPF, L1 }); }
    }
  };
})();
