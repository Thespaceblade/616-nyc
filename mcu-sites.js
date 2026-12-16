// 616 NYC • MCU buildings on real sites. One list, used by every scene's near and far city, the
// whole-city map and the front page: for a given year it says which real lots are replaced and what
// stands there instead. Load after city.js; the models (SANCTUM.model in scenes/sanctum-model.js,
// L.tower in towers.js) are looked up when a site is placed.
//
// A scene that builds a site itself keeps doing so: the registry stands back when the scene called
// SANCTUM.site(D) (the Bleecker Street scenes) or when one of its base() cuts covers the site (the
// 200 Park Avenue scenes). Nothing else is needed from a scene.
//
// window.MCU = { sites, at(year), place(key, S, D, opts), sanctum: {...}, tower: {...} }
window.MCU = (() => {
  'use strict';
  const T = THREE;
  const TODAY = 9999;

  // ---------------------------------------------------------------- 177A Bleecker Street
  // The Sanctum takes the two tenement lots of 177 and 175 Bleecker (survey lot ids below: the shared
  // city's reference point of each building, px * 65536 + pz). front: the middle of the frontage on the
  // property line; along: a point 20 m further down the front towards Sullivan Street (gives the
  // bearing in any scene's frame). Measured once from the survey by SANCTUM.site().
  const SANCTUM_SITE = {
    front: [40.7290225, -74.0006794], along: [40.728924, -74.0004806], W: 15.207, depth: 14,
    lots: [
      [[40.7292219, -74.0005119], [40.729173, -74.0005534], [40.7291703, -74.0005676], [40.7291278, -74.0006115], [40.7291251, -74.0006056], [40.7290817, -74.0006423], [40.7290718, -74.0006388], [40.7290229, -74.0006802], [40.72906, -74.0007549], [40.7291088, -74.0007134], [40.7291106, -74.0007004], [40.7291541, -74.0006636], [40.7291477, -74.0006518], [40.7291712, -74.0006316], [40.7291776, -74.0006435], [40.7291984, -74.0006257], [40.7292092, -74.0006269], [40.7292581, -74.0005854]],
      [[40.7291839, -74.0004349], [40.7291351, -74.0004764], [40.7291323, -74.0004918], [40.7291115, -74.0005095], [40.7291143, -74.0005155], [40.7290907, -74.0005356], [40.729088, -74.0005297], [40.7290446, -74.0005664], [40.7290347, -74.0005617], [40.7289858, -74.0006032], [40.7290229, -74.0006802], [40.7290718, -74.0006388], [40.7290736, -74.0006245], [40.729117, -74.000589], [40.7291097, -74.0005747], [40.7291333, -74.0005546], [40.7291405, -74.0005688], [40.7291613, -74.0005498], [40.729173, -74.0005534], [40.7292219, -74.0005119]],
    ],
  };
  // Where the Sanctum stands in a scene: front centre, bearing, and the street frame (t along the
  // front towards Sullivan, n back into the lot).
  function sanctumFrame(D) {
    const f = K.ll(D, ...SANCTUM_SITE.front), a = K.ll(D, ...SANCTUM_SITE.along);
    const L = Math.hypot(a[0] - f[0], a[1] - f[1]), t = [(a[0] - f[0]) / L, (a[1] - f[1]) / L], n = [t[1], -t[0]];
    return { x: f[0], z: f[1], t, n, ry: Math.atan2(-n[0], -n[1]), W: SANCTUM_SITE.W, depth: SANCTUM_SITE.depth,
      // the middle of the building, and a point lz metres out in front of the door
      mid: [f[0] + n[0] * SANCTUM_SITE.depth / 2, f[1] + n[1] * SANCTUM_SITE.depth / 2],
      out: lz => [f[0] - n[0] * lz, f[1] - n[1] * lz] };
  }
  // The one Sanctum (SANCTUM.model) on its lots: the modelled front block, the rest of both lots
  // behind it to a lower roof, and the glass of the Window of the Worlds.
  function placeSanctum(S, D, o = {}) {
    if (!window.SANCTUM) return null;
    const F = sanctumFrame(D), A = SANCTUM.kit(S), lit = o.glow ?? Math.max(.15, Math.min(.8, .2 + .3 * (o.lit ?? 1)));
    for (const lot of SANCTUM_SITE.lots) {
      const U = lot.map(ll => { const p = K.ll(D, ll[0], ll[1]); return [(p[0] - F.x) * F.t[0] + (p[1] - F.z) * F.t[1], (p[0] - F.x) * F.n[0] + (p[1] - F.z) * F.n[1]]; });
      const out = [];
      for (let i = 0; i < U.length; i++) {
        const a = U[i], b = U[(i + 1) % U.length], ia = a[1] >= F.depth, ib = b[1] >= F.depth;
        if (ia) out.push(a);
        if (ia !== ib) { const k = (F.depth - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, F.depth]); }
      }
      if (out.length >= 3) A.prism('brick', '#7a4234', out.map(([u, v]) => [F.x + F.t[0] * u + F.n[0] * v, F.z + F.t[1] * u + F.n[1] * v]), 0, 13.4, '#77736e');
    }
    let win = null;
    A.at(F.x, 0, F.z, F.ry, () => SANCTUM.model(A, { W: F.W, depth: F.depth, lit, night: o.night, open: o.open, far: !!o.far, onWindow: (disc, mat, r) => { win = { disc, mat, r }; } }));
    // The kit's instanced parts take their bounds from one unit shape at the origin: away from a scene's
    // centre they would be culled while in view.
    for (const mesh of A.finish(o.shadow !== false)) if (mesh.isInstancedMesh) mesh.frustumCulled = false;
    if (win) {
      const m = win.mat.clone(); m.emissiveIntensity = o.windowGlow ?? .12;
      const disc = new T.Mesh(win.disc, m), p = F.out(.43); disc.scale.setScalar(SANCTUM.SAN.winR);
      disc.position.set(p[0], SANCTUM.SAN.win[1], p[1]); disc.rotation.y = F.ry; S.add(disc);
      F.windowDisc = disc;
    }
    return F;
  }

  // ---------------------------------------------------------------- 200 Park Avenue
  // The MetLife Building's lot behind Grand Central, and what stands on it by year.
  const PARK200 = [40.75352, -73.97653];
  const TOWERS = [
    { from: 2012, to: 2012, variant: 'stark2012', sign: 'STARK', name: 'Stark Tower' },
    { from: 2013, to: 2016, variant: 'avengers', logo: true, name: 'Avengers Tower' },
    { from: 2017, to: 2026, variant: 'watchtower', name: 'The former Avengers Tower' },
    { from: 2027, to: TODAY, variant: 'newavengers', name: 'New Avengers Tower' },
  ];
  const towerAt = year => TOWERS.find(t => (year || TODAY) >= t.from && (year || TODAY) <= t.to) || null;
  function placeTower(S, D, o = {}) {
    const tw = towerAt(o.year), p = K.ll(D, ...PARK200); if (!tw || !window.L || !L.tower) return null;
    const d = Math.hypot(p[0], p[1]);
    // Deep in a scene's haze (the last quarter of its reach) it is a tall mass; the full model is
    // about 70,000 triangles.
    if (!o.full && d > .72 * (o.reach || 3600) && K.city.mass) {
      const ring = [[-38, -20], [38, -20], [38, 20], [-38, 20]].map(([u, v]) => { const c = Math.cos(K.GRID), s = Math.sin(K.GRID), x = p[0] + u * c + v * s, z = p[1] - u * s + v * c; return [D.c[0] - z / 110574, D.c[1] + x / (Math.cos(D.c[0] * Math.PI / 180) * 111320)]; });
      K.city.mass(S, D, { lit: o.lit ?? 1 }, [ring], 250, 2012, 200616);
      return { p, tw };
    }
    L.tower(S, p[0], p[1], { ry: K.GRID + Math.PI, variant: tw.variant, sign: tw.sign || null, logo: !!tw.logo, lit: (o.lit ?? 1) * .75 + .5 });
    return { p, tw };
  }

  // ---------------------------------------------------------------- the list
  const sites = [
    { key: 'sanctum', name: 'Sanctum Sanctorum', at: SANCTUM_SITE.front, from: 2000, to: TODAY, range: 1500,
      ids: [2126804465, 2127263221],
      owned: (S, D) => !!D._bleecker,
      // beyond a scene's near ring (and never on the map, which flies in close) the light version
      place: (S, D, ctx) => { const p = K.ll(D, ...SANCTUM_SITE.front); placeSanctum(S, D, { lit: ctx.lit, far: !ctx.full && Math.hypot(p[0], p[1]) > (ctx.near || 600) }); } },
    { key: 'park200', name: '200 Park Avenue', at: PARK200, from: 2012, to: TODAY, range: 9500,
      remove: [[PARK200[0], PARK200[1], 48]],
      place: (S, D, ctx) => { const p = K.ll(D, ...PARK200); if (Math.hypot(p[0], p[1]) <= (ctx.reach || 1e9)) placeTower(S, D, { lit: ctx.lit, year: ctx.year, full: ctx.full, reach: ctx.reach }); } },
  ];
  const at = year => sites.filter(s => (year || TODAY) >= s.from && (year || TODAY) <= s.to);
  if (window.K && K.city) K.city.registry = year => ({ late: at(year) });

  return { sites, at, TODAY, sanctum: { ...SANCTUM_SITE, frame: sanctumFrame, place: placeSanctum }, tower: { at: PARK200, towers: TOWERS, forYear: towerAt, place: placeTower } };
})();
