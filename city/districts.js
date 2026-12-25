// 616 NYC | districts: the hot areas of the shared city, built once and used by the map and by every scene.
//
// A district is a hand-built piece of New York (Coney Island's beach, boardwalk and amusement parks, say) that
// belongs to the city, not to a scene. The whole-city map shows it; a scene set there sits inside it and adds only
// its event. Generic city geometry inside a district's footprint (surveyed buildings in every layer, trees, park
// fills) is left out, so nothing doubles. Load after city.js and landmarks.js, before the scenes; each district
// lives in districts/<id>.js and registers itself here.
//
//   K.districts.register(id, {
//     name, at: [lat, lon], r,          origin and radius in metres (everything it builds is inside the circle)
//     from, to,                         years it exists at all (optional; parts handle their own dates with ctx.on)
//     footprint: [[[lat, lon], ...]],   polygons whose generic city geometry the district replaces (optional)
//     lots: [id, ...],                  or the city's own lots it rebuilds one by one, by lot id (city.js D.pid)
//     keepTree(x, z),                   optional: true for a surveyed street tree inside the footprint that stays
//     ground: [[[x, z], ...]] | 'footprint'   rings in the district's own metres where it lays its own ground (a
//                                       plaza, a beach): the city's kerbs, lane paint, street lamps, trees and park
//                                       fills are left out there, and the far streets of the map and of distant
//                                       scenes stop at its edge. The district paves it at ctx.groundY or above.
//     height(x, z),                     optional terrain: the ground's height in its own metres (0 = street level)
//     budget: { near, far, phone },     triangles it may spend at each level; phones get a lighter near model
//     build(group, ctx) -> anchors      builds into group, in its OWN metres about `at`: x east, y up, z south
//   })
//   ctx = { lod: 'near' | 'far', year, night, phone, season, sea (water level, m), lit (window light scale),
//           rng(seed), on(from, to) (is something built `from`, gone `to`, there this year?),
//           up(fn(t)) (per-frame, runs only while the district is shown), frame (K.city.frame of `at`), S,
//           detail (1 on a desktop; below 1 on a phone, budget.phone / budget.near: thin repeated things by it),
//           groundY (the height its own paving must sit at to cover the city's roadbed and sidewalk),
//           built(x, z) (height of the city's building at a point, 0 for open ground, undefined when the city's
//           lots are not at hand, as on the map), has(name) (false for what the scene said it brings itself:
//           use(S, D, id, { without: ['traffic', 'crowd'] })),
//           clear(x, z) (true where the scene asked for room: use(..., { clear: [[x, z, r], ...] }) in scene metres;
//           the district leaves parked cars, furniture and passers-by out there) }
//   'near' is the full model a scene stands in; 'far' is the cheap one for the map and for scenes that only see
//   it across the water (ground, silhouettes, landmarks; no furniture, no lights).
//   build() returns its anchors: named points [x, y, z] and helpers in district metres (a boardwalk line, a
//   ground-height function), whatever event code needs to stand things on real features.
//
//   K.districts.get(id)                 the registered definition (plus toLL / fromLL in its metres)
//   K.districts.use(S, D, id, o)        a scene asks for its district: built now at 'near' (o.lod overrides),
//                                       placed in the scene's frame. Returns the instance:
//       { id, group, lod, anchors, at(name | [x, y, z]) -> [x, y, z] in scene metres, xz(x, z) -> [x, z],
//         local([x, y, z] scene) -> district metres, V(x, y, z) -> THREE.Vector3 in scene metres }
//   K.districts.of(S)                   instances standing in a scene, by id
//   K.districts.heightAt(S, x, z)       terrain under a point in scene metres (the highest district ground there)
//   An instance also carries tris and ms (what its model cost to build) and y(x, z), its terrain in scene metres.
//
// Scenes that never ask still get every district in range: the city streams them in with the rest of New York
// (city.js around()), 'near' when the district reaches the middle of the scene's detail radius, 'far' beyond that
// out to the fog. The whole-city map builds each at 'far' and gives the full model to the nearest one or two
// the camera is close to (none on a phone); the rest stay cheap.
//
// city.js holds four one-line hooks and nothing else: sites() asks K.districts.sites(year) (each district is
// one more site on the list, like the MCU buildings of mcu-sites.js), the ruler asks its cover() tests,
// scene() hands the finished D to K.districts.claim(), and the far streets ask K.districts.paved() (as do the
// map's streets in lib.js streetSurface). Kerbs and lane paint go through D.seam, which claim() extends.
window.K.districts = (() => {
  'use strict';
  const T = THREE, RAD = Math.PI / 180, reg = new Map();
  const city = () => K.city, KZ = 110574;
  const kx = lat => Math.cos(lat * RAD) * 111320;
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const force = {};          // review renders only: { night: true|false, phone: true|false } overrides what the page would decide
  const phone = () => force.phone ?? (Math.min(innerWidth, innerHeight) < 520 || innerWidth < 760);
  const boxed = rings => { const box = rings.map(r => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]); return (gx, gz) => rings.some((r, i) => gx >= box[i][0] && gx <= box[i][2] && gz >= box[i][1] && gz <= box[i][3] && pip(gx, gz, r)); };

  function register(id, def) {
    const C = city(), [lat, lon] = def.at, k = kx(lat);
    const d = { range: 12000, from: 0, to: 9999, ...def, id };
    d.toLL = (x, z) => [lat - z / KZ, lon + x / k];
    d.fromLL = (la, lo) => [(lo - lon) * k, -(la - lat) * KZ];
    // City metres (city.js: x east of LON0 at LAT0's scale, z south of LAT0), for the footprint tests.
    const cm = (la, lo) => [(lo - C.LON0) * kx(C.LAT0), -(la - C.LAT0) * KZ];
    d.centre = cm(lat, lon);
    d.toCity = (x, z) => [d.centre[0] + x * kx(C.LAT0) / k, d.centre[1] + z];
    d.fromCity = (gx, gz) => [(gx - d.centre[0]) * k / kx(C.LAT0), gz - d.centre[1]];
    d.rings = (def.footprint || []).map(r => r.map(([la, lo]) => cm(la, lo)));
    d.covers = boxed(d.rings);
    d.ids = new Set(def.lots || []);
    d.paving = def.ground === 'footprint' ? d.rings : (def.ground || []).map(r => r.map(([x, z]) => d.toCity(x, z)));
    d.paved = boxed(d.paving);
    d.budget = { near: 450000, far: 40000, ...(def.budget || {}) };
    d.budget.phone = d.budget.phone || Math.round(d.budget.near * .45);
    reg.set(id, d);
    return d;
  }
  const get = id => reg.get(id) || null;
  const active = year => [...reg.values()].filter(d => !year || (year >= d.from && year <= d.to));
  // Is this point (city metres) ground a district paves itself?
  const paved = (gx, gz) => { for (const d of reg.values()) if (d.paving.length && d.paved(gx, gz)) return true; return false; };

  // ---- for city.js: districts as sites, and the lots they replace
  function sites(year) {
    const list = active(year), OFF = city().OFF;
    return {
      cover: list.filter(d => d.rings.length || d.ids.size).map(d => (px, pz) => d.ids.has(px * 65536 + pz) || (d.rings.length > 0 && d.covers(px + .5 - OFF, pz + .5 - OFF))),
      late: list.map(d => ({
        key: 'district:' + d.id, name: d.name || d.id, at: d.at, range: d.range,
        owned: S => !!(S && S._districts && S._districts[d.id]),
        place: (S, D, ctx) => place(S, D, d, ctx || {}),
      })),
    };
  }
  // A scene's detail data, before anything is built from it. Inside a footprint the surveyed trees and park fills
  // go; on ground a district paves itself the kerbs (and with them lane paint, lamps and signals), the trees and
  // any roadbed, sidewalk or park fill that lies wholly inside go too.
  function claim(D, year) {
    const F = D && D.frame; if (!F || !D.tr) return;
    const list = active(year).filter(d => (d.rings.length || d.paving.length) && Math.hypot(d.centre[0] - F.gx, d.centre[1] - F.gz) < (D.near || D.r || 600) + d.r);
    if (!list.length) return;
    const toCity = (x, z) => [x / 10 / F.k + F.gx, z / 10 + F.gz];
    const mine = (gx, gz) => list.some(d => d.covers(gx, gz) || d.paved(gx, gz));
    const tr = [];
    for (let i = 0; i < D.tr.length; i += 4) {
      const [gx, gz] = toCity(D.tr[i], D.tr[i + 1]);
      const d = list.find(d => d.covers(gx, gz) || d.paved(gx, gz));
      if (d && !(d.keepTree && d.keepTree(...d.fromCity(gx, gz)))) continue;
      tr.push(D.tr[i], D.tr[i + 1], D.tr[i + 2], D.tr[i + 3]);
    }
    D.tr = tr;
    const outside = p => { const r = p[0]; for (let i = 0; i < r.length; i += 2) if (!mine(...toCity(r[i], r[i + 1]))) return true; return false; };
    D.parks = (D.parks || []).filter(outside);
    if (list.some(d => d.paving.length)) {
      const own = (gx, gz) => list.some(d => d.paved(gx, gz));
      D.road = (D.road || []).filter(outside); D.walk = (D.walk || []).filter(outside);
      const seam = D.seam;
      D.seam = (x, z, a, b) => (seam && seam(x, z, a, b)) || own((x + a) / 2 / F.k + F.gx, (z + b) / 2 + F.gz);
      D.noStreet = (x, z) => own(x / F.k + F.gx, z + F.gz);
    }
    D.districts = list.map(d => d.id);
  }

  // ---- building and placing
  const isNight = (S, ctx) => { if (force.night != null) return force.night; if (ctx.night != null && typeof ctx.night === 'boolean') return ctx.night; if (ctx.lit != null) return ctx.lit > 1; const f = S.scene && S.scene.fog; return !!f && f.color.getHSL({}).l < .16; };
  const count = g => { let n = 0; g.traverse(o => { const q = o.geometry; if (q && o.isMesh) n += (q.index ? q.index.count : q.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return Math.round(n); };
  // The city's own lots under a scene, for a district that hangs things on real buildings: height at a point.
  function lotsOf(D) {
    if (!D || !D.b || !D.b.length) return null;
    if (D._lotAt) return D._lotAt;
    const cell = 40, grid = new Map(), lots = [];
    D.b.forEach((b, i) => {
      if (D.nearCount != null && i >= D.nearCount) return;            // skyline boxes beyond the detail radius
      const r = K.toPts(b[2]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const lot = { r, h: b[0] / 10, x0, x1, z0, z1 }; lots.push(lot);
      for (let u = Math.floor(x0 / cell); u <= Math.floor(x1 / cell); u++) for (let v = Math.floor(z0 / cell); v <= Math.floor(z1 / cell); v++) { const k = u * 4096 + v; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(lot); }
    });
    return D._lotAt = (x, z) => { let h = 0; for (const l of grid.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)) || []) if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1 && l.h > h && pip(x, z, l.r)) h = l.h; return h; };
  }
  function make(S, D, d, lod, o) {
    const t0 = performance.now();
    const group = new T.Group(); group.name = (d.name || d.id) + ' (' + lod + ')';
    // The district's own metres into the frame it stands in: both are north-up, they differ by the
    // east-west scale of their latitudes (a fraction of a percent).
    const c = (D.c || [city().LAT0, city().LON0]), o0 = K.ll({ c }, d.at[0], d.at[1]), sx = kx(c[0]) / kx(d.at[0]);
    group.position.set(o0[0], 0, o0[1]); group.scale.x = sx;
    const year = o.year ?? S.year, small = o.phone ?? phone(), lotAt = lotsOf(D), without = o.without || [], clear = o.clear || [];
    const ctx = {
      lod, year, night: isNight(S, o), phone: small, season: o.season || S.season || 'summer', sea: o.sea ?? -1.2, lit: o.lit ?? 1, map: !!o.map,
      detail: small && lod === 'near' ? Math.min(1, d.budget.phone / d.budget.near) : 1, budget: lod === 'far' ? d.budget.far : small ? d.budget.phone : d.budget.near,
      groundY: o.map ? .62 : .19,          // over the map's street strips (lib.js streetSurface), or a scene's sidewalk
      rng: K.rng, S, frame: city().frame(d.at[0], d.at[1]),
      on: (from, to) => !year || (!(from && year < from) && !(to && year >= to)),
      up: f => S.up(t => { if (group.visible && group.parent) f(t); }),
      built: lotAt ? (x, z) => lotAt(o0[0] + x * sx, o0[1] + z) : () => undefined,
      has: name => !without.includes(name),
      clear: (x, z) => clear.some(c => Math.hypot(o0[0] + x * sx - c[0], o0[1] + z - c[1]) < c[2]),
    };
    const anchors = d.build(group, ctx) || {}, tris = count(group);
    // Static parts drawn merged, one mesh per material (lib.js K.batch); the parts themselves stay in place.
    if (K.batch && !/[?&]batch=0/.test(location.search)) { try { K.batch(S, group); } catch (e) { console.warn('batch', d.id, e); } }
    S.add(group);
    const inst = {
      id: d.id, def: d, group, lod, anchors, ctx,
      xz: (x, z) => [o0[0] + x * sx, o0[1] + z],
      at: p => { const q = typeof p === 'string' ? anchors[p] : p; return q ? [o0[0] + q[0] * sx, q[1], o0[1] + q[2]] : null; },
      V: (x, y, z) => new T.Vector3(o0[0] + x * sx, y, o0[1] + z),
      local: p => [(p[0] - o0[0]) / sx, p[1], p[2] - o0[1]],
      y: (x, z) => d.height ? d.height((x - o0[0]) / sx, z - o0[1], anchors) || 0 : 0,
      tris, ms: Math.round(performance.now() - t0),
    };
    if (inst.tris > ctx.budget * 1.1) console.warn(`district ${d.id} (${lod}${small ? ', phone' : ''}): ${inst.tris} triangles, budget ${ctx.budget}`);
    return inst;
  }
  function use(S, D, id, o = {}) {
    const d = get(id); if (!d) return null;
    S._districts = S._districts || {};
    if (!S._districts[id]) S._districts[id] = make(S, D, d, o.lod || 'near', o);
    return S._districts[id];
  }
  const of = S => (S && S._districts) || {};
  const heightAt = (S, x, z) => { let h = 0; for (const i of Object.values(of(S))) if (i.def.height && Math.hypot(x - i.group.position.x, z - i.group.position.z) < i.def.r) h = Math.max(h, i.y(x, z)); return h; };
  // Called by the city for every district in range that the scene has not asked for itself.
  function place(S, D, d, ctx) {
    if (S._districts && S._districts[d.id]) return S._districts[d.id];
    S._districts = S._districts || {};
    if (ctx.full) return S._districts[d.id] = onMap(S, D, d, ctx);
    const p = K.ll(D, d.at[0], d.at[1]), dist = Math.hypot(p[0], p[1]);
    if (dist - d.r > (ctx.reach || 3000)) return null;
    // the full model only where the district reaches the middle of the scene; one that merely touches the edge of
    // the detail radius (Times Square from Grand Central, 900 m off) is seen over rooftops and stays cheap
    return S._districts[d.id] = make(S, D, d, dist < ((ctx.near || 600) + d.r) * .5 ? 'near' : 'far', { year: ctx.year, lit: ctx.lit });
  }
  // The whole-city map: the cheap model always; the full one for the nearest districts the camera is close to.
  // One manager per map ranks them by distance, builds at most one full model a frame, and keeps a few.
  const MAP_NEAR = 2, MAP_KEEP = 3;
  function onMap(S, D, d, ctx) {
    const o = { year: ctx.year, lit: ctx.lit, night: false, sea: -3, map: true };
    const far = make(S, D, d, 'far', o);
    if (!S._districtMap) {
      const M = S._districtMap = { list: [], n: 0 }, prev = S.cull, small = phone();
      S.cull = cam => {
        if (prev) prev(cam);
        if (small || (M.n++ & 3)) return;                              // phones keep the cheap models; rank every fourth frame
        const p = cam.position;
        for (const e of M.list) { const c = e.far.group.position; e.dist = Math.hypot(p.x - c.x, p.y, p.z - c.z); e.want = false; }
        const ranked = M.list.filter(e => !e.failed && e.dist < e.d.r * 1.9 + 250).sort((a, b) => a.dist - b.dist).slice(0, MAP_NEAR);
        let building = false;
        for (const e of ranked) {
          if (!e.near && !building) {
            building = true;
            try {
              e.near = make(S, D, e.d, 'near', e.o); e.far.near = e.near;
              // On the daytime map a model's lamps light nothing, and each new light rebuilds every program
              // on the map. Its first frames are drawn out of sight (engine.js K.stage) before it is shown.
              const lamps = []; e.near.group.traverse(q => { if (q.isPointLight || q.isSpotLight) lamps.push(q); }); for (const q of lamps) q.removeFromParent();
              e.ready = !window.K.stage; if (window.K.stage) { const n = e.near; window.K.stage(S, n.group, () => { if (e.near === n) e.ready = true; }); }
            } catch (err) { e.failed = true; console.warn('district', e.d.id, err); }
          }
          e.want = !!e.near && e.ready;
        }
        for (const e of M.list) { if (e.near && e.ready) e.near.group.visible = e.want; e.far.group.visible = !e.want; }
        // full models left far behind are let go, the farthest first
        const kept = M.list.filter(e => e.near && e.ready && !e.want).sort((a, b) => b.dist - a.dist);
        while (kept.length > MAP_KEEP - MAP_NEAR) { const e = kept.shift(); e.near.group.traverse(q => { if (q.geometry) q.geometry.dispose(); }); e.near.group.removeFromParent(); e.near = e.far.near = null; }
      };
    }
    S._districtMap.list.push({ d, o, far, near: null, dist: 1e9 });
    return far;
  }

  return { register, get, use, of, sites, claim, paved, heightAt, all: () => [...reg.values()], force };
})();
