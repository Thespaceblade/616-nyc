// 616 NYC | Liberty Island, 2024. The refit scaffold at night, frozen as the sky breaks open.
// Metres. Statue-local axes: +z is the way the statue faces, -x is the torch arm.
(() => {
  'use strict';
  const { T, std, emis, rng } = K;
  const { base, cam, P, inLand } = SC._h;
  const pi = Math.PI, tau = pi * 2;
  const RY = .575;                       // the statue faces south-east, down the harbour
  const v = p => new T.Vector3(...p);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const toWorld = p => v(p).applyAxisAngle(v([0, 1, 0]), RY).toArray();
  const toLocal = p => v(p).applyAxisAngle(v([0, 1, 0]), -RY).toArray();

  P.libertyNWH = {
    sky: { top: '#080616', mid: '#33214d', bot: '#0d0a15', stars: 1, sun: [.1, .5, -.86], sunCol: '#dfe4ff', fog: '#241b3a', near: 500, far: 6400 },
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
    copper: std('#c98250', .3, .85), copperHi: std('#e9a36a', .25, .9), copperLo: std('#9c5d38', .4, .8),
    line: emis('#e9edf5', 1.3), bolt: emis('#ffb800', 2.6), boltHot: emis('#ffe98a', 4),
    sand: std('#b9986a', .97), sandDk: std('#8f7450', .97),
    fig: [std('#3b3f4a', .6, .1), std('#55505a', .6, .1), std('#2f3a44', .6, .1)], figHead: std('#6b6770', .6),
    box: std('#6b727c', .6, .3), box2: std('#8a3b30', .65, .25), box3: std('#2d5a6e', .65, .25), cabin: std('#d8d5cc', .7),
    glyph: emis('#ffa42b', 5),
  };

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
            if (R() < .3) k.span(M.tube, p(i, y), p(i + .6 + R() * .5, y - .6 - R() * 2.2, -.4 - R() * 2), .1);
            if (R() < .16) k.span(M.plank, p(i + .1, y - .3 - R(), -.5), p(i + .9, y - 1.2 - R() * 2, -1 - R() * 2), .05, .9);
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
      if (y < 85) { k.box(M.plank, [-a, y + 2.5, -20.6], [1.4, .06, 1.3]); }
    }
    for (const x of [-4.4, 4.4]) for (const z of [-20, -21.3]) k.span(M.tube, [x, 7, z], [x, 88, z], .11);
    for (let y = 7; y < 88; y += 2.5) { k.span(M.tube, [-4.4, y, -21.3], [4.4, y, -21.3], .07); k.span(M.dark, [4.4, y, -20], [4.4, y, -19], .07); }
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
    // Fort Wood: coping lights on the star points, parapet rail.
    const corner = j => { const r = j % 2 ? 46 : 62; return [r * Math.cos(j * pi / 11), -r * Math.sin(j * pi / 11)]; };
    for (let j = 0; j < 22; j++) {
      const a = corner(j), b = corner(j + 1);
      k.span(M.dark, [a[0], 8.1, a[1]], [b[0], 8.1, b[1]], .07);
      for (let i = 0; i < 5; i++) { const q = mix([a[0], 7, a[1]], [b[0], 7, b[1]], i / 5); k.span(M.dark, q, add3(q, [0, 1.1, 0]), .07); }
      if (j % 2 === 0) { const q = [a[0] * .95, 7.5, a[1] * .95]; k.box(M.dark, q, [.9, .7, .9]); k.box(M.lamp, add3(q, [0, .4, 0]), [.7, .12, .7]); lampPts.push(add3(q, [0, 1, 0])); }
    }
    k.finish(true);
    blooms(root, lampPts, '#ffd9a0', 7.5, .8); blooms(root, redPts, '#ff3a22', 9, .9);
    // Real light on the work: a few pools on the statue and base.
    for (const [p, c, i, d] of [[[-22, 72, 18], '#ffe2b8', 2.2, 70], [[-14, 98, 12], '#ffe6c4', 1.6, 45], [[-30, 30, 30], '#ffd6a0', 1.3, 60], [[24, 30, 26], '#ffd6a0', 1, 55], [[-10, 114, 9], '#ffe6c4', 1.2, 32]]) {
      const l = new T.PointLight(c, i, d, 1.5); l.position.set(...p); root.add(l);
    }
    return { mount: mc };
  }

  // ------------------------------------------------------------------ the fallen shield
  function shield(S, root) {
    const C0 = [-9.5, 10.6, 31.5], Rd = 7.6, sh = new T.Group();
    sh.position.set(...C0); sh.rotation.set(-pi / 2 + .5, 0, .2, 'YXZ'); sh.rotation.y = -.35; root.add(sh);
    const rise = r => 1.15 * (1 - r * r / (Rd * Rd));
    const ring = (a, b, m) => {
      const geo = new T.RingGeometry(a, b, 96, 4), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, rise(Math.hypot(pos.getX(i), pos.getY(i))));
      geo.computeVertexNormals(); const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; sh.add(o);
    };
    ring(0, 2.9, M.copperLo); ring(2.9, 4.5, M.copper); ring(4.5, 6.1, M.copperHi); ring(6.1, Rd, M.copper);
    for (const b of [2.9, 4.5, 6.1, Rd]) { const t = new T.Mesh(new T.TorusGeometry(b, b > 7 ? .16 : .05, 8, 96), M.copperHi); t.position.z = rise(b); sh.add(t); }
    const back = new T.Mesh(new T.CylinderGeometry(Rd, Rd - .15, .3, 96), M.copperLo); back.rotation.x = pi / 2; back.position.z = -.16; back.castShadow = true; sh.add(back);
    const star = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = pi * i / 5, r = i % 2 ? 1.1 : 2.85; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    const sm = new T.Mesh(new T.ExtrudeGeometry(star, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }), M.copperHi); sm.position.z = 1.0; sh.add(sm);
    // Back-face mounting frame, visible at the lifted edge, and the wreck it lies on.
    const k = kit(sh), R = rng(152);
    for (let i = 0; i < 8; i++) { const a = i * tau / 8; k.span(M.dark, [1.2 * Math.cos(a), 1.2 * Math.sin(a), -.5], [6.8 * Math.cos(a), 6.8 * Math.sin(a), -.5], .28, .4); }
    k.finish(true);
    const w = kit(root);
    for (let i = 0; i < 150; i++) {
      const a = R() * tau, r = 2 + R() * 11, x = C0[0] + Math.cos(a) * r, z = C0[2] + Math.sin(a) * r * .8 - 1;
      const y = 7.1 + R() * Math.max(.3, 3.6 - r * .25), len = 1 + R() * 4.5, d = [R() - .5, (R() - .5) * .5, R() - .5];
      const b = [x + d[0] * len, Math.max(7.05, y + d[1] * len), z + d[2] * len];
      if (i % 4 === 0) w.span(M.plank, [x, y, z], b, .05, .28); else w.span(i % 3 ? M.tube : M.dark, [x, y, z], b, .1);
    }
    for (let i = 0; i < 14; i++) w.box(M.net, [C0[0] - 8 + R() * 16, 7.2 + R() * 1.5, C0[2] - 6 + R() * 10], [2.5, .03, 2 + R() * 2], [R() * .6 - .3, R() * pi, R() * .6 - .3]);
    w.finish(true);
    const l = new T.PointLight('#ffd9b0', 1.5, 46, 1.4); l.position.set(C0[0] - 5, 22, C0[2] + 9); root.add(l);
    S.labelObj('The fallen shield', sh, 6);
    return C0;
  }

  // ------------------------------------------------------------------ figures: plain, unbranded performers, 1.8 m
  // origin = pelvis. hands and feet are offsets from shoulder / hip.
  function figure(root, at, ry, o = {}) {
    const g = new T.Group(); g.position.set(...at); g.rotation.y = ry; root.add(g);
    const k = kit(g), m = o.mat || M.fig[0];
    const sp = v(o.spine || [0, 1, 0]).normalize(), P0 = [0, 0, 0], at_ = d => sp.clone().multiplyScalar(d).toArray();
    const chest = at_(.42), neck = at_(.6), head = at_(.76);
    k.oval(m, at_(.02), [.165, .15, .12]); k.limb(m, at_(.05), at_(.5), .15); k.oval(m, chest, [.2, .2, .125]);
    k.limb(m, at_(.52), at_(.66), .06); k.oval(M.figHead, head, [.1, .125, .11]);
    const out = {};
    for (const s of [-1, 1]) {
      const sh = add3(at_(.5), [s * .2, 0, 0]), h = v(s < 0 ? (o.hl || [-.1, -.6, .05]) : (o.hr || [.1, -.6, .05]));
      const hand = add3(sh, h.clone().setLength(Math.min(h.length(), .62)).toArray());
      const el = add3(mix(sh, hand, .5), [s * .06, -.04, -.1 * (1 - h.length() / .7)]);
      k.limb(m, sh, el, .055); k.limb(m, el, hand, .046); k.oval(m, hand, [.05, .06, .05]); k.oval(m, sh, [.075, .07, .075]);
      const hip = [s * .095, -.03, 0], f = v(s < 0 ? (o.fl || [-.02, -.9, 0]) : (o.fr || [.02, -.9, 0]));
      const foot = add3(hip, f.clone().setLength(Math.min(f.length(), .9)).toArray());
      const kn = add3(mix(hip, foot, .5), [0, 0, .2 * (1 - f.length() / .92) + .03]);
      k.limb(m, hip, kn, .082); k.limb(m, kn, foot, .062); k.box(m, add3(foot, [0, -.02, .07]), [.09, .07, .24]);
      out[s < 0 ? 'hl' : 'hr'] = add3(at, v(hand).applyAxisAngle(v([0, 1, 0]), ry).toArray());
    }
    k.finish(true); out.g = g; return out;
  }
  // A swinger: the reaching arm lies along the line to its anchor.
  function swinger(S, root, k, at, anchor, i, lean) {
    const d = v(anchor).sub(v(at)), ry = Math.atan2(d.x, d.z) + (i % 2 ? .5 : -.4);
    const aim = v(anchor).sub(v(add3(at, [0, .5, 0]))).applyAxisAngle(v([0, 1, 0]), -ry).setLength(.6).toArray();
    const poses = [
      { hl: aim, hr: [.3, -.25, -.4], fl: [-.1, -.55, .55], fr: [.12, -.8, -.35] },
      { hr: aim, hl: [-.42, .1, -.3], fl: [-.15, -.5, .5], fr: [.15, -.45, .6] },
      { hl: aim, hr: [.45, -.1, .3], fl: [-.2, -.75, -.4], fr: [.1, -.5, .65] },
    ];
    const f = figure(root, at, ry, { ...poses[i], spine: lean, mat: M.fig[i] });
    const hand = f[i === 1 ? 'hr' : 'hl'];
    k.span(M.line, hand, anchor, .05);
    const rim = new T.PointLight('#cfd8ff', 1.1, 9, 1.6); rim.position.set(at[0] - 1.5, at[1] + 1, at[2] + 2.5); root.add(rim);
    return f;
  }

  function cast(S, root, shieldAt) {
    const k = kit(root), R = rng(77);
    // Three on lines around the head and torch arm, in the gap the shield tore.
    const A = [
      [[-15.5, 93, 10.5], [-4.5, 108.2, 1.4], [.25, 1, .15]],     // from the torch
      [[-3.5, 83.5, 12.5], [.6, 96.6, .9], [-.2, 1, .35]],        // from the crown
      [[-17, 73, 13], [-9.6, 87, 8.8], [.3, 1, -.1]],             // from the scaffold corner
    ];
    A.forEach(([at, anchor, lean], i) => swinger(S, root, k, at, anchor, i, lean));
    // Spare lines already strung between crown, torch and frame.
    for (const [a, b] of [[[-4.5, 105, 1.6], [.2, 96.8, .8]], [[-9.6, 99, 5.8], [-2.3, 95.2, 1.2]], [[2.2, 95.8, .8], [5.2, 91.6, 5.8]], [[-9.6, 80, 8.8], [-19, 37, 19]], [[-4.2, 86, 4.5], [-14, 53, 14]]]) k.span(M.line, a, b, .035);
    // The charged one, hanging in the air off the torch side.
    const E = [-27, 61, 20]; figure(root, E, -1, { hl: [-.5, .25, .1], hr: [.5, .3, .1], fl: [-.08, -.85, .15], fr: [.1, -.7, .3], mat: M.fig[1] });
    const bolts = [];
    const bolt = (a, b, n, j, w) => { let q = a; for (let i = 1; i <= n; i++) { const t = i / n, nq = i === n ? b : add3(mix(a, b, t), [(R() - .5) * j, (R() - .5) * j, (R() - .5) * j]); bolts.push([q, nq, w]); if (R() < .28 && n > 3) bolt(nq, add3(nq, [(R() - .5) * j * 5, (R() - .7) * j * 4, (R() - .5) * j * 5]), 3, j * .7, w * .6); q = nq; } };
    for (const b of [[-19, 49, 19], [-9.6, 66, 8.8], [-9.6, 78, 6], [-14, 40, 14], [-33, 7.5, 30], [-12, 14, 30], [-40, 44, 28], [-24, 80, 26]]) bolt(E, b, 9, 2.4, .1);
    for (let i = 0; i < 9; i++) { const a = i * tau / 9; bolt(E, add3(E, [Math.cos(a) * 3.2, Math.sin(a) * 3.2 + .4, (R() - .5) * 2]), 3, .7, .08); }
    for (const [a, b, w] of bolts) { k.span(M.bolt, a, b, w); if (w > .09) k.span(M.boltHot, a, b, w * .35); }
    const el = new T.PointLight('#ffd23e', 5, 70, 1.4); el.position.set(...E); root.add(el);
    const eg = blooms(root, [E], '#ffd84a', 26, .8);
    // One on a hover platform off the tablet side, one on the frame, one on the pedestal deck, one on the fort.
    const G = [13, 67, 19]; figure(root, G, -2.3, { hl: [-.4, -.3, .3], hr: [.35, .2, -.4], fl: [-.12, -.82, .2], fr: [.14, -.82, -.2], spine: [.1, 1, .25], mat: M.fig[2] });
    k.box(M.dark, add3(G, [0, -.98, 0]), [.5, .07, 1.5], [0, -2.3, 0]); k.box(M.cab, add3(G, [0, -1.08, 0]), [1.2, .05, .5], [0, -2.3, 0]);
    blooms(root, [add3(G, [.6, -1.2, .7])], '#8fe3ff', 5, .8);
    figure(root, [-9, 73.4, 8.2], 2.6, { hl: [-.3, -.3, .45], hr: [.3, -.2, .5], fl: [-.15, -.5, .45], fr: [.15, -.55, .3], spine: [0, 1, .5], mat: M.fig[1] });
    figure(root, [-16.5, 53.95, 15], -.6, { hl: [-.3, .5, .2], hr: [.4, .3, .3], mat: M.fig[0] });
    figure(root, [-22, 7.95, 33], -1.2, { hl: [-.2, -.5, .3], hr: [.3, .1, .5], fl: [-.1, -.85, .3], fr: [.1, -.85, -.25], mat: M.fig[2] });
    // On the torch gallery, holding the sky: two rings of light.
    figure(root, [-4.5, 106.6, 3.6], .3, { hl: [-.45, .4, .2], hr: [.45, .4, .2], mat: M.fig[0] });
    const glyph = new T.Group(); glyph.position.set(-4.5, 110.5, 6.5); glyph.rotation.set(-.9, .2, 0); root.add(glyph);
    for (const [r, t] of [[2.2, .05], [3.1, .035], [1.3, .03]]) glyph.add(new T.Mesh(new T.TorusGeometry(r, t, 6, 64), M.glyph));
    for (let i = 0; i < 8; i++) { const a = i * tau / 8, b = a + tau * 3 / 8, m = new T.Mesh(new T.BoxGeometry(.03, 1, .03), M.glyph); m.position.set((Math.cos(a) + Math.cos(b)) * 1.1, (Math.sin(a) + Math.sin(b)) * 1.1, 0); m.scale.y = Math.hypot(Math.cos(a) - Math.cos(b), Math.sin(a) - Math.sin(b)) * 2.2; m.rotation.z = Math.atan2(Math.sin(b) - Math.sin(a), Math.cos(b) - Math.cos(a)) - pi / 2; glyph.add(m); }
    blooms(root, [[-4.5, 110.5, 6.5]], '#ffa42b', 14, .7);
    k.finish(false);
    S.up(t => { const f = .75 + .25 * Math.sin(t * 23) * Math.sin(t * 7.3); M.bolt.emissiveIntensity = 2.6 * f; el.intensity = 5 * f; eg.material.opacity = .8 * f; glyph.rotation.z = t * .25; });
  }

  // ------------------------------------------------------------------ the sand surge beside the fort
  function sandSurge(S, root) {
    const k = kit(root), R = rng(909), base = [-60, 0, -30], dust = [];
    const spine = K.curve([[-60, 0, -30], [-58, 10, -28], [-53, 20, -25], [-47, 27, -21]]);
    for (let i = 0; i < 420; i++) {
      const t = Math.pow(R(), .8), c = spine.getPoint(t), r = 11 * (1 - t) + 4.2;
      const a = R() * tau, d = R() * r * .8, q = [c.x + Math.cos(a) * d, Math.max(0, c.y + (R() - .5) * 4), c.z + Math.sin(a) * d], s = .9 + R() * r * .17;
      k.oval(R() < .3 ? M.sandDk : M.sand, q, [s, s * (.7 + R() * .5), s], [R(), R(), R()]);
    }
    k.oval(M.sand, [-45.5, 31.5, -20], [3.3, 3.8, 3.2], [0, 0, .2]);     // crest
    for (const path of [[[-48, 25, -14], [-40, 29, -6], [-30, 29, 2], [-20.5, 27, 8]], [[-46, 26, -26], [-38, 33, -24], [-28, 37, -19], [-19.5, 35, -12]]]) {
      const c = K.curve(path);
      for (let i = 0; i < 150; i++) { const t = i / 149, p = c.getPoint(t), s = 1.7 - t * .8 + R() * .7; k.oval(i % 4 ? M.sand : M.sandDk, [p.x + (R() - .5) * 3, p.y + (R() - .5) * 3, p.z + (R() - .5) * 3], [s, s * .9, s], [R(), R(), R()]); }
      for (let f = 0; f < 4; f++) { const e = c.getPoint(1), d = [2.6 + R() * 2, (f - 1.5) * 1.3, (f - 1.5) * 1.2]; k.limb(M.sand, e.toArray(), add3(e.toArray(), d), .9); }
    }
    for (let i = 0; i < 260; i++) { const a = R() * tau, r = 4 + R() * 26, y = R() * R() * 40; dust.push([base[0] + 6 + Math.cos(a) * r, y, base[2] + 4 + Math.sin(a) * r * .8]); }
    for (let i = 0; i < 40; i++) { const a = R() * tau, r = 8 + R() * 12; k.oval(M.sandDk, [base[0] + Math.cos(a) * r, .2, base[2] + Math.sin(a) * r], [3 + R() * 4, .8 + R(), 3 + R() * 4]); }
    k.finish(true);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(dust.flat(), 3));
    const pm = new T.PointsMaterial({ map: K.smokeTex || K.glowTex, color: '#b59a70', size: 9, transparent: true, opacity: .16, depthWrite: false });
    const pts = new T.Points(g, pm); pts.frustumCulled = false; root.add(pts);
    const l = new T.PointLight('#ffd9a8', 1.6, 70, 1.4); l.position.set(-70, 26, -8); root.add(l);
    S.up(t => { pts.rotation.y = Math.sin(t * .2) * .03; });
  }

  // ------------------------------------------------------------------ the sky
  function rift(S, camP) {
    const R = rng(2021), g = new T.Group(); S.add(g);
    const Rd = 1700, look = v([.31, 0, -.95]).normalize();
    const centre = v(camP).add(look.clone().multiplyScalar(Rd)).setY(400);
    const fwd = centre.clone().normalize(), right = v([0, 1, 0]).cross(fwd).normalize(), upv = fwd.clone().cross(right);
    const at = (x, y) => fwd.clone().multiplyScalar(Rd).addScaledVector(right, x).addScaledVector(upv, y).setLength(Rd);
    const segs = [];
    const crack = (x, y, a, n, w, step) => {
      for (let i = 0; i < n; i++) {
        a += (R() - .5) * 1.5; const nx = x + Math.cos(a) * step * (.6 + R()), ny = y + Math.sin(a) * step * (.6 + R());
        if (at(nx, ny).y < 60) return;
        segs.push([x, y, nx, ny, w * (1 - i / n * .7)]);
        if (R() < .34 && w > 1) crack(nx, ny, a + (R() < .5 ? 1 : -1) * (.5 + R() * .7), Math.ceil((n - i) * .6), w * .55, step * .8);
        x = nx; y = ny;
      }
    };
    for (let i = 0; i < 13; i++) crack((R() - .5) * 60, (R() - .5) * 40, i * tau / 13 + R() * .3, 11 + (R() * 7 | 0), 4.6, 62);
    const ribbon = (scale, mat) => {
      const pos = [], idx = [];
      segs.forEach(([x0, y0, x1, y1, w]) => {
        const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, px = -dy / l * w * scale, py = dx / l * w * scale, o = pos.length / 3;
        for (const p of [at(x0 - px, y0 - py), at(x0 + px, y0 + py), at(x1 + px * .8, y1 + py * .8), at(x1 - px * .8, y1 - py * .8)]) pos.push(p.x, p.y, p.z);
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
      const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -900; g.add(m); return m;
    };
    const flat = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
    const outer = ribbon(2.4, flat('#7a2fd0', .45)), mid = ribbon(1, flat('#e06bff', .9)); ribbon(.34, flat('#ffffff', 1));
    // Where the cracks have opened: bright shards with dark figures arriving through them.
    const figShape = () => {
      const s = new T.Shape(), pts = [[-.1, 0], [-.22, 0], [-.2, .5], [-.24, .95], [-.3, 1.42], [-.52, 1.0 + R() * .5], [-.6, 1.05], [-.36, 1.56], [-.14, 1.62], [-.1, 1.72], [-.12, 1.84], [0, 1.94], [.12, 1.84], [.1, 1.72], [.14, 1.62], [.36, 1.56], [.62, 1.2 + R() * .6], [.54, 1.16], [.3, 1.4], [.24, .95], [.3, .45 + R() * .1], [.34, .02], [.22, 0], [.1, .5], [0, .9]];
      pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new T.ShapeGeometry(s);
    };
    const glowPts = [];
    for (const [x, y, r] of [[0, 0, 105], [-300, 90, 66], [280, 130, 78], [-150, -120, 52], [470, -40, 56], [110, 270, 62], [-520, 220, 50]]) {
      const c = at(x, y), q = new T.Quaternion().setFromUnitVectors(v([0, 0, 1]), c.clone().normalize().negate());
      const sh = new T.Shape(), n = 7; for (let i = 0; i < n; i++) { const a = i * tau / n + R() * .5, rr = r * (.45 + R() * .75); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr * 1.3, Math.sin(a) * rr); }
      const hole = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: '#c9a6ff', fog: false, depthWrite: false, side: T.DoubleSide }));
      hole.position.copy(c); hole.quaternion.copy(q); hole.renderOrder = -890; g.add(hole);
      const edge = new T.LineLoop(new T.BufferGeometry().setFromPoints(sh.getPoints()), new T.LineBasicMaterial({ color: '#ffffff', fog: false })); edge.position.copy(c); edge.quaternion.copy(q); g.add(edge);
      const count = r > 100 ? 3 : r > 60 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const sc = r * (.3 + R() * .14), f = new T.Mesh(figShape(), new T.MeshBasicMaterial({ color: '#0c0716', fog: false, depthWrite: false, side: T.DoubleSide }));
        const p = at(x + (i - (count - 1) / 2) * r * .62 + (R() - .5) * 10, y - sc * .9 + (R() - .5) * r * .3).setLength(Rd - 12);
        f.position.copy(p); f.quaternion.copy(q); f.rotateZ((R() - .5) * .7); f.scale.setScalar(sc); f.renderOrder = -880; g.add(f);
      }
      glowPts.push([c.x, c.y, c.z, r]);
    }
    const glows = glowPts.map(([x, y, z, r]) => { const s = K.glow(S, '#b56bff', r * 7, x, y, z, .45); s.renderOrder = -895; return s; });
    const big = K.glow(S, '#6a2fc2', 3000, centre.x, centre.y, centre.z, .3); big.renderOrder = -899;
    S.up(t => { const p = .5 + .5 * Math.sin(t * 1.7); outer.material.opacity = .38 + .22 * p; mid.material.opacity = .75 + .25 * Math.sin(t * 2.9 + 1); glows.forEach((s, i) => { s.material.opacity = .4 + .16 * Math.sin(t * 1.3 + i); }); });
    S.label('The sky breaks open', centre.x * .55, centre.y * .62, centre.z * .55);
    return centre;
  }

  // ------------------------------------------------------------------ the island works yard and the harbour
  function yard(S, D, root) {
    const k = kit(S.scene), R = rng(41), lampPts = [];
    const ok = (x, z) => inLand(D, x, z) && inLand(D, x + 5, z) && inLand(D, x - 5, z) && inLand(D, x, z + 5) && inLand(D, x, z - 5);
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
    blooms(S.scene, lampPts, '#ffe0aa', 12, .85);
  }

  SC.liberty.build = function (S, D) {
    const B = base(S, D, 'libertyNWH', { shadow: 190, at: [0, 50, 0], cut: [[0, 0, 110]], lit: 2.4, land: { water: '#0e1c30', park: '#22332f' } });
    S.scene.fog.far = 6400;
    const root = new T.Group(); root.rotation.y = RY; S.add(root);
    const statue = L.liberty(S, 0, 0, 1, { ry: RY });
    statue.traverse(o => { if (o.isSprite) o.material.opacity = .6; });
    refit(S, root); const sAt = shield(S, root); cast(S, root, sAt); sandSurge(S, root); yard(S, D, root);

    // Camera: low off the south-west shore, the torch arm near, Lower Manhattan behind the tablet shoulder.
    const camP = [-68, 52, 186], camT = [-3, 47, 0];
    rift(S, camP);
    // Moon behind the crown and a soft fill from the camera side so the patina reads.
    const fill = new T.DirectionalLight('#aab4e6', .55); fill.position.set(-150, 120, 320); fill.target.position.set(0, 60, 0); S.add(fill, fill.target);
    const up = new T.DirectionalLight('#ffd9a8', .5); up.position.set(...toWorld([-30, -20, 80])); up.target.position.set(0, 70, 0); S.add(up, up.target);
    const moonDir = v(P.libertyNWH.sky.sun).normalize();
    const moon = K.glow(S, '#dfe6ff', 520, moonDir.x * 3600, moonDir.y * 3600, moonDir.z * 3600, .55); moon.renderOrder = -950;
    // One World Trade's spire and beacon across the water.
    const w = K.ll(D, 40.71274, -74.01338), lot = B.lots.filter(l => Math.hypot(l.x - w[0], l.z - w[1]) < 150).sort((a, b) => b.h - a.h)[0];
    if (lot) { const sp = K.cyl(.9, 3, 113, std('#9cacc4', .4, .5), 8); sp.position.set(lot.x, lot.h + 56, lot.z); S.add(sp); K.glow(S, '#ff452c', 60, lot.x, lot.h + 114, lot.z, .9); S.label('Lower Manhattan', lot.x, lot.h + 130, lot.z); }
    S.label('Statue of Liberty, mid-refit', ...toWorld([4, 116, 0]));
    S.cam = cam(camP, camT, 50); S.camPlanned = true; S.swing = .8;
  };
})();
