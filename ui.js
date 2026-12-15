// Shared by the front page and the map: the featured scene, film badges and the leaded green glass.
window.UI = (() => {
  const F = window.FILMS || {};

  // ---------- featured event
  // The front page leads with this event. Until its scene builder is registered the cover shows FALLBACK instead.
  const FEATURED = 'incursion', FALLBACK = 'sanctumToday';
  const hasScene = k => !!(window.SC && Object.prototype.hasOwnProperty.call(window.SC, k) && window.SC[k] && window.SC[k].build);
  const featuredScene = () => hasScene(FEATURED) ? FEATURED : FALLBACK;

  // ---------- film badges
  // A plate per film: series line, title line and year, coloured after the film. Drawn in type only.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function badge(e, cls = '') {
    const f = F[e.film] || { t: e.film, c: '#1c2b22', k: '#e6f3ea' };
    return `<span class="film ${cls}" style="--c:${f.c};--k:${f.k}" role="img" aria-label="${esc(e.film)}, ${esc(e.rel)}">` +
      `<span class="film-t">${f.s ? `<small>${esc(f.s)}</small>` : ''}<b>${esc(f.t)}</b></span><span class="film-y">${esc(e.rel)}</span></span>`;
  }

  // ---------- stained glass
  const G = ['#04200f', '#06301a', '#094626', '#0d5f33', '#147c44', '#1fa057', '#48cc7e', '#96efb2'];
  const GOLD = ['#b9a63f', '#e3d474', '#86a637'];
  const LEAD = '#020604';
  function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  const n = v => +v.toFixed(1);
  // Panes are collected by colour, so a whole window is a handful of paths.
  function sheet(seed) {
    const r = rng(seed), by = new Map();
    return {
      r,
      add(d, c) { if (!by.has(c)) by.set(c, []); by.get(c).push(d); },
      tone(lo, hi, gold = .05) { return r() < gold ? GOLD[r() * GOLD.length | 0] : G[lo + Math.floor(r() * (hi - lo + 1))]; },
      out(lead = 2.4) { return `<g stroke="${LEAD}" stroke-width="${lead}" stroke-linejoin="round">${[...by].map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')}</g>`; },
    };
  }
  // Diamond quarries. tone(x, y) may return null to leave a pane out.
  function lattice(sh, x0, y0, x1, y1, cw, ch, tone) {
    for (let j = 0, y = y0; y <= y1 + ch / 2; j++, y = y0 + j * ch / 2)
      for (let x = x0 + (j % 2 ? cw / 2 : 0); x <= x1 + cw / 2; x += cw) {
        const c = tone(x, y); if (!c) continue;
        sh.add(`M${n(x)},${n(y - ch / 2)}L${n(x + cw / 2)},${n(y)}L${n(x)},${n(y + ch / 2)}L${n(x - cw / 2)},${n(y)}Z`, c);
      }
  }
  const sector = (cx, cy, r0, r1, a0, a1) => {
    const p = (r, a) => `${n(cx + r * Math.sin(a))},${n(cy - r * Math.cos(a))}`, big = a1 - a0 > Math.PI ? 1 : 0;
    return r0 < .5 ? `M${n(cx)},${n(cy)}L${p(r1, a0)}A${n(r1)},${n(r1)} 0 ${big} 1 ${p(r1, a1)}Z`
      : `M${p(r0, a0)}L${p(r1, a0)}A${n(r1)},${n(r1)} 0 ${big} 1 ${p(r1, a1)}L${p(r0, a1)}A${n(r0)},${n(r0)} 0 ${big} 0 ${p(r0, a0)}Z`;
  };
  // A disc of ringed panes. tone(ring, segment, angle) picks each pane's glass.
  function disc(sh, cx, cy, R, rings, tone) {
    let r0 = 0;
    rings.forEach(([k, segs, twist = 0], i) => {
      const r1 = R * k;
      for (let s = 0; s < segs; s++) {
        const a0 = (s + twist) / segs * 2 * Math.PI, a1 = (s + 1 + twist) / segs * 2 * Math.PI;
        sh.add(segs === 1 ? `M${n(cx - r1)},${n(cy)}A${n(r1)},${n(r1)} 0 1 1 ${n(cx + r1)},${n(cy)}A${n(r1)},${n(r1)} 0 1 1 ${n(cx - r1)},${n(cy)}Z` : sector(cx, cy, r0, r1, a0, a1), tone(i, s, (a0 + a1) / 2));
      }
      r0 = r1;
    });
  }
  // Marks for the outer ring of a rose: plain strokes, invented for this window.
  const MARKS = ['M-4,-6L4,6M4,-6L-4,6', 'M0,-7L0,7M-4,-3L4,-3', 'M-5,5L0,-6L5,5Z', 'M0,-6A6,6 0 1 0 0,6A4,4 0 1 1 0,-6', 'M-5,-6L0,0L5,-6M0,0L0,7', 'M0,-7L5,0L0,7L-5,0Z', 'M-5,0A5,5 0 1 0 5,0A5,5 0 1 0 -5,0M0,-5L0,5', 'M-4,-6L-4,6M4,-6L4,6M-4,0L4,0'];
  function rose(sh, x, y, R) {
    const r = sh.r;
    disc(sh, x, y, R * .84, [[.2, 1], [.48, 8], [.74, 16, .5], [1, 32]], (i, s) =>
      i === 0 ? GOLD[1] : i === 1 ? (s % 2 ? G[6] : G[7]) : i === 2 ? (s % 2 ? G[4] : GOLD[s % 4 ? 0 : 2]) : G[3 + (s * 7 + (r() * 2 | 0)) % 3]);
    let marks = '';
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) / 16 * 360;
      marks += `<path transform="translate(${n(x)},${n(y)}) rotate(${n(a)}) translate(0,${n(-R * .92)}) scale(${n(R / 150)})" d="${MARKS[(i * 5 + 3) % MARKS.length]}"/>`;
    }
    return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(R * .92)}" fill="none" stroke="${LEAD}" stroke-width="${n(R * .16)}"/>` +
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(R)}" fill="none" stroke="${G[5]}" stroke-width="1.2"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(R * .84)}" fill="none" stroke="${G[5]}" stroke-width="1.2"/>` +
      `<g fill="none" stroke="${G[7]}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${marks}</g>`;
  }
  // Mottle and light, shared by every window.
  let uid = 0;
  function wrap(W, H, body, light, fit = 'none') {
    const id = 'gl' + (++uid);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(W)} ${n(H)}" preserveAspectRatio="${fit}" width="100%" height="100%" focusable="false">` +
      `<defs><filter id="${id}m" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".03 .045" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.1 0 0 0 -.3"/></filter>` +
      `<radialGradient id="${id}l" cx="${light[0]}" cy="${light[1]}" r="${light[2]}"><stop offset="0" stop-color="#eaffd9" stop-opacity=".5"/><stop offset=".45" stop-color="#7dffa9" stop-opacity=".13"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>` +
      body.replace(/%ID%/g, id) +
      `</svg>`;
  }
  const finish = (W, H) => `<rect width="${n(W)}" height="${n(H)}" filter="url(#%ID%m)" opacity=".2" style="mix-blend-mode:overlay"/><rect width="${n(W)}" height="${n(H)}" fill="url(#%ID%l)" style="mix-blend-mode:hard-light"/>`;

  // A whole window of quarries, with an optional rose: { x, y, r } in px.
  function windowGlass(W, H, o = {}) {
    const sh = sheet(o.seed || 616), cw = o.cell || (W < 700 ? 34 : 44), ch = cw * 1.55, R = o.rose;
    lattice(sh, 0, 0, W, H, cw, ch, () => sh.tone(1, 5, .06));
    let body = `<rect width="${n(W)}" height="${n(H)}" fill="${LEAD}"/>` + sh.out();
    if (R) { const top = sheet(61), ring = rose(top, R.x, R.y, R.r); body += `<circle cx="${n(R.x)}" cy="${n(R.y)}" r="${n(R.r)}" fill="${LEAD}"/>` + top.out() + ring; }
    body += finish(W, H);
    return wrap(W, H, body, o.light || ['50%', '0%', '95%']);
  }
  // The head of a pointed window: glass in the two spandrels above the arch, clear below it.
  function archGlass(W, H) {
    const rise = Math.min(H * .22, W * .075), d = Math.hypot(W / 2, rise), rr = n(d * 1.35);
    const arc = `M0,${n(rise)}A${rr},${rr} 0 0 1 ${n(W / 2)},0A${rr},${rr} 0 0 1 ${n(W)},${n(rise)}`;
    const sh = sheet(43), cw = W < 700 ? 22 : 30;
    lattice(sh, 0, 0, W, rise, cw, cw * 1.55, () => sh.tone(2, 6, .1));
    const id = 'ar' + (++uid);
    const body = `<defs><clipPath id="${id}"><path d="${arc}L${n(W)},0L0,0Z"/></clipPath></defs>` +
      `<g clip-path="url(#${id})"><rect width="${n(W)}" height="${n(rise)}" fill="${LEAD}"/>${sh.out(2)}${finish(W, rise)}</g>` +
      `<path d="${arc}" fill="none" stroke="${LEAD}" stroke-width="9"/><path d="${arc}" fill="none" stroke="${G[5]}" stroke-width="1.2" transform="translate(0,5)" opacity=".8"/>`;
    return wrap(W, H, body, ['50%', '0%', '80%']);
  }
  // Lower Manhattan at night under two other Earths, as a leaded window. Stands in where an event has no scene yet.
  function incursionGlass(w, h) {
    const H = 450, W = Math.max(260, Math.round(H * w / h)), sky = sheet(2026), r = sky.r, m = Math.min(W, H);
    lattice(sky, 0, 0, W, H, 40, 62, (x, y) => G[Math.min(3, (y > H * .7 ? 1 : 0) + (r() * 2.4 | 0))]);
    // Each Earth is mostly in shadow, with a thin lit limb.
    const orbs = sheet(7);
    [[W * .2, H * .38, m * .15, 3.9], [W * .775, H * .29, m * .135, 2.2]].forEach(([x, y, R, lit], k) => disc(orbs, x, y, R, [[.4, 5], [.72, 9, .5], [1, 16]], (i, s, a) => {
      const face = Math.cos(a - lit);
      return i === 2 && face > .55 ? (k ? ['#d0763a', '#e9a85c'][s % 2] : [G[6], G[7]][s % 2]) : face > .2 ? G[3 + (s + i) % 2] : G[1 + (s + i) % 3];
    }));
    // The skyline: dark towers with lit windows, One World Trade Center in the middle.
    const town = sheet(11), cx = W / 2; let win = '';
    for (let x = -6; x < W;) {
      const wd = 22 + r() * 30, mid = 1 - Math.min(1, Math.abs(x + wd / 2 - cx) / Math.max(cx, 200)), ht = 46 + r() * 60 + mid * mid * 150 * (.4 + r() * .6);
      if (Math.abs(x + wd / 2 - cx) > 30) {
        town.add(`M${n(x)},${H}L${n(x)},${n(H - ht)}L${n(x + wd)},${n(H - ht)}L${n(x + wd)},${H}Z`, G[r() * 2 | 0]);
        for (let wy = H - ht + 8; wy < H - 6; wy += 9) for (let wx = x + 5; wx < x + wd - 5; wx += 6)
          if (r() < .36) win += `<rect x="${n(wx)}" y="${n(wy)}" width="3" height="5" fill="${r() < .75 ? GOLD[1] : G[7]}"/>`;
      }
      x += wd;
    }
    const t = 150, b = H, p = (dx, y) => `${n(cx + dx)},${y}`;
    town.add(`M${p(-20, b)}L${p(-12, t)}L${p(0, t + 150)}Z`, G[5]); town.add(`M${p(-12, t)}L${p(12, t)}L${p(0, t + 150)}Z`, G[7]);
    town.add(`M${p(20, b)}L${p(12, t)}L${p(0, t + 150)}Z`, G[5]); town.add(`M${p(-20, b)}L${p(0, t + 150)}L${p(20, b)}Z`, G[6]);
    const body = `<rect width="${W}" height="${H}" fill="${LEAD}"/>` + sky.out(2.2) + orbs.out(2.2) + town.out(2.2) + win +
      `<path d="M${p(0, t)}L${p(0, 86)}" stroke="${G[7]}" stroke-width="3" stroke-linecap="round"/>` + finish(W, H);
    return wrap(W, H, body, ['50%', '104%', '78%'], 'xMidYMid slice');
  }

  // Elements marked data-glass draw themselves and redraw when their box changes.
  function draw(el) {
    const kind = el.dataset.glass, r = el.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H || (el._w === W && el._h === H)) return;
    el._w = W; el._h = H;
    el.innerHTML = kind === 'incursion' ? incursionGlass(W, H) : kind === 'arch' ? archGlass(W, H) : windowGlass(W, H, { rose: el.rose ? el.rose(W, H) : null, seed: +el.dataset.seed || 616, cell: +el.dataset.cell || 0 });
  }
  function glass(root = document) {
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => draw(e.target)));
    root.querySelectorAll('[data-glass]').forEach(el => { draw(el); if (ro) ro.observe(el); });
  }

  return { FEATURED, FALLBACK, hasScene, featuredScene, badge, glass, draw };
})();
