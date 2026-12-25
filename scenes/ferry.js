// 616 NYC | The ferry splits (Spider-Man: Homecoming, 2016 in story). Night on the Upper Bay, halfway between
// the Statue of Liberty and Governors Island on the Staten Island-bound run. The misfired weapon has cut the boat
// along its centreline; the two halves swing apart from the Manhattan end like a V. Spider-Man hangs in the gap
// in the Stark suit, a lattice of web lines strung between the cut faces, arms out and straining. At the far end
// Iron Man's armour hovers off the hull, welding the seam shut while small thruster units push the halves together.
// Metres. Ferry-local axes: +z is the Staten Island end (the open end of the V), +x the port half.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, P } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const WL = -1.2;                          // harbour surface (lib.js landSea)
  const HB = 47;                            // half length: Molinari class, 310 ft (94.5 m) overall, 70 ft beam
  const HEAD = -.664;                       // local +z points down the route to St George (bearing ~218 deg)
  const OPEN = .036, HEEL = .022;           // the V: yaw of each half about the Manhattan-end hinge, and outward heel
  const ORANGE = '#e65e1a', ORANGE2 = '#cf5317', DARK = '#1f2226', CREAM = '#d8cdb6', DECK = '#5a6066', RAIL = '#e7e1d2';


  // Plan of the double-ended hull: long parallel body, blunt rounded ends (a superellipse).
  const halfW = (z, a = 10.6, b = HB, n = 5) => { const u = Math.min(1, Math.abs(z) / b); return a * Math.pow(Math.max(0, 1 - Math.pow(u, n)), 1 / n); };
  // The cut line wanders a little; the halves never quite match.
  const cutX = z => .1 + .07 * Math.sin(z * 1.7) + .05 * Math.sin(z * 5.3 + 1);

  // ------------------------------------------------------------------ instanced workshop (one draw per shape and finish)
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 14, 10),
    cone = new T.CylinderGeometry(0, 1, 1, 10, 1, true), tube = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
  const Mt = {
    paint: std('#fff', .48, .12), metal: std('#fff', .32, .75), matte: std('#fff', .86),
    glass: std('#fff', .08, .4, { envMapIntensity: 1.4 }),
    lit: new T.MeshBasicMaterial({ color: '#fff' }),
    hot: new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
  };
  Mt.lit.userData.noShadow = Mt.hot.userData.noShadow = true;
  function kit() {
    const groups = new Map(); let M = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = M; M = M.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); M = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([M.clone().multiply(tr), new T.Color(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(cube, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, ry, rz) => part(drum, m, col, mat(x, y, z, r, h, r, rx, ry, rz));
    const ball = (m, col, x, y, z, w, h, d) => part(egg, m, col, mat(x, y, z, w, h, d));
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
    return { at, box, cyl, ball, rod, geo, finish };
  }
  // Wall panels, rails and lamps follow the curving plan: f(x, z, ry, len) at points spaced ~step along it.
  function along(a, b, z0, z1, s, step, f) {
    const pts = [], N = Math.max(2, Math.ceil(Math.abs(z1 - z0) / .25));
    for (let i = 0; i <= N; i++) { const z = z0 + (z1 - z0) * i / N; pts.push([s * halfW(z, a, b), z]); }
    let acc = 0, last = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i]; acc += Math.hypot(p[0] - last[0], p[1] - last[1]);
      if (acc >= step || i === pts.length - 1) {
        const dx = p[0] - last[0], dz = p[1] - last[1], L = Math.hypot(dx, dz);
        if (L > .05) f((p[0] + last[0]) / 2, (p[1] + last[1]) / 2, Math.atan2(-dz, dx), L);
        acc = 0; last = p;
      }
    }
  }
  function planShape(s, a, b, n = 5) {
    const sh = new T.Shape(), N = 96, pts = [];
    const zi = i => -b * Math.cos(pi * i / N);   // denser toward the rounded ends
    for (let i = 0; i <= N; i++) { const z = zi(i); pts.push([s * Math.max(cutX(z) + .02, halfW(z, a, b, n)), z]); }
    for (let i = N; i >= 0; i--) { const z = zi(i); pts.push([s * cutX(z), z]); }
    sh.moveTo(pts[0][0], -pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], -pts[i][1]);
    return sh;
  }
  const slab = (s, a, b, y, h) => new T.ExtrudeGeometry(planShape(s, a, b), { depth: h, bevelEnabled: false, curveSegments: 2 }).rotateX(-pi / 2).translate(0, y, 0);

  // Canvas maps: foam, falling water, the scorched cut face.
  let maps;
  function textures() {
    if (maps) return maps;
    const R = rng(77);
    const foam = tex(cv(256, 256, g => {
      g.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) { const x = R() * 256, y = R() * 256, r = 1 + R() * 7; g.fillStyle = `rgba(235,242,246,${.04 + R() * .16})`; g.beginPath(); g.ellipse(x, y, r * (1 + R() * 2), r, R() * pi, 0, pi * 2); g.fill(); }
    }));
    foam.wrapS = foam.wrapT = T.RepeatWrapping;
    const fall = tex(cv(128, 256, g => {
      g.clearRect(0, 0, 128, 256);
      for (let i = 0; i < 260; i++) { const x = R() * 128, w = .6 + R() * 2.6, y = R() * 256, h = 30 + R() * 140; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(220,235,245,0)'); gr.addColorStop(.5, `rgba(225,238,248,${.25 + R() * .5})`); gr.addColorStop(1, 'rgba(220,235,245,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillRect(x, y - 256, w, h); }
    }));
    fall.wrapS = fall.wrapT = T.RepeatWrapping;
    const scorch = tex(cv(256, 64, g => {
      const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(10,8,7,.95)'); gr.addColorStop(.55, 'rgba(25,18,14,.6)'); gr.addColorStop(1, 'rgba(30,22,18,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${R() * .5})`; g.fillRect(R() * 256, R() * 40, 2 + R() * 10, 2 + R() * 18); }
    }));
    return (maps = { foam, fall, scorch });
  }

  // ------------------------------------------------------------------ the ferry, one half at a time
  // A family car of the 2010s: body, glasshouse, wheels, lamps.
  function car(k, x, y, z, ry, col, o = {}) {
    k.at(x, y, z, ry, () => {
      const suv = o.suv, H = suv ? .22 : 0;
      k.box(Mt.paint, col, 0, .58 + H / 2, 0, 1.82, .56 + H, 4.55);
      k.box(Mt.paint, col, 0, .92 + H, .1, 1.8, .14, 4.2);
      k.box(Mt.paint, col, 0, 1.2 + H, suv ? -.3 : -.15, 1.6, .42 + H * .4, suv ? 3 : 2.35);
      k.box(Mt.glass, '#141a21', 0, 1.18 + H, suv ? -.3 : -.15, 1.64, .36 + H * .4, suv ? 2.8 : 2.15);
      k.box(Mt.glass, '#141a21', 0, 1.18 + H, suv ? -.3 : -.15, 1.46, .34 + H * .4, suv ? 3.06 : 2.42);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.cyl(Mt.matte, '#141414', sx * .84, .34, sz * 1.43, .34, .24, 0, 0, pi / 2); k.cyl(Mt.metal, '#9da3a8', sx * .97, .34, sz * 1.43, .17, .02, 0, 0, pi / 2); }
      for (const sx of [-1, 1]) { k.box(Mt.lit, '#fff2d2', sx * .66, .76 + H, 2.28, .36, .12, .04); k.box(Mt.lit, '#d01a12', sx * .7, .8 + H, -2.28, .3, .14, .04); }
      if (o.taxi) { k.box(Mt.lit, '#fff6dc', 0, 1.48 + H, -.1, .6, .14, .22); k.box(Mt.paint, '#111', 0, .62, 0, 1.84, .05, 4.56); }
    }, o.rx || 0, o.rz || 0);
  }

  function half(S, s, R, parts) {
    const root = new T.Group(), k = kit(), lamps = [];
    const geo = (g, m, col) => k.geo(g, m, col);
    // Hull, guard belt and boot-top
    geo(slab(s, 10.55, HB, -5.4, 6.8), Mt.paint, ORANGE);
    geo(slab(s, 10.62, HB + .05, WL - .32, .5), Mt.paint, '#17191c');
    geo(slab(s, 11.15, HB + .6, .95, .75), Mt.matte, '#1b1d20');
    geo(slab(s, 11.2, HB + .65, 1.66, .1), Mt.paint, ORANGE2);
    // Hull plating: strake seams and a weathered band above the waterline
    along(10.56, HB, -46.6, 46.6, s, 1.6, (x, z, ry, L) => k.at(x * 1.002, 0, z, ry, () => {
      for (const y of [-.45, .35]) k.box(Mt.paint, '#b84a14', 0, y, 0, L + .02, .05, .04);
      k.box(Mt.paint, '#a8471c', 0, WL + .38, 0, L + .02, .22, .03);
    }));
    // Decks: vehicle deck floor, then three slabs, each with its walking surface
    geo(slab(s, 10.2, HB - .6, 1.4, .08), Mt.matte, '#40454b');
    const decks = [[5.0, 10.62, HB - .15, 10.3, HB - .5], [8.45, 10.5, HB - 1.2, 10.2, HB - 1.6], [11.85, 10.1, HB - 3.6, 9.8, HB - 4]];
    for (const [y, a, b, a2, b2] of decks) { geo(slab(s, a, b, y, .36), Mt.paint, ORANGE); geo(slab(s, a2, b2, y + .36, .04), Mt.matte, y > 11 ? '#6c5f52' : DECK); }
    // Window walls. Deck 1 is the vehicle deck with side cabins; decks 2 and 3 are the passenger saloons with
    // their outdoor promenades at both ends; the hurricane deck on top is open.
    const wall = (y0, y1, a, z0, z1, win) => along(a, HB, z0, z1, s, 2.05, (x, z, ry, L) => {
      k.at(x, 0, z, ry, () => {
        const h = y1 - y0, wy = y0 + h * win.at, wh = h * win.h;
        k.box(Mt.paint, ORANGE, 0, (y0 + wy - wh / 2) / 2, 0, L + .02, wy - wh / 2 - y0, .2);
        k.box(Mt.paint, ORANGE, 0, (wy + wh / 2 + y1) / 2, 0, L + .02, y1 - wy - wh / 2, .2);
        k.box(Mt.paint, CREAM, 0, (y0 + y1) / 2, s * .14, L, h, .05);
        const on = R() < win.lit, c = on ? ['#ffe2ad', '#fff0cf', '#ffd99b'][(R() * 3) | 0] : '#2b3440';
        k.box(on ? Mt.lit : Mt.glass, c, 0, wy, 0, L - .22, wh, .08);
        k.box(Mt.paint, DARK, L / 2 - .05, wy, 0, .12, wh + .04, .24);
        k.box(Mt.paint, RAIL, 0, wy + wh / 2 + .05, s * .06, L, .06, .26);
      });
    });
    wall(1.48, 5.0, 10.35, -41, 41, { at: .62, h: .36, lit: .55 });
    wall(5.4, 8.45, 10.25, -43.6, 43.6, { at: .55, h: .5, lit: .9 });
    wall(8.85, 11.85, 10.05, -39.5, 39.5, { at: .55, h: .5, lit: .85 });
    // Saloon end walls across the promenades, with double doors
    for (const [y0, y1, zc] of [[5.4, 8.45, 43.6], [8.85, 11.85, 39.5]]) for (const e of [-1, 1]) {
      const z = e * zc, w = halfW(z, 10.25) - .1;
      for (let x = .3; x < w; x += 1.6) {
        const L = Math.min(1.6, w - x), door = x < 2;
        k.box(Mt.paint, ORANGE, s * (x + L / 2), (y0 + y1) / 2 + (door ? 1.2 : .9), z, L, door ? .6 : 1.2, .2);
        k.box(door ? Mt.glass : Mt.lit, door ? '#28323d' : '#ffe6b8', s * (x + L / 2), door ? y0 + 1.1 : (y0 + y1) / 2 + .35, z, L - .2, door ? 2.2 : 1.1, .08);
        if (!door) k.box(Mt.paint, ORANGE, s * (x + L / 2), y0 + .55, z, L, 1.1, .2);
      }
    }
    // Railings: promenades, hurricane deck and the vehicle-deck ends
    const rail = (y, a, z0, z1) => along(a, HB, z0, z1, s, 1.5, (x, z, ry, L) => k.at(x, y, z, ry, () => {
      k.box(Mt.paint, RAIL, 0, 1.08, 0, L + .02, .06, .08); k.box(Mt.paint, RAIL, 0, .55, 0, L + .02, .035, .035);
      k.box(Mt.paint, RAIL, L / 2, .54, 0, .05, 1.08, .05);
    }));
    for (const e of [-1, 1]) {
      rail(5.4, 10.45, e * 43.6, e * (HB - .3)); rail(8.85, 10.35, e * 39.5, e * (HB - 1.4)); rail(1.48, 10.25, e * 41, e * (HB - .7));
    }
    rail(12.25, 9.9, -(HB - 3.9), HB - 3.9);
    // Vehicle deck: lane paint, pillars, ceiling lights
    for (const lx of [1.3, 4.3, 7.3]) for (let z = -40; z < 40; z += 3) k.box(Mt.matte, '#c9a640', s * lx, 1.49, z, .12, .01, 1.6);
    for (let z = -36; z <= 36; z += 6) { k.box(Mt.paint, ORANGE2, s * 8.8, 3.2, z, .35, 3.5, .35); k.box(Mt.paint, ORANGE2, s * 8.8, 4.75, z, .25, .35, 6); }
    // Saloon interiors seen through the cut: wooden benches back to back, pillars, light strips, life-jacket lockers
    for (const [y0, y1, zc] of [[5.4, 8.45, 42], [8.85, 11.85, 38]]) {
      for (let z = -zc + 1.5; z < zc - 1; z += 2.1) {
        const xs = 1.4, xe = Math.max(xs + 1, halfW(z, 10.2) - 1.6), L = xe - xs, xm = s * (xs + xe) / 2;
        if (Math.abs(z % 12) < 1.2) continue;
        for (const f of [-1, 1]) {
          k.box(Mt.paint, '#8a5a32', xm, y0 + .45, z + f * .32, L, .08, .48);
          k.box(Mt.paint, '#7a4e2b', xm, y0 + .82, z + f * .05, L, .62, .06);
          k.box(Mt.metal, '#5d6266', xm, y0 + .2, z + f * .32, L * .96, .4, .05);
        }
      }
      for (let z = -zc; z <= zc; z += 6) k.box(Mt.paint, CREAM, s * 6.2, (y0 + y1) / 2, z, .3, y1 - y0, .3);
      for (let z = -zc + 1; z < zc; z += 3.2) for (const lx of [3.2, 7.4]) k.box(Mt.lit, '#fff5e2', s * lx, y1 - .03, z, .2, .04, 1.4);
      for (let z = -zc + 3; z < zc; z += 12) k.box(Mt.paint, '#d27a1e', s * 9.6, y0 + 1, z, .5, 2, 1.6);
    }
    for (let z = -38; z <= 38; z += 3.6) for (const lx of [2.8, 6.2]) k.box(Mt.lit, '#e9f1ff', s * lx, 4.95, z, .16, .04, 1.2);
    // Hurricane deck: life-raft canisters in cradles, benches, vents; the central deckhouse and its stack
    for (let z = -30; z <= 30; z += 1.6) {
      if (Math.abs(z) < 8) continue;
      const x = s * (halfW(z, 9.9) - .9);
      k.box(Mt.metal, '#5b6066', x, 12.45, z, .9, .14, 1.2);
      k.cyl(Mt.paint, '#f1ede4', x, 12.9, z, .36, 1.3, pi / 2, 0, 0);
      k.box(Mt.paint, '#2e3a5a', x, 12.9, z, .74, .06, .2);
    }
    k.box(Mt.paint, ORANGE, s * 2.4, 13.5, 0, 4.8, 2.9, 13);
    k.box(Mt.paint, RAIL, s * 2.45, 15, 0, 5, .12, 13.2);
    for (let z = -5.5; z <= 5.5; z += 1.1) k.box(Mt.glass, '#26303a', s * 4.83, 13.7, z, .05, .9, .8);
    k.cyl(Mt.paint, ORANGE, s * 2.9, 16.4, 1.2, 1.05, 3.1); k.cyl(Mt.paint, '#141414', s * 2.9, 18.1, 1.2, 1.08, .35);
    for (const e of [-1, 1]) for (let x = 1; x < 8; x += 2.2) k.box(Mt.metal, '#8c9196', s * x, 12.6, e * 18, .5, .5, .5);
    // Pilothouses at both ends: wraparound dark glass, sidelight boards, the searchlight
    for (const e of [-1, 1]) {
      const z = e * 37;
      k.box(Mt.paint, ORANGE, s * 3.1, 13.5, z, 6.2, 2.9, 6.6);
      k.box(Mt.glass, '#141b22', s * 3.12, 14.05, z + e * 3.31, 6.1, 1.05, .05);
      k.box(Mt.glass, '#141b22', s * 6.21, 14.05, z, .05, 1.05, 6.4);
      for (let x = .8; x < 6.2; x += 1.25) k.box(Mt.paint, DARK, s * x, 14.05, z + e * 3.33, .08, 1.08, .06);
      k.box(Mt.paint, RAIL, s * 3.2, 15.03, z, 6.6, .14, 7);
      k.box(Mt.lit, '#3d6b52', s * 3, 13.45, z + e * 2.4, 3.5, .1, .6);
      k.box(Mt.paint, '#141414', s * 6.45, 14.1, z - e * 1.2, .08, .8, 1.4);
      k.box(Mt.lit, s > 0 ? '#ff2a1e' : '#22ff7a', s * 6.52, 14.1, z - e * 1.2, .04, .3, .3);
      lamps.push([s * 6.6, 14.1, z - e * 1.2, s > 0 ? '#ff3a2a' : '#3dff8a', 1.4]);
      k.cyl(Mt.metal, '#d0d4d6', s * 1.2, 15.4, z, .25, .5);
    }
    if (s > 0) for (const e of [-1, 1]) { k.rod(Mt.paint, RAIL, [.5, 15.1, e * 37], [.5, 21, e * 37], .09); k.box(Mt.lit, '#ffffff', .5, 21.1, e * 37, .16, .16, .16); lamps.push([.5, 21.2, e * 37, '#ffffff', 1.1]); k.box(Mt.paint, RAIL, .5, 19.5, e * 37, 2.6, .07, .07); }
    // Exterior deck lamps under the overhangs
    for (const y of [4.75, 8.2, 11.6]) along(10.8, HB, -42, 42, s, 7.5, (x, z) => { k.box(Mt.lit, '#ffe9c4', x, y, z, .25, .08, .25); lamps.push([x * 1.03, y - .1, z, '#ffd9a0', .9]); });
    // The cut face: char on the decks, white-hot to cherry edges, torn frames and dangling cable
    const cx = z => s * cutX(z);
    for (const [y, b] of [[1.48, HB - 1], [5.4, HB - .6], [8.85, HB - 1.6], [12.25, HB - 4]]) {
      for (let z = -b; z < b; z += 1.2) {
        const near = Math.max(0, (z + 10) / 60), heat = ['#ff5a10', '#ff7a1c', '#ffa040', '#ff3d0c'][(R() * 4) | 0];
        k.box(Mt.matte, '#1a1512', cx(z) + s * .35, y + .005, z + .6, .7, .012, 1.2);
        k.box(Mt.hot, z > -20 ? heat : '#5a1a08', cx(z), y - .2, z + .6, .1 + near * .05, .38, 1.22);
      }
    }
    for (let z = -HB + 2; z < HB - 2; z += 1.3) k.box(Mt.hot, z > -18 ? (R() < .5 ? '#ff4a0e' : '#ff7720') : '#4a1606', cx(z), WL + .55 + R() * .1, z, .1, .18, 1.32);
    for (let z = -44; z <= 44; z += 2.4) {
      k.box(Mt.matte, '#2a2320', cx(z) + s * .1, -.1, z, .16, 2.6, .2);
      k.box(Mt.metal, '#3a3633', cx(z) + s * .12, 6.9, z, .14, 3.2, .16);
      k.box(Mt.metal, '#3a3633', cx(z) + s * .12, 10.3, z, .14, 3.2, .16);
      if (R() < .4) k.rod(Mt.matte, '#151515', [cx(z) + s * .1, 4.9, z], [cx(z) - s * (.1 + R() * .6), 4.9 - 1.2 - R() * 2.2, z + (R() - .5) * 1.5], .025);
    }
    // Section through the hull: dark bilge face between the hot edges
    k.box(Mt.matte, '#241a15', s * .18, -.05, 0, .1, 2.3, 2 * HB - 6);
    // Cars on the vehicle deck. Near the open end the inner lane has slewed toward the gap; one car hangs over it.
    const pal = ['#f2c318', '#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7d8a8f', '#1f3d2a', '#a3a7ab'];
    for (const lane of [2.8, 5.8]) for (let z = -37 + R() * 3; z < 38; z += 5.4 + R() * 1.4) {
      if (lane === 2.8 && z > 32) continue;
      const slide = lane === 2.8 && z > 8 ? (z - 8) / 30 : 0, c = pal[(R() * pal.length) | 0];
      car(k, s * (lane - slide * 1.3), 1.48, z, (R() - .5) * .06 + s * slide * .5, c, { suv: R() < .35, taxi: c === '#f2c318' });
    }
    if (s > 0) car(k, .55, 1.2, 35, .9, '#c9ccd1', { rz: -.38, rx: .1 });
    else car(k, -1.1, 1.4, 29, -.6, '#22344f', { rz: .2 });
    // Water on the vehicle deck, pouring over the cut into the gap
    const M = textures();
    const flood = new T.Mesh(new T.PlaneGeometry(4.2, 60), new T.MeshPhysicalMaterial({ color: '#2c4250', roughness: .12, metalness: .1, transparent: true, opacity: .72, clearcoat: .6 }));
    flood.rotation.x = -pi / 2; flood.position.set(s * 2.3, 1.56, 16); root.add(flood);
    const fallMat = new T.MeshBasicMaterial({ map: M.fall.clone(), transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide, color: '#cfe0ea' });
    fallMat.map.needsUpdate = true; fallMat.map.repeat.set(6, 1); parts.fall.push(fallMat.map);
    const fall = new T.Mesh(new T.PlaneGeometry(36, 3.2), fallMat); fall.rotation.y = pi / 2; fall.position.set(s * (cutX(20) - .05), (1.5 + WL) / 2 + .1, 24); root.add(fall);
    const sc = new T.Mesh(new T.PlaneGeometry(2 * HB - 4, 13), new T.MeshBasicMaterial({ map: M.scorch, transparent: true, opacity: .55, depthWrite: false, color: '#000' }));
    sc.rotation.set(0, s > 0 ? -pi / 2 : pi / 2, 0); sc.position.set(s * (cutX(0) - .03), 6.2, 0); root.add(sc);
    k.finish(root, true);
    return { root, lamps };
  }

  // ------------------------------------------------------------------ the people aboard
  function figures(S, half, s, R) {
    if (!window.CH) return;
    const S0 = { add: o => half.add(o), up: f => S.up(f), scene: S.scene };
    const fit = ['casual', 'student', 'tailored', 'crew', 'mj', ''];
    // Passengers crowd the far promenades and the hurricane deck, away from the cut; a few run aft.
    const spots = [
      [5.4, -45, 'watch'], [5.4, -44.5, 'stand'], [8.85, -42, 'watch'], [8.85, -41.5, 'stand'], [12.25, -30, 'run'], [12.25, -22, 'watch'],
      [5.4, 45.5, 'watch'], [8.85, 42.5, 'watch'], [12.25, 26, 'run'], [5.4, 30, 'run'], [8.85, 20, 'run'], [5.4, -10, 'stand'],
    ];
    spots.forEach(([y, z, pose], i) => {
      if (R() < .25) return;
      const w = halfW(z, y > 12 ? 9 : 9.6) - .8 - R() * 3;
      const x = s * Math.max(2.2, w), ry = pose === 'run' ? (z > 0 ? pi : 0) + (R() - .5) * .4 : pose === 'watch' ? (z > 0 ? 0 : pi) + (R() - .5) * .8 : R() * 6;
      try { CH.figure(S0, 'civilian', x, z, { y, ry, pose, outfit: fit[(R() * fit.length) | 0], phase: R() * 5 }); } catch (e) { }
    });
  }

  // ------------------------------------------------------------------ the still: the decks at the open end, as people left them
  // Half-local metres (x from the cut, outward is s). Ordinary passengers and crew only, and what a commuter boat
  // has on its decks: life rings, bags, a pushchair, bikes, coffee cups, wet planking.
  function stillDeck(S, halves) {
    for (const h of halves) {
      const s = h.s, R = rng(s > 0 ? 301 : 302), rn = (a, b) => a + R() * (b - a);
      const into = { add: o => h.root.add(o), up: f => S.up(f), scene: S.scene };
      const k = STK.kit(into, { seed: s > 0 ? 71 : 72 });
      const who = (x, y, z, ry, pose, o = {}) => k.person(s * x, z, ry, { y, pose, into, ...o });
      // promenades at the open end: main deck (5.4) and saloon deck (8.85); people back from the cut, hands on the rail
      for (const [y, z0, z1, a, n] of [[5.4, 43.9, 46.2, 10.3, 9], [8.85, 39.9, 45.0, 10.2, 8]]) {
        for (let i = 0; i < n; i++) {
          const z = rn(z0, z1), w = halfW(z, a) - .7, x = rn(Math.min(s < 0 && y < 6 ? 4.2 : 1.6, w), w), near = x < 4;
          const pose = near ? (R() < .5 ? 'crouch' : 'watch') : R() < .3 ? 'run' : R() < .5 ? 'crouch' : 'watch';
          who(x, y, z, pose === 'run' ? s * pi / 2 + rn(-.4, .4) : Math.atan2(-s * x, 36 - z) + rn(-.3, .3), pose, { role: i === 0 ? 'crew' : '' });
        }
        // what they dropped
        k.push(0, y + .4, 0);
        for (let i = 0; i < 7; i++) { const z = rn(z0, z1), x = s * rn(2, halfW(z, a) - 1); k.small(); R() < .5 ? k.bags(x, z, 1, pick(R, ['#5a3a2a', '#27324a', '#7a2a2a', '#2e2e2e'])) : k.cyl('paint', '#f1efe8', x, 0, z, .045, .12, 8, pi / 2 * (R() < .6)); }
        k.papers(s * 5, (z0 + z1) / 2, 3.2, 14); k.puddle(s * 4, (z0 + z1) / 2, 2.6, 1.6); k.puddle(s * 7, z0 + .8, 1.8, 1.2);
        k.pop();
        // life rings on the rail and a locker
        k.push(0, y + .4, 0); for (const z of [z0 + .4, z1 - .5]) { const x = s * (halfW(z, a) - .25); for (let j = 0; j < 12; j++) { const b = j / 12 * pi * 2, c = (j + 1) / 12 * pi * 2; k.rod('paint', j % 3 ? '#e8601c' : '#f1efe8', [x, .75 + Math.sin(b) * .36, z + Math.cos(b) * .36], [x, .75 + Math.sin(c) * .36, z + Math.cos(c) * .36], .055, 6); } }
        k.box('paint', '#d27a1e', s * 2.2, 0, z0 + .5, 1.5, .9, .6); k.pop();
      }
      // the vehicle deck by the falls: drivers out of their cars, backing away from the edge, ankle deep
      for (let i = 0; i < 7; i++) { const z = rn(30, 45), x = rn(4.2, 8.4); who(x, 1.52, z, R() < .5 ? s * pi / 2 + rn(-.5, .5) : Math.atan2(-s * x, 36 - z), R() < .45 ? 'run' : R() < .5 ? 'crouch' : 'watch'); }
      // inside the saloons, seen through the cut: people braced against the pillars and bench ends, well back from the edge
      for (const y of [5.4, 8.85]) for (let i = 0; i < 9; i++) { const z = rn(22, 42), x = rn(1.7, 5.2); who(x, y, z, Math.atan2(-s * x, 36 - z) + rn(-.4, .4), x < 2.6 ? 'crouch' : R() < .35 ? 'run' : R() < .5 ? 'crouch' : 'watch'); }
      // hurricane deck: a few at the rail looking down into the gap
      for (let i = 0; i < 5; i++) { const z = rn(24, 41), x = rn(2.2, 5); who(x, 12.25, z, Math.atan2(-s * x, 36 - z) + rn(-.3, .3), R() < .5 ? 'crouch' : 'watch'); }
      k.finish('ferry still ' + s, h.root);
    }
    STK.hold(S);
  }
  const pick = (R, a) => a[(R() * a.length) | 0];

  // ------------------------------------------------------------------ small craft: NYPD Harbor launches closing in
  function launch(k, x, z, ry, lights) {
    k.at(x, WL, z, ry, () => {
      k.box(Mt.paint, '#f2f2ef', 0, .55, 0, 3.6, 1.3, 13);
      k.box(Mt.paint, '#f2f2ef', 0, .55, 7.2, 2.2, 1.2, 2.2, 0, pi / 4);
      k.box(Mt.paint, '#1f3f8f', 0, .85, .2, 3.64, .28, 12.6);
      k.box(Mt.paint, '#1b1d20', 0, .05, 0, 3.7, .2, 13.2);
      k.box(Mt.paint, '#e9e9e6', 0, 2.1, -.5, 2.8, 1.8, 4.6);
      k.box(Mt.glass, '#1a2129', 0, 2.4, -.5, 2.84, .7, 4.4);
      k.box(Mt.glass, '#1a2129', 0, 2.4, -.5, 2.6, .7, 4.64);
      k.box(Mt.paint, '#2a2d31', 0, 3.1, -.5, 2.9, .12, 4.8);
      k.rod(Mt.metal, '#c9cdd0', [0, 3.1, -1.5], [0, 5.4, -1.5], .05);
      k.box(Mt.lit, '#ff2018', -.5, 3.25, -.4, .5, .14, .2); k.box(Mt.lit, '#1d5bff', .5, 3.25, -.4, .5, .14, .2);
      k.cyl(Mt.metal, '#d9dcdd', 0, 3.35, 1.4, .18, .3, pi / 2, 0, 0);
    });
    const ca = Math.cos(ry), sa = Math.sin(ry);
    lights.push({ p: [x - .5 * ca - .4 * sa, WL + 3.3, z + .5 * sa - .4 * ca], c: '#ff2a1e', ph: 0 }, { p: [x + .5 * ca - .4 * sa, WL + 3.3, z - .5 * sa - .4 * ca], c: '#2a5cff', ph: pi });
    return [x + 1.4 * sa, WL + 3.35, z + 1.4 * ca];
  }

  // ------------------------------------------------------------------ particles
  function points(n, size, color, map, add = true, op = 1) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({ map, color, size, transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false });
    const o = new T.Points(g, m); o.frustumCulled = false; return { o, pos, g, m };
  }

  // ------------------------------------------------------------------ camera: wide, push into the gap, round to the weld, back out
  // Shots are in ferry-local coordinates. ?bt=<seconds> pins the loop for review renders; ?bt=-1 holds the wide.
  const SHOTS = [
    { p: [16, 19, 112], t: [-3, 7, 0], fov: 44, hold: 12, drift: .1 },                  // the bay: the V opening toward us, Lower Manhattan beyond
    { p: [2.3, 5.9, 41.4], t: [0, 7.2, 35.8], fov: 46, hold: 10, drift: .16, move: 7 },   // in the gap with Spider-Man, webs and falling water
    { p: [-4.4, .5, -49.9], t: [.5, 1.2, -48.2], fov: 46, hold: 11, drift: .22, move: 10, via: [[-16, 12, 58], [-40, 14, 0], [-24, 6, -54]] },   // Iron Man at the seam, Liberty behind
    { p: [16, 19, 112], t: [-3, 7, 0], fov: 44, hold: 0, move: 9, via: [[-40, 22, -50], [-50, 26, 50]] },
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
    function held(s, u, out, look) {   // a slow arc round the subject during a hold
      const t = W(s.t), p = W(s.p), a = (u - .5) * s.drift, d = p.clone().sub(t);
      out.set(t.x + d.x * Math.cos(a) + d.z * Math.sin(a), p.y, t.z - d.x * Math.sin(a) + d.z * Math.cos(a)); look.copy(t);
    }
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
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      const live = pin != null || (v && v.swing && !reduce);
      if (!live) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; if (v && v.controls) v.controls.minDistance = 2; }
      const f = pose(pin != null ? pin : S.t - s.t0);
      if (v && v.controls) v.controls.target.copy(Q0);
      c.position.copy(P0); c.lookAt(Q0); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };
  }

  // ------------------------------------------------------------------ the scene
  SC.ferry.build = async function (S, D) {
    const F = K.ll(D, 40.6890, -74.0270), lib = K.ll(D, 40.68925, -74.04450);
    const ferry = new T.Group(); ferry.position.set(F[0], 0, F[1]); ferry.rotation.y = HEAD;
    const toW = p => V(...p).applyAxisAngle(V(0, 1, 0), HEAD).add(V(F[0], 0, F[1])).toArray();
    const B = await SC._h.baseA(S, D, 'night', { shadow: 70, at: toW([0, 0, 10]), cut: [[lib[0], lib[1], 110]], land: { water: '#0b1824', park: '#1d2a24' } });
    S.scene.fog.near = 700; S.scene.fog.far = 7600; S.near = .2;
    S.add(ferry);
    await SC._h.pause();
    // In 2016 the statue still wears its green patina. She faces south-east down the harbour.
    L.liberty(S, lib[0], lib[1], 1, { ry: .575 });
    K.glow(S, '#ffd9a0', 70, lib[0], 96, lib[1], .55);
    const libLight = new T.PointLight('#ffd7a0', 2.5, 160, 1.4); libLight.position.set(lib[0] + 30, 20, lib[1] + 30); S.add(libLight);
    await SC._h.pause();
    // One World Trade Center's beacon
    const w = K.ll(D, 40.71274, -74.01338), lot = B.lots.filter(l => Math.hypot(l.x - w[0], l.z - w[1]) < 150).sort((a, b) => b.h - a.h)[0];
    if (lot) {
      const top = lot.h > 460 ? lot.h : lot.h + 120;
      if (lot.h <= 460) { const sp = K.cyl(.9, 3, 120, std('#9cacc4', .4, .5), 8); sp.position.set(lot.x, lot.h + 60, lot.z); S.add(sp); }
      const beacon = K.glow(S, '#f4f8ff', 50, lot.x, top + 2, lot.z, .9);
      S.up(t => { beacon.material.opacity = .45 + .45 * (Math.sin(t * 1.6) > .2 ? 1 : 0); });
      S.label('Lower Manhattan', lot.x, top + 30, lot.z);
    }

    await SC._h.pause();
    // The two halves, hinged at the Manhattan end (z = -HB) where Iron Man has already closed them up.
    const R = rng(616), parts = { fall: [] }, halves = [], lampPts = [];
    for (const s of [-1, 1]) {
      const yaw = new T.Group(); yaw.position.set(0, WL, -HB); ferry.add(yaw);
      const heel = new T.Group(); yaw.add(heel);
      const h = half(S, s, rng(s > 0 ? 11 : 29), parts); h.root.position.set(0, -WL, HB); heel.add(h.root);
      h.lamps.forEach(l => lampPts.push({ l, s }));
      figures(S, h.root, s, rng(s > 0 ? 5 : 9));
      halves.push({ s, yaw, heel, root: h.root });
    }
    const pose = t => halves.forEach(({ s, yaw, heel }) => {
      yaw.rotation.y = s * (OPEN + .0035 * Math.sin(t * .45));
      heel.rotation.z = -s * (HEEL + .012 * Math.sin(t * .7 + s));
      heel.rotation.x = .006 * Math.sin(t * .5 + 1);
      yaw.position.y = WL + .12 * Math.sin(t * .8 + s);
    });
    pose(0); S.up(pose);
    await SC._h.pause();
    // Deck lamps and nav lights as one cloud of soft blooms per half
    for (const h of halves) {
      const pts = lampPts.filter(q => q.s === h.s).map(q => q.l);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flatMap(l => l.slice(0, 3)), 3));
      g.setAttribute('color', new T.Float32BufferAttribute(pts.flatMap(l => new T.Color(l[3]).toArray()), 3));
      const o = new T.Points(g, new T.PointsMaterial({ map: K.glowTex, vertexColors: true, size: 2.2, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }));
      o.frustumCulled = false; h.root.add(o);
    }
    await SC._h.pause();
    // Interior and cut light
    for (const h of halves) {
      for (const [y, z] of [[7, 20], [10.3, -8]]) { const l = new T.PointLight('#ffe2b0', 2.2, 30, 1.6); l.position.set(h.s * 5, y, z); h.root.add(l); }
    }
    const gapLight = new T.PointLight('#ff7a2a', 2, 34, 1.6); gapLight.position.set(0, 4.5, 18); ferry.add(gapLight);

    await SC._h.pause();
    // ---- webs: a lattice strung between the cut faces, re-stretched every frame as the halves work
    const anchor = (s, x, y, z) => { const o = new T.Object3D(); o.position.set(s * (cutX(z) + x), y, z); halves.find(h => h.s === s).root.add(o); return o; };
    const webs = [];
    const RW = rng(4);
    await SC._h.pause();
    // Lines grab structure: the deck-slab edges and the torn frames standing out of the cut face.
    const grip = z => {
      if (RW() < .62) return [[1.4, 5.1, 8.6, 12.05][(RW() * 4) | 0] + (RW() - .5) * .3, z];
      const zf = -44 + 2.4 * Math.round((z + 44) / 2.4); return [RW() < .5 ? 5.5 + RW() * 2.8 : 8.95 + RW() * 2.8, zf];
    };
    for (let i = 0; i < 150; i++) {
      const z = 1 + Math.pow(RW(), .8) * 32.5, [y, za] = grip(z), [y2, z2] = grip(Math.min(34, z + (RW() - .5) * 7));
      const a = anchor(-1, 0, y, za), b = anchor(1, 0, y2, z2);
      if (RW() < .08) { const d = anchor(RW() < .5 ? -1 : 1, 0, y, z); webs.push({ a: d, b: null, hang: [(RW() - .5) * 2, -2.5 - RW() * 3, (RW() - .5) * 2], r: .022 }); continue; }
      webs.push({ a, b, r: RW() < .15 ? .045 : .024 });
    }
    await SC._h.pause();
    // Spider-Man: Stark suit, arms out with a bundle of lines in each fist, held in the middle of the gap
    const SZ = 36.2, SY = 6.7;
    const hA = anchor(-1, 0, SY + .9, SZ - .2), hB = anchor(1, 0, SY + .9, SZ + .3);
    let spidey = null;
    if (window.CH) {
      try {
        spidey = CH.figure({ add: o => ferry.add(o), up: f => S.up(f), scene: S.scene }, 'spiderman-homecoming', 0, SZ, { y: SY, ry: 0, pose: 'web-pull', targets: [hA, hB] });
      } catch (e) { console.warn('ferry spidey', e); }
    }
    if (spidey) S.up(t => {   // brace the legs on the strain: knees bent, thighs spread
      const r = spidey.rig, k = .5 + .5 * Math.cos(t * 3.4);
      r.knees.forEach(q => { q.rotation.x += .16 + .08 * k; });
      r.legs.forEach((q, i) => { q.rotation.z += (i ? 1 : -1) * (.16 + .04 * k); });
    });
    const handFan = [];
    if (spidey) {
      const slabs = [5.15, 8.6, 12.05, 5.15, 8.6];
      for (const [i, s] of [[0, -1], [1, 1]]) for (let j = 0; j < 5; j++) handFan.push({ hand: spidey.rig.hands[i], b: anchor(s, 0, slabs[j] + (RW() - .5) * .2, SZ - 3 + j * 1.5 + RW()), r: .03 });
      for (const [i, s] of [[0, -1], [1, 1]]) handFan.push({ hand: spidey.rig.feet[i], b: anchor(s, 0, 5.2, SZ + (RW() - .5)), r: .028 });
    }
    const webMat = new T.MeshStandardMaterial({ color: '#f1f5f9', roughness: .3, metalness: 0, emissive: '#9aa8b8', emissiveIntensity: .45, transparent: true, opacity: .92 });
    const glowMat = new T.MeshBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false });
    const nW = webs.length + handFan.length;
    const webIM = new T.InstancedMesh(tube, webMat, nW), glowIM = new T.InstancedMesh(tube, glowMat, nW), splay = new T.InstancedMesh(cone, webMat, nW * 2);   // splay: the strand fans where it meets the hull
    [webIM, glowIM, splay].forEach(m => { m.frustumCulled = false; ferry.add(m); });
    const A = V(), Bv = V(), U = V(), Q = new T.Quaternion(), Y = V(0, 1, 0), Mx = new T.Matrix4(), Sc = V(), inv = new T.Matrix4();
    const local = (o, out) => { o.getWorldPosition(out); return out.applyMatrix4(inv); };
    function strand(i, r) {
      U.subVectors(Bv, A); const L = U.length(); if (L < 1e-3) return;
      Q.setFromUnitVectors(Y, U.clone().normalize());
      Mx.compose(A.clone().lerp(Bv, .5), Q, Sc.set(r, L, r)); webIM.setMatrixAt(i, Mx);
      Mx.compose(A.clone().lerp(Bv, .5), Q, Sc.set(r * 5, L, r * 5)); glowIM.setMatrixAt(i, Mx);
      // the strand splays into a cone where it meets the hull (fxguide on the film's web look)
      const k = Math.min(.09, L * .03);
      Mx.compose(A.clone().addScaledVector(U, k / L * .5), Q, Sc.set(r * 2.4, k, r * 2.4)); splay.setMatrixAt(2 * i, Mx);
      Q.setFromUnitVectors(Y, U.clone().normalize().negate());
      Mx.compose(Bv.clone().addScaledVector(U, -k / L * .5), Q, Sc.set(r * 2.4, k, r * 2.4)); splay.setMatrixAt(2 * i + 1, Mx);
    }
    function stretch(t) {
      ferry.updateMatrixWorld(true); inv.copy(ferry.matrixWorld).invert();
      if (spidey) {
        const a = local(hA, V()), b = local(hB, V()), m = a.lerp(b, .5);
        spidey.position.set(m.x, m.y - 1.05 + .05 * Math.sin(t * 3.4), m.z);
        spidey.rotation.set(-.08 + .03 * Math.sin(t * 1.3), .05 * Math.sin(t * .6), 0);
        spidey.updateMatrixWorld(true);
      }
      webs.forEach((w, i) => {
        local(w.a, A);
        if (w.b) local(w.b, Bv); else Bv.copy(A).add(V(w.hang[0] + .2 * Math.sin(t + i), w.hang[1], w.hang[2]));
        strand(i, w.r);
      });
      handFan.forEach((w, j) => { local(w.hand, A); local(w.b, Bv); strand(webs.length + j, w.r); });
      webIM.instanceMatrix.needsUpdate = glowIM.instanceMatrix.needsUpdate = splay.instanceMatrix.needsUpdate = true;
    }
    stretch(0); S.up(stretch);

    await SC._h.pause();
    // ---- Iron Man at the seam on the Manhattan end, welding down the closed V while thruster units push
    const seam = new T.Object3D(); ferry.add(seam);
    let ironman = null, weldY = .95;
    const IRY = -.7, IMP = V(0, weldY, -HB - .1).sub(V(.36, 1.39, 1.95).applyAxisAngle(V(0, 1, 0), IRY));
    if (window.CH) {
      try { ironman = CH.figure({ add: o => ferry.add(o), up: f => S.up(f), scene: S.scene }, 'ironman', IMP.x, IMP.z, { y: IMP.y, ry: IRY, pose: 'weld', armor: 'xlvi', targets: [null, seam] }); ironman.rotation.order = 'YXZ'; ironman.rotation.x = .12; ironman.rotation.z = -.06; } catch (e) { console.warn('ferry ironman', e); }
    }
    if (ironman) {
      // Mark XLVII: the Civil War armour repainted metallic red with silver and dark-silver limbs (Hot Toys listing);
      // the faceplate keeps its gold.
      const head = new Set(); ironman.rig.head.traverse(o => head.add(o));
      const silver = std('#c6ccd2', .22, .9), dark = std('#6c737b', .3, .85);
      ironman.traverse(o => {
        if (!o.isMesh || head.has(o) || !o.material || !o.material.color) return;
        const c = o.material.color, hsl = {}; c.getHSL(hsl);
        if (hsl.h > .08 && hsl.h < .16 && hsl.s > .35) o.material = o.position.y < 0 ? dark : silver;
      });
      // thruster wash on the water under his boots
      const wash = points(90, .35, '#dfeeff', K.dotTex, false, .45); ferry.add(wash.o);
      const wv = []; for (let i = 0; i < 90; i++) wv.push([Math.random(), Math.random() * pi * 2, .6 + Math.random()]);
      S.up(t => { for (let i = 0; i < 90; i++) { const [p, a, sp] = wv[i], u = (p + t * sp) % 1; wash.pos.set([IMP.x + Math.cos(a) * u * 2.2, WL + .1 + Math.sin(u * pi) * .5, IMP.z + Math.sin(a) * u * 2.2], i * 3); } wash.g.attributes.position.needsUpdate = true; });
      const ring = new T.Mesh(new T.RingGeometry(.3, 2.4, 32), new T.MeshBasicMaterial({ map: textures().foam, color: '#cfe0ea', transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending }));
      ring.rotation.x = -pi / 2; ring.position.set(IMP.x, WL + .04, IMP.z); ferry.add(ring); S.up(t => { ring.rotation.z = t * .8; });
    }
    const wk = kit();
    await SC._h.pause();
    // The welded bead: white at the torch, cooling through orange to dull red up the bow and along the deck
    const bead = [];
    for (let y = weldY; y < 1.45; y += .1) bead.push([0, y, -HB - .03, (y - weldY) / 1.6]);
    for (let z = -HB + .2; z < -28; z += .25) bead.push([0, 1.5, z, .35 + (z + HB) / 9]);
    for (let z = -HB + .6; z < -40; z += .25) bead.push([0, 1.82, z, .3 + (z + HB) / 6]);
    bead.forEach(([x, y, z, u]) => wk.box(Mt.hot, u < .06 ? '#fff6e0' : u < .25 ? '#ffb24a' : u < .55 ? '#ff6a18' : u < .9 ? '#a8300a' : '#3a1508', x, y, z, .22, .24, .22));
    await SC._h.pause();
    // Thruster units clamped on the outer hull, pushing the halves back together
    const pods = [];
    for (const s of [-1, 1]) for (const z of [8, 30]) {
      const h = halves.find(q => q.s === s).root, pk = kit(), x = s * (halfW(z) + .75);
      pk.at(x, .9, z, 0, () => {
        pk.box(Mt.paint, '#b3152a', 0, 0, 0, .7, .9, 1.1); pk.box(Mt.metal, '#d7a643', s * -.36, 0, 0, .06, .7, .9);
        pk.cyl(Mt.metal, '#8d969c', s * .42, 0, 0, .26, .3, 0, 0, pi / 2); pk.box(Mt.lit, '#dff2ff', s * .58, 0, 0, .04, .36, .36);
      });
      pk.finish(h);
      const flame = new T.Mesh(new T.ConeGeometry(.24, 1.8, 10, 1, true), new T.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false }));
      flame.rotation.z = s > 0 ? pi / 2 : -pi / 2; flame.position.set(x + s * 1.5, .9, z); h.add(flame);
      const gl = K.glow({ add: o => h.add(o) }, '#9fd6ff', 3.2, x + s * .8, .9, z, .8);
      pods.push({ flame, gl });
    }
    wk.finish(ferry, false);
    seam.position.set(0, weldY, -HB - .05);
    const beamM = new T.Mesh(tube, new T.MeshBasicMaterial({ color: '#fff4e0', toneMapped: false })), beamG = new T.Mesh(tube, new T.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false }));
    ferry.add(beamM, beamG);
    if (ironman) S.up(() => {
      ferry.updateMatrixWorld(true); const iv = ferry.matrixWorld.clone().invert(), h = ironman.rig.hands[1].getWorldPosition(V()).applyMatrix4(iv), e = seam.position, d = e.clone().sub(h), L = d.length();
      for (const [m, r] of [[beamM, .035], [beamG, .12]]) { m.position.copy(h).lerp(e, .5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); }
    });
    const flare = K.glow({ add: o => ferry.add(o) }, '#fff1d0', 3.2, 0, weldY, -HB - .25, 1);
    const flare2 = K.glow({ add: o => ferry.add(o) }, '#ff9a3c', 9, 0, weldY, -HB - .3, .55);
    const weldL = new T.PointLight('#ffe9c8', 2.4, 16, 1.7); weldL.position.set(.4, weldY + .3, -HB - 1.2); ferry.add(weldL);
    await SC._h.pause();
    // the crew's work lights: two floodlights clamped to the bow rail on the main deck, swung down onto the seam and the
    // armour (practical lights; the shared night preset does the rest)
    { const fk = kit();
      for (const x of [-5.6, 1.8]) {
        const p = V(x, 5.75, -HB + (x < 0 ? 1.6 : .9)), aim = IMP.clone().add(V(0, 1.2, 0)), d = aim.clone().sub(p).normalize(), ry = Math.atan2(d.x, d.z), rx = -Math.asin(d.y);
        fk.at(p.x, p.y, p.z, ry, () => { fk.box(Mt.metal, '#2a2d31', 0, 0, 0, .5, .36, .26); fk.box(Mt.lit, '#fff4dc', 0, 0, .14, .42, .28, .02); fk.box(Mt.metal, '#2a2d31', 0, -.3, -.05, .06, .4, .06); }, rx);
        K.glow({ add: o => ferry.add(o) }, '#fff1d6', 1.6, p.x + d.x * .25, p.y + d.y * .25, p.z + d.z * .25, .85);
        const L = new T.SpotLight('#fff0d8', 3.6, 34, .5, .6, 1.2); L.position.copy(p).addScaledVector(d, .3); const tg = new T.Object3D(); tg.position.copy(aim); ferry.add(L, tg); L.target = tg;
      }
      fk.finish(ferry, false); }

    await SC._h.pause();
    // ---- particles: weld sparks, cut-edge drips, spray at the falls, smoke from the cut
    const sparks = points(320, .065, '#ffc070', K.dotTex), drip = points(120, .09, '#ff8a3a', K.dotTex), spray = points(260, .9, '#d9e8f2', K.dotTex, false, .35);
    const smoke = points(40, 16, '#2a2522', K.smokeTex, false, .5);
    [sparks, drip, spray, smoke].forEach(p => ferry.add(p.o));
    const RS = rng(8), sv = [], dv = [], pv = [], kv = [];
    for (let i = 0; i < 320; i++) sv.push([RS(), (RS() - .5) * 5, 1 + RS() * 3, -(1 + RS() * 4), .6 + RS() * .7]);
    for (let i = 0; i < 120; i++) dv.push([RS(), (RS() < .5 ? -1 : 1) * cutX(0), 1.5 + RS() * 10.5, -20 + RS() * 66, .7 + RS() * .6]);
    for (let i = 0; i < 260; i++) pv.push([RS(), (RS() - .5) * 2.4, 8 + RS() * 36, RS()]);
    for (let i = 0; i < 40; i++) kv.push([RS(), (RS() - .5) * 3, -10 + RS() * 50]);
    S.up((t, dt) => {
      for (let i = 0; i < 320; i++) { const [p, vx, vy, vz, l] = sv[i], u = ((p + t / l) % 1) * l; sparks.pos.set([vx * u * .6, weldY + vy * u - 4.9 * u * u, -HB - .3 + vz * u * .7], i * 3); }
      for (let i = 0; i < 120; i++) { const [p, x, y, z, l] = dv[i], u = ((p + t * .6 / l) % 1); drip.pos.set([x * (1 + u), y - 9 * u * u, z], i * 3); }
      for (let i = 0; i < 260; i++) { const [p, x, z, q] = pv[i], u = (p + t * .5) % 1; spray.pos.set([x * (1 + u * 2), WL + .2 + Math.sin(u * pi) * (1 + q * 1.6), z + u * .8], i * 3); }
      for (let i = 0; i < 40; i++) { const [p, x, z] = kv[i], u = (p + t * .03) % 1; smoke.pos.set([x + u * 14, 3 + u * 40, z - u * 22], i * 3); }
      [sparks, drip, spray, smoke].forEach(p => p.g.attributes.position.needsUpdate = true);
      const f = .7 + .3 * Math.sin(t * 31) * Math.sin(t * 13.7);
      flare.material.opacity = f; flare2.material.opacity = .4 + .2 * f; weldL.intensity = 1.8 + 1.4 * f; flare.scale.setScalar(2.6 + f);
      pods.forEach(({ flame, gl }, i) => { const q = .85 + .15 * Math.sin(t * 23 + i * 2); flame.scale.set(q, .9 + .2 * q, q); gl.material.opacity = .6 + .3 * q; });
      parts.fall.forEach(m => { m.offset.y = (t * .9) % 1; });
      gapLight.intensity = 2.8 + .6 * Math.sin(t * 9) * Math.sin(t * 3.1);
    });

    await SC._h.pause();
    // ---- foam: churned water down the gap and round the hull
    const M = textures();
    await SC._h.pause();
    // One sheet of foam drawn round the hull plan: thick in the gap, hugging the sides, thinning out to open water.
    const RF = rng(12), FW = 512, FH = 1536;
    const foamTex = tex(cv(FW, FH, g => {
      g.clearRect(0, 0, FW, FH);
      const dot = (x, z, r, a) => { const u = (x + 18) / 36 * FW, v = (z + 55) / 110 * FH, gr = g.createRadialGradient(u, v, 0, u, v, r * FW / 36); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(u - r * FW / 36, v - r * FW / 36, 2 * r * FW / 36, 2 * r * FW / 36); };
      for (let i = 0; i < 2600; i++) { const z = -48 + RF() * 100, gh = Math.max(.2, (z + HB) * OPEN); dot((RF() - .5) * 2 * (gh + .4), z, .3 + RF() * 1.2, .08 + RF() * .22 * Math.min(1, (z + 50) / 30)); }
      for (let i = 0; i < 3200; i++) { const z = -50 + RF() * 102, sd = RF() < .5 ? -1 : 1, off = -Math.log(1 - RF() * .98) * 1.3; dot(sd * (halfW(z) + .8 + off), z, .25 + RF() * .9, .05 + .18 * Math.exp(-off * .9)); }
      for (let i = 0; i < 900; i++) { const a = RF() * pi * 2, r = 4 + RF() * 3; dot(Math.cos(a) * r * .5, 47 + Math.abs(Math.sin(a)) * r * .6, .4 + RF(), .05 + RF() * .1); }
    }));
    const foamMat = new T.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: .55, depthWrite: false, color: '#b9c9d3', blending: T.AdditiveBlending });
    const foam = new T.Mesh(new T.PlaneGeometry(36, 110), foamMat); foam.rotation.x = -pi / 2; foam.position.set(0, WL + .05, 0); ferry.add(foam);
    S.up(t => { foamMat.opacity = .5 + .08 * Math.sin(t * 1.3); });

    await SC._h.pause();
    // ---- the harbour around them: police launches, searchlights, a fill of reflected city light
    const lk = kit(), flash = [], beams = [];
    const beamTex = tex(cv(4, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); }));
    const targets = [[0, 6, 30], [0, 8, -10]];
    [[-62, 70, 2.5], [58, 40, -2.2]].forEach(([x, z, ry], i) => {
      const lp = launch(lk, x, z, ry, flash);
      const tgt = V(...targets[i]), from = V(...lp), d = tgt.clone().sub(from), L = d.length();
      const beam = new T.Mesh(new T.CylinderGeometry(.25, 3.2, L, 18, 1, true), new T.MeshBasicMaterial({ map: beamTex, color: '#e9f1ff', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
      beam.position.copy(from.clone().lerp(tgt, .5)); beam.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); ferry.add(beam);
      K.glow({ add: o => ferry.add(o) }, '#f2f6ff', 4, lp[0], lp[1], lp[2], .9);
      beams.push(beam);
    });
    lk.finish(ferry, false);
    const fl = flash.map(f => ({ ...f, s: K.glow({ add: o => ferry.add(o) }, f.c, 5, ...f.p, 1) }));
    S.up(t => fl.forEach(f => { f.s.material.opacity = Math.sin(t * 7 + f.ph) > 0 ? .95 : .08; }));
    await SC._h.pause();
    // A searchlight's pool where it lands on the hull
    targets.forEach(p => { const l = new T.PointLight('#e6eeff', 1.2, 14, 1.6); l.position.set(p[0] + (p[2] > 0 ? -6 : 6), p[1], p[2]); ferry.add(l); });

    await SC._h.pause();
    // Labels
    S.label('Staten Island Ferry', ...toW([0, 24, -10]));
    if (spidey) S.labelObj('Spider-Man', spidey, 2.4);
    if (ironman) S.labelObj('Iron Man', ironman, 2.6);
    S.label('Statue of Liberty', lib[0], 105, lib[1]);
    const gi = K.ll(D, 40.6895, -74.0168); S.label('Governors Island', gi[0], 20, gi[1]);

    const home = SHOTS[0];
    S.cam = cam(toW(home.p), toW(home.t), home.fov); S.camPlanned = true; S.swing = 1e-6;
    loop(S, toW);
    S.anchors.ferry = ferry; S.anchors.halves = halves.map(h => h.root);
    if (K.still) {
      // One frame: from the starboard half's main-deck promenade at the open end, eye height among the passengers
      // holding the rail, looking up the gap: the figure strung between the cut faces, the water going over the
      // vehicle decks below, the cut decks running away to the closed end and Lower Manhattan beyond.
      S.still = 4.2; S.maxPolar = pi * .68;
      pose(S.still); ferry.updateMatrixWorld(true);
      const hs = halves.find(h => h.s < 0).root, hp = halves.find(h => h.s > 0).root;
      const wS = (x, y, z) => hs.localToWorld(V(x, y, z)).toArray(), wP = (x, y, z) => hp.localToWorld(V(x, y, z)).toArray();
      S.cam = cam(wS(1.0, 6.6, 44.2), wP(-1.6, 7.9, 30), 62); S.orbit = { az: [-.2, .4], dist: [.6, 1.15], polar: [1.0, pi * .62] };
      if (window.STK) { await SC._h.pause(); stillDeck(S, halves); }
    }
  };
})();
