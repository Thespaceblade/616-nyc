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
//     keepTree(x, z),                   optional: true for a surveyed street tree inside the footprint that stays
//     build(group, ctx) -> anchors      builds into group, in its OWN metres about `at`: x east, y up, z south
//   })
//   ctx = { lod: 'near' | 'far', year, night, phone, season, sea (water level, m), lit (window light scale),
//           rng(seed), on(from, to) (is something built `from`, gone `to`, there this year?),
//           up(fn(t)) (per-frame, runs only while the district is shown), frame (K.city.frame of `at`), S }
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
//
// Scenes that never ask still get every district in range: the city streams them in with the rest of New York
// (city.js around()), 'near' when the district's circle reaches into the scene's detail radius, 'far' beyond that
// out to the fog. The whole-city map builds each at 'far' and swaps to 'near' while the camera is close.
//
// city.js holds three one-line hooks and nothing else: sites() asks K.districts.sites(year) (each district is
// one more site on the list, like the MCU buildings of mcu-sites.js), the ruler asks its cover() tests, and
// scene() hands the finished D to K.districts.claim().
window.K.districts = (() => {
  'use strict';
  const T = THREE, RAD = Math.PI / 180, reg = new Map();
  const city = () => K.city, KZ = 110574;
  const kx = lat => Math.cos(lat * RAD) * 111320;
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const phone = () => Math.min(innerWidth, innerHeight) < 520 || innerWidth < 760;

  function register(id, def) {
    const C = city(), [lat, lon] = def.at, k = kx(lat);
    const d = { range: 12000, from: 0, to: 9999, ...def, id };
    d.toLL = (x, z) => [lat - z / KZ, lon + x / k];
    d.fromLL = (la, lo) => [(lo - lon) * k, -(la - lat) * KZ];
    // City metres (city.js: x east of LON0 at LAT0's scale, z south of LAT0), for the footprint tests.
    const cm = (la, lo) => [(lo - C.LON0) * kx(C.LAT0), -(la - C.LAT0) * KZ];
    d.centre = cm(lat, lon);
    d.rings = (def.footprint || []).map(r => r.map(([la, lo]) => cm(la, lo)));
    d.box = d.rings.map(r => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]);
    d.covers = (gx, gz) => d.rings.some((r, i) => gx >= d.box[i][0] && gx <= d.box[i][2] && gz >= d.box[i][1] && gz <= d.box[i][3] && pip(gx, gz, r));
    reg.set(id, d);
    return d;
  }
  const get = id => reg.get(id) || null;
  const active = year => [...reg.values()].filter(d => !year || (year >= d.from && year <= d.to));

  // ---- for city.js: districts as sites, and the lots they replace
  function sites(year) {
    const list = active(year), OFF = city().OFF;
    return {
      cover: list.filter(d => d.rings.length).map(d => (px, pz) => d.covers(px + .5 - OFF, pz + .5 - OFF)),
      late: list.map(d => ({
        key: 'district:' + d.id, name: d.name || d.id, at: d.at, range: d.range,
        owned: S => !!(S && S._districts && S._districts[d.id]),
        place: (S, D, ctx) => place(S, D, d, ctx || {}),
      })),
    };
  }
  // A scene's detail data, before anything is built from it: surveyed trees and park fills inside a footprint go.
  function claim(D, year) {
    const F = D && D.frame; if (!F || !D.tr) return;
    const list = active(year).filter(d => d.rings.length && Math.hypot(d.centre[0] - F.gx, d.centre[1] - F.gz) < (D.near || D.r || 600) + d.r);
    if (!list.length) return;
    const toCity = (x, z) => [x / 10 / F.k + F.gx, z / 10 + F.gz];
    const tr = [];
    for (let i = 0; i < D.tr.length; i += 4) {
      const [gx, gz] = toCity(D.tr[i], D.tr[i + 1]);
      const d = list.find(d => d.covers(gx, gz));
      if (d && !(d.keepTree && d.keepTree((gx - d.centre[0]) * kx(d.at[0]) / kx(city().LAT0), gz - d.centre[1]))) continue;
      tr.push(D.tr[i], D.tr[i + 1], D.tr[i + 2], D.tr[i + 3]);
    }
    D.tr = tr;
    D.parks = (D.parks || []).filter(p => { const r = p[0]; for (let i = 0; i < r.length; i += 2) { const [gx, gz] = toCity(r[i], r[i + 1]); if (!list.some(d => d.covers(gx, gz))) return true; } return false; });
    D.districts = list.map(d => d.id);
  }

  // ---- building and placing
  const isNight = (S, ctx) => { if (ctx.night != null && typeof ctx.night === 'boolean') return ctx.night; if (ctx.lit != null) return ctx.lit > 1; const f = S.scene && S.scene.fog; return !!f && f.color.getHSL({}).l < .16; };
  function make(S, D, d, lod, o) {
    const group = new T.Group(); group.name = (d.name || d.id) + ' (' + lod + ')';
    // The district's own metres into the frame it stands in: both are north-up, they differ by the
    // east-west scale of their latitudes (a fraction of a percent).
    const c = (D.c || [city().LAT0, city().LON0]), o0 = K.ll({ c }, d.at[0], d.at[1]), sx = kx(c[0]) / kx(d.at[0]);
    group.position.set(o0[0], 0, o0[1]); group.scale.x = sx;
    const year = o.year ?? S.year;
    const ctx = {
      lod, year, night: isNight(S, o), phone: phone(), season: o.season || S.season || 'summer', sea: o.sea ?? -1.2, lit: o.lit ?? 1, map: !!o.map,
      rng: K.rng, S, frame: city().frame(d.at[0], d.at[1]),
      on: (from, to) => !year || (!(from && year < from) && !(to && year >= to)),
      up: f => S.up(t => { if (group.visible && group.parent) f(t); }),
    };
    const anchors = d.build(group, ctx) || {};
    S.add(group);
    const inst = {
      id: d.id, def: d, group, lod, anchors, ctx,
      xz: (x, z) => [o0[0] + x * sx, o0[1] + z],
      at: p => { const q = typeof p === 'string' ? anchors[p] : p; return q ? [o0[0] + q[0] * sx, q[1], o0[1] + q[2]] : null; },
      V: (x, y, z) => new T.Vector3(o0[0] + x * sx, y, o0[1] + z),
      local: p => [(p[0] - o0[0]) / sx, p[1], p[2] - o0[1]],
    };
    return inst;
  }
  function use(S, D, id, o = {}) {
    const d = get(id); if (!d) return null;
    S._districts = S._districts || {};
    if (!S._districts[id]) S._districts[id] = make(S, D, d, o.lod || 'near', o);
    return S._districts[id];
  }
  const of = S => (S && S._districts) || {};
  // Called by the city for every district in range that the scene has not asked for itself.
  function place(S, D, d, ctx) {
    if (S._districts && S._districts[d.id]) return S._districts[d.id];
    S._districts = S._districts || {};
    if (ctx.full) return S._districts[d.id] = onMap(S, D, d, ctx);
    const p = K.ll(D, d.at[0], d.at[1]), dist = Math.hypot(p[0], p[1]);
    if (dist - d.r > (ctx.reach || 3000)) return null;
    return S._districts[d.id] = make(S, D, d, dist - d.r < (ctx.near || 600) ? 'near' : 'far', { year: ctx.year, lit: ctx.lit });
  }
  // The whole-city map: the cheap model always, the full one while the camera is within reach of it.
  function onMap(S, D, d, ctx) {
    const o = { year: ctx.year, lit: ctx.lit, night: false, sea: -3, map: true };
    const far = make(S, D, d, 'far', o), c = far.group.position, small = phone();
    let near = null, failed = false;
    const prev = S.cull;
    S.cull = cam => {
      if (prev) prev(cam);
      const close = !failed && !small && Math.hypot(cam.position.x - c.x, cam.position.y, cam.position.z - c.z) < d.r * 1.9 + 250;
      if (close && !near) { try { near = make(S, D, d, 'near', o); } catch (e) { failed = true; console.warn('district', d.id, e); } }
      if (near) near.group.visible = close;
      far.group.visible = !(close && near);
      far.near = near;
    };
    return far;
  }

  return { register, get, use, of, sites, claim, all: () => [...reg.values()] };
})();
