// 616 NYC • the still kit: the ordinary city that fills a frozen frame.
// Every event is one still (engine.js freeze), so what stands near the hero camera can be drawn in detail:
// street furniture, parked and wrecked vehicles, rubble, glass, leaves, puddles, smoke and dust, and ordinary
// New Yorkers, police and firefighters. Everything a kit makes is merged by finish, one mesh per surface (and
// whether it casts a shadow), so a scene's whole dressing costs a handful of draws. Nothing here is a film
// character, suit, creature or prop, and no real brand appears: shop and sign names are invented.
//
//   const k = STK.kit(S);                         one per scene (or per area)
//   k.push(x, y, z, ry, scale); ... k.pop();      a local frame for what follows
//   k.box(surface, colour, x, y0, z, w, h, d, ry, rx, rz)   y0 is the base; also cyl, cone, ball, rock, slab (ground decal)
//   k.small(); k.big();                           what follows casts no shadow / casts one
//   k.hydrant(x, z), k.car(x, z, ry, { type, col, wreck }), k.rubble(x, z, r, n) ...   see the props below
//   k.person(x, z, ry, { role: 'cop' | 'fire' | '', pose, outfit })   a CH civilian, dressed
//   k.smoke([[x, y, z, size, shade, alpha], ...])   soft puffs that face the camera
//   k.finish()                                    adds the merged meshes to the scene
// Surfaces: matte, paint, metal, glass, lit (unlit, for lamps and screens; colours may exceed 1), decal (on the ground).
window.STK = (() => {
  'use strict';
  const T = THREE, PI = Math.PI;
  const UNIT = {};
  function unit(name) {
    if (UNIT[name]) return UNIT[name];
    let g;
    if (name === 'box') { g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); }
    else if (name.startsWith('cyl')) { g = new T.CylinderGeometry(.5, .5, 1, +name.slice(3) || 8); g.translate(0, .5, 0); }
    else if (name.startsWith('cone')) { g = new T.ConeGeometry(.5, 1, +name.slice(4) || 8); g.translate(0, .5, 0); }
    else if (name === 'ball') { g = new T.IcosahedronGeometry(.5, 1); g.translate(0, .5, 0); }
    else if (name === 'rock') { g = new T.IcosahedronGeometry(.5, 0); g.translate(0, .35, 0); }
    else if (name === 'tet') { g = new T.TetrahedronGeometry(.6, 0); g.translate(0, .2, 0); }
    else if (name === 'quad') { g = new T.PlaneGeometry(1, 1); g.rotateX(-PI / 2); }
    else if (name === 'disc') { g = new T.CircleGeometry(.5, 14); g.rotateX(-PI / 2); }
    else if (name === 'tri') { g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, .3, .5, 0, .3, 0, 0, -.6], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); }
    else if (name === 'wedge') {   // a ramp: full height at -z, down to nothing at +z
      g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > .5 && p.getZ(i) > 0) p.setY(i, 0);
      g = g.toNonIndexed(); g.computeVertexNormals();
    }
    if (g.index) g = g.toNonIndexed();
    return UNIT[name] = { p: g.attributes.position.array, n: g.attributes.normal.array, c: g.attributes.position.count };
  }
  const MATS = {};
  const mat = sf => MATS[sf] || (MATS[sf] = K.shared ? K.shared(make(sf)) : make(sf));
  function make(sf) {
    const o = { vertexColors: true };
    if (sf === 'lit') return new T.MeshBasicMaterial({ ...o });
    if (sf === 'matte') return new T.MeshStandardMaterial({ ...o, roughness: .92, metalness: 0 });
    if (sf === 'paint') return new T.MeshStandardMaterial({ ...o, roughness: .38, metalness: .25 });
    if (sf === 'metal') return new T.MeshStandardMaterial({ ...o, roughness: .32, metalness: .85 });
    if (sf === 'glass') return new T.MeshStandardMaterial({ ...o, roughness: .06, metalness: .7 });
    if (sf === 'wet') return new T.MeshStandardMaterial({ ...o, roughness: .04, metalness: .55, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    return new T.MeshStandardMaterial({ ...o, roughness: .95, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });   // decal
  }
  const DRESS = new Map();
  function dress(root, map) {
    root.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const to = map['#' + o.material.color.getHexString()]; if (!to) return;
      const key = o.material.uuid + to; let m = DRESS.get(key);
      if (!m) { m = o.material.clone(); m.color.set(to); DRESS.set(key, m); }
      o.material = m;
    });
  }

  function kit(S, opt = {}) {
    const R = K.rng(opt.seed || 616), rnd = (a = 1, b) => b == null ? R() * a : a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
    const layers = new Map(), stack = [new T.Matrix4()], col = new T.Color(), m4 = new T.Matrix4(), full = new T.Matrix4(), n3 = new T.Matrix3();
    const q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
    let cast = true, puffs = [];
    const lay = sf => { const key = sf + (cast && sf !== 'decal' && sf !== 'wet' && sf !== 'lit' ? '' : '!'); let l = layers.get(key); if (!l) layers.set(key, l = { sf, cast: !key.endsWith('!'), p: [], n: [], c: [] }); return l; };
    function add(sf, shape, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, k = 1, tp) {
      const u = unit(shape), l = lay(sf); col.set(c); const cr = col.r * k, cg = col.g * k, cb = col.b * k;
      m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sc.set(sx, sy, sz)); full.multiplyMatrices(stack[stack.length - 1], m4); n3.getNormalMatrix(full);
      const E = full.elements, N = n3.elements, P = u.p, Nn = u.n;
      for (let i = 0; i < u.c * 3; i += 3) {
        let px = P[i], py = P[i + 1], pz = P[i + 2];
        if (tp && py > .5) { px *= tp[0]; pz = pz * tp[1] + (tp[2] || 0); }   // a narrower top (cabins, tapers)
        l.p.push(E[0] * px + E[4] * py + E[8] * pz + E[12], E[1] * px + E[5] * py + E[9] * pz + E[13], E[2] * px + E[6] * py + E[10] * pz + E[14]);
        const nx = Nn[i], ny = Nn[i + 1], nz = Nn[i + 2]; let ax = N[0] * nx + N[3] * ny + N[6] * nz, ay = N[1] * nx + N[4] * ny + N[7] * nz, az = N[2] * nx + N[5] * ny + N[8] * nz; const il = 1 / (Math.hypot(ax, ay, az) || 1);
        l.n.push(ax * il, ay * il, az * il); l.c.push(cr, cg, cb);
      }
    }
    const k = {
      R, rnd, pick, add,
      push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), sc.set(s, s, s)); stack.push(stack[stack.length - 1].clone().multiply(m4)); return k; },
      pop() { stack.pop(); return k; },
      small() { cast = false; return k; }, big() { cast = true; return k; },
      box: (sf, c, x, y, z, w, h, d, ry, rx, rz, tp) => add(sf, 'box', c, x, y, z, w, h, d, rx, ry, rz, 1, tp),
      cyl: (sf, c, x, y, z, r, h, seg = 8, rx, rz, tp) => add(sf, 'cyl' + seg, c, x, y, z, r * 2, h, r * 2, rx, 0, rz, 1, tp),
      cone: (sf, c, x, y, z, r, h, seg = 8, rx, rz) => add(sf, 'cone' + seg, c, x, y, z, r * 2, h, r * 2, rx, 0, rz),
      ball: (sf, c, x, y, z, r, sy = 1) => add(sf, 'ball', c, x, y, z, r * 2, r * 2 * sy, r * 2),
      rock: (sf, c, x, y, z, w, h, d, ry, rx, rz) => add(sf, 'rock', c, x, y, z, w, h, d, rx, ry, rz),
      slab: (c, x, z, w, d, ry = 0, y = .03, sf = 'decal') => add(sf, 'quad', c, x, y, z, w, 1, d, 0, ry, 0),
      disc: (c, x, z, r, y = .03, sf = 'decal') => add(sf, 'disc', c, x, y, z, r * 2, 1, r * 2),
      glow: (c, x, y, z, w, h, d, k2 = 2.5, ry = 0) => add('lit', 'box', c, x, y, z, w, h, d, 0, ry, 0, k2),
      // a rod between two points (rails, cables, poles at an angle)
      rod(sf, c, a, b, r = .03, seg = 6) { const d = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (!L) return; const rx = Math.acos(T.MathUtils.clamp(d.y / L, -1, 1)), ry = Math.atan2(d.x, d.z); add(sf, 'cyl' + seg, c, a[0], a[1], a[2], r * 2, L, r * 2, rx, ry, 0); },

      // ---------------------------------------------------------------- street furniture
      hydrant(x, z, c = '#b3261e') { k.push(x, 0, z); k.small(); k.cyl('paint', c, 0, 0, 0, .13, .12, 8); k.cyl('paint', c, 0, .1, 0, .09, .5, 8); k.ball('paint', c, 0, .55, 0, .1, .8); k.cyl('metal', '#b9b9b0', 0, .7, 0, .03, .05, 6); k.cyl('paint', c, 0, .34, .09, .045, .1, 6, PI / 2); k.cyl('paint', c, .09, .38, 0, .035, .08, 6, 0, PI / 2); k.cyl('paint', c, -.17, .38, 0, .035, .08, 6, 0, PI / 2); k.big(); k.pop(); },
      mailbox(x, z, ry = 0, c = '#24427c') { k.push(x, 0, z, ry); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box('paint', c, s * .2, 0, t * .2, .05, .18, .05); k.box('paint', c, 0, .18, 0, .56, .8, .52); k.cyl('paint', c, 0, .98, -.26, .28, .52, 12, PI / 2); k.box('metal', '#9aa3b2', 0, .92, .27, .4, .1, .02); k.box('paint', '#e9e6dc', 0, .5, .265, .3, .2, .01); k.pop(); },
      bin(x, z, c = '#2f3a33') { k.push(x, 0, z); k.small(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.rod('metal', c, [Math.cos(a) * .24, 0, Math.sin(a) * .24], [Math.cos(a) * .3, .85, Math.sin(a) * .3], .012, 4); } for (const y of [.02, .45, .85]) k.add('metal', 'cyl12', c, 0, y, 0, .5 + y * .14, .03, .5 + y * .14); k.cyl('matte', '#16181a', 0, .04, 0, .22, .6, 10); k.big(); k.pop(); },
      bags(x, z, n = 4, c) { k.push(x, 0, z, rnd(6)); for (let i = 0; i < n; i++) { const a = rnd(6.3), r = rnd(.15, .5) * Math.min(1, n / 3); k.add('paint', 'ball', c || pick(['#141517', '#1b1d20', '#101113', '#d9d6cc']), Math.cos(a) * r, i > 3 ? .3 : 0, Math.sin(a) * r, rnd(.5, .7), rnd(.38, .55), rnd(.45, .65), 0, rnd(3)); } k.pop(); },
      newsbox(x, z, ry = 0, c = '#b3261e') { k.push(x, 0, z, ry); k.small(); k.box('paint', c, 0, 0, 0, .1, .5, .1); k.box('paint', c, 0, .45, 0, .44, .62, .4); k.box('glass', '#1c2733', 0, .62, .205, .34, .36, .01); k.box('paint', '#ece8dc', 0, .5, .21, .3, .09, .01); k.box('paint', c, 0, 1.07, 0, .46, .05, .42); k.big(); k.pop(); },
      bike(x, z, ry = 0, c = '#2f5d8a', lean = .12) { k.push(x, 0, z, ry, 1, 0, lean); k.small(); for (const w of [-.52, .52]) { for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, b = (i + 1) / 12 * PI * 2; k.rod('matte', '#151515', [0, .34 + Math.sin(a) * .33, w + Math.cos(a) * .33], [0, .34 + Math.sin(b) * .33, w + Math.cos(b) * .33], .018, 4); } for (let i = 0; i < 6; i++) { const a = i / 6 * PI; k.rod('metal', '#b0b4b8', [0, .34 + Math.sin(a) * .31, w + Math.cos(a) * .31], [0, .34 - Math.sin(a) * .31, w - Math.cos(a) * .31], .004, 3); } } k.rod('paint', c, [0, .34, -.52], [0, .6, -.1], .017); k.rod('paint', c, [0, .6, -.1], [0, .86, .3], .017); k.rod('paint', c, [0, .86, -.14], [0, .86, .3], .017); k.rod('paint', c, [0, .34, -.52], [0, .86, -.14], .014); k.rod('paint', c, [0, .86, .3], [0, .34, .52], .017); k.rod('paint', c, [0, .6, -.1], [0, .94, -.18], .015); k.box('matte', '#141414', 0, .93, -.2, .12, .04, .24); k.rod('metal', '#9a9ea2', [-.22, 1.0, .33], [.22, 1.0, .33], .013); k.rod('metal', '#9a9ea2', [0, .86, .3], [0, 1.0, .33], .014); k.big(); k.pop(); },
      bikeRack(x, z, ry = 0, n = 3) { k.push(x, 0, z, ry); k.small(); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .8; k.rod('metal', '#3a3d40', [o, 0, -.3], [o, .8, -.3], .025); k.rod('metal', '#3a3d40', [o, 0, .3], [o, .8, .3], .025); k.rod('metal', '#3a3d40', [o, .8, -.3], [o, .8, .3], .025); } k.big(); k.pop(); },
      trafficCone(x, z, tip = 0) { k.push(x, 0, z, rnd(6), 1, tip ? PI / 2 : 0); k.small(); k.box('paint', '#e2571c', 0, 0, 0, .36, .03, .36); k.add('paint', 'cyl8', '#e8601c', 0, .03, 0, .26, .68, .26, 0, 0, 0, 1, [.22, .22]); k.add('paint', 'cyl8', '#f1efe8', 0, .32, 0, .176, .14, .176, 0, 0, 0, 1, [.82, .82]); k.big(); k.pop(); },
      // a police sawhorse (blue, white board) or a steel crowd barrier
      barrier(x, z, ry = 0, kind = 'saw') {
        k.push(x, 0, z, ry); k.small();
        if (kind === 'saw') { for (const s of [-1, 1]) { k.rod('paint', '#2c4f8f', [s * 1.25, 0, -.3], [s * 1.2, 1.02, 0], .03, 4); k.rod('paint', '#2c4f8f', [s * 1.25, 0, .3], [s * 1.2, 1.02, 0], .03, 4); } k.box('paint', '#e9ecef', 0, .78, 0, 3, .22, .04); k.box('paint', '#2c4f8f', 0, .84, .022, 1.5, .09, .005); }
        else { k.rod('metal', '#a9adb2', [-1.1, 0, 0], [-1.1, 1.05, 0], .02); k.rod('metal', '#a9adb2', [1.1, 0, 0], [1.1, 1.05, 0], .02); k.rod('metal', '#a9adb2', [-1.1, 1.05, 0], [1.1, 1.05, 0], .02); k.rod('metal', '#a9adb2', [-1.1, .18, 0], [1.1, .18, 0], .02); for (let i = -8; i <= 8; i++) k.rod('metal', '#a9adb2', [i * .125, .18, 0], [i * .125, 1.05, 0], .008, 3); for (const s of [-1, 1]) k.box('metal', '#8f9398', s * 1.1, 0, 0, .06, .02, .5); }
        k.big(); k.pop();
      },
      jersey(x, z, ry = 0, c = '#b8b4aa') { k.push(x, 0, z, ry); k.box('matte', c, 0, 0, 0, 3, .25, .6); k.box('matte', c, 0, .25, 0, 3, .56, .34, 0, 0, 0, [1, .5]); k.pop(); },
      manhole(x, z, steam = 0) { k.disc('#3b3c3d', x, z, .46, .025); k.disc('#2a2b2c', x, z, .38, .03); for (let i = 0; i < 6; i++) k.slab('#3f4041', x + Math.cos(i / 6 * PI * 2) * .2, z + Math.sin(i / 6 * PI * 2) * .2, .07, .07, i, .034); if (steam) for (let i = 0; i < 7; i++) puffs.push([x + rnd(-.3, .3) + i * .12, .3 + i * .55, z + rnd(-.3, .3), 1.1 + i * .5, .92, .1 + .05 * steam * (1 - i / 9)]); },
      grate(x, z, ry = 0) { k.slab('#2b2c2d', x, z, 1, .55, ry, .026); for (let i = -4; i <= 4; i++) k.slab('#55585b', x + Math.cos(ry) * i * .1, z - Math.sin(ry) * i * .1, .035, .5, ry, .032); },
      leaves(x, z, r, n, cols = ['#b8742e', '#c99a3a', '#8a5a2a', '#a8522a', '#d1b04a'], y = .035) { for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r, s = rnd(.07, .15); add('decal', 'tri', pick(cols), x + Math.cos(a) * d, y + R() * .01, z + Math.sin(a) * d, s, 1, s, 0, rnd(6.3), 0); } },
      papers(x, z, r, n) { for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r; add('decal', 'quad', pick(['#e8e4d8', '#d9d4c6', '#f2efe6', '#cfc8b4']), x + Math.cos(a) * d, .04 + R() * .01, z + Math.sin(a) * d, rnd(.2, .34), 1, rnd(.26, .42), rnd(-.05, .05), rnd(6.3), rnd(-.05, .05)); } },
      puddle(x, z, w, d, ry = 0) { for (let i = 0; i < 5; i++) add('wet', 'disc', '#20262c', x + rnd(-w, w) * .3, .022, z + rnd(-d, d) * .3, w * rnd(.5, .9), 1, d * rnd(.5, .9), 0, ry + rnd(1), 0); },
      crack(x, z, len, ry = 0, c = '#1d1e20') { let px = x, pz = z, a = ry; for (let i = 0; i < len / .7; i++) { const s = rnd(.5, .9); k.slab(c, px + Math.sin(a) * s / 2, pz + Math.cos(a) * s / 2, rnd(.03, .09), s + .06, a, .028); px += Math.sin(a) * s; pz += Math.cos(a) * s; a += rnd(-.5, .5); if (R() < .25) k.slab(c, px + Math.sin(a + 1) * .3, pz + Math.cos(a + 1) * .3, .03, .7, a + 1, .028); } },
      // broken masonry: chunks, bricks and dust, piled toward the middle
      rubble(x, z, r, n, cols = ['#8a8680', '#9b968c', '#6f6b66', '#a39a8a', '#7c4a3a'], o = {}) {
        const big = o.big || 1;
        for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.pow(R(), .7) * r, s = (.18 + R() * R() * .9) * big * (1 - d / r * .5), h = Math.max(0, (1 - d / r) * (o.heap ?? .5) * r * .35 - s * .2);
          cast = s > .45; add('matte', R() < .5 ? 'rock' : R() < .6 ? 'tet' : 'box', pick(cols), x + Math.cos(a) * d, h * R(), z + Math.sin(a) * d, s * rnd(.7, 1.5), s * rnd(.5, 1), s * rnd(.7, 1.3), rnd(-.5, .5), rnd(6.3), rnd(-.5, .5)); }
        cast = true;
        for (let i = 0; i < n * .6; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r * 1.5; add('decal', 'quad', pick(cols), x + Math.cos(a) * d, .03, z + Math.sin(a) * d, rnd(.05, .2), 1, rnd(.05, .2), 0, rnd(6.3), 0); }
        if (o.dust !== false) k.disc('#9a958b', x, z, r * 1.25, .021);
        if (o.bars) for (let i = 0; i < o.bars; i++) { const a = rnd(6.3), d = rnd(r * .6); k.rod('metal', '#5a3a2a', [x + Math.cos(a) * d, .1, z + Math.sin(a) * d], [x + Math.cos(a) * d + rnd(-.8, .8), rnd(.6, 1.6) * big, z + Math.sin(a) * d + rnd(-.8, .8)], .015, 4); }
      },
      // broken glass on the ground: small bright slivers
      shards(x, z, r, n, c = '#bfd6e2') { for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r, s = rnd(.04, .16); add('glass', 'tri', c, x + Math.cos(a) * d, .04 + R() * .015, z + Math.sin(a) * d, s, 1, s * rnd(.8, 2), rnd(-.15, .15), rnd(6.3), rnd(-.15, .15)); } },
      bench(x, z, ry = 0) { k.push(x, 0, z, ry); for (const s of [-1, 1]) { k.box('metal', '#26292c', s * .8, 0, 0, .06, .45, .5); k.box('metal', '#26292c', s * .8, .45, -.22, .06, .45, .06); } for (let i = 0; i < 4; i++) k.box('matte', '#6b4a2e', 0, .43, -.2 + i * .13, 1.8, .04, .11); for (let i = 0; i < 3; i++) k.box('matte', '#6b4a2e', 0, .58 + i * .12, -.25, 1.8, .1, .03); k.pop(); },
      planter(x, z, w = 1.2, c = '#6f6a62', leaf = '#3f6a34') { k.push(x, 0, z); k.box('matte', c, 0, 0, 0, w, .55, w, 0, 0, 0, [1.12, 1.12]); k.box('matte', '#2e2620', 0, .5, 0, w * .95, .06, w * .95); if (leaf) for (let i = 0; i < 7; i++) k.add('matte', 'rock', leaf, rnd(-.3, .3) * w, .5 + rnd(.25), rnd(-.3, .3) * w, rnd(.4, .7) * w, rnd(.4, .7), rnd(.4, .7) * w, 0, rnd(6)); k.pop(); },
      cafe(x, z, ry = 0, tipped = 0) { k.push(x, 0, z, ry); k.small(); k.push(0, 0, 0, 0, 1, tipped ? 1.45 : 0); k.cyl('metal', '#2b2d30', 0, 0, 0, .22, .03, 10); k.cyl('metal', '#2b2d30', 0, 0, 0, .03, .72, 6); k.cyl('paint', '#d8d4c8', 0, .72, 0, .36, .03, 12); k.pop(); for (const s of [-1, 1]) { k.push(s * .62, 0, .1, s * -1.4 + rnd(-.3, .3)); for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod('metal', '#3b3e42', [a * .17, 0, b * .17], [a * .17, .45, b * .17], .012, 4); k.box('paint', '#9c3b2e', 0, .45, 0, .4, .03, .4); k.box('paint', '#9c3b2e', 0, .62, -.19, .4, .28, .025); k.pop(); } k.big(); k.pop(); },
      signpost(x, z, ry = 0, c = '#1f6a3a', h = 2.6) { k.push(x, 0, z, ry); k.small(); k.cyl('metal', '#6f7377', 0, 0, 0, .03, h, 6); k.box('paint', c, 0, h - .5, .035, .46, .46, .012); k.box('paint', '#f0eee6', 0, h - .44, .043, .36, .34, .004); k.big(); k.pop(); },
      meter(x, z) { k.small(); k.cyl('metal', '#55595d', x, 0, z, .03, 1.1, 6); k.box('paint', '#2f3337', x, 1.1, z, .16, .28, .12); k.box('glass', '#263746', x, 1.2, z + .061, .1, .1, .005); k.big(); },
      sandwich(x, z, ry = 0, c = '#20262b') { k.push(x, 0, z, ry); k.small(); k.box('matte', c, 0, 0, .14, .6, .95, .03, 0, -.17); k.box('matte', c, 0, 0, -.14, .6, .95, .03, 0, .17); k.box('paint', '#e9e4d4', 0, .3, .2, .46, .5, .005, 0, -.17); k.big(); k.pop(); },
      crate(x, z, ry = 0, s = .5, c = '#8a6a44', y = 0) { k.push(x, y, z, ry); k.box('matte', c, 0, 0, 0, s * 1.4, s, s); for (const t of [-1, 1]) k.box('matte', '#6a4f32', 0, 0, t * s * .505, s * 1.42, s * .16, .012); k.pop(); },
      lamp(x, z, ry = 0, h = 7.5, c = '#2b3a33', on = 0) { k.push(x, 0, z, ry); k.cyl('metal', c, 0, 0, 0, .16, .9, 8, 0, 0, [.6, .6]); k.cyl('metal', c, 0, .9, 0, .075, h - .9, 8); k.rod('metal', c, [0, h, 0], [0, h + .5, 1.2], .05); k.rod('metal', c, [0, h - 1.2, 0], [0, h + .4, .9], .025); k.box('metal', c, 0, h + .38, 1.5, .34, .14, .8); k.glow(on ? '#ffd9a0' : '#8f8a80', 0, h + .34, 1.5, .26, .05, .6, on ? 3.5 : .5); k.pop(); },
      awning(c, x, y, z, w, d, ry = 0, stripe) { k.push(x, y, z, ry); k.small(); const n = stripe ? Math.round(w / .5) : 1; for (let i = 0; i < n; i++) { const cc = stripe && i % 2 ? stripe : c, ww = w / n, ox = -w / 2 + ww * (i + .5); k.add('matte', 'wedge', cc, ox, -.55, d / 2, ww, .55, d); k.box('matte', cc, ox, -.75, d - .02, ww, .22, .03); } k.rod('metal', '#2a2c2e', [-w / 2, -.55, d], [-w / 2, -.02, 0], .015, 4); k.rod('metal', '#2a2c2e', [w / 2, -.55, d], [w / 2, -.02, 0], .015, 4); k.big(); k.pop(); },
      scaffold(x, z, ry, len, h = 3.4, depth = 2.2) { k.push(x, 0, z, ry); const n = Math.max(1, Math.round(len / 2.4)); for (let i = 0; i <= n; i++) { const ox = -len / 2 + i * len / n; for (const dz of [0, depth]) k.cyl('metal', '#8b9096', ox, 0, dz, .03, h, 6); k.rod('metal', '#8b9096', [ox, h * .5, 0], [ox, h * .5, depth], .02, 4); if (i < n) { k.rod('metal', '#8b9096', [ox, .3, depth], [ox + len / n, h - .2, depth], .015, 4); } } k.box('matte', '#2c5a3c', 0, h, depth / 2, len + .2, .12, depth + .3); k.box('matte', '#2c5a3c', 0, h + .12, depth + .1, len + .2, 1.0, .05); k.box('matte', '#6b5a40', 0, h - .08, depth / 2, len, .05, depth); k.pop(); },
      ac(x, y, z, ry = 0, s = 1, lite = 0) { k.push(x, y, z, ry, s); k.box('metal', '#9a9e9f', 0, .1, 0, 1.6, .9, 1.1); if (lite) k.box('matte', '#2a2c2e', 0, 1.0, 0, .7, .04, .7); else { k.cyl('matte', '#2a2c2e', 0, 1.0, 0, .4, .04, 10); for (const s2 of [-1, 1]) k.box('metal', '#6e7274', s2 * .7, 0, 0, .08, .1, 1); } k.pop(); },
      watertank(x, y, z, s = 1, lite = 0) { k.push(x, y, z, 0, s); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', '#3a3c3e', a * 1.1, 0, b * 1.1, .12, 2.6, .12); if (!lite) k.box('metal', '#3a3c3e', 0, 2.5, 0, 2.8, .12, 2.8); k.cyl('matte', '#6b4e36', 0, 2.6, 0, 1.45, 3, lite ? 8 : 12); if (!lite) for (const y2 of [2.9, 3.9, 4.9]) k.cyl('metal', '#2b2b2b', 0, y2, 0, 1.47, .05, 12); k.cone('matte', '#4a4640', 0, 5.6, 0, 1.6, 1, lite ? 8 : 12); k.pop(); },

      // ---------------------------------------------------------------- vehicles (forward is +z)
      // type: sedan | taxi | suv | police | van | truck | fire | ambulance | bus.  wreck: 0..1 crushes the roof, kills the lamps, tilts and dusts it.
      car(x, z, ry = 0, o = {}) {
        const type = o.type || 'sedan', wr = o.wreck || 0, lit = o.lit ?? (wr ? 0 : 1), y = o.y || 0;
        const c = o.col || (type === 'taxi' ? '#e9b616' : type === 'police' ? '#eef0f1' : type === 'fire' ? '#b01e1a' : type === 'ambulance' ? '#eceeee' : type === 'bus' ? '#dfe3e6' : pick(['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7a8087', '#2f4a3a', '#8a2f1c']));
        const dust = wr ? new T.Color(c).lerp(new T.Color('#8f8a80'), .35 * wr).getStyle() : c;
        k.push(x, y, z, ry, 1, wr ? rnd(-.06, .06) * wr : 0, o.roll ?? (wr ? rnd(-.08, .08) * wr : 0));
        const wheel = (wx, wz, r = .34, w = .24) => { k.cyl('matte', '#131416', wx - Math.sign(wx) * w / 2, r, wz, r, w, 12, 0, PI / 2 * Math.sign(wx) * -1); k.cyl('metal', '#9da2a6', wx + Math.sign(wx) * .005, r, wz, r * .55, .02, 8, 0, -PI / 2 * Math.sign(wx)); };
        const lamps = (w, yy, zf, zb) => { for (const s of [-1, 1]) { k.glow(lit ? '#fff3d6' : '#a8a8a0', s * (w / 2 - .22), yy, zf, .3, .12, .04, lit ? 3 : .6); k.glow('#c8261c', s * (w / 2 - .2), yy + .02, zb, .28, .1, .04, lit ? 1.6 : .5); } };
        if (type === 'sedan' || type === 'taxi' || type === 'police' || type === 'suv') {
          const suv = type === 'suv', W = suv ? 1.95 : 1.82, Lc = suv ? 4.9 : 4.6, hb = suv ? .78 : .6, y0 = suv ? .36 : .28, hc = (suv ? .7 : .52) * (1 - wr * .45);
          k.box('paint', dust, 0, y0, 0, W, hb, Lc);
          k.box('matte', '#17181a', 0, y0 - .04, Lc / 2 - .04, W + .02, .2, .14); k.box('matte', '#17181a', 0, y0 - .04, -Lc / 2 + .04, W + .02, .2, .14);
          k.box('paint', dust, 0, y0 + hb, Lc / 2 - .75, W * .96, .05, 1.4, 0, .04); k.box('paint', dust, 0, y0 + hb, -Lc / 2 + .55, W * .96, .05, 1.0, 0, -.03);
          const cz = suv ? -.35 : -.2, cl = suv ? 2.9 : 2.25;
          k.box('glass', '#10161c', 0, y0 + hb, cz, W * .93, hc, cl, 0, 0, 0, [.84, suv ? .86 : .7]);
          k.box('paint', dust, 0, y0 + hb + hc, cz, W * .93 * .84, .035, cl * (suv ? .86 : .7));
          for (const s of [-1, 1]) { k.box('paint', dust, s * W * .465, y0 + hb, cz + cl * .02, .035, hc * .98, .09, 0, 0, s * .16); k.box('paint', dust, s * (W / 2 + .07), y0 + hb - .02, cz + cl * .36, .14, .1, .07); k.box('matte', '#1b1c1e', s * W / 2, y0 + hb * .45, 0, .012, .02, Lc * .5); }
          const wz = Lc / 2 - .85; for (const s of [-1, 1]) { wheel(s * W / 2, wz, suv ? .38 : .33); wheel(s * W / 2, -wz, suv ? .38 : .33); }
          lamps(W, y0 + hb - .2, Lc / 2 + .005, -Lc / 2 - .005);
          k.box('matte', '#0f1011', 0, y0 + .18, Lc / 2 + .006, W * .5, .16, .02); k.box('paint', '#e8e6da', 0, y0 + .1, -Lc / 2 - .01, .3, .12, .01);
          if (type === 'taxi') { k.box('paint', '#16181a', 0, y0 + hb * .4, 0, W + .012, .09, Lc * .62); k.glow('#fff1c2', 0, y0 + hb + hc + .03, cz + .1, .5, .13, .2, lit ? 2.2 : .7); }
          if (type === 'police') { k.box('paint', '#2b4c8c', 0, y0 + hb * .38, 0, W + .012, .16, Lc * .9); k.box('matte', '#15171a', 0, y0 + hb + hc + .03, cz + .1, 1.2, .07, .26); for (const s of [-1, 1]) k.glow(s < 0 ? '#ff2a2a' : '#2a5cff', s * .36, y0 + hb + hc + .09, cz + .1, .46, .09, .2, lit ? 4 : .6); k.rod('metal', '#1a1b1d', [-.6, y0 + .05, Lc / 2 + .12], [-.6, y0 + .62, Lc / 2 + .12], .025, 4); k.rod('metal', '#1a1b1d', [.6, y0 + .05, Lc / 2 + .12], [.6, y0 + .62, Lc / 2 + .12], .025, 4); k.rod('metal', '#1a1b1d', [-.6, y0 + .5, Lc / 2 + .12], [.6, y0 + .5, Lc / 2 + .12], .025, 4); }
        } else {
          const bus = type === 'bus', fire = type === 'fire', W = bus ? 2.55 : fire ? 2.5 : 2.1, Lc = bus ? 12 : fire ? 9.4 : type === 'truck' ? 7.2 : 5.6, H = bus ? 2.9 : fire ? 2.3 : type === 'van' ? 2.0 : 2.7;
          const cabL = bus ? 0 : fire ? 2.6 : 1.9, y0 = .45;
          if (bus) {
            k.box('paint', dust, 0, y0, 0, W, H, Lc); k.box('glass', '#111920', 0, y0 + 1.15, 0, W + .02, .95, Lc - 1.2); k.box('glass', '#111920', 0, y0 + 1.0, Lc / 2 - .02, W - .3, 1.3, .06);
            k.box('paint', '#2c5ea8', 0, y0 + .55, 0, W + .024, .28, Lc - .1); k.glow('#ffb347', 0, y0 + H - .42, Lc / 2 + .01, 1.5, .26, .02, lit ? 2 : .5);
            for (let i = 0; i < 9; i++) k.box('paint', dust, 0, y0 + 1.15, -Lc / 2 + 1.2 + i * 1.2, W + .03, .95, .07);
          } else {
            const box = type === 'van' ? dust : fire ? dust : type === 'ambulance' ? dust : '#d8d6cf';
            k.box('paint', dust, 0, y0, Lc / 2 - cabL / 2, W * .96, fire ? 1.9 : 1.7, cabL, 0, 0, 0, [1, type === 'van' ? .8 : .92, -.06]);
            k.box('glass', '#10171d', 0, y0 + (fire ? 1.0 : .9), Lc / 2 - .01, W * .86, .7, .05, 0, type === 'van' ? -.22 : -.06); for (const s of [-1, 1]) k.box('glass', '#10171d', s * W * .482, y0 + .95, Lc / 2 - cabL * .5, .03, .6, cabL * .55);
            k.box(type === 'van' ? 'paint' : 'paint', box, 0, y0 + (type === 'van' ? 0 : .12), -cabL / 2, W, H - (type === 'van' ? 0 : .12), Lc - cabL);
            if (type === 'truck') { k.box('metal', '#8d9195', 0, y0 + .1, -Lc / 2 + .02, W - .1, H - .3, .04); k.box('matte', '#202224', 0, y0 - .1, -cabL / 2, W * .8, .22, Lc - cabL - .6); }
            if (type === 'ambulance') { k.box('paint', '#d9551c', 0, y0 + .95, -cabL / 2, W + .02, .22, Lc - cabL - .02); k.box('paint', '#d9551c', 0, y0 + .55, Lc / 2 - cabL / 2, W * .97, .16, cabL); for (const s of [-1, 1]) k.glow(s < 0 ? '#ff2a2a' : '#ffffff', s * .5, y0 + H + .02, Lc / 2 - cabL - .2, .5, .12, .22, lit ? 4 : .6); }
            if (fire) {
              k.box('paint', '#f1efe6', 0, y0 + .85, 0, W + .02, .16, Lc - .1); k.box('metal', '#c9cdd0', 0, y0 + .2, -cabL / 2, W + .03, .5, Lc - cabL - .4);
              for (let i = 0; i < 4; i++) k.box('metal', '#aeb3b7', 0, y0 + .75, -Lc / 2 + .9 + i * 1.5, W + .04, .9, 1.2);
              for (const s of [-1, 1]) { k.rod('metal', '#d8dadc', [s * .35, y0 + H + .3, -Lc / 2 + .3], [s * .35, y0 + H + .45, Lc / 2 - cabL - .2], .04, 4); } for (let i = 0; i < 16; i++) k.rod('metal', '#d8dadc', [-.35, y0 + H + .31 + i * .009, -Lc / 2 + .5 + i * .4], [.35, y0 + H + .31 + i * .009, -Lc / 2 + .5 + i * .4], .025, 4);
              k.box('matte', '#15171a', 0, y0 + 1.9, Lc / 2 - cabL / 2, 1.7, .1, .3); for (const s of [-1, 1]) k.glow(s < 0 ? '#ff2a2a' : '#ff2a2a', s * .5, y0 + 2.0, Lc / 2 - cabL / 2, .6, .12, .24, lit ? 4 : .6);
              k.box('metal', '#c9cdd0', 0, y0 - .05, Lc / 2 + .12, W, .3, .25); k.cyl('matte', '#c9b23a', W * .3, y0 + .3, -Lc / 2 - .02, .32, .3, 10, PI / 2);
            }
          }
          k.box('matte', '#17181a', 0, y0 - .12, Lc / 2 + .02, W, .3, .12);
          const r = bus || fire ? .5 : .42, zs = bus ? [Lc / 2 - 2.2, -Lc / 2 + 2.6] : fire ? [Lc / 2 - 1.4, -Lc / 2 + 1.6, -Lc / 2 + 2.8] : [Lc / 2 - 1.1, -Lc / 2 + 1.5];
          for (const s of [-1, 1]) for (const zz of zs) wheel(s * W / 2, zz, r, .32);
          lamps(W, y0 + .3, Lc / 2 + (bus ? .005 : .03), -Lc / 2 - .005);
        }
        if (wr > .3) { for (let i = 0; i < 10 * wr; i++) k.add('matte', 'rock', pick(['#8a8680', '#9b968c', '#6f6b66']), rnd(-.8, .8), 1.25 + rnd(.2), rnd(-1.6, 1.6), rnd(.15, .5), rnd(.1, .3), rnd(.15, .5), rnd(1), rnd(6), rnd(1)); }
        k.pop();
      },

      // ---------------------------------------------------------------- people: ordinary New Yorkers, police, firefighters
      person(x, z, ry = 0, o = {}) {
        if (!window.CH) return null;
        const role = o.role || '', into = o.into || S;
        let f; try { f = CH.figure(into, 'civilian', x, z, { y: o.y || 0, ry, pose: o.pose || 'stand', phase: o.phase ?? rnd(5), outfit: role ? 'uniform' : o.outfit ?? pick(['casual', 'tailored', 'student', 'crew', '', '', 'mj']), scale: o.scale || 1, lod: o.lod }); } catch (err) { return null; }
        const h = f.rig && f.rig.head, put = (g, m, px, py, pz, rx = 0) => { const me = new T.Mesh(g, m); me.position.set(px, py, pz); me.rotation.x = rx; h.add(me); return me; };
        if (role === 'cop') {
          dress(f, { '#645e48': '#1b2741', '#161922': '#1b2233', '#be6e1f': '#2b3346' });
          if (h) { put(G.cap, M.navy, 0, .16, -.005); put(G.peak, M.black, 0, .13, .13, .25); put(G.badge, M.brass, 0, .17, .135); }
        } else if (role === 'fire') {
          dress(f, { '#645e48': o.coat || '#2b2a26', '#161922': '#26251f', '#be6e1f': '#d8c23a' });
          if (h) { put(G.dome, o.helmet ? new T.MeshStandardMaterial({ color: o.helmet, roughness: .4 }) : M.helmet, 0, .1, 0); put(G.brim, M.helmet, 0, .1, -.03, .12); put(G.shield, M.brass, 0, .19, .125, -.2); }
          const tr = f.rig && f.rig.trunk; if (tr) for (const yy of [.2, .34]) { const b = new T.Mesh(G.band, M.hiviz); b.position.set(0, yy, 0); tr.add(b); }
        } else if (o.map) dress(f, o.map);
        return f;
      },
      // a loose crowd: n people around a point, facing (x1, z1) or wandering
      people(x, z, r, n, o = {}) { const out = []; for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (o.free && !o.free(px, pz)) continue; const ry = o.face ? Math.atan2(o.face[0] - px, o.face[1] - pz) + rnd(-.35, .35) : o.ry != null ? o.ry + rnd(-.5, .5) : rnd(6.3); out.push(k.person(px, pz, ry, { ...o, pose: o.poses ? pick(o.poses) : o.pose })); } return out; },

      // ---------------------------------------------------------------- air: smoke, dust, steam
      // [x, y, z, size (m), shade 0 black .. 1 white, alpha]
      smoke(list) { for (const p of list) puffs.push(p); },
      // a column leaning downwind: from (x, y, z), h tall, widening
      // solid: 1 draws it as faceted dark blobs (the look's veils cannot be darker than what is behind them)
      plume(x, y, z, h, o = {}) {
        if (o.solid) { const n = o.n || 18, w = o.wind || [.35, .1], s0 = o.size || 3, sh = o.shade ?? .12, was = cast; cast = false;
          for (let i = 0; i < n; i++) { const u = i / (n - 1), lean = u * u * h, sz = s0 * (1 + u * (o.spread ?? 3.2)) * rnd(.75, 1.2), g = Math.min(.5, sh + u * (o.fade ?? .22) + rnd(-.02, .02)); col.setRGB(g, g * .98, g * .95);
            for (let j = 0; j < (u < .5 ? 2 : 3); j++) add('matte', 'ball', '#' + col.getHexString(), x + w[0] * lean + rnd(-1, 1) * sz * .45, y + u * h + rnd(-.3, .3) * sz, z + w[1] * lean + rnd(-1, 1) * sz * .45, sz * rnd(.8, 1.3), sz * rnd(.7, 1.1), sz * rnd(.8, 1.3), rnd(1), rnd(6), rnd(1)); }
          cast = was; return; }
        const n = o.n || 14, w = o.wind || [.35, .1], s0 = o.size || 3, sh = o.shade ?? .12; for (let i = 0; i < n; i++) { const u = i / (n - 1), lean = u * u * h; puffs.push([x + w[0] * lean + rnd(-1, 1) * s0 * .3 * (1 + u * 2), y + u * h, z + w[1] * lean + rnd(-1, 1) * s0 * .3 * (1 + u * 2), s0 * (1 + u * (o.spread ?? 3.2)), sh + u * (o.fade ?? .25) + rnd(-.03, .03), (o.alpha ?? .5) * (1 - u * .75)]); }
      },
      // low dust lying over an area
      dust(x, z, r, n, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(6.3), d = Math.sqrt(R()) * r; puffs.push([x + Math.cos(a) * d, (o.y || .6) + rnd(o.h ?? 2.5), z + Math.sin(a) * d, rnd(o.size || 5, (o.size || 5) * 1.8), (o.shade ?? .72) + rnd(-.06, .06), (o.alpha ?? .16) * rnd(.6, 1)]); } },

      finish(name = 'still kit', parent) {
        const g = new T.Group(); g.name = name; g.userData.keep = true;
        for (const l of layers.values()) {
          if (!l.p.length) continue;
          const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(l.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(l.c, 3));
          const m = new T.Mesh(geo, mat(l.sf)); m.castShadow = l.cast; m.receiveShadow = l.sf !== 'lit'; m.name = name + ' ' + l.sf; if (l.sf === 'wet') m.renderOrder = 2; g.add(m);
        }
        layers.clear();
        if (puffs.length) {
          // by size, shade and density class: a Points material has one size, colour and opacity (and the look
          // finishes such veils by their uniform opacity, so nothing is kept in the vertices)
          const cls = new Map();
          for (const p of puffs) {
            const size = p[3] < 2.5 ? 1.6 : p[3] < 7 ? 4.5 : p[3] < 18 ? 11 : p[3] < 45 ? 28 : 70, sh = p[4] < .18 ? .09 : p[4] < .45 ? .3 : p[4] < .75 ? .62 : .88, al = Math.min(1, p[5] * p[3] / size), a = al < .2 ? .13 : al < .42 ? .3 : .58;
            const key = size + '|' + sh + '|' + a; if (!cls.has(key)) cls.set(key, { size, sh, a, pos: [] }); cls.get(key).pos.push(p[0], p[1], p[2]);
          }
          for (const c of cls.values()) {
            const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(c.pos, 3));
            const pm = new T.PointsMaterial({ map: K.smokeTex, size: c.size * 2.2, color: new T.Color(c.sh, c.sh * .985, c.sh * .96), opacity: c.a, transparent: true, depthWrite: false, sizeAttenuation: true });
            const pts = new T.Points(geo, pm); pts.name = name + ' smoke'; pts.renderOrder = 5; g.add(pts);
          }
          puffs = [];
        }
        if (parent) parent.add(g); else S.add(g); return g;
      },
    };
    return k;
  }
  const G = { cap: new T.CylinderGeometry(.135, .12, .07, 12), peak: new T.BoxGeometry(.2, .012, .08), badge: new T.BoxGeometry(.03, .035, .01), dome: new T.SphereGeometry(.14, 12, 8, 0, PI * 2, 0, PI / 2), brim: new T.CylinderGeometry(.2, .2, .012, 14), shield: new T.BoxGeometry(.05, .07, .012), band: new T.CylinderGeometry(.168, .168, .03, 12) };
  G.brim.scale(1, 1, 1.25);
  const sm = (c, r = .6, m = 0) => { const x = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); return K.shared ? K.shared(x) : x; };
  const M = { navy: sm('#141a2a', .6, .1), black: sm('#0b0d12', .3, .2), brass: sm('#d0b56a', .3, .9), helmet: sm('#16171a', .35, .1), hiviz: sm('#d9d24a', .5) };
  // ---------------------------------------------------------------- figures in a still
  // A figure is a few hundred small meshes over a rig, one material a colour. In a still nothing moves, so once the
  // scene is frozen every figure is baked where it stands into a few meshes, one per finish, with the colours in the
  // vertices; the parts stay in the graph (labels and anchors still find them) and are only hidden.
  // STK.hold(S) at the end of a builder: keeps the figures' plain parts out of the animated batcher and bakes them at
  // the still. Parts bake() cannot take (skin and armour with their own shader) stay with the batcher (lib.js rigs),
  // or a figure like the Hulk would be drawn part by part.
  function hold(S) {
    if (!K.still) return;
    S.scene.traverse(o => { if (o.rig) { o.userData.still = true; o.traverse(x => { if (plain(x)) x.userData.keep = true; }); } });
    const prev = S.onStill; S.onStill = t => { if (prev) prev(t); bake(S); };
  }
  const PLAIN = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'envMap', 'lightMap'];
  // What bake() can take: an opaque mesh with an unpatched standard material.
  const plain = x => {
    const m = x.material, g = x.geometry;
    return !!(x.isMesh && !x.isSkinnedMesh && !x.isInstancedMesh && !Array.isArray(m) && m && m.type === 'MeshStandardMaterial' && !m.transparent && m.opacity >= 1 && !m.wireframe && g && g.attributes.position && g.attributes.normal && !g.morphAttributes.position && m.onBeforeCompile === T.Material.prototype.onBeforeCompile);
  };
  function bake(S) {
    S.scene.updateMatrixWorld(true);
    const buckets = new Map(), v = new T.Vector3(), n3 = new T.Matrix3(), c = new T.Color();
    const shown = x => { for (let p = x; p; p = p.parent) if (!p.visible) return false; return true; };
    const take = x => {
      const m = x.material, g = x.geometry;
      if (!plain(x) || x.layers.mask === 0 || !shown(x)) return;
      const key = [m.roughness.toFixed(3), m.metalness.toFixed(3), m.emissive.getHexString(), m.emissiveIntensity, m.side, +m.flatShading, +x.castShadow, +x.receiveShadow, m.envMapIntensity, m.bumpScale, m.normalScale.x, ...PLAIN.map(k => m[k] ? m[k].uuid : '')].join('|');
      let b = buckets.get(key); if (!b) buckets.set(key, b = { m, x, p: [], n: [], c: [], u: [], uv: PLAIN.some(k => m[k]) });
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = m.vertexColors && g.attributes.color, I = g.index, E = x.matrixWorld, flip = E.determinant() < 0, cnt = I ? I.count : P.count;
      n3.getNormalMatrix(E);
      for (let i = 0; i < cnt; i++) {
        let j = i; if (flip) { const r = i % 3; j = r === 1 ? i + 1 : r === 2 ? i - 1 : i; }
        const a = I ? I.getX(j) : j;
        v.fromBufferAttribute(P, a).applyMatrix4(E); b.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, a).applyMatrix3(n3).normalize(); b.n.push(v.x, v.y, v.z);
        c.copy(m.color); if (C) { c.r *= C.getX(a); c.g *= C.getY(a); c.b *= C.getZ(a); } b.c.push(c.r, c.g, c.b);
        if (b.uv) b.u.push(U ? U.getX(a) : 0, U ? U.getY(a) : 0);
      }
      x.visible = false; x.userData.baked = true;
    };
    S.scene.traverse(o => { if (o.rig && o.userData.still) o.traverse(take); });
    if (!buckets.size) return null;
    const G0 = new T.Group(); G0.name = 'Figures (still)'; G0.userData.keep = true;
    for (const b of buckets.values()) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); if (b.uv) geo.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
      const m = b.m.clone(); m.color.set('#ffffff'); m.vertexColors = true;
      const me = new T.Mesh(geo, m); me.castShadow = b.x.castShadow; me.receiveShadow = b.x.receiveShadow; G0.add(me);
    }
    S.add(G0); return G0;
  }
  return { kit, dress, hold, bake };
})();
