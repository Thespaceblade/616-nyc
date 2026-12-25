// 616 NYC | Liberty Island, 2024. The refit scaffold at night, frozen as the sky breaks open.
// Metres. Statue-local axes: +z is the way the statue faces, -x is the torch arm.
(() => {
  'use strict';
  const { T, std, emis, rng } = K;
  const { base, cam, P, inLand } = SC._h;
  const pi = Math.PI, tau = pi * 2;
  const RY = .575;                       // the statue faces south-east, down the harbour
  // The scaffold, shield and cast are laid out in the units of the statue as it was first built here (1.22
  // times life size, feet at 53). The shared island (liberty-island.js) is true scale, so the whole dressing
  // is scaled by FIT.s and lifted by FIT.y to sit on it, and people are scaled back up by FIG.
  const FIT = K.libertyIsland ? K.libertyIsland.fit : { s: 1, y: 0 }, FIG = 1 / FIT.s;
  const v = p => new T.Vector3(...p);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const toWorld = p => v(p).multiplyScalar(FIT.s).applyAxisAngle(v([0, 1, 0]), RY).add(v([0, FIT.y, 0])).toArray();
  const toLocal = p => v(p).sub(v([0, FIT.y, 0])).applyAxisAngle(v([0, 1, 0]), -RY).divideScalar(FIT.s).toArray();

  P.libertyNWH = {
    sky: { top: '#05040e', mid: '#1f1533', bot: '#0b0912', stars: 1, sun: [.1, .5, -.86], sunCol: '#dfe4ff', fog: '#1a1429', near: 500, far: 6400 },
    li: { sky: '#6a62a8', ground: '#17131c', hemi: .62, sunCol: '#b4c0ff', sun: 1.05, dir: [.1, .5, -.86] }, lit: 2.4, exp: 1.02,
  };

  // Instanced workshop: everything is a box, ball or tapered tube, batched by finish.
  function kit(g) {
    const sets = new Map(), tmp = new T.Object3D(), up = v([0, 1, 0]);
    const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 12, 9), taper = new T.CylinderGeometry(.72, 1, 1, 8);
    function save(mat, geo) {
      if (!sets.has(mat)) sets.set(mat, new Map());
      const shapes = sets.get(mat);
      if (!shapes.has(geo)) shapes.set(geo, []);
      tmp.updateMatrix(); shapes.get(geo).push(tmp.matrix.clone());
    }
    function form(geo, m, p, scale, rot = [0, 0, 0]) { tmp.position.set(...p); tmp.scale.set(...scale); tmp.rotation.set(...rot); save(m, geo); }
    function span(m, a, b, w, d = w, geo = cube) {
      const axis = v(b).sub(v(a)), len = axis.length(); if (len < 1e-4) return;
      tmp.position.set(...mix(a, b, .5)); tmp.scale.set(w, len, d);
      tmp.quaternion.setFromUnitVectors(up, axis.normalize()); save(m, geo);
    }
    return {
      box: (...a) => form(cube, ...a), oval: (...a) => form(ball, ...a), span,
      limb: (m, a, b, r) => span(m, a, b, r, r, taper),
      finish(shadow) {
        for (const [mat, shapes] of sets) for (const [geo, ms] of shapes) {
          const batch = new T.InstancedMesh(geo, mat, ms.length);
          ms.forEach((a, i) => batch.setMatrixAt(i, a));
          batch.receiveShadow = true; batch.castShadow = !!shadow; batch.frustumCulled = false;
          g.add(batch);
        }
      }
    };
  }
  // One draw call of soft light blooms.
  function blooms(parent, pts, color, size, opacity) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    const m = new T.PointsMaterial({ map: K.glowTex, color, size, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true });
    const o = new T.Points(g, m); o.frustumCulled = false; parent.add(o); return o;
  }

  const M = {
    tube: std('#9aa3ad', .42, .7), dark: std('#4d5562', .55, .5), plank: std('#54483b', .9), toe: std('#a8701f', .55, .3),
    net: new T.MeshStandardMaterial({ color: '#2f6d86', roughness: .9, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }),
    lamp: emis('#ffe3ad', 4), red: emis('#ff3626', 5), crane: std('#e0a12b', .5, .35), cab: std('#2a3442', .4, .4),
    copper: std('#a8673d', .5, .45), copperHi: std('#c28050', .42, .5), copperLo: std('#86502f', .55, .4),
    line: emis('#e9edf5', 1.3), bolt: emis('#ffb800', 2.6), boltHot: emis('#ffe98a', 4),
    sand: std('#b9986a', .97), sandDk: std('#8f7450', .97),
    copperBack: std('#7a4a2e', .6, .35, { side: T.DoubleSide }), crack: std('#4a443c', .9),
    web: new T.MeshBasicMaterial({ color: '#f4f6ff' }), webGlow: new T.MeshBasicMaterial({ color: '#c9d6ff', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false }),
    // the Lizard: green scales, a paler belly, yellow eyes
    scales: null, belly: std('#a8a56c', .7), lizDark: std('#2e4220', .7), eye: emis('#ffd23a', 2.2), mouth: std('#5a1d1d', .8), tooth: std('#efe6cf', .5),
    // the Goblin: battered green armour, purple hood, the glider's grey-green and yellow eyes
    gobArmour: std('#4f6a34', .42, .55), gobArmourDk: std('#2f3f22', .5, .45), gobHair: std('#6e6459', .8), gobPurple: std('#4c2a63', .75), strap: std('#3a2a22', .7),
    glider: std('#3d4a3c', .38, .7), gliderDk: std('#232a25', .45, .6), gobEye: emis('#ffd84a', 3), jet: std('#1a1a1a', .5, .7), jetFlame: new T.MeshBasicMaterial({ color: '#ffb056', transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }),
    pumpkin: std('#e2741e', .45, .2, { emissive: '#ff6a10', emissiveIntensity: .35 }), carve: emis('#ffe27a', 4),
    // Electro: olive jacket, dark trousers, the arc reactor
    elJacket: std('#4b5233', .8), elTrousers: std('#1e2024', .8), elHair: std('#17120f', .9), elSkin: std('#6a4330', .62), reactor: emis('#fff4c4', 5),
    // Doc Ock's arms: dark core, steel segments, gold bands, red-gold nanotech patches from the bridge
    ockCore: std('#2c3138', .5, .6), ockSeg: std('#aebbc6', .3, .85), ockGold: std('#e2aa48', .35, .7), ockNano: std('#9e1b24', .3, .7, { emissive: '#3a0508', emissiveIntensity: .5 }), ockEye: emis('#ff4d0b', 3),
    kadavus: std('#3b2416', .6), kadavusGold: std('#d9a441', .35, .8),
    box: std('#6b727c', .6, .3), box2: std('#8a3b30', .65, .25), box3: std('#2d5a6e', .65, .25), cabin: std('#d8d5cc', .7),
    glyph: emis('#ffa42b', 5),
  };
  // Restored copper: warm brown-orange, satin rather than mirror, laid in hammered plates with dark seams.
  M.statue = (() => {
    const R = rng(1886), draw = (c, bump) => {
      c.fillStyle = bump ? '#808080' : '#5e3d2b'; c.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 48) for (let x = -(y / 48 % 2) * 32; x < 512; x += 64) {
        const l = R(); c.fillStyle = bump ? `rgb(${124 + l * 12 | 0},${124 + l * 12 | 0},${124 + l * 12 | 0})` : `rgb(${98 + l * 16 | 0},${62 + l * 9 | 0},${43 + l * 6 | 0})`; c.fillRect(x + 1, y + 1, 62, 46);
        for (let i = 0; i < 30; i++) { c.fillStyle = bump ? 'rgba(255,255,255,.12)' : 'rgba(60,30,15,.08)'; c.beginPath(); c.arc(x + R() * 64, y + R() * 48, 2 + R() * 5, 0, tau); c.fill(); }
        c.fillStyle = bump ? '#5a5a5a' : '#6a3f27'; c.fillRect(x, y, 64, 1); c.fillRect(x, y, 1, 48);
      }
    };
    const map = K.tex(K.cv(512, 512, c => draw(c, false))), bump = K.tex(K.cv(512, 512, c => draw(c, true)), false);
    for (const t of [map, bump]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 8); }
    return std('#c4b1a2', .62, .28, { map, bumpMap: bump, bumpScale: .02, envMapIntensity: .6 });
  })();
  M.scales = (() => {
    const R = rng(55), draw = (c, bump) => { c.fillStyle = bump ? '#7a7a7a' : '#557436'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 272; y += 9) for (let x = (y / 9 % 2) * 6; x < 272; x += 12) { const l = R(); c.fillStyle = bump ? '#d0d0d0' : l < .3 ? '#41602a' : l < .8 ? '#5d7d3b' : '#76924a'; c.beginPath(); c.ellipse(x, y, 5.4, 4.2, 0, 0, tau); c.fill(); if (bump) { c.strokeStyle = '#303030'; c.lineWidth = 1.4; c.stroke(); } } };
    const map = K.tex(K.cv(256, 256, c => draw(c, false))), bump = K.tex(K.cv(256, 256, c => draw(c, true)), false);
    for (const t of [map, bump]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); }
    return std('#ffffff', .55, 0, { map, bumpMap: bump, bumpScale: .012 });
  })();

  // ------------------------------------------------------------------ scaffold
  // A tube-and-clamp ring: x0..x1, z0..z1, y0..y1. torn(sideIndex, x, y, z) leaves the path the shield took.
  function cage(k, lampPts, R, [x0, x1, z0, z1, y0, y1], bay, lift, torn, o = {}) {
    const corners = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];       // side 0 is the front (+z)
    const levels = Math.round((y1 - y0) / lift); lift = (y1 - y0) / levels;
    for (let s = 0; s < 4; s++) {
      const A = corners[s], B = corners[(s + 1) % 4], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const n = Math.max(1, Math.round(len / bay)), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      const nx = -dz, nz = dx;      // points inward for this winding
      const p = (i, y, d = 0) => [A[0] + dx * len * i / n + nx * d, y, A[1] + dz * len * i / n + nz * d];
      for (let l = 0; l < levels; l++) {
        const y = y0 + l * lift;
        for (let i = 0; i < n; i++) {
          const c = p(i + .5, y + lift / 2);
          if (torn && torn(s, c[0], c[1], c[2])) {
            if (R() < .1) k.span(M.tube, p(i, y), p(i + .6 + R() * .5, y - .6 - R() * 2.2, -.4 - R() * 1.2), .1);
            if (R() < .02) k.span(M.plank, p(i + .1, y - .3 - R(), -.5), p(i + .9, y - 1.2 - R() * 2, -1 - R() * 2), .05, .9);
            continue;
          }
          k.span(M.tube, p(i, y), p(i, y + lift), .11);
          k.span(M.tube, p(i, y, 1.3), p(i, y + lift, 1.3), .1);
          k.span(M.tube, p(i, y + lift), p(i + 1, y + lift), .09);
          k.span(M.dark, p(i, y + lift), p(i, y + lift, 1.3), .08);
          k.span(M.tube, p(i, y + 1.05), p(i + 1, y + 1.05), .06);
          k.span(M.tube, p(i, y + .55), p(i + 1, y + .55), .05);
          if ((i + l + s) % 4 === 0) k.span(M.dark, p(i, y), p(i + 1, y + lift), .07);
          if ((i + l * 2 + s) % 7 === 3) k.span(M.dark, p(i + 1, y), p(i, y + lift), .07);
          if (l % 2 === 0) k.span(M.plank, p(i, y + .02, .65), p(i + 1, y + .02, .65), .06, 1.25);
          k.span(M.toe, p(i, y + .14, .02), p(i + 1, y + .14, .02), .04, .16);
          const h = (i * 7 + l * 13 + s * 5) % 23;
          if (o.net && h < o.net) k.span(M.net, p(i, y + lift / 2 + .05, -.08), p(i + 1, y + lift / 2 + .05, -.08), .02, lift - .1);
          if (h === 22 || (o.lamps && h === 11)) {
            k.box(M.dark, p(i + .5, y + lift - .25, .25), [.5, .3, .22], [0, Math.atan2(nx, nz), 0]);
            k.box(M.lamp, p(i + .5, y + lift - .25, .1), [.42, .22, .06], [0, Math.atan2(nx, nz), 0]);
            lampPts.push(p(i + .5, y + lift - .25, -.25));
          }
        }
        // closing post of the side
        const e = p(n, y + lift / 2); if (!torn || !torn(s, e[0], e[1], e[2])) k.span(M.tube, p(n, y), p(n, y + lift), .11);
      }
    }
  }
  function truss(k, a, b, size, bays, m = M.crane) {
    const dir = v(b).sub(v(a)).normalize(), ref = Math.abs(dir.y) > .9 ? v([0, 0, 1]) : v([0, 1, 0]);
    const u = ref.clone().cross(dir).normalize(), w = dir.clone().cross(u);
    const end = (j, i) => v(mix(a, b, j / bays)).addScaledVector(u, i % 4 < 2 ? size : -size).addScaledVector(w, (i + 1) % 4 < 2 ? size : -size).toArray();
    for (let i = 0; i < 4; i++) {
      k.span(m, end(0, i), end(bays, i), .22);
      for (let j = 0; j < bays; j++) { k.span(m, end(j, i), end(j, i + 1), .1); k.span(m, end(j, i), end(j + 1, i + 1), .09); }
    }
  }

  function refit(S, root) {
    const k = kit(root), R = rng(301), lampPts = [], redPts = [];
    // The shield came off the torch mount and went down the front, drifting to the statue's right.
    const torn = (s, x, y, z) => {
      if (s === 3) return y > 99 ? z > 1 : y > 58 && z > -1.5;
      if (s !== 0) return false;      // the arm tower's torch-side face is ripped too
      const cx = -4.5 - (112 - y) * .028, half = y > 99 ? 9 : y > 87 ? 6.2 : y > 53 ? 8.2 : y > 37 ? 7.6 : 9.4;
      return Math.abs(x - cx) < half;
    };
    cage(k, lampPts, R, [-19, 19, -19, 19, 7, 37], 3.8, 2.5, torn, { net: 5 });
    cage(k, lampPts, R, [-14, 14, -14, 14, 37, 53], 3.5, 2.5, torn, { net: 4 });
    cage(k, lampPts, R, [-9.6, 9.6, -8.2, 8.8, 53, 87], 2.74, 2.43, torn, { net: 6, lamps: 1 });
    cage(k, lampPts, R, [-9.6, 5.2, -4.6, 5.8, 87, 99.2], 2.47, 2.44, torn, { net: 4, lamps: 1 });
    cage(k, lampPts, R, [-8.4, -.8, -2.6, 5, 99.2, 113.6], 2.5, 2.4, torn, { lamps: 1 });
    // Setback decks between the tiers and ties back to the masonry.
    for (const [y, a, b] of [[37, 14, 19], [53, 9.6, 14]]) for (let i = 0; i < 4; i++) {
      const q = (x, z) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][i];
      for (const [u0, u1] of i ? [[-b, b]] : [[-b, -13], [5, b]]) k.box(M.plank, q((u0 + u1) / 2, (a + b) / 2), [u1 - u0, .08, b - a], [0, i * pi / 2, 0]);
    }
    for (let y = 12; y < 37; y += 5) for (let i = 0; i < 4; i++) for (const u of [-9, 0, 9]) {
      const q = (x, z) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][i];
      if (i || u > 3) k.span(M.dark, q(u, 11.6), q(u, 17.7), .07);
    }
    // Stair tower up the back and a hoist mast on the tablet side.
    for (let j = 0; j < 32; j++) {
      const y = 7 + j * 2.5, a = j % 2 ? -3.6 : 3.6;
      for (let i = 0; i < 10; i++) k.box(M.dark, [a + (-a * 2) * i / 10, y + i * .25, -20.6], [.74, .05, 1], [0, 0, 0]);
      k.span(M.toe, [a, y + 1, -21.2], [-a, y + 3.5, -21.2], .05);
    }
    for (const x of [-4.4, 4.4]) for (const z of [-20, -21.3]) k.span(M.tube, [x, 7, z], [x, 88, z], .11);
    for (let y = 7; y < 88; y += 2.5) { k.span(M.tube, [-4.4, y, -21.3], [4.4, y, -21.3], .07); k.span(M.dark, [4.4, y, -20], [4.4, y, -19], .07); }
    for (let y = 7; y < 87; y += 2.5) { k.box(M.net, [0, y + 1.25, -21.45], [8.8, 2.4, .03]); for (const x of [-4.5, 4.5]) k.box(M.net, [x, y + 1.25, -20.65], [.03, 2.4, 1.3]); k.span(M.toe, [-4.4, y + 1.1, -21.35], [4.4, y + 1.1, -21.35], .05); }
    truss(k, [21.2, 7, 4], [21.2, 92, 4], .8, 34, M.dark);
    k.box(M.crane, [21.2, 46, 5.4], [1.5, 2.3, 1.3]); k.box(M.lamp, [21.2, 47.3, 6.08], [.6, .12, .05]); lampPts.push([21.2, 47.3, 6.4]);
    // What is left of the shield mount above the torch: half a ring frame, bent, with cut slings.
    const mc = [-4.5, 118, 1.6];
    for (let i = 0; i < 13; i++) {
      const a0 = pi * .08 + i * pi * .075, a1 = a0 + pi * .075, r = 6.9;
      const q = (a, d = 0) => [mc[0] + Math.cos(a) * (r + d), mc[1] + Math.sin(a) * (r + d) - (a > 2.4 ? (a - 2.4) * 3 : 0), mc[2] + d * .4 - (a > 2.4 ? (a - 2.4) * 4 : 0)];
      k.span(M.dark, q(a0), q(a1), .26); k.span(M.dark, q(a0, -1), q(a1, -1), .18); k.span(M.tube, q(a0), q(a1, -1), .09); k.span(M.tube, q(a0, -1), q(a0), .09);
    }
    for (const [x, z] of [[-8.4, -2.6], [-.8, -2.6], [-8.4, 5], [-.8, 5]]) k.span(M.dark, [x, 113.6, z], [mc[0] + (x < -4 ? -5.6 : 5.6), 116.5, mc[2]], .2);
    for (const x of [-7.5, -2]) k.span(M.tube, [x, 123.4, 1.6], [x + .6, 117.2 + R() * 2, 2.6], .05);
    k.box(M.red, [-4.5, 125.1, 1.6], [.4, .4, .4]); redPts.push([-4.5, 125.3, 1.6]);
    // Tower crane behind the tablet shoulder, its jib over the head.
    const cx = 30, cz = -15, top = 121;
    truss(k, [cx, 7, cz], [cx, top, cz], 1.25, 38);
    k.box(M.crane, [cx, top + 1, cz], [3.6, 2, 3.6]); k.box(M.cab, [cx - 1.2, top - 1.4, cz + 2.2], [2, 2.2, 2]); k.box(M.lamp, [cx - 1.2, top - 1, cz + 3.22], [1.5, .9, .05]);
    const apex = [cx, top + 11, cz], jd = v([-34.5, 0, 16.6]).normalize(), jib = add3([cx, top + 2.4, cz], jd.clone().multiplyScalar(46).toArray()), cj = add3([cx, top + 2.4, cz], jd.clone().multiplyScalar(-15).toArray());
    truss(k, [cx, top + 2.4, cz], jib, .75, 26); truss(k, [cx, top + 2.4, cz], cj, .75, 8);
    truss(k, [cx, top + 2, cz], apex, .5, 5);
    k.box(M.box, add3(cj, [0, -1.6, 0]), [3, 2.4, 3], [0, Math.atan2(jd.x, jd.z), 0]);
    for (const e of [mix([cx, top + 3.2, cz], jib, .55), mix([cx, top + 3.2, cz], jib, .96), add3(cj, [0, .8, 0])]) k.span(M.tube, apex, e, .08);
    const hook = mix([cx, top + 1.6, cz], jib, .7); k.span(M.tube, hook, add3(hook, [0, -19, 0]), .05); k.box(M.crane, add3(hook, [0, -19.6, 0]), [.7, 1.2, .5]);
    k.box(M.red, apex, [.45, .45, .45]); redPts.push(apex, add3(jib, [0, 1, 0]));
    lampPts.push([cx - 1.2, top - 1, cz + 3.6]);
    k.finish(true);
    blooms(root, lampPts, '#ffd9a0', 7.5, .8); blooms(root, redPts, '#ff3a22', 9, .9);
    // Real light on the work: a few pools on the statue and base.
    for (const [p, c, i, d] of [[[-22, 72, 18], '#ffe2b8', 2.2, 70], [[-14, 98, 12], '#ffe6c4', 1.6, 45], [[-30, 30, 30], '#ffd6a0', 1.3, 60], [[24, 30, 26], '#ffd6a0', 1, 55], [[-10, 114, 9], '#ffe6c4', 1.2, 32]]) {
      const l = new T.PointLight(c, i, d, 1.5); l.position.set(...p); root.add(l);
    }
    return { mount: mc };
  }

  // ------------------------------------------------------------------ the fallen shield
  // It came down through the scaffold and lies face down on the fort's front terrace, propped on the wreck,
  // so what shows is the copper back: rolled rim, ring girders, radial ribs and the sheared mounting hub.
  function shield(S, root) {
    const C0 = [-9.5, 9.3, 31.5], Rd = 7.6, sh = new T.Group();
    sh.position.set(...C0); sh.rotation.set(pi / 2 - .13, 0, .1, 'XYZ'); sh.rotateOnWorldAxis(v([0, 1, 0]), -.35); root.add(sh);
    const rise = r => 1.15 * (1 - r * r / (Rd * Rd));
    const ring = (a, b, m) => {
      const geo = new T.RingGeometry(a, b, 96, 4), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, rise(Math.hypot(pos.getX(i), pos.getY(i))));
      geo.computeVertexNormals(); const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; sh.add(o);
    };
    ring(0, 2.9, M.copperLo); ring(2.9, 4.5, M.copper); ring(4.5, 6.1, M.copperHi); ring(6.1, Rd, M.copper);
    const star = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = pi * i / 5, r = i % 2 ? 1.1 : 2.85; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    const sm = new T.Mesh(new T.ExtrudeGeometry(star, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }), M.copperHi); sm.position.z = 1.0; sh.add(sm);
    // The back is the hollow of the dome: a copper bowl stiffened by ring girders and radial ribs.
    const dish = new T.Mesh(new T.CircleGeometry(Rd - .05, 96), M.copperBack);
    { const p = dish.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, rise(Math.hypot(p.getX(i), p.getY(i))) - .14); dish.geometry.computeVertexNormals(); }
    dish.castShadow = dish.receiveShadow = true; sh.add(dish);
    const rim = new T.Mesh(new T.TorusGeometry(Rd, .24, 10, 120), M.copperHi); rim.castShadow = true; sh.add(rim);
    const k = kit(sh), R = rng(152), bz = r => rise(r) - .5;
    for (const r of [2.4, 4.6, 6.7]) for (let i = 0; i < 36; i++) { const a = i * tau / 36, b = a + tau / 36; k.span(M.dark, [r * Math.cos(a), r * Math.sin(a), bz(r)], [r * Math.cos(b), r * Math.sin(b), bz(r)], .2, .55); }
    for (let i = 0; i < 12; i++) { const a = i * tau / 12; for (let j = 0; j < 6; j++) { const r0 = 1.2 + j, r1 = r0 + 1; k.span(M.dark, [r0 * Math.cos(a), r0 * Math.sin(a), bz(r0)], [r1 * Math.cos(a), r1 * Math.sin(a), bz(r1)], .16, .62); } }
    for (let i = 0; i < 72; i++) { const a = i * tau / 72; k.box(M.tube, [7.2 * Math.cos(a), 7.2 * Math.sin(a), -.2], [.12, .12, .14]); }
    // Mounting hub and the arm that held it in the statue's hand, sheared and bent.
    k.box(M.dark, [0, 0, .4], [2.4, 2.4, 1.1]); k.oval(M.tube, [0, 0, -.2], [.9, .9, .4]);
    k.span(M.dark, [0, 0, -.2], [.6, 2.4, -2.2], .7, .55); k.span(M.dark, [.6, 2.4, -2.2], [1.9, 3.1, -2.6], .6, .45);
    for (const [a, b] of [[[1.9, 3.1, -2.6], [2.3, 3.6, -2.4]], [[1.9, 3.1, -2.6], [2.5, 2.9, -3.1]]]) k.span(M.tube, a, b, .16);
    for (let i = 0; i < 6; i++) k.span(M.tube, [R() * 2 - 1, R() * 2 - 1, -.3], [R() * 6 - 3, R() * 6 - 3, -.6 - R() * 1.5], .06);
    k.finish(true);
    // Rake of wreck it fell through: tubes, planks and netting under and around the rim.
    const w = kit(root);
    for (let i = 0; i < 170; i++) {
      const a = R() * tau, r = 2 + R() * 12, x = C0[0] + Math.cos(a) * r, z = C0[2] + Math.sin(a) * r * .8 - 1;
      const y = 7.1 + R() * Math.max(.3, 3 - r * .2), len = 1 + R() * 4.5, d = [R() - .5, (R() - .5) * .5, R() - .5];
      const b = [x + d[0] * len, Math.max(7.05, y + d[1] * len), z + d[2] * len];
      if (i % 4 === 0) w.span(M.plank, [x, y, z], b, .05, .28); else w.span(i % 3 ? M.tube : M.dark, [x, y, z], b, .1);
    }
    for (let i = 0; i < 14; i++) w.box(M.net, [C0[0] - 8 + R() * 16, 7.2 + R() * 1.5, C0[2] - 6 + R() * 10], [2.5, .03, 2 + R() * 2], [R() * .6 - .3, R() * pi, R() * .6 - .3]);
    // Cracked paving where the rim hit.
    for (let i = 0; i < 26; i++) { const a = R() * tau, r = 6 + R() * 4; w.box(M.crack, [C0[0] + Math.cos(a) * r, 7.03, C0[2] + Math.sin(a) * r], [.08, .02, 1.5 + R() * 3], [0, a + (R() - .5), 0]); }
    w.finish(true);
    const l = new T.PointLight('#ffd9b0', 1.5, 46, 1.4); l.position.set(C0[0] - 5, 22, C0[2] + 9); root.add(l);
    S.labelObj('The fallen shield', sh, 6);
    return C0;
  }

  // ------------------------------------------------------------------ the cast
  // Everyone is held on one frame: the instant the pumpkin bomb takes the box apart.
  const HOLD = .62;
  // CH figures are built into a loose holder, posed, and frozen on HOLD.
  function chFig(S, kind, o = {}) {
    const h = new T.Group(), shim = { add: x => h.add(x), up: f => f(HOLD, 0), scene: S.scene }; h.scale.setScalar(FIG);
    const f = CH.figure(shim, kind, 0, 0, { pose: o.pose || 'stand', phase: o.phase || 0, outfit: o.outfit || '', externalArms: !!o.externalArms });
    h.updateMatrixWorld(true);
    return { h, f, at: obj => obj.getWorldPosition(new T.Vector3()).divideScalar(FIG) };
  }
  // Turn a holder so the local axis `ax` (through local point `piv`) lies along `dir`, local +z toward `face`, piv at `at`.
  function aim(h, piv, ax, at, dir, face) {
    const y1 = v(ax).normalize(), z1 = v([0, 0, 1]).addScaledVector(y1, -y1.z).normalize(), x1 = y1.clone().cross(z1);
    const Y = v(dir).normalize(), F = v(face), Z = F.addScaledVector(Y, -Y.dot(F)).normalize(), X = Y.clone().cross(Z);
    const m = new T.Matrix4().makeBasis(X, Y, Z).multiply(new T.Matrix4().makeBasis(x1, y1, z1).transpose());
    h.quaternion.setFromRotationMatrix(m);
    h.position.copy(v(at)).sub(v(piv).multiplyScalar(FIG).applyQuaternion(h.quaternion));
  }
  const place = (h, p) => p.clone().multiplyScalar(FIG).applyQuaternion(h.quaternion).add(h.position);
  // Swap materials by colour inside one figure (CH shares materials between figures, so clone, never edit).
  function repaint(obj, map, only) {
    obj.traverse(o => {
      if (!o.isMesh || (only && !only(o))) return;
      const hex = o.material.color && '#' + o.material.color.getHexString();
      if (map[hex]) o.material = typeof map[hex] === 'function' ? map[hex](o.material) : map[hex];
    });
  }
  const under = root => { const s = new Set(); root.traverse(o => s.add(o)); return o => s.has(o); };

  // Hand-built bodies (Lizard, Sandman, the glider): smooth parts in the same style as CH.
  const ball = new T.SphereGeometry(1, 18, 13);
  function ell(g, m, p, s, r = [0, 0, 0]) { const o = new T.Mesh(ball, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
  function taper(pts, r0, r1, seg = 18, rad = 10, prof) {
    const c = K.curve(pts), geo = new T.TubeGeometry(c, seg, 1, rad, false), p = geo.attributes.position, q = new T.Vector3(), w = new T.Vector3();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, r = prof ? prof(t) : r0 + (r1 - r0) * t; c.getPointAt(t, q);
      for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; w.fromBufferAttribute(p, k).sub(q).multiplyScalar(r).add(q); p.setXYZ(k, w.x, w.y, w.z); }
    }
    geo.computeVertexNormals(); return geo;
  }
  function limb(g, m, pts, r0, r1, prof) { const o = new T.Mesh(taper(pts, r0, r1, 18, 10, prof), m); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
  function claw(g, m, a, b, r) { const o = new T.Mesh(new T.ConeGeometry(r, 1, 6), m), d = v(b).sub(v(a)); o.scale.y = d.length(); o.position.copy(v(a).add(v(b)).multiplyScalar(.5)); o.quaternion.setFromUnitVectors(v([0, 1, 0]), d.normalize()); g.add(o); return o; }
  const lightAt = (root, p, c, i, d) => { const l = new T.PointLight(c, i, d, 1.6); l.position.set(...p); root.add(l); return l; };

  // ---- the three Spider-Men, each mid-swing on his own line
  function spiderMan(S, root, k, kind, com, anchor, face, o = {}) {
    const { h, f, at } = chFig(S, kind, { pose: 'swing', phase: o.phase || 0 });
    if (kind === 'spiderman-integrated') {
      // The final suit is red, black and gold: CH's navy insets go to black.
      const black = finishLike => { const m = finishLike.clone(); m.color.set('#16161b'); return m; };
      repaint(f, { '#18396c': black });
    }
    const hand = at(f.rig.hands[1]), c = v([0, 1.05, 0]);
    aim(h, c, hand.clone().sub(c), com, v(anchor).sub(v(com)), face);
    root.add(h);
    const hw = place(h, hand);
    k.span(M.web, hw.toArray(), anchor, .055);
    k.span(M.webGlow, hw.toArray(), anchor, .16);
    if (o.second) { const hl = place(h, at(f.rig.hands[0])); k.span(M.web, hl.toArray(), o.second, .045); k.span(M.webGlow, hl.toArray(), o.second, .13); }
    return { h, f, hand: hw };
  }

  // ---- the Lizard (Connors): ~2.7 m standing, here crouched on the scaffold, roaring up at the deck
  function lizard(root, at, ry) {
    const g = new T.Group(); g.position.set(...at); g.rotation.y = ry; g.scale.setScalar(FIG); root.add(g);
    const skin = M.scales, belly = M.belly, dk = M.lizDark;
    ell(g, skin, [0, 1.06, -.14], [.3, .27, .27], [.3, 0, 0]);                      // pelvis
    ell(g, skin, [0, 1.42, .08], [.37, .44, .31], [.62, 0, 0]);                     // belly
    ell(g, skin, [0, 1.76, .32], [.47, .37, .36], [.5, 0, 0]);                      // chest
    ell(g, belly, [0, 1.45, .3], [.25, .4, .1], [.62, 0, 0]);                       // belly plates
    for (let i = 0; i < 6; i++) ell(g, belly, [0, 1.2 + i * .1, .2 + i * .065], [.22 - i * .006, .03, .07], [.62, 0, 0]);
    for (const s of [-1, 1]) {
      ell(g, skin, [s * .34, 1.88, .26], [.2, .17, .19]);                            // trapezius
      ell(g, skin, [s * .25, 1.82, .5], [.18, .14, .1], [.4, 0, s * .2]);             // pecs
    }
    // neck and head: long snout, heavy brow, open jaw
    limb(g, skin, [[0, 1.92, .38], [0, 2.06, .55], [0, 2.14, .72]], .22, .14);
    const hd = new T.Group(); hd.position.set(0, 2.16, .78); hd.rotation.set(-.15, -.25, 0); g.add(hd);
    ell(hd, skin, [0, .04, 0], [.17, .15, .2]);
    ell(hd, skin, [0, .01, .2], [.12, .095, .2]);                                    // snout
    ell(hd, skin, [0, .07, .08], [.15, .05, .16]);                                   // brow
    for (const s of [-1, 1]) { ell(hd, M.eye, [s * .1, .06, .12], [.03, .022, .03]); ell(hd, dk, [s * .105, .09, .12], [.045, .02, .05], [0, 0, s * .3]); }
    const jaw = new T.Group(); jaw.position.set(0, -.06, .02); jaw.rotation.x = .38; hd.add(jaw);
    ell(jaw, skin, [0, -.02, .2], [.1, .045, .21]); ell(jaw, M.mouth, [0, .025, .18], [.085, .03, .18]);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = .08 + i * .035, x = s * (.085 - i * .007); claw(hd, M.tooth, [x, -.06, z], [x, -.1, z], .01); claw(jaw, M.tooth, [x * .95, .02, z], [x * .95, .06, z], .009); }
    for (let i = 0; i < 9; i++) ell(g, dk, [0, 1.95 - i * .1, .2 - i * .09 - (i > 4 ? .05 : 0)], [.03, .05, .05]);   // dorsal ridge
    // arms: one on the rail, one raised with the claws open
    const arm = (s, el, wr, open) => {
      const sh = [s * .4, 1.86, .3];
      limb(g, skin, [sh, el], .13, .1); limb(g, skin, [el, wr], .105, .07);
      ell(g, skin, el, [.1, .1, .1]);
      const hand = new T.Group(); hand.position.set(...wr); g.add(hand);
      ell(hand, skin, [0, 0, 0], [.08, .06, .1]);
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * (open ? .42 : .22), d = v([Math.sin(a), open ? .5 : -.6, Math.cos(a)]).normalize().multiplyScalar(.17).toArray();
        limb(hand, skin, [[0, 0, .04], d], .03, .02);
        claw(hand, M.tooth, d, add3(d, v(d).normalize().multiplyScalar(.09).toArray()), .016);
      }
    };
    arm(-1, [-.62, 1.5, .55], [-.5, 1.07, .88], false);
    arm(1, [.72, 2.02, .4], [.68, 2.42, .74], true);
    // digitigrade legs
    for (const s of [-1, 1]) {
      const hip = [s * .22, 1.02, -.12], kn = [s * .42, .78, .42], an = [s * .36, .2, -.12], toe = [s * .38, .03, .2];
      limb(g, skin, [hip, kn], .18, .12); ell(g, skin, kn, [.12, .12, .12]);
      limb(g, skin, [kn, an], .11, .07); limb(g, skin, [an, toe], .07, .05);
      for (let i = 0; i < 3; i++) { const t = add3(toe, [(i - 1) * .07, 0, .1]); limb(g, skin, [toe, t], .035, .025); claw(g, M.tooth, t, add3(t, [0, -.02, .08]), .014); }
    }
    // the tail: long, thick at the root, hanging over the edge and curling
    limb(g, skin, [[0, 1.02, -.32], [0, .78, -.95], [.25, .2, -1.45], [.7, -.55, -1.6], [1.15, -.95, -1.3], [1.3, -.8, -.9]], 0, 0, t => .24 * (1 - t) + .02);
    return g;
  }

  // ---- the Green Goblin (Osborn): unmasked, purple hood, battered green armour, on the glider
  function goblin(S, root, at, dir, face) {
    const { h, f, at: wp } = chFig(S, 'civilian', { pose: 'throw', outfit: 'goblin', phase: .27 });
    const armour = M.gobArmour, armourDk = M.gobArmourDk, inHands = under(f.rig.hands[0]), inHands2 = under(f.rig.hands[1]);
    repaint(f, { '#39353c': armour, '#161922': armourDk, '#15171c': armourDk });
    repaint(f, { '#513227': M.gobHair });
    f.traverse(o => { if (o.isMesh && (inHands(o) || inHands2(o))) o.material = armourDk; });
    const tr = f.rig.trunk, hd = f.rig.head;
    // purple hood thrown up over the head, its cowl falling onto the shoulders
    const hood = new T.Mesh(new T.SphereGeometry(.16, 18, 12, 0, tau, 0, 2.1), M.gobPurple); hood.position.set(0, .03, -.03); hood.rotation.x = -.5; hood.scale.set(1.05, 1.1, 1.12); hd.add(hood);
    ell(tr, M.gobPurple, [0, .6, -.06], [.24, .07, .17]);
    const cape = new T.Mesh(new T.CylinderGeometry(.22, .3, .62, 16, 1, true, pi * .55, pi * .9), M.gobPurple); cape.position.set(0, .3, -.03); cape.scale.z = .8; tr.add(cape);
    // armour plates over the chest and shoulders, satchel strap for the bombs
    ell(tr, armour, [0, .44, .12], [.2, .14, .07]); for (const s of [-1, 1]) { ell(tr, armour, [s * .24, .55, 0], [.1, .07, .11]); ell(tr, armourDk, [s * .09, .3, .13], [.07, .1, .04]); }
    const strap = new T.Mesh(new T.TorusGeometry(.25, .018, 6, 30, pi * 1.2), M.strap); strap.position.set(0, .34, .0); strap.rotation.set(0, 0, 1.1); strap.scale.z = .75; tr.add(strap);
    ell(tr, M.strap, [.19, .02, .1], [.09, .08, .05]);
    // the glider under his boots
    const gl = glider(); h.add(gl); gl.position.set(0, -.02, .1);
    // a pumpkin bomb in the throwing hand's wake
    const hand = wp(f.rig.hands[1]);
    aim(h, v([0, 0, 0]), v([0, 1, 0]), at, dir, face);
    root.add(h);
    return { h, hand: place(h, hand), glider: gl };
  }
  function glider() {
    const g = new T.Group();
    // top-view outline: pointed nose, swept bat wings with scalloped trailing edge, twin tail spikes
    const s = new T.Shape(), pts = [[0, 1.15], [.22, .7], [.55, .45], [1.2, .2], [1.45, -.05], [1.05, -.12], [.95, -.35], [.6, -.25], [.45, -.62], [.2, -.5], [.12, -.95], [0, -.7]];
    pts.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z));
    for (let i = pts.length - 2; i > 0; i--) s.lineTo(-pts[i][0], -pts[i][1]);
    const geo = new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 4 });
    const body = new T.Mesh(geo, M.glider); body.rotation.x = pi / 2; body.position.y = .02; body.castShadow = true; g.add(body);
    ell(g, M.glider, [0, -.06, .1], [.32, .14, .8]);                                 // belly hull
    ell(g, M.gliderDk, [0, -.05, -.62], [.2, .12, .25]);                            // engine
    for (const sd of [-1, 1]) {
      ell(g, M.gobEye, [sd * .14, .0, .88], [.07, .035, .09], [0, sd * .3, 0]);    // the glider's yellow eyes
      ell(g, M.gliderDk, [sd * .55, -.02, .1], [.22, .06, .3], [0, sd * -.4, 0]);
      claw(g, M.gliderDk, [sd * 1.1, 0, .05], [sd * 1.55, .02, -.15], .05);         // wing blades
    }
    for (const sd of [-1, 1]) ell(g, M.jet, [sd * .1, -.05, -.88], [.07, .07, .06]);
    const flame = new T.Mesh(new T.ConeGeometry(.12, 1.1, 10), M.jetFlame); flame.rotation.x = -pi / 2; flame.position.set(0, -.05, -1.45); g.add(flame);
    blooms(g, [[0, -.05, -1.1]], '#ffb35a', 1.6, .9);
    return g;
  }
  function pumpkin(g, p, r = .14) {
    const prof = []; for (let i = 0; i <= 10; i++) { const a = -pi / 2 + i * pi / 10; prof.push(new T.Vector2(Math.cos(a) * r * 1.08, Math.sin(a) * r * .92)); }
    const geo = new T.LatheGeometry(prof, 24), q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 - .07 * Math.abs(Math.sin(a * 4)); q.setX(i, x * k); q.setZ(i, z * k); }
    geo.computeVertexNormals();
    const o = new T.Mesh(geo, M.pumpkin); o.position.set(...p); g.add(o);
    for (const sx of [-1, 1]) { const e = new T.Mesh(new T.ConeGeometry(.03, .045, 3), M.carve); e.rotation.x = pi / 2; e.position.set(sx * .05, .03, r * .98); o.add(e); }
    const mouth = new T.Mesh(new T.BoxGeometry(.11, .025, .02), M.carve); mouth.position.set(0, -.04, r * .96); o.add(mouth);
    return o;
  }

  // ---- Electro (Dillon): plain olive jacket, arc reactor on the chest, gold lightning and a crown of bolts
  function electro(S, root, k, at, face, R) {
    const { h, f, at: wp } = chFig(S, 'civilian', { pose: 'hover', outfit: 'electro', phase: .4 });
    const skinTone = M.elSkin;
    repaint(f, { '#39353c': M.elJacket, '#161922': M.elTrousers, '#15171c': M.elTrousers, '#513227': M.elHair, '#d6956e': skinTone, '#704634': skinTone, '#bf805d': skinTone, '#e7b990': skinTone });
    const tr = f.rig.trunk;
    const reactor = new T.Mesh(new T.CylinderGeometry(.065, .065, .03, 20), M.reactor); reactor.rotation.x = pi / 2; reactor.position.set(0, .44, .16); tr.add(reactor);
    const ring = new T.Mesh(new T.TorusGeometry(.075, .014, 6, 20), M.tube); ring.position.set(0, .44, .17); tr.add(ring);
    for (const s of [-1, 1]) { const st = new T.Mesh(new T.BoxGeometry(.2, .02, .015), M.dark); st.position.set(s * .1, .47, .16); st.rotation.z = s * .5; tr.add(st); }
    aim(h, v([0, 1, 0]), v([0, 1, 0]), at, v([.1, 1, .05]), face);
    root.add(h);
    const head = place(h, wp(f.rig.head)), chest = place(h, v([0, 1.35, .1])), hands = [0, 1].map(i => place(h, wp(f.rig.hands[i])));
    return { head, chest, hands };
  }
  // jagged bolt from a to b; returns the segment list for the kit
  function bolt(out, R, a, b, n, j, w) {
    let q = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n, nq = i === n ? b : add3(mix(a, b, t), [(R() - .5) * j, (R() - .5) * j, (R() - .5) * j]);
      out.push([q, nq, w]);
      if (R() < .3 && n > 3) bolt(out, R, nq, add3(nq, [(R() - .5) * j * 4, (R() - .6) * j * 3, (R() - .5) * j * 4]), 3, j * .6, w * .55);
      q = nq;
    }
  }

  // ---- Doctor Octopus: CH body, coat, and four tentacles of our own so they can grip the frame
  function octopus(S, root, k, at, face, grips) {
    const { h, f } = chFig(S, 'docock', { pose: 'fight', externalArms: true, phase: .2 });
    aim(h, v([0, 1, 0]), v([0, 1, 0]), at, v([0, 1, 0]), face);
    root.add(h);
    const sockets = [[-.09, 1.25, -.14], [.09, 1.25, -.14], [-.09, 1.12, -.15], [.09, 1.12, -.15]].map(p => place(h, v(p)));
    const back = v([0, 0, -1]).applyQuaternion(h.quaternion);
    grips.forEach((tip, i) => {
      const a = sockets[i], b = v(tip), mid = a.clone().lerp(b, .5).addScaledVector(back, 1.4).add(v([0, 1.2, 0]));
      const c = K.curve([a.toArray(), a.clone().addScaledVector(back, .7).add(v([0, .4, 0])).toArray(), mid.toArray(), b.toArray()]);
      const len = c.getLength(), n = Math.round(len / .14);
      const tube = new T.Mesh(new T.TubeGeometry(c, n, .05, 8), M.ockCore); tube.castShadow = true; root.add(tube);
      for (let j = 0; j < n; j++) {
        const p0 = c.getPointAt(j / n).toArray(), p1 = c.getPointAt((j + .62) / n).toArray(), nano = (j + i * 5) % 16 === 7;
        k.span(nano ? M.ockNano : j % 4 ? M.ockSeg : M.ockGold, p0, p1, nano ? .15 : .13);
      }
      // the claw: three fingers round a lens
      const end = c.getPointAt(1), dir = c.getTangentAt(1), sp = v([0, 1, 0]).cross(dir).normalize(), up = dir.clone().cross(sp);
      k.oval(M.ockSeg, end.toArray(), [.11, .11, .11]);
      k.oval(M.ockEye, end.clone().addScaledVector(dir, .1).toArray(), [.05, .05, .05]);
      for (let m = 0; m < 3; m++) {
        const a3 = m * tau / 3, off = sp.clone().multiplyScalar(Math.cos(a3)).addScaledVector(up, Math.sin(a3));
        const p1 = end.clone().addScaledVector(off, .16).addScaledVector(dir, .1), p2 = end.clone().addScaledVector(off, .08).addScaledVector(dir, .32);
        k.limb(M.ockSeg, end.toArray(), p1.toArray(), .045); k.limb(M.ockGold, p1.toArray(), p2.toArray(), .035);
      }
    });
    return h;
  }

  // ---- the Macchina di Kadavus coming apart on the deck
  function boxBlast(S, root, k, at, R) {
    const g = new T.Group(); g.position.set(...at); root.add(g);
    for (let i = 0; i < 26; i++) {
      const d = v([R() - .5, R() * .8, R() - .5]).normalize(), r = .4 + R() * 2.6;
      const p = d.clone().multiplyScalar(r).toArray(), s = .05 + R() * .14;
      const o = new T.Mesh(new T.BoxGeometry(s * 2, s * .5, s * 1.4), i % 5 ? M.kadavus : M.kadavusGold); o.position.set(...p); o.rotation.set(R() * 6, R() * 6, R() * 6); g.add(o);
    }
    const sparks = [];
    for (let i = 0; i < 60; i++) { const d = v([R() - .5, R() - .2, R() - .5]).normalize(), r = 1 + R() * 5; sparks.push(d.multiplyScalar(r).toArray()); }
    blooms(g, sparks, '#ffb347', 1.2, .95);
    for (let i = 0; i < 18; i++) { const d = v([R() - .5, R() * .9 - .2, R() - .5]).normalize(); k.span(M.glyph, at, add3(at, d.multiplyScalar(2 + R() * 5).toArray()), .03); }
    blooms(g, [[0, 0, 0]], '#ffd58a', 9, 1); blooms(g, [[0, .4, 0]], '#d65cff', 16, .65);
    const ring = K.spell({ add: o => g.add(o), up: S.up }, 0, .1, 0, 2.6, { col: '#ffae3c', rx: -pi / 2, spin: .3 });
    ring.material.opacity = .85;
    // the released spell climbing toward the sky in a violet thread
    const path = K.curve([at, add3(at, [-2, 10, -3]), add3(at, [2, 30, -12]), add3(at, [-6, 70, -40]), add3(at, [-20, 160, -110])]);
    const thread = new T.Mesh(new T.TubeGeometry(path, 60, .14, 6), new T.MeshBasicMaterial({ color: '#f2b6ff', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    root.add(thread);
    const halo = new T.Mesh(new T.TubeGeometry(path, 60, .7, 8), new T.MeshBasicMaterial({ color: '#9b3dff', transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    root.add(halo);
    lightAt(root, add3(at, [0, 1.2, 1]), '#ffb24a', 5, 22);
    return g;
  }

  // ------------------------------------------------------------------ Sandman
  // A giant of packed sand rising out of a storm on the fort's terrace, one arm reaching for a Spider-Man.
  // The body is lumpy displaced geometry under a grain texture; around it ~70k loose grains pour and swirl.
  function sandTexture() {
    const R = rng(88);
    const draw = (c, bump) => {
      c.fillStyle = bump ? '#808080' : '#a98d66'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60000; i++) {
        const x = R() * 512, y = R() * 512, l = R();
        c.fillStyle = bump ? (l < .5 ? '#606060' : '#a8a8a8') : l < .33 ? '#866b4a' : l < .66 ? '#c4a882' : '#9b7f5c';
        c.fillRect(x, y, 1 + (R() < .2), 1 + (R() < .2));
      }
      // downward runnels: the surface is always pouring
      for (let i = 0; i < 70; i++) {
        let x = R() * 512, y = R() * 512; c.strokeStyle = bump ? 'rgba(40,40,40,.25)' : 'rgba(100,78,52,.25)'; c.lineWidth = .6 + R() * 1.2; c.beginPath(); c.moveTo(x, y);
        for (let j = 0; j < 8; j++) { x += (R() - .5) * 6; y += 6 + R() * 12; c.lineTo(x, y); } c.stroke();
      }
    };
    const map = K.tex(K.cv(512, 512, c => draw(c, false))), bump = K.tex(K.cv(512, 512, c => draw(c, true)), false);
    for (const t of [map, bump]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 12); }
    return { map, bump };
  }
  const noise3 = (x, y, z) => Math.sin(x * .31 + Math.sin(z * .17)) * Math.cos(y * .23 - x * .11) + .5 * Math.sin(z * .53 + y * .41 + x * .2) + .25 * Math.sin(x * 1.3 + y * 1.7 - z * 1.1);
  function lumpy(geo, amp) {
    const p = geo.attributes.position, n = geo.attributes.normal, w = new T.Vector3();
    geo.computeVertexNormals();
    for (let i = 0; i < p.count; i++) {
      w.fromBufferAttribute(p, i); const d = amp * (noise3(w.x * .8, w.y * .8, w.z * .8) * .8 + .5 * noise3(w.x * 2.6 + 17, w.y * 2.6, w.z * 2.6) + .35 * Math.sin(w.x * 2.1 + w.z * 1.7 + Math.sin(w.y * .3)));
      p.setXYZ(i, w.x + n.getX(i) * d, w.y + n.getY(i) * d, w.z + n.getZ(i) * d);
    }
    geo.computeVertexNormals(); return geo;
  }
  function sandman(S, root, base, face, reachAt) {
    const R = rng(909), g = new T.Group(), ry = Math.atan2(face[0], face[2]), SC_ = .86; g.position.set(...base); g.rotation.y = ry; g.scale.setScalar(SC_); root.add(g);
    const reach = v(reachAt).sub(v(base)).applyAxisAngle(v([0, 1, 0]), -ry).divideScalar(SC_).toArray();
    const tx = sandTexture(), mat = std('#d9c09a', 1, 0, { map: tx.map, bumpMap: tx.bump, bumpScale: .6 }), matDk = std('#6a5036', 1, 0, { map: tx.map, bumpMap: tx.bump, bumpScale: .9 });
    const parts = [];
    const add = (geo, m = mat) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); parts.push(o); return o; };
    // the storm column and the hips it narrows into
    const smooth = a => K.curve(a.map(([r, y]) => [r, y, 0])).getPoints(46).map(p => new T.Vector2(p.x, p.y));
    const col = smooth([[15, 0], [13, 3], [10.5, 8], [8.8, 14], [8, 20], [8.4, 25], [9.6, 29]]);
    add(lumpy(new T.LatheGeometry(col, 110), 1.3));
    // torso: broad chest leaning in, shoulders squared
    const tor = smooth([[9.6, 28], [10.2, 34], [11.8, 41], [13.4, 48], [13.6, 52], [11.5, 56], [6, 59], [3.8, 60.5]]);
    const torso = add(lumpy(new T.LatheGeometry(tor, 110), 1.1)); torso.scale.z = .72; torso.rotation.x = .16;
    // head: heavy brow, deep sockets, open jaw; neutral, carved out of sand
    const H = [0, 66.5, 5.4], hd = new T.Group(); hd.position.set(...H); hd.rotation.set(.12, -.3, 0); g.add(hd);
    const sk = new T.Mesh(lumpy(new T.SphereGeometry(5.2, 56, 40), .45), mat); sk.scale.set(.92, 1.12, .98); sk.castShadow = true; hd.add(sk);
    for (const [p, s, m] of [[[0, 1.4, 4.2], [3.9, 1.1, 1.6], mat], [[0, -.3, 4.9], [1, 2.1, 1.3], mat], [[0, -3.4, 3.6], [3.2, 1.9, 2.1], mat], [[0, -2.6, 4.5], [1.7, .55, .7], mat],
      [[-1.75, .25, 3.7], [1.1, .7, .9], matDk], [[1.75, .25, 3.7], [1.1, .7, .9], matDk], [[-3.6, -.6, 2.2], [1.4, 2.6, 2], mat], [[3.6, -.6, 2.2], [1.4, 2.6, 2], mat]]) {
      const o = new T.Mesh(ball, m); o.position.set(...p); o.scale.set(...s); hd.add(o);
    }
    add(lumpy(new T.CylinderGeometry(3.6, 4.6, 6, 20, 4), .4)).position.set(0, 60.5, 3.2);
    // arms: the near one reaches out to grab, the far one is a raised club of sand
    const sh = [[-12.5, 54, 2], [12.5, 54, 2]];
    const el = [-19.5, 62, 13.5], hand = reach;
    add(lumpy(taper([sh[0], el], 5.2, 3.6, 56, 36), .8)); add(new T.SphereGeometry(4, 18, 12)).position.set(...el);
    add(lumpy(taper([el, mix(el, hand, .5), hand], 3.6, 2.6, 56, 36), .7));
    const palm = new T.Group(); palm.position.set(...hand); palm.lookAt(v(hand).add(v(hand).sub(v(el)))); g.add(palm);
    const pm = new T.Mesh(lumpy(new T.SphereGeometry(3, 40, 30), .5), mat); pm.scale.set(1.25, .7, 1); palm.add(pm);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .38, d = i === 4 ? [-3.4, -1, 1.2] : [Math.sin(a) * 2.4, .6, 2.6 + Math.cos(a) * 1.6];
      const geo = taper([[Math.sin(a) * 1.5, 0, 1.6], mix([Math.sin(a) * 1.5, 0, 1.6], d, .5).map((x, j) => x + (j === 1 ? 1.2 : 0)), d], .75, .5, 10, 8);
      const f = new T.Mesh(geo, mat); f.castShadow = true; palm.add(f);
    }
    const el2 = [21, 65, -2], fist = [17.5, 78, 6];
    add(lumpy(taper([sh[1], el2], 5.2, 3.8, 56, 36), .8)); add(new T.SphereGeometry(4.2, 18, 12)).position.set(...el2);
    add(lumpy(taper([el2, fist], 3.8, 4.8, 56, 36), .75));
    add(lumpy(new T.SphereGeometry(5.6, 48, 36), 1)).position.set(...fist);
    for (const s of [-1, 1]) add(lumpy(new T.SphereGeometry(6.2, 48, 36), .9)).position.set(s * 11.8, 54.5, 1.5);
    g.updateMatrixWorld(true);

    // loose grains: sampled off the body, pouring from the arms, and the storm skirt
    const pos = [], col3 = [], pal = ['#e2c896', '#c9a874', '#a9875a', '#8a6a44', '#f0dcb0'].map(c => new T.Color(c));
    const grain = (x, y, z, l) => { pos.push(x, y, z); const c = pal[l == null ? (R() * pal.length) | 0 : l]; col3.push(c.r, c.g, c.b); };
    const tri = [new T.Vector3(), new T.Vector3(), new T.Vector3()], nrm = new T.Vector3(), gi = new T.Matrix4().copy(g.matrixWorld).invert();
    for (const o of [...parts, sk]) {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = geo.attributes.position, m = new T.Matrix4().multiplyMatrices(gi, o.matrixWorld);
      const areas = []; let tot = 0;
      for (let i = 0; i < p.count; i += 3) { for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(p, i + j).applyMatrix4(m); const a = nrm.subVectors(tri[1], tri[0]).cross(v([0, 0, 0]).subVectors(tri[2], tri[0])).length() / 2; tot += a; areas.push(tot); }
      const n = Math.min(26000, Math.round(tot * 4));
      for (let s = 0; s < n; s++) {
        const r = R() * tot; let lo = 0, hi = areas.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (areas[mid] < r) lo = mid + 1; else hi = mid; }
        for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(p, lo * 3 + j).applyMatrix4(m);
        let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
        const q = tri[0].clone().addScaledVector(v([0, 0, 0]).subVectors(tri[1], tri[0]), a).addScaledVector(v([0, 0, 0]).subVectors(tri[2], tri[0]), b);
        nrm.subVectors(tri[1], tri[0]).cross(v([0, 0, 0]).subVectors(tri[2], tri[0])).normalize();
        q.addScaledVector(nrm, R() * R() * 1.4); q.y -= R() * R() * 1.2;
        grain(q.x, q.y, q.z);
      }
    }
    // pours: sheets of sand running off the forearms, the jaw and the chest into the storm
    const pours = [[mix(el, hand, .5), 1.6], [el, 2.2], [mix(sh[0], el, .5), 2.4], [[0, 60, 9], 1.6], [el2, 2.2], [fist, 2.6], [[8, 44, 9], 1.8], [[-8, 46, 9], 1.6]];
    for (const [p0, w] of pours) for (let i = 0; i < 2600; i++) {
      const t = Math.pow(R(), .8), y = p0[1] - t * (p0[1] - 2), spread = w * (.35 + t * 1.8), a = R() * tau, r = Math.sqrt(R()) * spread;
      grain(p0[0] + Math.cos(a) * r + t * 3, y, p0[2] + Math.sin(a) * r * .5 + t * 2);
    }
    // the storm: banded spiral around the column
    const swirl = [], swCol = [];
    for (let i = 0; i < 24000; i++) {
      const y = Math.pow(R(), 1.7) * 36, band = (y * .55 + R() * 1.6), a = band + R() * tau * .5 + (i % 3) * tau / 3, r = 16 - y * .22 + R() * 6 * (1 - y / 40) + 2;
      swirl.push(Math.cos(a) * r, y, Math.sin(a) * r);
      const c = pal[(R() * pal.length) | 0]; swCol.push(c.r, c.g, c.b);
    }
    const pts = (arr, cols, size, op) => {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      const o = new T.Points(geo, new T.PointsMaterial({ size, vertexColors: true, map: K.dotTex, transparent: true, opacity: op, depthWrite: false, alphaTest: .05 }));
      o.frustumCulled = false; return o;
    };
    g.add(pts(pos, col3, .7, .95));
    const storm = pts(swirl, swCol, .7, .85); g.add(storm);
    // dust: soft haze through the storm and along the ground
    const dust = [];
    for (let i = 0; i < 380; i++) { const a = R() * tau, r = 6 + R() * 30, y = R() * R() * 44; dust.push(Math.cos(a) * r, y, Math.sin(a) * r * .9); }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dust, 3));
    const haze = new T.Points(dg, new T.PointsMaterial({ map: K.smokeTex, color: '#b39468', size: 16, transparent: true, opacity: .22, depthWrite: false })); haze.frustumCulled = false; g.add(haze);
    // the dune he stands in
    const k = kit(g);
    for (let i = 0; i < 46; i++) { const a = R() * tau, r = 10 + R() * 18; k.oval(i % 3 ? M.sand : M.sandDk, [Math.cos(a) * r, .1, Math.sin(a) * r], [4 + R() * 6, .7 + R() * 1.4, 4 + R() * 6], [0, R() * 3, 0]); }
    k.finish(true);
    const l = new T.PointLight('#e8dccb', 1.3, 90, 1.3); l.position.set(-26, 60, 40); g.add(l);
    S.up(t => { storm.rotation.y = -t * .12; haze.rotation.y = -t * .05; });
    return g;
  }

  // ------------------------------------------------------------------ the sky breaking
  // The sky shatters like glass: impact holes of white-violet light with radial and ring fractures between them,
  // loose panes of tinted sky, hairline crazing, and in the holes the dark shapes of everyone pushing through
  // from other universes (Rhino, Scorpion, Kraven, Black Cat among them).
  const silhouettes = (() => {
    const L = (c, w, pts) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
    const E = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, tau); c.fill(); };
    const P = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
    const at = (x0, y0, h, flip = 1) => ([x, y]) => [x0 + x * h * flip, y0 + y * h];
    return {
      person(c, x0, y0, h, R, flip = 1) {
        const p = at(x0, y0, h, flip), q = a => a.map(p), arm = R() < .5;
        E(c, ...p([0, -.93]), .062 * h, .072 * h);
        L(c, .19 * h, q([[0, -.8], [0, -.55]])); L(c, .15 * h, q([[0, -.6], [0, -.5]]));
        L(c, .075 * h, q([[-.1, -.79], [-.16 - R() * .05, -.62], arm ? [-.2, -.85] : [-.14, -.47]]));
        L(c, .075 * h, q([[.1, -.79], [.17, -.64], [.2 + R() * .06, -.5 - R() * .3]]));
        L(c, .1 * h, q([[-.05, -.5], [-.08 - R() * .04, -.26], [-.09, 0]])); L(c, .1 * h, q([[.05, -.5], [.09, -.27], [.12 + R() * .06, 0]]));
      },
      rhino(c, x0, y0, h, R, flip = 1) {       // hulking, hunched, a great horn off the snout
        const p = at(x0, y0, h, flip), q = a => a.map(p);
        L(c, .16 * h, q([[-.04, -.44], [-.16, -.23], [-.26, 0]])); L(c, .17 * h, q([[.04, -.44], [.13, -.24], [.11, 0]]));
        E(c, ...p([-.27, -.01]), .09 * h, .035 * h); E(c, ...p([.14, -.01]), .09 * h, .035 * h);
        c.beginPath(); c.ellipse(...p([0, -.6]), .23 * h, .26 * h, -.35 * flip, 0, tau); c.fill();
        E(c, ...p([-.06, -.78]), .21 * h, .13 * h, -.2 * flip);
        c.beginPath(); c.ellipse(...p([.2, -.79]), .11 * h, .085 * h, .15 * flip, 0, tau); c.fill();
        E(c, ...p([.29, -.76]), .07 * h, .05 * h);
        P(c, q([[.27, -.81], [.33, -.9], [.38, -1.02], [.37, -.9], [.35, -.8]]));      // the horn
        P(c, q([[.19, -.86], [.2, -.93], [.23, -.86]]));
        L(c, .13 * h, q([[.1, -.72], [.24, -.56], [.38, -.6]])); E(c, ...p([.39, -.6]), .07 * h, .06 * h);
        L(c, .13 * h, q([[-.12, -.7], [-.22, -.5], [-.14, -.38]])); E(c, ...p([-.14, -.37]), .065 * h, .06 * h);
      },
      scorpion(c, x0, y0, h, R, flip = 1) {     // crouched, the segmented tail arching over his head
        const p = at(x0, y0, h, flip), q = a => a.map(p);
        E(c, ...p([.06, -.8]), .06 * h, .07 * h);
        L(c, .17 * h, q([[.02, -.7], [-.04, -.46]]));
        L(c, .07 * h, q([[.07, -.68], [.2, -.6], [.3, -.66]])); L(c, .07 * h, q([[-.04, -.68], [.05, -.52], [.16, -.5]]));
        L(c, .1 * h, q([[-.04, -.46], [.12, -.3], [.06, 0]])); L(c, .1 * h, q([[-.06, -.46], [-.18, -.25], [-.24, 0]]));
        const tail = [[-.08, -.45], [-.3, -.5], [-.42, -.75], [-.36, -1.02], [-.14, -1.16], [.1, -1.12], [.22, -1.0]];
        const cv = new T.CatmullRomCurve3(tail.map(([x, y]) => new T.Vector3(x, y, 0)));
        for (let i = 0; i <= 22; i++) { const t = i / 22, pt = cv.getPoint(t); E(c, ...p([pt.x, pt.y]), (.065 - t * .03) * h, (.065 - t * .03) * h); }
        P(c, q([[.19, -1.03], [.33, -.98], [.22, -.95]]));                         // the stinger
      },
      kraven(c, x0, y0, h, R, flip = 1) {       // broad, wild-maned vest, long hair, a spear
        const p = at(x0, y0, h, flip), q = a => a.map(p);
        L(c, .025 * h, q([[-.36, -.05], [.34, -1.08]])); P(c, q([[.32, -1.05], [.37, -1.17], [.38, -1.04]]));
        E(c, ...p([0, -.92]), .065 * h, .075 * h);
        for (let i = -4; i <= 4; i++) P(c, q([[i * .022, -.98], [i * .04 + (R() - .5) * .04, -.9 + Math.abs(i) * .03], [i * .03, -.86]]));   // hair
        L(c, .22 * h, q([[0, -.78], [0, -.52]]));
        for (let i = 0; i < 14; i++) { const a = -pi * .95 + i * pi * .9 / 13, r = .17 + (i % 2) * .07; P(c, q([[Math.cos(a) * .13, -.8 + Math.sin(a) * .06], [Math.cos(a) * r, -.78 + Math.sin(a) * r * .5 + .04], [Math.cos(a + .1) * .13, -.78 + Math.sin(a + .1) * .06]])); }
        L(c, .09 * h, q([[-.14, -.78], [-.24, -.6], [-.3, -.4]])); L(c, .09 * h, q([[.14, -.78], [.26, -.74], [.3, -.86]]));
        L(c, .12 * h, q([[-.06, -.5], [-.16, -.26], [-.2, 0]])); L(c, .12 * h, q([[.06, -.5], [.15, -.26], [.2, 0]]));
      },
      blackcat(c, x0, y0, h, R, flip = 1) {     // slim, hip cocked, long pale hair flowing out to one side
        const p = at(x0, y0, h, flip), q = a => a.map(p);
        P(c, q([[-.05, -.99], [.06, -1.0], [.16, -.9], [.3, -.72], [.4, -.6], [.26, -.66], [.14, -.7], [.06, -.8]]));
        E(c, ...p([0, -.92]), .055 * h, .066 * h);
        L(c, .13 * h, q([[0, -.82], [.02, -.6]])); L(c, .15 * h, q([[.03, -.56], [.05, -.5]]));
        L(c, .055 * h, q([[-.08, -.8], [-.15, -.64], [-.06, -.52]])); L(c, .055 * h, q([[.09, -.8], [.18, -.92], [.24, -1.06]]));
        L(c, .075 * h, q([[.0, -.5], [-.07, -.25], [-.04, 0]])); L(c, .075 * h, q([[.07, -.5], [.12, -.24], [.17, -.02]]));
        L(c, .012 * h, q([[.24, -1.06], [.34, -1.0], [.45, -.86], [.5, -.62], [.46, -.4]]));   // whip
      },
    };
  })();
  // A tear in the sky: an irregular sliver of other-world light, the visitors standing in it at different depths.
  function tearTexture(R, W, H, axis, figs) {
    return K.tex(K.cv(W, H, c => {
      c.fillStyle = '#1a0838'; c.fillRect(0, 0, W, H);
      c.save(); c.translate(W / 2, H / 2); c.rotate(-axis); c.scale(1, .32);
      const g0 = c.createRadialGradient(0, 0, 4, 0, 0, Math.max(W, H) * .52);
      g0.addColorStop(0, '#ffffff'); g0.addColorStop(.2, '#fbf2ff'); g0.addColorStop(.42, '#dcb8f7'); g0.addColorStop(.66, '#8a48cf'); g0.addColorStop(.86, '#3c1478'); g0.addColorStop(1, '#1a0838');
      c.fillStyle = g0; c.fillRect(-W, -H * 4, W * 2, H * 8); c.restore();
      // streaming light and the faint skyline of somewhere else
      c.globalAlpha = .28;
      for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H, l = 20 + R() * 90, a = -axis + (R() - .5) * .25; c.strokeStyle = R() < .5 ? '#ffffff' : '#f0c8ff'; c.lineWidth = .5 + R() * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
      c.globalAlpha = .12; c.fillStyle = '#3a1263';
      for (let x = 0; x < W; x += 10 + R() * 26) { const hh = 10 + R() * H * .18; c.fillRect(x, H * .72 - hh, 8 + R() * 16, hh + H); }
      c.globalAlpha = 1;
      // far figures first: smaller, hazier, tinted by the light; near ones dark and crisp with a backlit rim
      figs.sort((a, b) => a[3] - b[3]);
      for (const [kind, x, y, h, flip] of figs) {
        const near = Math.min(1, h / (H * .5));
        c.globalAlpha = .35 + .6 * near;
        c.fillStyle = c.strokeStyle = near > .6 ? '#160b26' : '#4a2a6e';
        c.shadowColor = 'rgba(255,240,255,' + (.25 + .35 * near) + ')'; c.shadowBlur = 3 + 6 * near;
        silhouettes[kind](c, x, y, h, R, flip);
      }
      c.globalAlpha = 1; c.shadowBlur = 0;
      // the light spills back over them: the far ones dissolve into it
      c.save(); c.translate(W / 2, H / 2); c.rotate(-axis); c.scale(1, .32);
      const g1 = c.createRadialGradient(0, 0, 2, 0, 0, Math.max(W, H) * .3); g1.addColorStop(0, 'rgba(255,255,255,.55)'); g1.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g1; c.globalCompositeOperation = 'lighter'; c.fillRect(-W, -H * 4, W * 2, H * 8); c.restore();
    }));
  }
  function rift(S, look) {
    const R = rng(2021), g = new T.Group(); S.add(g);
    const Rd = 1900, fwd = v([look[0], 0, look[2]]).normalize(); fwd.y = Math.tan(.21); fwd.normalize();
    const right = fwd.clone().cross(v([0, 1, 0])).normalize(), upv = right.clone().cross(fwd).normalize();
    const at = (x, y) => fwd.clone().multiplyScalar(Rd).addScaledVector(right, x).addScaledVector(upv, y).setLength(Rd);
    const flat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
    // the tears: centre x, y, length, width, angle; the visitors as [kind, along (-.5..5), above-axis (in widths), height (in widths), flip]
    const tears = [
      [-130, 250, 760, 250, .28, [['rhino', -.12, -.3, 0.5, 1], ['person', .1, -.18, 0.36, -1], ['scorpion', -.33, -.22, 0.37, -1], ['person', .22, -.05, 0.23, 1], ['person', .3, -.02, 0.19, -1], ['person', -.02, -.05, 0.17, 1]]],
      [560, 140, 560, 190, -.42, [['kraven', -.06, -.34, 0.58, 1], ['person', .15, -.1, 0.33, -1], ['person', -.24, -.05, 0.27, 1], ['person', .26, -.02, 0.2, 1]]],
      [-720, 470, 430, 150, .75, [['blackcat', 0, -.34, 0.56, 1], ['person', .2, -.1, 0.31, -1], ['person', -.2, -.05, 0.23, 1]]],
      [1080, 440, 300, 90, 1.1, [['person', 0, -.25, 0.74, -1], ['person', .18, -.1, 0.39, 1]]],
      [-1250, 120, 260, 80, -.9, [['person', 0, -.25, 0.74, 1]]],
      [260, 640, 300, 85, -.15, [['person', -.1, -.25, 0.7, 1], ['person', .12, -.12, 0.43, -1]]],
    ];
    const segs = [], hair = [];
    const fine = (x, y, a, len, dep = 0) => { let px = x, py = y; for (let i = 0; i < 2 + (R() * 3 | 0); i++) { a += (R() - .5) * .8; const nx = px + Math.cos(a) * len * (.5 + R()), ny = py + Math.sin(a) * len * (.5 + R()); if (at(nx, ny).y < 60) return; hair.push(at(px, py), at(nx, ny)); if (R() < .28 && dep < 2) fine(nx, ny, a + (R() - .5) * 2, len * .6, dep + 1); px = nx; py = ny; } };
    // a fissure: a jagged run that holds its heading, thins out, and throws off branches and crazing
    const fissure = (x, y, a, len, w, dep = 0) => {
      // glass breaks in straight runs with sharp elbows, not in wandering bolts
      let d = 0, ang = a;
      while (d < len) {
        if (R() < .35) ang = a + (R() - .5) * 1.1;
        const st = 45 + R() * 90, nx = x + Math.cos(ang) * st, ny = y + Math.sin(ang) * st;
        if (at(nx, ny).y < 70) return;
        const ww = w * (1 - d / len * .8); segs.push([x, y, nx, ny, ww]);
        if (R() < .22 && dep < 2) fissure(nx, ny, ang + (R() < .5 ? 1 : -1) * (.6 + R() * .6), len * (.25 + R() * .3), ww * .55, dep + 1);
        if (R() < .3) fine(nx, ny, ang + (R() < .5 ? 1.2 : -1.2), 14 + R() * 20);
        x = nx; y = ny; d += st;
      }
    };
    const glowPts = [];
    for (const [cx, cy, len, wid, ang, figs] of tears) {
      const ca = Math.cos(ang), sa = Math.sin(ang), P = (s, t) => [cx + ca * s - sa * t, cy + sa * s + ca * t];
      // outline: two ragged edges meeting in sharp tips
      const n = 13, top = [], bot = [];
      for (let i = 0; i <= n; i++) {
        const s = (i / n - .5) * len, k = Math.pow(Math.max(0, 1 - (2 * s / len) ** 2), .75), jag = () => (R() < .18 ? .45 + R() * .2 : .75 + R() * .4);
        top.push(P(s + (R() - .5) * len / n * .3, wid / 2 * k * jag() + (R() - .5) * 6)); bot.push(P(s + (R() - .5) * len / n * .3, -wid / 2 * k * jag() + (R() - .5) * 6));
      }
      const ring = [...top, ...bot.slice(1, -1).reverse()];
      const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const W = 1024, H = Math.max(256, Math.min(1024, Math.round(1024 * (y1 - y0) / (x1 - x0)))), px = ([x, y]) => [(x - x0) / (x1 - x0) * W, (1 - (y - y0) / (y1 - y0)) * H];
      const sh = new T.Shape(); ring.forEach((p, i) => sh[i ? 'lineTo' : 'moveTo'](p[0] - cx, p[1] - cy));
      const cast = figs.map(([kind, s, t, hgt, flip]) => { const [fx, fy] = px(P(s * len, t * wid)); return [kind, fx, fy, hgt * wid / (y1 - y0) * H, flip]; });
      const geo = new T.ShapeGeometry(sh), p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + cx - x0) / (x1 - x0), (p.getY(i) + cy - y0) / (y1 - y0));
      const map = tearTexture(R, W, H, ang, cast); map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
      const c = at(cx, cy), hole = new T.Mesh(geo, new T.MeshBasicMaterial({ map, fog: false, depthWrite: false, side: T.DoubleSide, transparent: true }));
      hole.position.copy(c); hole.lookAt(0, 0, 0); hole.renderOrder = -890; g.add(hole); hole.updateMatrixWorld(true);
      // the plane is tangent at its centre; bend it onto the sky sphere so the edges meet the fissures
      for (let i = 0; i < p.count; i++) { const q = at(p.getX(i) + cx, p.getY(i) + cy); hole.worldToLocal(q); p.setXYZ(i, q.x, q.y, q.z); }
      // rim: a hot edge, broken in places
      for (const edge of [top, bot]) for (let i = 1; i < edge.length; i++) if (R() < .85) segs.push([...edge[i - 1], ...edge[i], .7 + R() * .8]);
      // fissures run on from both tips and spall off the long edges
      fissure(...P(len / 2, 0), ang + (R() - .5) * .3, len * (.7 + R() * .6), 2.6 + wid / 120);
      fissure(...P(-len / 2, 0), ang + pi + (R() - .5) * .3, len * (.7 + R() * .6), 2.6 + wid / 120);
      for (let i = 0; i < 5; i++) { const s = (R() - .5) * len * .7, side = R() < .5 ? 1 : -1, t = side * wid / 2 * .8; fissure(...P(s, t), ang + side * (pi / 2 + (R() - .5) * .9), wid * (.8 + R() * 1.6), 1.2 + wid / 260); }
      glowPts.push([c, len]);
    }
    const ribbon = (scale, mat) => {
      const pos = [], idx = [];
      segs.forEach(([x0, y0, x1, y1, w]) => {
        const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, px = -dy / l * w * scale, py = dx / l * w * scale, o = pos.length / 3;
        for (const p of [at(x0 - px, y0 - py), at(x0 + px, y0 + py), at(x1 + px * .85, y1 + py * .85), at(x1 - px * .85, y1 - py * .85)]) pos.push(p.x, p.y, p.z);
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
      const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -900; g.add(m); return m;
    };
    const outer = ribbon(3, flat('#7426c9', .2)), mid = ribbon(1.1, flat('#d65cff', .75)); ribbon(.34, flat('#fff6ff', 1));
    const hl = new T.LineSegments(new T.BufferGeometry().setFromPoints(hair), new T.LineBasicMaterial({ color: '#c58cff', transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    hl.renderOrder = -898; hl.frustumCulled = false; g.add(hl);
    const glows = glowPts.map(([c, len], i) => { const s = K.glow(S, '#a24cff', len * 1.5, c.x, c.y, c.z, .22); s.renderOrder = -895; return s; });
    const centre = at(0, 260), big = K.glow(S, '#4a1a96', 2600, centre.x, centre.y, centre.z, .07); big.renderOrder = -899;
    S.up(t => { outer.material.opacity = .17 + .06 * Math.sin(t * 1.7); mid.material.opacity = .62 + .14 * Math.sin(t * 2.9 + 1); glows.forEach((s, i) => { s.material.opacity = .19 + .06 * Math.sin(t * 1.3 + i); }); });
    S.label('The sky breaks open', centre.x * .55, centre.y * .62, centre.z * .55);
    return centre;
  }

  // ------------------------------------------------------------------ the island works yard and the harbour
  function yard(S, D, root) {
    const isl = K.libertyIsland, lot = new T.Group(); lot.position.y = isl ? isl.GY : 0; S.add(lot);
    const k = kit(lot), R = rng(41), lampPts = [];
    const ok = (x, z) => isl ? isl.clear(x, z, 4.5) : inLand(D, x, z) && inLand(D, x + 5, z) && inLand(D, x - 5, z) && inLand(D, x, z + 5) && inLand(D, x, z - 5);
    let placed = 0;
    for (let i = 0; i < 400 && placed < 22; i++) {
      const a = R() * tau, r = 68 + R() * 40, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!ok(x, z) || (S._ix && S._ix.inside(x, z))) continue;
      const ry = a + pi / 2 + (R() - .5) * .3, t = placed % 5;
      if (t < 2) { k.box([M.box2, M.box3, M.box][placed % 3], [x, 1.3, z], [6.06, 2.6, 2.44], [0, ry, 0]); if (R() < .4) k.box(M.box, [x, 3.9, z], [6.06, 2.6, 2.44], [0, ry + .05, 0]); }
      else if (t === 2) { k.box(M.cabin, [x, 1.45, z], [7.2, 2.7, 3], [0, ry, 0]); k.box(M.lamp, [x + Math.sin(ry) * 1.52, 1.7, z + Math.cos(ry) * 1.52], [1.1, .8, .04], [0, ry, 0]); }
      else if (t === 3) { for (let j = 0; j < 5; j++) k.box(j % 2 ? M.plank : M.tube, [x + (R() - .5) * 4, .35 + j * .12, z + (R() - .5) * 4], [3.2, .5 + R() * .5, 1.1], [0, ry + R(), 0]); }
      else { k.span(M.tube, [x, 0, z], [x, 8.5, z], .14); k.box(M.dark, [x, .5, z], [1.6, 1, 1.1], [0, ry, 0]); k.box(M.lamp, [x, 8.6, z], [1.2, .5, .2], [0, a + pi / 2, 0]); lampPts.push([x, 8.8, z]); }
      placed++;
    }
    k.finish(true);
    blooms(lot, lampPts, '#ffe0aa', 12, .85);
  }

  // ------------------------------------------------------------------ staging
  // Cameras, in statue-local metres. WIDE is home: the film's wide from the water off the torch shoulder.
  // CAM / AIM is the pushed-in beat on the fight round the head, which the planned loop moves to and back.
  const WIDE = [-128, 66, 138], WIDE_AIM = [0, 62, 0];
  const CAM = [-27.5, 86, 35.5], AIM = [.5, 90.5, 7.5];
  async function cast(S, root) {   // async: it lets frames through between its figures (SC._h.pause)
    const k = kit(root), R = rng(77);
    const f = v(AIM).sub(v(CAM)).normalize(), rt = f.clone().cross(v([0, 1, 0])).normalize(), up = rt.clone().cross(f);
    const scr = (u, w, d) => v(AIM).addScaledVector(rt, u).addScaledVector(up, w).addScaledVector(f, d).toArray();
    const toCam = p => v(CAM).sub(v(p)).setY(0).normalize();

    await SC._h.pause();
    // The deck where the box is opened: the setback at the top of the third tier, tablet side.
    for (let x = 1.2; x < 9.6; x += 1.4) k.box(M.plank, [x + .7, 87.04, 7.3], [1.36, .07, 2.9]);
    k.span(M.toe, [1.2, 87.2, 8.75], [9.6, 87.2, 8.75], .04, .18); k.span(M.tube, [1.2, 88.1, 8.75], [9.6, 88.1, 8.75], .06);
    const BOX = [4.1, 87.45, 7.3];
    boxBlast(S, root, k, BOX, R);
    await SC._h.pause();
    // MJ and Ned, thrown back from it.
    const mj = chFig(S, 'civilian', { pose: 'fall', outfit: 'mj', phase: .3 }); aim(mj.h, v([0, 0, 0]), v([0, 1, 0]), [7.4, 87.4, 7.6], v([.35, 1, .1]), v(BOX).sub(v([7.4, 87, 7.6]))); root.add(mj.h);
    const ned = chFig(S, 'civilian', { pose: 'crouch', outfit: 'student' }); aim(ned.h, v([0, 0, 0]), v([0, 1, 0]), [1.9, 87.08, 7.9], v([0, 1, 0]), v([1, 0, -.3])); root.add(ned.h);

    await SC._h.pause();
    // Doctor Strange on the torch, holding the cracks back with his shields.
    const st = chFig(S, 'strange', { pose: 'cast', phase: .1 }); aim(st.h, v([0, 0, 0]), v([0, 1, 0]), [-4.5, 104.78, 2.85], v([0, 1, 0]), v([-.2, 0, 1])); root.add(st.h);
    const shim = { add: o => root.add(o), up: S.up };
    for (const [p, r, rx, ry, sp] of [[[-4.6, 110.5, 6.4], 3.4, -1.05, .15, .35], [[-9.2, 113.5, 4.2], 2.3, -1.25, -.5, -.5], [[-.4, 114, 3.6], 2.1, -1.2, .55, .45]]) {
      const m = K.spell(shim, ...p, r, { col: '#ffa43a', rx, ry, spin: sp }); m.material.opacity = .95;
    }
    lightAt(root, [-4.5, 109, 6], '#ffa64a', 4, 30);

    await SC._h.pause();
    // The Green Goblin, banking in on the glider having just thrown the bomb.
    const GOB = scr(-14, 7, -9);
    const gob = goblin(S, root, GOB, v([0, 1, 0]).addScaledVector(rt, .22), v(BOX).sub(v(GOB)).setY(0).normalize().add(toCam(GOB).multiplyScalar(.5)));
    pumpkin(root, add3(gob.hand.toArray(), [.5, -.2, .6]), .14);
    blooms(root, [add3(gob.hand.toArray(), [.5, -.2, .6])], '#ffb347', 1.4, .9);
    for (const p of [[-.3, -.6, .3], [-.2, -.75, .45]]) pumpkin(gob.h, p, .12);

    await SC._h.pause();
    // Peter One (the integrated suit) swinging hard after the Goblin off the torch arm.
    const P1 = scr(-7.5, 1.5, -12);
    spiderMan(S, root, k, 'spiderman-integrated', P1, [-5.3, 101.5, 1.6], v(GOB).sub(v(P1)).add(toCam(P1).multiplyScalar(2)), { phase: .35 });
    await SC._h.pause();
    // Peter Three (TASM 2) arcing in from the crown toward MJ and Ned.
    const P3 = scr(7, 7.5, -6);
    spiderMan(S, root, k, 'spiderman-tasm', P3, [5.2, 96, 1.5], v(BOX).sub(v(P3)).add(toCam(P3).multiplyScalar(1.5)), { phase: .1, second: [5.2, 99.2, 5.8] });
    await SC._h.pause();
    // Peter Two (Raimi) swinging clear of Sandman's grab.
    const P2 = scr(13, -9.5, -6);
    spiderMan(S, root, k, 'spiderman-raimi', P2, [9.6, 86.5, 8.8], v([-1, .2, .8]).add(toCam(P2)), { phase: .55 });

    await SC._h.pause();
    // The Lizard on the scaffold below the deck, climbing for it.
    const lf = toCam([6.3, 82, 8.3]).add(v([.3, 0, .6])); lizard(root, [6.3, 82.2, 8.35], Math.atan2(lf.x, lf.z));

    await SC._h.pause();
    // Electro high off the tablet side, lightning everywhere.
    const EL = [16.6, 90.4, 14.6], el = electro(S, root, k, EL, toCam(EL).add(v([-1, 0, 0])), R);
    const bolts = [];
    for (const b of [[9.6, 87, 8.8], [9.6, 96, 5.8], [14, 66, 14], add3(P3, [1, 1, 0]), [24, 100, 6], [22, 80, 22]]) bolt(bolts, R, el.chest.toArray(), b, 9, 1.6, .08);
    await SC._h.pause();
    // his crown: a star of bolts round the head, the old mask drawn in lightning
    for (let i = 0; i < 7; i++) { const a = -pi / 2 + (i - 3) * .42, d = v([Math.cos(a) * .9, -Math.sin(a), 0]).applyQuaternion(new T.Quaternion().setFromUnitVectors(v([0, 0, 1]), toCam(EL))); bolt(bolts, R, add3(el.head.toArray(), d.clone().multiplyScalar(.15).toArray()), add3(el.head.toArray(), d.multiplyScalar(.9 + (i % 2) * .5).toArray()), 3, .12, .035); }
    for (let i = 0; i < 16; i++) { const a = R() * tau, b = R() * pi; bolt(bolts, R, el.chest.toArray(), add3(el.chest.toArray(), [Math.cos(a) * Math.sin(b) * 1.6, Math.cos(b) * 1.8, Math.sin(a) * Math.sin(b) * 1.6]), 4, .25, .03); }
    for (const hnd of el.hands) for (let i = 0; i < 5; i++) bolt(bolts, R, hnd.toArray(), add3(hnd.toArray(), [(R() - .5) * 3, (R() - .5) * 3, (R() - .5) * 3]), 4, .3, .03);
    for (const [a, b, w] of bolts) { k.span(M.bolt, a, b, w); if (w > .05) k.span(M.boltHot, a, b, w * .35); }
    const elL = lightAt(root, el.chest.toArray(), '#ffd23e', 6, 60);
    const eg = blooms(root, [el.chest.toArray()], '#ffd84a', 14, .75);
    blooms(root, [el.head.toArray()], '#fff3a0', 3.2, .9);

    await SC._h.pause();
    // Doctor Octopus hoisted on the frame, two arms locked on the scaffold, two going for Electro.
    const OC = [12.4, 84.6, 11.4], toEl = el.chest.clone().sub(v(OC)).normalize();
    octopus(S, root, k, OC, toEl.clone().setY(0).add(toCam(OC)), [[9.6, 88, 8.8], [9.6, 80.5, 8.8], v(OC).addScaledVector(toEl, el.chest.clone().distanceTo(v(OC)) - 1.4).add(v([0, -.6, .5])).toArray(), v(OC).addScaledVector(toEl, el.chest.clone().distanceTo(v(OC)) - 1.6).add(v([.4, .6, -.6])).toArray()]);

    await SC._h.pause();
    // Sandman, out of the storm on the tablet side of the fort, reaching for Peter Two.
    sandman(S, root, [37, 7, -2], v(P2).sub(v([37, 7, -2])).setY(0).normalize().toArray(), add3(P2, [3, -3.4, -1.5]));

    k.finish(false);
    await SC._h.pause();
    // A cool rim from the rift behind and a warm bounce from the blast pick everyone out of the night.
    const rim = new T.DirectionalLight('#b98cff', .9); rim.position.set(...toWorld(v(AIM).sub(v(CAM)).setY(-10).multiplyScalar(3).add(v(AIM)).toArray())); rim.target.position.set(...toWorld(AIM)); S.add(rim, rim.target);
    S.up(t => { const fl = .78 + .22 * Math.sin(t * 23) * Math.sin(t * 7.3); M.bolt.emissiveIntensity = 2.8 * fl; elL.intensity = 6 * fl; eg.material.opacity = .75 * fl; });
  }

  // Planned loop: the engine swings the azimuth; on top of that the camera holds the wide, pushes in on the
  // fight round the head (as the film cuts in), holds, and pulls back. Any pointer input hands control back.
  // ?beat=0..1 pins the push for review renders.
  function loop(S, home, closeT, dist, el) {
    const homeT = v(home);
    const q = new URLSearchParams(location.search).get('beat'), pin = q == null ? null : +q;
    const pt = v(closeT), saved = { p: new T.Vector3(), q: new T.Quaternion() }, mine = new T.Vector3(), ss = T.MathUtils.smoothstep;
    let cam = null, live = !matchMedia('(prefers-reduced-motion: reduce)').matches || pin != null, held = false, k = 0;
    addEventListener('pointerdown', () => { if (pin == null) live = false; }, { passive: true });
    S.up(t => {
      if (cam && held && cam.position.equals(mine)) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); } held = false;   // unless something else moved it since
      const u = (t % 76) / 76; k = pin ?? ss(u, .28, .4) * (1 - ss(u, .74, .86));
    });
    const prev = S.cull;
    S.cull = c => {
      cam = c;
      if (live && k > 0) {
        saved.p.copy(c.position); saved.q.copy(c.quaternion); held = true;
        const dir = c.position.clone().sub(homeT).setY(0).normalize().multiplyScalar(Math.cos(el)).setY(Math.sin(el));
        const e = k * k * (3 - 2 * k), near = pt.clone().addScaledVector(dir, dist);
        c.position.lerp(near, e); c.lookAt(homeT.clone().lerp(pt, e)); c.updateMatrixWorld(); mine.copy(c.position);
      }
      prev?.(c);
    };
  }

  SC.liberty.build = async function (S, D) {
    const B = await SC._h.baseA(S, D, 'libertyNWH', { shadow: 190, at: [0, 50, 0], cut: [[0, 0, 320]], lit: 2.4, land: { water: '#0e1c30', park: '#22332f' } });
    S.scene.fog.far = 6400;
    const root = new T.Group(); root.rotation.y = RY; root.scale.setScalar(FIT.s); root.position.y = FIT.y; S.add(root);
    await SC._h.pause();
    // In 2024 the refit has stripped the patina: the statue stands in bare, new copper.
    await SC._h.pause();
    const statue = L.liberty(S, 0, 0, 1, { ry: RY, copper: true, year: 2024, season: 'fall', night: true });
    statue.traverse(o => { if (o.isSprite) o.material.opacity = .6; });
    await SC._h.pause();
    refit(S, root);
    await SC._h.pause();
    shield(S, root);
    await SC._h.pause();
    await cast(S, root);
    await SC._h.pause();
    yard(S, D, root);

    const camP = toWorld(CAM), camT = toWorld(AIM);
    rift(S, v(camT).sub(v(camP)).toArray());
    await SC._h.pause();
    // Moon behind the crown and a soft fill from the camera side.
    const fill = new T.DirectionalLight('#aab4e6', .55); fill.position.set(-150, 120, 320); fill.target.position.set(0, 60, 0); S.add(fill, fill.target);
    const upl = new T.DirectionalLight('#ffd9a8', .5); upl.position.set(...toWorld([-30, -20, 80])); upl.target.position.set(0, 70, 0); S.add(upl, upl.target);
    const moonDir = v(P.libertyNWH.sky.sun).normalize();
    const moon = K.glow(S, '#dfe6ff', 520, moonDir.x * 3600, moonDir.y * 3600, moonDir.z * 3600, .55); moon.renderOrder = -950;
    await SC._h.pause();
    // One World Trade's spire and beacon across the water.
    const w = K.ll(D, 40.71274, -74.01338), lot = B.lots.filter(l => Math.hypot(l.x - w[0], l.z - w[1]) < 150).sort((a, b) => b.h - a.h)[0];
    if (lot) { const sp = K.cyl(.9, 3, 113, std('#9cacc4', .4, .5), 8); sp.position.set(lot.x, lot.h + 56, lot.z); S.add(sp); K.glow(S, '#ff452c', 60, lot.x, lot.h + 114, lot.z, .9); S.label('Lower Manhattan', lot.x, lot.h + 130, lot.z); }
    S.label('Statue of Liberty, mid-refit', ...toWorld([4, 122, 0]));
    S.cam = cam(toWorld(WIDE), toWorld(WIDE_AIM), 42); S.camPlanned = true; S.swing = .5;
    if (K.still) {
      // One frame (the cast is already held on the instant the box goes): off the torch shoulder at the height of the
      // deck, close in under the fight round the head, looking up past it into the broken sky.
      S.still = 2; S.maxPolar = pi * .72; S.swing = 0;
      S.cam = cam(toWorld([-19.5, 83.2, 28.5]), toWorld([-.6, 93, 6]), 58); S.orbit = { az: [-.45, .45], dist: [.6, 2.2], polar: [.95, pi * .68] };
      return;
    }
    loop(S, toWorld(WIDE_AIM), toWorld(AIM), v(CAM).distanceTo(v(AIM)) * FIT.s, Math.asin((CAM[1] - AIM[1]) / v(CAM).distanceTo(v(AIM))));
  };
})();
