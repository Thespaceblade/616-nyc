// Shared by the front page and the map: the featured scene, film badges and the leaded green glass.
window.UI = (() => {
  const F = window.FILMS || {};

  // ---------- featured event
  // The front page leads with this event. Until its scene builder is registered the cover shows FALLBACK instead.
  const FEATURED = 'incursion', FALLBACK = 'sanctumToday';
  const hasScene = k => !!(window.SC && Object.prototype.hasOwnProperty.call(window.SC, k) && window.SC[k] && window.SC[k].build);
  const featuredScene = () => hasScene(FEATURED) ? FEATURED : FALLBACK;

  // ---------- film badges
  // Each badge is set after its film's own title treatment: open-licence lettering (assets/fonts/LICENSES.md) with the metal,
  // glow and grit drawn as SVG gradients and filters. No copied artwork. FILMS (data.js) names the look; LOOKS draws it.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r1 = v => +(+v).toFixed(2);
  // family, weight, cap height per unit of font size (measured), Google Fonts axis spec. Anton and Roboto Condensed come with the page.
  const FONT = {
    anton: ['Anton', 400, .86], roboto: ['Roboto Condensed', 700, .71],
    archivo: ['Archivo', 900, .69, 'wdth,wght@125,900'], bangers: ['Bangers', 400, .74], caveat: ['Caveat', 600, .72, 'wght@600'],
    cinzel: ['Cinzel', 700, .70, 'wght@700'], jost: ['Jost', 500, .70, 'wght@400;500'], jostl: ['Jost', 400, .70],
    krona: ['Krona One', 400, .76], league: ['League Gothic', 400, .74], michroma: ['Michroma', 400, .75],
    saira: ['Saira Condensed', 900, .69, 'wght@700;900'], sairab: ['Saira Condensed', 700, .69], teko: ['Teko', 600, .64, 'wght@600'],
    unb: ['Unbounded', 900, .75, 'wght@900'],
  };
  const PAGE_FONTS = new Set(['Anton', 'Roboto Condensed']);
  const NEED = {};
  let fid = 0;
  // A small SVG canvas with its own gradient and filter ids.
  function art(w, h) {
    const id = 'fb' + (++fid), u = k => `url(#${id}${k})`;
    let defs = '', body = '';
    const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
    return {
      w, h,
      lin(k, s, x2 = 0, y2 = 1) { defs += `<linearGradient id="${id}${k}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`; return u(k); },
      rad(k, s, cx = .5, cy = .5, r = .5) { defs += `<radialGradient id="${id}${k}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`; return u(k); },
      fx(k, inner) { defs += `<filter id="${id}${k}" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">${inner}</filter>`; return u(k); },
      glow(k, c, sd, o = 1) { return this.fx(k, `<feGaussianBlur in="SourceAlpha" stdDeviation="${sd}" result="b"/><feFlood flood-color="${c}" flood-opacity="${o}"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>`); },
      // Speckled wear: noise knocks small holes out of whatever it is applied to.
      grit(k, f = .9, cut = 5.8) { return this.fx(k, `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 ${cut}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/>`); },
      plate(fill) { body += `<rect width="${w}" height="${h}" fill="${fill}"/>`; return this; },
      add(s) { body += s; return this; },
      t(str, o) { body += txt(str, o); return this; },
      out() { return `<svg class="film-art" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${defs && `<defs>${defs}</defs>`}${body}</svg>`; },
    };
  }
  // One line of lettering. cap = cap height in px; w = the width it is set to (sp: by spacing only); y = baseline.
  function txt(str, o) {
    const [fam, wt, cap] = FONT[o.f];
    const need = NEED[fam] || (NEED[fam] = new Set());
    for (const ch of str) need.add(ch);
    const a = [`font-family="'${fam}',sans-serif"`, `font-weight="${wt}"`, `font-size="${r1(o.size || o.cap / cap)}"`, `fill="${o.fill || '#fff'}"`];
    if (o.w) a.push(`textLength="${r1(o.w)}"`, `lengthAdjust="${o.sp ? 'spacing' : 'spacingAndGlyphs'}"`);
    if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
    if (o.stroke) a.push(`stroke="${o.stroke}"`, `stroke-width="${o.sw || 1}"`, 'stroke-linejoin="round"', 'paint-order="stroke"');
    if (o.filter) a.push(`filter="${o.filter}"`);
    if (o.op) a.push(`opacity="${o.op}"`);
    const tr = `translate(${r1(o.x || 0)},${r1(o.y)})` + (o.skew ? ` skewX(${o.skew})` : '') + (o.rot ? ` rotate(${o.rot})` : '');
    return `<text transform="${tr}" ${a.join(' ')}>${esc(str)}</text>`;
  }
  const poly = (pts, fill, extra = '') => `<path d="M${pts.map(p => p.map(r1).join(',')).join('L')}Z" fill="${fill}"${extra}/>`;
  const star = (cx, cy, r, fill) => poly([...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .4 : r; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }), fill);

  // Finishes, top to bottom.
  const MCHROME = [[0, '#ffffff'], [.42, '#c9d0d8'], [.5, '#626b75'], [.6, '#9aa4ae'], [1, '#f3f6f8']];
  const MGOLD = [[0, '#fff2c0'], [.4, '#f3c55a'], [.52, '#94600f'], [.64, '#d99c2c'], [1, '#ffe39a']];
  const AV = {
    silver: { plate: [[0, '#1d3049'], [1, '#09111c']], fill: MCHROME, stroke: '#070b12' },
    ultron: { plate: [[0, '#2c3037'], [1, '#0c0d10']], fill: [[0, '#e2564b'], [.45, '#9a1c1f'], [.56, '#560a0d'], [1, '#a8282b']], stroke: '#dfe3e8' },
    gold: { plate: [[0, '#2c1338'], [.6, '#1a0a1f'], [1, '#3b1806']], fill: MGOLD, stroke: '#2a1500' },
    endgame: { plate: [[0, '#2b1b6b'], [1, '#0b0825']], fill: [[0, '#dcd6ff'], [.45, '#7c6df2'], [.56, '#36269a'], [1, '#8d7dff']], stroke: '#f0a14a' },
    doom: { plate: [[0, '#0d2e1b'], [1, '#030c07']], fill: [[0, '#eafff0'], [.42, '#a2c6af'], [.5, '#38553f'], [.6, '#6f9a80'], [1, '#d3f4dd']], stroke: '#04110a' },
  };
  // The ringed A with its arrow, then VENGERS. Drawn freehand from type and circles. Returns the right edge.
  function avMark(b, x, y, ch, fill, stroke, aOnly) {
    const ax = x + ch * .78, cy = y - ch * .48, R = ch * .74, sw = ch * .12, ay = y - ch * .3;
    b.add(`<circle cx="${r1(ax + ch * .04)}" cy="${r1(cy)}" r="${r1(R)}" fill="none" stroke="${stroke}" stroke-width="${r1(sw + ch * .09)}"/>`)
      .add(`<circle cx="${r1(ax + ch * .04)}" cy="${r1(cy)}" r="${r1(R)}" fill="none" stroke="${fill}" stroke-width="${r1(sw)}"/>`)
      .add(poly([[ax - ch * .1, ay - ch * .05], [ax + ch * .62, ay - ch * .05], [ax + ch * .62, ay - ch * .2], [ax + ch * .98, ay], [ax + ch * .62, ay + ch * .2], [ax + ch * .62, ay + ch * .05], [ax - ch * .1, ay + ch * .05]], fill, ` stroke="${stroke}" stroke-width="${r1(ch * .05)}" stroke-linejoin="round"`))
      .t('A', { f: 'saira', cap: ch * 1.34, x: ax, y: y + ch * .2, anchor: 'middle', skew: -12, fill, stroke, sw: ch * .09 });
    if (aOnly) return ax + ch;
    b.t('VENGERS', { f: 'saira', cap: ch, x: ax + ch * .55, y, w: ch * 4.6, skew: -12, fill, stroke, sw: ch * .09 });
    return ax + ch * 5.15;
  }

  const LOOKS = {
    cap(f, sm) {
      const b = art(sm ? 116 : 156, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#0c1322'], [.6, '#141a2a'], [1, '#3a190c']])).add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#ff7a2a', .28], [1, '#ff7a2a', 0]], .5, 1.05, .6)}"/>`);
      const fill = b.lin('m', [[0, '#ffffff'], [.46, '#cfd5dc'], [.54, '#4f5863'], [.66, '#9aa4ae'], [1, '#eef1f4']]);
      if (sm) return b.t('CAPTAIN AMERICA', { f: 'sairab', cap: 9.5, x: 58, y: 15.8, w: 106, sp: 1, anchor: 'middle', fill, stroke: '#04060b', sw: 1 }).out();
      return b.t('CAPTAIN AMERICA', { f: 'sairab', cap: 13, x: 78, y: 21, w: 142, sp: 1, anchor: 'middle', fill, stroke: '#04060b', sw: 1.2 })
        .t('THE FIRST AVENGER', { f: 'roboto', cap: 4.2, x: 78, y: 31, w: 116, sp: 1, anchor: 'middle', fill: '#cdd3db' }).out();
    },
    ironman(f, sm) {
      const b = art(sm ? 84 : 130, sm ? 22 : 40), s = sm ? .62 : 1;
      b.plate(b.lin('p', [[0, '#1d130b'], [1, '#070504']])).add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#7a3a0c', .5], [1, '#7a3a0c', 0]], .5, .9, .6)}"/>`);
      const gold = b.lin('g', [[0, '#fff1b8'], [.35, '#f0b941'], [.55, '#8a5410'], [.75, '#e8ac3a'], [1, '#ffe08a']]);
      const o = { f: 'teko', cap: 20 * s, x: b.w / 2, y: sm ? 17.8 : 31, w: sm ? 74 : 116, anchor: 'middle' };
      return b.t('IRON MAN 2', { ...o, fill: '#000', stroke: '#000', sw: sm ? 1.6 : 3.4 })
        .t('IRON MAN 2', { ...o, fill: sm ? b.lin('d', [[0, '#a8742a'], [.5, '#5a3a12'], [1, '#2a1a08']]) : b.lin('d', [[0, '#3a2610'], [1, '#120b05']]), stroke: gold, sw: sm ? 1.25 : 1.7 })
        .t('IRON MAN 2', { ...o, fill: 'none', stroke: '#fff4c8', sw: .35 * s, op: .7 }).out();
    },
    hulk(f, sm) {
      const b = art(sm ? 76 : 136, sm ? 22 : 40);
      b.plate('#060707').add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#8a8660', .6], [1, '#8a8660', 0]], .5, .6, .55)}"/>`);
      const fill = b.lin('m', [[0, '#2f332c'], [.32, '#cfd3c2'], [.48, '#f7f3da'], [.6, '#7c876a'], [1, '#232820']]);
      if (sm) return b.t('HULK', { f: 'archivo', cap: 13.5, x: 38, y: 17.8, w: 70, anchor: 'middle', fill, stroke: '#000', sw: .9 }).out();
      return b.t('HULK', { f: 'archivo', cap: 23, x: 68, y: 32.5, w: 124, anchor: 'middle', fill, stroke: '#000', sw: 1.2, filter: b.grit('g', .8) })
        .add(`<rect x="8" y="17" width="120" height="6.6" fill="#050605" opacity=".78"/>`)
        .t('THE INCREDIBLE', { f: 'roboto', cap: 4.4, x: 68, y: 22.5, w: 106, sp: 1, anchor: 'middle', fill: '#f4f4ee' }).out();
    },
    avengers(f, sm) {
      const fin = AV[f.finish] || AV.silver, sub = f.sub && f.sub.toUpperCase();
      const W = sub ? (sm ? { AGE: 102, INF: 104, END: 88, DOO: 100 }[sub.slice(0, 3)] : 124) : (sm ? 70 : 118);
      const b = art(W, sm ? 22 : 40);
      b.plate(b.lin('p', fin.plate));
      const fill = b.lin('m', fin.fill);
      if (!sub) { avMark(b, sm ? 3 : 6, sm ? 16.3 : 28.5, sm ? 10.5 : 17.5, fill, fin.stroke); return b.out(); }
      let x0, x1, y, cap;
      if (sm) { x0 = 25; x1 = W - 4; y = 15.6; cap = { gold: 6.6, doom: 6.2, endgame: 7.2 }[f.finish] || 8; avMark(b, 2, 16.6, 9.6, fill, fin.stroke, true); }
      else { const e = avMark(b, (W - 76) / 2, 19.5, 13.2, fill, fin.stroke); x0 = (W - 76) / 2 + 4; x1 = e; y = 35.5; cap = 6.6; }
      const mid = (x0 + x1) / 2, w = x1 - x0;
      if (f.finish === 'ultron') b.t(sub, { f: 'sairab', cap, x: mid, y, w, sp: 1, anchor: 'middle', skew: -12, fill: b.lin('s', MCHROME), stroke: '#05070a', sw: sm ? .8 : .7 });
      else if (f.finish === 'gold') {
        const g = b.lin('s', MGOLD);
        if (!sm) b.add(`<path d="M${r1(x0 - 3)},${r1(y - cap - 2.6)}H${r1(x1 + 3)}M${r1(x0 - 3)},${r1(y + 2.4)}H${r1(x1 + 3)}" stroke="#e8b44c" stroke-width=".7" fill="none"/>`);
        b.t(sub, { f: 'cinzel', cap, x: mid, y, w, sp: 1, anchor: 'middle', fill: g, stroke: '#2a1500', sw: .5 });
      } else if (f.finish === 'endgame') b.t(sub, { f: 'cinzel', cap, x: mid, y, w, sp: 1, anchor: 'middle', fill: '#ebe8ff', stroke: '#140c3a', sw: .5 });
      else {
        const gl = b.glow('gl', '#1fff6a', sm ? .8 : 1.2, .55);
        if (!sm) b.add(`<path d="M${r1(x0 - 2)},${r1(y + 2.6)}H${r1(x1 + 2)}" stroke="#4be27f" stroke-width=".9" filter="${gl}"/>`);
        b.t(sub, { f: 'michroma', cap: cap * .95, x: mid, y, w, sp: 1, anchor: 'middle', skew: -12, fill: '#5cf08c', stroke: '#2fc764', sw: sm ? .45 : .6, filter: gl });
      }
      return b.out();
    },
    strange(f, sm) {
      const b = art(sm ? 76 : 124, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#16204c'], [1, '#070b20']]));
      const R = sm ? 13 : 22;
      b.add(`<g fill="none" stroke="#ff9a2a" opacity=".42"><circle cx="${cx}" cy="${b.h / 2}" r="${R}" stroke-width=".7"/><circle cx="${cx}" cy="${b.h / 2}" r="${R * .82}" stroke-width=".5" stroke-dasharray="1.2 1.6"/></g>`);
      const fill = b.lin('m', [[0, '#fff4c8'], [.45, '#ffc85a'], [.56, '#d47a18'], [1, '#ffb347']]), gl = b.glow('gl', '#ff8a1a', sm ? .9 : 1.5, .7);
      const o = { f: 'cinzel', x: cx, anchor: 'middle', sp: 1, fill, stroke: '#3a1a04', filter: gl };
      return b.t('DOCTOR', { ...o, cap: sm ? 4.6 : 7, y: sm ? 7.4 : 13.5, w: sm ? 40 : 62, sw: .5 })
        .t('STRANGE', { ...o, cap: sm ? 9.6 : 15, y: sm ? 19.4 : 33.5, w: sm ? 70 : 108, sw: sm ? .6 : .9 }).out();
    },
    madness(f, sm) {
      const b = art(sm ? 96 : 150, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#560c15'], [1, '#14030a']]));
      b.add(`<path d="M${r1(b.w * .08)},0L${r1(b.w * .2)},${b.h}M${r1(b.w * .7)},0L${r1(b.w * .62)},${b.h}M${r1(b.w * .86)},0L${r1(b.w * .97)},${r1(b.h * .7)}" stroke="#ff8a8a" stroke-width=".5" opacity=".28"/>`);
      const silver = b.lin('s', [[0, '#ffffff'], [.6, '#dcdce2'], [1, '#9c9ca8']]);
      const chrome = b.lin('m', [[0, '#ffffff'], [.5, '#e8e8ec'], [.62, '#a2a2ac'], [1, '#f2f2f5']]);
      b.t('Doctor Strange', { f: 'cinzel', cap: sm ? 4.9 : 7.2, x: cx, y: sm ? 7.3 : 12.3, w: sm ? 63 : 92, anchor: 'middle', fill: silver, stroke: '#2a0508', sw: .5 });
      if (!sm) b.t('IN THE', { f: 'roboto', cap: 2.6, x: cx, y: 17.6, w: 15, sp: 1, anchor: 'middle', fill: '#eadede' });
      return b.t('MULTIVERSE OF MADNESS', { f: 'league', cap: sm ? 10.5 : 15, x: cx, y: sm ? 19.7 : 36.2, w: sm ? 90 : 138, anchor: 'middle', fill: chrome, stroke: '#1a0306', sw: sm ? .6 : .9, filter: b.glow('gl', '#ff2a3a', sm ? .9 : 1.4, .5) }).out();
    },
    spidey(f, sm) {
      const b = art(sm ? 86 : 150, sm ? 22 : 40), cx = b.w / 2, fin = f.finish;
      const plates = { homecoming: [[0, '#1a4682'], [1, '#081a38']], farfrom: [[0, '#4a92c4'], [.5, '#1b5884'], [1, '#0b2c48']], noway: [[0, '#2b3048'], [1, '#0b0e1b']] };
      b.plate(b.lin('p', plates[fin] || plates.noway));
      if (fin === 'noway') b.add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#ff8a2a', .35], [.6, '#ff8a2a', .08], [1, '#ff8a2a', 0]])}"/>`);
      const o = { f: 'krona', cap: sm ? 7 : 11, x: cx, y: sm ? 9.6 : 18.5, w: sm ? 80 : 130, anchor: 'middle' };
      if (fin === 'homecoming') b.t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ffe07a'], [.45, '#ffa63a'], [1, '#e2381e']]), stroke: '#3a0a04', sw: sm ? .8 : 1.1 });
      else if (fin === 'farfrom') b.t('SPIDER-MAN', { ...o, fill: '#3a0a04', stroke: '#2a0503', sw: sm ? 2 : 2.8 }).t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff5a3a'], [.55, '#d8151f'], [1, '#8f0b14']]), stroke: '#ffb347', sw: sm ? .7 : 1.1 });
      else { const d = sm ? .9 : 1.5; b.t('SPIDER-MAN', { ...o, x: cx + d, y: o.y + d, fill: '#2c5ad8', stroke: '#13236a', sw: .6 }).t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff4a3d'], [1, '#b5121b']]), stroke: '#13236a', sw: sm ? .5 : .8 }); }
      const sub = f.sub || '';
      return b.t(sub, { f: 'caveat', size: sm ? 11 : 16, x: sm ? b.w - 4 : cx + 10, y: sm ? 20.2 : 34.5, w: (sm ? 4.4 : 6.6) * sub.length, anchor: sm ? 'end' : 'middle', rot: -3, fill: '#fff', stroke: 'rgba(0,0,0,.35)', sw: .6 }).out();
    },
    bnd(f, sm) {
      const b = art(sm ? 88 : 140, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#15336f'], [1, '#060f22']]));
      const o = { f: 'bangers', cap: sm ? 10.5 : 17.5, x: cx, y: sm ? 12 : 22, w: sm ? 64 : 106, anchor: 'middle', skew: -8, rot: -2.5 };
      for (let i = 3; i > 0; i--) { const d = (sm ? .45 : .7) * i; b.t('SPIDER-MAN', { ...o, x: o.x + d, y: o.y + d, fill: '#1d3c9a', stroke: '#0c1a52', sw: sm ? .6 : .8 }); }
      b.t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff5442'], [1, '#c4121c']]), stroke: '#13246a', sw: sm ? .7 : 1.1 });
      return b.t('BRAND NEW DAY', { f: 'krona', cap: sm ? 4.6 : 6.2, x: cx, y: sm ? 20.2 : 35.5, w: sm ? 70 : 104, sp: 1, anchor: 'middle', fill: b.lin('g', [[0, '#ffe56a'], [1, '#e2a015']]), stroke: '#2a1800', sw: .5 }).out();
    },
    thor(f, sm) {
      const b = art(sm ? 120 : 132, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#3c0e60'], [.55, '#1d0733'], [1, '#0a0318']]));
      b.add(`<path d="M0,${b.h - 3}H${b.w}" stroke="#ff3fb4" stroke-width=".8" opacity=".7"/><path d="M0,${b.h - 1.6}H${b.w}" stroke="#3fe0ff" stroke-width=".6" opacity=".6"/>`);
      const gold = b.lin('g', [[0, '#fff7a0'], [.5, '#ffc21a'], [1, '#ff6a1a']]);
      const chrome = b.lin('c', [[0, '#5fd0ff'], [.44, '#e9fbff'], [.5, '#ffffff'], [.54, '#7a2a4a'], [.72, '#e8506a'], [1, '#ffd0d8']]);
      if (sm) return b.t('THOR', { f: 'unb', cap: 7.6, x: 4, y: 15, w: 37, fill: gold, stroke: '#6a1606', sw: 1 })
        .t('RAGNAROK', { f: 'unb', cap: 7.6, x: 45, y: 15, w: 71, fill: chrome, stroke: '#14103a', sw: 1.1 }).out();
      return b.t('THOR', { f: 'unb', cap: 10, x: 66, y: 15, w: 46, anchor: 'middle', fill: gold, stroke: '#6a1606', sw: 1.4 })
        .t('RAGNAROK', { f: 'unb', cap: 12, x: 66, y: 33.5, w: 116, anchor: 'middle', fill: chrome, stroke: '#14103a', sw: 1.6 }).out();
    },
    falcon(f, sm) {
      const b = art(sm ? 56 : 92, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#121214'], [1, '#050506']]));
      const white = '#f1f1f1', blue = b.lin('b', [[0, '#5a7ab8'], [.5, '#1f3d7a'], [1, '#13285a']]);
      if (sm) {
        b.t('THE FALCON', { f: 'anton', cap: 7, x: 3, y: 9.6, w: 37, fill: white });
        b.add(`<rect x="42" y="2.6" width="11" height="7" fill="${blue}"/>`).add(star(47.5, 6.3, 3, '#eef0f4'));
        return b.t('WINTER SOLDIER', { f: 'anton', cap: 7, x: 3, y: 19.6, w: 50, fill: white }).out();
      }
      const g = b.grit('g', 1.2), steel = b.lin('st', [[0, '#a52a2d'], [.22, '#8a1e22'], [.22, '#ececee'], [.42, '#bcbcc2'], [.42, '#b02a2e'], [.62, '#861d21'], [.62, '#e4e4e6'], [.8, '#b8b8be'], [.8, '#2a4c8e'], [1, '#1a3570']], 1, 0);
      b.t('THE FALCON', { f: 'anton', cap: 11, x: 6, y: 15, w: 58, fill: white, filter: g });
      b.add(`<rect x="67" y="4" width="19" height="11" fill="${blue}"/>`).add(star(76.5, 9.8, 4.8, '#eef0f4'));
      b.add(`<rect x="26" y="17.4" width="60" height="5.4" fill="${steel}"/>`);
      b.t('AND THE', { f: 'anton', cap: 4.2, x: 6, y: 22.4, w: 15, fill: '#c8262c' });
      return b.t('WINTER SOLDIER', { f: 'anton', cap: 11.5, x: 6, y: 36.6, w: 80, fill: white, filter: g }).out();
    },
    hawkeye(f, sm) {
      const b = art(sm ? 74 : 126, sm ? 22 : 40), s = sm ? .58 : 1, x = sm ? 5 : 9, y = sm ? 16.4 : 29.5, size = 30 * s;
      b.plate(b.lin('p', [[0, '#14111f'], [1, '#07060c']]));
      const ax = x + size * .86, ay = y - size * .23;
      b.add(`<g fill="none" stroke="#5b4790" stroke-width="${r1(.8 * s)}">${[7, 12, 17].map(r => `<circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(r * s)}"/>`).join('')}</g><circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(2.2 * s)}" fill="#9a86e6"/>`);
      const hx = x + size * .1, top = y - size * .76;
      b.add(poly([[hx, top - 5.2 * s], [hx + 3.6 * s, top + .6 * s], [hx - 3.6 * s, top + .6 * s]], '#f3df3a'));
      return b.t('hawkeye', { f: 'jost', size, x, y, w: 110 * s, fill: '#f3df3a' }).out();
    },
    daredevil(f, sm) {
      const b = art(sm ? 86 : 116, sm ? 22 : 40);
      b.plate('#070607');
      const fill = b.lin('m', [[0, '#ff4a3a'], [.5, '#d1121c'], [1, '#5a0408']]);
      const base = sm ? 17.2 : 29.4, x0 = sm ? 3 : 6, x1 = sm ? 61 : 110;
      b.t('DAREDEVIL', { f: 'league', cap: sm ? 14 : 25, x: x0, y: base, w: x1 - x0, fill, filter: sm ? '' : b.grit('g', 1) });
      // A skyline of invented towers along the foot of the letters.
      const r = rng(1964); let d = `M${x0 - 1},${r1(base + 1.6)}`, x = x0 - 1;
      while (x < x1 + 1) { const tw = (1.2 + r() * 3) * (sm ? .6 : 1), th = (r() < .16 ? 6 + r() * 6 : 1.5 + r() * 3.5) * (sm ? .55 : 1); d += `V${r1(base - th)}H${r1(Math.min(x1 + 1, x + tw))}`; x += tw; }
      b.add(`<path d="${d}V${r1(base + 1.6)}Z" fill="#070607"/>`);
      if (sm) return b.t('BORN', { f: 'jostl', cap: 4, x: 64.5, y: 10.4, w: 18, sp: 1, fill: '#eee' }).t('AGAIN', { f: 'jostl', cap: 4, x: 64.5, y: 17.2, w: 18, sp: 1, fill: '#eee' }).out();
      return b.t('BORN AGAIN', { f: 'jostl', cap: 4.6, x: 58, y: 37.4, w: 72, sp: 1, anchor: 'middle', fill: '#eee' }).out();
    },
    thunderbolts(f, sm) {
      const b = art(sm ? 88 : 146, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#171715'], [1, '#050505']]));
      const fill = b.lin('m', [[0, '#fff24a'], [1, '#e9cd10']]), g = sm ? '' : b.grit('g', 1);
      return b.t('THUNDERBOLTS', { f: 'anton', cap: sm ? 12.5 : 21, x: sm ? 3 : 5, y: sm ? 17.3 : 31, w: sm ? 74 : 126, fill, filter: g })
        .t('*', { f: 'anton', size: sm ? 11 : 18, x: sm ? 78.5 : 132, y: sm ? 12.6 : 22.5, fill: '#fff6a8' }).out();
    },
  };
  // A film with no look yet gets a plain plate in the headline face.
  function plain(f, sm) {
    const t = String(f.t || '').toUpperCase(), cap = sm ? 9 : 13, w = Math.max(30, t.length * cap * .52);
    const b = art(Math.round(w + (sm ? 8 : 14)), sm ? 22 : 40);
    return b.plate(f.c || '#1c2b22').t(t, { f: 'anton', cap, x: b.w / 2, y: sm ? 15.5 : 26.5, w, anchor: 'middle', fill: f.k || '#e6f3ea' }).out();
  }
  const drawFilm = (f, sm) => (LOOKS[f.look] || plain)(f, sm);

  // Ask Google Fonts for just the letters the badges use, one small file per face.
  let fontsAsked = false;
  function askFonts() {
    if (fontsAsked || typeof document === 'undefined') return;
    fontsAsked = true;
    Object.values(F).forEach(f => { drawFilm(f, false); drawFilm(f, true); });
    const spec = {};
    Object.values(FONT).forEach(([fam, , , ax]) => { if (ax) spec[fam] = ax; });
    Object.entries(NEED).forEach(([fam, set]) => {
      if (PAGE_FONTS.has(fam)) return;
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${fam.replace(/ /g, '+')}${spec[fam] ? ':' + spec[fam] : ''}&text=${encodeURIComponent([...set].sort().join(''))}&display=swap`;
      document.head.appendChild(l);
    });
  }
  function badge(e, cls = '') {
    askFonts();
    const f = F[e.film] || { t: e.film, c: '#1c2b22', k: '#e6f3ea' }, sm = /\bsm\b/.test(cls);
    return `<span class="film ${cls}" style="--c:${f.c};--k:${f.k}" role="img" aria-label="${esc(e.film)}, ${esc(e.rel)}">` +
      `${drawFilm(f, sm)}<i class="film-y">${esc(e.rel)}</i></span>`;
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
