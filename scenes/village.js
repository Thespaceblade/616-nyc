// 616 NYC • Avengers: Infinity War (2018). Ebony Maw and Cull Obsidian come down onto Greenwich Village for the
// Time Stone out of the Q-ship, a hand-built model after the owner's references (qship below): a great upright ring
// over the roadway of Thompson Street, north of Bleecker, its front face down the street, with the armoured prow
// and keel that make it a Q, cool white light running round its toothed inner channel, lightning from its keel and
// lower rim to the roofs and a thin beam set down on the asphalt. Late light under broken cloud, dust in the air.
// Maw holds cars in the air, Cull charges with his hammer, Strange and Wong throw up shields, Tony's nanotech
// Mark 50 closes over him and Bruce Banner, who cannot bring out the Hulk, stays back. Spider-Man swings in from
// the north.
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

  // ---------------------------------------------------------------- the Q-ship
  // A hand-built model after the owner's references (a painting of the ring over the river, and views of a fan
  // model for the layout). A huge upright ring, about 310 m across, the hole 60% of it. The outer shell is smooth
  // and round like a tyre; each face steps in through concentric bands to a row of window-like housings and then a
  // recessed channel lined all the way round with close-set radial teeth, where cool white light runs. One side
  // thickens into the prow that makes it a Q: flat armoured plates from about 2 o'clock out to a sharp corner at
  // 3 and down a straight edge to a pointed keel near 5, with machinery standing into the hole at 2 and 3 o'clock
  // and struts from the keel to the ring's inner edge. Paired engines sit low on the ring beside the keel and a
  // small paired pod at 9 o'clock. Worn pale steel and gunmetal, dull red panels and stripes, a little bronze.
  // Local frame: ring in the XY plane, axis along Z (the front face looks down +Z); angles from +X toward +Y, so
  // 3 o'clock is 0 and 6 o'clock is -90 degrees. A point of the ring is (Rc + rho) round the axis at angle a.
  // The whole hull is one mesh; the running light is drawn in its shader.
  const lin = (hex, k = 1) => { const c = new T.Color(hex).multiplyScalar(k); return [c.r, c.g, c.b]; };
  const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, deg = PI / 180;
  const Z2 = [0, 0], Z4 = [Z2, Z2, Z2, Z2];
  const rgba = (r, g, b, o = 1) => `rgba(${r | 0},${g | 0},${b | 0},${o})`;
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  // Faces gathered into one geometry. A face is given the way it looks (hint), so winding is never the caller's job.
  class Faces {
    constructor() { this.P = []; this.N = []; this.U = []; this.C = []; }
    tri(a, b, c, ca, cb, cc, ua, ub, uc, hint, nrm) {
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { let q = b; b = c; c = q; q = cb; cb = cc; cc = q; q = ub; ub = uc; uc = q; nx = -nx; ny = -ny; nz = -nz; if (nrm && nrm.length === 3 && Array.isArray(nrm[0])) nrm = [nrm[0], nrm[2], nrm[1]]; }
      this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      if (nrm && Array.isArray(nrm[0])) this.N.push(...nrm[0], ...nrm[1], ...nrm[2]);
      else if (nrm) this.N.push(nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2]); else this.N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      this.C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]); this.U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
    // col: one colour or four; uv: four pairs
    quad(a, b, c, d, col, uv = Z4, hint, nrm) { const k = Array.isArray(col[0]) ? col : [col, col, col, col]; this.tri(a, b, c, k[0], k[1], k[2], uv[0], uv[1], uv[2], hint, nrm); this.tri(a, c, d, k[0], k[2], k[3], uv[0], uv[2], uv[3], hint, nrm); }
    // a quad with a normal at each corner, for curved skin
    smooth(a, b, c, d, na, nb, nc, nd, col, uv = Z4) { this.tri(a, b, c, col, col, col, uv[0], uv[1], uv[2], na, [na, nb, nc]); this.tri(a, c, d, col, col, col, uv[0], uv[2], uv[3], na, [na, nc, nd]); }
    // a box from its centre and three half-axes; uv(w, h) gives a face its patch of the sheet; skip: faces left out, as 'x+' 'y-' ...
    box(o, ex, ey, ez, col, uv, skip = '') {
      const ax = [ex, ey, ez], len = ax.map(v => Math.hypot(v[0], v[1], v[2])), nm = 'xyz';
      for (let i = 0; i < 3; i++) for (const s of sides) {
        if (skip.includes(nm[i] + (s > 0 ? '+' : '-'))) continue;
        const n = ax[i], u = ax[(i + 1) % 3], v = ax[(i + 2) % 3], lu = len[(i + 1) % 3], lv = len[(i + 2) % 3];
        const pt = (a, b) => [o[0] + s * n[0] + a * u[0] + b * v[0], o[1] + s * n[1] + a * u[1] + b * v[1], o[2] + s * n[2] + a * u[2] + b * v[2]];
        this.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), col, uv ? uv(lu * 2, lv * 2) : Z4, [s * n[0], s * n[1], s * n[2]]);
      }
    }
    // a prism between two points: k sides, radii r0 and r1; ends closed when cap is set (a colour, or true)
    rod(a, b, r0, r1, k, col, cap, uv) {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); d.normalize();
      const e = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = e.clone().cross(d).normalize(), w = d.clone().cross(s);
      const dir = (i) => { const q = i / k * 2 * PI; return s.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)); };
      const at = (o, r, i) => o.clone().addScaledVector(dir(i), r).toArray(), cc = cap === true ? col : cap;
      for (let i = 0; i < k; i++) {
        const n0 = dir(i).toArray(), n1 = dir(i + 1).toArray(), q = uv ? uv(2 * PI * Math.max(r0, r1) / k, L) : Z4;
        if (k > 8) this.smooth(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), n0, n1, n1, n0, col, q);
        else this.quad(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), col, q, dir(i + .5).toArray());
        if (cap) { this.tri(a, at(A, r0, i + 1), at(A, r0, i), cc, cc, cc, Z2, Z2, Z2, d.clone().negate().toArray()); this.tri(b, at(B, r1, i), at(B, r1, i + 1), cc, cc, cc, Z2, Z2, Z2, d.toArray()); }
      }
    }
    get tris() { return this.P.length / 9; }
    mesh(mat) {
      const g = new T.BufferGeometry();
      for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
      return new T.Mesh(g, mat);
    }
  }

  const QS = { Rc: 124, H: 31, D: 24, N: 240 };
  // Half the section, (rho, z), from the rim round the front face to the wall of the hole; mirrored for the back.
  // The shell is a rounded superellipse as far as the shoulder; then a step, a flat band, a raised rib, the band the
  // housings stand on, the channel (wall, floor, wall), the inner lip, and the rounded edge of the hole.
  const HALF = (() => {
    const { H, D } = QS, n = 2.5, p = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * 1.152, c = Math.cos(t), s = Math.sin(t); p.push([H * c ** (2 / n), D * s ** (2 / n)]); }
    p.push([14.2, 20.6], [6, 20.2], [5.5, 21.6], [3.4, 21.6], [2.9, 19.6], [-7, 19], [-7.5, 12.9], [-23, 12.6], [-23.6, 16.6], [-26.5, 16.3], [-29.4, 13.2], [-31, 7.5], [-31.4, 0]);
    return p;
  })();
  const PROF = HALF.concat(HALF.slice(1, -1).reverse().map(([r, z]) => [r, -z]));
  // the hull's colours (albedo; the sheet's panel lines and wear multiply them)
  const HC = { steel: lin('#9da1a3'), pale: lin('#b7b9b6'), light: lin('#cacbc6'), gun: lin('#6a6f76'), dark: lin('#2f3238'), tread: lin('#7f8387'), red: lin('#844238'), redD: lin('#6f3a33'), bronze: lin('#96805e'), glass: lin('#3c4650'), tooth: lin('#454a52') };
  const nearDeg = a => ((a % 360) + 540) % 360 - 180;
  // where the worn red paint mostly is: the left and lower-left of the ring, as in the painting
  const redZone = a => { const d = nearDeg(a); return d > 165 || d < -95; };
  // under the prow (degrees): the ring's face is covered there
  const PROW_A = [38, -80], underProw = a => { const d = nearDeg(a); return d < PROW_A[0] + 2 && d > PROW_A[1] - 2; };

  // Sweep the closed section round the axis into F. Normals are smooth round the ring and along the section except
  // at corners sharper than about 35 degrees. Metre UVs, 30 m to the sheet.
  function ringSkin(F) {
    const { Rc, N } = QS, prof = PROF, m = prof.length, L = HALF.length - 1, len = [0], en = [], vn = [];
    for (let i = 1; i <= m; i++) { const a = prof[i - 1], b = prof[i % m]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    let area = 0; for (let i = 0; i < m; i++) { const a = prof[i], b = prof[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < m; i++) { const p = prof[i], q = prof[(i + 1) % m], dr = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dr, dz) || 1; en.push([sg * dz / l, -sg * dr / l]); }
    for (let i = 0; i < m; i++) {
      const e = en[i], pv = en[(i - 1 + m) % m], nx = en[(i + 1) % m], soft = (a, b) => a[0] * b[0] + a[1] * b[1] > .82;
      const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
      vn.push([soft(e, pv) ? avg(e, pv) : e, soft(e, nx) ? avg(e, nx) : e]);
    }
    // the colour of strip e (counted from the rim, the same on both faces) at segment j
    const col = (e, j, face) => {
      const a = (j + .5) / N * 360, red = redZone(a), tone = (g, s) => .88 + .2 * hash(Math.floor(j / g) + face * 91, s);
      if (e < 10) {                                                     // the shell
        if (e < 2) return mulc(HC.tread, tone(8, e));
        if (e >= 5 && e <= 8 && hash(Math.floor(j / 7) + face * 53, 7 + (e > 6)) < (red ? .62 : .14)) return mulc(e === 5 ? HC.redD : HC.red, tone(7, 3));
        if (e === 3 && hash(Math.floor(j / 22), 5) < (red ? .7 : .25)) return mulc(HC.redD, tone(22, 4));
        if (e === 9) return mulc(HC.gun, tone(6, 9));
        return mulc(hash(Math.floor(j / 6) + face * 17, e >> 1) < .2 ? HC.pale : HC.steel, tone(6, e >> 1));
      }
      if (e === 10) return HC.dark;
      if (e === 11) { const h = hash(Math.floor(j / 4) + face * 29, 11); return mulc(h < .1 ? HC.bronze : h < (red ? .46 : .2) ? HC.red : HC.pale, tone(4, 11)); }
      if (e <= 14) return mulc(HC.gun, tone(12, 13));
      if (e === 15) return mulc(hash(Math.floor(j / 5) + face * 7, 15) < .25 ? HC.steel : HC.gun, tone(5, 15));
      if (e <= 18) return HC.dark;
      if (e === 19) return mulc(HC.steel, tone(3, 19));
      if (e === 22) return mulc(HC.gun, tone(9, 22));
      return mulc(hash(Math.floor(j / 9) + face * 3, 20) < (red ? .3 : .1) ? HC.redD : HC.steel, tone(9, 20));
    };
    for (let j = 0; j < N; j++) {
      const aa = j / N * 2 * PI, ab = (j + 1) / N * 2 * PI, ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
      for (let i = 0; i < m; i++) {
        const p = prof[i], q = prof[(i + 1) % m], [n0, n1] = vn[i], e = i < L ? i : 2 * L - 1 - i;
        const A0 = [(Rc + p[0]) * ca, (Rc + p[0]) * sa, p[1]], A1 = [(Rc + q[0]) * ca, (Rc + q[0]) * sa, q[1]];
        const B0 = [(Rc + p[0]) * cb, (Rc + p[0]) * sb, p[1]], B1 = [(Rc + q[0]) * cb, (Rc + q[0]) * sb, q[1]];
        const nA0 = [n0[0] * ca, n0[0] * sa, n0[1]], nB0 = [n0[0] * cb, n0[0] * sb, n0[1]], nA1 = [n1[0] * ca, n1[0] * sa, n1[1]], nB1 = [n1[0] * cb, n1[0] * sb, n1[1]];
        const uA = aa * Rc / 30, uB = ab * Rc / 30, v0 = len[i] / 30, v1 = len[i + 1] / 30;
        F.smooth(A0, B0, B1, A1, nA0, nB0, nB1, nA1, col(e, j, i < L ? 0 : 1), [[uA, v0], [uB, v0], [uB, v1], [uA, v1]]);
      }
    }
  }

  // The sheet: hull plate 30 m to the tile. Long panels in rows about 2 m high, each its own tone, hairline seams
  // with a lit lower edge, louvres, hatches, rivet rows and small boxes, then rain streaks, chips and scratches.
  // It is light grey: the hull's colours multiply it. It also serves as the bump map.
  let plateT = null;
  function hullTex() {
    if (plateT) return plateT;
    const R = rng(1801), N = 1024;
    plateT = K.tex(K.cv(N, N, g => {
      g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, N, N);
      for (let y = 0; y < N; y += 128) {
        let x = -R() * 300;
        while (x < N) {
          const w = 120 + R() * R() * 520, v = 204 + R() * 18;
          g.fillStyle = rgba(v, v, v + 2); g.fillRect(x, y, w, 128);
          if (R() < .08) { g.fillStyle = 'rgba(70,56,46,.12)'; g.fillRect(x, y, w, 128); }
          g.strokeStyle = 'rgba(18,20,24,.42)'; g.lineWidth = 1.1; g.strokeRect(x + .5, y + .5, w, 128);
          g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 2, y + 2, w - 3, 1);
          // lighter seams inside the plate, then what is fixed to it
          g.fillStyle = 'rgba(18,20,24,.2)';
          for (const sy of [32, 64, 96]) if (R() < .55) g.fillRect(x, y + sy, w, 1);
          for (let sx = 40 + R() * 60; sx < w; sx += 50 + R() * 120) g.fillRect(x + sx, y + (R() < .5 ? 0 : 64), 1, 64);
          for (let d = 0, nd = 1 + w / 110 | 0; d < nd; d++) {
            const k = R(), dx = x + 8 + R() * Math.max(1, w - 60), dy = y + 8 + R() * 90;
            if (k < .22) { const n = 4 + R() * 5 | 0; g.fillStyle = 'rgba(14,15,18,.7)'; for (let i = 0; i < n; i++) g.fillRect(dx, dy + i * 4, 22 + R() * 12, 1.6); }
            else if (k < .42) { const hw = 14 + R() * 26, hh = 10 + R() * 22; g.fillStyle = 'rgba(20,22,26,.16)'; g.fillRect(dx, dy, hw, hh); g.strokeStyle = 'rgba(14,15,18,.5)'; g.lineWidth = 1; g.strokeRect(dx + .5, dy + .5, hw, hh); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(dx + 1, dy + hh, hw, 1); }
            else if (k < .56) { g.fillStyle = 'rgba(16,18,20,.45)'; for (let i = 0; i < 40; i += 8) g.fillRect(dx + i, dy, 1.6, 1.6); }
            else if (k < .66) { const bw = 8 + R() * 16; g.fillStyle = 'rgba(236,237,240,.45)'; g.fillRect(dx, dy, bw, 6 + R() * 8); g.fillStyle = 'rgba(10,10,12,.5)'; g.fillRect(dx, dy + 8 + R() * 6, bw, 2); }
          }
          x += w;
        }
      }
      for (let i = 0; i < 12; i++) { const x = R() * N, y = R() * N, r = 120 + R() * 240, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < .6 ? 'rgba(40,34,30,.16)' : 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 36000; i++) { const v = 120 + R() * 135 | 0; g.fillStyle = rgba(v, v, v, .1); g.fillRect(R() * N, R() * N, 1 + R() * 2, 1); }
      for (let i = 0; i < 70; i++) { const x = R() * N, y = Math.floor(R() * 8) * 128 + 2, h = 30 + R() * 150, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(34,28,24,.22)'); gr.addColorStop(1, 'rgba(34,28,24,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + R() * 9, h); }
      for (let i = 0; i < 500; i++) { g.fillStyle = R() < .5 ? 'rgba(240,240,240,.3)' : 'rgba(30,26,24,.3)'; g.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 2); }
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = R() * N, y = R() * N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 46, y + (R() - .5) * 7); g.stroke(); }
    }));
    plateT.wrapS = plateT.wrapT = T.RepeatWrapping; plateT.anisotropy = 8;
    return plateT;
  }
  // The hull's material. Its shader adds wide slow stains over the plate, a blue-violet cast on faces turned to the
  // ground, and the light in the channel: bright heads with long tails running one way round the ring and fainter
  // ones the other way, on the channel's floor and up the teeth, with a spill on the lip and housings beside it.
  // u.value.x is the time.
  function hullMat(u) {
    const { Rc } = QS, map = hullTex();
    const m = std('#ffffff', .78, .3, { map, bumpMap: map, bumpScale: .06, vertexColors: true, envMapIntensity: .4 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uQ = u;
      sh.vertexShader = 'varying vec3 vQp; varying vec3 vQn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQp = position; vQn = normal;');
      sh.fragmentShader = `varying vec3 vQp; varying vec3 vQn; uniform vec4 uQ;
        float qH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float qV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( qH( i ), qH( i + vec2( 1., 0. ) ), f.x ), mix( qH( i + vec2( 0., 1. ) ), qH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float qR = length( vQp.xy ), qA = atan( vQp.y, vQp.x ), qZ = abs( vQp.z );
        float qS = qV( vec2( qA * 7., qR * .04 + vQp.z * .03 ) ) * .7 + qV( vec2( qA * 23. + 3., qR * .1 + vQp.z * .08 ) ) * .3;
        diffuseColor.rgb *= mix( 1.05, .8, smoothstep( .3, .85, qS ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .8, .84, 1.2 ) + vec3( .004, .003, .012 ), smoothstep( .1, .9, - vQn.y ) * .7 );`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float inCh = smoothstep( ${(Rc - 24.2).toFixed(1)}, ${(Rc - 23).toFixed(1)}, qR ) * ( 1. - smoothstep( ${(Rc - 7.6).toFixed(1)}, ${(Rc - 6.6).toFixed(1)}, qR ) ) * ( 1. - smoothstep( 18.6, 19.6, qZ ) ) * step( 11.5, qZ );
          float turn = qA * .1591549;
          float h1 = fract( turn * 5. - uQ.x * .36 ), h2 = fract( - turn * 8. - uQ.x * .2 + .37 );
          float head = pow( h1, 9. ) * ( 1. - smoothstep( .9, 1., h1 ) ) * 2.2 + .3 * pow( h2, 12. ) * ( 1. - smoothstep( .92, 1., h2 ) ) * 2.;
          float run = head * 3.4 + .06 + .03 * sin( qA * 40. + uQ.x * 2.3 );
          float deep = 1. - smoothstep( 12.9, 17.8, qZ );
          totalEmissiveRadiance += vec3( .74, .88, 1. ) * run * inCh * ( .25 + 1.6 * deep * deep );
          float by = max( ${(Rc - 23.6).toFixed(1)} - qR, qR - ${(Rc - 7).toFixed(1)} );
          float spill = exp( - max( by, 0. ) / 6. ) * ( 1. - inCh ) * smoothstep( 9., 13., qZ ) * ( 1. - smoothstep( 22.6, 25., qZ ) );
          totalEmissiveRadiance += vec3( .7, .86, 1. ) * diffuseColor.rgb * run * spill * .55;
        }`);
    };
    m.customProgramCacheKey = () => 'qship-hull';
    return m;
  }

  // where a ray from the centre at angle a (degrees) crosses a polyline given in polar order
  const polar = (a, r) => [Math.cos(a * deg) * r, Math.sin(a * deg) * r];
  function rayHit(a, poly) {
    const c = Math.cos(a * deg), s = Math.sin(a * deg);
    for (let i = 1; i < poly.length; i++) {
      const p = poly[i - 1], q = poly[i], dx = q[0] - p[0], dy = q[1] - p[1], den = c * dy - s * dx; if (Math.abs(den) < 1e-9) continue;
      const t = (p[0] * dy - p[1] * dx) / den, k = Math.abs(dx) > Math.abs(dy) ? (c * t - p[0]) / dx : (s * t - p[1]) / dy;
      if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) return t;
    }
    return Math.hypot(...poly[poly.length - 1]);
  }
  // The prow in plan: its outer edge (out to the sharp corner, straight down to the keel's point, back along the
  // bottom to the ring), the ridge its plates rise to, and its inner edge inside the hole.
  const PROW = (() => {
    const { Rc, H } = QS, Ro = Rc + H, Ri = Rc - H;
    const out = [polar(38, Ro - 4), polar(27, Ro + 17), polar(14, Ro + 46), [228, -16], [138, -151], polar(-60, Ro + 16), polar(-72, Ro + 4), polar(-80, Ro - 3)];
    const rid = [polar(38, Rc + 8), polar(27, Rc + 21), polar(14, Rc + 40), [192, -18], [128, -129], polar(-62, Rc + 17), polar(-72, Rc + 8), polar(-80, Rc + 1)];
    const inn = [polar(38, Ri + 6), polar(27, Ri - 5), polar(14, Ri - 13), polar(-4, Ri - 21), polar(-26, Ri - 29), polar(-48, Ri - 27), polar(-62, Ri - 18), polar(-72, Ri - 8), polar(-80, Ri)];
    return [38, 32, 27, 20, 14, 5, -4, -15, -26, -37, -48, -56, -64, -72, -80].map(a => {
      const bump = Math.sin(PI * (38 - a) / 118) ** .6, tip = Math.exp(-(((a + 48) / 9) ** 2));
      return { a, o: rayHit(a, out), r: rayHit(a, rid), i: rayHit(a, inn), zo: 9 - 6.5 * tip, zr: 24.5 + 13 * bump - 16 * tip, zi: 22.6 + 3.4 * bump };
    });
  })();

  function qship(S) {
    const { Rc, H, N } = QS, Ro = Rc + H, Ri = Rc - H, g = new T.Group(); g.name = 'Q-ship';
    const F = new Faces(), LT = new Faces(), R = rng(1877), turn = { value: new T.Vector4() };
    const uvR = (w, h) => { const u = R() * 8, v = R() * 8; return [[u, v], [u + w / 30, v], [u + w / 30, v + h / 30], [u, v + h / 30]]; };
    const uvP = p => [p[0] / 52, p[1] / 52];
    // a frame at angle a (degrees): out along the radius, round the ring, along the axis
    const fr = a => { const c = Math.cos(a * deg), s = Math.sin(a * deg); return { er: [c, s, 0], et: [-s, c, 0], at: (r, t = 0, z = 0) => [c * r - s * t, s * r + c * t, z] }; };
    const sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k], EZ = [0, 0, 1];
    const tone = (c, k = .14) => mulc(c, 1 - k + 2 * k * R());

    ringSkin(F);

    // ---- on both faces: the housings on their band, and the teeth in the channel
    for (const s of sides) {
      for (let k = 0; k < 48; k++) { const a = (k + .5) / 48 * 360; if (underProw(a)) continue; const f = fr(a), wide = k % 6 === 5;
        F.box(f.at(Rc - 2, 0, s * 20.5), sc(f.er, 4.6), sc(f.et, wide ? 6.6 : 5.3), sc(EZ, 1.8), tone(k % 7 === 3 ? HC.bronze : HC.steel), uvR, s > 0 ? 'z-' : 'z+');
        F.box(f.at(Rc - 2, 0, s * 20.6), sc(f.er, 3), sc(f.et, wide ? 5.2 : 3.9), sc(EZ, 1.82), tone(HC.glass, .1), uvR, s > 0 ? 'z-' : 'z+');
        if (k % 4 === 1) F.box(f.at(Rc + 10.2, 0, s * 20.9), sc(f.er, 2.6), sc(f.et, 7), sc(EZ, .9), tone(HC.gun), uvR, s > 0 ? 'z-' : 'z+'); }
      const NT = 270;
      for (let k = 0; k < NT; k++) { const a = (k + .5) / NT * 360; if (underProw(a)) continue; const f = fr(a), tall = k % 9 === 0 ? 1 : 0;
        F.box(f.at(Rc - 15.3, 0, s * (15.1 + tall * .5)), sc(f.er, 7.4), sc(f.et, .62), sc(EZ, 2.4 + tall * .5), tall ? HC.gun : HC.tooth, null, 'x+x-' + (s > 0 ? 'z-' : 'z+')); }
    }

    // ---- the prow: plates between stations, flat-shaded so each catches the light on its own
    const P3 = (st, r, z) => [Math.cos(st.a * deg) * r, Math.sin(st.a * deg) * r, z];
    const bandsOR = [[0, .1, 'gun'], [.1, .25, 'pale'], [.25, .31, 'red'], [.31, .6, 'light'], [.6, .66, 'redD'], [.66, 1, 'pale']];
    const bandsRI = [[0, .42, 'pale'], [.42, .52, 'red'], [.52, 1, 'steel']];
    for (let k = 0; k + 1 < PROW.length; k++) {
      const A = PROW[k], B = PROW[k + 1], am = (A.a + B.a) / 2, fm = fr(am);
      for (const s of sides) {
        const O0 = P3(A, A.o, s * A.zo), O1 = P3(B, B.o, s * B.zo), R0 = P3(A, A.r, s * A.zr), R1 = P3(B, B.r, s * B.zr), I0 = P3(A, A.i, s * A.zi), I1 = P3(B, B.i, s * B.zi);
        const strip = (p0, p1, q0, q1, f0, f1, c) => { const a = lerp3(p0, q0, f0), b = lerp3(p1, q1, f0), cc = lerp3(p1, q1, f1), d = lerp3(p0, q0, f1); F.quad(a, b, cc, d, c, [uvP(a), uvP(b), uvP(cc), uvP(d)], [0, 0, s]); };
        const low = clamp((-am - 12) / 40, 0, 1), cast = c => [c[0] * (1 - .22 * low), c[1] * (1 - .2 * low), c[2] * (1 + .04 * low)];
        for (const [f0, f1, c] of bandsOR) strip(O0, O1, R0, R1, f0, f1, cast(mulc(HC[c], .9 + .16 * hash(k + (s > 0 ? 0 : 40), f0 * 10))));
        for (const [f0, f1, c] of bandsRI) strip(R0, R1, I0, I1, f0, f1, cast(mulc(HC[c], .9 + .16 * hash(k + (s > 0 ? 9 : 50), f0 * 10 + 3))));
        // a raised slab of armour between the two red lines, and smaller plates and boxes on the inner slope
        if (k >= 1 && k <= 10) {
          const c4 = [lerp3(lerp3(O0, R0, .34), lerp3(O1, R1, .34), .07), lerp3(lerp3(O0, R0, .34), lerp3(O1, R1, .34), .93), lerp3(lerp3(O0, R0, .57), lerp3(O1, R1, .57), .93), lerp3(lerp3(O0, R0, .57), lerp3(O1, R1, .57), .07)];
          const n = V(c4[1][0] - c4[0][0], c4[1][1] - c4[0][1], c4[1][2] - c4[0][2]).cross(V(c4[3][0] - c4[0][0], c4[3][1] - c4[0][1], c4[3][2] - c4[0][2])).normalize(); if (n.z * s < 0) n.negate();
          const up = c4.map(p => [p[0] + n.x * 1.5, p[1] + n.y * 1.5, p[2] + n.z * 1.5]), col = tone(k % 4 === 2 ? HC.bronze : HC.light, .08);
          F.quad(up[0], up[1], up[2], up[3], col, up.map(uvP), n.toArray());
          for (let e = 0; e < 4; e++) { const a = c4[e], b = c4[(e + 1) % 4], a2 = up[e], b2 = up[(e + 1) % 4], mid = [(a[0] + b[0]) / 2 - (c4[0][0] + c4[2][0]) / 2, (a[1] + b[1]) / 2 - (c4[0][1] + c4[2][1]) / 2, (a[2] + b[2]) / 2 - (c4[0][2] + c4[2][2]) / 2]; F.quad(a, b, b2, a2, mulc(col, .6), Z4, mid); }
        }
        for (let e = 0; e < 1; e++) { const u = .2 + R() * .6, v = .15 + R() * .7, p = lerp3(lerp3(R0, I0, v), lerp3(R1, I1, v), u), w = 2 + R() * 4.5, l = 3 + R() * 7;
          F.box([p[0], p[1], p[2] + s * .3], sc(fm.er, l), sc(fm.et, w), sc(EZ, .7 + R() * .9), tone(R() < .5 ? HC.light : R() < .3 ? HC.redD : HC.steel), uvR, s > 0 ? 'z-' : 'z+'); }
      }
      // the outer edge (a wall as thick as the plate is there) and the wall facing the hole
      { const a = P3(A, A.o, A.zo), b = P3(B, B.o, B.zo), c = P3(B, B.o, -B.zo), d = P3(A, A.o, -A.zo); F.quad(a, b, c, d, mulc(HC.gun, .8 + .3 * hash(k, 77)), [uvP(a), uvP(b), [uvP(c)[0], uvP(c)[1] + .6], [uvP(d)[0], uvP(d)[1] + .6]], fm.er);
        const e = P3(A, A.o, 2.2), f = P3(B, B.o, 2.2), h = P3(B, B.o, -2.2), i = P3(A, A.o, -2.2), o = sc(fm.er, .35); F.quad(e.map((v, q) => v + o[q]), f.map((v, q) => v + o[q]), h.map((v, q) => v + o[q]), i.map((v, q) => v + o[q]), HC.redD, Z4, fm.er); }
      { const a = P3(A, A.i, A.zi), b = P3(B, B.i, B.zi), c = P3(B, B.i, -B.zi), d = P3(A, A.i, -A.zi); F.quad(a, b, c, d, mulc(HC.gun, .7 + .3 * hash(k, 78)), [[k * .4, 0], [k * .4 + .4, 0], [k * .4 + .4, 1.6], [k * .4, 1.6]], sc(fm.er, -1)); }
    }
    for (const st of [PROW[0], PROW[PROW.length - 1]]) { const f = fr(st.a), h = sc(f.et, st === PROW[0] ? 1 : -1), pts = [P3(st, st.o, st.zo), P3(st, st.r, st.zr), P3(st, st.i, st.zi), P3(st, st.i, -st.zi), P3(st, st.r, -st.zr), P3(st, st.o, -st.zo)];
      for (let i = 1; i + 1 < pts.length; i++) F.tri(pts[0], pts[i], pts[i + 1], HC.gun, HC.gun, HC.gun, Z2, Z2, Z2, h); }

    // ---- machinery standing into the hole at 2 and 3 o'clock: stepped decks, each a block and a wider thin shelf
    const works = (a, r0, steps, dr, ht, hz, barrels) => {
      const f = fr(a);
      for (let k = 0; k < steps; k++) { const rc = r0 - (k + .5) * dr, t = ht * (1 - .14 * k), z = hz * (1 - .15 * k);
        F.box(f.at(rc, 0, 0), sc(f.er, dr / 2 + .4), sc(f.et, t), sc(EZ, z), tone(k % 2 ? HC.gun : HC.steel), uvR, 'x+');
        F.box(f.at(rc - dr / 2 + .5, 0, 0), sc(f.er, .5), sc(f.et, t + 2.6), sc(EZ, z + 2.4), tone(HC.light, .06), uvR);
        for (let e = 0; e < 7; e++) { const sd = R() < .5 ? -1 : 1, w = 1 + R() * 3; F.box(f.at(rc + (R() - .5) * dr * .6, (R() - .5) * 1.6 * t, sd * (z + .5)), sc(f.er, 1 + R() * 2), sc(f.et, w), sc(EZ, .6 + R() * 1.6), tone(R() < .25 ? HC.red : R() < .5 ? HC.pale : HC.gun), uvR, sd > 0 ? 'z-' : 'z+'); }
        for (const sd of sides) F.box(f.at(rc, sd * (t + .4), 0), sc(f.er, dr * .3), sc(f.et, .6), sc(EZ, z * .7), tone(HC.dark, .1), null, sd > 0 ? 'y-' : 'y+'); }
      const rin = r0 - steps * dr;
      for (let e = 0; e < barrels; e++) { const t = (e - (barrels - 1) / 2) * 12.5; F.rod(f.at(rin + 3, t, 0), f.at(rin - 17, t, 0), 5.4, 4.8, 14, tone(HC.steel), HC.dark, uvR); F.rod(f.at(rin - 17, t, 0), f.at(rin - 20, t, 0), 3.4, 3.4, 10, HC.dark, HC.dark); }
      for (let e = 0; e < 4; e++) { const t = (R() - .5) * ht * 1.4, z = (R() - .5) * hz; F.rod(f.at(rin + 2, t, z), f.at(rin - 5 - R() * 9, t, z), .35, .2, 5, HC.gun); }
    };
    works(31, Ri + 8, 5, 7, 15, 23, 0);
    works(3, Ri - 10, 5, 7, 19, 25, 2);
    works(-17, Ri - 22, 2, 6, 9, 20, 0);

    // ---- struts from the keel up to the ring's inner edge, across the lower corner of the hole
    for (const s of sides) for (let k = 0; k < 4; k++) {
      const a = [Math.cos((-55 - k * 3) * deg) * (Ri - 14), Math.sin((-55 - k * 3) * deg) * (Ri - 14), s * (15 - k * 2)], b = [Math.cos((-106 - k * 12) * deg) * (Ri + 1.5), Math.sin((-106 - k * 12) * deg) * (Ri + 1.5), s * (13 - k)];
      F.rod(a, b, 1.25, .9, 6, tone(k % 2 ? HC.steel : HC.gun), false, uvR);
      if (k) { const m0 = lerp3(a, b, .45), pa = [Math.cos((-55 - (k - 1) * 3) * deg) * (Ri - 14), Math.sin((-55 - (k - 1) * 3) * deg) * (Ri - 14), s * (15 - (k - 1) * 2)], pb = [Math.cos((-106 - (k - 1) * 12) * deg) * (Ri + 1.5), Math.sin((-106 - (k - 1) * 12) * deg) * (Ri + 1.5), s * (13 - k + 1)]; F.rod(m0, lerp3(pa, pb, .62), .6, .6, 5, HC.gun); }
    }

    // ---- engines low on the ring beside the keel: a block round the tube, a pair of drums out of each face and
    // a pair slung under it; and the small pod at 9 o'clock with its own pair
    const glow = lin('#7f9fd8', .32);
    { const f = fr(-106);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 34.5), sc(f.et, 12), sc(EZ, 26.5), tone(HC.gun, .05), uvR);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 36.5), sc(f.et, 6), sc(EZ, 28.5), tone(HC.steel, .05), uvR);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 28), sc(f.et, 15), sc(EZ, 22), tone(HC.redD, .05), uvR);
      for (const s of sides) for (const dr of [-11, 11]) { F.rod(f.at(Rc + 2 + dr, 0, s * 26), f.at(Rc + 2 + dr, 0, s * 41), 7.4, 6.6, 18, tone(HC.steel, .05), false, uvR); F.rod(f.at(Rc + 2 + dr, 0, s * 38), f.at(Rc + 2 + dr, 0, s * 41.2), 5.4, 5.4, 16, HC.dark, HC.dark); F.rod(f.at(Rc + 2 + dr, 0, s * 31), f.at(Rc + 2 + dr, 0, s * 33.4), 8.1, 8.1, 18, HC.gun);
        LT.rod(f.at(Rc + 2 + dr, 0, s * 40.2), f.at(Rc + 2 + dr, 0, s * 40.6), 3.6, 3.6, 14, glow, glow); }
      for (const s of sides) { F.rod(f.at(Ro + 4, 6, s * 9.5), f.at(Ro + 4, -30, s * 9.5), 6.4, 5.6, 16, tone(HC.steel, .05), false, uvR); F.rod(f.at(Ro + 4, -27, s * 9.5), f.at(Ro + 4, -30.2, s * 9.5), 4.5, 4.5, 14, HC.dark, HC.dark); F.rod(f.at(Ro + 4, -14, s * 9.5), f.at(Ro + 4, -16.4, s * 9.5), 7, 7, 16, HC.gun);
        LT.rod(f.at(Ro + 4, -29.2, s * 9.5), f.at(Ro + 4, -29.6, s * 9.5), 3, 3, 12, glow, glow); }
      F.box(f.at(Ro + 4, -2, 0), sc(f.er, 7), sc(f.et, 9), sc(EZ, 17.5), tone(HC.gun, .05), uvR); }
    { const f = fr(180);
      F.box(f.at(Rc + 8, 0, 0), sc(f.er, 25), sc(f.et, 6.5), sc(EZ, 25.6), tone(HC.gun, .05), uvR);
      F.box(f.at(Ro + 1.5, 0, 0), sc(f.er, 2.6), sc(f.et, 9.5), sc(EZ, 12), tone(HC.steel, .05), uvR);
      for (const s of sides) { F.rod(f.at(Ro + 3, 0, s * 5.4), f.at(Ro + 10, 0, s * 5.4), 3.4, 3, 14, tone(HC.pale, .05), HC.dark, uvR); F.rod(f.at(Rc + 10, 0, s * 25), f.at(Rc + 10, 0, s * 31), 3.8, 3.4, 14, tone(HC.pale, .05), HC.dark, uvR); } }

    // ---- the emitter in the rim at the bottom: a collar and the lens
    { const f = fr(-90); F.rod(f.at(Ro - 2, 0, 0), f.at(Ro + 2.2, 0, 0), 10.5, 9.6, 24, HC.gun, HC.dark); F.rod(f.at(Ro + 2.2, 0, 0), f.at(Ro + 2.9, 0, 0), 7.2, 7.2, 20, HC.dark);
      LT.rod(f.at(Ro + 2.3, 0, 0), f.at(Ro + 2.45, 0, 0), 6.2, 6.2, 20, lin('#c9fff0', 1.3), lin('#c9fff0', 1.3)); }
    // a few lit windows among the housings
    for (const s of sides) for (let k = 0; k < 48; k++) { const a = (k + .5) / 48 * 360; if (underProw(a) || hash(k, s) > .3) continue; const f = fr(a); LT.box(f.at(Rc - 2, (hash(k, 3) - .5) * 5, s * 22.46), sc(f.er, .5), sc(f.et, 1.1), sc(EZ, .02), lin('#dfeaff', .9), null, s > 0 ? 'z-' : 'z+'); }

    const hull = F.mesh(hullMat(turn)); hull.castShadow = hull.receiveShadow = true; hull.name = 'Q-ship hull';
    const lamps = LT.mesh(new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, fog: false }));
    g.add(hull, lamps);
    S.up(t => { turn.value.x = t; });
    g.userData = { bottom: -(Ro + 2.9), outer: Ro, R: Rc, inner: Ri, keel: [138, -151, 0], tris: F.tris + LT.tris };
    return g;
  }

  // ---------------------------------------------------------------- lightning under the ship
  // Pale arcs crackle from the keel and the lower rim toward the roofs. Each is a jagged path with a few forks, drawn
  // once as crossed ribbons; they are sorted into six sets and each tick of a twelfth of a second shows at most
  // three of them, so nothing is rebuilt. A turquoise-white glow hangs where they strike. from: [x, y, z, length] in
  // the ship's own frame.
  function arcs(S, q, from) {
    const R = rng(1881), inv = q.quaternion.clone().invert(), down = V(0, -1, 0).applyQuaternion(inv), px = V(1, 0, 0).applyQuaternion(inv), pz = V(0, 0, 1).applyQuaternion(inv);
    const NS = 6, sets = Array.from({ length: NS }, () => []), ends = [];
    const seg = (P, a, b, w, k) => { const d = b.clone().sub(a), s = V().crossVectors(d, px).normalize().multiplyScalar(w), u = V().crossVectors(d, s).normalize().multiplyScalar(w);
      for (const e of [s, u]) { const p = [a.clone().sub(e), a.clone().add(e), b.clone().add(e), b.clone().sub(e)]; for (const i of [0, 1, 2, 0, 2, 3]) P.push(p[i].x, p[i].y, p[i].z, k); } };
    const bolt = (P, a, b, n, amp, w, k, fork) => {
      let pts = [a, b];
      for (let l = 0; l < n; l++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const L = pts[i - 1].distanceTo(pts[i]), m = pts[i - 1].clone().lerp(pts[i], .35 + R() * .3); m.addScaledVector(px, (R() - .5) * L * amp).addScaledVector(pz, (R() - .5) * L * amp).addScaledVector(down, (R() - .5) * L * amp * .4); o.push(m, pts[i]); } pts = o; }
      for (let i = 1; i < pts.length; i++) { seg(P, pts[i - 1], pts[i], w * (1 - .55 * i / pts.length), k);
        if (fork && R() < .24) bolt(P, pts[i], pts[i].clone().addScaledVector(down, 5 + R() * 13).addScaledVector(px, (R() - .5) * 24).addScaledVector(pz, (R() - .5) * 24), 2, .5, w * .5, k * .55, false); }
    };
    from.forEach((f, i) => { const a = V(f[0], f[1], f[2]), b = a.clone().addScaledVector(down, f[3]).addScaledVector(px, (R() - .5) * f[3] * .8).addScaledVector(pz, (R() - .5) * f[3] * .6); ends.push(b.x, b.y, b.z); bolt(sets[i % NS], a, b, 4, .4, .36, 1, true); });
    const mat = new T.MeshBasicMaterial({ color: '#c4ecf8', vertexColors: true, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const meshes = sets.map(P => { const g = new T.BufferGeometry(), n = P.length / 4, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos.set(P.slice(i * 4, i * 4 + 3), i * 3); col.fill(P[i * 4 + 3], i * 3, i * 3 + 3); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
      const m = new T.Mesh(g, mat); m.userData.dynamic = true; m.visible = false; m.renderOrder = 3; q.add(m); return m; });
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(ends, 3)); gg.computeBoundingSphere();
    const gm = new T.PointsMaterial({ map: K.dotTex, color: '#8ff2e6', size: 95, transparent: true, opacity: .045, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const glow = new T.Points(gg, gm); glow.userData.dynamic = true; q.add(glow);
    const lamp = new T.PointLight('#a9fff0', 1, 70, 1.6); lamp.position.set(from[0][0], from[0][1], from[0][2]).addScaledVector(down, from[0][3] * .8); q.add(lamp);
    let last = -1;
    S.up(t => {
      const k = Math.floor(t * 12); if (k === last) return; last = k;
      let lit = 0;
      meshes.forEach((m, i) => { m.visible = hash(k, i * 3.1) > .58 && lit < 3; if (m.visible) lit++; });
      gm.opacity = .05 + .05 * lit * (.6 + .4 * hash(k, 9)); lamp.intensity = .4 + .9 * lit;
    });
    return meshes;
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

  // ---------------------------------------------------------------- dust round the ship
  // The ship draws the street's dust and litter up to it: a twisting updraft that climbs between the housefronts to the
  // emitter (H up), low dust banks along the street under it, and haze hanging against its lower rim and keel so they
  // sit back in the air. Every cloud is still points in a turning or sliding group.
  function shipDust(S, q, at, F, H) {
    const R = rng(1804), dust = new T.Color('#cdbfa6'), smoke = K.smokeTex || K.dotTex;
    const cloud = (parent, list, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeBoundingSphere(); const m = new T.Points(g, new T.PointsMaterial({ transparent: true, depthWrite: false, ...o })); parent.add(m); return m; };
    const foot = at(F[0], 0, F[1]), col = new T.Group(); col.position.set(foot[0], 0, foot[2]); col.userData.dynamic = true; S.add(col);
    // the updraft: a helix of dust, inside the roadway, drawn twice end to end and slid up; litter rides in it
    const up = [], bits = new Faces(), tones = ['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'].map(c => lin(c));
    for (let i = 0; i < 520; i++) { const u = R(), a = u * 9 + R() * 6.283, r = .4 + R() * (1.2 + 2.4 * u); up.push(Math.cos(a) * r, u * H, Math.sin(a) * r); }
    const upM = { map: K.dotTex, color: dust, size: .8, opacity: .5 }, lifts = [cloud(col, up, upM), cloud(col, up, upM)];
    for (let i = 0; i < 44; i++) { const u = R(), a = u * 7 + R() * 6.283, r = .8 + R() * 2.6, k = .12 + R() * .4, flat = i % 5 === 4, o = [Math.cos(a) * r, 2 + u * (H - 4), Math.sin(a) * r], e = new T.Euler(R() * 6, R() * 6, R() * 6), ax = [[k, 0, 0], [0, k * (flat ? .06 : .45), 0], [0, 0, k * .8]].map(v => V(...v).applyEuler(e).toArray()); bits.box(o, ax[0], ax[1], ax[2], tones[i % 5]); }
    const litter = bits.mesh(std('#ffffff', .9, 0, { vertexColors: true })); col.add(litter);
    // haze against the lower rim and the keel (in the ship's own frame), dust banks in the street below
    const haze = [], bank = [], Ro = q.userData.outer / q.scale.x;
    for (let i = 0; i < 20; i++) { const a = (-150 + R() * 125) * deg, r = Ro - 40 + R() * 95; haze.push(Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * 70); }
    cloud(q, haze, { map: smoke, color: '#b9bfbc', size: 120, opacity: .045 });
    for (let i = 0; i < 26; i++) bank.push(...at(F[0] + (R() - .5) * 12, 2 + R() * R() * 12, F[1] - 90 + R() * 150));   // low, and dark enough not to stack to white
    cloud(S, bank, { map: smoke, color: '#857c6e', size: 44, opacity: .07 });
    S.up(t => { const s = (t * 1.6) % H; lifts[0].position.y = s; lifts[1].position.y = s - H; col.rotation.y = t * .22; litter.position.y = 1.2 * Math.sin(t * .4); });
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
    // The ship hangs over the middle of that roadway (kerbs at u 147.75 and 155.5), up the street
    // at v = RV, far enough back that its whole front reads from the corner: the emitter at the bottom of the ring is over the centreline there.
    const TU = 151.75, RV = 230, FRONT = 150;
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
    // The city's block model leaves one bare party wall facing the opening view (a plain red plane above its lower
    // neighbour, 30 m long and 16 m high): it gets brick courses, four rows of windows and a coping, a hand's width in front.
    { const n = V(.84, 0, .54).normalize(), tt = V(-.54, 0, .84).normalize(), o = V(72.3, 0, 46.5).addScaledVector(n, .14), a0 = -21.3, a1 = 8.3, hh = 16.4;
      const wt = K.tex(K.cv(1024, 512, g => { const Rb = rng(77); g.fillStyle = '#8c4034'; g.fillRect(0, 0, 1024, 512);
        for (let y = 0; y < 512; y += 5) for (let x = (y / 5 % 2) * 8 - 8; x < 1024; x += 16) { const v = .86 + Rb() * .28; g.fillStyle = rgba(140 * v, 64 * v, 52 * v); g.fillRect(x + .5, y + .5, 15, 4); }
        for (let i = 0; i < 40; i++) { const x = Rb() * 1024, w = 4 + Rb() * 14, gr = g.createLinearGradient(0, 0, 0, 200 + Rb() * 300); gr.addColorStop(0, 'rgba(30,22,20,.28)'); gr.addColorStop(1, 'rgba(30,22,20,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, 512); }
        for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { if ((r * 9 + c) % 7 === 3) continue; const x = 60 + c * 106, y = 52 + r * 112;
          g.fillStyle = '#d9d0bd'; g.fillRect(x - 5, y - 9, 50, 8); g.fillRect(x - 6, y + 62, 52, 6); g.fillStyle = '#e4dccb'; g.fillRect(x - 2, y - 2, 44, 66);
          g.fillStyle = Rb() < .2 ? '#6b6250' : '#1c2229'; g.fillRect(x + 1, y + 1, 38, 29); g.fillRect(x + 1, y + 33, 38, 28); g.fillStyle = 'rgba(160,180,200,.12)'; g.fillRect(x + 1, y + 1, 38, 10); }
        g.fillStyle = '#cfc6b3'; g.fillRect(0, 0, 1024, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 12, 1024, 3); }));
      const wf = new Faces(), P = (a, y) => [o.x + tt.x * a, y, o.z + tt.z * a];
      wf.quad(P(a0, 0), P(a1, 0), P(a1, hh), P(a0, hh), [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], n.toArray());
      const wm = wf.mesh(std('#ffffff', .9, 0, { map: wt, vertexColors: true })); wm.receiveShadow = true; wm.name = 'Party wall'; S.add(wm); }

    await SC._h.pause();
    // --- the ship: upright over the middle of the roadway, turned so the prow (its front) points down the street,
    // straight at the corner where Strange and Tony come round and look up; the ring runs back along the street behind it. The emitter at the bottom of the ring is over
    // the centreline; CLEAR is the height of that lowest point.
    const CLEAR = 47, SCALE = .8;
    hullTex(); await SC._h.pause();
    const q = qship(S); q.scale.setScalar(SCALE); for (const k of ['bottom', 'outer', 'R', 'inner']) q.userData[k] *= SCALE;
    const qc = st(TU, CLEAR - q.userData.bottom, RV);
    q.position.set(...qc); q.rotation.set(0, ry - half, 0, 'YXZ'); S.add(q); q.updateMatrixWorld(true);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .21) * .5; });
    const bp = st(TU, 0, RV), bm = beam(S, bp[0], 0, bp[2], qc[1] + q.userData.bottom + .3);
    shipDust(S, q, st, [TU, RV], CLEAR);
    { const Ro = q.userData.outer / SCALE, at = (a, r, z, l) => [Math.cos(a * deg) * r, Math.sin(a * deg) * r, z, l], k = q.userData.keel;
      arcs(S, q, [[k[0], k[1], 1, 34], [k[0] - 5, k[1] - .5, -2, 28], [k[0] + 4, k[1] + 5, 0, 40], at(-54, Ro + 22, 4, 30), at(-58, Ro + 15, -4, 32), at(-66, Ro + 9, -5, 26), at(-70, Ro + 5, 6, 30), at(-76, Ro + 1, 6, 24), at(-84, Ro + 1, -9, 22), at(-96, Ro + 1, 10, 22),
        at(-100, Ro + 1, -10, 26), at(-112, Ro + 8, -6, 26), at(-116, Ro + 6, 7, 30), at(-124, Ro, 8, 48), at(-133, Ro, -6, 60), at(-140, Ro, 5, 70), at(-40, Ro + 44, 3, 50), at(-30, Ro + 50, -3, 66)]); }
    await SC._h.pause();
    const b4 = st(TU, 0, RV - 38), inBeat4 = (x, z) => Math.hypot(x - b4[0], z - b4[2]) < 32; // keeps beats 1 and 4, under the ship, open
    q.userData.trees = streetTrees(S, ownTrees.filter(([x, z]) => !B.ix.inside(x, z, .3) && !inBeat4(x, z)));
    for (const [x, z] of ownTrees) if (!B.ix.inside(x, z, .3) && !inBeat4(x, z)) A.cyl('#3b3228', x, .1, z, .85, .2, 'matte', 0, 0, 6);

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
    const gn = 4200, gp = new Float32Array(gn * 3), gd = [];
    for (let i = 0; i < gn; i++) gd.push([TU + (R() - .5) * 18, R() * 160, R() * R() * 22, R()]);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gp, 3));
    S.add(new T.Points(gg, new T.PointsMaterial({ color: '#6a6256', map: K.dotTex, size: .19, transparent: true, opacity: .8, depthWrite: false })));
    const bn = 72, bk = new Float32Array(bn * 3), bd = [];
    for (let i = 0; i < bn; i++) bd.push([TU + (R() - .5) * 13, R() * 170, 1.5 + R() * R() * 15, R()]);
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bk, 3));
    S.add(new T.Points(bg, new T.PointsMaterial({ color: '#8d8373', map: K.smokeTex || K.dotTex, size: 22, transparent: true, opacity: .17, depthWrite: false })));
    // nothing blows across the lens of the opening camera: paper shrinks away and grit drops out within a few metres of it
    const near = (x, z) => T.MathUtils.smoothstep(Math.hypot(x - eye0[0], z - eye0[2]), 4, 10);
    { const pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), one = V(1, 1, 1);
      S.up(t => {
        for (let i = 0; i < pn; i++) { const [u, v0, y, p, s] = pd[i], v = 150 - ((150 - v0 + t * (5 + p * 7)) % 160), [x, , z] = st(u + Math.sin(t * .7 + p * 20) * 2, 0, v);
          pe.set(t * (2 + p * 3) + p * 9, t * 1.3 + p * 4, t * (1.5 + p) + p); pq.setFromEuler(pe); const k = s * near(x, z) * T.MathUtils.smoothstep(v, 16, 28); paper.setMatrixAt(i, pm.compose(V(x, .1 + y * (.6 + .4 * Math.sin(t * 1.1 + p * 7) ** 2), z), pq, one.set(k, k, k))); }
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
    // --- cars Maw is holding in the air, turning slowly (far enough up the street to stay clear of the opening view)
    const lifted = [];
    for (const [u, v, y, k] of [[TU + 2.4, 32, 6.4, 'sedan'], [TU - 3.4, 34, 9.5, 'taxi'], [TU + 3.6, 27, 3.6, 'suv']]) {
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
      at('ironman-mk50', 151.75, -.9, .55, [TU, 34], 'hover'); // beside Strange, clear of his shield and the signal pole in the opening view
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
    S.label('Q-ship', ...st(TU, qc[1] + q.userData.outer + 14, RV));
    S.label('Thompson Street', ...st(151, 14, -12));

    await SC._h.pause();
    // --- camera. The opening stands behind Strange and Wong as they come round the Bleecker corner, and looks up
    // Thompson Street with them at the ring facing them. The orbit pivots on a point 30 m down the line of sight, so the viewer's swing stays
    // in the street.
    const eye = V(...st(148, 1.5, -10)), look = V(...st(TU, 30, 62)).sub(eye).normalize();
    S.cam = cam(eye.toArray(), eye.clone().addScaledVector(look, 30).toArray(), 76); S.swing = .06;
    if (K.still) {
      // One frame from the scene's own clock (the moment its reduced-motion view already holds): from the Bleecker
      // corner at waist height, a few steps behind the three of them, looking up Thompson Street at the ring. Grey
      // late-morning light, wind down the street, paper and dust in the air, the block running past the camera.
      S.near = .3; S.still = 55; S.stillFrom = 55; S.maxPolar = PI * .8;
      const e2 = V(...st(148.3, 1.2, -7.4)), l2 = V(...st(151.9, 15, 40)).sub(e2).normalize();
      S.cam = cam(e2.toArray(), e2.clone().addScaledVector(l2, 30).toArray(), 68); S.swing = 0; S.orbit = { az: [-.3, .3], dist: [.6, 1.4], polar: [1.25, PI * .74] };
      if (window.STK) { await SC._h.pause(); stillStreet(S, st, B, { TU, FRONT, eye: e2 }); }
      return;
    }
    // Beats framed on the ship itself were composed with the ring turned .62 rad; turn them with it.
    const hub = V(...st(TU, 0, RV)), rs = (u, y, v) => V(...st(u, y, v)).sub(hub).applyAxisAngle(V(0, 1, 0), -half - .62).add(hub).toArray();
    SANCTUM.loop(S, [
      { p: st(TU + 2.4, 4, RV - 36), t: st(TU, 15, RV), fov: 52 },            // 1 Maw and Cull coming down the beam
      { p: rs(TU - 20, 100, RV - 92), t: rs(TU - 72, 152, RV + 30), fov: 46 }, // 2 the inner ring: light running round the teeth
      { p: st(TU, 1.8, 13), t: st(TU, 100, RV), fov: 66 },                    // 3 past the corner, up the street at the ring
      { p: st(TU - .75, 1.8, RV - 62), t: st(TU - 8, 170, RV), fov: 82 },    // 4 from the roadway under it, up through the ring
      { p: st(TU + 2.5, 2.1, 40), t: st(150.5, 5.2, 18), fov: 54 },           // 5 Maw holding the cars
      { p: rs(TU + 190, 120, RV - 170), t: rs(TU + 78, 132, RV + 30), fov: 44 }, // 6 the prow: plates, the corner and the keel
      { p: rs(TU - 40, 72, RV - 620), t: rs(TU + 145, 170, RV), fov: 27 },    // 7 the wide, composed as the painting is
    ]);
    S.near = .3;
    await SC._h.pause();
    // The establishing shot looks up from the street, past the viewer's usual polar limit: each view that shows this
    // scene lets the orbit go that far (as the Incursion does for its flat shot).
    const adopted = new WeakSet();
    S.up(() => { for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls && !adopted.has(v)) { adopted.add(v); v.controls.maxPolarAngle = PI * .8; v.controls.minDistance = Math.min(v.controls.minDistance, 10); if (v.home) v.cam.position.copy(v.home.p); } });
  };
  // The corner at the frozen moment. Street frame st(u, y, v): u along Bleecker (east is up), v up Thompson from the
  // corner. Only ordinary people and what a Village corner has on it; everything else is the scene's own.
  function stillStreet(S, st, B, { TU, FRONT, eye }) {
    const k = STK.kit(S, { seed: 2018 }), R = k.R, rn = k.rnd, w = (u, v) => { const p = st(u, 0, v); return [p[0], p[2]]; };
    const dir = (du, dv) => { const a = st(0, 0, 0), b = st(du, 0, dv); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const up = dir(0, 1), dn = dir(0, -1), west = dir(-1, 0), east = dir(1, 0);
    const heroes = [[FRONT, -1.6], [FRONT - 1.4, 2.6], [151.75, -.9], [FRONT - 4, -5]].map(([u, v]) => V(...st(u, 0, v)));
    const free = (u, v, r = .5) => { const [x, z] = w(u, v), p = V(x, 0, z); if (B.ix && B.ix.inside(x, z, r)) return false; if (p.distanceTo(V(eye.x, 0, eye.z)) < 3.4) return false;
      for (const h of heroes) { if (p.distanceTo(h) < 1.8) return false; const d = p.clone().sub(V(eye.x, 0, eye.z)), q = h.clone().sub(V(eye.x, 0, eye.z)), tt = d.dot(q) / q.lengthSq(); if (tt > 0 && tt < 1 && d.sub(q.multiplyScalar(tt)).length() < 1) return false; } return true; };
    // New Yorkers coming down Thompson past the corner, and west along Bleecker, most at a run, some looking back up
    let n = 0;
    for (let i = 0; i < 200 && n < 38; i++) {
      const onT = i % 3 !== 0, u = onT ? TU + rn(-7, 7) : i % 2 ? rn(141, 149) : rn(128, 162), v = onT ? rn(5, 40) : i % 2 ? rn(-1.5, 8) : (R() < .5 ? -1 : 1) * rn(4.4, 6.6);
      if (!free(u, v)) continue;
      const back = R() < .2; const [x, z] = w(u, v);
      k.person(x, z, back ? (onT ? up : east) + rn(-.3, .3) : (onT ? dn : west) + rn(-.3, .3), { pose: back ? (R() < .5 ? 'watch' : 'crouch') : 'run' }); n++;
    }
    // the kerbs: what stands on a Village corner, and what the wind has done to it
    const side = s => TU + s * 4.9;
    k.hydrant(...w(side(-1), 6.5)); k.mailbox(...w(side(1), 5.2), west); k.bin(...w(side(1), 7.4)); k.bin(...w(side(-1), 21));
    k.newsbox(...w(side(-1), 9), east, '#24427c'); k.newsbox(...w(side(-1), 9.8), east, '#d9a21c');
    k.signpost(...w(side(1), 3.6), dn, '#1f6a3a', 2.9); k.signpost(...w(side(-1), 14), dn, '#b3261e', 2.6);
    for (const v of [12, 17, 23, 29]) { k.meter(...w(side(1), v)); k.meter(...w(side(-1), v + 2.4)); }
    k.bikeRack(...w(side(1) + 1.2, 11), up, 3); k.bike(...w(side(1) + 1.2, 11.3), up + .15, '#2f5d8a'); k.bike(...w(side(1) + .6, 14.4), up + 1.3, '#8a2a2a', 1.4);
    k.cafe(...w(side(-1) - 1.6, 12.4), up, 1); k.cafe(...w(side(-1) - 1.4, 15.2), up + .7, 0); k.cafe(...w(side(-1) - 1.9, 18), up + 2, 1);
    k.sandwich(...w(side(-1) - 1.2, 8), up + 1.9); k.planter(...w(side(1) + 1.6, 19), 1); k.planter(...w(side(1) + 1.6, 26), 1);
    k.bags(...w(side(-1) - .4, 25), 5); k.bags(...w(side(1) + .3, 31), 4); k.crate(...w(side(-1) - 1.8, 5.2), up + .4, .5);
    // cars left where they stopped, doors open, one up the kerb; a delivery van and a cab
    k.car(...w(TU - 1.9, 16), dn + .12, { type: 'taxi' }); k.car(...w(TU + 1.8, 24), dn - .3, { type: 'sedan', col: '#22344f' });
    k.car(...w(TU + 2.9, 37), dn + .08, { type: 'van', col: '#e8e6e0' }); k.car(...w(TU - 3.6, 33), dn + .5, { type: 'suv', col: '#3d4246' });
    k.car(...w(TU - 2.6, 50), dn, { type: 'sedan', col: '#6b0f14' }); k.car(...w(TU + 2.4, 58), dn + .05, { type: 'truck' });
    // the road: crosswalk bars, manholes, cracks, grit shaken off the cornices, glass from the shopfronts
    k.manhole(...w(TU + .6, 9)); k.manhole(...w(TU - 1, 27), 1); k.grate(...w(side(-1) + .5, 3.2), up);
    k.crack(...w(TU - 1, 6), 6, up + .3); k.crack(...w(TU + 2, 13), 5, up - .5); k.crack(...w(TU, 20), 7, up + .1);
    k.rubble(...w(side(1) + .6, 9), 1.6, 18, ['#8a5644', '#a39d90', '#6f6b66', '#7c4a3a'], { big: .7, dust: true });
    k.rubble(...w(side(-1) - .5, 17), 1.3, 14, ['#8a5644', '#a39d90', '#6f6b66'], { big: .6 }); k.rubble(...w(TU + 1, 30), 2, 16, ['#a39d90', '#6f6b66', '#5b5852'], { big: .8 });
    k.shards(...w(side(1) + 1.6, 12), 2, 40); k.shards(...w(side(-1) - 1.6, 22), 2.2, 40); k.shards(...w(TU - 1.9, 14), 1.6, 26);
    k.papers(...w(TU, 4), 7, 46); k.papers(...w(TU, 18), 8, 40); k.papers(...w(142, 0), 8, 30); k.leaves(...w(TU, 10), 9, 110, ['#7a7a54', '#8a6a3a', '#5a6a44', '#a08a4a']);
    // paper and leaves in the air on the wind down the street: sheets at every angle between knee and roof height
    k.small();
    for (let i = 0; i < 150; i++) { const u = TU + rn(-7, 7), v = rn(-9, 60), [x, z] = w(u, v), y = .3 + R() * R() * 16, sz = rn(.2, .32); if (Math.hypot(x - eye.x, z - eye.z) > 5) k.add('paint', 'quad', k.pick(['#e8e4d8', '#d9d4c6', '#f2efe6', '#cfc8b4', '#e6dcc0']), x, y, z, sz, 1, sz * 1.35, rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
    for (let i = 0; i < 120; i++) { const u = TU + rn(-7, 7), v = rn(-9, 40), [x, z] = w(u, v), s2 = rn(.08, .15); if (Math.hypot(x - eye.x, z - eye.z) > 5) k.add('paint', 'tri', k.pick(['#7a7a54', '#8a6a3a', '#5a6a44', '#a08a4a']), x, .2 + R() * 7, z, s2, 1, s2, rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
    k.big();
    // dust rolling down the street at head height and thicker toward the ship
    for (const v of [10, 22, 36, 52, 70]) k.dust(...w(TU + rn(-2, 2), v), 6, 7, { y: .8, h: 3 + v * .05, size: 4 + v * .05, shade: .74, alpha: .13 });
    k.finish('village still');
    STK.hold(S);
  }
  window.BLACKORDER = { maw, cull, qship, beam, banner };
})();
