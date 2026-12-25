// 616 NYC — the shared city. One New York, cut into tiles, that every event sits in.
//
//   data/t/d/<i>_<j>.bin  500 m detail tiles: surveyed buildings, land, parks, roadbeds, sidewalks, trees
//   data/t/f/<i>_<j>.bin  2 km footprint tiles: outline + height of every building (the medium ring)
//   data/t/s/<i>_<j>.bin  4 km skyline tiles: everything 40 m and taller as measured sections
//   data/t/x/<i>_<j>.bin  4 km far tiles, citywide: every building as an oriented box
//   data/land.json        citywide ground (shared with the map)
//
// A scene names its origin (lat, lon). K.city.scene() loads the detail tiles around it and
// returns the same D the per-scene JSON files used to hold, in metres from that origin.
// K.city.around() then streams in the rest of the city out to the fog: the medium ring, the
// skyline, the far boxes and the far ground. Every building carries the year it was built and
// the year it came down; K.city.standing() is the one year filter for all layers.
// Tiles are cached once and shared by every scene and the map (tools/city/ builds them).
window.K.city = (() => {
  const T = THREE, { rng } = K;
  const LAT0 = 40.7128, LON0 = -74.0060, RAD = Math.PI / 180;
  const KX = Math.cos(LAT0 * RAD) * 111320, KZ = 110574, OFF = 32000;
  const DT = 500, FT = 2000, XT = 4000;
  const phone = () => Math.min(innerWidth, innerHeight) < 520 || innerWidth < 760;
  // Radii in metres from the scene origin. near: full surveyed detail. mid: real footprints.
  // far: boxes, never beyond full fog. sky: skyline towers.
  const cfg = () => phone()
    ? { near: 0, mid: 1300, far: 5200, low: 9, cache: 28e6 }
    : { near: 600, mid: 1900, far: 9500, low: 0, cache: 110e6 };

  // Scene origins: SC.<key>.data names one of these (they were the centres of data/s/<name>.json;
  // scene code is written in metres from them). r: detail radius. sky: towers a builder may look up.
  const SCENES = {
    battle: [40.75272, -73.97723, 700, 1800], rebirth: [40.67650, -74.01300, 520, 0],
    expo: [40.74610, -73.84485, 750, 0], harlem: [40.81002, -73.95005, 560, 0],
    times: [40.75800, -73.98550, 520, 1500], sanctum: [40.72906, -74.00057, 480, 1500],
    ferry: [40.68400, -74.02600, 1200, 3600], coney: [40.57450, -73.98100, 700, 0],
    village: [40.73082, -73.99754, 560, 1500], grc: [40.71150, -74.01550, 560, 1500],
    reveal: [40.75050, -73.99050, 560, 1500], liberty: [40.68925, -74.04450, 900, 4200],
    rockefeller: [40.75874, -73.97870, 480, 1500], gargantos: [40.75250, -73.98100, 480, 1500],
    kitchen: [40.76200, -73.99250, 480, 1500], expo43: [40.74610, -73.84485, 750, 0],
    centralpark: [40.77404, -73.97086, 650, 1600], queens: [40.71800, -73.84400, 450, 0],
    bridge: [40.84660, -73.92860, 700, 0],
  };
  // Areas several events share. Their tiles carry the LiDAR roof forms, and the street-level
  // detail pass (city-detail.js) reaches further from the origin of any scene inside one.
  const HOT = [
    ['Midtown East', 40.7527, -73.9772, 600], ['Times Square', 40.7580, -73.9855, 450],
    ['Greenwich Village', 40.7300, -73.9990, 500], ["Hell's Kitchen", 40.7620, -73.9925, 450],
    ['Lower Manhattan', 40.7120, -74.0140, 550], ['Forest Hills', 40.7180, -73.8440, 450],
    ['The harbour', 40.6870, -74.0350, 1200], ['Flushing Meadows', 40.7461, -73.8449, 750],
  ];
  const hot = (lat, lon) => HOT.find(([, a, b, r]) => Math.hypot((lon - b) * KX, (lat - a) * KZ) < r) || null;

  // ---------- the year filter, for every layer
  // built: construction year (0 unknown). gone: the year it was demolished (0: still standing).
  const standing = (built, gone, year) => !year || (!(gone && year >= gone) && !(built > year + .5));

  // ---------- MCU sites and period landmarks
  // sites(year) -> { remove: [[lat, lon, radius m]], rising: [[lat, lon, radius, height m]], place: [fn(S, D, ctx)] }
  // remove: real lots that must not show that year, in every layer. rising: lots under construction
  // that year, shown up to the given height although the year filter would hide them.
  // place: models to stand there (called by around() with ll() for the scene).
  // The MCU sites registry (mcu-sites.js) plugs in by setting K.city.registry = year => ({ late: [site] }).
  // A site is one MCU building on a real lot: { key, at: [lat, lon], range (m: only scenes this close
  // show it), ids: [pid] and/or remove: [[lat, lon, r]] (the real lots it replaces),
  // place(S, D, ctx) (stand the model there), owned(S, D, o) (optional: this scene builds its own) }.
  // A scene also owns a site when one of its base() cuts covers the site: then the registry leaves the
  // near city and the model to the scene. Everywhere else the real lots go, in every layer, and the model stands.
  let registry = null;
  function sites(year) {
    const out = { remove: [], rising: [], place: [], late: [], cover: [] };
    for (const src of [period, registry, window.K.districts?.sites]) { // districts.js: built areas of the city
      const s = src && src(year); if (!s) continue;
      for (const k in out) if (s[k]) out[k].push(...s[k]);
    }
    return out;
  }
  // One World Trade Center and 4 WTC while they rose (steel height by spring of each year).
  const RISING = [
    [40.71274, -74.01338, 70, { 2010: 95, 2011: 250, 2012: 387, 2013: 417 }],
    [40.71040, -74.01190, 60, { 2011: 90, 2012: 285 }],
  ];
  function period(year) {
    if (!year) return null;
    const rising = [];
    for (const [lat, lon, r, by] of RISING) if (by[year]) rising.push([lat, lon, r, by[year]]);
    const place = [];
    for (const h of HISTORIC) if (year >= h.from && year < h.to) place.push((S, D, ctx) => h.build(S, D, ctx, h));
    return { rising, place };
  }

  // Landmarks on the skyline then and gone now. Today's survey cannot bring these back, so they are
  // built by hand: massing from the record, in the site's facade materials. [w, d, base, top] boxes in
  // metres about the lot centre, x along the street front; ry turns the lot to its street.
  // Offsets are metres from the Singer lot at Broadway and Liberty St: u toward Broadway (east-south-east,
  // along the cross streets), v down Broadway (south-south-west). Church St is at u = -117, Cortlandt St at v = -86.
  const DOWNTOWN = .497, SINGER = [40.70958, -74.01058];
  const HISTORIC = [
    { // Singer Building, 149 Broadway at Liberty St. Ernest Flagg, 1908-1968. 186.6 m to the lantern.
      // 14-storey base, a 19.8 m square shaft of 35 floors in red brick and bluestone, bulbous mansard dome.
      name: 'Singer Building', from: 1908, to: 1968, at: SINGER, ry: DOWNTOWN, build: singer,
    },
    { // City Investing Building, 165 Broadway. Francis Kimball, 1908-1968. 148 m, 33 floors: a white
      // terracotta slab the length of Cortlandt St wrapped behind the Singer, gabled centre and copper mansard.
      name: 'City Investing Building', from: 1908, to: 1968, at: SINGER, ry: DOWNTOWN, build: cityInvesting,
    },
    { // Hudson Terminal, 30 and 50 Church St. Clinton & Russell, 1909-1972. Twin 22-storey office
      // blocks (84 m) over the H&M tube station, joined by a bridge over Dey St; later the WTC site.
      name: 'Hudson Terminal', from: 1909, to: 1972, at: SINGER, ry: DOWNTOWN, build: hudsonTerminal,
    },
  ];
  function landmarkKit(S, D, ctx, h, style) {
    const [x, z] = K.ll(D, h.at[0], h.at[1]), c = Math.cos(h.ry), s = Math.sin(h.ry);
    const walls = new K.Batch(), roofs = new K.Batch(), g = new T.Group();
    g.name = h.name;
    return {
      x, z, g,
      box(w, d, y0, y1, ox = 0, oz = 0) { walls.box(x + ox * c - oz * s, z + ox * s + oz * c, w, d, y0, y1 - y0, h.ry, 0, roofs); },
      at: (ox, oz) => [x + ox * c - oz * s, z + ox * s + oz * c],
      mesh(geo, mat, ox, y, oz) { const m = new T.Mesh(geo, mat); m.position.set(x + ox * c - oz * s, y, z + ox * s + oz * c); m.rotation.y = -h.ry; g.add(m); return m; },
      finish(roof = '#5a5650') {
        g.add(walls.mesh(K.facadeMat(style, ctx.lit), false), roofs.mesh(K.std(roof, .9), false));
        S.add(g); return g;
      },
    };
  }
  function singer(S, D, ctx, h) {
    const A = landmarkKit(S, D, ctx, h, 'red');
    // The base: the old Singer and Bourne buildings raised to 14 floors along Broadway and Liberty.
    A.box(36, 38, 0, 50); A.box(26, 34, 0, 50, -31, 2); A.box(33, 35, 50, 57);
    // The shaft: 19.8 m square from the 14th to the 35th floor, then the belt course.
    const u = 5, v = 3;
    A.box(19.8, 19.8, 57, 149.5, u, v); A.box(21.6, 21.6, 149.5, 153, u, v);
    const slate = K.std('#3d4a48', .55, .25), copper = K.std('#5f8a78', .5, .3), stone = K.std('#b9ad98', .8);
    // The dome: a four-sided bulbous mansard, 16 m, with bull's-eye dormers, then the lantern and flagstaff.
    const pts = [[11.2, 0], [12.6, 3.2], [12.9, 6.5], [11.8, 10], [8.6, 13.2], [5.2, 15.2], [3.4, 16]].map(p => new T.Vector2(...p));
    A.mesh(new T.LatheGeometry(pts, 4, Math.PI / 4), slate, u, 153, v).scale.set(1.23, 1, 1.23);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, m = A.mesh(new T.CylinderGeometry(2.1, 2.1, 1.2, 14), copper, u + Math.sin(a) * 10.6, 159.5, v + Math.cos(a) * 10.6); m.rotation.set(Math.PI / 2, -h.ry + a, 0, 'YXZ'); }
    A.mesh(new T.CylinderGeometry(3.3, 3.9, 9, 8), stone, u, 173.5, v);
    A.mesh(new T.SphereGeometry(3.5, 12, 8, 0, 6.3, 0, 1.6), copper, u, 178, v);
    A.mesh(new T.CylinderGeometry(.9, 1.5, 5, 8), copper, u, 183.5, v);
    A.mesh(new T.CylinderGeometry(.12, .2, 18, 5), K.std('#d8d2c4', .5, .4), u, 195, v);
    return A.finish('#4e4a45');
  }
  function cityInvesting(S, D, ctx, h) {
    const A = landmarkKit(S, D, ctx, h, 'white');
    // An F in plan: the long wing on Cortlandt St with a narrow front on Broadway, two arms
    // reaching toward Liberty St on the Church St side. 26 floors to the cornice.
    A.box(100, 30, 0, 104, -52, -66); A.box(22, 11, 0, 104, 7, -74);
    A.box(30, 60, 0, 104, -94, -22); A.box(24, 34, 0, 96, -58, -36);
    // The centre pavilion rises seven more floors to steep gables and a copper mansard with cupola.
    A.box(34, 27, 104, 128, -52, -66);
    const copper = K.std('#5d8572', .5, .3), geo = new T.CylinderGeometry(4, 21.5, 15, 4, 1); geo.rotateY(Math.PI / 4);
    A.mesh(geo, copper, -52, 135.5, -66).scale.set(1.12, 1, .9);
    A.mesh(new T.CylinderGeometry(2.4, 2.9, 5, 8), K.std('#c9c0ae', .8), -52, 145.5, -66);
    return A.finish('#56524c');
  }
  function hudsonTerminal(S, D, ctx, h) {
    const A = landmarkKit(S, D, ctx, h, 'brown');
    // South block (Cortlandt to Dey, 50 Church) and north block (Dey to Fulton, 30 Church), west of
    // Church St: each about 47 x 55 m, 22 floors, a light court opening on Church St, a top-floor arcade.
    for (const v of [-126, -196]) {
      A.box(47, 55, 0, 12, -150, v); A.box(47, 17, 12, 79, -150, v - 19); A.box(47, 17, 12, 79, -150, v + 19); A.box(17, 55, 12, 79, -165, v);
      A.box(49, 19, 79, 83.8, -150, v - 19); A.box(49, 19, 79, 83.8, -150, v + 19);
    }
    A.box(6, 15, 9, 14, -140, -161); // the bridge over Dey St
    return A.finish('#4b4742');
  }

  // ---------- tiles
  // Deploys stamp one hash of data/ into V616 (tools/stamp.mjs): the files may then be cached for good.
  const dv = url => window.V616 && V616.d ? url + '?v=' + V616.d : url;
  let indexP;
  function index() {
    if (!indexP) indexP = fetch(dv('data/t/index.json')).then(r => { if (!r.ok) throw new Error('city index HTTP ' + r.status); return r.json(); })
      .then(ix => { for (const k of ['d', 'f', 's', 'x']) ix[k] = new Set((ix[k] || '').split(' ')); return ix; })
      .catch(e => { indexP = null; throw e; });
    return indexP;
  }
  const cache = new Map(); // url -> { p: Promise<Uint8Array>, size, t }
  let clock = 0, cached = 0;
  async function inflate(buf) {
    const u = new Uint8Array(buf);
    if (u[0] !== 0x1f || u[1] !== 0x8b) return u;
    return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  function tile(url, onBytes) {
    let e = cache.get(url);
    if (!e) {
      e = { size: 0, t: 0 };
      e.p = fetch(dv(url)).then(async r => {
        if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
        let buf;
        if (onBytes && r.body) {
          const rd = r.body.getReader(), parts = []; let n = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
          buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
        } else buf = await r.arrayBuffer();
        const u = await inflate(buf);
        e.size = u.length; cached += u.length; trim();
        return u;
      }).catch(err => { cache.delete(url); throw err; });
      cache.set(url, e);
    }
    e.t = ++clock;
    return e.p;
  }
  // Keep the most recently used tiles. Scenes hold their own built geometry, not these bytes.
  function trim() {
    const cap = cfg().cache; if (cached <= cap) return;
    for (const [url, e] of [...cache].sort((a, b) => a[1].t - b[1].t)) {
      if (cached <= cap * .8) break;
      if (!e.size || e.t > clock - 6) continue;
      cache.delete(url); cached -= e.size;
    }
  }
  const span = (lo, hi, size) => { const a = []; for (let i = Math.floor((lo + OFF) / size); i <= Math.floor((hi + OFF) / size); i++) a.push(i); return a; };
  function ring(cx, cz, r, size, have) { // tiles of a grid touching a circle
    const out = [];
    for (const i of span(cx - r, cx + r, size)) for (const j of span(cz - r, cz + r, size)) {
      const x = Math.max(i * size - OFF, Math.min(cx, (i + 1) * size - OFF)), z = Math.max(j * size - OFF, Math.min(cz, (j + 1) * size - OFF));
      if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r && have.has(i + '_' + j)) out.push(i + '_' + j);
    }
    return out;
  }

  // ---------- reading (tools/city/frame.py writes): zigzag varints, coordinates as deltas in decimetres
  class Reader {
    constructor(b, F, o = 4) { this.b = b; this.o = o; this.F = F; this.x = 0; this.z = 0; }
    u() { const b = this.b; let v = 0, m = 1, c; do { c = b[this.o++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; }
    s() { const v = this.u(); return v % 2 ? -(v + 1) / 2 : v / 2; }
    start(i, j, size) { this.x = (i * size - OFF) * 10; this.z = (j * size - OFF) * 10; }
    pt(out) { const F = this.F; this.x += this.s(); this.z += this.s(); out.push(Math.round((this.x - F.gx10) * F.k), Math.round(this.z - F.gz10)); }
    ring() { const n = this.u(), out = []; for (let i = 0; i < n; i++) this.pt(out); return out; }
    poly() { const n = this.u(), out = []; for (let i = 0; i < n; i++) out.push(this.ring()); return out; }
    polys(into) { const n = this.u(); for (let i = 0; i < n; i++) { const p = this.poly(); if (into && p.length && p[0].length >= 6) into.push(p); } }
    face() { const n = this.u(), out = []; let y = 0; for (let i = 0; i < n; i++) { this.pt(out); y += this.s(); out.push(y); } return out; }
    faces() { const n = this.u(), out = []; for (let i = 0; i < n; i++) out.push(this.face()); return out; }
    // Most walls hang from one roof edge: the edge and the heights of their two feet.
    walls(roofs) {
      const n = this.u(), out = []; let last = 0;
      for (let k = 0; k < n; k++) {
        const code = this.u();
        if (!code) { out.push(this.face()); continue; }
        const orient = (code - 1) & 1, d = (code - 1) >> 1, f = roofs[last += this.s()], i = this.u(), ya = this.u(), yb = this.u();
        const m = f.length / 3, p = 3 * (d ? (i + 1) % m : i), q = 3 * (d ? i : (i + 1) % m);
        out.push(orient ? [f[p], f[p + 1], f[p + 2], f[q], f[q + 1], f[q + 2], f[q], f[q + 1], yb, f[p], f[p + 1], ya]
          : [f[p], f[p + 1], ya, f[q], f[q + 1], yb, f[q], f[q + 1], f[q + 2], f[p], f[p + 1], f[p + 2]]);
      }
      return out;
    }
    sections() { const n = this.u(), out = []; for (let i = 0; i < n; i++) { const lo = this.u(), hi = this.u(); out.push([lo, hi, ...this.poly()]); } return out; }
    text() { const n = this.u(), s = String.fromCharCode(...this.b.subarray(this.o, this.o + n)); this.o += n; return s; }
  }
  const frame = (lat, lon) => {
    const gx = (lon - LON0) * KX, gz = -(lat - LAT0) * KZ, k = Math.cos(lat * RAD) / Math.cos(LAT0 * RAD);
    return { lat, lon, gx, gz, k, gx10: gx * 10, gz10: gz * 10 };
  };
  // Every layer sorts a building by the same reference point P (whole metres), so the rings never overlap.
  const dist2 = (F, px, pz) => (px + .5 - OFF - F.gx) ** 2 + (pz + .5 - OFF - F.gz) ** 2;

  // One building record into D (the shape lib.js realCity reads).
  function push(D, F, h, y0, y1, px, pz, rings, model) {
    D.b.push([h, y0, ...rings]); D.m.push(model); D.gone.push(y1); D.pid.push(px * 65536 + pz);
  }
  function emptyD(F, r) {
    return { c: [F.lat, F.lon], r, b: [], m: [], gone: [], pid: [], land: [], parks: [], road: [], walk: [], tr: [], trg: [], shared: true, frame: F };
  }
  // Applies the registry: which records are out this year, and how tall a rising tower stands.
  const loc = ([lat, lon, r, h]) => [(lon - LON0) * KX + OFF, -(lat - LAT0) * KZ + OFF, r * r, h];
  const inRange = F => s => Math.hypot((s.at[1] - LON0) * KX - F.gx, -(s.at[0] - LAT0) * KZ - F.gz) <= (s.range || 1e9);
  // near: the scene's own detail keeps the lots of MCU sites (a scene that builds its own needs them);
  // realCity drops them through nearOut() unless the scene owns the site.
  // everywhere: the whole-city map shows every site, whatever its range.
  function ruler(F, year, near, everywhere) {
    const s = sites(year), late = everywhere ? s.late : s.late.filter(inRange(F)), act = near ? [] : late;
    const remove = s.remove.concat(...act.map(a => a.remove || [])).map(loc), rising = s.rising.map(loc);
    const ids = new Set(act.flatMap(a => a.ids || []));
    return {
      place: s.place, late,
      removed: (px, pz) => ids.has(px * 65536 + pz) || remove.some(([x, z, r2]) => (px + .5 - x) ** 2 + (pz + .5 - z) ** 2 < r2) || s.cover.some(f => f(px, pz)),
      rise: (px, pz) => { for (const [x, z, r2, h] of rising) if ((px + .5 - x) ** 2 + (pz + .5 - z) ** 2 < r2) return h; return 0; },
    };
  }
  // A tower under construction: its measured sections up to the height reached.
  function clipSections(secs, top) {
    const out = [];
    for (const [lo, hi, ...rings] of secs) if (lo < top) out.push([lo, Math.min(hi, top), ...rings]);
    return out;
  }

  function readDetail(u8, D, F, near2, rule, year) {
    const r = new Reader(u8, F), i = r.u(), j = r.u(), n = r.u();
    r.start(i, j, DT);
    for (let k = 0; k < n; k++) {
      const px = r.u(), pz = r.u(), h = r.u(), y0 = r.u(), y1 = r.u(), flag = r.u(), rings = r.poly();
      let roofs = null, walls = null, secs = null, lidar = 0;
      if (flag & 1) { roofs = r.faces(); walls = r.walls(roofs); }
      if (flag & 2) { const m = r.u(); lidar = r.u(); secs = []; for (let q = 0; q < m; q++) { const lo = r.u(), hi = r.u(); secs.push([lo, hi, ...r.poly()]); } }
      if (dist2(F, px, pz) > near2 || rule.removed(px, pz) || !rings.length) continue;
      let model = flag & 1 ? [roofs, walls] : flag & 2 ? [[], []] : null, top = h, built = y0;
      if (secs) { model.push(secs); if (lidar) model.push('lidar'); }
      if (!standing(y0, y1, year)) {
        const up = rule.rise(px, pz) * 10; if (!up || y1) continue;
        top = Math.min(h, up); built = year; model = top < h ? [[], [], [[0, top, ...rings]]] : model;
      }
      push(D, F, top, built, y1, px, pz, rings, model);
    }
    r.polys(D.land); r.polys(D.parks); r.polys(D.road); r.polys(D.walk);
    const nt = r.u(), names = []; for (let q = r.u(); q > 0; q--) names.push(r.text());
    const map = names.map(g => { let ix = D.trg.indexOf(g); if (ix < 0) ix = D.trg.push(g) - 1; return ix; });
    for (let q = 0; q < nt; q++) { r.pt(D.tr); D.tr.push(r.u(), map[r.u()]); }
  }
  // Skyline towers between two radii from the origin.
  function readSky(u8, D, F, in2, out2, rule, year) {
    const r = new Reader(u8, F), i = r.u(), j = r.u(), n = r.u();
    r.start(i, j, XT);
    for (let k = 0; k < n; k++) {
      const px = r.u(), pz = r.u(), h = r.u(), y0 = r.u(), y1 = r.u(), flag = r.u(), rings = r.poly(), secs = r.sections();
      let model = flag & 1 ? [[], [], secs] : null, top = h, built = y0;
      const d = dist2(F, px, pz), far = d > 4e6;
      if (flag & 2) { const roofs = r.faces(), walls = r.walls(roofs); if (!(far && model)) model = [roofs, walls]; }
      // Past 2 km a tower is its silhouette: outlines to 1.5 m, and no bulkheads or parapet steps.
      if (far && model && model[2]) model = [[], [], thin(model[2])];
      if (d <= in2 || d > out2 || rule.removed(px, pz) || !rings.length) continue;
      if (!y0 && year && year < 1960) continue; // an undated tower is a recent one: not on a period skyline
      if (!standing(y0, y1, year)) {
        const up = rule.rise(px, pz) * 10; if (!up || y1) continue;
        top = Math.min(h, up); built = year; model = [[], [], clipSections(secs, top)];
      }
      push(D, F, top, built, y1, px, pz, rings, model);
    }
  }
  function thin(secs) {
    const out = [];
    for (const [low, high, ...rings] of secs) {
      const keep = rings.map(rg => slim(rg, 15)).filter(rg => rg.length >= 6 && (high - low >= 40 || ringArea(rg) >= 6000));
      if (keep.length) out.push([low, high, ...keep]);
    }
    return out.length ? out : secs;
  }
  // Douglas-Peucker on a closed ring of flat [x, z] decimetres; tol in decimetres.
  function slim(rg, tol) {
    const n = rg.length / 2; if (n <= 4) return rg;
    // split at the vertex farthest from the first, simplify both halves
    let far = 0, best = -1;
    for (let i = 1; i < n; i++) { const d = (rg[2 * i] - rg[0]) ** 2 + (rg[2 * i + 1] - rg[1]) ** 2; if (d > best) { best = d; far = i; } }
    const keep = new Uint8Array(n + 1); keep[0] = keep[far] = keep[n] = 1;
    const X = i => rg[2 * (i % n)], Z = i => rg[2 * (i % n) + 1], t2 = tol * tol, stack = [[0, far], [far, n]];
    while (stack.length) {
      const [a, b] = stack.pop(); if (b - a < 2) continue;
      const ax = X(a), az = Z(a), dx = X(b) - ax, dz = Z(b) - az, L = dx * dx + dz * dz || 1;
      let m = -1, at = 0;
      for (let i = a + 1; i < b; i++) { const px = X(i) - ax, pz = Z(i) - az, cr = px * dz - pz * dx, d = L === 1 && !dx && !dz ? px * px + pz * pz : cr * cr / L; if (d > m) { m = d; at = i; } }
      if (m > t2) { keep[at] = 1; stack.push([a, at], [at, b]); }
    }
    const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(rg[2 * i], rg[2 * i + 1]);
    return out.length >= 6 ? out : rg;
  }
  const ringArea = rg => { let s = 0; for (let i = 0, n = rg.length; i < n; i += 2) s += rg[i] * rg[(i + 3) % n] - rg[(i + 2) % n] * rg[i + 1]; return Math.abs(s) / 2; };
  function readFoot(u8, D, F, in2, out2, rule, year) {
    const r = new Reader(u8, F), i = r.u(), j = r.u(), n = r.u();
    r.start(i, j, FT);
    for (let k = 0; k < n; k++) {
      const px = r.u(), pz = r.u(), h = r.u(), y0 = r.u(), y1 = r.u(), rg = r.ring(), d = dist2(F, px, pz);
      if (d <= in2 || d > out2 || !standing(y0, y1, year) || rule.removed(px, pz) || rg.length < 6) continue;
      // Seen from over half a kilometre: outlines to the nearest metre or so, and no garden sheds.
      const out = slim(rg, d > 1.44e6 ? 20 : 12);
      if (out.length < 6 || (h < 45 && ringArea(out) < 2500)) continue; // under 4.5 m tall and 25 m2
      push(D, F, h, y0, y1, px, pz, [out], null);
    }
  }

  const owned = (s, S, D, o) => {
    if (s.owned && s.owned(S, D, o || {})) return true;
    const p = K.ll(D, s.at[0], s.at[1]);
    return ((o && o.cut) || []).some(([x, z, r]) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r);
  };
  // For realCity: which lots of this piece of city an MCU site replaces (null when none). pid when the
  // record has one, else its centre in scene metres.
  function nearOut(S, D, o, year) {
    const F = D.frame || (D.c && frame(D.c[0], D.c[1])); if (!F) return null;
    const act = sites(year).late.filter(inRange(F)).filter(s => !owned(s, S, D, o)); if (!act.length) return null;
    const ids = new Set(act.flatMap(a => a.ids || [])), remove = [].concat(...act.map(a => a.remove || [])).map(loc);
    const lotsAt = act.filter(a => a.ids).map(a => K.ll(D, a.at[0], a.at[1]));
    return (pid, cx, cz) => {
      if (pid != null) { if (ids.has(pid)) return true; const px = Math.floor(pid / 65536) + .5, pz = pid % 65536 + .5; return remove.some(([x, z, r2]) => (px - x) ** 2 + (pz - z) ** 2 < r2); }
      const gx = cx / F.k + F.gx + OFF, gz = cz + F.gz + OFF;
      return remove.some(([x, z, r2]) => (gx - x) ** 2 + (gz - z) ** 2 < r2) || lotsAt.some(p => (cx - p[0]) ** 2 + (cz - p[1]) ** 2 < 30);
    };
  }
  // A plain mass on given lots, in the far city's materials: a stand-in for a model too far to tell.
  function mass(S, D, ctx, rings, h, year, pid) {
    const part = emptyD(D.frame, 0);
    part.b.push([Math.round(h * 10), year || 0, ...rings.map(r => r.flatMap(([lat, lon]) => K.ll(D, lat, lon).map(v => Math.round(v * 10))))]);
    part.m.push(null); part.gone.push(0); part.pid.push(pid || 1);
    return K.realCity(S, part, { lit: ctx.lit, year: 0, far: true });
  }

  // ---------- a scene's data
  // def.data names a scene origin above, or a file in data/s/ that a builder still owns (rebirth43).
  // def.at = [lat, lon] and def.r place a scene anywhere else in the city.
  async function scene(def, key, onBytes) {
    const at = def.at ? [def.at[0], def.at[1], def.r || 600, def.sky || 1500] : SCENES[def.data];
    if (!at) {
      const res = await fetch(dv(`data/s/${def.data}.json`));
      if (!res.ok) throw new Error(def.data + ' HTTP ' + res.status);
      const D = await res.json();
      D.frame = frame(D.c[0], D.c[1]); D.own = true; D.shared = true; D.rect = D.window; D.key = key;
      index().catch(() => {});
      return D;
    }
    const [lat, lon, r0, sky0] = at, C = cfg(), F = frame(lat, lon), ix = await index();
    const year = def.year ?? SC?._year?.[key], rule = ruler(F, year, true);
    const near = Math.max(r0, def.near ?? C.near), sky = Math.max(near, def.sky ?? sky0);
    const dn = [], rect = [Infinity, Infinity, -Infinity, -Infinity];
    for (const i of span(F.gx - near, F.gx + near, DT)) for (const j of span(F.gz - near, F.gz + near, DT)) {
      rect[0] = Math.min(rect[0], i * DT - OFF); rect[1] = Math.min(rect[1], j * DT - OFF);
      rect[2] = Math.max(rect[2], (i + 1) * DT - OFF); rect[3] = Math.max(rect[3], (j + 1) * DT - OFF);
      if (ix.d.has(i + '_' + j)) dn.push(i + '_' + j);
    }
    const sn = sky > near ? ring(F.gx, F.gz, sky, XT, ix.s) : [];
    let got = 0; const count = n => { got += n; onBytes && onBytes(got); };
    const [dt, st] = await Promise.all([
      Promise.all(dn.map(k => tile(`data/t/d/${k}.bin`, count))),
      Promise.all(sn.map(k => tile(`data/t/s/${k}.bin`, count))),
    ]);
    const D = emptyD(F, near);
    // K.breathe (engine.js) lets a frame through between tiles when something is on screen.
    for (const u8 of dt) { readDetail(u8, D, F, near * near, rule, year); await K.breathe?.(); }
    D.nearCount = D.b.length;
    for (const u8 of st) { readSky(u8, D, F, near * near, sky * sky, rule, year); await K.breathe?.(); }
    // Trees beyond the street-detail range are never planted.
    const tr = []; for (let i = 0; i < D.tr.length; i += 4) if (Math.hypot(D.tr[i], D.tr[i + 1]) < 7000) tr.push(D.tr[i], D.tr[i + 1], D.tr[i + 2], D.tr[i + 3]);
    D.tr = tr;
    // The block of detail tiles, in scene metres: the far ground leaves it to the near ground.
    D.rect = [(rect[0] - F.gx) * F.k, rect[1] - F.gz, (rect[2] - F.gx) * F.k, rect[3] - F.gz];
    D.near = near; D.sky = sky; D.year = year; D.key = key;
    // Roadbeds and sidewalks are cut where tiles meet. Those cuts are not kerbs.
    const on = v => Math.abs(v - Math.round(v / DT) * DT) < .16;
    D.seam = (x, z, a, b) => {
      const u = x / F.k + F.gx, v = a / F.k + F.gx, p = z + F.gz, q = b + F.gz;
      return (on(u) && on(v) && Math.abs(u - v) < .3) || (on(p) && on(q) && Math.abs(p - q) < .3);
    };
    D.hot = hot(lat, lon);
    window.K.districts?.claim(D, year);
    return D;
  }

  // ---------- the rest of the city, streamed in around a built scene
  // o: { lit, night, year, cut: [[x, z, r]], filter(x, z, h, y), near, sky, land: {land, park} }
  function around(S, D, o = {}) {
    if (!D?.frame || S.cityRest) return S.cityRest;
    const live = () => !S.disposed;
    const dispose = S.dispose; S.dispose = () => { S.disposed = true; dispose(); };
    let openFirst, start;
    S.cityFirst = new Promise(r => { openFirst = r; });
    const go = new Promise(r => { start = r; }); S.cityGo = start;
    S.cityRest = (async () => {
      const ix = await index(); if (S.built) { await S.built; await K.slice?.(true); } if (!live()) return;   // a sliced builder may not be done yet: wait, then a frame
      const C = cfg(), F = D.frame, year = o.year ?? S.year, rule = ruler(F, year);
      const near = o.near ?? D.near ?? D.r ?? 600, sky = Math.max(near, o.sky ?? D.sky ?? near);
      const fog = S.scene.fog, reach = Math.max(near, Math.min(C.far, (fog?.far || 3000) + 150)); // nothing shows past full fog
      const mid = Math.min(Math.max(near, o.mid ?? C.mid), reach);
      // Night mode for the far layers: across water a skyline is its windows. o.night scales the window
      // light of the medium ring, skyline and far boxes (default 1.6 when the scene is lit as night, lit > 1).
      const lit = o.lit ?? 1, night = o.night ?? (lit > 1 ? 1.6 : 1);
      const ctx = { lit: lit * night, year, F, near, mid, reach, cut: o.cut || [], filter: o.filter };
      const group = new T.Group(); group.name = 'The city beyond'; S.add(group);
      const add = obj => { if (live() && obj) { group.add(obj); S.add(group); } };
      // Far ground first: it closes the horizon, and it is all the first frame waits for.
      const first = ground(S, D, ctx, o.land || {}).then(add).catch(e => console.warn('far ground', e));
      first.then(openFirst);
      // Period landmarks and registry models for this year.
      for (const f of rule.place) { try { f(S, D, ctx); } catch (e) { console.warn('city site', e); } }
      for (const s of rule.late) { try { if (!owned(s, S, D, o)) s.place(S, D, ctx); } catch (e) { console.warn('city site', s.key, e); } }
      // Everything else downloads now but is only built once the scene is on screen (S.cityGo, called by
      // the engine after its first frame), one tile per frame, nearest layer first: skyline, ring, far boxes.
      const mats = new Map(), sub = { ...o, lit: ctx.lit, year, far: true, materials: mats };
      const fk = ring(F.gx, F.gz, mid, FT, ix.f), have = new Set(fk);
      const work = [];
      const get = (path, build) => { const p = tile(path).catch(e => { console.warn('city tile', path, e); return null; }); work.push(async () => { const u8 = await p; if (u8 && live()) await build(u8); }); };
      // A tile is built in steps (engine.js K.steps, a frame's share at a time), then drawn out of sight and shown
      // (K.stage: its programs built off the frame first, then a few of its parts a frame).
      const show = (obj, into) => {
        if (!obj || !live()) return obj;
        into(obj); K.stage?.(S, obj);
        return obj;
      };
      const city = async part => {
        let g = null; const S2 = Object.create(S); S2.add = o => { g = o; };
        if (K.realCityParts && K.steps) await K.steps(K.realCityParts(S2, part, sub)); else K.realCity(S2, part, sub);
        return show(g, o => S.add(o));
      };
      for (const k of ring(F.gx, F.gz, reach, XT, ix.s)) get(`data/t/s/${k}.bin`, async u8 => {
        const part = emptyD(F, 0); readSky(u8, part, F, sky * sky, reach * reach, rule, year);
        await K.slice?.();
        if (part.b.length) { const g = await city(part); if (g) g.userData.layer = 'skyline'; }
      });
      for (const k of fk) get(`data/t/f/${k}.bin`, async u8 => {
        const part = emptyD(F, 0); readFoot(u8, part, F, near * near, mid * mid, rule, year);
        await K.slice?.();
        if (part.b.length) await city(part);
      });
      const material = boxMaterial(ctx.lit);
      for (const k of ring(F.gx, F.gz, reach, XT, ix.x)) get(`data/t/x/${k}.bin`, u8 => show(boxes(u8, k, ctx, have, rule, material, C), add));
      await Promise.race([go, new Promise(r => setTimeout(r, 4000))]);
      const frame = () => new Promise(r => { const t = setTimeout(r, 60); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { clearTimeout(t); r(); }); });
      for (const job of work) { if (!live()) return; try { await job(); } catch (e) { console.warn('city tile', e); } await frame(); }
      await first;
    })().catch(e => console.warn('city', e)).finally(() => openFirst());
    return S.cityRest;
  }

  // ---------- far boxes
  const boxGeo = (() => {
    let g; return () => {
      if (!g) { g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i >= 24)); K.shared(g); }
      return g;
    };
  })();
  function columns(u8) {
    const n = new DataView(u8.buffer, u8.byteOffset + 4, 4).getUint32(0, true), b = u8.buffer.slice(u8.byteOffset + 12, u8.byteOffset + u8.length);
    const u16 = k => new Uint16Array(b, k * 2 * n, n), u8c = k => new Uint8Array(b, 10 * n + k * n, n);
    return { n, px: u16(0), pz: u16(1), w: u16(2), d: u16(3), h: u16(4), ang: u8c(0), y0: u8c(1), y1: u8c(2), tall: u8c(3) };
  }
  function boxes(u8, key, ctx, haveFoot, rule, material, C) {
    const [ti, tj] = key.split('_').map(Number), c = columns(u8), F = ctx.F;
    const near2 = ctx.near ** 2, mid2 = ctx.mid ** 2, reach2 = ctx.reach ** 2, year = ctx.year;
    const M = [], col = [], roof = [], look = { rgb: [0, 0, 0], roof: [0, 0, 0] };
    const lo = [Infinity, Infinity], hi = [-Infinity, 0, -Infinity];
    const mass = new Map(), merge2 = Math.max(ctx.mid, Math.min(2500, .55 * ctx.reach)) ** 2, hazy2 = Math.max(merge2, (.7 * ctx.reach) ** 2);
    const put = (x, z, w, d, h, ang, pid, y0) => {
      const a = ang / 255 * Math.PI, cs = Math.cos(a), sn = Math.sin(a);
      M.push(cs * w, 0, sn * w, 0, 0, h, 0, 0, -sn * d, 0, cs * d, 0, x, 0, z, 1);
      K.lotLook(pid, h, y0, year, look);
      col.push(look.rgb[0], look.rgb[1], look.rgb[2], look.cw); roof.push(look.roof[0], look.roof[1], look.roof[2]);
      const r = (w + d) / 2;
      lo[0] = Math.min(lo[0], x - r); lo[1] = Math.min(lo[1], z - r); hi[0] = Math.max(hi[0], x + r); hi[1] = Math.max(hi[1], h); hi[2] = Math.max(hi[2], z + r);
    };
    for (let i = 0; i < c.n; i++) {
      if (c.tall[i]) continue; // the skyline tiles draw these
      const px = c.px[i] + ti * XT, pz = c.pz[i] + tj * XT, d2 = dist2(F, px, pz);
      if (d2 <= near2 || d2 > reach2) continue;
      if (d2 <= mid2 && haveFoot.has(Math.floor(px / FT) + '_' + Math.floor(pz / FT))) continue;
      const y0 = c.y0[i] ? c.y0[i] + 1799 : 0, y1 = c.y1[i] ? c.y1[i] + 1799 : 0;
      if (!standing(y0, y1, year) || rule.removed(px, pz)) continue;
      const h = c.h[i] / 4, w = c.w[i] / 4, d = c.d[i] / 4;
      const area = w * d;
      if (h < C.low) continue;
      const x = (px + .5 - OFF - F.gx) * F.k, z = pz + .5 - OFF - F.gz;
      if (ctx.cut.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) || (ctx.filter && !ctx.filter(x, z, h, y0))) continue;
      // Past 2.5 km the small houses of a block stand as one mass: it reads the same through the haze
      // and is what keeps the whole city inside the triangle budget.
      // Deeper into the haze (past 70% of the fog) whole blocks do, short of the towers.
      const deep = d2 > hazy2;
      if (deep ? h < 45 : d2 > merge2 && area < 260 && h < 16) {
        const key = (deep ? 1e8 : 0) + (px >> 6) * 4096 + (pz >> 6), m = mass.get(key);
        if (m) { m.a += area; m.h += h * area; m.x += x * area; m.z += z * area; m.n++; }
        else mass.set(key, { a: area, h: h * area, x: x * area, z: z * area, n: 1, ang: c.ang[i], pid: px * 65536 + pz, y0 });
        continue;
      }
      put(x, z, w, d, h, c.ang[i], px * 65536 + pz, y0);
    }
    for (const m of mass.values()) {
      if (m.a < 60) continue; // a lone shed
      const side = Math.min(62, Math.sqrt(m.a * 1.25));
      put(m.x / m.a, m.z / m.a, side, side, m.h / m.a, m.ang, m.pid, m.y0);
    }
    if (!M.length) return null;
    const im = new T.InstancedMesh(boxGeo(), material, M.length / 16);
    im.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(M), 16);
    im.geometry = boxGeo().clone();
    im.geometry.setAttribute('wallTint', new T.InstancedBufferAttribute(new Float32Array(col), 4));
    im.geometry.setAttribute('roofTint', new T.InstancedBufferAttribute(new Float32Array(roof), 3));
    im.geometry.boundingBox = new T.Box3(new T.Vector3(lo[0], 0, lo[1]), new T.Vector3(hi[0], hi[1], hi[2]));
    im.geometry.boundingSphere = im.geometry.boundingBox.getBoundingSphere(new T.Sphere());
    im.name = 'Far city ' + key; im.castShadow = im.receiveShadow = false; im.matrixAutoUpdate = false;
    return im;
  }
  // The far boxes share the district's facade atlases and window lights, without the per-lot shader.
  function boxMaterial(lit) {
    const masonry = K.facade('white'), glass = K.facade('glass');
    const m = new T.MeshLambertMaterial({ map: masonry.map, emissive: '#ffffff', emissiveIntensity: 1 });
    m.onBeforeCompile = shader => {
      shader.uniforms.curtain = { value: glass.map };
      shader.uniforms.nycLit = { value: lit };
      shader.vertexShader = 'attribute vec4 wallTint; attribute vec3 roofTint; varying vec4 nycWall; varying vec3 nycRoof; varying vec3 nycCell;\n' + shader.vertexShader.replace('#include <uv_vertex>', `
        float width = length(instanceMatrix[0].xz), depth = length(instanceMatrix[2].xz), height = instanceMatrix[1].y;
        vec2 block = instanceMatrix[3].xz;
        vec3 seed = fract(vec3(block.xyx)*vec3(.1031,.1030,.0973));
        seed += dot(seed,seed.yxz+33.33);
        vec3 pick = fract((seed.xxy+seed.yxx)*seed.zyx);
        float wall = 1.-abs(normal.y);
        vec2 size = vec2(mix(width,depth,abs(normal.x)),height);
        vec2 bays = max(vec2(1.),floor(size/vec2(3.2,3.6)+.5));
        vUv = wall>.5 ? uv*bays/vec2(4.,6.) + floor(pick.xy*vec2(4.,6.))/vec2(4.,6.) : uv*vec2(width,depth)/64. + pick.xy;
        nycWall = vec4(wallTint.rgb*(.62+.38*position.y), wall);
        nycRoof = roofTint;
        nycCell = vec3(uv*bays + pick.xy*91., wallTint.a);
      `);
      shader.fragmentShader = 'varying vec4 nycWall; varying vec3 nycRoof; varying vec3 nycCell; uniform sampler2D curtain; uniform float nycLit;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 face = mix(texture2D(map,vUv).rgb*1.55, texture2D(curtain,vUv).rgb*2.6, nycCell.z);
          diffuseColor.rgb *= mix(nycRoof, face*nycWall.rgb, nycWall.a);
        `).replace('#include <emissivemap_fragment>', `
          // One lit room in a few, steadier on office floors: the same odds as the district windows.
          vec2 room = floor(nycCell.xy);
          vec3 q = fract(vec3(room.xyx)*vec3(.1031,.1030,.0973)); q += dot(q,q.yxz+33.33);
          vec3 rnd = fract((q.xxy+q.yxx)*q.zyx);
          vec2 pane = fract(nycCell.xy);
          float glassy = step(.18,pane.x)*step(pane.x,.82)*step(.2,pane.y)*step(pane.y,.8);
          float on = step(mix(.80,.72,nycCell.z),rnd.x)*(.3+.7*rnd.y);
          vec3 lamp = mix(vec3(1.,.54,.22),vec3(.6,.76,1.),step(.73,rnd.z));
          totalEmissiveRadiance = lamp*on*glassy*nycWall.a*nycLit*.5;
        `);
    };
    m.customProgramCacheKey = () => 'nyc-far-boxes-1';
    return m;
  }

  // ---------- far ground: the citywide land, parks and streets of data/land.json
  let landP, streetP;
  const landData = () => landP || (landP = fetch(dv('data/land.json')).then(r => { if (!r.ok) throw new Error('land HTTP ' + r.status); return r.json(); }).catch(e => { landP = null; throw e; }));
  // Street centrelines decode once: [x, z, dx, dz, width] per segment, in city metres (land polygons are decimetres).
  function streetSegments(encoded) {
    if (streetP) return streetP;
    const out = []; let cursor = 0, x = 0, z = 0;
    const read = () => { let v = 0, shift = 0, d; do { d = encoded.charCodeAt(cursor++) - 63; v |= (d & 31) << shift; shift += 5; } while (d >= 32); return (v >>> 1) ^ -(v & 1); };
    while (cursor < encoded.length) {
      const width = read(), count = read();
      for (let j = 0; j < count; j++) { const a = x, b = z; x += read(); z += read(); if (j && (x !== a || z !== b)) out.push(a, b, x - a, z - b, width); }
    }
    return streetP = new Float32Array(out);
  }
  let grit;
  function clipped(mat, rect) { // leave the block of detail tiles to the near ground
    mat.onBeforeCompile = shader => {
      shader.uniforms.nycRect = { value: new T.Vector4(...rect) };
      shader.vertexShader = 'varying vec2 nycAt;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n nycAt = (modelMatrix*vec4(transformed,1.)).xz;');
      shader.fragmentShader = 'varying vec2 nycAt; uniform vec4 nycRect;\n' + shader.fragmentShader.replace('#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n if (nycAt.x>nycRect.x && nycAt.y>nycRect.y && nycAt.x<nycRect.z && nycAt.y<nycRect.w) discard;');
    };
    mat.customProgramCacheKey = () => 'nyc-far-ground';
    return mat;
  }
  async function ground(S, D, ctx, look) {
    const land = await landData(); if (S.disposed) return null;
    const F = ctx.F, R = ctx.reach + 600, rect = D.rect || [0, 0, 0, 0];
    const g = new T.Group(); g.name = 'Far ground';
    // City metres -> scene metres: shift to the origin, then the scene's own east-west scale.
    g.position.set(-F.gx * F.k, 0, -F.gz); g.scale.set(F.k, 1, 1);
    const inReach = p => { // polygon bounds against the reach
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; const f = p[0];
      for (let i = 0; i < f.length; i += 2) { const x = f[i] / 10, z = f[i + 1] / 10; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const dx = Math.max(x0 - F.gx, 0, F.gx - x1), dz = Math.max(z0 - F.gz, 0, F.gz - z1);
      return dx * dx + dz * dz < R * R;
    };
    if (!grit) { grit = K.shared(K.tex(K.cv(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); const r = rng(9); for (let i = 0; i < 6000; i++) { const v = r() < .5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},.06)`; c.fillRect(r() * 256, r() * 256, 2, 2); } }))); grit.repeat.set(.05, .05); }
    const layer = (list, mat, y) => {
      const keep = (list || []).filter(inReach); if (!keep.length) return;
      const m = new T.Mesh(new T.ShapeGeometry(keep.map(K.polyShape), 1), clipped(mat, rect));
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = false; g.add(m);
    };
    const own = D.own; // a builder's own ground (rebirth) already reaches its window: sit just under it
    const park = look.park || '#46593a';
    layer(land.ny, K.std(look.land || '#3b3c3f', look.rough ?? .93, look.metal || 0, { map: grit }), own ? -.06 : 0);
    layer(land.parks, K.std(park, .95), .045);
    layer(land.cemetery, K.std(park, .96), .05);
    layer(land.wood, K.std(park, .97), .055);
    layer(land.meadow, K.std(park, .96), .06);
    layer(land.beaches, K.std('#8f8672', .98), .065);
    layer(land.lakes, K.std('#1d3138', .4, .1), .07);
    if (land.streets) {
      // Streets stop reading as lines a few kilometres out; the land carries on to the fog.
      // Kerbs only where they can be told from the roadway.
      const seg = streetSegments(land.streets), close = [], pick = [], SR = Math.min(ctx.reach, 3600), WR = Math.min(R, 1500);
      // The centrelines also cover the far shore, where this city has no land: keep streets on land only.
      const N = Math.ceil(SR / 5), cv = document.createElement('canvas'); cv.width = cv.height = N;
      const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.fillStyle = '#fff'; c2.beginPath();
      for (const p of (land.ny || []).filter(inReach)) for (const f of p) { for (let i = 0; i < f.length; i += 2) c2[i ? 'lineTo' : 'moveTo']((f[i] / 10 - F.gx + SR) / 10, (f[i + 1] / 10 - F.gz + SR) / 10); c2.closePath(); }
      c2.fill('evenodd');
      const mask = c2.getImageData(0, 0, N, N).data;
      const dry = (x, z) => { const u = Math.floor((x - F.gx + SR) / 10), v = Math.floor((z - F.gz + SR) / 10); return u >= 0 && v >= 0 && u < N && v < N && mask[(v * N + u) * 4] > 127; };
      // Streets under the scene's own tiles are never drawn (the shader clips them): leave them out.
      const inside = (x, z) => x > rect[0] + 80 && z > rect[1] + 80 && x < rect[2] - 80 && z < rect[3] - 80;
      for (let i = 0; i < seg.length; i += 5) {
        const mx = seg[i] + seg[i + 2] / 2, mz = seg[i + 1] + seg[i + 3] / 2, d = (mx - F.gx) ** 2 + (mz - F.gz) ** 2;
        if (d < SR * SR && !inside((mx - F.gx) * F.k, mz - F.gz) && dry(mx, mz) && !window.K.districts?.paved(mx, mz)) (d < WR * WR ? close : pick).push(seg[i], seg[i + 1], seg[i + 2], seg[i + 3], seg[i + 4]);
      }
      if (close.length) g.add(streets(new Float32Array(close), rect, look, true));
      if (pick.length) g.add(streets(new Float32Array(pick), rect, look, false));
    }
    return g;
  }
  // Roadbed and sidewalk strips along each centreline, as the map draws them (lib.js streetSurface).
  function streets(seg, rect, look, kerbs) {
    const road = new T.Color(look.road || '#2f3033'), walk = new T.Color(look.walk || '#6f6d68');
    const mat = new T.MeshLambertMaterial({ vertexColors: true });
    clipped(mat, rect);
    const inner = mat.onBeforeCompile;
    mat.onBeforeCompile = shader => {
      inner(shader);
      shader.vertexShader = 'attribute vec4 street; attribute float section;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        vec2 axis = normalize(street.zw);
        float lane = position.y;
        float w = section>32. ? section-32. : abs(section);
        float walkW = section>0. && section<=32. ? clamp(.26*w,2.2,4.6) : 0.;
        float halfWidth = .5*w + (1.-lane)*walkW;
        vec2 p = street.xy + position.x*street.zw + halfWidth*(axis*(position.x-.5)*1.4 + vec2(-axis.y,axis.x)*position.z);
        vec3 transformed = vec3(p.x,.09+.03*lane,p.y);
      `);
    };
    mat.customProgramCacheKey = () => 'nyc-far-streets-m';
    const corners = [], normals = [], colors = [];
    for (const lane of [0, 1]) { const c = lane ? road : walk; for (const [i, j] of [[0, 1], [1, 1], [1, -1], [0, -1]]) { corners.push(i, lane, j); normals.push(0, 1, 0); colors.push(c.r, c.g, c.b); } }
    const g = new T.InstancedBufferGeometry();
    g.setIndex(kerbs ? [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7] : [4, 5, 6, 4, 6, 7]);
    g.setAttribute('position', new T.Float32BufferAttribute(corners, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const buffer = new T.InstancedInterleavedBuffer(seg, 5);
    g.setAttribute('street', new T.InterleavedBufferAttribute(buffer, 4, 0));
    g.setAttribute('section', new T.InterleavedBufferAttribute(buffer, 1, 4));
    g.instanceCount = buffer.count;
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.name = 'Far streets';
    return mesh;
  }

  // ---------- the whole city for the map: every far tile
  async function everyBox(onBytes) {
    const ix = await index(), keys = [...ix.x].filter(Boolean);
    let got = 0;
    const all = await Promise.all(keys.map(k => tile(`data/t/x/${k}.bin`, n => { got += n; onBytes && onBytes(got, ix.xBytes); })));
    return keys.map((k, i) => { const [ti, tj] = k.split('_').map(Number); return { ti, tj, ...columns(all[i]) }; });
  }

  return {
    scene, around, standing, sites, ruler, nearOut, mass, LAT0, LON0, index, tile, frame, everyBox, hot, SCENES, HOT, HISTORIC, cfg, XT, OFF,
    set registry(f) { registry = f; }, get registry() { return registry; },
    stats: () => ({ tiles: cache.size, bytes: cached }),
  };
})();
