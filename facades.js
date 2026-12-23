// 616 NYC — facade materials (window.K.facades). Everything is drawn in code: no photographs.
//
// Two shared atlases serve every building in every scene:
//   albedo  rgb = colour, a = tint mask (1: takes the building's colour, .5: fixed colour, 0: shop accent)
//   data    rg = tangent-space normal, b = roughness, a = surface class (0 masonry, .5 metal, 1 glass)
// Each atlas row is one building type; each cell is one bay by one storey (typical floors, ground
// floors, crowns, base and plant floors). The shader chooses a cell for every bay of every storey
// from the building's seed, then adds what must never repeat: blinds and curtains, grime, and the
// lit rooms at night (by flat or by office tenant). Walls are mapped in metres, so a storey is
// always a storey.
//
//   K.facades.material(type, seed, opts)  -> MeshStandardMaterial
//   K.facades.classify(building)          -> type name
//   K.facades.color(type, seed)           -> [r, g, b] wall colour (linear), from that type's palette
//   K.facades.spec(type)                  -> { bay, floor } in metres
//   K.facades.box(w, h, d, type, o)       -> wall and roof geometry mapped in metres
//   K.facades.lit(v)                      -> time of day for every material that has no lit of its own
//   K.facades.info()                      -> atlas size and memory
(() => {
  const K = window.K, T = THREE, rng = K.rng;
  const COLS = 16, ROWS = 8, WALL = '#c8c8c8', WALL_LIN = .578, ACC_LIN = .279;
  const TYPES = ['prewar', 'brownstone', 'castiron', 'deco', 'curtain', 'glass', 'whitebrick'];

  // bay, floor: metres. office: lights by tenant floor instead of by flat. alt: [chance per room,
  // every nth bay] of the alternate cell (air conditioners, fire escapes, balconies). band: 1 a stone
  // base on taller buildings, 2 plant floors. shop: [bays per shop, bays between entrances].
  const SPEC = {
    prewar: { fine: [1, .5, 1], row: 0, bay: 3.4, floor: 3.3, office: 0, alt: [.16, 0], band: 1, rhythm: 1, blind: .62, curtain: .5, lit: .36, metal: .3, tilt: .02, shop: [1, 7], mix: [.44, .86], normal: 1,
      palette: ['#8a4b38', '#74382a', '#9b5d42', '#a9805a', '#b89a72', '#6b4a3c', '#8d6f5a', '#bcae96', '#7d4434', '#a2674a'] },
    brownstone: { fine: [1, .95, 1], row: 1, bay: 2.05, floor: 3.45, office: 0, alt: [0, 3], band: 0, rhythm: 0, blind: .6, curtain: .6, lit: .4, metal: .3, tilt: .02, shop: [1, 3], mix: [.14, .8], normal: 1,
      palette: ['#6b4636', '#7a5240', '#5a3a2e', '#8c4a3a', '#b7a892', '#6e4a3c', '#9a5a44', '#66402f', '#84523c', '#8a6450', '#7b3f31', '#5e4034'] },
    castiron: { fine: [1, .3, 1], row: 2, bay: 2.3, floor: 4.3, office: 0, alt: [0, 5], band: 0, rhythm: 0, blind: .4, curtain: .25, lit: .42, metal: .3, tilt: .02, shop: [1, 5], mix: [.45, .88], normal: 1,
      palette: ['#d8d2c4', '#e6e3dc', '#b9b5ab', '#8f9a8c', '#3d4540', '#c9b48a', '#a55a4a', '#cfc8b8', '#9aa3a8', '#ded6c0'] },
    deco: { fine: [.85, .55, 1], row: 3, bay: 2.7, floor: 3.6, office: 1, alt: [.08, 0], band: 1, rhythm: 0, blind: .7, curtain: 0, lit: .3, metal: .35, tilt: .02, shop: [1, 11], mix: [.45, .9], normal: 1,
      palette: ['#b8ac94', '#ab9b7e', '#a08766', '#beb6a3', '#84705c', '#9a988f', '#ad9e80', '#a89072', '#947a5e'] },
    curtain: { fine: [.7, .35, 1], row: 4, bay: 1.5, floor: 3.8, office: 1, alt: [.05, 0], band: 2, rhythm: 0, blind: .55, curtain: 0, lit: .34, metal: .62, tilt: .035, shop: [3, 24], mix: [.5, .8], normal: .8,
      palette: ['#4a6a68', '#3c5060', '#54483a', '#2f373c', '#506672', '#5f6e60', '#3c4644', '#5e5244', '#40545e', '#2a3034', '#3a4248', '#4a5258'] },
    glass: { fine: [.6, .25, 1], row: 5, bay: 1.5, floor: 4.0, office: 1, alt: [.04, 0], band: 2, rhythm: 0, blind: .25, curtain: 0, lit: .38, metal: .86, tilt: .06, shop: [3, 24], mix: [.55, .85], normal: .6,
      palette: ['#5f8298', '#4a6c7e', '#6a9292', '#3a4a58', '#869aa8', '#2c3b4c', '#56626a', '#4f7488', '#728892', '#44525c', '#66747c'] },
    whitebrick: { fine: [.5, .4, 1], tight: .45, row: 6, bay: 3.7, floor: 2.95, office: 0, alt: [0, 3], band: 0, rhythm: 0, blind: .7, curtain: .5, lit: .38, metal: .3, tilt: .02, shop: [1, 9], mix: [.4, .78], normal: 1,
      palette: ['#cfccc2', '#c6c2b6', '#bfb8a6', '#bababa', '#c6b49e', '#c9b1a3', '#d2cfc6', '#b3ad9f'] },
  };
  const PANE = {}, PAIR = {};                    // per type: four typical styles, [x, y from floor, w, h] and [pitch, count]
  let A = null;                                  // the atlases, built on first use
  const timeOfDay = { value: 1 };

  // ---------------------------------------------------------------- atlas painter
  // N: albedo texels to a cell. The height and data drawings are half that on a desktop (their own
  // detail comes from the fine layer in the shader), drawn through a scaled context.
  // In steps (facades.steps), so a page that is loading can draw between them.
  function* paintParts(N) {
    const W = COLS * N, H = ROWS * N, M = N > 64 ? 2 : 1, W2 = W / M, H2 = H / M;
    const mk = (bg, k) => { const c = document.createElement('canvas'); c.width = W / k; c.height = H / k; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(1 / k, 1 / k); g.fillStyle = bg; g.fillRect(0, 0, W, H); return g; };
    const ca = mk(WALL, 1), ch = mk('#999', M), cd = mk('rgb(232,31,255)', M), all = [ca, ch, cd];
    let ox = 0, oy = 0, R = rng(1);
    const px = v => Math.round(v * N), b8 = v => Math.round(Math.max(0, Math.min(1, v)) * 255);
    const grey = v => { const k = b8(v); return `rgb(${k},${k},${k})`; };
    const mat = (c, h, r, k, t) => ({ c, h, d: `rgb(${b8(r)},${b8(k)},${b8(t)})` });
    // Surface class (data alpha): 0 brick, .12 stone, render and paint, .5 metal, 1 glass.
    const ST = .12;
    const wall = (c = WALL, h = .6, r = .92) => mat(c, h, r, ST, 1);      // takes the building colour
    const trim = (c, h = .72, r = .82) => mat(c, h, r, ST, .5);           // stone, paint, timber: fixed colour
    const asBrick = m => ({ ...m, d: m.d.replace(/,\d+,(\d+)\)$/, ',0,$1)') });
    const metal = (c, h = .5, r = .42) => mat(c, h, r, .5, .5);
    const glass = (c = '#1c252e', h = .16, r = .1) => mat(c, h, r, 1, .5);
    const tglass = (c = '#a6a6a6', h = .3, r = .07) => mat(c, h, r, 1, 1);  // tinted by the building colour
    const acc = (c = '#909090', h = .7, r = .7) => mat(c, h, r, ST, 0);   // awnings and signs
    const put = (m, f) => {
      if (m.c != null) { ca.fillStyle = m.c; f(ca); }
      if (m.h != null) { ch.fillStyle = grey(m.h); f(ch); }
      if (m.d != null) { cd.fillStyle = m.d; f(cd); }
    };
    // Rectangles snap to texels, so edges stay crisp at either atlas size.
    const box = (x, y, w, h) => [ox + px(x), oy + px(y), Math.max(1, px(x + w) - px(x)), Math.max(1, px(y + h) - px(y))];
    const r = (x, y, w, h, m) => { const q = box(x, y, w, h); put(m, g => g.fillRect(...q)); };
    const poly = (pts, m) => put(m, g => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](ox + x * N, oy + y * N)); g.closePath(); g.fill(); });
    const arch = (x, y, w, h, rise, m) => put(m, g => {     // rectangle with an elliptical head
      g.beginPath(); g.moveTo(ox + x * N, oy + (y + h) * N); g.lineTo(ox + x * N, oy + (y + rise) * N);
      g.ellipse(ox + (x + w / 2) * N, oy + (y + rise) * N, w / 2 * N, rise * N, 0, Math.PI, 0);
      g.lineTo(ox + (x + w) * N, oy + (y + h) * N); g.closePath(); g.fill();
    });
    const line = (x0, y0, x1, y1, lw, m) => {
      const set = (g, s) => { g.strokeStyle = s; g.lineWidth = Math.max(1, lw * N); g.beginPath(); g.moveTo(ox + x0 * N, oy + y0 * N); g.lineTo(ox + x1 * N, oy + y1 * N); g.stroke(); };
      if (m.c != null) set(ca, m.c); if (m.h != null) set(ch, grey(m.h)); if (m.d != null) set(cd, m.d);
    };
    const sh = (x, y, w, h, a) => { ca.fillStyle = `rgba(0,0,0,${a})`; ca.fillRect(...box(x, y, w, h)); };
    const hi = (x, y, w, h, a) => { ca.fillStyle = `rgba(255,255,255,${a})`; ca.fillRect(...box(x, y, w, h)); };
    // A soft painted shadow below an overhang (a0 at the top fading to nothing).
    const drop = (x, y, w, h, a0) => {
      const q = box(x, y, w, h), g = ca.createLinearGradient(0, q[1], 0, q[1] + q[3]);
      g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ca.fillStyle = g; ca.fillRect(...q);
    };
    const cell = (col, row, seed, f) => {
      ox = col * N; oy = row * N; R = rng(seed * 131 + col * 17 + row * 977 + 5);
      all.forEach(g => { g.save(); g.beginPath(); g.rect(ox, oy, N, N); g.clip(); });
      f(); all.forEach(g => g.restore());
    };

    // ---- surfaces
    // The bricks themselves are laid by the fine layer in the shader, at their real size. The atlas
    // paints what a wall collects in a century: blotches, patches of newer brick, stains.
    function blot(x, y, w, h, n, a) {
      for (let i = 0; i < n; i++) {
        const cx = ox + (x + w * (.22 + .56 * R())) * N, cy = oy + (y + h * R()) * N, rad = (.07 + .13 * R()) * N * Math.min(1, w * 1.4);
        const g = ca.createRadialGradient(cx, cy, 0, cx, cy, rad), c = R() < .55 ? '0,0,0' : '255,236,214', k = a * (.5 + R());
        g.addColorStop(0, `rgba(${c},${k})`); g.addColorStop(1, `rgba(${c},0)`); ca.fillStyle = g; ca.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
      }
    }
    function brick(m = wall(), o = {}) {
      const k = o.k ?? 1;
      r(0, 0, 1, 1, asBrick(m)); blot(0, 0, 1, 1, 5, .07 * k);
      if (R() < .45) { const w = .12 + .2 * R(), h = .05 + .12 * R(), x = .1 + R() * (.8 - w), y = R() * (1 - h); (R() < .5 ? sh : hi)(x, y, w, h, .05 + .05 * R()); }   // relaid brick
    }
    function stone(m, o = {}) {                                     // ashlar: large blocks, joints, chipped arrises
      r(0, o.off || 0, 1, 1 - (o.off || 0), m);                     // (from o.off down: what is drawn above it stays)
      const ch_ = o.course || .125, len = o.len || .34;
      for (let j = 0, y = o.off || 0; y < 1; j++, y += ch_) {
        for (let x = -(j % 2) * len / 2; x < 1; x += len) {
          const v_ = o.vary || 1;
          if (R() < .5) sh(x, y, len, ch_, (.02 + .07 * R()) * v_); else hi(x, y, len, ch_, (.02 + .06 * R()) * v_);
          if (!o.plain) { r(x, y, (o.rust ? 2.5 : 1.5) / N, ch_, { c: `rgba(0,0,0,${o.rust ? .3 : .2})`, h: m.h - (o.groove || .06) * (o.rust ? 2 : 1) }); hi(x + (o.rust ? 2.5 : 1.5) / N, y, 1 / N, ch_, o.rust ? .14 : .1); }
          if (o.rust && R() < .5) streaks(x + .02, y + 2.5 / N, len - .04, ch_ * .8, 2, .1);
          if (!o.plain && R() < .4) { const s = .008 + .014 * R(); poly([[x - s, y], [x + s * 1.6, y], [x, y + s * 1.5]], { c: 'rgba(0,0,0,.26)', h: m.h - .08 }); }
        }
        r(0, y, 1, (o.rust ? 2.5 : 1.5) / N, { c: `rgba(0,0,0,${o.rust ? .32 : .2})`, h: m.h - (o.groove || .06) * (o.rust ? 2 : 1) });
        hi(0, y + (o.rust ? 2.5 : 1.5) / N, 1, 1 / N, o.rust ? .14 : .08);
      }
      blot(0, 0, 1, 1, 4, .05); speck(0, 0, 1, 1, 90 * (N / 128), .04);
    }
    function speck(x, y, w, h, n, a) {
      const q = box(x, y, w, h);
      for (let i = 0; i < n; i++) { ca.fillStyle = R() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; ca.fillRect(q[0] + R() * q[2], q[1] + R() * q[3], 1 + R() * 2, 1 + R() * 2); }
    }
    // Marks that run down a wall below a ledge: soot (dark) or salts (c: a light colour).
    function streaks(x, y, w, h, n, a, c = '20,16,12') {
      const q = box(x, y, w, h);
      for (let i = 0; i < n; i++) {
        const sx = q[0] + R() * q[2], len = q[3] * (.3 + .7 * R()), g = ca.createLinearGradient(0, q[1], 0, q[1] + len);
        g.addColorStop(0, `rgba(${c},${a * (.5 + R())})`); g.addColorStop(1, `rgba(${c},0)`);
        ca.fillStyle = g; ca.fillRect(sx, q[1], (1 + R() * 2.5) * N / 128, len);
      }
    }
    const salts = (x, y, w, h, n, a) => streaks(x, y, w, h, n, a, '236,230,216');
    function rust(x, y, w, h, n) { const q = box(x, y, w, h); for (let i = 0; i < n; i++) { ca.fillStyle = `rgba(${120 + R() * 50 | 0},${52 + R() * 26 | 0},22,${.25 + .4 * R()})`; ca.fillRect(q[0] + R() * q[2], q[1] + R() * q[3], (1 + R() * 3) * N / 128, (1 + R() * 2) * N / 128); } }
    // An abstract spray tag: a few looping strokes, never letters.
    function tag(x, y, w, h, col) {
      const c = col || ['#1b1b1d', '#e9e6dc', '#b3262d', '#2a55a8', '#c9c9cf', '#1f7a4a', '#d98a1c'][R() * 7 | 0];
      ca.save(); ca.strokeStyle = c; ca.globalAlpha = .6 + .3 * R(); ca.lineWidth = Math.max(1.2, N * (.006 + .006 * R())); ca.lineCap = ca.lineJoin = 'round'; ca.beginPath();
      let px_ = ox + (x + w * .05) * N, py = oy + (y + h * (.3 + .5 * R())) * N; ca.moveTo(px_, py);
      const n = 5 + (R() * 4 | 0);
      for (let i = 1; i <= n; i++) { const nx = ox + (x + w * (i / n) * (.8 + .2 * R())) * N, ny = oy + (y + h * R()) * N; ca.quadraticCurveTo((px_ + nx) / 2 + (R() - .5) * w * N * .3, oy + (y + h * R()) * N, nx, ny); px_ = nx; py = ny; }
      ca.stroke(); ca.restore();
    }
    const disc = (x, y, rad, m) => put(m, g => { g.beginPath(); g.arc(ox + x * N, oy + y * N, rad * N, 0, 6.2832); g.fill(); });
    // ---- glass and windows
    function pane(x, y, w, h, m) {
      r(x, y, w, h, m || glass());
      const q = box(x, y, w, h), g = ca.createLinearGradient(q[0], q[1], q[0] + q[2] * .55, q[1] + q[3]);
      const tint = m && m.d.endsWith(',255)');
      g.addColorStop(0, tint ? 'rgba(255,255,255,.2)' : 'rgba(150,185,215,.3)'); g.addColorStop(.5, 'rgba(150,185,215,.04)'); g.addColorStop(1, 'rgba(0,0,0,.22)');
      ca.fillStyle = g; ca.fillRect(...q);
    }
    // A punched window: the reveal, the frame with its sashes, lights divided by cols and bars
    // (fractions of the height). o.open: the lower sash pushed up. o.box: a planter on the sill.
    function win(x, y, w, h, o = {}) {
      const fw = o.fw ?? .013, fr = o.fr || trim('#ddd6c6', .3, .6), cols = o.cols || 1, ys = [0, ...(o.bars || []), 1];
      const j = o.rev ?? .022;                   // the opening in the wall: shaded head and jamb, lit far jamb and sill
      r(x - j, y - j, w + 2 * j, h + j + .004, trim('#15120f', .1, .9));
      ca.fillStyle = 'rgba(190,180,164,.5)'; ca.fillRect(...box(x + w, y - j * .4, j * .8, h + j * .4));
      r(x, y, w, h, fr);
      for (let i = 0; i < cols; i++) for (let k = 0; k < ys.length - 1; k++) {
        const gx = x + fw + (w - fw) * i / cols, gw = (w - fw) / cols - fw;
        let gy = y + fw + (h - fw) * ys[k], gh = (h - fw) * (ys[k + 1] - ys[k]) - fw;
        const up = o.open && k === ys.length - 2 && ys.length > 2 && (o.open === 1 || i === o.open - 2);
        if (up) {                                // the raised sash sits behind the upper one; the room shows below it
          const lift = gh * (.3 + .3 * R()); r(gx, gy + gh - lift, gw, lift, glass('#0b0d10', .04, .5));
          gy -= lift * .75; gh -= lift * .25; r(gx - fw * .3, gy - fw, gw + fw * .6, gh + fw * 1.6, { ...fr, h: fr.h - .08 });
          pane(gx, gy, gw, gh - fw * .4, o.g); sh(gx, gy + gh + fw * .6, gw, .012, .5); continue;
        }
        pane(gx, gy, gw, gh, o.g);
        hi(gx - fw, gy - 1 / N, gw + fw, 1 / N, .16); sh(gx, gy, gw, .012, .35); sh(gx, gy, .006, gh, .25);   // each sash stands proud of its glass
      }
      // the meeting rail of a double-hung sash: the upper sash is the outer one
      for (const b of o.bars || []) { const by = y + fw + (h - fw) * b - fw; r(x, by, w, fw * 1.25, { ...fr, h: fr.h + .1 }); sh(x, by + fw * 1.25, w, .01, .4); }
      sh(x, y, w, .05, .5); sh(x, y, .024, h, .3); drop(x, y + .05, w, .1, .26);
      speck(x, y, w, h, 14, .05);
      if (o.ac) acUnit(x + fw, y + h * .7, w / cols - fw * 1.2, h * .3 - fw);
      if (o.box) planter(x - .01, y + h - .035, w + .02);
    }
    function planter(x, y, w) {
      r(x, y + .02, w, .05, trim(R() < .5 ? '#5a4a3c' : '#2d3a33', .9, .8)); hi(x, y + .02, w, 1 / N, .2);
      for (let i = 0; i < 26; i++) { const g = 70 + R() * 70 | 0; ca.fillStyle = `rgb(${g * .45 | 0},${g},${g * .3 | 0})`; ca.beginPath(); ca.arc(ox + (x + R() * w) * N, oy + (y + .02 - R() * .045) * N, (.008 + .012 * R()) * N, 0, 6.2832); ca.fill(); }
      for (let i = 0; i < 5; i++) { ca.fillStyle = ['#c9404a', '#e6c84a', '#d9d4e8', '#c85a9a'][R() * 4 | 0]; ca.fillRect(ox + (x + R() * w) * N, oy + (y - .01 - R() * .02) * N, Math.max(1, N * .008), Math.max(1, N * .008)); }
      drop(x, y + .07, w, .04, .4);
    }
    function acUnit(x, y, w, h) {
      r(x, y, w, h, metal('#a9a79d', .66, .6)); r(x + .01, y + .012, w - .02, h - .03, metal('#74746e', .6, .6));
      for (let i = 1; i < 9; i++) r(x + .01, y + .012 + (h - .03) * i / 9, w - .02, 1 / N, { c: 'rgba(0,0,0,.4)' });
      r(x + w * .72, y + .014, .012, h - .034, metal('#8a8980', .62, .6)); hi(x, y, w, 1 / N, .25);
      rust(x, y + h * .7, w, h * .3, 8); drop(x, y + h, w, .05, .5); streaks(x, y + h, w, .26, 7, .22); rust(x + w * .3, y + h, w * .4, .1, 5);
    }
    function sill(x, y, w, m, t = .028) {
      r(x - .022, y, w + .044, t, { ...m, h: .84 }); hi(x - .022, y, w + .044, 1.5 / N, .28); sh(x - .022, y + t - 1.5 / N, w + .044, 1.5 / N, .25);
      drop(x - .022, y + t, w + .044, .05, .45);
      // water runs off the ends of a sill and leaves its mark down the wall
      for (const e of [x - .03, x + w - .01]) streaks(e, y + t, .04, .3, 5, .26);
      streaks(x - .02, y + t, w + .04, .12, 4, .08); salts(x, y + t + .01, w, .1, 3, .1);
    }
    function lintel(x, y, w, t, m) {
      r(x - .026, y - t, w + .052, t, { ...m, h: .8 }); hi(x - .026, y - t, w + .052, 1.5 / N, .24); sh(x - .026, y - 2 / N, w + .052, 2 / N, .3);
      r(x - .026 + (w + .052) / 2, y - t, 1 / N, t, { c: 'rgba(0,0,0,.2)' }); streaks(x - .02, y - t, w + .04, t, 3, .08);
    }
    // A cornice: the projecting shelf with its shadow, optional dentils or brackets below.
    function cornice(y, t, m, o = {}) {
      r(0, y, 1, t, { ...m, h: 1 }); hi(0, y, 1, 2 / N, .3); sh(0, y + t * .5, 1, t * .5, .16); r(0, y + t * .32, 1, 1 / N, { c: 'rgba(0,0,0,.22)', h: .9 });
      const n = o.n || 0, by = y + t, bh = o.bh || .05;
      if (o.frieze) { r(0, by, 1, o.frieze, { ...m, h: .78 }); for (let i = 0; i < n * 3; i++) r((i + .2) / (n * 3), by + bh, .6 / (n * 3), .016, { ...m, h: .86 }); }
      for (let i = 0; i < n; i++) { const w = 1 / n; r((i + .22) * w, by, w * .56, bh, { ...m, h: .92 }); sh((i + .22) * w + w * .4, by, w * .16, bh, .28); hi((i + .22) * w, by, 1 / N, bh, .2); drop((i + .22) * w, by + bh, w * .56, .02, .4); }
      drop(0, by, 1, (o.frieze || 0) + .1, o.dark ?? .55); streaks(0, by, 1, (o.frieze || 0) + .16, 12, .1); rust(0, y, 1, t, o.rust ? 30 : 0);
      return by + (o.frieze || 0);
    }
    // Abstract lettering for a sign band: blocks, never words. Worn: some strokes have faded.
    function letters(x, y, w, h, m) { let p = x; while (p < x + w - .03) { const lw = .014 + R() * .024; if (R() < .84) { r(p, y, lw, h, m); if (R() < .5) r(p + lw * .3, y + h * (.25 + .3 * R()), lw * .7, h * .22, { c: 'rgba(0,0,0,.35)' }); } p += lw + .01 + (R() < .15 ? .03 : 0); } }
    function awning(x, y, w, h, o = {}) {
      poly([[x + .02, y], [x + w - .02, y], [x + w, y + h], [x, y + h]], acc('#909090', .95));
      const n = o.stripes ?? 0;
      for (let i = 0; i < n; i += 2) poly([[x + .02 + (w - .04) * i / n, y], [x + .02 + (w - .04) * (i + 1) / n, y], [x + w * (i + 1) / n, y + h], [x + w * i / n, y + h]], acc('#e6e6e6', .95));
      const q = box(x, y, w, h), g = ca.createLinearGradient(0, q[1], 0, q[1] + q[3]);
      g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); ca.fillStyle = g; ca.fillRect(...q);
      streaks(x, y, w, h, 9, .12); for (let i = 1; i < 5; i++) r(x + w * i / 5, y, 1 / N, h, { c: 'rgba(0,0,0,.12)' });       // the frame shows through the canvas
      r(x, y + h, w, .03, acc('#7a7a7a', .93)); for (let i = 0; i < 16; i++) r(x + w * (i + .5) / 16, y + h + .03, w / 34, .012, acc('#7a7a7a', .9)); drop(x, y + h + .03, w, .14, .6);
    }
    function door(x, y, w, h, o = {}) {
      const m = o.m || trim('#3a2a20', .3, .5);
      r(x - .012, y - .012, w + .024, h + .012, trim('#1c1815', .2));
      r(x, y, w, h, m);
      const n = o.leaves || 1;
      for (let i = 0; i < n; i++) {
        const lx = x + w * i / n + .012, lw = w / n - .024, gz = o.glazed || .55;
        if (o.glazed !== 0) { pane(lx, y + .02, lw, h * gz, o.g); sh(lx, y + .02, lw, .012, .4); }
        r(lx, y + h * (gz + .1), lw, h * .22, { c: 'rgba(0,0,0,.22)', h: m.h - .05 }); hi(lx, y + h * (gz + .1) + h * .22, lw, 1 / N, .12);
        r(x + w * (i + 1) / n - .03, y + h * .55, .012, .05, metal('#c2a560', .5, .3));
        r(lx, y + h - .05, lw, .04, metal('#8a7a52', .4, .4));                                     // kick plate
      }
      sh(x, y, w, .03, .4); speck(x, y + h * .7, w, h * .3, 12, .06);
    }
    function vent(x, y, w, h) { r(x, y, w, h, metal('#7d8183', .5, .55)); for (let i = 0; i < 5; i++) sh(x + .006, y + h * (i + .3) / 5, w - .012, h * .4 / 5, .5); hi(x, y, w, 1 / N, .2); streaks(x, y + h, w, .1, 4, .2); }
    function standpipe(x, y) {                      // the fire department connection on the base course
      r(x - .012, y - .012, .1, .06, metal('#7a2a22', .7, .5)); for (const dx of [.016, .058]) { disc(x + dx, y + .02, .017, metal('#b89a52', .9, .32)); disc(x + dx, y + .02, .008, metal('#5a4a22', .7, .4)); }
      drop(x - .012, y + .048, .1, .03, .4);
    }
    function paper(x, y, w, h) { r(x, y, w, h, trim('#e4dfd2', .3, .7)); for (let i = 0; i < 6; i++) r(x + w * .12, y + h * (.14 + i * .13), w * (.4 + .36 * R()), Math.max(1 / N, h * .04), { c: 'rgba(30,30,30,.55)' }); }
    function gate(x, y, w, h, o = {}) {             // a rolled-down shutter: ribs, guides, the day's tags
      const m = metal(o.c || '#6a6e70', .32, .6); r(x, y, w, h, m);
      const n = Math.round(h / .016); for (let i = 0; i < n; i++) { sh(x, y + h * (i + .55) / n, w, h * .45 / n, .28); r(x, y + h * i / n, w, 1 / N, { h: m.h + .14 }); }
      for (const gx of [x, x + w - .016]) r(gx, y, .016, h, metal('#3e4244', .5, .5));
      r(x, y + h - .03, w, .03, metal('#4a4e50', .6, .5)); r(x + w * .5 - .012, y + h - .05, .024, .03, metal('#b9a055', .8, .4));
      streaks(x, y, w, h, 12, .14); rust(x, y + h * .75, w, h * .25, 26); blot(x, y, w, h, 3, .08);
      if (o.tags !== 0) { tag(x + w * .08, y + h * .25, w * .5, h * .4); tag(x + w * .45, y + h * .5, w * .5, h * .35); if (R() < .6) tag(x + w * .1, y + h * .62, w * .35, h * .25); }
    }
    function shopGlass(x, y, w, h, o = {}) {       // display window with a bulkhead and a recessed door
      const fr = o.fr || metal('#3b3d40', .42, .45), bk = o.bulk ?? .1;
      r(x, y, w, h, fr);
      const dw = o.door ? .24 : 0, dx = o.door === 'l' ? x : x + w - dw;
      const gx = o.door === 'l' ? x + dw : x, gw = w - dw;
      if (o.transom) { const n = o.transom; for (let i = 0; i < n; i++) pane(gx + .012 + (gw - .012) * i / n, y + .012, (gw - .012) / n - .012, .09, o.g); }
      const ty = o.transom ? .11 : 0, gy = y + .012 + ty, gh = h - bk - .024 - ty;
      pane(gx + .012, gy, gw - .024, gh, o.g);
      // what is inside: a back wall falling into shadow, shelves, stock, a lamp or two
      { const q = box(gx + .012, gy + gh * .35, gw - .024, gh * .65), g = ca.createLinearGradient(0, q[1], 0, q[1] + q[3]); g.addColorStop(0, 'rgba(120,100,80,0)'); g.addColorStop(1, 'rgba(150,125,95,.22)'); ca.fillStyle = g; ca.fillRect(...q); }
      for (let i = 0; i < 3; i++) r(gx + .03, gy + gh * (.42 + i * .16), gw - .06, 1.5 / N, { c: 'rgba(200,180,150,.2)' });
      for (let i = 0; i < 26; i++) { const v = 105 + R() * 70; ca.fillStyle = `rgba(${v + R() * 40 | 0},${v * .9 + R() * 24 | 0},${v * .72 + R() * 24 | 0},${.1 + .14 * R()})`; const bw = .012 + R() * .03, bh = .02 + R() * .06, q = box(gx + .03 + R() * (gw - .1), gy + gh * (.42 + .16 * (R() * 3 | 0) + .16) - bh, bw, bh); ca.fillRect(...q); }
      for (let i = 0; i < 2; i++) { const cx = ox + (gx + gw * (.25 + .5 * i) + (R() - .5) * .08) * N, cy = oy + (gy + gh * .16) * N, g = ca.createRadialGradient(cx, cy, 0, cx, cy, N * .07); g.addColorStop(0, 'rgba(255,225,170,.5)'); g.addColorStop(1, 'rgba(255,225,170,0)'); ca.fillStyle = g; ca.fillRect(cx - N * .07, cy - N * .07, N * .14, N * .14); }
      // on the glass: a line of lettering, stickers by the door, a menu or a notice
      if (R() < .7) { let p = gx + .06; const ly = gy + gh * (.1 + .1 * R()); while (p < gx + gw - .1) { const lw = .012 + R() * .02; ca.fillStyle = 'rgba(235,225,200,.5)'; ca.fillRect(...box(p, ly, lw, .028)); p += lw + .008; } }
      if (R() < .75) paper(gx + (o.door === 'l' ? .03 : gw - .1), gy + gh * .45, .065, .1);
      for (let i = 0; i < 3; i++) { ca.fillStyle = ['rgba(170,70,60,.6)', 'rgba(210,195,110,.6)', 'rgba(80,110,160,.6)', 'rgba(220,220,215,.6)', 'rgba(70,130,95,.6)'][R() * 5 | 0]; ca.fillRect(...box(gx + .02 + R() * (gw - .08), gy + gh * (.8 + .14 * R()), .012 + .012 * R(), .01 + .008 * R())); }
      r(gx, y + h - bk, gw, bk, o.bm || trim('#2c2a28', .5, .5)); hi(gx, y + h - bk, gw, 1.5 / N, .14); sh(gx, y + h - bk * .45, gw, 1 / N, .3); speck(gx, y + h - bk, gw, bk, 30, .06);
      streaks(gx, y + h - bk, gw, bk, 6, .14); if (R() < .5) tag(gx + R() * gw * .5, y + h - bk * .9, gw * .3, bk * .8);
      if (dw) { r(dx, y + ty, dw, h - ty, trim('#17191b', .12, .7)); door(dx + .03, y + ty + .05, dw - .06, h - ty - .05, { m: fr, glazed: .78, g: o.g }); for (let i = 0; i < 2; i++) { ca.fillStyle = ['rgba(220,220,215,.6)', 'rgba(170,70,60,.6)'][i]; ca.fillRect(...box(dx + .05 + R() * (dw - .13), y + ty + .3 + R() * .14, .016, .011)); } }
      sh(x, y, w, .035, .45);
    }
    function fireEscape() {                        // one bay of iron balcony and the stair down to it
      const iron = metal('#232221', .98, .62), gh = { c: 'rgba(0,0,0,.2)' };
      line(.69, 0, .345, .82, .011, gh); line(.75, 0, .405, .82, .011, gh);
      line(.644, 0, .30, .82, .011, iron); line(.704, 0, .36, .82, .011, iron);
      for (let i = 0; i < 9; i++) { const t = i / 9; line(.644 - .344 * t, .82 * t, .704 - .344 * t, .82 * t, .007, iron); }
      line(.72, .84, .644, 1, .011, iron); line(.78, .84, .704, 1, .011, iron);
      // the platform is a grating of flat bars: from the street its edge, the slat ends, the striped shadow under it
      for (let i = 0; i < 25; i++) sh(i / 25, .862, .022, .1 - .03 * (i % 3), .22);
      r(0, .82, 1, .01, iron); r(0, .846, 1, .008, iron); for (let i = 0; i < 34; i++) r(i / 34, .83, .012, .016, iron); hi(0, .82, 1, 1 / N, .22);
      r(0, .56, 1, .012, iron); r(0, .69, 1, .006, iron);
      for (let i = 0; i < 17; i++) r(.012 + i / 17, .56, .008, .26, iron);
      for (let i = 0; i < 17; i++) sh(.03 + i / 17, .62, .008, .22, .1);
      rust(0, .56, 1, .3, 40); rust(.3, 0, .45, .82, 22); streaks(0, .86, 1, .14, 6, .16, '110,52,24');
    }
    function louvres(x, y, w, h, m, n = 12) { r(x, y, w, h, m); for (let i = 0; i < n; i++) { sh(x, y + h * (i + .55) / n, w, h * .45 / n, .5); r(x, y + h * i / n, w, 1 / N, { h: m.h + .15 }); } streaks(x, y, w, h, 5, .1); }

    // ============================================================ prewar brick and limestone
    const LIME = '#cfc5b1';
    function prewar(row) {
      const frames = ['#e6e1d4', '#2c3833', '#ece9e2', '#572e27'];
      PANE.prewar = [[.13, .26, .24, .54], [.24, .25, .52, .55], [.35, .24, .30, .56], [.19, .30, .22, .50]];
      PAIR.prewar = [[.50, 2], [0, 1], [0, 1], [.40, 2]];
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => {           // A: a pair of double-hung windows, stone lintel and sill
          brick(); const fr = trim(frames[0], .3, .6), st = trim(LIME);
          for (const x of [.13, .63]) { lintel(x, .2, .24, .05, st); r(x + .1, .14, .04, .06, { ...st, h: .86 }); win(x, .2, .24, .54, { fr, bars: [.5], ac: alt && x < .5, open: alt && x > .5 ? 1 : 0 }); sill(x, .74, .24, st); }
        });
        cell(1 + alt * 4, row, 2, () => {           // B: a wide three-light window in a stone surround
          brick(); const fr = trim(frames[1], .3, .5), st = trim(LIME);
          r(.2, .145, .6, .65, { ...st, h: .76 }); hi(.2, .145, .6, 1 / N, .25); r(.46, .12, .08, .08, { ...st, h: .86 });
          win(.24, .2, .52, .55, { fr, cols: 3, bars: [.3], ac: alt }); sill(.2, .75, .6, st, .035);
        });
        cell(2 + alt * 4, row, 3, () => {           // C: a single window under a soldier-course head
          brick(); const fr = trim(frames[2], .3, .6), st = trim('#bdb09a');
          r(.31, .125, .38, .075, asBrick(wall('#b2b2b2', .66))); for (let i = 0; i < 13; i++) r(.31 + .38 * i / 13, .125, 1 / N, .075, { c: 'rgba(0,0,0,.25)', h: .58 });
          win(.35, .2, .3, .56, { fr, cols: 2, bars: [.5], open: alt ? 3 : 0, box: alt }); sill(.35, .76, .3, st);
        });
        cell(3 + alt * 4, row, 4, () => {           // D: a joined pair over a terracotta panel
          brick(); const fr = trim(frames[3], .3, .5), tc = trim('#b89c78', .7);
          r(.15, .15, .7, .05, { ...tc, h: .8 }); r(.41, .2, .18, .5, { ...tc, h: .7 });
          for (const x of [.19, .59]) win(x, .2, .22, .5, { fr, bars: [.38], ac: alt && x > .5, box: alt && x < .5 });
          sill(.17, .7, .66, tc, .03);
          r(.19, .78, .62, .15, { ...tc, h: .66 }); poly([[.5, .79], [.6, .855], [.5, .92], [.4, .855]], { ...tc, c: '#a38763', h: .74 });
          for (const x of [.25, .75]) poly([[x, .81], [x + .05, .855], [x, .9], [x - .05, .855]], { ...tc, c: '#a38763', h: .74 });
        });
      }
      const base = () => { stone(trim(LIME, .68), { rust: 1, course: .142, len: .5 }); r(0, 0, 1, .06, trim('#d6cdb9', .9)); hi(0, 0, 1, 1 / N, .3); drop(0, .06, 1, .07, .5); streaks(0, .06, 1, .3, 8, .1); drop(0, .9, 1, .1, -.0); const q = box(0, .86, 1, .14), g = ca.createLinearGradient(0, q[1], 0, q[1] + q[3]); g.addColorStop(0, 'rgba(20,16,12,0)'); g.addColorStop(1, 'rgba(20,16,12,.3)'); ca.fillStyle = g; ca.fillRect(...q); };
      cell(8, row, 5, () => { base(); r(.05, .1, .9, .86, trim('#1b1c1e', .12)); r(.05, .1, .9, .1, acc('#8a8a8a', .5)); letters(.12, .125, .7, .05, acc('#f2f2f2', .56)); shopGlass(.05, .2, .9, .76, { door: 'r' }); awning(.02, .2, .96, .19, { stripes: 8 }); });
      cell(9, row, 6, () => { base(); r(.05, .1, .9, .86, trim('#1b1c1e', .12)); r(.05, .1, .9, .13, acc('#909090', .56)); letters(.1, .135, .78, .06, acc('#f4f4f4', .62)); hi(.05, .1, .9, 1 / N, .2); drop(.05, .23, .9, .05, .5); shopGlass(.05, .23, .9, .73, { door: 'l', transom: 4, fr: trim('#2d3a33', .42, .5) }); });
      cell(10, row, 7, () => {                      // the apartment entrance: stone arch, canopy, timber doors
        base(); arch(.2, .1, .6, .9, .2, trim('#d9d0bd', .82)); arch(.27, .17, .46, .83, .15, trim('#191613', .15));
        door(.3, .36, .4, .64, { leaves: 2, glazed: .5 }); arch(.3, .2, .4, .16, .12, glass());
        r(.08, .3, .84, .045, acc('#909090', 1)); hi(.08, .3, .84, 1 / N, .25); drop(.08, .345, .84, .12, .55);
        for (const x of [.12, .84]) { r(x, .5, .04, .09, metal('#2a2a2a', .8)); r(x + .008, .52, .024, .05, glass('#e8c98a', .8)); }
      });
      cell(11, row, 8, () => { base(); for (const x of [.14, .58]) { win(x, .22, .28, .3, { fr: trim('#2a2a2a', .3), cols: 2 }); for (let i = 1; i < 6; i++) r(x + .28 * i / 6, .22, .008, .3, metal('#1c1c1c', .5)); sill(x, .52, .28, trim(LIME)); } r(.3, .72, .4, .2, metal('#2b2b2b', .3, .7)); for (let i = 0; i < 9; i++) r(.3 + .4 * i / 9, .72, 1 / N, .2, { c: 'rgba(0,0,0,.5)' }); standpipe(.06, .66); vent(.78, .64, .14, .08); tag(.02, .78, .26, .14); streaks(0, .6, 1, .4, 8, .1); });
      cell(12, row, 9, () => {                      // crown: top-floor windows under a bracketed stone cornice
        brick(); const st = trim(LIME);
        r(0, 0, 1, .035, { ...st, h: .9 }); const y = cornice(.11, .085, st, { n: 9, bh: .045, frieze: .075 });
        for (const x of [.13, .63]) { win(x, .42, .24, .4, { bars: [.5] }); lintel(x, .42, .24, .04, st); sill(x, .82, .24, st); }
        streaks(0, y, 1, .3, 14, .12);
      });
      cell(13, row, 10, () => {                     // crown: arched top floor and a corbelled brick parapet
        brick(); const st = trim(LIME);
        r(0, 0, 1, .04, { ...st, h: .95 }); drop(0, .04, 1, .03, .4);
        r(0, .13, 1, .05, wall('#bbbbbb', .8)); for (let i = 0; i < 10; i++) { arch(i / 10 + .012, .18, .076, .075, .04, wall('#8f8f8f', .5)); }
        drop(0, .18, 1, .1, .35);
        for (const x of [.13, .63]) { arch(x - .03, .36, .3, .12, .1, { ...st, h: .76 }); arch(x, .4, .24, .44, .08, trim('#241f1c', .2)); arch(x + .013, .413, .214, .1, .07, glass()); win(x, .5, .24, .34, { bars: [.45] }); sill(x, .84, .24, st); }
      });
      cell(14, row, 11, () => {                     // the stone base storeys
        stone(trim(LIME, .68), { rust: 1, course: .125, len: .5 }); r(0, 0, 1, .05, trim('#d8cfbb', .86)); drop(0, .05, 1, .06, .45);
        for (const x of [.13, .63]) { win(x, .22, .24, .56, { bars: [.5], fr: trim('#2c3833', .3) }); r(x - .03, .17, .3, .05, trim('#dad2bf', .8)); sill(x, .78, .24, trim('#d8cfbb')); }
      });
      cell(15, row, 12, () => brick());
    }

    // ============================================================ brownstones and walk-ups
    function brownstone(row) {
      PANE.brownstone = [[.29, .2, .42, .62], [.3, .2, .4, .6], [.3, .22, .4, .58], [.29, .2, .42, .6]];
      PAIR.brownstone = [[0, 1], [0, 1], [0, 1], [0, 1]];
      const bs = () => { stone(wall('#c4c4c4', .62, .85), { course: .2, len: .6, groove: .04, rust: true, vary: 1.7 });
        for (let i = 0; i < 5; i++) { const x = .08 + R() * .7, y = R() * .9, w = .05 + R() * .12, h = .03 + R() * .07; r(x, y, w, h, { c: 'rgba(255,230,205,.1)', h: .55 }); sh(x, y, w, 1.5 / N, .25); sh(x, y, 1.5 / N, h, .18); }
        streaks(0, 0, 1, 1, 10, .1); };
      const tr = (h = .78) => wall('#d2d2d2', h, .8), dk = (h = .7) => wall('#b0b0b0', h, .85);
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => {           // A: brownstone, a bracketed hood over each window
          bs(); r(.23, .12, .54, .05, tr(.95)); hi(.23, .12, .54, 1 / N, .2); for (const x of [.24, .7]) r(x, .17, .06, .07, tr(.88)); drop(.23, .17, .54, .06, .45);
          r(.25, .17, .5, .66, dk(.7)); win(.29, .18, .42, .62, { fr: trim('#2a211d', .3), cols: 2, bars: [.5] });
          sill(.25, .8, .5, tr(), .035); for (const x of [.27, .68]) r(x, .835, .05, .05, tr(.8));
          if (alt) fireEscape();
        });
        cell(1 + alt * 4, row, 2, () => {           // B: tenement brick, arched stone heads
          brick(); arch(.25, .13, .5, .2, .09, trim('#cdc4b2', .76)); arch(.3, .2, .4, .6, .06, trim('#221d1a', .2));
          arch(.313, .213, .374, .2, .05, glass()); win(.3, .3, .4, .5, { fr: trim('#e8e3d6', .3), cols: 2, bars: [.45] }); sh(.3, .2, .4, .04, .3);
          sill(.3, .8, .4, trim('#cdc4b2')); if (alt) fireEscape();
        });
        cell(2 + alt * 4, row, 3, () => {           // C: painted brick, flat iron lintels, shutters
          brick(wall(), { k: .55 }); lintel(.3, .2, .4, .055, trim('#e3ded2')); win(.3, .2, .4, .58, { fr: trim('#ecebe6', .3), cols: 2, bars: [.5] });
          for (const x of [.2, .71]) { r(x, .2, .09, .58, trim('#26332d', .68, .7)); for (let i = 1; i < 14; i++) r(x + .01, .2 + .58 * i / 14, .07, 1 / N, { c: 'rgba(0,0,0,.35)' }); sh(x + .08, .2, .012, .58, .3); }
          sill(.3, .78, .4, trim('#e3ded2')); if (alt) fireEscape();
        });
        cell(3 + alt * 4, row, 4, () => {           // D: Italianate, a full stone frame with a pediment
          bs(); poly([[.2, .16], [.5, .08], [.8, .16]], tr(.95)); r(.2, .16, .6, .03, tr(.9)); drop(.2, .19, .6, .05, .4);
          r(.23, .19, .54, .64, tr(.76)); win(.29, .2, .42, .6, { fr: trim('#1f2623', .3), cols: 2, bars: [.5] });
          sill(.23, .8, .54, tr(), .04); if (alt) fireEscape();
        });
      }
      cell(10, row, 5, () => {                      // the stoop and the front door
        bs(); r(.14, .0, .72, .06, tr(.95)); for (const x of [.15, .77]) r(x, .06, .08, .1, tr(.9)); drop(.14, .06, .72, .07, .45);
        r(.2, .1, .6, .62, tr(.76)); r(.25, .13, .5, .59, trim('#16130f', .15));
        door(.27, .2, .46, .52, { leaves: 2, glazed: .52, m: trim('#2b1c14', .3, .45) }); pane(.27, .135, .46, .055);
        for (let i = 0; i < 5; i++) { const y = .72 + i * .056, w = .62 + i * .03; r(.5 - w / 2, y, w, .056, wall('#cdcdcd', .95 - i * .04, .85)); hi(.5 - w / 2, y, w, 1 / N, .2); sh(.5 - w / 2, y + .034, w, .022, .3); }
        for (const x of [.12, .86]) { r(x, .66, .028, .34, metal('#1a1a1c', 1)); for (let i = 0; i < 4; i++) r(x - .06 * (x < .5 ? 1 : -1) * i / 4, .74 + i * .06, .012, .26 - i * .06, metal('#1a1a1c', 1)); }
      });
      cell(9, row, 6, () => {                       // parlour floor over the garden-level window and its railings
        bs(); r(.22, .02, .56, .04, tr(.92)); drop(.22, .06, .56, .05, .4); win(.28, .07, .44, .5, { fr: trim('#2a211d', .3), cols: 2, bars: [.55] }); sill(.24, .57, .52, tr(), .035);
        r(0, .64, 1, .03, tr(.85)); stone(wall('#b4b4b4', .62), { rust: 1, course: .09, len: .4, off: .67 }); r(0, 0, 0, 0, tr());
        win(.3, .72, .4, .2, { fr: trim('#2a211d', .3), cols: 2 }); for (let i = 0; i < 9; i++) r(.3 + .4 * i / 9, .72, .008, .2, metal('#161616', .5));
        r(0, .8, 1, .012, metal('#151516', 1)); for (let i = 0; i < 22; i++) r(.01 + i / 22, .78, .008, .22, metal('#151516', 1));
      });
      cell(8, row, 7, () => {                       // a corner shop: awning, sign, display window
        brick(wall('#bcbcbc')); r(.04, .08, .92, .88, trim('#1a1a1c', .12)); r(.04, .08, .92, .13, acc('#909090', .56)); letters(.1, .115, .78, .06, acc('#f4f4f4', .62));
        shopGlass(.04, .21, .92, .75, { door: 'r', fr: metal('#8d9093', .42) }); awning(.02, .21, .96, .17, { stripes: 0 });
      });
      cell(11, row, 8, () => {                      // garden level: areaway gate under the stoop line
        bs(); r(0, .6, 1, .03, tr(.85)); win(.26, .1, .48, .44, { fr: trim('#e8e3d6', .3), cols: 2, bars: [.5] }); sill(.24, .54, .52, tr());
        door(.34, .68, .32, .32, { m: metal('#1c1c1e', .3), glazed: 0 }); r(0, .84, 1, .012, metal('#151516', 1)); for (let i = 0; i < 22; i++) if (i < 7 || i > 14) r(.01 + i / 22, .82, .008, .18, metal('#151516', 1));
      });
      const crown = (c, seed, deep) => cell(c, row, seed, () => {
        deep ? bs() : brick(); const m = trim(deep ? '#3a2c25' : '#d9d3c4', .8, .6);
        r(0, 0, 1, .03, { ...m, h: .9 }); r(0, .03, 1, .09, { ...m, h: 1 }); hi(0, .03, 1, 1.5 / N, .25); sh(0, .08, 1, .04, .2);
        r(0, .12, 1, .15, { ...m, h: .74 }); for (let i = 0; i < 4; i++) { r(i / 4 + .02, .12, .06, .15, { ...m, h: .96 }); sh(i / 4 + .065, .12, .018, .15, .3); r(i / 4 + .11, .15, .12, .08, { c: 'rgba(0,0,0,.22)', h: .68 }); }
        drop(0, .12, 1, .1, .5); drop(0, .27, 1, .12, .5); streaks(0, .27, 1, .3, 12, .12);
        if (deep) { r(.25, .4, .5, .46, wall('#b0b0b0', .7)); r(.23, .36, .54, .045, wall('#d2d2d2', .92)); }
        else lintel(.3, .42, .4, .05, trim('#cdc4b2'));
        win(.3, .42, .4, .42, { fr: trim(deep ? '#2a211d' : '#e8e3d6', .3), cols: 2, bars: [.5] }); sill(.27, .84, .46, deep ? wall('#d2d2d2', .8) : trim('#cdc4b2'));
      });
      crown(12, 9, 1); crown(13, 10, 0);
      cell(14, row, 11, bs); cell(15, row, 12, () => brick());
    }

    // ============================================================ cast-iron fronts
    function castiron(row) {
      PANE.castiron = [[.2, .14, .6, .66], [.2, .14, .6, .68], [.19, .14, .28, .66], [.2, .14, .6, .66]];
      PAIR.castiron = [[0, 1], [0, 1], [.34, 2], [0, 1]];
      const ir = (h = .7, c = WALL) => wall(c, h, .55);
      const column = () => {                        // half an engaged column on each edge, an entablature over
        r(0, 0, 1, 1, ir(.5, '#b9b9b9'));
        for (const [x, w] of [[0, .085], [.915, .085]]) {
          r(x, .12, w, .82, ir(.86)); for (let i = 0; i < 3; i++) sh(x + w * (i + .5) / 3.4, .2, .008, .68, .16);
          r(x, .12, w, .05, ir(.94, '#d6d6d6')); r(x, .9, w, .06, ir(.92, '#d0d0d0')); sh(x, .17, w, .02, .25);
        }
        sh(.085, .12, .016, .82, .3); hi(.915, .12, 1 / N, .82, .2);
        r(0, 0, 1, .045, ir(1, '#d4d4d4')); hi(0, 0, 1, 1.5 / N, .3); r(0, .045, 1, .055, ir(.8)); for (let i = 0; i < 10; i++) r(i / 10 + .03, .05, .04, .03, ir(.9, '#d0d0d0'));
        drop(0, .1, 1, .07, .5); r(0, .94, 1, .06, ir(.82, '#bebebe')); hi(0, .94, 1, 1 / N, .2);
      };
      const fr = trim('#2a2c2c', .3, .5);
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => { column(); r(.16, .16, .68, .72, ir(.62)); win(.2, .2, .6, .66, { fr, cols: 2, bars: [.5] }); sill(.18, .86, .64, ir(.8, '#d0d0d0'), .03); if (alt) fireEscape(); });
        cell(1 + alt * 4, row, 2, () => {           // B: round-arched bays with keystones
          column(); arch(.15, .14, .7, .74, .22, ir(.64)); arch(.2, .18, .6, .68, .19, trim('#1f1c1a', .2));
          arch(.213, .193, .574, .22, .18, glass()); r(.495, .2, .012, .2, fr); win(.2, .4, .6, .46, { fr, cols: 2, bars: [.55] });
          r(.46, .13, .08, .09, ir(.9, '#d6d6d6')); sill(.18, .86, .64, ir(.8, '#d0d0d0'), .03); if (alt) fireEscape();
        });
        cell(2 + alt * 4, row, 3, () => {           // C: paired slender lights with a colonnette between
          column(); for (const x of [.19, .53]) { r(x - .02, .17, .32, .71, ir(.62)); win(x, .2, .28, .66, { fr, bars: [.5] }); }
          r(.47, .16, .06, .74, ir(.84)); sh(.53, .16, .012, .74, .25); sill(.16, .86, .68, ir(.8, '#d0d0d0'), .03); if (alt) fireEscape();
        });
        cell(3 + alt * 4, row, 4, () => {           // D: segmental heads
          column(); arch(.16, .15, .68, .73, .1, ir(.64)); arch(.2, .19, .6, .67, .075, trim('#1f1c1a', .2)); arch(.213, .203, .574, .12, .065, glass());
          win(.2, .29, .6, .57, { fr, cols: 2, bars: [.45] }); sh(.2, .19, .6, .05, .3); sill(.18, .86, .64, ir(.8, '#d0d0d0'), .03); if (alt) fireEscape();
        });
      }
      const shop = (c, seed, o) => cell(c, row, seed, () => {
        column(); r(.085, .1, .83, .9, trim('#151617', .12));
        if (o.sign) { r(.085, .1, .83, .09, acc('#8c8c8c', .5)); letters(.14, .122, .7, .045, acc('#f2f2f2', .56)); }
        if (o.dock) { gate(.1, .14, .8, .64, { c: '#55585a' }); r(.085, .78, .83, .22, metal('#3a3b3c', .7, .6)); for (let i = 0; i < 3; i++) hi(.085, .78 + i * .073, .83, 1 / N, .2); }
        else shopGlass(.085, o.sign ? .19 : .1, .83, o.sign ? .81 : .9, { door: o.door, transom: 3, fr: trim('#22262a', .42, .5), bulk: .12 });
      });
      shop(8, 5, { sign: 1, door: 'r' }); shop(9, 6, { door: null }); shop(10, 7, { door: 'l', sign: 1 }); shop(11, 8, { dock: 1 });
      const crown = (c, seed, ped) => cell(c, row, seed, () => {
        column(); r(0, 0, 1, .34, ir(.7));
        r(0, ped ? .06 : .02, 1, .09, ir(1, '#d8d8d8')); hi(0, ped ? .06 : .02, 1, 1.5 / N, .3);
        if (ped) poly([[.1, .06], [.5, 0], [.9, .06]], ir(.96, '#d2d2d2'));
        const y = ped ? .15 : .11; r(0, y, 1, .15, ir(.76)); for (let i = 0; i < 5; i++) { r(i / 5 + .03, y, .05, .15, ir(.97, '#d4d4d4')); sh(i / 5 + .07, y, .016, .15, .3); r(i / 5 + .1, y + .035, .08, .08, { c: 'rgba(0,0,0,.2)', h: .68 }); }
        drop(0, y, 1, .1, .55); r(0, y + .15, 1, .035, ir(.86, '#d0d0d0')); drop(0, y + .185, 1, .1, .5);
        r(.16, .38, .68, .5, ir(.62)); win(.2, .4, .6, .46, { fr, cols: 2, bars: [.5] }); sill(.18, .86, .64, ir(.8, '#d0d0d0'), .03);
      });
      crown(12, 9, 0); crown(13, 10, 1);
      cell(14, row, 11, () => { column(); r(.16, .16, .68, .72, ir(.62)); win(.2, .2, .6, .66, { fr, cols: 3, bars: [.3] }); });
      cell(15, row, 12, () => { brick(); });
    }

    // ============================================================ Art Deco setback towers
    function deco(row) {
      PANE.deco = [[.2, .34, .6, .56], [.2, .34, .6, .56], [.19, .34, .27, .56], [.2, .34, .6, .56]];
      PAIR.deco = [[0, 1], [0, 1], [.35, 2], [0, 1]];
      const fr = metal('#2b2f2e', .32, .45);
      const piers = fine => {                       // continuous piers on both edges; the bay between is recessed
        if (fine) brick(wall(), { k: .6 }); else stone(wall(WALL, .6, .85), { course: .25, len: .6, groove: .03, plain: 1 });
        r(.16, 0, .68, 1, wall('#a9a9a9', .42)); sh(.16, 0, .03, 1, .32); hi(.84 - 1 / N, 0, 1 / N, 1, .16);
        r(.068, 0, .024, 1, { c: 'rgba(0,0,0,.14)', h: .52 }); r(.908, 0, .024, 1, { c: 'rgba(0,0,0,.14)', h: .52 });
      };
      const chevrons = (x, y, w, h, m, n = 3) => { for (let i = 0; i < n; i++) { const cx = x + w * (i + .5) / n, hw = w / n / 2 * .82; poly([[cx - hw, y + h * .78], [cx, y + h * .14], [cx + hw, y + h * .78], [cx + hw * .5, y + h * .78], [cx, y + h * .44], [cx - hw * .5, y + h * .78]], m); } };
      const flutes = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { sh(x + w * (i + .1) / n, y, w * .35 / n, h, .3); hi(x + w * (i + .6) / n, y, 1 / N, h, .14); } };
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => {           // A: dark metal spandrels with chevrons
          piers(); r(.19, .66, .62, .34, metal('#3b4443', .5, .5)); chevrons(.2, .68, .6, .3, metal('#7f8b88', .62, .4)); r(.19, .66, .62, .012, metal('#8c9895', .6));
          win(.2, .1, .6, .56, { fr, cols: 3, bars: [.34, .67], fw: .011 }); if (alt) { r(.211, .29, .185, .37, metal('#2b2f2e', .36)); pane(.22, .3, .168, .35, glass('#2a3641', .22)); }
        });
        cell(1 + alt * 4, row, 2, () => {           // B: fluted masonry spandrels
          piers(1); r(.19, .66, .62, .34, wall('#b4b4b4', .52)); flutes(.2, .69, .6, .28, 8); r(.19, .66, .62, .025, wall('#d4d4d4', .62));
          win(.2, .1, .6, .56, { fr: metal('#3d2f25', .32, .5), cols: 2, bars: [.5], fw: .012, ac: alt });
        });
        cell(2 + alt * 4, row, 3, () => {           // C: paired lights, a ribbed mullion pier, terracotta below
          piers(); r(.19, .66, .62, .34, trim('#5d7468', .52, .6)); for (const x of [.25, .6]) poly([[x, .95], [x + .075, .7], [x + .15, .95]], trim('#8aa294', .6, .5));
          r(.19, .66, .62, .02, trim('#a8bcae', .6)); for (const x of [.19, .54]) win(x, .1, .27, .56, { fr, cols: 2, bars: [.34, .67], fw: .011 });
          r(.46, 0, .08, 1, wall('#cdcdcd', .56)); sh(.495, 0, .012, 1, .2); if (alt) acUnit(.2, .5, .12, .15);
        });
        cell(3 + alt * 4, row, 4, () => {           // D: sunburst panels in bronze
          piers(1); r(.19, .66, .62, .34, metal('#6b5231', .5, .45));
          for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9; line(.5, .98, .5 - Math.cos(a) * .3, .98 - Math.sin(a) * .27, .012, metal('#b08c52', .62, .4)); }
          arch(.42, .88, .16, .12, .08, metal('#b08c52', .66, .4));
          win(.2, .1, .6, .56, { fr: metal('#4a3a25', .32, .45), cols: 3, bars: [.5], fw: .011, ac: alt });
        });
      }
      const granite = () => { r(0, 0, 1, 1, trim('#2a2b2d', .66, .25)); speck(0, 0, 1, 1, 160, .06); r(0, 0, 1, .05, trim('#c9bfa9', .86)); hi(0, 0, 1, 1 / N, .3); drop(0, .05, 1, .06, .5); r(0, .93, 1, .07, trim('#1e1f21', .74, .25)); };
      const bronze = metal('#8a6a3c', .45, .38);
      cell(8, row, 5, () => { granite(); r(.08, .12, .84, .12, acc('#8a8a8a', .58)); letters(.14, .15, .72, .06, acc('#f2f2f2', .64)); shopGlass(.08, .24, .84, .69, { door: 'r', fr: bronze, bm: trim('#232426', .55, .25) }); });
      cell(9, row, 6, () => { granite(); r(.06, .1, .88, .07, bronze); chevrons(.06, .1, .88, .07, metal('#c9a868', .55, .35), 9); shopGlass(.08, .17, .84, .76, { transom: 5, fr: bronze, bm: trim('#232426', .55, .25) }); awning(.06, .2, .88, .13, { stripes: 0 }); });
      cell(10, row, 7, () => {                      // lobby: stepped stone portal, bronze doors and grille
        granite(); for (let i = 0; i < 3; i++) r(.1 + i * .04, .08 + i * .03, .8 - i * .08, .92 - i * .03, trim(['#c9bfa9', '#bdb39d', '#161514'][i], [.84, .76, .14][i]));
        r(.2, .16, .6, .26, bronze); for (let i = 0; i < 9; i++) r(.2 + .6 * (i + .3) / 9, .17, .6 * .4 / 9, .24, glass('#e6c382', .3)); chevrons(.2, .17, .6, .24, metal('#c9a868', .6, .35), 3);
        door(.2, .44, .6, .56, { leaves: 3, glazed: .62, m: bronze }); r(.1, .4, .8, .035, acc('#8c8c8c', 1)); drop(.1, .435, .8, .08, .5);
        for (const x of [.03, .93]) { r(x, .3, .04, .3, bronze); r(x + .008, .33, .024, .22, glass('#f0d596', .8)); }
      });
      cell(11, row, 8, () => { granite(); r(.14, .2, .72, .6, bronze); for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) r(.15 + .7 * i / 12, .21 + .58 * j / 8, .7 / 12 - .012, .58 / 8 - .012, trim('#121314', .24)); });
      const crown = (c, seed, kind) => cell(c, row, seed, () => {
        piers(kind); r(.16, 0, .68, .36, wall('#c0c0c0', .58));
        r(0, 0, 1, .03, wall('#dcdcdc', .9)); r(0, .0, .16, .1, wall('#d8d8d8', .96)); r(.84, 0, .16, .1, wall('#d8d8d8', .96));
        if (kind) { r(.18, .06, .64, .24, metal('#5a6462', .5, .5)); chevrons(.18, .07, .64, .22, metal('#aab5b1', .62, .4), 4); }
        else { r(.18, .05, .64, .27, wall('#b6b6b6', .5)); flutes(.19, .06, .62, .25, 9); for (const x of [.3, .5, .7]) r(x - .02, .02, .04, .06, wall('#e0e0e0', .98)); }
        drop(0, .1, .16, .05, .3); drop(.16, .34, .68, .06, .4);
        win(.2, .4, .6, .44, { fr, cols: 3, bars: [.4], fw: .011 }); r(.19, .84, .62, .16, wall('#b4b4b4', .52));
      });
      crown(12, 9, 0); crown(13, 10, 1);
      cell(14, row, 11, () => {                     // base storeys: stone, tall windows, bronze spandrel
        stone(trim('#c9bfa9', .66), { course: .2, len: .5, groove: .04 }); r(.14, .0, .72, 1, trim('#b3a992', .46)); sh(.14, 0, .025, 1, .3);
        r(.16, .7, .68, .3, bronze); chevrons(.17, .72, .66, .26, metal('#c9a868', .6, .35), 3); win(.18, .08, .64, .62, { fr: bronze, cols: 3, bars: [.25], fw: .012 });
      });
      cell(15, row, 12, () => piers());
    }

    // ============================================================ mid-century curtain walls
    function curtain(row) {
      PANE.curtain = [[.05, .34, .9, .6], [.07, .3, .86, .66], [.05, .36, .9, .58], [.14, .4, .72, .46]];
      PAIR.curtain = [[0, 1], [0, 1], [0, 1], [0, 1]];
      const spandrel = (y, h, c = '#727272') => { r(0, y, 1, h, mat(c, .34, .2, .5, 1)); const q = box(0, y, 1, h), g = ca.createLinearGradient(0, q[1], 0, q[1] + q[3]); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); ca.fillStyle = g; ca.fillRect(...q); };
      const mull = (m, w = .045, deep = 0) => { for (const x of [0, 1 - w]) r(x, 0, w, 1, m); sh(w, 0, deep ? .05 : .014, 1, deep ? .4 : .3); hi(1 - w, 0, 1 / N, 1, .25); if (deep) { hi(0, 0, 1 / N, 1, .2); } };
      const rail = (y, m, t = .022) => { r(0, y, 1, t, m); hi(0, y, 1, 1 / N, .2); sh(0, y + t, 1, .014, .3); };
      const steel = metal('#aab0b3', .62, .32), bronzeM = metal('#4a3a2a', .7, .4), alu = metal('#8d9498', .6, .4), black = metal('#1f2224', .6, .45);
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => {           // A: blue-green glass, darker spandrels, stainless grid
          pane(0, 0, 1, .66, tglass()); spandrel(.66, .34, '#6c6c6c'); mull(steel); rail(.655, steel); rail(0, steel, .014);
          if (alt) louvres(.045, .68, .91, .3, metal('#6f7679', .4, .5), 9);
        });
        cell(1 + alt * 4, row, 2, () => {           // B: bronze I-beam mullions standing off bronze glass
          pane(0, .04, 1, .66, tglass('#969696')); spandrel(.7, .3, '#747474'); spandrel(0, .04, '#747474'); r(.06, 0, .88, 1, { h: .3 });
          mull(bronzeM, .06, 1); rail(.695, bronzeM, .016); if (alt) { r(.07, .36, .86, .012, bronzeM); }
        });
        cell(2 + alt * 4, row, 3, () => {           // C: aluminium grid, an opening light, enamelled panels
          pane(0, 0, 1, .42, tglass()); pane(0, .44, 1, .2, tglass('#b0b0b0')); r(0, .64, 1, .36, mat('#9c9c9c', .36, .45, 0, 1)); hi(0, .64, 1, .36, .06);
          mull(alu); rail(.42, alu, .018); rail(.63, alu, .02); rail(0, alu, .014); r(.3, .76, .4, .012, { c: 'rgba(0,0,0,.2)', h: .3 });
          if (alt) { r(.06, .45, .88, .17, alu); pane(.075, .47, .85, .13, tglass('#9a9a9a', .4)); }
        });
        cell(3 + alt * 4, row, 4, () => {           // D: stone-clad piers and a strip window
          stone(trim('#c7c2b6', .66), { course: .5, len: 2, groove: .04 }); r(0, .54, 1, .46, trim('#bdb8ac', .62)); r(.12, .1, .76, .5, black); pane(.14, .12, .72, .46, tglass());
          sh(.12, .1, .76, .035, .4); hi(0, .54, 1, 1 / N, .2); drop(0, .6, 1, .05, .25); if (alt) acUnit(.3, .66, .4, .16);
        });
      }
      const lobby = (c, seed, o) => cell(c, row, seed, () => {
        r(0, 0, 1, 1, glass('#27313a', .14)); pane(0, .1, 1, .84, glass('#27313a', .14));
        for (let i = 0; i < 4; i++) { ca.fillStyle = `rgba(${170 + R() * 60 | 0},${140 + R() * 50 | 0},${95 + R() * 50 | 0},.16)`; ca.fillRect(...box(.05 + R() * .7, .3 + R() * .3, .1 + R() * .2, .3)); }
        mull(o.m, .04); r(0, 0, 1, .1, o.m); hi(0, .1 - 1 / N, 1, 1 / N, .2); drop(0, .1, 1, .08, .55); r(0, .94, 1, .06, trim('#2b2c2e', .6, .3));
        if (o.sign) { r(0, .0, 1, .1, acc('#8a8a8a', .6)); letters(.08, .028, .84, .045, acc('#f2f2f2', .66)); }
        if (o.door) { r(.08, .42, .84, .52, o.m); pane(.11, .45, .37, .49, glass('#2e3a44', .14)); pane(.52, .45, .37, .49, glass('#2e3a44', .14)); r(.44, .66, .012, .08, steel); r(.55, .66, .012, .08, steel); r(0, .32, 1, .05, acc('#8c8c8c', 1)); drop(0, .37, 1, .1, .55); }
        if (o.pier) { r(.3, .1, .4, .9, trim('#b9b4a8', .9, .6)); sh(.7, .1, .05, .9, .4); hi(.3, .1, 1 / N, .9, .2); }
      });
      lobby(8, 5, { m: steel }); lobby(9, 6, { m: black, sign: 1 }); lobby(10, 7, { m: steel, door: 1 }); lobby(11, 8, { m: black, pier: 1 });
      cell(12, row, 9, () => { louvres(0, 0, 1, .5, metal('#7b8286', .46, .5), 14); r(0, 0, 1, .05, steel); hi(0, 0, 1, 1 / N, .3); pane(0, .5, 1, .5, tglass()); mull(steel); rail(.49, steel); spandrel(.84, .16, '#6c6c6c'); });
      cell(13, row, 10, () => { r(0, 0, 1, .46, mat('#8a8a8a', .5, .4, .5, 1)); r(0, 0, 1, .06, black); hi(0, 0, 1, 1 / N, .2); r(0, .22, 1, .012, { c: 'rgba(0,0,0,.3)', h: .4 }); pane(0, .46, 1, .54, tglass()); mull(black); rail(.45, black); spandrel(.84, .16, '#727272'); });
      cell(14, row, 11, () => { louvres(0, 0, 1, 1, metal('#737a7e', .42, .5), 22); mull(steel); rail(0, steel, .02); });
      cell(15, row, 12, () => { spandrel(0, 1, '#727272'); mull(steel); });
    }

    // ============================================================ modern glass towers
    function glassTower(row) {
      PANE.glass = [[.01, .04, .98, .92], [.01, .04, .9, .92], [.01, .22, .98, .74], [.01, .04, .98, .92]];
      PAIR.glass = [[0, 1], [0, 1], [0, 1], [0, 1]];
      const g0 = () => {                            // one panel: faint seams, a fritted band at the slab
        r(0, 0, 1, 1, tglass('#a6a6a6', .3, .06));
        const q = box(0, 0, 1, 1), g = ca.createLinearGradient(q[0], q[1], q[0] + q[2] * .4, q[1] + q[3]);
        g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); ca.fillStyle = g; ca.fillRect(...q);
        r(0, .96, 1, .04, mat('#8e8e8e', .3, .16, 1, 1)); r(0, 0, 1, .035, mat('#8e8e8e', .3, .16, 1, 1));
      };
      const seam = () => { r(0, 0, 1.5 / N, 1, mat('#3a3a3a', .2, .3, .5, 1)); r(1 - 1.5 / N, 0, 1.5 / N, 1, mat('#3a3a3a', .2, .3, .5, 1)); r(0, 0, 1, 1.5 / N, mat('#3a3a3a', .2, .3, .5, 1)); hi(1.5 / N, 0, 1 / N, 1, .12); };
      const fin = metal('#b9c0c4', .95, .3);
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => { g0(); seam(); if (alt) { r(.06, .5, .88, .012, metal('#50565a', .34)); r(.06, .5, .012, .44, metal('#50565a', .34)); r(.93, .5, .012, .44, metal('#50565a', .34)); } });
        cell(1 + alt * 4, row, 2, () => { g0(); seam(); r(.93, 0, .07, 1, fin); hi(.93, 0, 1 / N, 1, .3); sh(.86, 0, .07, 1, .22); if (alt) r(.06, .5, .8, .012, metal('#50565a', .34)); });   // B: projecting fins
        cell(2 + alt * 4, row, 3, () => {           // C: a fritted spandrel zone and a sunshade line
          g0(); r(0, .78, 1, .22, mat('#b8b8b8', .32, .28, 1, 1)); for (let i = 0; i < 6; i++) r(0, .79 + i * .035, 1, 1 / N, { c: 'rgba(255,255,255,.14)' });
          seam(); r(0, .76, 1, .02, fin); drop(0, .78, 1, .05, .25); if (alt) r(.06, .4, .88, .012, metal('#50565a', .34));
        });
        cell(3 + alt * 4, row, 4, () => { g0(); seam(); r(.5 - 1 / N, 0, 1.5 / N, 1, mat('#3a3a3a', .2, .3, .5, 1)); pane(.51, .04, .48, .92, tglass('#989898', .28, .06)); if (alt) r(.06, .5, .4, .012, metal('#50565a', .34)); });  // D: half-width panels, alternating tone
      }
      const lobby = (c, seed, o) => cell(c, row, seed, () => {
        r(0, 0, 1, 1, glass('#2a343c', .16, .06)); pane(0, 0, 1, .95, glass('#2a343c', .16, .06));
        ca.fillStyle = 'rgba(190,150,100,.2)'; ca.fillRect(...box(0, .3, 1, .5));
        for (let i = 0; i < 3; i++) { ca.fillStyle = `rgba(${200 + R() * 40 | 0},${170 + R() * 40 | 0},${120 + R() * 50 | 0},.18)`; ca.fillRect(...box(R() * .8, .45 + R() * .2, .08 + R() * .2, .35)); }
        r(0, 0, 2 / N, 1, metal('#2e3336', .3)); r(0, .95, 1, .05, trim('#3a3b3c', .6, .3)); r(0, 0, 1, .03, metal('#9aa2a6', .7)); drop(0, .03, 1, .06, .4);
        if (o.door) { r(.04, .3, .92, .65, metal('#a9b0b4', .5, .3)); r(.08, .34, .84, .61, glass('#323d46', .14)); pane(.1, .36, .38, .59, glass('#323d46', .14)); pane(.52, .36, .38, .59, glass('#323d46', .14)); r(0, .2, 1, .05, acc('#8c8c8c', 1)); letters(.3, .212, .4, .025, acc('#f4f4f4', 1)); drop(0, .25, 1, .1, .5); }
        if (o.metal) { louvres(.06, .1, .88, .5, metal('#6d7478', .4, .5), 12); r(.06, .62, .88, .33, metal('#84898c', .5, .5)); r(.5, .62, 1 / N, .33, { c: 'rgba(0,0,0,.5)', h: .3 }); }
        if (o.sign) { r(.1, .08, .8, .09, acc('#8a8a8a', .5)); letters(.16, .1, .68, .05, acc('#f2f2f2', .56)); }
      });
      lobby(8, 5, {}); lobby(9, 6, { sign: 1 }); lobby(10, 7, { door: 1 }); lobby(11, 8, { metal: 1 });
      cell(12, row, 9, () => { g0(); seam(); r(0, 0, 1, .03, fin); hi(0, 0, 1, 1 / N, .3); r(0, .5, 1, .012, mat('#3a3a3a', .2, .3, .5, 1)); });
      cell(13, row, 10, () => { g0(); seam(); louvres(0, .04, 1, .4, mat('#8a8a8a', .32, .4, .5, 1), 10); r(0, 0, 1, .04, fin); hi(0, 0, 1, 1 / N, .3); });
      cell(14, row, 11, () => { g0(); louvres(0, .06, 1, .88, mat('#888888', .3, .4, .5, 1), 20); seam(); });
      cell(15, row, 12, () => { g0(); seam(); });
    }

    // ============================================================ post-war white brick
    function whitebrick(row) {
      PANE.whitebrick = [[.16, .34, .68, .46], [.1, .34, .46, .46], [.04, .34, .92, .44], [.14, .34, .72, .46]];
      PAIR.whitebrick = [[0, 1], [0, 1], [0, 1], [0, 1]];
      const wb = () => brick(wall(WALL, .6, .55), { k: .5, joint: 'rgba(60,60,60,.16)' });
      const alu = metal('#b4b8ba', .36, .4), cs = trim('#c9c6be', .82, .8);
      const grille = (x, y, w, h) => { r(x, y, w, h, metal('#8c9093', .5, .5)); for (let i = 0; i < 5; i++) sh(x + .008, y + h * (i + .3) / 5, w - .016, h * .4 / 5, .5); hi(x, y, w, 1 / N, .2); streaks(x, y + h, w, .12, 4, .16); };
      const balcony = () => {                       // a slab, a railing, the shadow it throws
        drop(0, .9, 1, .1, .5); r(0, .84, 1, .06, cs); hi(0, .84, 1, 1 / N, .3);
        r(0, .5, 1, .016, metal('#3c4043', 1)); for (let i = 0; i < 24; i++) r(.008 + i / 24, .5, .008, .34, metal('#3c4043', .98));
        for (let i = 0; i < 24; i++) sh(.022 + i / 24, .56, .008, .28, .1);
      };
      for (let alt = 0; alt < 2; alt++) {
        cell(0 + alt * 4, row, 1, () => {           // A: picture window between two casements, a sleeve below
          wb(); if (alt) { win(.16, .2, .68, .66, { fr: alu, cols: 3, fw: .012 }); balcony(); }
          else { win(.16, .2, .68, .46, { fr: alu, cols: 3, bars: [], fw: .012 }); r(.16 + .68 / 3, .2, .012, .46, alu); sill(.16, .66, .68, cs, .022); grille(.36, .74, .28, .1); }
        });
        cell(1 + alt * 4, row, 2, () => {           // B: a wide window and a narrow one
          wb(); win(.1, .2, .46, alt ? .66 : .46, { fr: alu, cols: 2, fw: .012 }); win(.68, .2, .2, .46, { fr: alu, bars: [.6], fw: .012 });
          if (alt) balcony(); else { sill(.1, .66, .46, cs, .022); grille(.2, .74, .26, .1); } sill(.68, .66, .2, cs, .022);
        });
        cell(2 + alt * 4, row, 3, () => {           // C: ribbon windows between continuous concrete bands
          wb(); r(0, .16, 1, .04, cs); r(0, .66, 1, .04, cs); hi(0, .66, 1, 1 / N, .25); drop(0, .7, 1, .04, .35); r(0, .2, 1, .46, trim('#1f2326', .2));
          win(.04, .22, .92, .44, { fr: alu, cols: 4, fw: .012, bars: alt ? [.7] : [] }); grille(.38, .78, .24, .1);
        });
        cell(3 + alt * 4, row, 4, () => {           // D: three equal lights
          wb(); win(.14, .2, .72, alt ? .66 : .46, { fr: metal('#5a5148', .36, .45), cols: 3, bars: alt ? [] : [.68], fw: .012 });
          if (alt) balcony(); else { sill(.14, .66, .72, cs, .022); grille(.64, .74, .22, .1); }
        });
      }
      const base = () => { wb(); r(0, 0, 1, .05, cs); hi(0, 0, 1, 1 / N, .25); drop(0, .05, 1, .05, .4); r(0, .93, 1, .07, trim('#3a3b3c', .7, .4)); };
      cell(8, row, 5, () => { base(); r(.05, .1, .9, .1, acc('#8c8c8c', .56)); letters(.1, .125, .8, .05, acc('#f2f2f2', .62)); shopGlass(.05, .2, .9, .73, { door: 'r', fr: alu }); awning(.03, .2, .94, .16, { stripes: 10 }); });
      cell(9, row, 6, () => { base(); r(.05, .1, .9, .13, acc('#909090', .56)); letters(.1, .135, .8, .06, acc('#f4f4f4', .62)); drop(.05, .23, .9, .04, .4); shopGlass(.05, .23, .9, .7, { door: 'l', fr: alu }); });
      cell(10, row, 7, () => {                      // lobby: a long canopy, glass doors, planters
        base(); r(.08, .22, .84, .71, trim('#1a1c1e', .12)); r(.1, .24, .8, .69, alu); pane(.12, .26, .36, .67, glass('#2b353d', .14)); pane(.52, .26, .36, .67, glass('#2b353d', .14));
        ca.fillStyle = 'rgba(200,160,110,.2)'; ca.fillRect(...box(.12, .4, .76, .4));
        r(0, .14, 1, .07, acc('#8c8c8c', 1)); letters(.34, .16, .32, .03, acc('#f4f4f4', 1)); hi(0, .14, 1, 1 / N, .25); drop(0, .21, 1, .12, .55);
        for (const x of [0, .9]) { r(x, .8, .1, .13, trim('#8a877f', .9)); r(x + .01, .74, .08, .07, trim('#3c5a36', .95, .9)); }
      });
      cell(11, row, 8, () => { base(); r(.08, .16, .84, .84, trim('#141516', .1)); gate(.1, .18, .8, .4, { c: '#6f7376' }); standpipe(.02, .7); drop(.1, .58, .8, .3, .5); });
      cell(12, row, 9, () => { wb(); r(0, 0, 1, .035, alu); hi(0, 0, 1, 1 / N, .3); drop(0, .035, 1, .04, .35); r(0, .22, 1, .03, cs); drop(0, .25, 1, .04, .3); win(.16, .36, .68, .44, { fr: alu, cols: 3, fw: .012 }); sill(.16, .8, .68, cs, .022); streaks(0, .04, 1, .2, 16, .1); });
      cell(13, row, 10, () => { wb(); r(0, 0, 1, .22, wall('#b0b0b0', .62, .6)); r(0, 0, 1, .035, cs); hi(0, 0, 1, 1 / N, .3); r(0, .22, 1, .02, cs); drop(0, .24, 1, .04, .3); win(.1, .36, .46, .44, { fr: alu, cols: 2, fw: .012 }); win(.68, .36, .2, .44, { fr: alu, bars: [.6], fw: .012 }); streaks(0, .04, 1, .2, 16, .1); });
      cell(14, row, 11, wb); cell(15, row, 12, wb);
    }

    prewar(0); yield; brownstone(1); yield; castiron(2); yield; deco(3); yield; curtain(4); glassTower(5); yield; whitebrick(6); yield;

    // ---- pack: albedo + tint mask, and normal (from the height drawing) + roughness + surface class
    const ia = new Uint32Array(ca.getImageData(0, 0, W, H).data.buffer), ih = ch.getImageData(0, 0, W2, H2).data, id = cd.getImageData(0, 0, W2, H2).data;
    const alb = new Uint8Array(W * H * 4), a32 = new Uint32Array(alb.buffer), dat = new Uint8Array(W2 * H2 * 4), S = 3.2 * M, n = N / M;
    for (let y = 0; y < H; y++) { const r2 = (y / M | 0) * W2; for (let x = 0, i = y * W; x < W; x++, i++) a32[i] = (ia[i] & 0xffffff) | (id[(r2 + (x / M | 0)) * 4 + 2] << 24); }
    for (let y = 0; y < H2; y++) {
      const y0 = Math.floor(y / n) * n, ym = Math.max(y0, y - 1), yp = Math.min(y0 + n - 1, y + 1);
      for (let x = 0; x < W2; x++) {
        const i = (y * W2 + x) * 4, x0 = Math.floor(x / n) * n;
        // Bays repeat sideways: wrap inside the cell. Storeys differ: clamp.
        const xm = x0 + (x - x0 + n - 1) % n, xp = x0 + (x - x0 + 1) % n;
        const dx = (ih[(y * W2 + xp) * 4] - ih[(y * W2 + xm) * 4]) / 255 * S, dy = (ih[(yp * W2 + x) * 4] - ih[(ym * W2 + x) * 4]) / 255 * S;
        const l = 1 / Math.hypot(dx, dy, 1);
        dat[i] = 127.5 - dx * l * 127.5; dat[i + 1] = 127.5 + dy * l * 127.5; dat[i + 2] = id[i]; dat[i + 3] = id[i + 1];
      }
    }
    yield;
    const tex = (d, srgb, W = COLS * N, H = ROWS * N) => {
      const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.UnsignedByteType);
      if (srgb) t.encoding = T.sRGBEncoding;
      t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = srgb ? 8 : 2;
      t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.flipY = false; t.needsUpdate = true; return K.shared ? K.shared(t) : t;
    };
    const detail = fine(); yield;
    return { albedo: tex(alb, true), data: tex(dat, false, W2, H2), detail, noise: noise(), N, M, W, H, canvases: { albedo: ca.canvas, height: ch.canvas, data: cd.canvas } };
  }

  // ---------------------------------------------------------------- the fine layer
  // One small tiling texture, mapped in metres: r = brick by brick tone (1 in the mortar joints),
  // gb = the normal of the brickwork (recessed joints, uneven faces), a = a mineral grain for stone,
  // render and paint. 8 stretchers by 24 courses of a modular brick: 1.626 m square.
  const FINE = 512, FINE_M = 1.626;
  function fine() {
    const n = FINE, R = rng(4217), d = new Uint8Array(n * n * 4), hgt = new Float32Array(n * n), BW = n / 8, CH = n / 24, J = n * .0034;
    const L = 64, lat = Float32Array.from({ length: L * L }, () => R()), sm = t => t * t * (3 - 2 * t);
    const vn = (x, y, f) => { x *= f / n * L; y *= f / n * L; const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), P = f * L, at = (a, b) => lat[((a % P + P) % L) + ((b % P + P) % L) * L] * 1;
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
    const tone = Float32Array.from({ length: 8 * 24 }, () => { const t = (R() + R() + R()) / 3, k = R(); return k < .07 ? .08 + .2 * R() : k > .94 ? .8 + .2 * R() : .18 + .64 * t; });
    const tilt = Float32Array.from({ length: 8 * 24 * 2 }, () => R() - .5), chip = Float32Array.from({ length: 8 * 24 }, () => R());
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let y = 0; y < n; y++) {
      const j = Math.floor(y / CH), fy = y - j * CH;
      for (let x = 0; x < n; x++) {
        const xo = x + (j & 1) * BW / 2, bi = Math.floor(xo / BW), fx = xo - bi * BW, b = j * 8 + (bi & 7), i = y * n + x;
        const n1 = vn(x, y, 1), n2 = vn(x + 37, y + 91, 2), spk = R();
        // the arris is never a ruled line: it wanders, and one brick in five has lost a corner
        let e = Math.min(fx, BW - fx, fy, CH - fy) + (n2 - .5) * 1.6;
        if (chip[b] < .2) e = Math.min(e, Math.hypot(fx - (chip[b] < .1 ? 0 : BW), fy - (tilt[b * 2] > 0 ? 0 : CH)) - 3.5 - 20 * chip[b]);
        const m = ss(J - .9, J + .9, e);
        const t = Math.max(0, Math.min(1, tone[b] + (n1 - .5) * .25 + (spk - .5) * .12));
        d[i * 4] = Math.round(255 * (m * t * .75 + (1 - m) * (.96 + .04 * spk)));
        hgt[i] = m * (.72 + .12 * (n1 - .5) + .16 * (spk - .5) + (fx / BW - .5) * tilt[b * 2] * .16 + (fy / CH - .5) * tilt[b * 2 + 1] * .2) + (1 - m) * (.22 + .1 * spk);
        const g = .5 + (vn(x, y, 4) - .5) * .5 + (n2 - .5) * .34 + (spk - .5) * .3 + (spk > .985 ? -.3 : 0);
        d[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, g)));
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, dx = (hgt[y * n + (x + 1) % n] - hgt[y * n + (x + n - 1) % n]) * 2.6, dy = (hgt[((y + 1) % n) * n + x] - hgt[((y + n - 1) % n) * n + x]) * 2.6, l = 1 / Math.hypot(dx, dy, 1);
      d[i * 4 + 1] = 127.5 - dx * l * 127.5; d[i * 4 + 2] = 127.5 - dy * l * 127.5;
    }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.UnsignedByteType);
    t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 2;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.needsUpdate = true; return K.shared ? K.shared(t) : t;
  }

  function* steps(o = {}) {
    if (A && !o.size) return A;
    const small = o.tier ? o.tier === 'mobile' : (Math.min(innerWidth, innerHeight) < 760 || (navigator.deviceMemory || 8) <= 4);
    const N = o.size ? o.size / COLS : small ? 64 : 256;
    if (A && A.N === N) return A;
    const old = A, t0 = performance.now(), made = yield* paintParts(N);
    if (A && A !== old && !o.size) return A;   // painted in one go meanwhile, by something that could not wait
    A = made; A.ms = Math.round(performance.now() - t0);
    if (old) { old.albedo.dispose(); old.data.dispose(); old.detail.dispose(); }
    return A;
  }
  function init(o) { const it = steps(o); let r; while (!(r = it.next()).done); return r.value; }
  const info = () => { init(); const bytes = Math.round((A.W * A.H * (1 + 1 / (A.M * A.M)) + FINE * FINE) * 4 * 4 / 3); return { atlases: 3, width: A.W, height: A.H, cell: A.N, data: [A.W / A.M, A.H / A.M], fine: FINE, bytes, mb: +(bytes / 1048576).toFixed(1), ms: A.ms }; };

  // ---------------------------------------------------------------- shader
  const VERT_HEAD = `
    #ifdef FAC_BATCH
      attribute vec4 district; attribute vec3 color;
    #else
      uniform vec4 fP; uniform vec3 fTint;
    #endif
    varying vec4 vFP; varying vec3 vFTint;
  `;
  const VERT_BODY = `#include <begin_vertex>
    #ifdef FAC_BATCH
      vFP = vec4(district.y, district.w, district.z, district.x); vFTint = color;
    #else
      vFP = fP; vFTint = fTint;
    #endif
  `;
  const FRAG_HEAD = `
    varying vec4 vFP; varying vec3 vFTint;
    uniform vec2 fScale; uniform vec4 fGrid, fKind, fAlt, fGl, fTime, fShop, fDet; uniform sampler2D fFine, fNoise;
    uniform vec4 fPane[4]; uniform vec4 fPair[4];
    vec3 fH(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
    // value noise from a 64 x 64 table: one lookup where four hashes were
    float fN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2DLodEXT(fNoise, (i + f + .5) * .015625, 0.).r; }
    vec3 fAccent(float h) { h *= 9.;
      return h < 1. ? vec3(.04, .2, .1) : h < 2. ? vec3(.4, .035, .05) : h < 3. ? vec3(.03, .06, .2) : h < 4. ? vec3(.025, .025, .028) :
        h < 5. ? vec3(.58, .07, .04) : h < 6. ? vec3(.72, .47, .05) : h < 7. ? vec3(.04, .23, .28) : h < 8. ? vec3(.5, .47, .4) : vec3(.3, .12, .03); }
  `;
  // Everything the later chunks need is worked out once, where three samples its colour map.
  const FRAG_MAP = `
    vec2 fc = vUv * fScale;
    vec2 fdx = dFdx(fc), fdy = dFdy(fc);
    float fg = max(length(fdx), length(fdy));                 // bays (or storeys) per pixel
    float fbay = floor(fc.x), flev = floor(fc.y);
    vec2 ff = fc - vec2(fbay, flev);
    // Per-building values arrive interpolated: snap the seed so every pixel agrees.
    float floors = vFP.x, ftop = vFP.y, fseed = floor(vFP.z * 8. + .5) * .125;
    vec4 vFR = fract(sin(fseed * vec4(12.9898, 78.233, 39.425, 93.989) + vec4(1., 2., 3., 4.)) * 43758.5453);
    float sb = fbay + floor(fseed);
    float style0 = min(3., floor(vFR.x * 4.)), style = style0;
    if (fKind.w > .5 && vFR.z < .55 && mod(sb, 3. + floor(vFR.y * 3.)) < 1.) style = mod(style0 + 1. + floor(vFR.w * 3.), 4.);
    vec3 room = fH(vec2(fbay, flev) + fseed * vec2(.37, 1.13));
    vec3 flr = fH(vec2(flev, fseed + 11.));
    float shopId = floor(sb / fGl.z);
    vec3 shop = fH(vec2(shopId, fseed + 7.));
    float cell = style, kind = 0.;
    bool tall = floors >= 1.5, blank = floors < .5;          // no storeys: a lot-line wall, ftop its height in storeys
    if (blank) { kind = 4.; cell = 15.; }
    else if (tall && fc.y > ftop - 1.) { kind = 2.; cell = 12. + mod(style0 + floor(vFR.w * 2.), 2.); ff.y = clamp(fc.y - (ftop - 1.), 0., 1.); }
    else if (flev < .5) {
      kind = 1.;
      cell = mod(sb + 1., fGl.w + floor(vFR.w * 3.)) < 1. ? 10. : shop.x < fShop.x ? 8. : shop.x < fShop.y ? 9. : 11.;
      if (fGl.z > 1.5 && cell > 8.5 && cell < 9.5 && mod(sb, fGl.z) > .5) cell = 8.;   // one sign to a shop
    }
    else if (fKind.z > .5 && fKind.z < 1.5 && floors >= 7. && vFR.y < .62 && flev <= step(.3, vFR.y) + step(14., floors) + step(26., floors)) { kind = 3.; cell = 14.; }
    else if (fKind.z > 1.5 && flev > 2. && mod(flev + floor(vFR.y * 11.), 15. + floor(vFR.w * 9.)) < 1.) { kind = 3.; cell = 14.; }
    else {
      float alt = fAlt.y > .5 ? step(mod(sb + 2., fAlt.y + floor(vFR.y * 2.)), .5) : step(room.z, fAlt.x);
      cell += 4. * alt;
    }
    float pad = clamp(fg * .6 + .5 / fGrid.w, 0., .5);
    vec2 cu = clamp(ff, pad, 1. - pad);
    vec2 au = vec2((cell + cu.x) / fGrid.x, (fGrid.z + 1. - cu.y) / fGrid.y);
    vec2 gs = vec2(1., -1.) / fGrid.xy;
    vec4 falb = texture2DGradEXT(map, au, fdx * gs, fdy * gs);
    vec4 fdat = texture2DGradEXT(normalMap, au, fdx * gs, fdy * gs);
    float wTint = clamp(falb.a * 2. - 1., 0., 1.), wAcc = clamp(1. - falb.a * 2., 0., 1.);
    float glass = smoothstep(.72, .92, fdat.a), fmetal = smoothstep(.2, .42, fdat.a) * (1. - glass);
    float masonry = (1. - glass) * (1. - fmetal);
    float det = 1. - smoothstep(.1, .4, fg);                   // rooms can still be told apart
    vec3 accent = fAccent(shop.y) * .7 + .012;
    vec3 fcol = falb.rgb * mix(vec3(1.), vFTint * ${(1 / WALL_LIN).toFixed(3)}, wTint);
    fcol = mix(fcol, accent * falb.rgb * ${(1 / ACC_LIN).toFixed(3)}, wAcc);
    float n1 = fN(fc * vec2(2.7, .22) + fseed), n2 = fN(fc * vec2(.45, .6) + fseed * 1.7);

    // ---- the fine layer, in metres: bricks at their real size, the grain of stone and paint.
    // It fades out as a pixel grows past a few centimetres of wall, so nothing shimmers far off.
    vec2 fmS = vec2(fDet.z, vFP.w), fm = fc * fmS;
    float mpp = max(length(fdx * fmS), length(fdy * fmS));
    #ifdef FAC_LITE
      const float fnear = 0.;                                  // a far copy: no bricks, no rooms (the branches fall away)
    #else
      float fnear = 1. - smoothstep(.008, .026, mpp);
    #endif
    float bsc = fDet.w * (.94 + .12 * vFR.y) * ${(1 / FINE_M).toFixed(4)};
    vec4 fine = vec4(.5, .5, .5, .5);                          // far walls skip the lookup altogether
    if (fnear > .002 && glass < .99) fine = texture2DGradEXT(fFine, (fm + vFR.zw * 5.) * bsc, fdx * fmS * bsc, fdy * fmS * bsc);
    float isBrick = masonry * (1. - smoothstep(.02, .09, fdat.a)), parge = 0.;
    if (blank) {
      // What a lot-line wall keeps: the render where a lower neighbour stood, an old painted sign,
      // a leader pipe, a vent or two, the anchor plates of the floor beams.
      float wh = ftop * vFP.w, gh = (.14 + .22 * vFR.x) * wh * step(.55, vFR.w);
      // always: brick relaid in patches over the years, soot washed down from the coping
      vec2 pt = vec2(fm.x / 4.3 + vFR.y * 9., fm.y / 2.9 + vFR.x * 5.); vec3 ph = fH(floor(pt) + fseed * .7); vec2 pq = fract(pt);
      float patchM = step(ph.x, .45) * step(.1 + .3 * ph.y, pq.x) * step(pq.x, .6 + .35 * ph.z) * step(.12, pq.y) * step(pq.y, .5 + .45 * ph.y);
      fcol *= 1. + patchM * (ph.z - .45) * .5; fcol = mix(fcol, fcol.gbr * 1.2 + fcol * .5, patchM * .12 * ph.y);
      fcol *= 1. - (.3 + .5 * n1) * (1. - smoothstep(0., 3.5 + 4. * n2, wh - fm.y)) * .6;
      parge = smoothstep(0., .35, gh + (n2 - .5) * 1.6 + (fine.a - .5) * .5 - fm.y);
      fcol = mix(fcol, mix(fcol, vec3(.4, .385, .36), .72) * (.8 + .4 * n1) * (.94 + .12 * fine.a) * (.88 + .24 * fN(fm * vec2(1.9, 1.3) + fseed * 3.)), parge * .92);
      float tx = fm.x / 12. + vFR.z * 7.; vec3 sg = fH(vec2(floor(tx), fseed + 5.)); vec2 sp = vec2(fract(tx) * 12., fm.y - max(gh + 1., wh * (.38 + .3 * sg.y)));
      float sh_ = 2.6 + 2.4 * sg.z, inSign = step(1., sp.x) * step(sp.x, 11.) * step(0., sp.y) * step(sp.y, sh_) * step(sg.x, .6) * step(sp.y + 1.5, wh - fm.y + sp.y);
      float wear = clamp(.25 + .5 * n2 + .6 * (fine.r - .55), 0., 1.) * (.5 + .5 * fnear) + .3 * (1. - fnear);
      vec3 paintC = sg.y < .3 ? vec3(.5, .46, .36) : sg.y < .55 ? vec3(.03, .03, .035) : sg.y < .8 ? vec3(.2, .04, .03) : vec3(.07, .12, .2);
      fcol = mix(fcol, paintC, inSign * wear * .75);
      vec2 lt = vec2(sp.x * 1.25, sp.y / sh_ * 2.4); vec3 lh = fH(floor(lt) + sg.xy * 31.);
      float glyph = step(.3, lh.x) * step(abs(fract(lt.x) - .5), .34) * step(abs(fract(lt.y) - .5), .3) * step(abs(lt.y - 1.2), 1.) * step(1.6, sp.x) * step(sp.x, 10.4);
      fcol = mix(fcol, mix(vec3(.55, .52, .44), vec3(.5, .1, .06), step(.8, sg.z)), inSign * glyph * wear * .7);
      float pipe = step(abs(fract(fm.x / 9. + vFR.w) - .5) * 9., .055);
      vec2 vt = vec2(fm.x / 4.7 + vFR.x * 3., fm.y / vFP.w); vec3 vh = fH(floor(vt) + fseed); vec2 vq = (fract(vt) - vec2(.5, .62)) * vec2(4.7, vFP.w);
      float ventM = step(vh.x, .14) * step(abs(vq.x), .28) * step(abs(vq.y), .2) * step(1., vt.y);
      float plate = step(length(vec2((fract(fm.x / 2.7 + vFR.y) - .5) * 2.7, (fract(fm.y / vFP.w) - .93) * vFP.w)), .085) * step(.5, vt.y);
      fcol = mix(fcol, vec3(.035, .033, .03), max(pipe * .9, max(plate, ventM * (.6 + .4 * step(.5, fract(vq.y * 16.))))));
      fcol *= 1. - .3 * (1. - smoothstep(0., .3, abs(fract(fm.x / 9. + vFR.w) - .5) * 9. - .055)) * (.4 + .6 * n1) * (1. - pipe);
      isBrick *= (1. - parge) * (1. - inSign * wear * .35);
    }
    float isStone = masonry - isBrick;
    float bt = .5, mort = 0.;
    if (fnear > .002 && glass < .99) {
      bt = fine.r * 1.3333; mort = smoothstep(1.06, 1.22, bt) * (1. - .7 * fShop.w); bt = min(bt, 1.);
      vec3 bcol = fcol * (.72 + .56 * bt) * mix(vec3(.9, .97, 1.1), vec3(1.08, 1., .9), bt);
      vec3 mcol = mix(vec3(.3, .27, .22), fcol, .38) * mix(1., 1.7, smoothstep(.66, .72, n2) * step(.5, vFR.x));    // patches repointed
      fcol = mix(fcol, mix(bcol, mcol, mort), isBrick * fnear * fDet.x);
      fcol *= 1. + (fine.a - .5) * fnear * (isStone * fDet.y * (1. - .65 * parge) + fmetal * .18);
    }
    // salts bloom where water gets into brickwork
    fcol = mix(fcol, vec3(.56, .54, .5), isBrick * fTime.y * .3 * smoothstep(.6, .95, n1) * (1. - smoothstep(.25, .55, n2)));

    // Everything from here to the weather concerns glass alone, so masonry skips it.
    float typical = step(kind, .5), office = fKind.x, blind = 0., curt = 0., cover = 0., rIn = .6;
    vec4 pn = vec4(0., 0., 1., 1.); vec2 pp = ff; vec3 wr = vec3(.5), coverCol = vec3(.5), rc = vec3(.4);
    // (walls stand upright and are flat, so the frame needs no normalising; the derivatives that tell
    // which way the bays run are taken out here, so the branch below is a real one)
    vec3 fNv = vNormal, fUpv = viewMatrix[1].xyz, fTv = cross(fUpv, fNv);
    float fsx = -sign(dot(dFdx(vViewPosition), fTv) * fdx.x + dot(dFdy(vViewPosition), fTv) * fdy.x);
    if (glass > .001) {
    // the window this fragment belongs to (typical floors only): blinds, curtains, what is inside
    pn = style < .5 ? fPane[0] : style < 1.5 ? fPane[1] : style < 2.5 ? fPane[2] : fPane[3];
    vec4 pr = style < .5 ? fPair[0] : style < 1.5 ? fPair[1] : style < 2.5 ? fPair[2] : fPair[3];
    float pxo = ff.x - pn.x, widx = 0.;
    if (pr.x > 0.) { widx = clamp(floor(pxo / pr.x), 0., pr.y - 1.); pxo -= widx * pr.x; }
    pp = kind < .5 ? vec2(pxo / pn.z, (ff.y - pn.y) / pn.w) : ff;
    wr = fH(vec2(fbay * 3. + widx, flev) + fseed * vec2(.91, .53));
    float hasBlind = step(wr.x, fAlt.z);
    float bdrop = hasBlind * mix(mix(.12, .95, wr.y * wr.y * wr.y), .1 + .35 * wr.y, office);
    // offices set their blinds floor by floor
    bdrop = mix(bdrop, hasBlind * (.08 + .3 * flr.y), office * .6);
    blind = step(1. - bdrop, pp.y);
    vec3 blindCol = mix(vec3(.7, .67, .6), vec3(.5, .52, .53), step(.72, wr.z));
    blindCol *= .84 + .16 * mix(.5, .5 + .5 * sin(pp.y * pn.w * 250.), (1. - smoothstep(.003, .009, fg)) * step(wr.z, .5));
    float hasCurt = step(wr.z, fAlt.w) * (1. - office);
    float cw = .1 + .22 * room.y;
    curt = hasCurt * step(.5 - cw, abs(pp.x - .5)) * (1. - blind);
    vec3 curtCol = wr.y < .45 ? vec3(.8, .78, .72) : wr.y < .7 ? vec3(.62, .55, .42) : wr.y < .85 ? vec3(.36, .2, .17) : vec3(.3, .36, .42);
    curtCol *= .8 + .2 * step(.5, fract(pp.x * 14.));
    cover = max(blind, curt) * glass * typical * det * (.95 - .8 * fGl.x);
    coverCol = mix(curtCol, blindCol, blind);
    fcol = mix(fcol, coverCol * .5 * mix(vec3(1.), vFTint * 1.4 + .2, .5 * fGl.x * wTint), cover * .9);
    fcol *= 1. + glass * (1. - cover) * det * (wr.x - .5) * (.5 - .25 * fGl.x);

    // ---- the room behind the glass: a box the view ray is followed into, so what shows moves with
    // the eye (ceilings from the street, floors from above). By day it is a faint depth; at night it
    // is what the lamp lights.
    // Only where a pixel is under about six centimetres of wall: further off a room is a tone.
    float troffer = 0.;
    #ifdef FAC_LITE
      const float rnear = 0.;
    #else
      float rnear = det * (1. - smoothstep(.02, .04, mpp));
    #endif
    if (glass * rnear > .02 && kind < 3.5) {
      vec3 fI = normalize(-vViewPosition);
      vec3 rd = vec3(dot(fI, fTv) * fsx, dot(fI, fUpv), max(-dot(fI, fNv), .06));
      vec2 wsz = mix(fmS, vec2(pn.z, pn.w) * fmS, typical);                       // the opening, metres
      float open_ = max(office, 1. - typical);                                    // offices and shops run on past the frame
      vec3 ro = vec3(pp * wsz, 0.);
      float depth = 2.6 + 2.6 * wr.x + 6. * open_;
      float sideL = -.3 - 1.6 * room.x - 30. * open_, sideR = wsz.x + .3 + 1.6 * room.y + 30. * open_;
      float flo = -mix(0., pn.y, typical) * vFP.w - .02, cei = flo + vFP.w - .3;
      vec3 tt = vec3(rd.x > 0. ? (sideR - ro.x) / max(rd.x, 1e-4) : (sideL - ro.x) / min(rd.x, -1e-4),
                     rd.y > 0. ? (cei - ro.y) / max(rd.y, 1e-4) : (flo - ro.y) / min(rd.y, -1e-4), depth / rd.z);
      float th = min(tt.x, min(tt.y, tt.z));
      vec3 hp = ro + rd * th;
      float onBack = step(tt.z, th + 1e-4), onY = step(tt.y, th + 1e-4) * (1. - onBack), onCeil = onY * step(0., rd.y), onFloor = onY - onCeil;
      vec3 wallc = wr.z < .4 ? vec3(.6, .56, .48) : wr.z < .6 ? vec3(.46, .52, .54) : wr.z < .78 ? vec3(.58, .47, .34) : wr.z < .9 ? vec3(.38, .47, .38) : vec3(.46, .22, .17);
      wallc = mix(wallc, vec3(.55, .56, .56), office);
      rc = wallc * (.72 + .28 * onBack);
      rc = mix(rc, vec3(.78, .76, .72), onCeil); rc = mix(rc, mix(vec3(.2, .13, .08), vec3(.16, .17, .19), office), onFloor);
      vec2 bw = hp.xy - vec2(mix(sideL, 0., open_), flo);
      float doorM = onBack * step(abs(bw.x - .7 - 2. * wr.y), .43) * step(bw.y, 2.05) * step(.35, wr.x);
      rc = mix(rc, wallc * .3, doorM);
      float pic = onBack * step(abs(bw.x - 1.9 - wr.x * 1.4), .28 + .2 * wr.y) * step(abs(bw.y - 1.65), .2 + .12 * wr.x) * (1. - doorM);
      rc = mix(rc, wr.zxy * .5 + .06, pic * .85);
      // an office ceiling: rows of troffers; partitions every few metres on the back wall
      troffer = onCeil * step(.5, fract(hp.z * .6 + .25)) * step(fract(hp.x * .42 + wr.y), .72) * office;
      rc *= 1. - .25 * office * onBack * step(fract(bw.x * .31 + wr.x), .06);
      vec3 lp3 = vec3(mix(sideL, sideR, .2 + .6 * wr.x) * (1. - open_) + ro.x * open_, flo + 1.1 + 1.1 * wr.y, depth * (.3 + .4 * wr.z));
      vec3 ldv = hp - lp3;
      float homeIn = .22 + 1.9 / (1. + dot(ldv, ldv) * 1.1);
      float officeIn = onCeil * (.3 + 1.7 * troffer) + (1. - onCeil) * (.42 + .2 * wr.z) * (1. - .45 * onFloor);
      rIn = mix(.6, mix(homeIn, officeIn, office), rnear); rc = mix(vec3(.4), rc + troffer * .9, rnear);
      float dayIn = 1. / (1. + .45 * hp.z + .12 * hp.z * hp.z);
      fcol = mix(fcol, rc * dayIn * (.3 + .8 * falb.rgb / max(falb.r, max(falb.g, max(falb.b, .05)))), glass * rnear * (1. - cover) * (.62 - .22 * fGl.x) * mix(1., .55, kind > .5 && kind < 1.5 ? 1. : 0.));
    }
    }

    // weather: soot rising from the street, rain streaks, blotches; lighter with height
    float low = 1. - smoothstep(0., 2.2 + 3. * vFR.w, fc.y);
    float grime = fTime.y * (low * (.24 + .4 * n2) + .42 * n1 * n2 + .2 * (n1 - .5) + .16 * smoothstep(.55, .8, n2) * masonry); grime = clamp(grime, -.1, .55);
    fcol *= 1. - grime * (masonry + .35 * fmetal + .3 * glass);
    fcol *= mix(.86, 1.05, smoothstep(0., 9., fc.y)) * (.93 + .14 * n2);
    fcol *= mix(vec3(1.), (.8 + .26 * vFR.z) * (1. + (vFR.xyw - .5) * vec3(.07, .02, -.07)), masonry * (1. - wTint) * (1. - wAcc));
    diffuseColor.rgb *= fcol * mix(1., .85, masonry);

    // ---- who has the lights on
    vec3 fglow = vec3(0.);
    if (glass > .001) {
    float pOn = fKind.y * (.3 + .7 * clamp(fTime.x / 1.4, 0., 1.));
    float tf = 1. + floor(vFR.z * 4.);
    vec3 ten = fH(vec2(floor((flev + floor(vFR.w * 5.)) / tf), fseed + 3.));
    vec3 lamp; float lon, lavg;
    if (office > .5) {
      float tenOn = step(ten.x, pOn * .9);
      float part = mix(1., step(fract(fbay * .037 + flr.y), .35 + .5 * flr.z), step(flr.x, .3));
      lon = mix(step(room.x, .06), step(room.x, .9) * part, tenOn);
      lavg = mix(.06, .78, tenOn);
      lamp = ten.y < .4 ? vec3(.78, .9, 1.) : ten.y < .75 ? vec3(1., .93, .8) : vec3(1., .8, .56);
      lamp *= .55 + .45 * ten.z;
    } else {
      vec3 apt = fH(vec2(floor((fbay + floor(flr.x * 3.)) / 2.), flev) + fseed);
      float home = step(apt.x, pOn * 1.5);
      lon = max(home * step(room.x, .68), step(.975, room.x));
      lavg = pOn * 1.02;
      lamp = room.y < .62 ? vec3(1., .6, .28) : room.y < .86 ? vec3(1., .8, .55) : vec3(.55, .72, 1.);
      lamp *= .4 + .6 * room.z;
    }
    float inside = mix(rIn, mix(.55, .5, office), 1. - det);
    float covered = max(blind, curt) * typical;
    float through = mix(1., mix(.34, .62, blind), covered);
    fglow = lamp * lon * inside * through * mix(mix(vec3(1.), rc * 1.7, .6 * det), coverCol * 1.5, covered * .7);
    fglow = mix(lamp * lavg * mix(.3, .2, office), fglow * mix(.56, .25, office), det);
    if (kind > .5 && kind < 1.5) {                              // the street: shops, lobbies and their signs
      float open = step(shop.z, .8);
      vec3 sl = cell > 9.5 && cell < 10.5 ? vec3(1., .78, .5) : mix(vec3(1., .9, .74), vec3(.86, .93, 1.), step(.6, shop.x));
      bool res = fShop.z > .5 && (cell < 9.5 || cell > 10.5) && cell > 8.5;      // a house, not a shop
      if (!res) fglow = sl * (falb.rgb * 1.5 + .05) * (cell > 10.5 ? .2 : cell > 9.5 ? .6 : .3 + .7 * open);
    }
    fglow *= glass;
    }
    if (kind > .5 && kind < 1.5) fglow += wAcc * accent * falb.rgb * .7 * step(shop.z, .8);
  `;
  const FRAG_ROUGH = `float roughnessFactor = clamp(mix(fdat.b, .7, cover * .5) + .25 * grime * masonry + (.1 * mort - .12 * (bt - .5)) * isBrick * fnear + (fine.a - .5) * .2 * fnear * (1. - glass), .03, 1.);`;
  const FRAG_METAL = `float metalnessFactor = fmetal * .9 + glass * fGl.x * (1. - cover * .85);`;
  const FRAG_NORMAL = `
    vec3 mapN = vec3((fdat.rg * 2. - 1.) * normalScale, 0.);
    mapN.xy += (room.xy - .5) * fGl.y * glass * typical * 1.4;  // no two panes sit quite flat
    mapN.xy += (fine.gb * 2. - 1.) * fnear * (isBrick * fDet.x * 1.1 + isStone * fDet.y * .22);
    mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
    normal = perturbNormal2Arb(-vViewPosition, normal, normalize(mapN), faceDirection);
  `;
  // Window glass mirrors the sky more than its dark body colour alone would let it.
  const FRAG_SPEC = `material.specularColor = mix(material.specularColor, max(material.specularColor, vec3(.09 + .07 * wr.x)), glass * (1. - cover) * (1. - .5 * step(.5, kind) * step(kind, 1.5)));`;
  const FRAG_EMISSIVE = `totalEmissiveRadiance *= fglow * fTime.x;`;

  function compile(shader, u) {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    shader.fragmentShader = FRAG_HEAD + shader.fragmentShader
      .replace('#include <map_fragment>', FRAG_MAP)
      .replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
      .replace('#include <metalnessmap_fragment>', FRAG_METAL)
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      .replace('#include <emissivemap_fragment>', FRAG_EMISSIVE)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + FRAG_SPEC);
  }

  const lin = hex => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
  // A wall colour from the type's real palette, nudged a little per building.
  function color(type, seed = 0) {
    const sp = SPEC[type] || SPEC.prewar, R = rng((seed | 0) ^ 0x3c6ef372), p = sp.palette;
    const c = new T.Color(p[Math.floor(R() * p.length)]), hsl = {}; c.getHSL(hsl);
    c.setHSL(hsl.h + (R() - .5) * .02, Math.min(1, hsl.s * (.85 + .3 * R())), Math.min(.95, hsl.l * (.9 + .2 * R())));
    return [c.r, c.g, c.b];
  }
  const seedF = seed => rng((seed | 0) ^ 0x9e3779b9)() * 192;

  // opts: height (m) or floors; top (storeys, for a tier below the roof); tint; lit (else follows
  // K.facades.lit); weather 0..1; bay, floor (m); batched: per-building values come from the
  // 'district' (storey height, storeys, seed, top storey of the wall) and 'color' attributes, with
  // uvScale turning the mesh's uv into bays and storeys.
  function material(type, seed = 0, o = {}) {
    init();
    const name = SPEC[type] ? type : 'prewar', sp = SPEC[name];
    const bay = o.bay || sp.bay;
    const floors = o.floors || (o.height ? Math.max(1, Math.round(o.height / (o.floor || sp.floor))) : 12);
    const floor = o.height ? o.height / floors : o.floor || sp.floor;
    const m = new T.MeshStandardMaterial({ map: A.albedo, normalMap: A.data, roughness: 1, metalness: 1, emissive: 0xffffff, emissiveIntensity: 1 });
    m.normalScale.setScalar((o.normal ?? 1) * sp.normal);
    m.envMapIntensity = o.env ?? 1;
    const time = o.lit != null || o.weather != null ? new T.Vector4(o.lit ?? timeOfDay.value, o.weather ?? 1, 0, 0) : shared.time;
    const u = {
      fScale: { value: new T.Vector2(...(o.uvScale || [1 / bay, 1 / floor])) },
      fGrid: { value: new T.Vector4(COLS, ROWS, sp.row, A.N / A.M) },
      fKind: { value: new T.Vector4(sp.office, sp.lit, sp.band, sp.rhythm) },
      fAlt: { value: new T.Vector4(sp.alt[0], sp.alt[1], sp.blind, sp.curtain) },
      fGl: { value: new T.Vector4(sp.metal, sp.tilt, sp.shop[0], sp.shop[1]) },
      fTime: { value: time },
      fShop: { value: new T.Vector4(sp.mix[0], sp.mix[1], name === 'brownstone' ? 1 : 0, sp.tight || 0) },
      fDet: { value: new T.Vector4(sp.fine[0], sp.fine[1], bay, sp.fine[2]) },
      fFine: { value: A.detail }, fNoise: { value: A.noise },
      fPane: { value: PANE[name].map(p => new T.Vector4(...p)) },
      fPair: { value: PAIR[name].map(p => new T.Vector4(p[0], p[1], 0, 0)) },
    };
    if (o.lite) m.defines = { ...m.defines, FAC_LITE: 1 };      // for copies only ever seen from afar
    if (o.batched) m.defines = { ...m.defines, FAC_BATCH: 1 };
    else {
      u.fP = { value: new T.Vector4(o.blank ? 0 : floors, o.top ?? floors, seedF(seed), floor) };
      u.fTint = { value: new T.Color().fromArray(o.tint ? lin(o.tint) : color(name, seed)) };
    }
    m.extensions = { derivatives: true, shaderTextureLOD: true };
    m.onBeforeCompile = shader => compile(shader, u);
    m.customProgramCacheKey = () => 'nyc-facade-2' + (o.batched ? 'b' : 'u');
    m.userData.facade = { type: name, bay, floor, floors, uniforms: u };
    return m;
  }
  const shared = { time: new T.Vector4(1, 1, 0, 0) };
  // Time of day for every facade without its own: 0 noon, about .9 dusk, 1.7 deep night.
  function lit(v) { if (v != null) { timeOfDay.value = v; shared.time.x = v; } return timeOfDay.value; }

  // ---------------------------------------------------------------- which type is this building
  // b: { h (m), year (0 unknown), area (m2 footprint), borough ('MN' 'BK' 'QN' 'BX' 'SI'), landmark, seed }
  function classify(b) {
    const h = b.h ?? b.height ?? 12, y = b.year > 0 ? b.year : 0, a = b.area ?? 400;
    const mn = !b.borough || /^(mn|1|manhattan)$/i.test(String(b.borough)), lm = !!b.landmark;
    const R = rng(((b.seed ?? b.pid ?? Math.round(h * 31 + a * 7)) | 0) ^ 0x7f4a7c15), r = R();
    const pick = (...l) => { let t = 0; for (let i = 0; i < l.length; i += 2) { t += l[i + 1]; if (r < t) return l[i]; } return l[l.length - 2]; };
    const small = a < 320, slim = a < 900;
    if (!y) {
      if (lm) return h > 60 ? pick('deco', .6, 'prewar', .4) : h > 24 ? 'prewar' : pick('brownstone', .6, 'castiron', mn ? .25 : 0, 'prewar', 1);
      if (h > 150) return pick('glass', .45, 'curtain', .3, 'deco', .25);
      if (h > 60) return pick('curtain', .32, 'deco', .28, 'glass', .2, 'whitebrick', .1, 'prewar', .1);
      if (h > 24) return pick('prewar', .55, 'whitebrick', .22, 'curtain', .13, 'deco', .1);
      return small ? pick('brownstone', .55, 'prewar', .45) : pick('prewar', .6, 'brownstone', .2, 'whitebrick', .2);
    }
    if (y < 1900) {
      const iron = mn && y >= 1850 && y <= 1895 && h >= 14 && h <= 38 && a >= 180 && a <= 1500;
      if (iron) return pick('castiron', lm ? .7 : .34, 'prewar', .4, 'brownstone', 1);
      if (h <= 24 && slim) return pick('brownstone', small ? .85 : .6, 'prewar', 1);
      return 'prewar';
    }
    if (y < 1916) return h <= 24 && small ? pick('brownstone', .6, 'prewar', .4) : h > 70 ? pick('prewar', .7, 'deco', .3) : 'prewar';
    if (y < 1946) {
      if (h >= 55) return pick('deco', lm ? .92 : .78, 'prewar', 1);
      if (h >= 24) return pick('prewar', .72, 'deco', .28);
      return small ? pick('prewar', .6, 'brownstone', .4) : 'prewar';
    }
    if (y < 1976) {
      if (h >= 45) return a > 1100 || !mn ? pick('curtain', mn ? .62 : .3, 'whitebrick', mn ? .28 : .6, 'deco', .1) : pick('whitebrick', .55, 'curtain', .4, 'prewar', .05);
      if (h >= 18) return pick('whitebrick', .58, 'prewar', .27, 'curtain', .15);
      return pick('prewar', .55, 'whitebrick', .27, 'brownstone', .18);
    }
    if (y < 2000) {
      if (h >= 45) return pick('curtain', .5, 'glass', .28, 'whitebrick', .22);
      return pick('prewar', .42, 'whitebrick', .33, 'curtain', .25);
    }
    if (h >= 45) return pick('glass', mn ? .7 : .58, 'curtain', .2, 'prewar', .06, 'whitebrick', 1);
    return pick('glass', .36, 'prewar', .32, 'curtain', .16, 'whitebrick', .16);
  }

  // Roughly which borough a point is in, from the rivers: enough to tell Manhattan from the rest.
  function borough(lat, lon) {
    if (lat < 40.65 && lon < -74.04) return 'SI';
    const hudson = -74.022 + (lat - 40.70) * .62, east = lat < 40.71 ? -73.995 + (lat - 40.70) * 1.6 : -73.979 + (lat - 40.71) * .52;
    if (lon < hudson) return 'NJ';
    if (lon < east && lat > 40.698) return lat > 40.88 ? 'BX' : 'MN';
    if (lat > 40.80 && lon > -73.935 + (lat - 40.80) * .1) return 'BX';
    return lat > 40.70 + (lon + 73.96) * .45 && lon > -73.94 ? 'QN' : 'BK';
  }

  // Four walls and a roof for a box, mapped in metres and fitted to whole bays, so a facade never
  // ends on half a window. Group 0: walls, group 1: roof. o: { y0, bay }
  function box(w, h, d, type, o = {}) {
    const bay = o.bay || (SPEC[type] || SPEC.prewar).bay, y0 = o.y0 || 0, y1 = y0 + h, hw = w / 2, hd = d / 2;
    const p = [], n = [], uv = [], ix = [];
    const sides = [[-hw, hd, hw, hd, 0, 1], [hw, hd, hw, -hd, 1, 0], [hw, -hd, -hw, -hd, 0, -1], [-hw, -hd, -hw, hd, -1, 0]];
    sides.forEach(([ax, az, bx, bz, nx, nz], k) => {
      const len = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(len / bay)), u0 = k * 41 * bay, u1 = u0 + bays * bay, o4 = p.length / 3;
      p.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az);
      for (let i = 0; i < 4; i++) n.push(nx, 0, nz);
      uv.push(u0, y0, u1, y0, u1, y1, u0, y1); ix.push(o4, o4 + 1, o4 + 2, o4, o4 + 2, o4 + 3);
    });
    const o4 = p.length / 3;
    p.push(-hw, y1, hd, hw, y1, hd, hw, y1, -hd, -hw, y1, -hd); for (let i = 0; i < 4; i++) n.push(0, 1, 0);
    uv.push(0, 0, w / 20, 0, w / 20, d / 20, 0, d / 20); ix.push(o4, o4 + 1, o4 + 2, o4, o4 + 2, o4 + 3);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); g.addGroup(0, 24, 0); g.addGroup(24, 6, 1);
    return g;
  }

  // A 64 x 64 table of random bytes, read between its texels: the shaders' smooth noise in one lookup.
  function noise() {
    const n = 64, d = new Uint8Array(n * n * 4), R = rng(977);
    for (let i = 0; i < d.length; i++) d[i] = Math.floor(R() * 256);
    const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  }

  // ---------------------------------------------------------------- weather for plain materials
  // Cornices, sills, shop frames, fire escapes and the like are flat-coloured parts. This gives any
  // standard material the same fine grain as the walls, soot on what faces up or down, streaks down
  // what stands, and rust on dark iron (o.rust). Fragment only and in world space, so merged and
  // instanced parts keep working. Returns the material.
  function weather(m, o = {}) {
    if (!m || !m.isMeshStandardMaterial || m.userData.weathered) return m;
    init(); m.userData.weathered = true;
    const u = { nycFine: { value: A.detail }, nycNoise: { value: A.noise }, nycWx: { value: new T.Vector4(o.grain ?? .3, o.dirt ?? 1, o.rust ?? 0, o.scale ?? 1) } }, prev = m.onBeforeCompile, key = m.customProgramCacheKey;
    const f = shader => {
      Object.assign(shader.uniforms, u);
      shader.fragmentShader = 'uniform sampler2D nycFine, nycNoise; uniform vec4 nycWx;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 wP = cameraPosition - vViewPosition * mat3(viewMatrix), wN = normalize(vNormal) * mat3(viewMatrix);
          vec2 wU = (abs(wN.y) > .6 ? wP.xz : abs(wN.x) > abs(wN.z) ? wP.zy : wP.xy) * nycWx.w;
          float wD = length(vViewPosition), wF = 1. - smoothstep(25., 70., wD);
          // one lookup for the grain; streaks and blotches are a few sines
          float wG = .5; if (wF > .002) wG = texture2DGradEXT(nycFine, wU * .55, dFdx(wU) * .55, dFdy(wU) * .55).a;
          // streaks and blotches from the noise table (no mips: they flatten out with distance instead)
          vec4 wA = texture2DLodEXT(nycNoise, wU * vec2(.047, .0021) + .31, 0.), wC = texture2DLodEXT(nycNoise, wU * vec2(.0059, .0047) + .77, 0.);
          float wFar = 1. - smoothstep(90., 220., wD);
          float wS = .5 + ((wA.r + wA.g * .5 - .75) * .62 + (wG - .5) * .25) * wFar, wB = .5 + (wC.b - .5) * .9 * wFar;
          float wTop = smoothstep(.5, .9, wN.y), wUnder = smoothstep(.5, .9, -wN.y);
          float wDirt = clamp((wS - .44) * 2.4, 0., 1.) * (1. - wTop) * .3 + wTop * (.1 + .3 * wB) + wUnder * .28 + (wB - .5) * .3;
          diffuseColor.rgb *= (1. + (wG - .5) * nycWx.x * wF) * (1. - clamp(wDirt * nycWx.y, -.12, .55));
          float wDark = 1. - smoothstep(.02, .09, dot(diffuseColor.rgb, vec3(.3, .5, .2)));
          float wRust = smoothstep(.5, .66, wB + (wG - .5) * .5 * wF) * nycWx.z * wDark;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .062, .024) * (.6 + .8 * wG), wRust * .8);
        }`);
    };
    f.batchSafe = true; f.prev = prev;
    m.onBeforeCompile = (shader, r) => { if (prev) prev(shader, r); f(shader); };
    m.onBeforeCompile.batchSafe = true; m.onBeforeCompile.prev = prev;
    m.extensions = { ...(m.extensions || {}), derivatives: true, shaderTextureLOD: true };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + 'wx';
    return m;
  }

  K.facades = { weather, types: TYPES, material, classify, color, spec: t => ({ bay: (SPEC[t] || SPEC.prewar).bay, floor: (SPEC[t] || SPEC.prewar).floor }), box, borough, lit, init, steps, info, atlas: () => init() };
})();
