// 616 NYC | district: Times Square. The bowtie where Broadway crosses Seventh Avenue, 42nd to 47th Street:
// Broadway's pedestrian plazas, Duffy Square with the red TKTS steps and its two bronzes, the signs and LED
// screens that hang on every building face round the square, One Times Square with its news zipper and the
// New Year's ball, theatre marquees on the side streets, subway entrances, yellow cabs and the crowd.
// The buildings themselves are the shared city's (NYC footprints); the district hangs its signs on their faces,
// each for the years that building stood. Survey: OpenStreetMap and those footprints (districts/times-data.js,
// made by tools/districts/osm.py times). Every advertisement,
// show title and shop name is invented. Metres about [40.758, -73.9855]; x east, z south.
// Avenue frame: e across the avenues (east-south-east), u uptown along them.
//
// By year: the plazas open in 2009 (plain paint), wear the blue "Cool Water, Hot Island" pattern in 2010-11,
// plain again to 2015, granite pavers and long benches from 2016. The red steps stand from 2008. The share of
// LED video grows with the years. Night and day share one model: at night the faces carry the light.
(() => {
  'use strict';
  const DATA = (K.districtData || {}).times; if (!DATA || !K.districts) return;
  const T = THREE, { std, rng, cv, tex, C, Batch } = K, pi = Math.PI;
  const GRID = K.GRID, UP = K.UP, EAST = K.EAST;
  const at2 = (e, u) => [EAST[0] * e + UP[0] * u, EAST[1] * e + UP[1] * u];
  const toEU = (x, z) => [x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1]];
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const eB = u => -43 - .234 * (u - 150);          // Broadway's line through the bowtie
  const HALF = DATA.plazaHalf / 10 + 2;       // kerb to kerb: the survey's carriageway and its gutters
  const DOWN = GRID, UPT = GRID + pi;               // headings: downtown, uptown

  // ---- the surveyed pieces, in district metres
  const PLAZA = DATA.plaza.map(pts), DRIVE = DATA.drive.map(([av, lanes, f]) => ({ av, lanes, pts: pts(f) }));
  const AVE = DRIVE.find(d => d.av), aveEU = AVE.pts.map(p => toEU(...p)).sort((a, b) => a[1] - b[1]);
  const e7 = u => { const l = aveEU; if (u <= l[0][1]) return l[0][0]; for (let i = 1; i < l.length; i++) if (u <= l[i][1]) return l[i - 1][0] + (l[i][0] - l[i - 1][0]) * (u - l[i - 1][1]) / (l[i][1] - l[i - 1][1] || 1); return l[l.length - 1][0]; };
  // each plaza strip as a ring: the survey's centreline, HALF to either side
  const strip = (line, half) => { const L = [], Rr = []; line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d; L.push([p[0] + nx * half, p[1] + nz * half]); Rr.push([p[0] - nx * half, p[1] - nz * half]); }); return L.concat(Rr.reverse()); };
  const STRIPS = PLAZA.map(l => strip(l, HALF));
  // Duffy Square: between Broadway's plaza and Seventh Avenue's west kerb, 46th to 47th Street
  const DUFFY = (() => { const W = [], E = []; for (let u = 79; u <= 144; u += 13) { W.push(at2(eB(u) + HALF * .55, u)); E.push(at2(e7(u) - 8.6, u)); } return W.concat(E.reverse()); })();
  const TKR = pts(DATA.tkts), TK = (() => { const p = TKR.map(q => toEU(...q)), es = p.map(q => q[0]), us = p.map(q => q[1]); return { e: (Math.min(...es) + Math.max(...es)) / 2, u: (Math.min(...us) + Math.max(...us)) / 2, w: Math.min(12, Math.max(...es) - Math.min(...es)), l: Math.min(24, Math.max(...us) - Math.min(...us)) }; })();
  const OTS = { h: DATA.ots[0] / 10, ring: pts(DATA.ots[1]) }; OTS.x = OTS.ring.reduce((s, p) => s + p[0], 0) / OTS.ring.length; OTS.z = OTS.ring.reduce((s, p) => s + p[1], 0) / OTS.ring.length;
  const STEPS = 27, RISE = 4.9 / STEPS, TREAD = (TK.l - 3.2) / STEPS;

  // ------------------------------------------------------------------ instanced parts
  function kit(lo) {
    const groups = new Map(); let parent = new T.Matrix4();
    const G = { box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, lo ? 6 : 10), ball: new T.IcosahedronGeometry(1, 1) };
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn) { const prev = parent; parent = parent.clone().multiply(mat(x, y, z, 1, 1, 1, 0, ry, 0)); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(G.box, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, rz) => part(G.cyl, m, col, mat(x, y, z, r, h, r, rx, 0, rz));
    const ball = (m, col, x, y, z, w, h = w, d = w) => part(G.ball, m, col, mat(x, y, z, w, h, d));
    function rod(m, col, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A); part(G.cyl, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()), new T.Vector3(r, u.length(), r))); }
    function finish(group, name, shadow) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = !!shadow && !m.userData.flat; im.receiveShadow = !m.userData.flat; im.name = name; im.frustumCulled = false; group.add(im);
      }
      groups.clear();
    }
    const crown = (col, x, y, z, w, h) => part(K.leaves.clump(true), K.leaves.mat, col, mat(x, y, z, w, h, w, 0, x));
    return { at, box, cyl, ball, crown, rod, finish };
  }

  // ------------------------------------------------------------------ signs: one atlas of invented advertisements
  const ADS = [
    ['show', 'SKYLARK', 'THE NEW MUSICAL', '#0c0a0a', '#e6b84a'], ['show', 'THE LANTERN', 'NOW ON BROADWAY', '#3a0508', '#ffe2a0'],
    ['show', 'CROWN STREET', 'BEST MUSICAL', '#0d1830', '#f7f2e8'], ['show', 'MIDNIGHT REVUE', 'TICKETS NOW', '#1b0b2b', '#ff6ad5'],
    ['soda', 'FIZZ', 'OPEN A SMILE', '#d8141c', '#ffffff'], ['soda', 'POLAR', 'ICE COLD', '#0a3c96', '#ffffff'],
    ['tech', 'VANTA 3D', 'SEE IT IN 3D', '#04122e', '#53d2ff'], ['tech', 'KORVA', 'THE NEW SMARTPHONE', '#101010', '#ffffff'],
    ['tech', 'HALCYON HD', 'FULL HD LED TV', '#1a1a1a', '#9cf06b'], ['wireless', 'NOVA', 'MOBILE', '#e2007a', '#ffffff'],
    ['wireless', 'ORBIT 7', 'FASTER', '#ff6a00', '#ffffff'], ['fashion', 'ASTOR & LANE', 'NEW YORK', '#f2f0ec', '#111111'],
    ['fashion', 'DENIM 47', 'NEW SEASON', '#24395e', '#f3e9d2'], ['film', 'IRON TIDE', 'THIS SUMMER', '#0b1c24', '#f28c28'],
    ['film', 'NIGHT HARBOR', 'IN THEATERS FRIDAY', '#161616', '#e9e2cf'], ['film', 'STARFALL', 'ONLY IN THEATERS', '#060b1e', '#9ec4ff'],
    ['bank', 'MERIDIAN BANK', 'BANKING FOR NEW YORK', '#0d6b3a', '#ffffff'], ['bank', 'SUMMIT LIFE', 'PLAN AHEAD', '#003b6f', '#ffd24a'],
    ['news', 'CHANNEL 9', 'LIVE', '#b8000c', '#ffffff'], ['candy', 'CHOCO JOY', 'WORLD', '#ffd200', '#5a2a12'],
    ['watch', 'WESTHOLM', 'GENEVE', '#0a0a0a', '#d9b45a'], ['air', 'BLUE LINE', 'FLY NONSTOP', '#2a8fd6', '#ffffff'],
    ['tv', 'THE PRECINCT', 'TUESDAYS 10/9c', '#2b0f3d', '#ffffff'], ['toy', 'TOYTOWN', 'TIMES SQUARE', '#ffffff', '#e8212b'],
    ['soda', 'GINGER GOLD', 'REFRESH', '#0f5a2a', '#ffe9a6'], ['fashion', 'LUMEN', 'EYEWEAR', '#d9d4cc', '#222222'],
    ['tech', 'PARAGON', 'CAMERAS', '#111111', '#ff2a2a'], ['show', 'BROADWAY BEAT', 'NOW PLAYING', '#000000', '#ffffff'],
  ];
  const shade = (hex, k) => { const c = C(hex); return '#' + (k > 0 ? c.lerp(C('#ffffff'), k) : c.multiplyScalar(1 + k)).getHexString(); };
  function drawBottle(g, x, y, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - h * .05, y - h * .5); g.lineTo(x + h * .05, y - h * .5); g.lineTo(x + h * .06, y - h * .3); g.quadraticCurveTo(x + h * .15, y - h * .2, x + h * .12, y + h * .5); g.lineTo(x - h * .12, y + h * .5); g.quadraticCurveTo(x - h * .15, y - h * .2, x - h * .06, y - h * .3); g.fill(); }
  function paintAd(g, x, y, w, h, ad, R) {
    const [type, title, sub, bg, fg] = ad;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const grd = g.createLinearGradient(x, y, x + w, y + h); grd.addColorStop(0, bg); grd.addColorStop(1, shade(bg, -.35));
    g.fillStyle = grd; g.fillRect(x, y, w, h);
    const big = Math.min(h * .42, w / Math.max(3, title.length * .62));
    const cx = x + w / 2, wide = w / h > 1.6, tall = h / w > 1.4;
    if (type === 'soda') { g.strokeStyle = fg; g.lineWidth = h * .05; g.beginPath(); g.moveTo(x, y + h * .72); g.bezierCurveTo(x + w * .3, y + h * .45, x + w * .6, y + h * .95, x + w, y + h * .6); g.stroke(); drawBottle(g, wide ? x + w * .85 : cx, y + h * .55, h * .4, fg); }
    if (type === 'tech') { g.fillStyle = fg; g.globalAlpha = .18; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + w * R(), y + h * R(), h * (.1 + R() * .3), 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#05070a'; g.strokeStyle = fg; g.lineWidth = 3; const pw = wide ? h * .5 : w * .55; g.fillRect(wide ? x + w * .75 - pw / 2 : cx - pw / 2, y + h * .14, pw, pw * .6); g.strokeRect(wide ? x + w * .75 - pw / 2 : cx - pw / 2, y + h * .14, pw, pw * .6); }
    if (type === 'fashion' || type === 'watch' || type === 'film') {
      g.fillStyle = type === 'film' ? shade(fg, -.2) : fg; g.globalAlpha = type === 'film' ? .55 : .85;
      const fx = wide ? x + w * .78 : cx, fh = h * .78; g.beginPath(); g.arc(fx, y + h * .2, fh * .09, 0, 7); g.fill();
      g.beginPath(); g.moveTo(fx - fh * .16, y + h * .3); g.lineTo(fx + fh * .16, y + h * .3); g.lineTo(fx + fh * .12, y + h); g.lineTo(fx - fh * .12, y + h); g.fill(); g.globalAlpha = 1;
      if (type === 'film') { const gl = g.createRadialGradient(fx, y + h * .4, 2, fx, y + h * .4, h * .7); gl.addColorStop(0, 'rgba(255,170,60,.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h); }
    }
    if (type === 'wireless') { g.fillStyle = shade(bg, .25); g.beginPath(); g.arc(x + w * .8, y + h * .5, h * .6, 0, 7); g.fill(); }
    if (type === 'candy' || type === 'toy') { const cs = ['#e8212b', '#1f5fd6', '#13a34a', '#ff8a00', '#8a2be2']; for (let i = 0; i < 14; i++) { g.fillStyle = cs[i % 5]; g.beginPath(); g.arc(x + w * R(), y + h * R(), h * (.04 + R() * .07), 0, 7); g.fill(); } }
    if (type === 'news') { g.fillStyle = '#111'; g.fillRect(x, y + h * .72, w, h * .28); g.fillStyle = '#fff'; g.font = `700 ${h * .16}px Arial, sans-serif`; g.textAlign = 'left'; g.fillText('BREAKING NEWS  •  WEATHER  •  TRAFFIC', x + w * .03, y + h * .91); }
    if (type === 'show') { g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); for (let i = 0; i < 18; i++) { g.fillStyle = fg; g.globalAlpha = .5; g.beginPath(); g.arc(x + 14 + i * (w - 28) / 17, y + 13, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14 + i * (w - 28) / 17, y + h - 13, 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (type === 'bank' || type === 'air') { g.fillStyle = fg; g.beginPath(); g.arc(wide ? x + h * .5 : cx, wide ? y + h / 2 : y + h * .25, h * (wide ? .3 : .13), 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(wide ? x + h * .5 : cx, wide ? y + h / 2 : y + h * .25, h * (wide ? .17 : .07), 0, 7); g.fill(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tx = wide && type !== 'show' ? x + w * .42 : cx, maxW = wide ? w * .62 : w * .9;
    g.font = `${type === 'show' || type === 'watch' ? 'italic 700' : '900'} ${big}px ${type === 'show' || type === 'watch' ? 'Georgia, serif' : 'Arial Black, Impact, sans-serif'}`;
    g.fillText(title, tx, y + h * (tall ? .62 : .46), maxW);
    g.font = `700 ${Math.max(9, big * .34)}px Arial, sans-serif`;
    g.fillText(sub, tx, y + h * (tall ? .8 : .76), maxW);
    g.restore();
  }
  // Textures are made once and shared by every build (the map's two levels, each scene).
  const cache = {};
  const once = (key, make) => cache[key] || (cache[key] = make());
  const keepTex = t => { K.shared(t); return t; };
  function adAtlas(small) {
    return once('ads' + (small ? 's' : ''), () => {
      const R = rng(2011), k = small ? .5 : 1, W = 2048 * k, H = 2048 * k, cells = [];
      const rows = [256, 256, 256, 256, 256, 256, 512];
      const c = cv(W, H, g => {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(k, k);
        let y = 0, n = 0;
        rows.forEach((rh, ri) => {
          let x = 0;
          const widths = ri === 6 ? [256, 256, 192, 192, 256, 384, 512] : ri % 2 ? [512, 256, 768, 512] : [1024, 256, 384, 384];
          for (const w0 of widths) {
            const w = Math.min(w0, 2048 - x); if (w < 96) break;
            paintAd(g, x + 2, y + 2, w - 4, rh - 4, ADS[(n * 7 + ri * 3) % ADS.length], R); n++;
            cells.push({ u0: (x + 3) / 2048, u1: (x + w - 3) / 2048, v0: 1 - (y + rh - 3) / 2048, v1: 1 - (y + 3) / 2048, a: w / rh });
            x += w;
          }
          y += rh;
        });
      });
      const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8;
      return { t, cells };
    });
  }
  const STORES = ['NYC GIFTS & SOUVENIRS', 'ELECTRONICS • CAMERAS', 'PHARMACY 24 HRS', 'PIZZA • BY THE SLICE', 'BROADWAY STEAKHOUSE', 'TIMES SQ DELI', 'DISCOUNT THEATRE TICKETS',
    'BURGER HOUSE', 'CANDY WORLD', 'SPORTSWEAR', 'BANK • ATM', 'COFFEE • ESPRESSO', 'HOTEL ENTRANCE', 'DENIM OUTLET', 'SUNGLASSES • HATS', 'BROADWAY CAFE', 'NEWS • SNACKS',
    'COSMETICS', 'SHOES', 'BAGELS • SALADS', 'NEW YORK T-SHIRTS', 'FAMILY RESTAURANT', 'MUSIC • DVD', 'WATCHES • JEWELRY', 'CELL PHONES', 'SEAFOOD GRILL', 'FROZEN YOGURT', 'LUGGAGE', 'TOYS', 'GELATO', 'SPORTS BAR', 'GIFTS'];
  const storeAtlas = () => once('stores', () => {
    const pal = [['#c8102e', '#fff'], ['#0f0f10', '#ffd200'], ['#1d4f9c', '#fff'], ['#ffffff', '#c8102e'], ['#0b6b3a', '#fff'], ['#f2c400', '#111'], ['#5b1a6e', '#fff'], ['#222', '#7fd0ff']];
    const cells = [], c = cv(1024, 1024, g => {
      STORES.forEach((t, i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 64, [bg, fg] = pal[(i * 3) % pal.length];
        g.fillStyle = bg; g.fillRect(x + 1, y + 1, 510, 62); g.strokeStyle = fg; g.globalAlpha = .5; g.strokeRect(x + 5, y + 5, 502, 54); g.globalAlpha = 1;
        g.fillStyle = fg; g.font = '800 38px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 33, 480);
        cells.push({ u0: (x + 2) / 1024, u1: (x + 510) / 1024, v0: 1 - (y + 63) / 1024, v1: 1 - (y + 1) / 1024 });
      });
    });
    const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return { t, cells };
  });
  // LED video walls: a strip of frames; every wall shows its own frame and all of them step on together.
  const SHOUT = ['LIVE', 'HD', 'NEW', '24/7', 'NYC', 'WOW', 'ON AIR', 'TONIGHT'];
  const videoTex = () => once('video', () => {
    const R = rng(77), F = 8, c = cv(256 * F, 256, g => {
      for (let i = 0; i < F; i++) {
        const x = i * 256, hue = (i * 47) % 360, gr = g.createLinearGradient(x, 0, x + 256, 256);
        gr.addColorStop(0, `hsl(${hue},85%,48%)`); gr.addColorStop(1, `hsl(${(hue + 70) % 360},90%,22%)`);
        g.fillStyle = gr; g.fillRect(x, 0, 256, 256);
        for (let k = 0; k < 7; k++) { g.fillStyle = `hsla(${(hue + k * 30) % 360},100%,${55 + R() * 30}%,.35)`; g.beginPath(); g.arc(x + R() * 256, R() * 256, 20 + R() * 70, 0, 7); g.fill(); }
        g.fillStyle = '#fff'; g.font = '900 54px Arial Black, Impact, sans-serif'; g.textAlign = 'center';
        g.fillText(SHOUT[i], x + 128, 150);
      }
    });
    const t = keepTex(tex(c)); t.repeat.set(1 / F, 1); t.wrapS = T.RepeatWrapping; return { t, F };
  });
  const tickerTex = () => once('ticker', () => {
    const c = cv(2048, 64, g => { g.fillStyle = '#050505'; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#ffb21c'; g.font = '700 44px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('  STOCKS CLOSE HIGHER ON STRONG EARNINGS  •  SUNNY, HIGH OF 68  •  SUBWAY SERVICE CHANGES THIS WEEKEND  •  NEW BRIDGE OPENS UPSTATE  •  CITY PARKS ADD SUMMER HOURS  •', 10, 34); });
    const t = keepTex(tex(c)); t.wrapS = T.RepeatWrapping; return t;
  });
  const SHOWS = ADS.filter(a => a[0] === 'show').concat([['show', 'PAPER MOONS', 'A NEW PLAY'], ['show', 'THE CARTOGRAPHER', 'LIMITED RUN'], ['show', 'HEY, STELLA', 'THE MUSICAL COMEDY'], ['show', 'NORTH OF NOWHERE', 'NOW IN PREVIEWS']]);
  const marqueeAtlas = () => once('marquee', () => {
    const c = cv(1024, 512, g => {
      SHOWS.forEach((s, i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
        g.fillStyle = '#fff8e2'; g.fillRect(x, y, 512, 128); g.fillStyle = '#161210'; g.fillRect(x + 6, y + 6, 500, 116);
        g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 58px Georgia, serif'; g.fillText(s[1], x + 256, y + 52, 470);
        g.font = '700 24px Arial, sans-serif'; g.fillStyle = '#ffcf6a'; g.fillText(s[2], x + 256, y + 100, 470);
      });
    });
    const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t;
  });
  const plazaMap = year => once('plaza' + (year >= 2016 ? 'g' : year === 2010 || year === 2011 ? 'b' : year >= 2009 ? 'p' : 'a'), () => {
    const pr = rng(19);
    const t = keepTex(tex(cv(512, 512, g => {
      if (year === 2010 || year === 2011) {     // "Cool Water, Hot Island": a blocky river of blues and pale tones
        const pal = ['#24507e', '#2f659a', '#4581b4', '#6aa0cb', '#9cc3dc', '#c9dde6', '#1b3c63', '#3a72a6'];
        for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) { const n = Math.sin(x * .021 + y * .013) + Math.sin(y * .031 - x * .007) + pr() * 1.2; g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, Math.floor((n + 2) * 1.9)))]; g.fillRect(x, y, 16, 16); }
      } else if (year >= 2016) {                 // dark granite pavers in long courses, steel discs set in
        g.fillStyle = '#4f4f52'; g.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 32) { const o = (y / 32 % 2) * 64; for (let x = -64; x < 512; x += 128) { const v = 70 + pr() * 28 | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(x + o + 1, y + 1, 126, 30); } }
        g.fillStyle = 'rgba(210,214,218,.55)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(pr() * 512, pr() * 512, 3, 0, 7); g.fill(); }
      } else { g.fillStyle = year >= 2009 ? '#8f8b80' : '#3a3b3e'; g.fillRect(0, 0, 512, 512); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = pr() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.07)'; g.fillRect(pr() * 512, pr() * 512, 2, 2); }
    })));
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  });
  const graniteMap = () => once('granite', () => {
    const pr = rng(23), t = keepTex(tex(cv(256, 256, g => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { const v = 150 + pr() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`; g.fillRect(pr() * 256, pr() * 256, 2, 2); } g.strokeStyle = 'rgba(80,78,72,.4)'; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } })));
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  });

  // ================================================================== the district
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, year = ctx.year || 2026, R = rng(4711), thin = ctx.detail < 1;
    const keep = () => !thin || R() < ctx.detail;
    const gy = ctx.groundY, anchors = { labels: [] };
    const M = {
      matte: std('#fff', .84), metal: std('#fff', .34, .8), paint: std('#fff', .3, .3),
      glass: std('#fff', .06, .3), lit: new T.MeshBasicMaterial({ color: '#fff' }),
      red: std('#fff', .14, .05, { emissive: '#ff1d22', emissiveIntensity: night ? .9 : .55 }),
      clear: std('#fff', .04, .1, { transparent: true, opacity: .28, depthWrite: false }),
    };
    M.lit.userData.flat = M.clear.userData.flat = true;
    const A = kit(thin), Af = kit(thin);          // A casts shadows; Af does not (small or far things)
    const both = (x, y, z, ry, fn) => A.at(x, y, z, ry, () => Af.at(x, y, z, ry, fn));

    // ---- the ground: Broadway's plaza strips and Duffy Square, laid over the city's roadbed
    {
      const plaza = year >= 2009, map = plazaMap(year), bp = new Batch(), bd = new Batch(), sc = year >= 2016 ? 12 : 48;
      const flat = (b, ring, k) => { for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), [])) { const q = f.map(i => ring[i]); if ((q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) < 0) q.reverse(); b.triUV(...q.map(p => [p[0], gy, p[1]]), [0, 1, 0], ...q.map(p => { const [e, u] = toEU(p[0], p[1]); return [e / k, u / k]; })); } };
      STRIPS.forEach(r => flat(bp, r, sc)); flat(bd, DUFFY, 8);
      const off = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
      const mp = bp.mesh(std('#ffffff', .82, 0, { map, ...off }), false); mp.receiveShadow = true; mp.name = plaza ? 'Broadway plaza' : 'Broadway'; G.add(mp);
      const md = bd.mesh(std('#ffffff', .86, 0, { map: graniteMap(), ...off }), false); md.receiveShadow = true; md.name = 'Duffy Square paving'; G.add(md);
    }

    // ---- signs and screens on the faces round the bowtie
    const small = !near, atlas = adAtlas(small), vid = videoTex(), glow = night ? 1.5 : .95;
    const adMat = std('#fff', .5, 0, { map: atlas.t, emissiveMap: atlas.t, emissive: '#ffffff', emissiveIntensity: glow });
    const vidMat = std('#fff', .4, 0, { map: vid.t, emissiveMap: vid.t, emissive: '#ffffff', emissiveIntensity: glow * 1.3 });
    ctx.up(t => { vid.t.offset.x = Math.floor(t / 3.2) / vid.F; });
    const bAd = new Batch(), bVid = new Batch(), bSt = new Batch(), stores = near ? storeAtlas() : null;
    const led = year < 2005 ? .08 : year < 2015 ? .22 : year < 2020 ? .4 : .58;      // how much of it is video, by year
    let nAds = 0;
    function quad(batch, c, n, w, h, uv) {   // c centre [x, y, z], n outward normal [nx, nz]
      const r = [n[1], 0, -n[0]], hw = w / 2, hh = h / 2, P = (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a];
      batch.quad(P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh), [n[0], 0, n[1]], uv);
    }
    function sign(c, n, w, h, video) {
      if (video) { const f = (R() * vid.F) | 0; quad(bVid, c, n, w, h, [[f, 0], [f + 1, 0], [f + 1, 1], [f, 1]]); }
      else {
        const a = w / h, fit = atlas.cells.filter(q => q.a / a < 1.45 && a / q.a < 1.45), q = (fit.length ? fit : atlas.cells)[(R() * (fit.length || atlas.cells.length)) | 0];
        quad(bAd, c, n, w, h, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
      }
      if (near) Af.at(c[0] - n[0] * .35, c[1], c[2] - n[1] * .35, Math.atan2(n[0], n[1]), () => Af.box(M.metal, '#1b1c1e', 0, 0, 0, w + .4, h + .4, .6));
      nAds++;
    }
    // one face: shop fascias at the pavement, then rows of panels up to the top of its sign zone
    function face(a, b, h, full, theatre) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = dz / L, nz = -dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      // in a scene the city's own lots have the last word (a ruled-off lot carries no signs)
      const ch = ctx.built(mx - nx * 2.5, mz - nz * 2.5); if (ch === 0) return; if (ch) h = ch;
      if (ctx.built(mx + nx * 4, mz + nz * 4)) return;
      const top = full ? h - 4 : h <= 32 ? h - .4 : h <= 115 ? Math.min(h - 2, 30 + R() * 45) : 28 + R() * 28;
      if (top < 8) return;
      if (!near) { const hh = Math.min(top - 6, 34), w = Math.min(L - 1, 40); if (hh > 4) sign([mx + nx * .7, 6 + hh / 2, mz + nz * .7], [nx, nz], w, hh, R() < led); return; }
      for (let s0 = .6; s0 < L - 4;) {
        const w = Math.min(L - .6 - s0, 6 + R() * 9), q = stores.cells[(R() * stores.cells.length) | 0], hh = Math.min(1.25, w / 7);
        const cx = a[0] + ux * (s0 + w / 2) + nx * .62, cz = a[1] + uz * (s0 + w / 2) + nz * .62;
        quad(bSt, [cx, 3.75, cz], [nx, nz], w, hh, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
        Af.at(cx - nx * .3, 3.75, cz - nz * .3, Math.atan2(nx, nz), () => Af.box(M.metal, '#202124', 0, 0, 0, w + .2, hh + .2, .5));
        s0 += w + .4 + R() * 2;
      }
      let y = 5.4 + R() * .8;
      while (y < top - 3) {
        const rh = Math.min(top - y, full ? 8 + R() * 10 : 5 + R() * 11);
        let s = .3;
        while (s < L - 2) {
          const w = Math.min(L - .3 - s, (R() < .3 ? L : 5 + R() * 20)); if (w < 2.5) break;
          const off = .5 + R() * .9, cx = a[0] + ux * (s + w / 2) + nx * off, cz = a[1] + uz * (s + w / 2) + nz * off, video = R() < led, gap = .25;
          if (w / rh > 4.2) { const k = Math.ceil(w / rh / 3.5); for (let j = 0; j < k; j++) { const ww = w / k, o2 = -w / 2 + ww * (j + .5); sign([cx + ux * o2, y + rh / 2, cz + uz * o2], [nx, nz], ww - gap, rh - gap, video); } }
          else if (rh / w > 2.4) { const k = Math.ceil(rh / w / 2); for (let j = 0; j < k; j++) { const hh = rh / k; sign([cx, y + hh * (j + .5), cz], [nx, nz], w - gap, hh - gap, video); } }
          else sign([cx, y + rh / 2, cz], [nx, nz], w - gap, rh - gap, video);
          s += w + .25;
        }
        y += rh + (R() < .2 ? .9 : .25);
      }
      // a billboard on a steel frame over a low roof
      if (!full && h < 30 && L > 16 && R() < .65) {
        const w = Math.min(L - 2, 12 + R() * 14), hh = 7 + R() * 7, cx = mx - nx * 1.5, cz = mz - nz * 1.5;
        sign([cx + nx * .2, h + 1.5 + hh / 2, cz + nz * .2], [nx, nz], w, hh, false);
        for (let k = -1; k <= 1; k += 2) Af.rod(M.metal, '#3a3c3f', [cx + ux * k * w * .35 - nx * 2, h, cz + uz * k * w * .35 - nz * 2], [cx + ux * k * w * .35, h + 1.5 + hh * .7, cz + uz * k * w * .35], .12);
      }
    }
    for (const f of DATA.faces) if (ctx.on(f[6], f[7])) face([f[2] / 10, f[3] / 10], [f[4] / 10, f[5] / 10], f[0] / 10, false, f[1]);
    // One Times Square: screens all the way up, the news zipper round the lower floors, the ball on its mast
    {
      const r = OTS.ring, h = ctx.built(OTS.x, OTS.z) || OTS.h, zb = new Batch(), zt = tickerTex();
      for (let i = 0; i < r.length; i++) {
        let a = r[i], b = r[(i + 1) % r.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue;
        if (pip((a[0] + b[0]) / 2 + (b[1] - a[1]) / L * .5, (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * .5, r)) [a, b] = [b, a];
        const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        if (L >= 5.5 && ctx.built(OTS.x, OTS.z) !== 0) face(a, b, h, true, false);
        quad(zb, [(a[0] + b[0]) / 2 + nx * 1.3, 13.4, (a[1] + b[1]) / 2 + nz * 1.3], [nx, nz], L + 1.2, 1.3, [[0, 0], [L / 60, 0], [L / 60, 1], [0, 1]]);
      }
      const zm = zb.mesh(std('#fff', .5, 0, { map: zt, emissiveMap: zt, emissive: '#fff', emissiveIntensity: night ? 1.8 : 1.4 }), false); zm.name = 'News zipper'; G.add(zm);
      ctx.up(t => { zt.offset.x = t * .045; });
      const ball = new T.Mesh(new T.IcosahedronGeometry(1.85, 2), std('#e4f1ff', .15, .7, { emissive: '#bcd8ff', emissiveIntensity: night ? .9 : .25, flatShading: true }));
      ball.position.set(OTS.x, h + 9, OTS.z); ball.name = 'Times Square ball'; G.add(ball);
      A.cyl(M.metal, '#6b737a', OTS.x, h + 4, OTS.z, .18, 8);
      anchors.ots = [OTS.x, h, OTS.z]; anchors.labels.push(['One Times Square', OTS.x, h + 14, OTS.z]);
    }
    if (bAd.i.length) { const m = bAd.mesh(adMat, false); m.name = 'Billboards'; G.add(m); }
    if (bVid.i.length) { const m = bVid.mesh(vidMat, false); m.name = 'Video walls'; G.add(m); }
    if (bSt.i.length) { const m = bSt.mesh(std('#fff', .55, 0, { map: stores.t, emissiveMap: stores.t, emissive: '#fff', emissiveIntensity: night ? .9 : .55 }), false); m.name = 'Store fascias'; G.add(m); }

    // ---- Duffy Square: the red glass steps over the TKTS booth, Father Duffy before them, George M. Cohan at the tip
    const TKc = at2(TK.e, TK.u), art = pts(DATA.art);
    if (ctx.on(2008)) {
      both(TKc[0], 0, TKc[1], UPT, () => {   // local +z = uptown: the steps climb to the north and look south down the square
        const z0 = -TK.l / 2, zt = z0 + STEPS * TREAD;
        if (!near) { A.box(M.red, '#c41018', 0, 1.2, z0 + TK.l * .3, TK.w, 2.4, TK.l * .3, -.32); A.box(M.red, '#b50e16', 0, 2.45, zt - 2, TK.w, 4.9, 7.2); return; }
        for (let i = 0; i < STEPS; i++) {
          const y = (i + 1) * RISE, z = z0 + (i + .5) * TREAD;
          A.box(M.red, '#c41018', 0, y - RISE / 2, z, TK.w, RISE, TREAD);
          Af.box(M.lit, '#ff3a30', 0, y - RISE + .01, z - TREAD / 2 + .01, TK.w - .1, RISE - .02, .02);
        }
        A.box(M.red, '#b50e16', 0, 4.8, zt + 1.6, TK.w, .2, 3.2);
        for (const sx of [-1, 1]) {
          Af.box(M.clear, '#cfe3ea', sx * (TK.w / 2 + .03), 2.9, 0, .05, 1.0, TK.l - .2);
          Af.rod(M.metal, '#c9ced2', [sx * (TK.w / 2 + .03), RISE + 1.05, z0], [sx * (TK.w / 2 + .03), 4.9 + 1.05, zt], .03);
        }
        A.box(M.paint, '#9b0c12', 0, 2.4, zt + 1.5, TK.w - .2, 4.8, 3.0);
        for (let k = -3; k <= 3; k++) Af.box(M.glass, '#14202a', k * 1.35, 1.75, zt + 3.02, 1.05, 1.3, .04);
        Af.box(M.lit, '#ffffff', 0, 3.35, zt + 3.03, 4.2, .55, .03);
      });
      anchors.labels.push(['TKTS red steps', TKc[0], 7.5, TKc[1]]);
    }
    // the two bronzes, where the survey has them
    const bronze = std('#5b4a33', .45, .75);
    art.forEach(([x, z], i) => {
      const cohan = toEU(x, z)[1] < TK.u - TK.l / 2 - 8, y = cohan ? 2.0 : 1.6;
      A.at(x, 0, z, UPT, () => {
        A.box(M.matte, '#7f7a73', 0, y / 2, 0, cohan ? 1.6 : 2.2, y, 1.7);
        if (!cohan) { A.box(M.matte, '#8a857d', 0, 4.4, 1.3, .7, 8.8, .6); A.box(M.matte, '#8a857d', 0, 7.0, 1.3, 2.6, .6, .6); }   // the Celtic cross behind Father Duffy
        // the figure, in bronze: legs, coat, shoulders, head
        for (const sx of [-.13, .13]) A.box(bronze, '#ffffff', sx, y + .5, 0, .2, 1.0, .24);
        A.box(bronze, '#ffffff', 0, y + 1.45, 0, .62, 1.0, .36); A.box(bronze, '#ffffff', 0, y + 1.95, 0, .74, .22, .4);
        for (const sx of [-.4, .4]) A.box(bronze, '#ffffff', sx, y + 1.5, .02, .16, .9, .2, 0, 0, sx * .12);
        A.ball(bronze, '#ffffff', 0, y + 2.26, 0, .16, .2, .17);
      });
    });
    anchors.tkts = { ...TK, steps: STEPS, rise: RISE, tread: TREAD, x: TKc[0], z: TKc[1] };
    anchors.duffy = [TKc[0], 0, TKc[1]];

    if (near) {
      // ---- plaza furniture: café tables and chairs with steel planters (2009-15), long granite benches after
      if (year >= 2009) for (let k = 0; k < 64; k++) {
        const s = PLAZA[k % PLAZA.length], a = s[0], b = s[s.length - 1], u = .12 + R() * .76, off = (R() * 2 - 1) * (HALF - 1.8), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const x = a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) / d * off, z = a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) / d * off;
        if (Math.abs(off) < 2.6 || !keep()) continue;      // a clear walk down the middle
        if (year >= 2016) { if (k % 3 === 0) Af.at(x, gy, z, Math.atan2(b[0] - a[0], b[1] - a[1]), () => { Af.box(M.matte, '#3d3d40', 0, .23, 0, .9, .46, 7 + R() * 5); }); continue; }
        if (k % 5 === 0) { Af.at(x, gy, z, GRID, () => { Af.box(M.metal, '#56595c', 0, .45, 0, 1.3, .9, 3.6); Af.ball(M.matte, '#3e6a2e', 0, 1.05, 0, .75, .45, 1.7); }); continue; }
        Af.at(x, gy, z, R() * 6, () => {
          Af.cyl(M.metal, '#b9bcbe', 0, .72, 0, .38, .03); Af.cyl(M.metal, '#8d9094', 0, .36, 0, .03, .72);
          for (let j = 0; j < 3; j++) { const q = j * 2.1; Af.at(Math.sin(q) * .75, 0, Math.cos(q) * .75, q + pi, () => { Af.box(M.metal, '#a7aaad', 0, .45, 0, .42, .03, .42); Af.box(M.metal, '#a7aaad', 0, .7, -.2, .42, .5, .03); }); }
        });
      }
      // ---- theatre fronts on the side streets: a canopy with a lit soffit, the title on its fascia, a blade sign
      const mq = marqueeAtlas(), bM = new Batch();
      DATA.marquees.forEach(([x10, z10, nx100, nz100, w10, y0, y1], i) => {
        if (!ctx.on(y0, y1)) return;
        const x = x10 / 10, z = z10 / 10, nx = nx100 / 100, nz = nz100 / 100, w = w10 / 10 * .7, ry = Math.atan2(nx, nz);
        if (ctx.built(x - nx * 2.5, z - nz * 2.5) === 0 || ctx.built(x + nx * 4, z + nz * 4)) return;
        both(x + nx * 1.9, 0, z + nz * 1.9, ry, () => {
          A.box(M.paint, '#1d1a18', 0, 4.9, 0, w, .9, 3.6); Af.box(M.lit, night ? '#fff0c4' : '#e9dcb4', 0, 4.43, 0, w - .3, .04, 3.3);
          Af.box(M.paint, '#8a1c1c', w / 2 - .5, 10.5, -1.2, .5, 8, 1.5); Af.box(M.lit, night ? '#ffe9a8' : '#e2cf96', w / 2 - .5, 10.5, -.42, .34, 7.4, .06);
        });
        const s = i % SHOWS.length, u0 = (s % 2) * .5, v1 = 1 - Math.floor(s / 2) * .25, uv = [[u0, v1 - .25], [u0 + .5, v1 - .25], [u0 + .5, v1], [u0, v1]];
        quad(bM, [x + nx * 3.75, 4.9, z + nz * 3.75], [nx, nz], Math.min(w - .4, 7.2), .8, uv);
        for (const sd of [-1, 1]) quad(bM, [x + nx * 1.9 + nz * sd * (w / 2 + .03), 4.9, z + nz * 1.9 - nx * sd * (w / 2 + .03)], [nz * sd, -nx * sd], 3.2, .8, uv);
      });
      if (bM.i.length) { const m = bM.mesh(std('#fff', .5, 0, { map: mq, emissiveMap: mq, emissive: '#fff', emissiveIntensity: night ? 1.5 : .8 }), false); m.name = 'Theatre marquees'; G.add(m); }
      // ---- subway entrances: green railings round the stair, a globe lamp on a post either side of the way down
      pts(DATA.entrances).forEach(([x, z]) => {
        if (ctx.built(x, z) || STRIPS.some(r => pip(x, z, r)) || !keep()) return;      // (those inside buildings are doors, not stairs)
        Af.at(x, 0, z, GRID, () => {
          for (const sx of [-.95, .95]) { Af.box(M.paint, '#1f5a3a', sx, .62, 0, .07, 1.05, 3.9); }
          Af.box(M.paint, '#1f5a3a', 0, .62, -1.95, 1.9, 1.05, .07); Af.box(M.matte, '#17191b', 0, .2, 0, 1.75, .06, 3.7);
          for (const sx of [-.95, .95]) { Af.cyl(M.paint, '#1f5a3a', sx, 1.35, 1.95, .05, 2.7); Af.ball(M.lit, sx < 0 ? '#3fd06a' : '#f4f4ec', sx, 2.82, 1.95, .2); }
          Af.box(M.paint, '#101214', 0, 2.35, 1.95, 1.9, .3, .06);
        });
      });
      // ---- street trees the survey has
      pts(DATA.trees).forEach(([x, z]) => { if (STRIPS.some(r => pip(x, z, r))) return; Af.cyl(M.matte, '#4a3a2c', x, 1.6, z, .12, 3.2); if (ctx.season === 'winter') for (let i = 0; i < 4; i++) { const a = i * 1.57 + x; Af.rod(M.matte, '#4a3a2c', [x, 2.8, z], [x + Math.cos(a) * 1.3, 5.2 + (i & 1) * .7, z + Math.sin(a) * 1.3], .05); } else Af.crown('#4f7a3a', x, 4.6, z, 1.7, 1.9); });

      // ---- the living street: cabs and cars on Seventh Avenue and the cross streets, people on the plazas
      const life = K.districts.life;
      if (life && ctx.has('traffic')) {
        // Broadway is a plaza below 47th Street from 2009: nothing drives on it there
        const lines = DRIVE.filter(d => d.av ? d === AVE : true).map(d => ({ pts: d.pts, lanes: d.av ? 4 : Math.min(2, d.lanes), cls: d.av, speed: d.av ? 9 : 6, half: d.av ? 8 : 5 }));
        life.traffic(G, ctx, { lines, cars: 110, taxi: .5, buses: 1, y: ctx.map ? .6 : .05 });
      }
      if (life && ctx.has('crowd')) {
        const walk = DATA.paths.map(p => pts(p[1])).filter(l => l.length > 1 && l.every(([x, z]) => Math.abs(toEU(x, z)[0] - eB(toEU(x, z)[1])) < 95)).map(l => ({ pts: l, half: 1.2 }));
        const stand = [];
        if (ctx.on(2008)) for (let i = 2; i < STEPS; i += 3) for (let j = 0; j < 7; j++) { if (R() < .5) continue; const lz = -TK.l / 2 + (i + .5) * TREAD, lx = -TK.w / 2 + .8 + j * (TK.w - 1.6) / 6, [x, z] = at2(TK.e - lx, TK.u + lz); stand.push([x, z, DOWN + (R() - .5) * .5, (i + 1) * RISE]); }
        for (let i = 0; i < 46; i++) { const [x, z] = at2(e7(110) - 12 - R() * 16, 82 + R() * 34); if (pip(x, z, DUFFY)) stand.push([x, z, R() * 6, gy]); }
        life.people(G, ctx, { paths: PLAZA.map(l => ({ pts: l, half: HALF - 1.2 })).concat(walk), walkers: year >= 2009 ? 420 : 300, stand, y: (x, z) => STRIPS.some(r => pip(x, z, r)) ? gy : (ctx.map ? gy : .17) });
      }
      // ---- night: the signs light the street (a few local lamps down the bowtie, no shadows)
      if (night && !ctx.phone) for (const [u, col] of [[120, '#ffd9c0'], [40, '#c0d8ff'], [-40, '#ffe0f0'], [-120, '#d0ffe8'], [-200, '#fff0c8']]) { const [x, z] = at2((eB(u) + e7(u)) / 2, u), l = new T.PointLight(col, 2.2, 150, 1.4); l.position.set(x, 16, z); G.add(l); }
    }
    A.finish(G, 'Times Square', true); Af.finish(G, 'Times Square details', false);
    anchors.signs = nAds; anchors.eB = eB; anchors.e7 = e7; anchors.at2 = at2; anchors.toEU = toEU;
    anchors.plaza = STRIPS; anchors.duffyRing = DUFFY;
    anchors.labels.push(['Duffy Square', ...at2(TK.e, TK.u - 26).reduce((a, v, i) => (i ? [a[0], 3, v] : [v]), [])]);
    return anchors;
  }

  const D0 = K.districts.register('times', { name: 'Times Square', at: DATA.at, r: 340, build });
  const grow = (ring, k) => { const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length; return ring.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * k, z + (z - cz) / d * k]; }); };
  K.districts.register('times', {
    name: 'Times Square', at: DATA.at, r: 340, build,
    footprint: [grow(TKR, 1.5).map(([x, z]) => D0.toLL(x, z))],      // the booth under the red steps is the district's own
    ground: STRIPS.concat([DUFFY]),
    budget: { near: 120000, far: 6000, phone: 55000 },
  });
})();
