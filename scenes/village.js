// 616 NYC • Avengers: Infinity War (2018). Ebony Maw and Cull Obsidian come down onto Greenwich Village for the
// Time Stone, here out of a ship of this site's own design, the Lantern Gate (lanternGate below; not the film's
// vessel). A late-morning sky full of dust: the tall lantern stands on its point over the roadway of Thompson
// Street, north of Bleecker, its beam set down on the asphalt; Maw holds cars in the air,
// Cull charges with his hammer, Strange and Wong throw up shields, Tony's nanotech Mark 50 closes over him
// and Bruce Banner, who cannot bring out the Hulk, stays back. Spider-Man swings in from the north.
(() => {
  'use strict';
  const { T, std, rng, C } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // Clear, bright late morning, sun in the south-east; dust and paper in the air thin the far city.
  P.village18 = { ...P.day, sky: { ...P.day.sky, top: '#4a7db6', mid: '#d6dbd6', bot: '#a59f92', sun: [.5, .62, .6], sunCol: '#fff0d4', fog: '#cfc8b6', near: 220, far: 2300 },
    li: { ...P.day.li, dir: [.5, .66, .56], sun: 2.75, hemi: 1.1, sunCol: '#fff0d6', sky: '#dfe6ee' }, lit: .1, exp: 1 };

  // ---------------------------------------------------------------- the Black Order
  // Both are re-cut from the shared articulated figures, so they move and light like every other figure:
  // Maw from the robed sorcerer rig (bald, long sleeves), Cull from the heavy brute rig (bone through hide).
  function recolor(root, map, hideFx) {
    root.traverse(o => {
      if (hideFx && (o.isSprite || (o.material && o.material.blending === T.AdditiveBlending) || o.geometry?.type === 'TorusGeometry')) { o.visible = false; return; }
      if (!o.isMesh || !o.material || !o.material.color) return;
      const k = o.material.color.getHexString(), to = map[k];
      if (to) { const m = o.material.clone(); m.color.set(to.c || to); if (to.r != null) m.roughness = to.r; if (to.m != null) m.metalness = to.m; o.material = m; }
    });
  }
  function skinOf(root) { let best = null; root.traverse(o => { if (o.isMesh && o.material?.color) { const k = o.material.color.getHexString(); if (k === 'bd805f') best = o.material; } }); return best; }
  // Ebony Maw: tall, narrow, ash-grey and noseless, in a long charcoal robe with a high draped collar.
  function maw(S, x, z, o = {}) {
    const f = CH.figure(S, 'wong', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'cast', scale: 1 });
    recolor(f, { '622d31': { c: '#2a2b30', r: .7 }, '382226': '#18191c', 'bd805f': { c: '#8d9192', r: .55 }, 'e2aa48': { c: '#6d6656', m: .4 }, '613b2b': '#26272b', '15171c': '#141518' }, true);
    f.scale.set(.86, 1.1, .86);
    // high collar and long mantle, hanging from the shoulders
    const robe = std('#26272c', .75), collar = new T.Mesh(new T.CylinderGeometry(.2, .26, .34, 14, 1, true, PI * .15, PI * 1.7), robe);
    collar.position.set(0, 1.5, -.02); collar.rotation.y = PI; collar.material.side = T.DoubleSide; f.add(collar);
    const mantle = new T.Mesh(new T.CylinderGeometry(.21, .33, 1.3, 16, 1, true, PI * .62, PI * .76), robe.clone()); mantle.material.side = T.DoubleSide;
    mantle.position.set(0, .86, -.04); f.add(mantle);
    f.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return f;
  }
  // Cull Obsidian: nearly three metres, a vast torso on a narrow waist and huge thighs, grey-brown hide
  // with bone breaking through, dark plate on the shoulders and belt, a hammer-axe on a long chain.
  function cull(S, x, z, o = {}) {
    const f = CH.figure(S, 'abomination', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'run', scale: .99 });
    recolor(f, { '777348': { c: '#57514b', r: .78 }, '938452': '#6d6458', 'c1ac76': '#c6bba0', '545939': '#2e2b28', '221f12': '#d07a2a' });
    const plate = std('#2c2a29', .45, .55), trimM = std('#6a5634', .4, .6);
    const add = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new T.Mesh(geo, m); q.position.set(px, py, pz); q.rotation.set(rx, ry, rz); q.scale.set(sx, sy, sz); q.castShadow = true; f.add(q); return q; };
    const shell = new T.SphereGeometry(1, 14, 10, 0, PI * 2, 0, PI / 2);
    for (const s of sides) { add(shell, plate, s * .33, 1.43, -.05, 0, 0, s * -.5, .2, .14, .2); add(shell, trimM, s * .33, 1.44, -.05, 0, 0, s * -.5, .21, .03, .21); }
    add(new T.CylinderGeometry(.24, .22, .16, 16), plate, 0, .88, .02, 0, 0, 0, 1.15, 1, .9);
    add(new T.BoxGeometry(.2, .26, .05), trimM, 0, .8, .2);
    // chest strap
    add(new T.BoxGeometry(.06, .7, .04), plate, 0, 1.2, .2, 0, 0, .7);
    // the hammer-axe: a heavy head on a short haft, chain looping back to the wrist
    const w = new T.Group(); w.position.set(.62, 1.05, .45); w.rotation.set(-.6, 0, -.3); f.add(w);
    const steel = std('#3a3d42', .35, .8), edge = std('#8d9298', .25, .9);
    w.add(Object.assign(new T.Mesh(new T.CylinderGeometry(.04, .045, .9, 8), steel), { castShadow: true }));
    const head = new T.Mesh(new T.BoxGeometry(.5, .26, .24), steel); head.position.y = .5; head.castShadow = true; w.add(head);
    const blade = new T.Mesh(new T.CylinderGeometry(.34, .34, .05, 20, 1, false, -PI / 3, PI * 2 / 3), edge); blade.rotation.set(half, 0, half); blade.position.set(.28, .5, 0); w.add(blade);
    for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.TorusGeometry(.045, .012, 5, 10), steel); l.position.set(-.05 * i, -.45 - .07 * i, .03 * Math.sin(i)); l.rotation.y = i % 2 ? half : 0; w.add(l); }
    return f;
  }
  // Bruce Banner in borrowed clothes: dark jacket and trousers, the shared civilian rig.
  function banner(S, x, z, o = {}) { return CH.figure(S, 'civilian', x, z, { ry: o.ry || 0, pose: o.pose || 'stand', outfit: 'tailored' }); }

  // ---------------------------------------------------------------- the Lantern Gate
  // An original vessel for this site: a tall lantern of three nested, faceted frames, each a lopsided polygon turned
  // and offset from the next, round an open core. The outer two hold still; the inner frame turns on its vertical
  // pins and the cage of light in the core turns the other way. Oxidised teal structure under bone-white ceramic
  // plates, with cold cyan and violet light chasing round the channel on the inside of every frame.
  // Local frame: y up, the outer frame in the XY plane (its face along Z), the core at the origin. Polygons are
  // counter-clockwise [x, y, beam scale]. All of it is six meshes: colour is per vertex, the motion is two group
  // rotations and one texture offset.
  const GATE = {
    outer: [[0, -90, .55], [14, -66, .8], [42, -8, 1], [51, 38, 1.15], [31, 79, 1], [5, 97, .7], [-12, 91, .75], [-36, 70, 1], [-53, 27, 1.15], [-40, -15, 1], [-12, -66, .8]],
    middle: [[0, -62, .7], [27, -31, .85], [33, 24, .95], [11, 64, .85], [-24, 53, .85], [-35, -3, .95], [-25, -37, .85]],
    inner: [[0, -46, .5], [17, -24, .6], [21, 12, .7], [7, 46, .55], [-7, 46, .55], [-21, 12, .7], [-17, -24, .6]],
    turn: .7, bottom: -100, top: 104,
  };
  // the beam's section (out from the frame's line, z), counter-clockwise: a ridge outside, a stepped channel inside
  const SECT = (() => { const h = [[5.2, .35], [3.4, 3.6], [.4, 5], [-2.4, 4.5], [-3.6, 3.5], [-3.6, 2.9], [-2.7, 2.7], [-2.7, 2.2], [-1.3, 1.9]]; return h.concat(h.slice().reverse().map(([n, z]) => [n, -z])); })();
  // the ceramic plates that ride over the outside of a beam (one flank; mirrored in z)
  const PLATE = [[.3, 5.5], [3.75, 3.95], [5.75, .7], [5, .5], [3.3, 3.5], [.3, 4.9]];

  class Facets {
    constructor() { this.P = []; this.N = []; this.U = []; this.C = []; }
    tri(a, b, c, col, ua, ub, uc) {
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
      this.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.N.push(nx, ny, nz); this.C.push(...col); } this.U.push(...ua, ...ub, ...uc);
    }
    quad(a, b, c, d, col, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) { this.tri(a, b, c, col, ua, ub, uc); this.tri(a, c, d, col, ua, uc, ud); }
    // a prism between two points: k sides, radii r0 and r1, closed at both ends
    rod(a, b, r0, r1, k, col) {
      const A = V(...a), d = V(...b).sub(A), L = d.length(); d.normalize();
      const e = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = e.clone().cross(d).normalize(), w = d.clone().cross(s);
      const at = (o, r, i) => { const q = i / k * 2 * PI; return o.clone().addScaledVector(s, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r).toArray(); }, B = V(...b);
      for (let i = 0; i < k; i++) {
        this.quad(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), col, [i / k, 0], [(i + 1) / k, 0], [(i + 1) / k, L / 24], [i / k, L / 24]);
        this.tri(a, at(A, r0, i + 1), at(A, r0, i), col, [0, 0], [0, 0], [0, 0]); this.tri(b, at(B, r1, i), at(B, r1, i + 1), col, [0, 0], [0, 0], [0, 0]);
      }
    }
    mesh(mat, shadow) {
      const g = new T.BufferGeometry();
      for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
      const m = new T.Mesh(g, mat); m.castShadow = !!shadow; m.receiveShadow = !!shadow; m.userData.dynamic = true; return m;
    }
  }
  const lin = (hex, k = 1) => { const c = new T.Color(hex).multiplyScalar(k); return [c.r, c.g, c.b]; };

  // One frame: beams mitred at the corners, plates over them, ribs across the channel and a light strip on its floor.
  function gateFrame(hull, lit, poly, o) {
    const n = poly.length, turn = o.turn || 0, ct = Math.cos(turn), sn = Math.sin(turn);
    const out = p => [p[0] * ct + p[2] * sn, p[1], -p[0] * sn + p[2] * ct];
    const edge = poly.map((p, k) => { const q = poly[(k + 1) % n], x = q[0] - p[0], y = q[1] - p[1], L = Math.hypot(x, y); return { L, nx: y / L, ny: -x / L }; });
    const mit = poly.map((p, k) => { const a = edge[(k + n - 1) % n], b = edge[k], x = a.nx + b.nx, y = a.ny + b.ny, l = x * x + y * y; return [2 * x / l, 2 * y / l]; });
    const at = (k, [d, z]) => { const p = poly[k % n], m = mit[k % n], s = p[2]; return [p[0] + m[0] * d * s, p[1] + m[1] * d * s, z * s]; };
    const on = (k, f, c) => { const a = at(k, c), b = at(k + 1, c); return out([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); };
    const total = edge.reduce((a, e) => a + e.L, 0), per = Math.round(total / o.gap), R = rng(o.seed);
    const deep = lin('#2f6f70'), dark = lin('#173c42'), bone = lin('#e6dfcf'), bone2 = lin('#c9c4b4');
    let run = 0;
    for (let k = 0; k < n; k++) {
      const L = edge[k].L, m = SECT.length; let w = 0;
      for (let i = 0; i < m; i++) {
        const a = SECT[i], b = SECT[(i + 1) % m], dw = Math.hypot(b[0] - a[0], b[1] - a[1]), inside = a[0] < -2 || b[0] < -2;
        hull.quad(on(k, 0, a), on(k, 1, a), on(k, 1, b), on(k, 0, b), inside ? dark : deep, [run / 24, w / 24], [(run + L) / 24, w / 24], [(run + L) / 24, (w + dw) / 24], [run / 24, (w + dw) / 24]); w += dw;
      }
      // plates: two or three to a beam, their ends cut on a slant, the odd one missing
      const parts = Math.max(1, Math.round(L / 17));
      for (let j = 0; j < parts; j++) for (const s of sides) {
        if (R() < .1) continue;
        const f0 = (j + .07) / parts, f1 = (j + .93) / parts, sl = z => 1.6 * (Math.abs(z) / 5 - .5) / L, col = R() < .25 ? bone2 : bone, q = PLATE.length;
        const pt = (f, i) => { const c = PLATE[i % q]; return on(k, f + (f === f0 ? 1 : -1) * sl(c[1]), [c[0], c[1] * s]); };
        for (let i = 0; i < q; i++) { const A = pt(f0, i), B = pt(f1, i), Cc = pt(f1, i + 1), D = pt(f0, i + 1), u0 = (run + f0 * L) / 24, u1 = (run + f1 * L) / 24, v0 = i * .13, v1 = v0 + .13;
          if (s < 0) hull.quad(A, B, Cc, D, col, [u0, v0], [u1, v0], [u1, v1], [u0, v1]); else hull.quad(A, D, Cc, B, col, [u0, v0], [u0, v1], [u1, v1], [u1, v0]); }
        for (const f of [f0, f1]) for (const [a, b, c, d] of [[0, 1, 4, 5], [1, 2, 3, 4]]) { const Q = [pt(f, a), pt(f, b), pt(f, c), pt(f, d)]; if ((f === f0) === (s > 0)) Q.reverse(); hull.quad(...Q, bone2); }
      }
      // ribs across the channel, standing over the strip of light
      const ribs = Math.floor(L / o.rib);
      for (let j = 1; j < ribs; j++) {
        const f = j / ribs, h = .28 / L, c = [[-2.9, 2.6], [-2.9, -2.6], [-2.2, -2.6], [-2.2, 2.6]], a = c.map(x => on(k, f - h, x)), b = c.map(x => on(k, f + h, x));
        for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; hull.quad(a[i], a[e], b[e], b[i], dark); }
        hull.quad(a[3], a[2], a[1], a[0], dark); hull.quad(...b, dark);
      }
      // light: a strip on the channel's floor and a hairline on each lip; u counts whole chases round the frame
      const u0 = run / total * per * o.dir, u1 = (run + L) / total * per * o.dir;
      for (const [d, z0, z1, c] of [[-1.42, -.95, .95, o.light], [-3.66, 2.95, 3.4, o.lip], [-3.66, -3.4, -2.95, o.lip]])
        lit.quad(on(k, 0, [d, z0]), on(k, 0, [d, z1]), on(k, 1, [d, z1]), on(k, 1, [d, z0]), c, [u0, .2], [u0, .8], [u1, .8], [u1, .2]);
      run += L;
    }
  }

  // Ceramic scribing: a slanted lattice of hairlines, inlaid marks and salt streaks. Neutral, so it tints either colour.
  let glazeT = null, chaseT = null;
  function glazeTex() {
    if (glazeT) return glazeT;
    const R = rng(616);
    glazeT = K.tex(K.cv(1024, 1024, g => {
      g.fillStyle = '#dedede'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const v = 175 + R() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.14)`; g.fillRect(R() * 1024, R() * 1024, 1 + R() * 2, 1 + R() * 2); }
      g.lineWidth = 2;
      for (let j = 0; j < 8; j++) for (let i = -2; i < 10; i++) {
        const x = i * 128 + (j % 2) * 64, y = j * 128, a = .22 + R() * .3;
        g.strokeStyle = `rgba(18,30,34,${a})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 64, y + 128); g.stroke();
        if (R() < .55) { g.beginPath(); g.moveTo(x + 20, y + 40); g.lineTo(x + 148, y + 40); g.stroke(); }
        if (R() < .3) { g.fillStyle = 'rgba(18,40,44,.3)'; g.beginPath(); g.moveTo(x + 50, y + 60); g.lineTo(x + 92, y + 60); g.lineTo(x + 104, y + 84); g.lineTo(x + 62, y + 84); g.fill(); }
      }
      for (let i = 0; i < 46; i++) { const x = R() * 1024, y = R() * 800, h = 80 + R() * 220, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(40,74,70,.2)'); q.addColorStop(1, 'rgba(40,74,70,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + R() * 14, h); }
    }));
    glazeT.wrapS = glazeT.wrapT = T.RepeatWrapping; glazeT.anisotropy = 8;
    return glazeT;
  }
  // One chase of light: a bright head, a long tail and a few beads, on a low steady glow.
  function chaseTex() {
    if (chaseT) return chaseT;
    chaseT = K.tex(K.cv(512, 8, g => {
      g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, 512, 8);
      const q = g.createLinearGradient(150, 0, 440, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.75, 'rgba(255,255,255,.55)'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(150, 0, 290, 8);
      g.fillStyle = '#fff'; for (const x of [30, 62, 94]) g.fillRect(x, 0, 14, 8);
    }));
    chaseT.wrapS = chaseT.wrapT = T.RepeatWrapping; chaseT.anisotropy = 8;
    return chaseT;
  }

  function lanternGate(S) {
    const g = new T.Group(); g.name = 'Lantern Gate';
    const map = glazeTex(), chase = chaseTex();
    const hullM = std('#ffffff', .46, .28, { map, bumpMap: map, bumpScale: .02, vertexColors: true, envMapIntensity: 1.1 });
    const litM = new T.MeshBasicMaterial({ color: '#ffffff', map: chase, vertexColors: true, side: T.DoubleSide, fog: false });
    const cyan = lin('#62e4ff', 5), violet = lin('#a070ff', 6), pale = lin('#c9f4ff', 3), teal = lin('#2f6f70'), dark = lin('#173c42'), bone = lin('#e6dfcf');
    // the still frames, the pins and struts that hang one in the other, and the emitter under the point
    const hull = new Facets(), lit = new Facets();
    gateFrame(hull, lit, GATE.outer, { seed: 31, rib: 3.4, gap: 52, dir: 1, light: cyan, lip: pale });
    gateFrame(hull, lit, GATE.middle, { seed: 47, rib: 3, gap: 44, dir: -1, light: violet, lip: violet, turn: GATE.turn });
    hull.rod([0, -87, 0], [0, -63, 0], 2.6, 1.2, 6, teal); hull.rod([-3, 92, 0], [0, 61, 0], 1.6, 3, 6, teal);
    hull.rod([0, -62, 0], [0, -47, 0], 2.4, 1, 6, bone); hull.rod([0, 60, 0], [0, 48, 0], 2.4, 1, 6, bone);
    const c = Math.cos(GATE.turn), s = Math.sin(GATE.turn), mid = (x, y) => [x * c, y, -x * s];
    for (const [a, b] of [[[47, 38], [32, 24]], [[44, 6], [31, 2]], [[-49, 27], [-33, 8]], [[-38, -10], [-31, -16]]]) for (const z of sides) hull.rod([a[0], a[1], z * 2.4], mid(b[0], b[1] + z * 3), 1.1, .7, 5, teal);
    hull.rod([0, -90, 0], [0, -98, 0], 4.6, 3, 6, dark); hull.rod([0, -93, 0], [0, -95, 0], 5.4, 5, 6, bone);
    lit.rod([0, -97.6, 0], [0, -99.6, 0], 2.7, 1.5, 6, lin('#d6fbff', 2.4));
    g.add(hull.mesh(hullM, true), lit.mesh(litM));
    // the inner frame, turning on its pins
    const inner = new T.Group(), ih = new Facets(), il = new Facets();
    gateFrame(ih, il, GATE.inner, { seed: 59, rib: 2.4, gap: 34, dir: 1, light: cyan, lip: violet });
    ih.rod([0, -45, 0], [0, -33, 0], 1.6, .7, 6, teal); ih.rod([0, 45, 0], [0, 37, 0], 1.6, .7, 6, teal);
    inner.add(ih.mesh(hullM, true), il.mesh(litM)); g.add(inner);
    // the lantern in the open core: six ribbons of light wound round nothing, and the hoops they pass through
    const core = new T.Group(), cl = new Facets(), y0 = -33, y1 = 37, rad = f => 2 + 11 * Math.sin(PI * f) ** .7, N = 40;
    const rib = (a, f, dw) => { const q = a + f * 2.3 + dw, r = rad(f); return [Math.cos(q) * r, y0 + (y1 - y0) * f, Math.sin(q) * r]; };
    for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI, w = k % 2 ? .07 : .13, col = k % 2 ? violet : cyan;
      for (let i = 0; i < N; i++) { const f = i / N, e = (i + 1) / N; cl.quad(rib(a, f, -w), rib(a, f, w), rib(a, e, w), rib(a, e, -w), col, [f * 2, .2], [f * 2, .8], [e * 2, .8], [e * 2, .2]); } }
    for (const f of [.2, .5, .8]) for (let i = 0; i < 6; i++) { const p = (j, d) => { const q = j / 6 * 2 * PI, r = rad(f) + .5; return [Math.cos(q) * r, y0 + (y1 - y0) * f + d, Math.sin(q) * r]; }; cl.quad(p(i, -.3), p(i + 1, -.3), p(i + 1, .3), p(i, .3), pale, [i / 6, .2], [(i + 1) / 6, .2], [(i + 1) / 6, .8], [i / 6, .8]); }
    core.add(cl.mesh(litM)); g.add(core);
    const halo = new T.PointLight('#8fdcff', 9, 160, 1.2); g.add(halo);
    const bloom = K.glow(S, '#8fd8ff', 74, 0, 2, 0, .3); g.add(bloom);
    S.up(t => { inner.rotation.y = -t * .32; core.rotation.y = t * .9; chase.offset.x = -(t * .34) % 1; });
    g.userData = { bottom: GATE.bottom, outer: GATE.top };
    return g;
  }

  // a blue street banner (blank event-style lettering, no real artwork), and a ONE WAY sign
  let bannerT = null, oneWayT = null;
  function bannerTex() {
    return bannerT || (bannerT = K.tex(K.cv(96, 240, g => {
      const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#3d68b0'); gr.addColorStop(1, '#203e78'); g.fillStyle = gr; g.fillRect(0, 0, 96, 240);
      g.fillStyle = 'rgba(235,242,255,.85)'; g.fillRect(14, 28, 68, 7); g.fillRect(20, 42, 56, 7); g.fillRect(24, 56, 48, 4);
      g.fillStyle = '#9fd0ff'; g.beginPath(); g.arc(48, 150, 26, 0, 2 * Math.PI); g.fill(); g.fillStyle = '#16294f'; g.fillRect(0, 196, 96, 44);
    })));
  }
  function oneWayTex() {
    return oneWayT || (oneWayT = K.tex(K.cv(240, 84, g => {
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 240, 84); g.fillStyle = '#111'; g.fillRect(4, 4, 232, 76); g.fillStyle = '#f4f4f0';
      g.beginPath(); g.moveTo(14, 42); g.lineTo(50, 14); g.lineTo(50, 30); g.lineTo(226, 30); g.lineTo(226, 54); g.lineTo(50, 54); g.lineTo(50, 70); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 140, 43);
    })));
  }
  // ---------------------------------------------------------------- the beam
  // A cold white shaft from the emitter to the roadway, cyan then violet at its fringes, to match the ship's light. level(): 0..1, idle to full (the descent).
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z); grp.name = 'beam';
    const add = (col, op) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    // the shaft: four nested shells in one mesh, each one's strength carried in its vertex colour
    const shaft = new Facets(), seg = 40;
    for (const [r0, r1, col, op] of [[1.3, 1.05, '#eefcff', .22], [3.6, 3, '#a4ecff', .06], [6.4, 4.8, '#86c4ff', .026], [11, 7, '#9a80ff', .012]])
      for (let i = 0; i < seg; i++) { const p = (j, r, y) => { const q = j / seg * 2 * PI; return [Math.cos(q) * r, y, Math.sin(q) * r]; }; shaft.quad(p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r1, h), p(i, r1, h), lin(col, op)); }
    const shaftM = add('#ffffff', 1); shaftM.vertexColors = true; grp.add(shaft.mesh(shaftM));
    // pulses travelling down it: evenly spaced hoops in one mesh, stepped on by one spacing
    const hoops = new Facets(), PN = 7;
    for (let k = 0; k < PN; k++) for (let i = 0; i < seg; i++) { const y = h * k / PN, r = 4.4 - 1.2 * k / PN, p = (j, d) => { const q = j / seg * 2 * PI; return [Math.cos(q) * d, y, Math.sin(q) * d]; }; hoops.quad(p(i, r * .9), p(i + 1, r * .9), p(i + 1, r), p(i, r), [1, 1, 1]); }
    const pulse = hoops.mesh(add('#cdf4ff', .35)); grp.add(pulse);
    // motes
    const n = 700, pos = new Float32Array(n * 3), seed = [], R = rng(18);
    for (let i = 0; i < n; i++) seed.push([R() * 6.283, .3 + R() * R() * 5.5, R()]);
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const pm = new T.PointsMaterial({ map: K.dotTex, color: '#d2f4ff', size: .6, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
    grp.add(new T.Points(pg, pm));
    // the pool on the road and ripples running out from it
    const pool = new T.Mesh(new T.CircleGeometry(7, 48), add('#9fe6ff', .45)); pool.rotation.x = -half; pool.position.y = .12; grp.add(pool);
    const rip = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.RingGeometry(.9, 1, 48), add('#b4e8ff', .3)); m.rotation.x = -half; m.position.y = .15 + i * .01; grp.add(m); rip.push(m); }
    const Lg = new T.PointLight('#9fe2ff', 6, 60, 1.4); Lg.position.y = 4; grp.add(Lg);
    const Le = new T.PointLight('#a8dcff', 6, 70, 1.3); Le.position.y = h - 6; grp.add(Le);
    S.add(grp);
    const footGlow = K.glow(S, '#b4ecff', 20, x, y0 + 2, z, .45), topGlow = K.glow(S, '#dcf6ff', 20, x, top - .5, z, .4);
    let level = .35;
    S.up(t => {
      const f = (.88 + .12 * Math.sin(t * 9) * Math.sin(t * 3.1)) * (.25 + .75 * level);
      shaftM.opacity = f;
      const down = level > .6;
      for (let i = 0; i < n; i++) {
        const [a, r, p] = seed[i], u = down ? 1 - (p + t * .07) % 1 : (p + t * .05) % 1, rr = r * (1 + .25 * Math.sin(t + p * 9));
        pos[i * 3] = Math.cos(a + t * .6) * rr; pos[i * 3 + 1] = u * h; pos[i * 3 + 2] = Math.sin(a + t * .6) * rr;
      }
      pg.attributes.position.needsUpdate = true; pm.opacity = .35 + .35 * level;
      pulse.position.y = h / PN * (1 - t * .63 % 1); pulse.material.opacity = .26 * level;
      rip.forEach((m, i) => { const u = (i / 3 + t * .35) % 1, r = 6 + u * 22; m.scale.set(r, r, 1); m.material.opacity = .32 * (1 - u) * (.3 + .7 * level); });
      pool.material.opacity = .14 + .16 * level;
      Lg.intensity = 1 + 1.6 * level * f; Le.intensity = 1 + 1.6 * level;
      footGlow.material.opacity = .14 + .16 * level; topGlow.material.opacity = .14 + .16 * level; topGlow.scale.setScalar(15 + 9 * level);
    });
    grp.userData.level = v => { level = v; };
    return grp;
  }

  // ---------------------------------------------------------------- dust round the ship
  // The ship draws the street's dust and litter up to it: a twisting updraft that climbs between the housefronts and
  // opens out above the roofs, a slow drum of grit turning round the frames, low dust banks along the street under it,
  // and haze hanging round the point. The grit and the haze are still points in a turning group.
  function shipDust(S, q, at, F) {
    const R = rng(1804), dust = new T.Color('#cdbfa6'), smoke = K.smokeTex || K.dotTex;
    const cloud = (parent, list, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); const m = new T.Points(g, new T.PointsMaterial({ transparent: true, depthWrite: false, ...o })); parent.add(m); return m; };
    // how far out a lifted thing swings at height y: inside the roadway below the roofs (about 25 m), free above them
    const reach = (r, y) => Math.min(r, 3.5) + r * Math.max(0, y - 28) / 75;
    const n1 = 600, s1 = []; for (let i = 0; i < n1; i++) s1.push([R() * 6.283, 1 + R() * 40, R(), .4 + R()]);
    const up = cloud(S, new Array(n1 * 3).fill(0), { map: K.dotTex, color: dust, size: .9, opacity: .55 }), p1 = up.geometry.attributes.position; up.frustumCulled = false;
    const grit = [], haze = [], bank = [];
    for (let i = 0; i < 1000; i++) { const a = R() * 6.283, r = 24 + R() * 44; grit.push(Math.cos(a) * r, -58 + R() * 140, Math.sin(a) * r); }
    for (let i = 0; i < 24; i++) { const a = R() * 6.283, r = 10 + R() * 45; haze.push(Math.cos(a) * r, -62 + R() * 40, Math.sin(a) * r); }
    const drum = cloud(q, grit, { map: K.dotTex, color: '#d5dcd8', size: 1.3, opacity: .4 }), mist = cloud(q, haze, { map: smoke, color: '#ccd2d0', size: 80, opacity: .025 });
    for (let i = 0; i < 26; i++) bank.push(...at(F[0] + (R() - .5) * 12, 3 + R() * 10, F[1] - 90 + R() * 150));
    cloud(S, bank, { map: smoke, color: '#d3d0c6', size: 48, opacity: .15 });
    // litter and chunks lifting into the updraft
    const ch = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), std('#ffffff', .9), 50), cd = [], m = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), sv = new T.Vector3(), pv = new T.Vector3();
    for (let i = 0; i < 50; i++) { cd.push([R() * 6.283, 2 + R() * 30, R(), .2 + R() * .7]); ch.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'][i % 5])); }
    ch.frustumCulled = false; S.add(ch);
    const foot = at(F[0], 0, F[1]);
    S.up(t => {
      for (let i = 0; i < n1; i++) { const [a, r, p, sp] = s1[i], u = (p + t * .025 * sp) % 1, y = u * u * 98, rr = reach(r, y), aa = a + t * .25 * sp + u * 5; p1.setXYZ(i, foot[0] + Math.cos(aa) * rr, y, foot[2] + Math.sin(aa) * rr); }
      p1.needsUpdate = true;
      for (let i = 0; i < 50; i++) {
        const [a, r, p, k0] = cd[i], u = (p + t * .02) % 1, y = 1 + u * 96, aa = a + t * .3 + u * 4, rr = reach(r, y), k = k0 * Math.min(1, (1 - u) * 6);
        ee.set(t * .7 + p * 9, t * .5 + p * 4, p); qq.setFromEuler(ee); pv.set(foot[0] + Math.cos(aa) * rr, y, foot[2] + Math.sin(aa) * rr); sv.set(k, k * (i % 5 === 4 ? .08 : .45), k); ch.setMatrixAt(i, m.compose(pv, qq, sv));
      }
      ch.instanceMatrix.needsUpdate = true;
      drum.rotation.y = t * .05; mist.rotation.y = -t * .02;
    });
  }

  // ---------------------------------------------------------------- the scene
  SC.village.data = 'sanctum';
  SC.village.build = async function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, ry = Math.atan2(-Sx.t[1], Sx.t[0]);
    await SC._h.pause();
    // Thompson Street's centreline (u, measured on the road polygons) and the heroes' line on Bleecker at its corner.
    // The ship hangs over the middle of that roadway (kerbs at u 147.75 and 155.5), half a block short of West 3rd
    // Street at v = RV. The roofs along that block are 27 m or lower; below 45 m only the narrow point is there.
    const TU = 151.75, RV = 150, FRONT = 150;
    S.streetCut = [[...st(45, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6], [...st(172, 0, 0).filter((_, i) => i !== 1), 34], [...st(TU, 0, 40).filter((_, i) => i !== 1), 26]];
    const B = await SC._h.baseA(S, D, 'village18', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 330, at: st(150, 0, 0) });
    await SC._h.pause();
    // Bleecker Street and Washington Square are the city's own (districts/greenwich.js); the stretch under the ship is left
    // clear for this scene's wrecks. The Sanctum comes from the MCU registry.
    const under = st(172, 0, 0), thom = st(TU, 0, 55), low = st(TU, 0, RV);
    K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'], clear: [[under[0], under[2], 60], [thom[0], thom[2], 50], [low[0], low[2], 45]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .15 }) || {}).windowDisc;
    const A = SANCTUM.kit(S), R = rng(2018);

    await SC._h.pause();
    // --- the ship, its point 30 m over the roadway and its outer frame square across the street, so it faces the
    // corner. It holds station with a slow heave.
    const q = lanternGate(S), qc = st(TU, 30 - q.userData.bottom, RV);
    q.position.set(...qc); q.rotation.y = ry; S.add(q);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .25) * 1.2; q.rotation.z = Math.sin(t * .11) * .004; });
    const bp = st(TU, 0, RV), bm = beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom + .3);
    shipDust(S, q, st, [TU, RV]);

    await SC._h.pause();
    // --- wrecked and thrown cars between the two sides
    const wreck = [[126, -2.6, .5, 0], [131, 2.6, -.9, 0], [158.5, -4.6, 2.6, PI], [171, 5.4, .2, 0], [176, -5.2, .9, 0], [208, 3.6, -.6, 0], [216, -3.6, 1.9, 0]];
    wreck.forEach(([u, v, a, roll], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, ['sedan', 'taxi', 'suv', 'nv200', 'sedan', 'van', 'sedan'][i], x, z, ry + a, SANCTUM.CAR[i % SANCTUM.CAR.length], { rz: roll }); });
    await SC._h.pause();
    // parked cars along the curbs east of Thompson, left where they were
    for (let u = 162; u < 228; u += 6.3) for (const v of [Sx.curbN - 1.15, Sx.curbS + 1.15]) { if (R() < .3) continue; const [x, , z] = st(u, 0, v); SANCTUM.car(A, R() < .2 ? 'taxi' : R() < .3 ? 'suv' : 'sedan', x, z, ry + (R() - .5) * .3, SANCTUM.CAR[Math.floor(R() * 11)]); }
    await SC._h.pause();
    // debris: asphalt slabs, bricks, paper
    for (let i = 0; i < 160; i++) { const u = 146 + R() * 76, v = (R() - .5) * 16, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    for (let i = 0; i < 80; i++) { const u = 100 + R() * 130, v = (R() - .5) * 18, [x, , z] = st(u, 0, v); A.box('#ece8dc', x, .02, z, .3, .005, .22, 'cloth', 0, R() * 3, 0); }
    await SC._h.pause();
    // Thompson Street north of the corner, where they come down: two wrecks, slabs and paper
    [[TU - 2.2, 48, .3, 'taxi'], [TU + 2.3, 63, -.4, 'sedan']].forEach(([u, v, a, k], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, k, x, z, ry + half + a, SANCTUM.CAR[(i + 3) % SANCTUM.CAR.length]); });
    for (let i = 0; i < 120; i++) { const u = TU + (R() - .5) * 7, v = 10 + R() * 90, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    await SC._h.pause();
    // street furniture at the corner, after the film frame: light poles with blue banners, a ONE WAY sign, and the
    // corner's traffic signal on its mast arm (the head swings in the ship's wind, below)
    const pole = (u, v, h) => { const [x, , z] = st(u, 0, v); A.cyl('#3b3f3d', x, h / 2, z, .11, h, 'metal', 0, 0, 10); A.cyl('#3b3f3d', x, .25, z, .2, .5, 'metal', 0, 0, 10); return [x, z]; };
    const banner = (u, v, y) => { const bt = bannerTex(), m = new T.Mesh(new T.PlaneGeometry(.75, 1.9), new T.MeshStandardMaterial({ map: bt, roughness: .8, side: T.DoubleSide }));
      const [x, , z] = st(u + (u < TU ? .45 : -.45), 0, v); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; S.add(m); return m; };
    pole(147.2, 12, 8.5); pole(156.6, 34, 8.5); pole(147.2, 62, 8.5); pole(156.6, 86, 8.5);
    const banners = [banner(147.2, 12, 5.4), banner(156.6, 34, 5.4), banner(147.2, 62, 5.4), banner(156.6, 86, 5.4)];
    { const sg = new T.Mesh(new T.PlaneGeometry(.92, .32), new T.MeshStandardMaterial({ map: oneWayTex(), roughness: .6, side: T.DoubleSide })); const [x, , z] = st(156.6, 0, 33.85); sg.position.set(x, 2.7, z); sg.rotation.y = ry; S.add(sg); }
    const mast = pole(157.2, 11, 6.8); { const c = st(151.4, 6.6, 11); A.box('#3b3f3d', c[0], 6.6, c[2], 11.6, .16, .16, 'metal', 0, ry, 0); }
    const sig = new T.Group(); { const Ak = SANCTUM.kit({ add: m => sig.add(m) });
      for (const a of [0, PI / 2, PI, -PI / 2]) { const dx = Math.sin(a) * .26, dz = Math.cos(a) * .26; Ak.box('#b5672e', dx, -.62, dz, .34, 1.05, .34, 'matte', 0, a, 0); for (let k = 0; k < 3; k++) Ak.cyl(k === 0 ? '#ff3a24' : '#2a1a12', dx * 1.75, -.28 - k * .34, dz * 1.75, .1, .05, k === 0 ? 'lit' : 'matte', PI / 2, 0, 10); }
      Ak.box('#3b3f3d', 0, -.04, 0, .06, .1, .06, 'metal'); Ak.finish(false); }
    { const c = st(153.5, 0, 11); sig.position.set(c[0], 6.52, c[2]); sig.rotation.y = ry; S.add(sig); }
    await SC._h.pause();
    // grey dust and paper blowing down Thompson toward the corner, and banks of dust rolling along it
    const pn = 240, paper = new T.InstancedMesh(new T.PlaneGeometry(.28, .21), new T.MeshStandardMaterial({ color: '#eae6da', roughness: .9, side: T.DoubleSide }), pn), pd = [];
    for (let i = 0; i < pn; i++) pd.push([TU + (R() - .5) * 14, R() * 150, R() * R() * 14, R(), .6 + R() * .8]);
    S.add(paper);
    const gn = 2600, gp = new Float32Array(gn * 3), gd = [];
    for (let i = 0; i < gn; i++) gd.push([TU + (R() - .5) * 18, R() * 160, R() * R() * 22, R()]);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gp, 3));
    S.add(new T.Points(gg, new T.PointsMaterial({ color: '#6d6a64', map: K.dotTex, size: .16, transparent: true, opacity: .75, depthWrite: false })));
    const bn = 40, bk = new Float32Array(bn * 3), bd = [];
    for (let i = 0; i < bn; i++) bd.push([TU + (R() - .5) * 12, R() * 170, 2 + R() * 14, R()]);
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bk, 3));
    S.add(new T.Points(bg, new T.PointsMaterial({ color: '#a9a49b', map: K.smokeTex || K.dotTex, size: 26, transparent: true, opacity: .2, depthWrite: false })));
    { const pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), one = V(1, 1, 1);
      S.up(t => {
        for (let i = 0; i < pn; i++) { const [u, v0, y, p, s] = pd[i], v = 150 - ((150 - v0 + t * (5 + p * 7)) % 160), [x, , z] = st(u + Math.sin(t * .7 + p * 20) * 2, 0, v);
          pe.set(t * (2 + p * 3) + p * 9, t * 1.3 + p * 4, t * (1.5 + p) + p); pq.setFromEuler(pe); paper.setMatrixAt(i, pm.compose(V(x, .1 + y * (.6 + .4 * Math.sin(t * 1.1 + p * 7) ** 2), z), pq, one.set(s, s, s))); }
        paper.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < gn; i++) { const [u, v0, y, p] = gd[i], v = 160 - ((160 - v0 + t * (9 + p * 9)) % 170), [x, , z] = st(u + Math.sin(t + p * 30) * 1.5, 0, v); gp[i * 3] = x; gp[i * 3 + 1] = .2 + y + Math.sin(t * 1.7 + p * 11) * .8; gp[i * 3 + 2] = z; }
        gg.attributes.position.needsUpdate = true;
        for (let i = 0; i < bn; i++) { const [u, v0, y, p] = bd[i], v = 170 - ((170 - v0 + t * (2 + p * 2)) % 180), [x, , z] = st(u, 0, v); bk[i * 3] = x; bk[i * 3 + 1] = y; bk[i * 3 + 2] = z; }
        bg.attributes.position.needsUpdate = true;
        sig.rotation.z = 1.05 + Math.sin(t * 1.9) * .12 + Math.sin(t * 4.3) * .04; sig.rotation.x = Math.sin(t * 1.3) * .15;
        banners.forEach((b, i) => { b.rotation.x = .25 + Math.sin(t * 3 + i) * .18; });
      });
    }
    A.finish(true);

    await SC._h.pause();
    // --- cars Maw is holding in the air, turning slowly
    const lifted = [];
    for (const [u, v, y, k] of [[TU + 2.2, 24, 7.5, 'sedan'], [TU - 3, 28, 11.5, 'taxi'], [TU + 3.2, 16, 4.6, 'suv']]) {
      const g = new T.Group(); const Ak = SANCTUM.kit({ add: m => g.add(m) }); SANCTUM.car(Ak, k, 0, 0, 0, SANCTUM.CAR[Math.floor(R() * 11)]); Ak.finish(true);
      const [x, , z] = st(u, 0, v), r0 = [R() - .5, ry + R() * 2, R() - .5]; g.position.set(x, y, z); g.rotation.set(...r0); S.add(g); lifted.push([g, y, R() * 6, r0]);
    }
    const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 0), std('#fff', .9), 40), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler();
    const cdat = []; for (let i = 0; i < 40; i++) { cdat.push([TU + (R() - .5) * 10, 14 + R() * 20, 1 + R() * 12, .15 + R() * .5, R() * 6]); chunks.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90'][i % 4])); }
    chunks.castShadow = true; S.add(chunks);
    await SC._h.pause();
    // --- the arrival, on the camera loop's clock: Maw and Cull come down the beam from the emitter, step out to their
    // places, Maw lifts the cars; at the end of the loop the beam flares and takes them back up. A pinned camera beat
    // (?beat=) holds the moment it shows: 1 the descent, 2 just under the emitter, any other one the fight.
    const LOOP = 9 + 7 * 13, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
    const pin = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('beat') : null;
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = t => pin != null ? ({ 1: 11, 2: 6 }[pin] ?? 55) : still ? 55 : t % LOOP;
    const order = { maw: null, cullDown: null, cull: null };
    await SC._h.pause();
    // a point a fraction f of the way along a polyline of world points (down Thompson from the beam's foot)
    const along = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { L.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); tot += L[i - 1]; }
      let d = f * tot, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; } const k = L[i] ? Math.min(1, d / L[i]) : 1; return [mix(pts[i][0], pts[i + 1][0], k), 0, mix(pts[i][2], pts[i + 1][2], k)]; };
    S.up(t => {
      const u = clock(t), hold = ss(u, 46, 50) * (1 - ss(u, LOOP - 4, LOOP - .5));
      const fall = 1 - ss(u, 3, 23), walk = ss(u, 23, 46), shown = Math.max(.001, ss(u, 0, 2.5) * (1 - ss(u, LOOP - 2.5, LOOP - .2)));
      bm.userData.level(Math.max(.35, 1 - ss(u, 22, 28), ss(u, LOOP - 3.5, LOOP - 1)));
      const yTop = qc[1] + q.userData.bottom - 4.5;
      if (order.maw) { const [g, path] = order.maw, p = along(path, walk); g.position.set(p[0], mix(.4, yTop, fall) * (1 - walk) + .4 * walk, p[2]); g.scale.set(.86 * shown, 1.1 * shown, .86 * shown); }
      if (order.cullDown) { const [g, s0] = order.cullDown; g.visible = u < 23; g.position.set(s0[0], mix(0, yTop - 1, fall), s0[2]); g.scale.setScalar(.99 * shown); }
      if (order.cull) { const [g, path] = order.cull, p = along(path, walk); g.visible = u >= 23; g.position.set(p[0], 0, p[2]); g.scale.setScalar(.99 * shown); }
      lifted.forEach(([g, y, p, r0], i) => { g.position.y = mix(0, y + Math.sin(t * .8 + p) * .6, hold); g.rotation.set(r0[0] * hold + Math.sin(t * .5 + p) * .4 * hold, r0[1] + t * .12 * (i % 2 ? 1 : -1) * hold, r0[2] * hold); });
      cdat.forEach(([u0, v, y, s, p], i) => { const [x, , z] = st(u0, 0, v); ce.set(t * .3 + p, t * .2 + p, p); cq.setFromEuler(ce); cm.compose(V(x, mix(.2, y + Math.sin(t + p) * .5, hold), z), cq, V(s, s * .6, s * .8).multiplyScalar(.2 + .8 * hold)); chunks.setMatrixAt(i, cm); });
      chunks.instanceMatrix.needsUpdate = true;
    });

    await SC._h.pause();
    // --- the fight: heroes at the Bleecker corner looking north up Thompson; the Black Order come down the street
    const face = (u0, v0, u1, v1) => { const a = st(u0, 0, v0), b = st(u1, 0, v1); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const fig = (fn, u, v, y, to, o) => { const [x, , z] = st(u, 0, v); return fn(S, x, z, { y, ry: face(u, v, to[0], to[1]), ...o }); };
    if (window.CH) {
      const at = (k, u, v, y, to, pose, o = {}) => { const [x, , z] = st(u, 0, v); return CH.figure(S, k, x, z, { y, ry: face(u, v, to[0], to[1]), pose, ...o }); };
      order.maw = [fig(maw, TU, 34, .4, [FRONT, 0], { pose: 'cast' }), [st(TU - 1.4, 0, RV), st(TU, 0, 34)]];
      order.cullDown = [fig(cull, TU + 2, RV, 0, [FRONT, 0], { pose: 'stand' }), st(TU + 2, 0, RV)];
      order.cull = [fig(cull, 150.5, 18, 0, [FRONT, 0], { pose: 'run' }), [st(TU + 2, 0, RV), st(150.5, 0, 18)]];
      at('strange', FRONT, -1.6, 0, [TU, 34], 'cast');
      at('wong', FRONT - 1.4, 2.6, 0, [TU, 34], 'cast');
      at('ironman-mk50', TU + 1.5, 5.5, .9, [150.5, 18], 'hover');
      fig(banner, FRONT - 4, -5, 0, [150.5, 18], { pose: 'crouch' });
      await SC._h.pause();
      // Spider-Man swinging in over the corner on a line from the cornice
      const sp = at('spiderman', 154, -5.5, 12.5, [TU, 34], 'swing');
      { const a = st(154, 15.3, -5.5), b = st(139, 21.5, -8.6); K.lines(S, [[...a, ...b]], '#eef4ff', .9, false); }
      // people running down Thompson toward the corner (toward the opening camera) and west along Bleecker, away from
      // the ship (the light crowd build where no camera beat comes near)
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = TU + (R() - .5) * 6, v = 12 + R() * 60; at('civilian', u, v, 0, [u + (R() - .5) * 4, v - 30], 'run', { phase: R() * 6, lod: v > 45 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = 92 + R() * 50, v = (R() - .5) * 15; at('civilian', u, v, 0, [u - 30, v + (R() - .5) * 8], 'run', { phase: R() * 6, lod: u < 120 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 5; i++) { const u = 60 + R() * 30, v = (R() - .5) * 15; at('civilian', u, v, 0, [u + 20, v], 'watch', { lod: 1 }); }
    }
    await SC._h.pause();
    // shields: Strange's great mandala in front of the group, Wong's beside it
    const sh = (u, v, y, r, col, spin) => { const [x, , z] = st(u, 0, v); K.spell(S, x, y, z, r, { ry, col, spin }); };
    sh(FRONT, 0, 1.6, 1.6, '#ff9a30', .9);
    sh(FRONT - 1.4, 4, 1.5, 1.3, '#ffb042', -.7);

    await SC._h.pause();
    // --- dust and paper blowing west down Bleecker
    const n = 900, dpos = new Float32Array(n * 3), dd = [];
    for (let i = 0; i < n; i++) dd.push([R() * 140, (R() - .5) * 17, R() * R() * 9, R()]);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dpos, 3));
    S.add(new T.Points(dg, new T.PointsMaterial({ color: '#e9e3d4', map: K.dotTex, size: .07, transparent: true, opacity: .8, depthWrite: false })));
    S.up(t => { for (let i = 0; i < n; i++) { const [u0, v, y, p] = dd[i], u = 230 - ((u0 + t * (6 + p * 6)) % 140), [x, , z] = st(u, 0, v + Math.sin(t + p * 9) * .5); dpos[i * 3] = x; dpos[i * 3 + 1] = (y + Math.sin(t * 2 + p * 7)) * (u > 150 ? 1 : .6) + .2; dpos[i * 3 + 2] = z; } dg.attributes.position.needsUpdate = true; });
    K.haze(S, [st(TU, 6, 40), st(TU, 5, 20), st(TU - 3, 4, 8), st(TU, 8, 75), st(TU + 2, 7, 110), st(TU - 2, 10, 150), st(TU, 9, 200), st(140, 3, 1)], '#b8b3a9', 52, .34);

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Lantern Gate', ...st(TU, qc[1] + q.userData.outer + 12, RV));
    S.label('Thompson Street', ...st(151, 14, -12));

    await SC._h.pause();
    // --- camera. The opening stands low in the roadway of Thompson Street just north of the crossing, past the signal's
    // mast arm, and looks up the street at the ship over it. The orbit pivots on a point 30 m down the line of sight, so the viewer's swing stays
    // in the street.
    const eye = V(...st(TU, 1.8, 13)), look = V(...st(TU, 88, RV)).sub(eye).normalize();
    S.cam = cam(eye.toArray(), eye.clone().addScaledVector(look, 30).toArray(), 66); S.swing = .06;
    SANCTUM.loop(S, [
      { p: st(TU + 2.4, 4, RV - 36), t: st(TU, 15, RV), fov: 52 },            // 1 Maw and Cull coming down the beam
      { p: st(TU - 26, 112, RV - 88), t: st(TU, 132, RV), fov: 50 },          // 2 the core: the turning frame and lights
      { p: st(147.5, 1.9, -12), t: st(TU, 9, 30), fov: 50 },                  // 3 behind the heroes, Maw and Cull in the street
      { p: st(TU - 1, 1.7, RV - 62), t: st(TU, 112, RV), fov: 72 },           // 4 from the roadway, straight up into the lantern
      { p: st(TU + 2.5, 2.1, 40), t: st(150.5, 5.2, 18), fov: 54 },           // 5 Maw holding the cars
      { p: st(TU, 470, RV - 60), t: st(TU, 0, RV - 12), fov: 46 },            // 6 from above, north up: centred over the roadway
      { p: st(TU + 215, 150, RV - 235), t: st(TU, 104, RV), fov: 48 },        // 7 the wide, three-quarter over the Village
    ]);
    S.near = .3;
    await SC._h.pause();
    // The establishing shot looks up from the street, past the viewer's usual polar limit: each view that shows this
    // scene lets the orbit go that far (as the Incursion does for its flat shot).
    const adopted = new WeakSet();
    S.up(() => { for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls && !adopted.has(v)) { adopted.add(v); v.controls.maxPolarAngle = PI * .8; v.controls.minDistance = Math.min(v.controls.minDistance, 10); if (v.home) v.cam.position.copy(v.home.p); } });
  };
  window.BLACKORDER = { maw, cull, lanternGate, beam, banner };
})();
