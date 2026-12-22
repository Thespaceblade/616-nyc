// 616 NYC • Avengers: Infinity War (2018). Ebony Maw and Cull Obsidian come down onto Greenwich Village for the
// Time Stone, here out of a ship of this site's own design, the Catafalque (catafalque below; not the film's
// vessel). A grey late morning full of dust: the ship hangs over the roadway of Thompson Street, north of Bleecker,
// a leaning mass of scorched plate that shuts out the sky between the housefronts, with a cold light turning deep
// in its clefts and a thin beam set down on the asphalt; Maw holds cars in the air, Cull charges with his hammer,
// Strange and Wong throw up shields, Tony's nanotech Mark 50 closes over him and Bruce Banner, who cannot bring out
// the Hulk, stays back. Spider-Man swings in from the north.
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

  // ---------------------------------------------------------------- the Catafalque
  // An original vessel for this site: a dead weight of scorched plate, like a slab of a drowned cathedral hung upside
  // down over the street. Five unequal masses stand round a shaft, each a stack of leaning courses that step out as
  // they rise and back again at the crown, parted by deep clefts that run the whole height. The underside is broken
  // overhanging tiers with hanging piers; a collar of blocks steps down from the shaft to the emitter. Blue-black
  // plate gone to verdigris on the upper works, with pale mineral crust where water has run and soot below.
  // Deep in the shaft a rotor of three unequal lamps turns, and a drum of slats round it turns the other way: their
  // cold light crosses the shaft and cleft walls (drawn in the hull's own shader, in step with the two groups).
  // Local frame: y up from the street, x across it, the shaft at the origin. The hull is two meshes (walls and
  // flats), a screen mesh and the two turning groups; nothing in it is moved per vertex or per instance.
  const lin = (hex, k = 1) => { const c = new T.Color(hex).multiplyScalar(k); return [c.r, c.g, c.b]; };
  const mulc = (c, k) => c.length > 3 ? [c[0] * k, c[1] * k, c[2] * k, c[3]] : [c[0] * k, c[1] * k, c[2] * k];
  const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, deg = PI / 180;
  const Z2 = [0, 0], Z4 = [Z2, Z2, Z2, Z2];

  // Flat faces gathered into one geometry. A face is given the way it looks (hint), so winding is never the caller's job.
  class Faces {
    constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
    tri(a, b, c, ca, cb, cc, ua, ub, uc, hint, nrm) {
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { let q = b; b = c; c = q; q = cb; cb = cc; cc = q; q = ub; ub = uc; uc = q; nx = -nx; ny = -ny; nz = -nz; }
      this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      if (nrm) this.N.push(nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2]); else this.N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      this.C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]); this.I.push(ca[3] || 0, cb[3] || 0, cc[3] || 0); this.U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
    // col: one colour or four (a colour's fourth number, if any, is how far inside the hull the point is); uv: four pairs
    quad(a, b, c, d, col, uv = Z4, hint, nrm) { const k = Array.isArray(col[0]) ? col : [col, col, col, col]; this.tri(a, b, c, k[0], k[1], k[2], uv[0], uv[1], uv[2], hint, nrm); this.tri(a, c, d, k[0], k[2], k[3], uv[0], uv[2], uv[3], hint, nrm); }
    // a box from its centre and three half-axes; uv(w, h) gives a face its patch of the sheet; skip: faces left out, as 'x+' 'y-' ...
    box(o, ex, ey, ez, col, uv, skip = '') {
      const ax = [ex, ey, ez], len = ax.map(v => Math.hypot(v[0], v[1], v[2])), nm = 'xyz';
      for (let i = 0; i < 3; i++) for (const s of sides) {
        if (skip.includes(nm[i] + (s > 0 ? '+' : '-'))) continue;
        const n = ax[i], u = ax[(i + 1) % 3], v = ax[(i + 2) % 3], lu = len[(i + 1) % 3], lv = len[(i + 2) % 3];
        // keep the sheet upright: the more vertical of the two edges runs up the sheet
        const [p, q, lp, lq] = Math.abs(u[1]) > Math.abs(v[1]) ? [v, u, lv, lu] : [u, v, lu, lv];
        const pt = (a, b) => [o[0] + s * n[0] + a * p[0] + b * q[0], o[1] + s * n[1] + a * p[1] + b * q[1], o[2] + s * n[2] + a * p[2] + b * q[2]];
        this.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), col, uv ? uv(lp * 2, lq * 2) : Z4, [s * n[0], s * n[1], s * n[2]]);
      }
    }
    // a prism between two points: k sides, radii r0 and r1; ends closed when cap is set
    rod(a, b, r0, r1, k, col, cap, uv) {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); d.normalize();
      const e = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = e.clone().cross(d).normalize(), w = d.clone().cross(s);
      const at = (o, r, i) => { const q = i / k * 2 * PI; return o.clone().addScaledVector(s, Math.cos(q) * r).addScaledVector(w, Math.sin(q) * r).toArray(); };
      for (let i = 0; i < k; i++) {
        const q = (i + .5) / k * 2 * PI, h = s.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)).toArray();
        this.quad(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), col, uv ? uv(2 * PI * Math.max(r0, r1) / k, L) : Z4, h);
        if (cap) { this.tri(a, at(A, r0, i + 1), at(A, r0, i), col, col, col, Z2, Z2, Z2, d.clone().negate().toArray()); this.tri(b, at(B, r1, i), at(B, r1, i + 1), col, col, col, Z2, Z2, Z2, d.toArray()); }
      }
    }
    get tris() { return this.P.length / 9; }
    mesh(mat) {
      const g = new T.BufferGeometry();
      for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
      if (this.I.some(v => v)) g.setAttribute('cataIn', new T.Float32BufferAttribute(this.I, 1));   // how far inside the hull (the rotor's light reaches only there)
      return new T.Mesh(g, mat);
    }
  }

  // ---- surfaces. Three sheets, drawn once.
  // Plate: 20 m to the sheet. Its lower three quarters are courses of hull plate a man and a half high, with seams,
  // rivets, hatches and vents at human size, pitting, soot, verdigris and pale mineral runs; the top quarter is a
  // frieze of blind lancets, the size of doors, for the bands that mark the storeys. A second sheet carries height
  // (red), roughness (green) and metalness (blue) for the same marks.
  // Flat: 10 m to the sheet, coffers and crust, for soffits, ledges and tops. Screen: lattice, railing and truss, cut out.
  let hullT = null;
  const rgba = (r, g, b, o = 1) => `rgba(${r | 0},${g | 0},${b | 0},${o})`;
  function hullTex() {
    if (hullT) return hullT;
    const pair = (N, paint) => { let A; const D = K.cv(N, N, d => { A = K.cv(N, N, a => paint(a, d)); }); return [K.tex(A), K.tex(D, false)]; };
    // ---- plate
    const [wall, wallD] = pair(1024, (a, d) => {
      const N = 1024, R = rng(4107), CH = 76.8, TOP = 256;
      const rect = (x, y, w, h, ca, cd) => { x = ((x % N) + N) % N; for (const dx of x + w > N ? [0, -N] : [0]) { if (ca) { a.fillStyle = ca; a.fillRect(x + dx, y, w, h); } if (cd) { d.fillStyle = cd; d.fillRect(x + dx, y, w, h); } } };
      const run = (g, x, y, w, len, col) => { x = ((x % N) + N) % N; for (const dx of x + w > N ? [0, -N] : [0]) { const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, col(1)); q.addColorStop(.35, col(.55)); q.addColorStop(1, col(0)); g.fillStyle = q; g.fillRect(x + dx, y, w, len); } };
      const blot = (g, x, y, r, col) => { for (const dx of [0, -N, N]) { g.fillStyle = col; g.beginPath(); g.arc(x + dx, y, r, 0, 2 * PI); g.fill(); } };
      a.fillStyle = '#1f242b'; a.fillRect(0, 0, N, N); d.fillStyle = rgba(128, 160, 100); d.fillRect(0, 0, N, N);
      // courses of plate, joints staggered
      const seams = [];
      for (let c = 0; c < 10; c++) {
        const y = TOP + c * CH, x0 = R() * 220; let x = x0;
        while (x < x0 + N - 1) {
          const w = Math.min(x0 + N - x, 96 + R() * 150), t = R(), v = .8 + R() * .45;
          rect(x, y, w, CH, t < .08 ? rgba(38 * v, 52 * v, 48 * v) : t < .14 ? rgba(62 * v, 68 * v, 74 * v) : t < .21 ? rgba(46 * v, 39 * v, 35 * v) : rgba(31 * v, 36 * v, 43 * v), rgba(112 + R() * 34, 140 + R() * 60, 80 + R() * 45));
          rect(x, y, 3, CH, rgba(9, 11, 13), rgba(40, 225, 60)); rect(x + 3, y + 3, 1.6, CH - 3, rgba(104, 114, 120, .45), rgba(170, 70, 215));
          seams.push([x, y]); x += w;
        }
        rect(0, y, N, 3, rgba(9, 11, 13), rgba(40, 225, 60)); rect(0, y + 3, N, 1.6, rgba(104, 114, 120, .4), rgba(170, 70, 215));
        for (let i = 0; i < 80; i++) rect(i * 12.8 + 4, y + 7, 2.4, 2.4, rgba(104, 114, 120, .8), rgba(215, 90, 210));
      }
      a.save(); d.save(); a.beginPath(); a.rect(0, TOP, N, N - TOP); a.clip(); d.beginPath(); d.rect(0, TOP, N, N - TOP); d.clip();
      // hatches and vents, at the size of a person
      for (let i = 0; i < 9; i++) { const [x, y] = seams[R() * seams.length | 0], h = 68; rect(x + 14, y + 6, 41, h, rgba(12, 15, 18), rgba(55, 215, 70)); rect(x + 17, y + 9, 35, h - 6, rgba(52, 60, 66), rgba(100, 150, 190)); rect(x + 46, y + 38, 4, 9, rgba(130, 138, 140), rgba(200, 80, 220)); }
      for (let i = 0; i < 12; i++) { const [x, y] = seams[R() * seams.length | 0]; rect(x + 62, y + 22, 52, 32, rgba(10, 13, 15), rgba(50, 220, 70)); for (let k = 0; k < 5; k++) rect(x + 65, y + 25 + k * 5.6, 46, 2.6, rgba(64, 72, 76), rgba(150, 110, 200)); }
      // pitting
      for (let i = 0; i < 9000; i++) { const s = 1 + R() * 2.2, x = R() * N, y = TOP + R() * (N - TOP); a.fillStyle = rgba(6, 8, 10, .25 + R() * .4); a.fillRect(x, y, s, s); d.fillStyle = rgba(30, 215, 110, .7); d.fillRect(x, y, s, s); }
      // soot, verdigris and mineral runs, each from a seam
      for (let i = 0; i < 130; i++) { const x = R() * N, y = TOP + (R() * 10 | 0) * CH + 2, w = 5 + R() * 30, len = 60 + R() * 330, o = .25 + R() * .3; run(a, x, y, w, len, k => rgba(5, 6, 7, o * k)); run(d, x, y, w, len, k => rgba(124, 238, 50, .5 * k)); }
      for (let i = 0; i < 120; i++) { const x = R() * N, y = TOP + (R() * 10 | 0) * CH + 2, w = 2 + R() * 9, len = 40 + R() * 250, o = .35 + R() * .3; run(a, x, y, w, len, k => rgba(84, 128, 110, o * k)); run(d, x, y, w, len, k => rgba(138, 228, 30, .6 * k)); }
      for (let i = 0; i < 80; i++) { const x = R() * N, y = TOP + (R() * 10 | 0) * CH + 2, w = 1.5 + R() * 5, len = 30 + R() * 190, o = .32 + R() * .3; run(a, x, y, w, len, k => rgba(190, 198, 180, o * k)); run(d, x, y, w, len, k => rgba(160, 248, 8, .7 * k)); }
      // crust gathered along the seams
      for (let i = 0; i < 30; i++) { const [sx, sy] = seams[R() * seams.length | 0]; for (let k = 0, n = 30 + R() * 60; k < n; k++) { const x = sx + (R() - .3) * 70, y = sy + (R() - .5) * (R() < .7 ? 10 : 30), r = .8 + R() * 2.2; blot(a, x, y, r, rgba(150 + R() * 40, 160 + R() * 36, 146, .5)); blot(d, x, y, r, rgba(196, 250, 6, .7)); } }
      a.restore(); d.restore();
      // ---- the frieze: lintel, a row of lancets, sill
      const pit = N / 12;
      rect(0, 0, N, TOP, rgba(36, 43, 48), rgba(132, 160, 95));
      for (let i = 0; i < 40; i++) { const x = R() * N, w = 30 + R() * 90, v = .8 + R() * .4; rect(x, R() < .5 ? 0 : 222, w, 34, rgba(34 * v, 41 * v, 47 * v), rgba(120 + R() * 30, 140 + R() * 50, 95)); }
      rect(0, 32, N, 3, rgba(8, 10, 11), rgba(40, 225, 60)); rect(0, 221, N, 3, rgba(8, 10, 11), rgba(40, 225, 60)); rect(0, 224, N, 2, rgba(126, 138, 136, .6), rgba(180, 70, 215));
      for (let i = 0; i < 80; i++) { rect(i * 12.8 + 4, 12, 2.4, 2.4, rgba(104, 114, 120, .8), rgba(215, 90, 210)); rect(i * 12.8 + 4, 240, 2.4, 2.4, rgba(104, 114, 120, .8), rgba(215, 90, 210)); }
      for (let i = 0; i < 12; i++) {
        const x = i * pit + pit / 2, blind = R() < .22;
        for (const [g, col, edge] of [[a, blind ? rgba(40, 50, 52) : rgba(3, 4, 5), rgba(112, 124, 120)], [d, blind ? rgba(96, 200, 90) : rgba(6, 255, 0), rgba(182, 84, 205)]]) {
          g.fillStyle = col; g.strokeStyle = edge; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 15, 216); g.lineTo(x - 15, 66); g.lineTo(x, 42); g.lineTo(x + 15, 66); g.lineTo(x + 15, 216); g.closePath(); g.fill(); g.stroke();
        }
        rect(x - 19, 214, 38, 5, rgba(96, 106, 104), rgba(190, 100, 200));
        if (R() < .7) { const w = 3 + R() * 7; run(a, x - 12 + R() * 20, 224, w, 32, k => rgba(198, 206, 188, .7 * k + .1)); run(d, x - 12, 224, w, 32, k => rgba(165, 248, 8, .7 * k)); }
        if (blind) for (let k = 0; k < 30; k++) { const bx = x + (R() - .5) * 24, by = 80 + R() * 130, r = .8 + R() * 2.4; blot(a, bx, by, r, rgba(184, 192, 174, .7)); blot(d, bx, by, r, rgba(190, 250, 6, .8)); }
      }
      for (let i = 0; i < 2600; i++) { const s = 1 + R() * 2, x = R() * N, y = R() * TOP; a.fillStyle = rgba(6, 8, 10, .3); a.fillRect(x, y, s, s); }
    });
    // ---- flats
    const [flat, flatD] = pair(512, (a, d) => {
      const N = 512, R = rng(883), blot = (g, x, y, r, col) => { for (const dx of [0, -N, N]) for (const dy of [0, -N, N]) { if (x + dx < -r || x + dx > N + r || y + dy < -r || y + dy > N + r) continue; g.fillStyle = col; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 2 * PI); g.fill(); } };
      a.fillStyle = '#262b31'; a.fillRect(0, 0, N, N); d.fillStyle = rgba(150, 175, 95); d.fillRect(0, 0, N, N);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * 128, y = j * 128, v = .75 + R() * .45, deep = R() < .8;
        a.fillStyle = rgba(26 * v, 30 * v, 35 * v); a.fillRect(x + 15, y + 15, 98, 98); d.fillStyle = deep ? rgba(60, 170 + R() * 50, 90) : rgba(140, 160, 100); d.fillRect(x + 15, y + 15, 98, 98);
        a.fillStyle = rgba(10, 12, 14); d.fillStyle = rgba(30, 225, 60); for (const g of [a, d]) { g.fillRect(x + 13, y + 13, 102, 2.5); g.fillRect(x + 13, y + 13, 2.5, 102); g.fillRect(x + 13, y + 113, 102, 2.5); g.fillRect(x + 113, y + 13, 2.5, 102); }
        a.fillStyle = rgba(112, 122, 126, .7); d.fillStyle = rgba(215, 90, 210); for (let k = 0; k < 8; k++) for (const g of [a, d]) { g.fillRect(x + 6 + k * 16, y + 5, 2.4, 2.4); g.fillRect(x + 5, y + 6 + k * 16, 2.4, 2.4); }
        if (R() < .4) { a.fillStyle = rgba(9, 11, 13); a.fillRect(x + 40, y + 40, 48, 48); d.fillStyle = rgba(20, 240, 30); d.fillRect(x + 40, y + 40, 48, 48); for (let k = 0; k < 6; k++) { a.fillStyle = rgba(58, 66, 70); a.fillRect(x + 43, y + 43 + k * 7.6, 42, 3.4); d.fillStyle = rgba(120, 120, 200); d.fillRect(x + 43, y + 43 + k * 7.6, 42, 3.4); } }
      }
      for (let i = 0; i < 26; i++) { const x = R() * N, y = R() * N, r = 30 + R() * 70; for (const dx of [0, -N, N]) for (const dy of [0, -N, N]) { const q = a.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, rgba(4, 5, 6, .5)); q.addColorStop(1, rgba(4, 5, 6, 0)); a.fillStyle = q; a.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } }
      for (let i = 0; i < 44; i++) { const cx = R() * N, cy = R() * N, pale = R() < .5; for (let k = 0, n = 20 + R() * 50; k < n; k++) { const x = cx + (R() - .5) * 60, y = cy + (R() - .5) * 60, r = .8 + R() * 3; blot(a, x, y, r, pale ? rgba(150 + R() * 22, 158 + R() * 18, 142, .42) : rgba(70, 104, 92, .5)); blot(d, x, y, r, rgba(pale ? 200 : 150, 250, 6, .85)); } }
      for (let i = 0; i < 5000; i++) { const s = 1 + R() * 2.4, x = R() * N, y = R() * N; a.fillStyle = rgba(6, 8, 10, .25 + R() * .35); a.fillRect(x, y, s, s); d.fillStyle = rgba(30, 215, 110, .7); d.fillRect(x, y, s, s); }
    });
    // ---- screens: lattice (top half), railing, truss
    const screen = K.tex(K.cv(512, 512, g => {
      const R = rng(71); g.clearRect(0, 0, 512, 512);
      g.fillStyle = '#2b3034'; g.strokeStyle = '#2b3034';
      for (let i = 0; i < 16; i++) g.fillRect(i * 32, 0, 8, 256);
      for (const y of [0, 82, 168, 246]) g.fillRect(0, y, 512, 10);
      g.lineWidth = 5; for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) { const y0 = [8, 90, 176][j], y1 = [82, 168, 246][j], f = (i + j) % 2; g.beginPath(); g.moveTo(i * 32 + (f ? 4 : 36), y0); g.lineTo(i * 32 + (f ? 36 : 4), y1); g.stroke(); if (R() < .16) g.fillRect(i * 32, y0, 34, y1 - y0); }
      for (let i = 0; i < 7; i++) g.clearRect(R() * 480, 12 + R() * 200, 30 + R() * 60, 20 + R() * 60);
      g.fillStyle = '#3a4044'; g.fillRect(0, 262, 512, 8); g.fillRect(0, 318, 512, 5); g.fillRect(0, 372, 512, 12); for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 2, 262, 6, 120);
      g.fillStyle = '#2b3034'; g.fillRect(0, 388, 512, 12); g.fillRect(0, 500, 512, 12); g.lineWidth = 7; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 396); g.lineTo(i * 64 + 32, 504); g.lineTo(i * 64 + 64, 396); g.stroke(); }
    }));
    return hullT = { wall, wallD, flat, flatD, screen };
  }

  // The hull's material: plate under wide stains that do not repeat (verdigris high and on what faces the sky, scorch
  // below, crust where it would gather), a few of the frieze's lancets lit from inside, and the rotor's light.
  // u: x the rotor's turn, y the drum's turn, z the light's strength.
  function hullMat(map, data, u, wallSheet) {
    const m = std('#ffffff', 1, 1, { map, bumpMap: data, bumpScale: wallSheet ? .22 : .3, roughnessMap: data, metalnessMap: data, vertexColors: true, envMapIntensity: .45 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uCata = u;
      sh.vertexShader = 'attribute float cataIn; varying vec3 vCataP; varying vec3 vCataN; varying float vCataIn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCataP = position; vCataN = normal; vCataIn = cataIn;');
      sh.fragmentShader = `varying vec3 vCataP; varying vec3 vCataN; varying float vCataIn; uniform vec4 uCata;
        float cataH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float cataV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( cataH( i ), cataH( i + vec2( 1., 0. ) ), f.x ), mix( cataH( i + vec2( 0., 1. ) ), cataH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float cataA = cataV( vec2( vCataP.x + vCataP.z * .7, vCataP.y * 1.3 + vCataP.z * .4 ) * .045 );
        float cataB = cataV( vec2( vCataP.x - vCataP.z, vCataP.y + ( vCataP.x + vCataP.z ) * .6 ) * .13 + 7. ) * .65 + cataV( vec2( vCataP.x + vCataP.z, vCataP.y + ( vCataP.x - vCataP.z ) * .6 ) * .51 ) * .35;
        float cataUp = vCataN.y;
        float cataVerd = smoothstep( .5, .8, cataA * .62 + cataB * .38 + ( vCataP.y - 100. ) * .004 + cataUp * .12 );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .86, 1.12, 1.03 ) + vec3( .002, .009, .007 ) * min( 1., vColor.g ), cataVerd * .55 );
        float cataScorch = smoothstep( 82., 44., vCataP.y + cataB * 16. ) * ( .55 + .45 * cataA );
        diffuseColor.rgb *= mix( 1., .34, cataScorch );
        float cataCrust = smoothstep( .66, .86, cataB * .7 + cataA * .2 + max( cataUp, 0. ) * .06 - cataScorch * .22 + ( vCataP.y - 100. ) * .002 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .33, .36, .31 ) * min( 1., vColor.g + .05 ), cataCrust * .75 );`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .96, max( max( cataCrust, cataScorch * .6 ), smoothstep( .35, .8, cataUp ) ) );')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1. - max( max( cataCrust, cataVerd * .6 ), smoothstep( .35, .8, cataUp ) * .9 );')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec2 cq = vCataP.xz; float cr = length( cq ), cs = 0.;
          for ( int k = 0; k < 3; k ++ ) {
            float ca = uCata.x + ( k == 0 ? 0. : k == 1 ? 2.27 : 3.75 );
            vec2 cl = vec2( cos( ca ), sin( ca ) ), cd = cq - cl * 6.2; float dl = length( cd ); cd /= max( dl, .01 );
            float y0 = k == 0 ? 52. : k == 1 ? 60. : 56., y1 = k == 0 ? 108. : k == 1 ? 98. : 86.;
            float span = smoothstep( y0 - 9., y0 + 3., vCataP.y ) * ( 1. - smoothstep( y1 - 3., y1 + 12., vCataP.y ) );
            float aim = dot( cd, cl );
            cs += max( dot( - cd, vCataN.xz ) + .3, 0. ) / 1.3 * span * ( smoothstep( -.35, .45, aim ) / ( 1. + dl * .09 + dl * dl * .003 ) + 4. * smoothstep( .9, .995, aim ) / ( 1. + dl * .01 ) );
          }
          // the drum's slats, turning the other way, throw bars of shade that run out along the walls
          float bars = smoothstep( -.35, .35, sin( ( atan( cq.y, cq.x ) + uCata.y ) * 9. + cr * .3 ) );
          cs *= mix( .22, 1., bars );
          // what the shaft and clefts hold when no lamp faces this wall
          cs += .45 * mix( .3, 1., bars ) * max( dot( - cq / max( cr, .01 ), vCataN.xz ) + .4, 0. ) / 1.4 * smoothstep( 44., 56., vCataP.y ) * ( 1. - smoothstep( 104., 118., vCataP.y ) ) / ( 1. + cr * .014 );
          #ifdef USE_MAP
            vec3 cataAlb = sampledDiffuseColor.rgb;
          #else
            vec3 cataAlb = vec3( .1 );
          #endif
          totalEmissiveRadiance += vec3( .46, 1., .74 ) * cs * vCataIn * ( cataAlb * 10. + .22 ) * uCata.z;
          #ifdef CATA_WALL
            // a few of the lancets are lit from behind
            float fy = fract( vUv.y );
            if ( fy > .76 ) {
              float slot = 1. - smoothstep( .02, .1, texture2D( bumpMap, vUv ).r );
              float pick = step( .93, cataH( vec2( floor( vUv.x * 12. ), floor( vCataP.y * .2 ) ) ) );
              totalEmissiveRadiance += vec3( .5, 1., .78 ) * slot * pick * ( .55 + .45 * smoothstep( .8, .96, fy ) ) * .4;
            }
          #endif
        }`);
    };
    if (wallSheet) m.defines = { ...(m.defines || {}), CATA_WALL: 1 };
    m.customProgramCacheKey = () => 'catafalque' + (wallSheet ? 'W' : 'F');
    return m;
  }

  // ---- the plan. Clefts leave the shaft at these bearings (degrees from +x toward +z), kink once and run out.
  const RIN = 10.5, RK = 27;
  const CLEFT = [[20, 9, -7], [100, -10, 8], [170, 8, -5], [245, -9, 6], [318, 7, -8]].map(a => a.map(v => v * deg));
  // Each mass: its outer line as [bearing, radius] from its first cleft to its next, how it leans (metres per metre
  // of height, taken from 70 m), and its courses as [from, to, reach] with reach 0 at the shaft and 1 at the outer line.
  const MASS = [
    { out: [[20, 44], [38, 56], [52, 40], [62, 60], [86, 70], [100, 62]], lean: [.03, .075], tiers: [[46, 52, .13], [52, 60, .4], [60, 71, .68], [71, 84, .88], [84, 112, 1], [112, 124, .86], [124, 130, .52]] },
    { out: [[100, 60], [124, 58], [152, 48], [170, 43]], lean: [-.06, .035], tiers: [[46, 55, .15], [55, 66, .55], [66, 80, .85], [80, 104, 1], [104, 113, .7]] },
    { out: [[170, 41], [190, 47], [206, 34], [220, 50], [245, 46]], lean: [-.035, -.02], tiers: [[46, 57, .12], [57, 66, .3], [66, 79, .74], [79, 118, 1], [118, 142, .8], [142, 156, .45]] },
    { out: [[245, 50], [268, 54], [286, 38], [300, 48], [318, 44]], lean: [.02, -.05], tiers: [[46, 59, .12], [59, 68, .32], [68, 82, .8], [82, 108, 1], [108, 121, .62]] },
    { out: [[318, 40], [350, 38], [380, 40]], lean: [.065, -.01], tiers: [[46, 53, .13], [53, 63, .5], [63, 74, .8], [74, 112, 1], [112, 119, .74]] },
  ];
  // The plan is drawn round the shaft and then drawn out along the street: half as long again to the south, where it
  // reaches out over the roadway toward Bleecker Street.
  const warp = p => [p[0], p[1] * (p[1] > 0 ? 1.55 : 1.1)];
  // the point on one wall of a cleft at radius r (side +1: the wall of the mass that starts there)
  const cleftAt = (c, r, side) => { const [a, k, k2] = CLEFT[c], q = a + k * clamp((r - RIN) / (RK - RIN), 0, 1) + k2 * clamp((r - RK) / 33, 0, 1), w = side * (3.2 + (r - RIN) * .05); return warp([r * Math.cos(q) - w * Math.sin(q), r * Math.sin(q) + w * Math.cos(q)]); };
  const leanOf = (i, j) => { const a = MASS[i].lean, b = MASS[j].lean; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  // a mass's outline at height y for a course of reach s: points [x, z], counter-clockwise, with a tag each
  // ('i' on the shaft, 'c' in a cleft, 'o' outside) and how far the reach has carried it (for shading)
  function outline(i, s, y, jit) {
    const M = MASS[i], n = M.out.length, j = (i + 1) % 5, h = y - 70, pts = [], tag = [];
    const put = (p, t, ln, w) => { pts.push([p[0] + ln[0] * h * w, p[1] + ln[1] * h * w]); tag.push(t); };
    const end = k => RIN + (M.out[k][1] - RIN) * s, la = leanOf(i, (i + 4) % 5), lb = leanOf(i, j);
    const ra = end(0), rb = end(n - 1);
    put(cleftAt(i, RIN, 1), 'i', la, 0);
    if (ra > RK + 3) put(cleftAt(i, RK, 1), 'c', la, .4 * s);
    put(cleftAt(i, ra, 1), 'o', la, s);
    for (let k = 1; k < n - 1; k++) { const q = (M.out[k][0] + jit[k * 2]) * deg, r = RIN + (M.out[k][1] * (1 + jit[k * 2 + 1]) - RIN) * s; put(warp([r * Math.cos(q), r * Math.sin(q)]), 'o', M.lean, s); }
    put(cleftAt(j, rb, -1), 'o', lb, s);
    if (rb > RK + 3) put(cleftAt(j, RK, -1), 'c', lb, .4 * s);
    put(cleftAt(j, RIN, -1), 'i', lb, 0);
    const a0 = CLEFT[i][0], a1 = CLEFT[j][0] + (j < i ? 2 * PI : 0);
    for (const f of [.75, .5, .25]) { const q = lerp(a0, a1, f); put(warp([RIN * Math.cos(q), RIN * Math.sin(q)]), 'i', la, 0); }
    return { pts, tag };
  }
  // a polygon moved in by c (mitred, the mitre kept short)
  function inset(p, c) {
    const n = p.length, e = p.map((a, k) => { const b = p[(k + 1) % n], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; });
    return p.map((a, k) => { const u = e[(k + n - 1) % n], v = e[k], x = u[0] + v[0], z = u[1] + v[1], m = 2 * c / Math.max(1.2, x * x + z * z); return [a[0] - x * m, a[1] - z * m]; });
  }
  const area2 = p => { let s = 0; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };

  // One course: a prism between two outlines (bot at y0, top at y1) with its edges cut back, so every arris shows
  // a pale worn strip. W takes the walls (plate sheet), F the flats (cuts, soffit, top). sh: light reaching each
  // point (0..1); o.under: the top of the wall sits under an overhang; o.frieze: a band of lancets at that fraction
  // of the height; o.top / o.bot false leaves that face out.
  function course(W, F, bot, top, y0, y1, sh, tint, R, o = {}) {
    const inn = o.inner || bot.map(() => 0), n = bot.length, h = y1 - y0, c = Math.min(o.cut ?? .7, h * .2), f0 = c / h, f1 = 1 - f0;
    const at = (k, f) => { const a = bot[k % n], b = top[k % n]; return [lerp(a[0], b[0], f), y0 + h * f, lerp(a[1], b[1], f)]; };
    const ib = inset(bot, c), it = inset(top, c), u0 = R() * 3;
    // the wall in strips: plate below and above, the frieze between
    const strips = []; { const cutAt = [f0]; for (const y of o.frieze || []) { const a = (y - y0) / h; if (a > cutAt[cutAt.length - 1] + .5 / h && a + 5 / h < f1 - .5 / h) cutAt.push(a, a + 5 / h); } cutAt.push(f1);
      for (let k = 0; k < cutAt.length - 1; k++) { const band = k % 2 === 1, a = cutAt[k], b = cutAt[k + 1], parts = band ? 1 : Math.ceil((b - a) * h / 14.5); for (let q = 0; q < parts; q++) strips.push([lerp(a, b, q / parts), lerp(a, b, (q + 1) / parts), band]); } }
    let run = 0;
    for (let k = 0; k < n; k++) {
      const a = bot[k], b = bot[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, hint = [nx, 0, nz];
      const ua = u0 + run / 20, ub = u0 + (run + L) / 20, sa = sh[k], sb = sh[(k + 1) % n];
      const shade = (q, f) => [...mulc(tint, sh[q % n] * (1 - (o.under || 0) * .6 * f * f) * (.82 + .18 * f)), inn[q % n]];
      for (const [fa, fb, band] of strips) {
        const hh = (fb - fa) * h, v0 = band ? .757 : .004 + Math.floor(R() * (.742 - hh / 20) / .0375) * .0375, v1 = band ? .996 : v0 + hh / 20;
        W.quad(at(k, fa), at(k + 1, fa), at(k + 1, fb), at(k, fb), [shade(k, fa), shade(k + 1, fa), shade(k + 1, fb), shade(k, fb)], [[ua, v0], [ub, v0], [ub, v1], [ua, v1]], hint);
      }
      // the cut edges, top and bottom: worn pale
      const wa = [...mulc(tint, sa * 1.9 + .06), inn[k]], wb = [...mulc(tint, sb * 1.9 + .06), inn[(k + 1) % n]], uv = [[run / 10, 0], [(run + L) / 10, 0], [(run + L) / 10, .1], [run / 10, .1]];
      if (o.top !== false) F.quad(at(k, f1), at(k + 1, f1), [it[(k + 1) % n][0], y1, it[(k + 1) % n][1]], [it[k][0], y1, it[k][1]], [wa, wb, wb, wa], uv, [nx, 1, nz]);
      if (o.bot !== false) F.quad(at(k, f0), at(k + 1, f0), [ib[(k + 1) % n][0], y0, ib[(k + 1) % n][1]], [ib[k][0], y0, ib[k][1]], [mulc(wa, .6), mulc(wb, .6), mulc(wb, .6), mulc(wa, .6)], uv, [nx, -1, nz]);
      run += L;
    }
    for (const [on, p, y, up, k] of [[o.top !== false, it, y1, 1, 1], [o.bot !== false, ib, y0, -1, .5]]) {
      if (!on) continue;
      const idx = T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(q[0], q[1])), []), uo = R() * 5;
      for (const [a, b, d] of idx) { const P3 = q => [p[q][0], y, p[q][1]], cl = q => [...mulc(tint, (up > 0 ? .55 + .45 * sh[q] : sh[q]) * k), inn[q]], uv = q => [p[q][0] / 10 + uo, p[q][1] / 10 + uo]; F.tri(P3(a), P3(b), P3(d), cl(a), cl(b), cl(d), uv(a), uv(b), uv(d), [0, up, 0]); }
    }
  }

  function catafalque(S) {
    const g = new T.Group(); g.name = 'Catafalque'; g.userData.dynamic = true; g.userData.noContact = true;
    const tex = hullTex(), R = rng(1804), U = rng(77);
    const turn = { value: new T.Vector4(0, 0, 1, 0) };
    const wallM = hullMat(tex.wall, tex.wallD, turn, true), flatM = hullMat(tex.flat, tex.flatD, turn, false);
    const W = new Faces(), F = new Faces(), SCR = new Faces();
    // a patch of plate for a face w by h metres; a patch of flat
    const wuv = (w, h) => { h = Math.min(h, 14.5); const u = U() * 3, v = .004 + U() * (.742 - h / 20); return [[u, v], [u + w / 20, v], [u + w / 20, v + h / 20], [u, v + h / 20]]; };
    const fuv = (w, h) => { const u = U() * 3, v = U() * 3; return [[u, v], [u + w / 10, v], [u + w / 10, v + h / 10], [u, v + h / 10]]; };
    const steel = [1, 1, 1], verd = [.8, 1.08, .97], dark = [.6, .6, .6], tints = [steel, mulc(steel, .84), verd, mulc(steel, 1.1), mulc(verd, .9)];
    const edges = [];          // outside walls, for what is hung on them
    const reachAt = MASS.map(M => (y, k) => { const t = M.tiers.find(t => y >= t[0] && y < t[1]); return t ? RIN + (M.out[k][1] - RIN) * t[2] : 0; });

    // ---- the five masses
    MASS.forEach((M, i) => {
      const jit = M.out.map(() => 0).flatMap(() => [0, 0]);
      M.tiers.forEach(([y0, y1, s], t) => {
        for (let k = 2; k < jit.length - 2; k++) jit[k] = k % 2 ? (R() - .5) * .05 : (R() - .5) * 3;
        const below = t ? M.tiers[t - 1][2] : 0, above = t < M.tiers.length - 1 ? M.tiers[t + 1][2] : 0;
        const b = outline(i, s, y0, jit), tp = outline(i, s, y1, jit);
        const sh = b.tag.map(q => q === 'i' ? .13 : q === 'c' ? .27 : 1);
        course(W, F, b.pts, tp.pts, y0, y1, sh, tints[(i + t) % 5], R, { under: clamp((above - s) * 3.5, 0, 1), frieze: s > .45 ? Array.from({ length: Math.floor((y1 - y0) / 13) }, (_, k) => y0 + 4 + k * 13 + R() * 4) : [], top: above < s + .1, bot: below < s + .1, cut: s < .2 ? .4 : .8, inner: b.tag.map(q => q === 'o' ? 0 : 1) });
        const n = b.pts.length;
        for (let k = 0; k < n; k++) if (b.tag[k] === 'o' && b.tag[(k + 1) % n] === 'o') {
          const a = b.pts[k], c = b.pts[(k + 1) % n], a1 = tp.pts[k], c1 = tp.pts[(k + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (L > 3) edges.push({ a, c, a1, c1, y0, y1, L, nx: (c[1] - a[1]) / L, nz: -(c[0] - a[0]) / L, over: s - below, tint: tints[(i + t) % 5], s, mass: i, crown: above < s - .05 });
        }
      });
    });

    // ---- what is hung on the walls: ribs, housings, pipes, galleries; piers under the overhangs; footings on top
    const on = (e, f, y, out = 0) => { const fy = (y - e.y0) / (e.y1 - e.y0), x0 = lerp(e.a[0], e.a1[0], fy), z0 = lerp(e.a[1], e.a1[1], fy), x1 = lerp(e.c[0], e.c1[0], fy), z1 = lerp(e.c[1], e.c1[1], fy); return [lerp(x0, x1, f) + e.nx * out, y, lerp(z0, z1, f) + e.nz * out]; };
    for (const e of edges) {
      const h = e.y1 - e.y0, tx = (e.c[0] - e.a[0]) / e.L, tz = (e.c[1] - e.a[1]) / e.L, col = mulc(e.tint, .9), lo = mulc(e.tint, .6);
      // buttresses on the tall walls, standing well out; lighter ribs on some of the others
      if (h > 20 || (h > 6 && R() < .35)) { const tall = h > 20, sp = tall ? 9 + R() * 5 : 4.5 + R() * 4, w = tall ? .55 + R() * .4 : .3 + R() * .2, dp = tall ? 1.3 + R() * 1.4 : .5 + R() * .6, hh = h - 1.6;
        for (let d = sp * (.3 + R() * .5); d < e.L - 1.5; d += sp) { const o = on(e, d / e.L, e.y0 + h / 2, dp); W.box(o, [tx * w, 0, tz * w], [0, hh / 2, 0], [e.nx * dp, 0, e.nz * dp], col, wuv, 'z-');
          if (tall) for (let y = e.y0 + 6 + R() * 5; y < e.y1 - 4; y += 9 + R() * 6) W.box(on(e, d / e.L, y, dp + .35), [tx * (w + .3), 0, tz * (w + .3)], [0, .45, 0], [e.nx * (dp + .35), 0, e.nz * (dp + .35)], lo, wuv, 'z-'); } }
      // housings: boxes one to three metres across
      for (let k = 0, m = Math.round(e.L / 13 * R() * 2); k < m; k++) { const w = .7 + R() * 1.6, hh = .5 + R() * 1.4, dp = .3 + R() * .8, o = on(e, .08 + R() * .84, e.y0 + 1 + hh + R() * Math.max(.1, h - 2.5 - 2 * hh), dp);
        W.box(o, [tx * w, 0, tz * w], [0, hh, 0], [e.nx * dp, 0, e.nz * dp], R() < .3 ? lo : col, wuv, 'z-'); }
      // pipe runs
      if (R() < .4 && h > 6) { const f = .1 + R() * .8, m = 2 + (R() * 3 | 0), r = .14 + R() * .16; for (let k = 0; k < m; k++) { const ff = f + k * (r * 3.2) / e.L; if (ff > .97) break; W.rod(on(e, ff, e.y0 + .8, r * 1.4), on(e, ff, e.y1 - .8 - R() * h * .3, r * 1.4), r, r, 4, lo, false, wuv); } }
      // a gallery with a rail, where a crew would walk
      if (h > 9 && e.L > 12 && R() < .3) { const y = e.y0 + 1.2 + R() * (h - 6), f0 = .05 + R() * .15, f1 = .95 - R() * .15, m = on(e, (f0 + f1) / 2, y, .7), half2 = (f1 - f0) * e.L / 2;
        W.box(m, [tx * half2, 0, tz * half2], [0, .09, 0], [e.nx * .7, 0, e.nz * .7], lo, wuv, 'z-');
        const p0 = on(e, f0, y + .09, 1.35), p1 = on(e, f1, y + .09, 1.35), ul = half2 * 2 * .078; SCR.quad(p0, p1, [p1[0], p1[1] + 1.15, p1[2]], [p0[0], p0[1] + 1.15, p0[2]], lo, [[0, .25], [ul, .25], [ul, .49], [0, .49]], [e.nx, 0, e.nz]);
        for (let d = 0; d <= 1; d += 1 / Math.max(1, Math.round(half2 / 2.2))) { const q = on(e, lerp(f0, f1, d), y - .09, .5); W.rod(q, [q[0] - e.nx * .5, y - 1.3, q[2] - e.nz * .5], .07, .07, 3, lo); } }
      // under an overhang: piers and spikes hanging from the soffit, some broken short
      if (e.over > .08) { const m = Math.round(e.L / (3.2 + R() * 3)); for (let k = 0; k < m; k++) { const big = R() < .22, len = big ? 4 + R() * 7 : 1.2 + R() * 3.2, r = big ? .7 + R() * .7 : .22 + R() * .3, p = on(e, (k + .2 + R() * .6) / m, e.y0, -(r + .4 + R() * Math.min(5, e.over * 30)));
        const tipY = Math.max(e.y0 - len, p[2] < -20 ? 59 : 44.5); if (e.y0 - tipY < .8) continue;
        W.rod(p, [p[0], tipY, p[2]], r, big ? r * (R() < .5 ? .75 : .18) : r * .15, big ? 5 : 4, mulc(e.tint, .5), big, wuv); if (big) F.box([p[0], e.y0 - .25, p[2]], [r * 1.5, 0, 0], [0, .25, 0], [0, 0, r * 1.5], mulc(e.tint, .6), fuv, 'y+'); } }
      // on a crown: footings and stubs
      if (e.crown) for (let k = 0, m = Math.round(e.L / 8); k < m; k++) { const w = .8 + R() * 2.2, hh = .5 + R() * 2.2, o = on(e, .1 + R() * .8, e.y1 + hh, -(2 + w + R() * 6)); W.box(o, [tx * w, 0, tz * w], [0, hh, 0], [e.nx * w * (.5 + R()), 0, e.nz * w * (.5 + R())], mulc(e.tint, .95), wuv, 'y-'); }
    }

    // ---- in the clefts: beams from wall to wall, braces, and lattice screens one behind another
    for (let c = 0; c < 5; c++) {
      const a = (c + 4) % 5, b = c, ka = MASS[a].out.length - 1;
      const has = (r, y) => reachAt[a](y, ka) > r + 1.5 && reachAt[b](y, 0) > r + 1.5;
      const P = (r, y, side, la) => { const p = cleftAt(c, r, side), ln = leanOf(a, b), w = clamp((r - RIN) / 30, 0, 1); return [p[0] + ln[0] * (y - 70) * w, y, p[1] + ln[1] * (y - 70) * w]; };
      // the cleft is roofed where the lower of its two masses ends, and floored twice part of the way, so it is a
      // deep slot open at its mouth and from below, and dark but for the rotor
      const topOf = M => { let y = 0; for (const t of M.tiers) if (t[2] >= .8) y = t[1]; return y; };
      const yTop = Math.min(topOf(MASS[a]), topOf(MASS[b])), rEnd = Math.min(MASS[a].out[ka][1], MASS[b].out[0][1]) - 1.5;
      const deck = (r0, r1, y0, y1, k) => { const rs = [r0, ...(r0 < RK - 2 && r1 > RK + 2 ? [RK] : []), r1], ring = y => [...rs.map(r => P(r, y, -1)), ...rs.slice().reverse().map(r => P(r, y, 1))].map(p => [p[0], p[2]]);
        const bt = ring(y0), tp = ring(y1); if (area2(bt) < 0) { bt.reverse(); tp.reverse(); }
        course(W, F, bt, tp, y0, y1, bt.map(() => k), steel, R, { cut: .4, inner: bt.map(() => 1) }); };
      deck(RIN - .5, rEnd, yTop - 4, yTop, .5);
      { const y = yTop - 24 - R() * 8; deck(RK - 3, rEnd - 5 - R() * 5, y, y + 1.6, .35); }
      { const y = 68 + R() * 9; deck(RIN - .5, RK + 2 + R() * 6, y, y + 1.6, .3); }
      for (let r = RIN + 3; r < 62; r += 4.5 + R() * 5) for (let y = 49 + R() * 6; y < yTop - 6; y += 6 + R() * 9) {
        if (!has(r, y)) continue;
        const p = P(r, y, 1), q = P(r, y, -1), th = .28 + R() * .3, sh = [...mulc(dark, clamp(.25 + (r - RIN) / 60, .25, .9)), .8];
        W.box([(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2], [(p[0] - q[0]) / 2 * 1.1, 0, (p[2] - q[2]) / 2 * 1.1], [0, th, 0], [(p[2] - q[2]) / 4 * th * 1.2, 0, -(p[0] - q[0]) / 4 * th * 1.2], sh, wuv, 'x+x-');
        if (R() < .4 && has(r, y + 6)) W.rod(p, P(r, y + 5 + R() * 3, -1), th * .5, th * .5, 4, sh);
        if (R() < .25 && has(r + 5, y)) W.rod(q, P(r + 5, y, 1), th * .6, th * .6, 4, sh);
      }
      for (const r of [RIN + 9 + R() * 4, RK + 6 + R() * 6, RK + 20 + R() * 5]) for (let y = 50 + R() * 12; y < yTop - 12; y += 13 + R() * 16) {
        const hh = 6 + R() * 3.6; if (!has(r, y) || !has(r, y + hh)) continue;
        const p = P(r, y, 1), q = P(r, y, -1), p1 = P(r, y + hh, 1), q1 = P(r, y + hh, -1), w = Math.hypot(p[0] - q[0], p[2] - q[2]), uo = R(), sh = mulc(dark, clamp(.3 + (r - RIN) / 50, .3, 1));
        SCR.quad(q, p, p1, q1, sh, [[uo, .51], [uo + w / 20, .51], [uo + w / 20, .51 + Math.min(.48, hh / 20)], [uo, .51 + Math.min(.48, hh / 20)]]);
      }
    }

    // ---- the collar under the shaft: three broken rings of blocks stepping down to the emitter, piers hanging from them
    const sector = (a0, a1, r0, r1, y0, y1, tint, o) => { const p = [], m = Math.max(1, Math.round((a1 - a0) / .5)); for (let k = 0; k <= m; k++) { const q = lerp(a0, a1, k / m); p.push([r1 * Math.cos(q), r1 * Math.sin(q)]); } for (let k = m; k >= 0; k--) { const q = lerp(a0, a1, k / m); p.push([r0 * Math.cos(q), r0 * Math.sin(q)]); }
      course(W, F, p, p, y0, y1, p.map((_, k) => k <= m ? .8 : .3), tint, R, o); return p; };
    for (const [r0, r1, y0, y1, n, miss] of [[5.6, 13.4, 42, 46.6, 7, 3], [3.7, 8.2, 38.6, 42.2, 6, 1], [2.6, 4.9, 36.6, 38.8, 8, -1]]) for (let k = 0; k < n; k++) {
      if (k === miss) continue;
      const a0 = (k + .04) / n * 2 * PI + r1, a1 = (k + .96) / n * 2 * PI + r1, drop = n === 8 ? 0 : (R() < .35 ? 1 + R() * 2.2 : 0), rr = r1 * (.9 + R() * .2);
      sector(a0, a1, r0, rr, y0 - drop, y1, tints[k % 5], { cut: .35 });
      if (n < 8) for (let q = 0, m = 1 + (R() * 3 | 0); q < m; q++) { const b = lerp(a0, a1, .15 + R() * .7), r = lerp(r0, rr, .35 + R() * .5), rad = .25 + R() * .45, tip = Math.max(34.4, y0 - drop - 1.5 - R() * 5); W.rod([r * Math.cos(b), y0 - drop, r * Math.sin(b)], [r * Math.cos(b), tip, r * Math.sin(b)], rad, rad * .2, 4, mulc(steel, .5), false, wuv); }
    }
    // the lid over the shaft
    { const p = []; for (let k = 0; k < 9; k++) { const q = k / 9 * 2 * PI + .3, r = 15 + R() * 5; p.push([r * Math.cos(q), r * Math.sin(q)]); } course(W, F, p, p, 109, 116, p.map(() => .9), steel, R, { cut: .8, bot: false });
      const pi = inset(p, 1); for (const [a, c, d] of T.ShapeUtils.triangulateShape(pi.map(q => new T.Vector2(q[0], q[1])), [])) { F.tri([pi[a][0], 109, pi[a][1]], [pi[c][0], 109, pi[c][1]], [pi[d][0], 109, pi[d][1]], mulc(steel, .1), mulc(steel, .1), mulc(steel, .1), Z2, Z2, Z2, [0, -1, 0]); } }

    const wallMesh = W.mesh(wallM), flatMesh = F.mesh(flatM);
    wallMesh.receiveShadow = flatMesh.receiveShadow = true;
    const scrM = std('#ffffff', .7, .5, { map: tex.screen, alphaTest: .3, side: T.DoubleSide, vertexColors: true, alphaToCoverage: true }), screens = SCR.mesh(scrM);
    g.add(wallMesh, flatMesh, screens);

    // ---- the rotor: a spindle, three lamps of unequal length on arms, each with a hood behind it; and spokes of light at its foot
    const iron = std('#15191b', .6, .6, { vertexColors: true }), lampM = new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, fog: false });
    const rotor = new T.Group(), rd = new Faces(), rl = new Faces(), one = [1, 1, 1], glowC = lin('#b9ffdf', 5.5), dim = lin('#9dffd2', 1.6);
    rd.rod([0, 47.5, 0], [0, 108, 0], 1.25, 1.25, 8, one, true);
    for (let y = 52; y < 108; y += 9.5) rd.rod([0, y - .5, 0], [0, y + .5, 0], 2, 2, 8, one, true);
    [[0, 52, 108], [2.27, 60, 98], [3.75, 56, 86]].forEach(([a, y0, y1]) => {
      const cx = Math.cos(a), cz = Math.sin(a), tx = -cz, tz = cx, at = (r, y, t = 0) => [cx * r + tx * t, y, cz * r + tz * t];
      for (let y = y0; y < y1 - 1; y += 8) { const yb = Math.min(y1, y + 7.4); rl.box(at(6.2, (y + yb) / 2), [cx * .28, 0, cz * .28], [0, (yb - y) / 2, 0], [tx * .28, 0, tz * .28], glowC); }
      for (const s of sides) rd.box(at(5.45, (y0 + y1) / 2, s * .75), [cx * .12 + s * tx * .0, 0, cz * .12], [0, (y1 - y0) / 2 + .6, 0], [tx * .8 - s * cx * .35, 0, tz * .8 - s * cz * .35], one);
      for (let y = y0 + 2; y < y1; y += 7.5) rd.rod([0, y, 0], at(5.4, y), .22, .22, 4, one);
    });
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; rl.box([Math.cos(a) * 2.6, 47.2, Math.sin(a) * 2.6], [Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9], [0, .14, 0], [-Math.sin(a) * .22, 0, Math.cos(a) * .22], glowC); }
    // what the lamps light in the air of the shaft and clefts: soft glows that ride with them, hidden wherever the hull stands in front
    const gl = []; for (const [a, y0, y1] of [[0, 52, 108], [2.27, 60, 98], [3.75, 56, 86]]) for (let y = y0 + 4; y < y1; y += 9) for (const r of [8, 12.5, 18, 24.5, 32]) gl.push(Math.cos(a) * r, y, Math.sin(a) * r);
    const glG = new T.BufferGeometry(); glG.setAttribute('position', new T.Float32BufferAttribute(gl, 3)); glG.boundingSphere = new T.Sphere(V(0, 80, 0), 60);
    const fans = new T.Points(glG, new T.PointsMaterial({ map: K.smokeTex || K.dotTex, color: '#7dffc4', size: 13, transparent: true, opacity: .11, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    rotor.add(rd.mesh(iron), rl.mesh(lampM), fans);
    // ---- the drum round it, turning the other way: nine slats (two gone), three hoops, two dim marker strips
    const drum = new T.Group(), dd = new Faces(), dl = new Faces();
    for (let k = 0; k < 9; k++) { if (k === 3 || k === 7) continue; const a = (k + .5) / 9 * 2 * PI, cx = Math.cos(a), cz = Math.sin(a), tx = -cz, tz = cx, tw = .45;
      for (const [y0, y1] of [[50, 68], [69, 88], [89, 107]]) dd.box([cx * 8.7, (y0 + y1) / 2, cz * 8.7], [(tx * Math.cos(tw) + cx * Math.sin(tw)) * 1.05, 0, (tz * Math.cos(tw) + cz * Math.sin(tw)) * 1.05], [0, (y1 - y0) / 2, 0], [(cx * Math.cos(tw) - tx * Math.sin(tw)) * .14, 0, (cz * Math.cos(tw) - tz * Math.sin(tw)) * .14], one);
      if (k === 0 || k === 5) dl.box([cx * 9.05, k ? 74 : 92, cz * 9.05], [tx * .16, 0, tz * .16], [0, 5, 0], [cx * .1, 0, cz * .1], dim); }
    for (const y of [50, 68.5, 88.5, 107]) for (let k = 0; k < 18; k++) { const a0 = k / 18 * 2 * PI, a1 = (k + 1) / 18 * 2 * PI; dd.rod([Math.cos(a0) * 8.7, y, Math.sin(a0) * 8.7], [Math.cos(a1) * 8.7, y, Math.sin(a1) * 8.7], .3, .3, 4, one); }
    // the emitter's rim, which rides with the drum
    const rim = dl; for (let k = 0; k < 16; k++) { const a0 = k / 16 * 2 * PI, a1 = (k + .8) / 16 * 2 * PI, p = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; rim.quad(p(a0, 2.2, 36.56), p(a1, 2.2, 36.56), p(a1, 2.75, 36.56), p(a0, 2.75, 36.56), lin('#c4ffe4', 1.1), Z4, [0, -1, 0]); }
    drum.add(dd.mesh(iron), dl.mesh(lampM));
    g.add(rotor, drum);
    S.up(t => { rotor.rotation.y = t * .62; drum.rotation.y = -t * .27; turn.value.x = -rotor.rotation.y; turn.value.y = drum.rotation.y; turn.value.z = .9 + .1 * Math.sin(t * 7.3) * Math.sin(t * 2.9); });
    g.userData.bottom = 36.6; g.userData.outer = 156; g.userData.tris = { wall: W.tris, flat: F.tris, screen: SCR.tris, rotor: rd.tris + rl.tris + dd.tris + dl.tris };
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
  // A narrow column of cold light from the emitter to the roadway: thin enough to see the street through, thick with
  // motes that sink down it, and a small pool where it lands. level(): 0..1, idle to full (the descent).
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z); grp.name = 'beam'; grp.userData.dynamic = true;
    const add = (col, op) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    // the shaft: a core and a sheath in one mesh, each one's strength carried in its vertex colour
    const shaft = new Faces(), seg = 20;
    for (const [r0, r1, col, op] of [[.75, .55, '#dcffee', .095], [2.1, 1.5, '#8fe6c0', .04], [3.6, 2.3, '#6fcfae', .016]])
      for (let i = 0; i < seg; i++) { const p = (j, r, y) => { const q = j / seg * 2 * PI; return [Math.cos(q) * r, y, Math.sin(q) * r]; }; shaft.quad(p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r1, h), p(i, r1, h), lin(col, op)); }
    // the pool on the road, in the same mesh
    for (let i = 0; i < 24; i++) { const p = (j, r) => { const q = j / 24 * 2 * PI; return [Math.cos(q) * r, .2, Math.sin(q) * r]; }, c0 = lin('#8fe8c2', .16), c1 = lin('#8fe8c2', 0); shaft.tri([0, .2, 0], p(i, 3.6), p(i + 1, 3.6), c0, c1, c1, Z2, Z2, Z2, [0, 1, 0]); }
    const shaftM = add('#ffffff', 1); shaftM.vertexColors = true; grp.add(shaft.mesh(shaftM));
    // motes: one still cloud the height of the beam, drawn twice end to end and slid down, so nothing is moved point by point
    const n = 520, pos = [], R = rng(18);
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = .15 + R() * R() * 2.3; pos.push(Math.cos(a) * r, R() * h, Math.sin(a) * r); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.boundingSphere = new T.Sphere(V(0, h / 2, 0), h);
    const pm = new T.PointsMaterial({ map: K.dotTex, color: '#c9f7e2', size: .42, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
    const motes = [new T.Points(pg, pm), new T.Points(pg, pm)]; grp.add(...motes);
    const Lg = new T.PointLight('#9ff0cc', 1, 26, 1.6); Lg.position.y = 2.5; grp.add(Lg);
    const Le = new T.PointLight('#a8f2d2', 2, 40, 1.4); Le.position.y = h - 2.5; grp.add(Le);
    S.add(grp);
    let level = .35;
    S.up(t => {
      const f = (.9 + .1 * Math.sin(t * 9) * Math.sin(t * 3.1)) * (.3 + .7 * level), s = (t * (1.5 + 2 * level)) % h;
      shaftM.opacity = f;
      motes[0].position.y = -s; motes[1].position.y = h - s; motes[0].rotation.y = motes[1].rotation.y = t * .5; pm.opacity = .25 + .35 * level;
      Lg.intensity = .5 + 1.3 * level * f; Le.intensity = 1.2 + 1.2 * level;
    });
    grp.userData.level = v => { level = v; };
    return grp;
  }

  // ---------------------------------------------------------------- dust and gloom round the ship
  // The ship draws the street's dust and litter up to it: a twisting updraft that climbs between the housefronts to the
  // emitter, a slow drum of grit turning round the hull, low dust banks along the street under it, and haze hanging
  // against its flanks so its far side and crown sit back in the air. Under it the block is in its shade: a wide soft
  // shadow on the ground (what an overcast sky cannot reach) and a darker air between the housefronts.
  // Every cloud is still points in a turning or sliding group.
  function shipDust(S, q, at, F) {
    const R = rng(1804), dust = new T.Color('#cdbfa6'), smoke = K.smokeTex || K.dotTex;
    const cloud = (parent, list, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeBoundingSphere(); const m = new T.Points(g, new T.PointsMaterial({ transparent: true, depthWrite: false, ...o })); parent.add(m); return m; };
    const foot = at(F[0], 0, F[1]), col = new T.Group(); col.position.set(foot[0], 0, foot[2]); col.userData.dynamic = true; S.add(col);
    // the updraft: a helix of dust, inside the roadway, drawn twice end to end and slid up; litter rides in it
    const H = 37, up = [], bits = new Faces(), tones = ['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'].map(c => lin(c));
    for (let i = 0; i < 520; i++) { const u = R(), a = u * 9 + R() * 6.283, r = .4 + R() * (1.2 + 2.4 * u); up.push(Math.cos(a) * r, u * H, Math.sin(a) * r); }
    const upM = { map: K.dotTex, color: dust, size: .8, opacity: .5 }, lifts = [cloud(col, up, upM), cloud(col, up, upM)];
    for (let i = 0; i < 44; i++) { const u = R(), a = u * 7 + R() * 6.283, r = .8 + R() * 2.6, k = .12 + R() * .4, flat = i % 5 === 4, o = [Math.cos(a) * r, 2 + u * (H - 4), Math.sin(a) * r], e = new T.Euler(R() * 6, R() * 6, R() * 6), ax = [[k, 0, 0], [0, k * (flat ? .06 : .45), 0], [0, 0, k * .8]].map(v => V(...v).applyEuler(e).toArray()); bits.box(o, ax[0], ax[1], ax[2], tones[i % 5]); }
    const litter = bits.mesh(std('#ffffff', .9, 0, { vertexColors: true })); col.add(litter);
    // grit round the hull, haze against it, dust banks in the street below
    const grit = [], haze = [], bank = [], murk = [];
    for (let i = 0; i < 900; i++) { const a = R() * 6.283, r = 30 + R() * 50; grit.push(Math.cos(a) * r, 40 + R() * 115, Math.sin(a) * r); }
    for (let i = 0; i < 22; i++) { const a = R() * 6.283, r = 38 + R() * 38; haze.push(Math.cos(a) * r, 58 + R() * 96, Math.sin(a) * r); }
    const drum = cloud(q, grit, { map: K.dotTex, color: '#c9d0cc', size: 1.1, opacity: .34 }), mist = cloud(q, haze, { map: smoke, color: '#b9bfbc', size: 95, opacity: .05 });
    for (let i = 0; i < 26; i++) bank.push(...at(F[0] + (R() - .5) * 12, 3 + R() * 10, F[1] - 90 + R() * 150));
    cloud(S, bank, { map: smoke, color: '#bdbab0', size: 48, opacity: .08 });
    // the shade: dark air in the street under the hull, and the shadow on the ground
    for (let i = 0; i < 16; i++) murk.push(...at(F[0] + (R() - .5) * 9, 10 + R() * 26, F[1] - 62 + R() * 96));
    cloud(S, murk, { map: smoke, color: '#07090a', size: 60, opacity: .1 });
    const shadeT = K.tex(K.cv(128, 128, g => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.8)'); r.addColorStop(.78, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
    shadeT.wrapS = shadeT.wrapT = T.ClampToEdgeWrapping;
    // one sheet on the street, one just over the roofs of the block (seen from above only), so the shade lies on both
    for (const [y, op] of [[.21, .5], [36.3, .42]]) {
      const shade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#04070a', transparent: true, opacity: op, depthWrite: false, fog: false, map: shadeT }));
      shade.rotation.x = -half; shade.rotation.z = q.rotation.y; shade.scale.set(150, 250, 1); const c = at(F[0] + 2, 0, F[1] - 28); shade.position.set(c[0], y, c[2]); shade.renderOrder = 2; shade.name = 'Catafalque (shade)'; shade.userData.dynamic = true; S.add(shade);
    }
    S.up(t => {
      const s = (t * 1.6) % H; lifts[0].position.y = s; lifts[1].position.y = s - H; col.rotation.y = t * .22; litter.position.y = 1.2 * Math.sin(t * .4);
      drum.rotation.y = t * .04; mist.rotation.y = -t * .015;
    });
  }

  // ---------------------------------------------------------------- street trees
  // The trees round the corner, in place of the city's faceted ones (this scene only): a bent trunk, limbs and forks,
  // and a crown of leaf sprays on cards whose normals follow the crown, so it shades as one soft mass. Near ones get
  // the full tree; further ones fewer, larger sprays. Two meshes in all.
  let leafT = null;
  function leafTex() {
    return leafT || (leafT = (() => { const t = K.tex(K.cv(256, 256, g => {
      const R = rng(52); g.clearRect(0, 0, 256, 256);
      // twigs, then leaves in loose sprays, darker ones first
      g.strokeStyle = 'rgba(70,62,50,1)'; g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = R() * 6.283; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a) * 50 + (R() - .5) * 40, 128 + Math.sin(a) * 50 + (R() - .5) * 40, 128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); g.stroke(); }
      for (let i = 0; i < 300; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = (i < 110 ? .52 : i < 220 ? .78 : 1) * (.85 + R() * .3);
        g.fillStyle = rgba(168 * v, 196 * v, 138 * v); g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.beginPath(); g.ellipse(0, 0, 9 + R() * 6, 4.2 + R() * 2.6, 0, 0, 2 * PI); g.fill(); g.restore(); }
    })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; })());
  }
  const KIND = { platanus: [1.2, 1.15, '#55703f'], gleditsia: [1.1, 1.03, '#74893f'], pyrus: [.78, 1.02, '#476437'], zelkova: [1.1, .94, '#516b40'], tilia: [.94, 1.09, '#4f6a3c'], ginkgo: [.7, 1.2, '#6f8a42'], styphnolobium: [1.05, .96, '#5b7740'], ulmus: [1.12, 1.03, '#526c3d'], quercus: [1.15, 1.05, '#4c6638'] };
  // list: [x, z, trunk diameter (inches), genus, distance from the opening camera]
  function streetTrees(S, list) {
    const B = new Faces(), L = new Faces(), up = V(0, 1, 0);
    for (const [x, z, dbh, genus, dist] of list) {
      const r = rng(Math.round(x * 31 + z * 17) + 9), [w, hk, leaf] = KIND[genus] || [.92, .98, '#566f44'], near = dist < 70, mid = dist < 135;
      const rad = Math.max(.07, dbh * .0127), span = clamp(.88 + Math.pow(dbh, .75) * .36, 1.3, 6.45) * w, trunk = clamp(1.82 + dbh * .092, 2.1, 5.35), crown = clamp(1.04 + dbh * .262, 1.9, 10.46) * hk * (.91 + .18 * r());
      const bark = mulc(lin(['#4c4138', '#5a4c40', '#3f3832'][r() * 3 | 0]), .8 + r() * .4), tint = lin(leaf);
      // trunk in two lengths with a bend, then a leader, limbs and (near) forks
      const t0 = [x, 0, z], t1 = [x + (r() - .5) * .3, trunk * .55, z + (r() - .5) * .3], t2 = [x + (r() - .5) * .5, trunk, z + (r() - .5) * .5], ks = near ? 7 : mid ? 5 : 4;
      B.rod(t0, t1, rad * 1.35, rad, ks, bark); B.rod(t1, t2, rad, rad * .85, ks, bark);
      const top = [t2[0] + (r() - .5) * span * .3, trunk + crown * .8, t2[2] + (r() - .5) * span * .3]; B.rod(t2, top, rad * .8, rad * .12, near ? 5 : 3, bark);
      const tips = [top], nl = near ? 6 : mid ? 4 : 2, rot = r() * 6.283;
      for (let i = 0; i < nl; i++) { const a = rot + i * 6.283 / nl + r() * .5, reach = (.5 + r() * .3) * span, base = [lerp(t2[0], top[0], .25 * i / nl), trunk + crown * .2 * i / nl, lerp(t2[2], top[2], .25 * i / nl)], end = [x + Math.cos(a) * reach, trunk + crown * (.35 + r() * .35), z + Math.sin(a) * reach];
        if (near) { const m = [lerp(base[0], end[0], .55), lerp(base[1], end[1], .42), lerp(base[2], end[2], .55)]; B.rod(base, m, rad * .55, rad * .36, 5, bark); B.rod(m, end, rad * .36, rad * .1, 4, bark);
          for (const s of sides) { const fk = [end[0] + Math.cos(a + s) * span * .3, end[1] + crown * (.1 + r() * .25), end[2] + Math.sin(a + s) * span * .3]; B.rod(m, fk, rad * .2, rad * .06, 3, bark); tips.push(fk); } }
        else B.rod(base, end, rad * .5, rad * .1, 3, bark);
        tips.push(end); }
      // the crown: sprays at the branch ends and through an egg round them
      const c = V(x, trunk + crown * .52, z), n = near ? 150 : mid ? 58 : 24, size = span * (near ? .36 : mid ? .52 : .78);
      for (let i = 0; i < n; i++) {
        let p, d;
        if (i < tips.length * 2) { const tp = tips[i % tips.length]; p = V(tp[0] + (r() - .5) * span * .3, tp[1] + (r() - .3) * span * .3, tp[2] + (r() - .5) * span * .3); d = p.clone().sub(c).normalize(); }
        else { d = V(r() - .5, r() * 1.25 - .42, r() - .5).normalize(); const k = .5 + .5 * Math.pow(r(), .6); p = c.clone().add(V(d.x * span, d.y * crown * .56, d.z * span).multiplyScalar(k)); }
        const k = clamp(p.clone().sub(c).length() / Math.max(span, crown * .5), 0, 1), nn = V(d.x + (r() - .5) * 1.1, d.y + (r() - .5) * 1.1 + .25, d.z + (r() - .5) * 1.1).normalize();
        const e1 = V().crossVectors(nn, Math.abs(nn.y) > .9 ? V(1, 0, 0) : up).normalize(), e2 = V().crossVectors(nn, e1), s = size * (.75 + r() * .6), ang = r() * 6.283;
        const a1 = e1.clone().multiplyScalar(Math.cos(ang) * s).addScaledVector(e2, Math.sin(ang) * s), a2 = e1.clone().multiplyScalar(-Math.sin(ang) * s).addScaledVector(e2, Math.cos(ang) * s);
        const P = (i, j) => [p.x + a1.x * i + a2.x * j, p.y + a1.y * i + a2.y * j, p.z + a1.z * i + a2.z * j], shade = lerp(.42, 1.08, k) * lerp(.7, 1.12, .5 + .5 * d.y) * (.84 + r() * .32), cl = mulc(tint, shade);
        const nv = V(d.x, d.y * .8 + .45, d.z).normalize().toArray();
        L.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), cl, [[0, 0], [1, 0], [1, 1], [0, 1]], null, nv);
      }
    }
    const leafM = std('#ffffff', .8, 0, { map: leafTex(), alphaTest: .45, side: T.DoubleSide, vertexColors: true });
    // both faces of a spray take the crown's normal (the default turns it over on the back face, which goes black)
    leafM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );'); };
    leafM.customProgramCacheKey = () => 'village-leaf';
    const bm = B.mesh(std('#ffffff', .95, 0, { vertexColors: true })), lm = L.mesh(leafM);
    for (const m of [bm, lm]) { m.castShadow = m.receiveShadow = true; m.userData.dynamic = true; m.userData.noContact = true; S.add(m); }
    bm.name = 'Street trees (wood)'; lm.name = 'Street trees (leaves)';
    return { wood: B.tris, leaves: L.tris };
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
    // The city's own street trees within 210 m of the opening camera are left out (a cut the width of a tree pit
    // each) and planted again below from this scene's own.
    const eye0 = st(TU, 0, 13), ownTrees = [];
    { const cuts = S.streetCut.slice(), tr = D.tr || [];
      for (let i = 0; i < tr.length; i += 4) { const x = tr[i] / 10, z = tr[i + 1] / 10, d = Math.hypot(x - eye0[0], z - eye0[2]);
        if (d < 210 && !cuts.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r)) { S.streetCut.push([x, z, 2.2]); ownTrees.push([x, z, clamp(tr[i + 2] || 5, 1, 72), (D.trg?.[tr[i + 3]] || '').toLowerCase(), d]); } } }
    const B = await SC._h.baseA(S, D, 'village18', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 330, at: st(150, 0, 0) });
    await SC._h.pause();
    // Bleecker Street and Washington Square are the city's own (districts/greenwich.js); the stretch under the ship is left
    // clear for this scene's wrecks. The Sanctum comes from the MCU registry.
    const under = st(172, 0, 0), thom = st(TU, 0, 55), low = st(TU, 0, RV);
    K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'], clear: [[under[0], under[2], 60], [thom[0], thom[2], 50], [low[0], low[2], 45]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .15 }) || {}).windowDisc;
    const A = SANCTUM.kit(S), R = rng(2018);

    await SC._h.pause();
    // --- the ship, its shaft over the middle of the roadway and its emitter 36 m up; every roof under it is 10 m or
    // more below its tiers. It hangs a little off plumb and barely moves: a slow heave of half a metre.
    const q = catafalque(S), qc = st(TU, 3, RV);   // 3 m up: its lowest point then clears the tallest roof under it by 4 m
    q.position.set(...qc); q.rotation.set(.012, ry, .02, 'YXZ'); S.add(q);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .21) * .5; });
    const bp = st(TU, 0, RV), bm = beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom + .3);
    shipDust(S, q, st, [TU, RV]);
    await SC._h.pause();
    q.userData.trees = streetTrees(S, ownTrees.filter(([x, z]) => !B.ix.inside(x, z, .3)));
    for (const [x, z] of ownTrees) if (!B.ix.inside(x, z, .3)) A.cyl('#3b3228', x, .1, z, .85, .2, 'matte', 0, 0, 6);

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
    // nothing blows across the lens of the opening camera: paper shrinks away and grit drops out within a few metres of it
    const near = (x, z) => T.MathUtils.smoothstep(Math.hypot(x - eye0[0], z - eye0[2]), 4, 10);
    { const pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), one = V(1, 1, 1);
      S.up(t => {
        for (let i = 0; i < pn; i++) { const [u, v0, y, p, s] = pd[i], v = 150 - ((150 - v0 + t * (5 + p * 7)) % 160), [x, , z] = st(u + Math.sin(t * .7 + p * 20) * 2, 0, v);
          pe.set(t * (2 + p * 3) + p * 9, t * 1.3 + p * 4, t * (1.5 + p) + p); pq.setFromEuler(pe); const k = s * near(x, z); paper.setMatrixAt(i, pm.compose(V(x, .1 + y * (.6 + .4 * Math.sin(t * 1.1 + p * 7) ** 2), z), pq, one.set(k, k, k))); }
        paper.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < gn; i++) { const [u, v0, y, p] = gd[i], v = 160 - ((160 - v0 + t * (9 + p * 9)) % 170), [x, , z] = st(u + Math.sin(t + p * 30) * 1.5, 0, v); gp[i * 3] = x; gp[i * 3 + 1] = near(x, z) < .5 ? -4 : .2 + y + Math.sin(t * 1.7 + p * 11) * .8; gp[i * 3 + 2] = z; }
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
    K.haze(S, [st(TU, 6, 46), st(TU, 5, 30), st(TU, 8, 75), st(TU + 2, 7, 110), st(TU - 2, 10, 150), st(TU, 9, 200), st(140, 3, 1)], '#b8b3a9', 52, .2);

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Catafalque', ...st(TU, qc[1] + q.userData.outer + 10, RV));
    S.label('Thompson Street', ...st(151, 14, -12));

    await SC._h.pause();
    // --- camera. The opening stands low in the roadway of Thompson Street just north of the crossing, past the signal's
    // mast arm, and looks up the street at the ship over it. The orbit pivots on a point 30 m down the line of sight, so the viewer's swing stays
    // in the street.
    const eye = V(...st(TU, 1.8, 13)), look = V(...st(TU, 88, RV)).sub(eye).normalize();
    S.cam = cam(eye.toArray(), eye.clone().addScaledVector(look, 30).toArray(), 66); S.swing = .06;
    SANCTUM.loop(S, [
      { p: st(TU + 2.4, 4, RV - 36), t: st(TU, 15, RV), fov: 52 },            // 1 Maw and Cull coming down the beam
      { p: st(TU + 78, 95, RV - 30), t: st(TU, 85, RV), fov: 50 },            // 2 a cleft: the rotor's light on its walls
      { p: st(147.5, 1.9, -12), t: st(TU, 9, 30), fov: 50 },                  // 3 behind the heroes, Maw and Cull in the street
      { p: st(TU - .75, 1.8, RV - 46), t: st(TU - .75, 80, RV - 6), fov: 70 },   // 4 from the roadway, up the south cleft to the rotor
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
  window.BLACKORDER = { maw, cull, catafalque, lanternGate: catafalque, beam, banner };
})();
