// 616 NYC — the seventeen event scenes, each built on its real neighborhood
window.SC = (() => {
  const { T, ll, mg, GRID, UP, EAST, std, emis, box, cyl, glow, fire, haze, spell, heli, lines, streak, sign, panel, rng, cars, crowd, precip, rain, curve, C } = K;
  const { V3, rod } = L;

  // ---------- spatial helpers over real footprints
  function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function index(lots) {
    const G = new Map(), key = (i, j) => i * 100000 + j;
    lots.forEach(l => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of l.ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } l.bb = [x0, x1, z0, z1]; for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = key(i, j); if (!G.has(k)) G.set(k, []); G.get(k).push(l); } });
    const at = (x, z) => G.get(key(Math.floor(x / 40), Math.floor(z / 40))) || [];
    return {
      at, inside(x, z, pad = 0) { for (const l of at(x, z)) { const b = l.bb; if (x < b[0] - pad || x > b[1] + pad || z < b[2] - pad || z > b[3] + pad) continue; if (pip(x, z, l.ring)) return l; if (pad) for (const [dx, dz] of [[pad, 0], [-pad, 0], [0, pad], [0, -pad]]) if (pip(x + dx, z + dz, l.ring)) return l; } return null; },
      near(x, z) { let best = null, bd = 1e18; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of at(x + i * 40, z + j * 40)) { const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < bd) { bd = d; best = l; } } return best; }
    };
  }
  const edgeAng = ring => { let best = 0, bl = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > bl) { bl = L; best = Math.atan2(b[1] - a[1], b[0] - a[0]); } } return best; };
  function spots(ix, n, cx, cz, rad, R, pad = 3) {
    const out = []; let tries = 0;
    while (out.length < n && tries++ < n * 60) {
      const a = R() * 6.283, r = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (ix.inside(x, z, pad)) continue;
      const nb = ix.near(x, z); if (!nb || Math.hypot(nb.x - x, nb.z - z) > 60) continue;
      out.push([x, z, -edgeAng(nb.ring)]);
    }
    return out;
  }
  function inLand(D, x, z) { for (const p of D.land) { const o = K.toPts(p[0]); if (pip(x, z, o) && !p.slice(1).some(h => pip(x, z, K.toPts(h)))) return true; } return false; }
  function toWater(D, x, z, dx, dz) { for (let s = 0; s < 400; s++) { if (!inLand(D, x + dx * s * 5, z + dz * s * 5)) return [x + dx * s * 5, z + dz * s * 5]; } return [x, z]; }
  function facing(ix, x, z) { let best = 0, bs = 1e9; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, dx = Math.sin(a), dz = Math.cos(a); let s = 1; while (s < 60 && ix.inside(x + dx * s, z + dz * s)) s++; if (s < bs) { bs = s; best = a; } } return best; }

  // ---------- light presets
  const P = {
    day: { sky: { top: '#4f7fb5', mid: '#cdd8e1', bot: '#9aa4ab', sun: [.5, .55, .35], sunCol: '#fff1d6', fog: '#c3ccd3', near: 500, far: 3600 }, li: { sky: '#d9e4ef', ground: '#4b4439', hemi: 1.15, sunCol: '#fff0d8', sun: 2.7, dir: [.5, .7, .35] }, lit: .1, exp: 1 },
    haze: { sky: { top: '#6b7f92', mid: '#cdbfa6', bot: '#8d8476', sun: [.4, .5, .4], sunCol: '#ffe0b0', fog: '#bfb19b', near: 250, far: 2200 }, li: { sky: '#e6dccb', ground: '#4b4439', hemi: 1, sunCol: '#ffe2bc', sun: 2.3, dir: [.4, .6, .4] }, lit: .15, exp: 1 },
    grey: { sky: { top: '#7c858c', mid: '#b9bec1', bot: '#7e8488', fog: '#b0b5b8', near: 350, far: 2600 }, li: { sky: '#cfd5d9', ground: '#46443f', hemi: 1.35, sunCol: '#f2f2ee', sun: 1.3, dir: [.3, .8, .4] }, lit: .2, exp: 1 },
    dusk: { sky: { top: '#24345c', mid: '#f19a6a', bot: '#5c4652', sun: [-.85, .08, .3], sunCol: '#ffb070', fog: '#b98a7c', near: 400, far: 3000 }, li: { sky: '#f1b79a', ground: '#3e3640', hemi: .8, sunCol: '#ffb27c', sun: 2.4, dir: [-.85, .3, .3] }, lit: .9, exp: 1 },
    gold: { sky: { top: '#3d5f8a', mid: '#f3c48d', bot: '#7a6a5e', sun: [-.8, .12, .4], sunCol: '#ffcf8a', fog: '#d8b48e', near: 350, far: 2600 }, li: { sky: '#f6d3a8', ground: '#4a3f33', hemi: .95, sunCol: '#ffc37d', sun: 2.6, dir: [-.8, .35, .45] }, lit: .4, exp: 1 },
    night: { sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, sun: [.3, .4, -.6], sunCol: '#1a2233', fog: '#121925', near: 300, far: 2600 }, li: { sky: '#40507a', ground: '#141210', hemi: .4, sunCol: '#9fb4ff', sun: .55, dir: [.3, .6, -.5] }, lit: 1.7, exp: 1.15 },
    violet: { sky: { top: '#07040f', mid: '#2b1c3d', bot: '#0d0a14', stars: 1, fog: '#1e1530', near: 250, far: 2000 }, li: { sky: '#5d4a86', ground: '#120e14', hemi: .45, sunCol: '#b9a6ff', sun: .5, dir: [-.3, .6, .5] }, lit: 1.6, exp: 1.2 },
    quantum: { sky: { top: '#123642', mid: '#9cc5c4', bot: '#4c6566', sun: [.4, .5, .4], sunCol: '#e9fff6', fog: '#8fb4b2', near: 400, far: 3000 }, li: { sky: '#cdeee9', ground: '#36403c', hemi: 1.1, sunCol: '#f4fff6', sun: 2.1, dir: [.5, .7, .3] }, lit: .2, exp: 1 },
    void: { sky: { top: '#3d4442', mid: '#8e938c', bot: '#454845', fog: '#7d8279', near: 250, far: 2000 }, li: { sky: '#b5bab0', ground: '#2c2c2a', hemi: 1.1, sunCol: '#e9ecdf', sun: 1, dir: [.3, .8, .3] }, lit: .1, exp: .95 },
  };

  // The neighbourhood every scene starts from: sky, light, land and water, streets, the real buildings. In steps
  // (a generator): baseA(...) is awaited by builders that slice (engine.js K.steps lets frames through between
  // steps); base(...) runs it at once. Same work either way.
  function* baseParts(S, D, pre, o = {}) {
    const p = window.LOOK ? LOOK.pick(S, pre, P) : P[pre];
    K.sky(S, p.sky); K.lights(S, { ...p.li, size: o.shadow || 520, at: o.at || [0, 0, 0] });
    yield;
    K.landSea(S, D, o.land || {});
    yield;
    S.streets = K.streetsParts ? yield* K.streetsParts(S, D, { wet: o.wet ?? !!p.wet }) : K.streets(S, D, { wet: o.wet ?? !!p.wet });
    yield;
    S.exposure = p.exp;
    const lit = o.lit ?? p.lit;
    const city = K.realCityParts || function* (S, D, q) { return K.realCity(S, D, q); };
    const parts = o.split
      ? [yield* city(S, D, { lit, cut: o.cut, filter: (x, z, h, y) => o.split(x, z) && (!o.filter || o.filter(x, z, h, y)) }), yield* city(S, D, { lit, cut: o.cut, filter: (x, z, h, y) => !o.split(x, z) && (!o.filter || o.filter(x, z, h, y)) })]
      : [yield* city(S, D, { lit, cut: o.cut, filter: o.filter })];
    yield;
    const lots = parts.flatMap(p => p.lots);
    const ix = index(lots); S._ix = ix;
    // The scene is an overlay: the rest of the shared city streams in around it, out to the fog,
    // with the same year filter, cuts and lighting.
    K.city?.around(S, D, { lit, night: o.night, cut: o.cut, filter: o.filter, land: o.land });
    return { lots, ix, parts, lit };
  }
  const drain = it => { let r; while (!(r = it.next()).done); return r.value; };
  const base = (...a) => drain(baseParts(...a));
  const baseA = (...a) => K.steps ? K.steps(baseParts(...a)) : Promise.resolve(base(...a));
  const pause = force => K.slice?.(force);
  const cam = (p, t, fov = 42) => ({ p, t, fov });
  // Lift a camera until its line of sight to the target is clear of buildings, at its start angle
  // and for most of the orbit (the views auto-rotate a full circle).
  function clearCam(S) {
    const ix = S._ix, c = S.cam; if (!ix || !c) return;
    const [tx, ty, tz] = c.t, R0 = Math.hypot(c.p[0] - tx, c.p[2] - tz), a0 = Math.atan2(c.p[0] - tx, c.p[2] - tz);
    const blocked = (a, y, R) => { const px = tx + Math.sin(a) * R, pz = tz + Math.cos(a) * R; for (let k = 2; k <= 40; k++) { const u = k / 40, x = tx + (px - tx) * u, z = tz + (pz - tz) * u, yy = ty + (y - ty) * u; if (u * R < 6) continue; const l = ix.inside(x, z, k === 40 ? 2 : 0); if (l && l.h + 1.5 > yy) return true; } return false; };
    const score = (y, R) => { if (blocked(a0, y, R)) return 99; let n = 0; for (const d of [-.8, -.55, -.3, .3, .55, .8]) n += blocked(a0 + d, y, R) ? 1 : 0; return n; };
    const y0 = c.p[1], cap = S.noLift ? y0 + 40 : Math.max(y0 * 2.2, y0 + 90);
    let best = null;
    for (const f of [1, .85, .7, .55]) for (let y = y0; y <= cap; y += Math.max(5, R0 * .05)) { const sc = score(y, R0 * f); if (sc <= 1) { const cost = (y - y0) + (1 - f) * R0 * 1.4; if (!best || cost < best.cost) best = { y, f, cost }; break; } }
    if (!best) for (let y = cap; y < cap + 600; y += 10) if (!blocked(a0, y, R0)) { best = { y, f: 1 }; break; }
    if (!best) return;
    c.p = [tx + Math.sin(a0) * R0 * best.f, best.y, tz + Math.cos(a0) * R0 * best.f];
    S.swing = .8;
  }


  // =============================================================== 2012 battle / 2023 heist / Void
  // Characters come from characters.js (window.CH) when it is present; scenes still build without it.
  // Seat the Sanctum on the real lot at 177 Bleecker Street: cut exactly that building (and a matching
  // twin lot if the model needs the width), face it onto the nearest real roadbed, and scale it to fit.
  const SANCTUM_LL = [40.72915, -74.00008];
  function fitSanctum(D) {
    // The one Sanctum stands on its real lots through the MCU sites registry (mcu-sites.js): report
    // where, and leave the lots and the model to it.
    if (window.MCU) { const f = MCU.sanctum.frame(D), o = f.out(0); return { x: f.mid[0], z: f.mid[1], ry: f.ry, sx: 1, sy: 1, sz: 1, front: o, ids: new Set(), keep: () => true, H: 19.6, registry: true }; }
    const s0 = ll(D, SANCTUM_LL[0], SANCTUM_LL[1]);
    const L = D.b.map((b, i) => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); return { i, r, x: x / r.length, z: z / r.length, h: b[0] / 10, y: b[1] }; });
    let l0 = L.find(l => pip(s0[0], s0[1], l.r)) || L.reduce((a, l) => Math.hypot(l.x - s0[0], l.z - s0[1]) < Math.hypot(a.x - s0[0], a.z - s0[1]) ? l : a);
    const onRoad = (x, z) => (D.road || []).some(p => pip(x, z, K.toPts(p[0])) && !p.slice(1).some(h => pip(x, z, K.toPts(h))));
    const dirTo = (x, z) => { let best = null; for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, dx = Math.sin(a), dz = Math.cos(a); for (let d = 1; d < 45; d += .75) if (onRoad(x + dx * d, z + dz * d)) { if (!best || d < best.d) best = { d, a }; break; } } return best; };
    const share = (a, b) => a.r.filter(p => b.r.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .6)).length >= 2;
    const proj = (set, ax) => { let lo = 1e9, hi = -1e9; set.forEach(l => l.r.forEach(p => { const v = p[0] * ax[0] + p[1] * ax[1]; lo = Math.min(lo, v); hi = Math.max(hi, v); })); return [lo, hi]; };
    let set = [l0];
    const d0 = dirTo(l0.x, l0.z), a = d0 ? d0.a : 0, n = [Math.sin(a), Math.cos(a)], t = [n[1], -n[0]];
    const w0 = proj(set, t); if (w0[1] - w0[0] < 11) {
      const twin = L.filter(l => l !== l0 && Math.abs(l.h - l0.h) < 1 && share(l, l0)).sort((p, q) => Math.abs(proj([p], n)[1] - proj([l0], n)[1]) - Math.abs(proj([q], n)[1] - proj([l0], n)[1]))[0];
      if (twin) set.push(twin);
    }
    const [wl, wh] = proj(set, t), [dl, dh] = proj(set, n);
    const W = wh - wl, Dp = dh - dl, cw = (wl + wh) / 2, cd = (dl + dh) / 2;
    const x = t[0] * cw + n[0] * cd, z = t[1] * cw + n[1] * cd;
    const H = Math.max(...set.map(l => l.h));
    const ids = new Set(set.map(l => l.i)), keys = new Set(set.map(l => l.x.toFixed(2) + ',' + l.z.toFixed(2)));
    return { x, z, ry: a, sx: Math.min(1.4, Math.max(.7, W / 15)), sz: Math.min(1.6, Math.max(.7, Dp / 20)), sy: Math.min(1.3, Math.max(.85, H / 17)), front: [x + n[0] * Dp / 2, z + n[1] * Dp / 2], ids, keep: (cx, cz) => !keys.has(cx.toFixed(2) + ',' + cz.toFixed(2)), H };
  }
  function placeSanctum(S, F, lit) { if (F.registry) return null; const g = L.sanctum(S, F.x, F.z, F.ry, lit); if (g) g.scale.set(F.sx, F.sy, F.sz); return g; }
  // Default character placements. staging.js (window.STAGE[sceneKey]) can take over a scene's cast:
  // the defaults are then recorded in S.castDefaults / S.rides instead of being built here.
  const staged = S => !!(window.STAGE && STAGE[S.key]);
  function cast(S, list) { if (staged(S)) { (S.castDefaults = S.castDefaults || []).push(...list); return []; } if (!window.CH) return []; return list.map(([kind, x, y, z, o = {}]) => { try { const k = CH.kinds.includes(kind) ? kind : kind.split('-')[0]; return CH.figure(S, k, x, z, { y, ...o }); } catch (e) { console.warn('figure', kind, e); return null; } }).filter(Boolean); }
  function rideAlong(S, obj, kind, o = {}) { if (staged(S)) { (S.rides = S.rides || []).push({ obj, kind, o }); return null; } if (!window.CH || !obj) return null; const S0 = { add: g => obj.add(g), up: f => S.up(f), label: () => {} }; let f; try { f = CH.figure(S0, CH.kinds.includes(kind) ? kind : kind.split('-')[0], 0, 0, o); } catch (e) { return null; } obj.children.forEach(c => { if (c !== f && c.isMesh) c.visible = false; }); return f; }
  async function midtownCore(S, D, o) {
    const gct = ll(D, 40.75272, -73.97723), met = ll(D, 40.75352, -73.97653), chr = ll(D, 40.75162, -73.97546);
    const B = await baseA(S, D, o.pre, { cut: [[met[0], met[1], 48]], shadow: 600, at: [met[0], 0, met[1]] });
    await pause();
    const tw = L.tower(S, met[0], met[1], { ry: GRID + Math.PI, sign: o.sign, logo: o.logo, variant: o.variant || (o.logo ? 'avengers' : 'stark2012'), lit: B.lit + .6 });
    // Grand Central, the viaduct round it, the Chrysler Building and the streets between are the city's own
    // (districts/gct.js). The scenes here bring their own wrecks and crowds.
    await pause();
    const mid = K.districts.use(S, D, 'gct', { without: o.without || ['traffic', 'crowd'] });
    await pause();
    return { B, gct, met, chr, tw, mid };
  }
  async function battle(S, D, heist) {
    const { B, gct, met, chr, mid } = await midtownCore(S, D, { pre: heist ? 'day' : 'day', sign: 'STARK' });
    // As in the film: the Tesseract beam fires straight up from the roof into a flat portal directly overhead.
    const top = 268, pc = [met[0], 560, met[1]];
    L.portal(S, pc[0], pc[1], pc[2], 175, { rx: Math.PI / 2 });
    const beam = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, pc[1] - top, 12, 1, true), new T.MeshBasicMaterial({ color: '#bfe2ff', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
    beam.position.set(met[0], (pc[1] + top) / 2, met[1]); S.add(beam);
    const halo = new T.Mesh(new T.CylinderGeometry(5, 5, pc[1] - top, 16, 1, true), new T.MeshBasicMaterial({ color: '#7fc4ff', transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.copy(beam.position); S.add(halo);
    S.up(t => { beam.material.opacity = .7 + Math.sin(t * 13) * .15; halo.scale.x = halo.scale.z = 1 + Math.sin(t * 7) * .15; });
    glow(S, '#aee0ff', 40, met[0], top, met[1], 1);
    await pause();
    // Leviathans, skiff swarm and foot soldiers: chitauri.js
    // Real scale: the Avengers stand on the viaduct deck in front of Grand Central, 1.8 m tall among 2 m soldiers.
    // They stand where the bridge from Pershing Square lands on the roadway in front of the terminal (the district's anchor).
    const hp = mid.at('hero'), hero = [hp[0], hp[2]], deckY = mid.anchors.deckY;
    const lev = CHI.invasion(S, { met, gct, chr, pc, heist, ix: B.ix, gc: mid.anchors.terminal, hero: [hero[0], deckY, hero[1]], spots: spots(B.ix, heist ? 30 : 80, gct[0], gct[1], 300, rng(31), 2) }).lev;
    // the still's frame: origin at the Avengers on the deck, x to the east side of Park Avenue, z south along it
    const sx = Math.sin(GRID), sz = Math.cos(GRID), fr = (lx, ly, lz) => [hero[0] + lx * sz + lz * sx, deckY + ly, hero[1] - lx * sx + lz * sz];
    S.frameAt = fr; S.maxPolar = Math.PI * .8;
    await pause();
    const R = rng(4);
    cars(S, spots(B.ix, 110, gct[0], gct[1], 450, R, 2.5).map(s => [s[0], s[1], s[2] + (R() < .5 ? Math.PI : 0) + (R() - .5) * .3, R() < .22 ? 1.4 : 0]));
    const fires = [mg(gct, -70, 95), mg(gct, 90, 140), mg(gct, -140, -60), mg(chr, -40, 30), mg(gct, 30, 230), mg(met, 120, 120)];
    fires.forEach(([x, z], i) => fire(S, x, 0, z, 1 + (i % 3) * .4));
    haze(S, fires.map(([x, z]) => [x, 40, z]), heist ? '#a9c8c6' : '#b7a891', 160, .28);
    await pause();
    S.label('Stark Tower', met[0], 300, met[1]);
    S.label('Chitauri portal', pc[0], pc[1] + 40, pc[2]);
    if (!(K.still && heist)) for (const [name, x, y, z] of mid.anchors.labels) S.label(name, ...mid.at([x, y, z]));   // (they pile up on the heist still's sight line)
    if (!heist) { S.labelObj('Leviathan', lev, 18); }
    else {
      const lob = mg(met, 0, -30); glow(S, '#5fc8ff', 22, lob[0], 5, lob[1], 1); const pl = new T.PointLight('#5fc8ff', 4, 80); pl.position.set(lob[0], 6, lob[1]); S.add(pl);
      S.label('Tesseract case slides to Loki', lob[0], 10, lob[1]);
      const qa = mg(gct, -150, -120);
      for (let k = 0; k < 3; k++) streak(S, (t, v) => { const a = t * 2 + k * 2.1; v.set(qa[0] + Math.cos(a) * (6 + k * 2), ((t * 30 + k * 40) % 120), qa[1] + Math.sin(a) * (6 + k * 2)); }, k === 1 ? '#ff6a5a' : '#f4fbff', 30);
      if (!K.still) S.label('Quantum arrivals, 2023', qa[0], 130, qa[1]);
    }
    if (!heist) {
      // The circle shot: the six Avengers back to back on the viaduct deck in front of the terminal, at real scale,
      // Chitauri closing in (chitauri.js puts the troops round them). Loki watches from the tower.
      const ring = [['cap', 0, 'fight'], ['blackwidow', 1, 'fight'], ['thor', 2, 'fight'], ['hulk', 3, 'fight'], ['hawkeye', 4, 'shoot-bow'], ['ironman', 5, 'hover']];
      cast(S, ring.map(([k, i, pose]) => { const a = GRID + i * Math.PI / 3, r = k === 'hulk' ? 2.3 : 1.7, x = hero[0] + Math.sin(a) * r, z = hero[1] + Math.cos(a) * r; return [k, x, deckY + (k === 'ironman' ? .35 : 0), z, { pose, ry: a }]; })
        .concat([['loki', met[0], 205, met[1] - 20, { pose: 'stand' }]]));
    }
    else { const lob = mg(met, 0, -30); cast(S, [['loki-muzzled', lob[0] + 4, 0, lob[1] + 4, { pose: 'run' }]]); }
    await pause();
    const p = mg(met, -330, -700), t = mg(met, 0, 0);
    S.cam = cam([p[0], 170, p[1]], [t[0], 400, t[1]], 56); S.noLift = true;
    if (heist) { const q = mg(met, 210, -330); S.cam = cam([q[0], 70, q[1]], [t[0], 120, t[1]], 46); }
    else battleBeats(S, S.cam, [hero[0], deckY, hero[1]], [[...mg(gct, -60, -760), 175], [...mg(gct, 1, -430), 70], [...mg(gct, 1, -200), 24]]);   // swoop in over Murray Hill and down the Park Ave canyon
    // The still: the circle on the viaduct seen from the terminal's side, looking south down the Pershing Square
    // bridge as a Leviathan comes over Park Avenue low enough to fill the sky. (The swoop and the circle shot of
    // the animated version are battleBeats above.)
    if (K.still && !heist) {
      S.still = 28; S.cam = cam(fr(-2.5, 2.4, -7.5), fr(2, 7, 30), 60); S.orbit = { az: [-.5, .5], dist: [.45, 1.05], polar: [1.05, Math.PI * .62] };
      if (window.STK) { await pause(); battleStill(S, fr, deckY); STK.hold(S); }
    }
    if (K.still && heist) {
      const hf = (x, y, z) => { const q = mg(met, x, z); return [q[0], y, q[1]]; };
      // The still: the four from 2023 have just arrived on Park Avenue below 42nd Street and are looking up it,
      // past Grand Central, at Stark Tower with the portal open over the roof and a Leviathan coming round the tower.
      S.frameAt = hf; S.still = 6; S.swing = 0; S.maxPolar = Math.PI * .86; S.camPlanned = true;
      { const so = S.solid; if (so) S.solid = (x, z) => { const h = so(x, z); return h < 3 ? 0 : h; }; S.camFloor = .4; }   // the camera is at knee height on the roadway
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? cam(hf(4.3, .6, -351.6), hf(2.2, 96, -176), 86) : cam(hf(3.4, .55, -351.6), hf(1.7, 95.3, -175.8), 76);   // aimed at the tower's roof; the target is half way there
      S.orbit = { az: [-.25, .25], dist: [.97, 1.04], polar: [1.75, 2.3] };
      if (window.STK && window.CH) { await pause(); heistStill(S, hf); }
    }
    const h = mg(met, -700, -900); S.hero = cam([h[0], 260, h[1]], [t[0], 220, t[1]], 40);
  }
  // Park Avenue at 40th Street for the heist's still. Frame: x east, z north toward the tower (metres from it), y up.
  function heistStill(S, hf) {
    const o = hf(0, 0, 0), n = hf(0, 0, 1), ry = Math.atan2(n[0] - o[0], n[2] - o[2]), PI = Math.PI;
    const fig = (kind, x, z, o2) => { const q = hf(x, 0, z); try { return CH.figure(S, kind, q[0], q[2], { y: .12, ry, ...o2 }); } catch (e) { return null; } };
    // Rogers in the suit, Banner as the Hulk, and two in plain dark clothes for Stark and Lang (characters.js has no
    // figure of either out of armour): its civilians, as they are.
    const team = [fig('civilian', 1.9, -348.6, { pose: 'stand', outfit: 'tailored', build: 'average', ry: ry + .2 }), fig('cap', 3.5, -348.9, { pose: 'stand', ry: ry - .05 }),
      fig('civilian', 5.0, -348.4, { pose: 'watch', outfit: 'student', build: 'slim', ry: ry - .2 }), fig('hulk', 6.9, -346.6, { pose: 'stand', ry: ry - .3 })];
    const p = hf(1.2, 2.5, -348.6); S.label('Arrived from 2023', ...p);
    const k = STK.kit(S, { seed: 2023 }), rnd = k.rnd;
    k.push(o[0], .1, o[2], ry);
    // the avenue as the invasion has left it: scorched and cracked, glass and masonry down from the towers
    for (const [x, z, r] of [[-6, -338, 3], [9, -330, 2.4], [-2, -322, 2.8], [5, -343, 1.4], [-12, -350, 2.2], [3, -306, 3.2]]) { k.disc('#151517', x, z, r * .5, .03); for (let i = 0; i < 7; i++) k.crack(x, z, r * 1.3 + rnd(2.5), i * .9 + rnd(.4)); k.rubble(x, z, r, 26, undefined, { heap: .2, big: 1, bars: 3 }); }
    k.rubble(11.5, -345, 2.4, 40, undefined, { big: 1.4, bars: 4 }); k.rubble(-9.5, -344, 2, 30, undefined, { big: 1.1 });
    k.shards(2, -345, 6, 120); k.shards(-6, -336, 5, 80); k.papers(2, -342, 10, 60); k.papers(0, -325, 12, 50);
    k.car(-4.6, -343.5, .5, { type: 'taxi', wreck: 1 }); k.car(-9.5, -335, 2.2, { type: 'sedan', wreck: 1, col: '#3a4658' }); k.car(10.8, -338.5, -.35, { type: 'police', wreck: 1 });
    k.car(-1.5, -331, 1.3, { type: 'suv', wreck: 1, col: '#1d1e20' }); k.car(7.5, -327, .1, { type: 'bus', wreck: 1 }); k.car(-11, -324, 3.3, { type: 'taxi', wreck: 1 }); k.car(1.5, -312, 1.9, { type: 'van', wreck: 1, col: '#d9d6cc' });
    k.hydrant(13.2, -349); k.signpost(13.4, -346.5, PI / 2, '#1f6a3a'); k.bin(13.3, -343.8); k.newsbox(13.4, -341.5, -PI / 2, '#b3261e'); k.mailbox(-14.2, -347, PI / 2);
    k.push(8.5, 0, -349.8, .4, 1, 0, 1.45); k.lamp(0, 0, 0, 7.5, '#2b3a33'); k.pop();
    k.jersey(-13, -340, .2); k.barrier(12.4, -334, .3, 'nypd'); k.trafficCone(6.4, -345.6); k.trafficCone(0.4, -346.4);
    k.pop();
    for (const [x, z, h] of [[-8, -334, 26], [9, -326, 34], [-2, -300, 40]]) { const q = hf(x, 1, z); k.plume(q[0], q[1], q[2], h, { n: 14, size: 2.6, shade: .16, wind: [.25, .12] }); }
    const d = hf(0, 0, -335); k.dust(d[0], d[2], 14, 16, { y: .8, h: 3, size: 5, shade: .6, alpha: .14 });
    // New Yorkers getting off the avenue, two officers waving them on
    const P = (x, z, a, o2) => { const q = hf(x, 0, z); return k.person(q[0], q[2], ry + a, { y: .12, lod: 1, ...o2 }); };
    P(-3.2, -346.2, 2.6, { pose: 'run' }); P(-7.4, -347.5, 2.9, { pose: 'run' }); P(11.6, -347.2, 3.4, { pose: 'run' }); P(9.4, -343, 2.2, { pose: 'crouch' });
    P(-11.8, -342.6, 1.4, { pose: 'crouch' }); P(-6.2, -340.4, 3.1, { pose: 'run' }); P(12.6, -340, -1.4, { pose: 'gesture', role: 'cop' }); P(-12.8, -337, 1.6, { pose: 'gesture', role: 'cop' });
    P(4, -335, 3, { pose: 'run' }); P(-2, -328, 2.8, { pose: 'run' }); P(7, -320, 3.3, { pose: 'run' });
    k.finish('Heist street, still');
    const was = S.onStill; S.onStill = t => { was && was(t); team.forEach((f, i) => { if (f && f.rig && f.rig.head) f.rig.head.rotation.x = i === 3 ? -.42 : -.5; }); };
    STK.hold(S);
  }
  // The bridge deck at the frozen moment: what the invasion has left on it, and who is still there.
  // Frame: x across the deck (east +), y above the deck, z south along the bridge from the Avengers.
  function battleStill(S, fr, deckY) {
    const k = STK.kit(S, { seed: 2012 }), rnd = k.rnd, PI = Math.PI, o = fr(0, 0, 0), ry = Math.atan2(fr(1, 0, 0)[0] - o[0], fr(1, 0, 0)[2] - o[2]) - PI / 2;
    k.push(o[0], o[1], o[2], ry);
    // the deck itself: patched asphalt, expansion joints and tyre-dark lanes
    for (let z = -6; z < 100; z += 11.5) k.slab('#26282c', 0, z, z > 9 ? 9.6 : 16, .16, 0, .024);
    for (let i = 0; i < 26; i++) { const z = rnd(-8, 98); k.slab(k.pick(['#3c3f45', '#50535a', '#454850', '#34363b']), rnd(-3.6, 3.6), z, rnd(1.2, 3.4), rnd(1.5, 6), rnd(-.06, .06), .022); }
    // blast scars, cracks and what fell from the towers either side
    for (const [x, z, r] of [[3.2, 7.5, 2.2], [-2.7, 15, 3], [0.9, 24, 1.8], [3.2, 33, 2.6], [-1.4, 44, 2.2], [1.4, 60, 3], [-2.9, 73, 2.4], [6, -3.5, 1.6]]) {
      for (let i = 0; i < 5; i++) k.disc(i ? '#19191b' : '#0e0e0f', x + (i ? rnd(-.6, .6) * r : 0), z + (i ? rnd(-.6, .6) * r : 0), r * (i ? rnd(.25, .5) : .5), .03 + i * .001);
      for (let i = 0; i < 7; i++) k.crack(x, z, r * 1.2 + rnd(2.5), i * .9 + rnd(.4));
      k.rubble(x, z, r * .8, 14, ['#3d3f42', '#4a4c4f', '#2c2d2f'], { heap: .15, dust: false });
    }
    k.rubble(7.4, 9, 2.6, 46, undefined, { bars: 5, big: 1.3 }); k.rubble(-4.2, 28, 3.2, 60, undefined, { bars: 7, big: 1.5 }); k.rubble(3.9, 49, 2.8, 44, undefined, { bars: 4 }); k.rubble(-3.8, 62, 2.4, 36);
    k.rubble(5.2, -5.5, 2, 34, undefined, { bars: 3, big: 1.2 }); k.rubble(-7.5, -2, 1.6, 22);
    for (let i = 0; i < 46; i++) { const z = rnd(-8, 95), x = rnd(-7.5, 7.5) * (z > 9 ? .58 : 1), sz = rnd(.2, .7); k.rock('matte', k.pick(['#8a8680', '#9b968c', '#6f6b66', '#a39a8a']), x, 0, z, sz * rnd(.8, 1.6), sz * .7, sz, rnd(6), rnd(-.3, .3)); }
    k.shards(0, 20, 4.5, 420); k.shards(2.6, 14, 3, 160); k.shards(-2.9, 20, 3, 160); k.shards(2, -4, 5, 150); k.shards(0, 55, 4.5, 300);
    k.papers(0, 18, 4.5, 30); k.papers(0, 50, 4.5, 26);
    for (const [x, z, a, L] of [[2.2, 9, .35, 9], [1.7, 9.4, .33, 8], [-2, 30, -.2, 12], [-1.6, 30, -.22, 11]]) k.slab('#101011', x + Math.sin(a) * L / 2, z + Math.cos(a) * L / 2, .22, L, a, .028);
    // traffic caught on the bridge: cabs and cars left where they stopped, some thrown, one burning; a bus across two lanes
    k.car(3.1, 13.5, .5, { type: 'taxi', wreck: .5 }); k.car(-3.1, 19, 2.9, { type: 'sedan', col: '#2a2c30', wreck: 1 });
    k.car(1.3, 33.5, 3.3, { type: 'taxi' }); k.car(-0.9, 39.5, .25, { type: 'bus', wreck: .25 }); k.car(3.2, 41, 3.0, { type: 'sedan', col: '#c9ccd1' }); k.car(2.8, 47.5, 2.6, { type: 'taxi', wreck: .4 });
    k.car(-3.2, 52, .1, { type: 'suv', col: '#1d1f23' }); k.car(0.6, 57, 1.2, { type: 'van', col: '#e8e6e0', wreck: .6 }); k.car(3.2, 63, 3.2, { type: 'taxi' }); k.car(-1.3, 66, 3.1, { type: 'sedan', col: '#6b0f14' });
    k.car(-3.1, 72, -.05, { type: 'taxi' }); k.car(1.4, 76, .2, { type: 'truck', col: '#3d5a7a' }); k.car(3.4, 84, 3.1, { type: 'sedan', col: '#22344f' }); k.car(-1.2, 88, 0, { type: 'taxi' }); k.car(-3.2, 93, 3.2, { type: 'suv', col: '#7a8087' });
    k.car(6.1, -2.2, 1.9, { type: 'taxi', wreck: .8, roll: .5, y: .35 });
    k.car(-1.9, 15.2, 1.2, { type: 'taxi', wreck: 1, roll: PI, y: 1.55 });   // on its roof
    // NYPD: two cruisers angled across the deck, lights on, officers behind the doors; sawhorses knocked aside
    k.car(2.4, 24.5, -2.2, { type: 'police', lit: 1 }); k.car(-2.1, 26.5, 2.4, { type: 'police', lit: 1 });
    k.barrier(0.3, 21.6, .3); k.barrier(-3.5, 23.2, 1.3); k.barrier(3.7, 29, -.4); k.trafficCone(1, 22.6); k.trafficCone(-0.3, 23.4, 1); k.trafficCone(1.7, 28.6); k.trafficCone(-0.9, 29.4, 1);
    // the fire brigade further down, an ambulance behind it
    k.car(-2, 80.5, 3.05, { type: 'fire', lit: 1 }); k.car(2.1, 69.5, 3.3, { type: 'ambulance', lit: 1 });
    k.pop();
    const P = (x, z, r, opt) => { const q = fr(x, 0, z); return k.person(q[0], q[2], ry + r, { y: deckY, ...opt }); };
    P(3.1, 25.6, 2.6, { role: 'cop', pose: 'crouch' }); P(1.8, 25.9, 3.4, { role: 'cop', pose: 'crouch' }); P(-2.8, 27.4, 3.0, { role: 'cop', pose: 'fight' }); P(-1.4, 28.2, 3.3, { role: 'cop', pose: 'crouch' }); P(0.2, 31, 3.1, { role: 'cop', pose: 'gesture', lod: 1 });
    for (const [x, z] of [[0.9, 45], [-1.7, 49], [2, 53], [-0.6, 60], [2.6, 58], [-2.4, 64], [0.3, 70], [1.4, 74], [-1.4, 77], [2.9, 79]]) P(x, z, rnd(-.4, .4), { pose: 'run', lod: 1 });
    P(-3, 82.5, 3.1, { role: 'fire', pose: 'gesture', lod: 1 }); P(-0.7, 82, 2.8, { role: 'fire', pose: 'stand', lod: 1 }); P(-1.2, 85, .2, { role: 'fire', pose: 'run', lod: 1 }); P(1.4, 71.5, 3.1, { role: 'fire', coat: '#22324a', pose: 'crouch', lod: 1 });
    // fire and smoke: the burning car, the cab on its roof, and columns from the streets either side of the bridge
    const w = fr(-3.1, 0, 19), w2 = fr(-1.9, 0, 15.2);
    K.fire(S, w[0], deckY + .9, w[2], .32, { smoke: false, n: 160 });
    k.plume(w[0], deckY + 1.5, w[2], 46, { size: 2.2, n: 18, wind: [-0.25, .3], shade: .07, alpha: .62 });
    k.plume(w2[0], deckY + 1.5, w2[2], 22, { size: 1.4, n: 10, wind: [-0.25, .3], shade: .1, alpha: .4 });
    for (const [x, z, h, sz] of [[-11, 34, 90, 7], [10.4, 58, 120, 9], [-12.2, 96, 150, 11], [11.6, 128, 110, 9], [-9.9, 170, 170, 13], [12.8, 210, 140, 12], [16, 6, 60, 5]]) { const q = fr(x, -deckY, z); k.plume(q[0], 2, q[2], h, { size: sz, n: 16, wind: [-0.3, .32], shade: .13, alpha: .5, spread: 2.6 }); }
    { const q = fr(0, 0, 60); k.dust(q[0], q[2], 34, 26, { y: deckY + .5, h: 5, size: 7, alpha: .13 }); const q2 = fr(0, 0, 125); k.dust(q2[0], q2[2], 60, 30, { y: deckY, h: 14, size: 16, alpha: .12, shade: .66 }); }
    k.finish('Park Avenue viaduct, still');
  }
  // Camera beats for the battle: the wide view of the portal over Stark Tower, a swoop down Park Avenue to the
  // Avengers on the viaduct, one slow circle round them at chest height (as in the film), and back up. Any drag,
  // zoom or fly hands the camera to the viewer; the reset button starts the beats again. S.beatT pins the clock.
  function battleBeats(S, wide, c, via) {
    S.camPlanned = true; S.swing = 1e-6;   // keeps the viewer's own swing and auto-rotate out of the way
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const V = (a) => new T.Vector3(a[0], a[1], a[2]), W0 = V(wide.p), WT = V(wide.t), C0 = V(c), A0 = GRID, RC = 6.6, sm = x => x * x * (3 - 2 * x);
    const D = { wide: 16, down: 8, circle: 18, up: 7 }, per = D.wide + D.down + D.circle + D.up;
    const ringAt = (a, P, Q) => { P.set(C0.x + Math.sin(a) * RC, C0.y + 1.75, C0.z + Math.cos(a) * RC); Q.set(C0.x, C0.y + 1.9, C0.z); };
    const P = new T.Vector3(), Q = new T.Vector3(), P1 = new T.Vector3(), Q1 = new T.Vector3(), Pw = new T.Vector3();
    const swayed = (k, out) => { const a = Math.sin(k * Math.PI * 2) * .3, d = W0.clone().sub(WT); out.set(WT.x + d.x * Math.cos(a) + d.z * Math.sin(a), W0.y, WT.z - d.x * Math.sin(a) + d.z * Math.cos(a)); };
    // the swoop: from the wide view, over the rooftops and down the canyon to chest height beside the group
    swayed(.5, Pw); ringAt(A0, P1, Q1);
    const dive = new T.CatmullRomCurve3([Pw.clone(), ...via.map(q => V([q[0], q[2], q[1]])), P1.clone()], false, 'centripetal');
    const back = new T.CatmullRomCurve3([P1.clone(), ...via.slice().reverse().map(q => V([q[0], q[2], q[1]])), (swayed(0, Pw), Pw.clone())], false, 'centripetal');
    const look = (u, out) => { const k = sm(Math.min(1, u * 1.5)); out.copy(WT).lerp(Q1, k); };
    function pose(t) {   // -> fov; sets P (camera) and Q (target)
      if (t < D.wide) { swayed(t / D.wide * .5, P); Q.copy(WT); return wide.fov; }
      t -= D.wide;
      if (t < D.down) { const u = sm(t / D.down); dive.getPointAt(u, P); look(u, Q); return wide.fov + (50 - wide.fov) * u; }
      t -= D.down;
      if (t < D.circle) { ringAt(A0 + sm(t / D.circle) * Math.PI * 2, P, Q); return 50; }
      t -= D.circle; const u = sm(t / D.up); back.getPointAt(u, P); look(1 - u, Q); return 50 + (wide.fov - 50) * u;
    }
    S.beatPose = t => { const f = pose(((t % per) + per) % per); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    const st = new WeakMap();
    S.scene.onBeforeRender = (r, sc, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S); if (!v || !v.controls) return;
      let s = st.get(v); if (!s) { s = { on: false }; st.set(v, s); }
      if (!v.swing) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; v.controls.minDistance = 3; }
      const f = pose(S.beatT != null ? S.beatT : (S.t - s.t0) % per);
      v.controls.target.copy(Q); cam.position.copy(P); cam.lookAt(Q); cam.updateMatrixWorld(); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }

  async function voidScene(S, D) {
    const { B, met } = await midtownCore(S, D, { pre: 'void', variant: 'watchtower', sign: null });
    const vc = mg(met, 190, -230);
    const m = new T.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'uniform float t;varying vec3 n;varying vec3 vp;void main(){vec3 p=position;float w=sin(p.x*.05+t)*sin(p.z*.06+t*.7)*6.;p+=normal*w;n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(p,1.);vp=-mv.xyz;gl_Position=projectionMatrix*mv;}', fragmentShader: `varying vec3 n;varying vec3 vp;void main(){float f=pow(1.-abs(dot(normalize(vp),n)),2.5);vec3 c=mix(vec3(.0),vec3(.08,.09,.1),f);gl_FragColor=vec4(c,.97-f*.25);${K.OUT}}` });
    const dome = new T.Mesh(new T.SphereGeometry(85, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.position.set(vc[0], 0, vc[1]); S.add(dome);
    S.up(t => { m.uniforms.t.value = t; const k = 1 + Math.sin(t * .4) * .04; dome.scale.set(k, k * (1 + Math.sin(t * .3) * .05), k); });
    haze(S, Array.from({ length: 30 }, (_, i) => [vc[0] + Math.cos(i) * 100, 20 + (i % 5) * 18, vc[1] + Math.sin(i * 1.7) * 100]), '#2b2e2c', 120, .4);
    // shadows burned onto walls and pavement
    const sil = new T.MeshBasicMaterial({ map: K.silhouette(), color: '#050505', transparent: true, alphaTest: .4, side: T.DoubleSide, depthWrite: false });
    const R = rng(8), geo = new T.PlaneGeometry(1.1, 2.2); geo.translate(0, 1.1, 0);
    const placed = [];
    for (const l of B.lots) {
      if (Math.hypot(l.x - vc[0], l.z - vc[1]) > 300 || placed.length > 260) continue;
      const r = l.ring;
      for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz); if (Ln < 6) continue; const nx = -dz / Ln, nz = dx / Ln; const k = Math.floor(Ln / 9); for (let j = 0; j < k; j++) { if (R() > .45) continue; const u = (j + .5) / k; placed.push([a[0] + dx * u + nx * .15, a[1] + dz * u + nz * .15, Math.atan2(nx, nz), 1 + R() * .3]); } }
    }
    placed.forEach(([x, z, ry, s]) => { const m2 = new T.Mesh(geo, sil); m2.position.set(x, 0, z); m2.rotation.y = ry; m2.scale.setScalar(s * 2.2); S.add(m2); });
    spots(B.ix, 70, vc[0], vc[1], 160, R, 1).forEach(([x, z]) => { const g2 = new T.Mesh(geo, sil); g2.rotation.x = -Math.PI / 2; g2.rotation.z = R() * 6; g2.position.set(x, .12, z); g2.scale.setScalar(2.2); S.add(g2); });
    glow(S, '#ffd77a', 50, met[0], 330, met[1], .9); glow(S, '#fff3c4', 16, met[0], 330, met[1], 1);
    S.label('Watchtower, formerly Avengers Tower', met[0], 300, met[1]);
    S.label('The Void', vc[0], 100, vc[1]);
    const sl = mg(vc, -60, 120); S.label('Shadows burned onto the walls', sl[0], 14, sl[1]);
    S.label('The Sentry', met[0], 345, met[1]);
    cast(S, [['void', vc[0], 0, vc[1], { scale: 9 }], ['sentry', met[0], 330, met[1], { pose: 'fly', scale: 5 }]]);
    { const R = rng(91); cast(S, Array.from({ length: 26 }, () => { const q = mg(vc, (R() - .5) * 140, 60 + R() * 120); return ['shadow-burn', q[0], .06, q[1], { ry: R() * 6.28, scale: 1.6 }]; })); }
    const p = mg(vc, -150, 330), t = mg(vc, 0, 0); S.cam = cam([p[0], 60, p[1]], [t[0], 60, t[1]], 46);
  }

  // =============================================================== 1943 Brooklyn
  function rebirth(S, D) {
    const B = base(S, D, 'day', { filter: (x, z, h, y) => y > 0 && y <= 1943, land: { land: '#4a4640' } });
    const R = rng(43);
    const shop = B.ix.near(0, 0);
    const ry = facing(B.ix, shop.x, shop.z);
    const fx = shop.x, fz = shop.z;
    // light pouring from the shop front
    const front = [fx + Math.sin(ry) * 9, fz + Math.cos(ry) * 9];
    const capsule = new T.Mesh(new T.CapsuleGeometry(1, 2.2, 8, 16), new T.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: .05, transmission: .5, emissive: '#bfe4ff', emissiveIntensity: 3 }));
    capsule.position.set(front[0], 2.2, front[1]); S.add(capsule);
    for (let k = 0; k < 3; k++) { const r = new T.Mesh(new T.TorusGeometry(1.5, .12, 6, 24), std('#9aa3aa', .3, .9)); r.rotation.x = Math.PI / 2; r.position.set(front[0], .8 + k * 1.4, front[1]); S.add(r); }
    glow(S, '#d8efff', 40, front[0], 3, front[1], 1); const pl = new T.PointLight('#cfe9ff', 9, 70, 1.5); pl.position.set(front[0], 4, front[1]); S.add(pl);
    const sg = panel(S, sign('ANTIQUES', { w: 512, h: 96, col: '#e2c27a', bg: '#121212', size: 64 }), 7, 1.3, front[0], 4.6, front[1], ry, .9);
    S.label('Antique shop, the S.S.R. lab', front[0], 9, front[1]);
    S.label('Vita-Ray chamber', front[0], 5.2, front[1]);
    const cols = ['#1b1b1b', '#3a1a17', '#23322a', '#2b2b33', '#e1b12c'];
    spots(B.ix, 26, fx, fz, 160, R, 3).forEach(([x, z, a], i) => S.add(L.oldCar(cols[i % cols.length], x, z, a + (R() < .5 ? Math.PI : 0))));
    const wv = toWater(D, fx, fz, Math.sin(ry + Math.PI / 2), Math.cos(ry + Math.PI / 2));
    const pier = box(10, 1, 30, std('#5a4634', .9), wv[0], .4, wv[1]); pier.rotation.y = ry; S.add(pier);
    const sub = new T.Group(); sub.position.set(wv[0], 1.4, wv[1]); sub.rotation.y = ry;
    const hull = new T.Mesh(new T.CapsuleGeometry(.9, 5, 8, 16), std('#2c2f2e', .4, .7)); hull.rotation.x = Math.PI / 2; sub.add(hull);
    sub.add(box(.9, 1, 1.4, std('#2c2f2e', .4, .7), 0, 1, .5)); S.add(sub);
    S.label("Kruger's one-man sub", wv[0], 5, wv[1]);
    S.label('Waterfront', wv[0], 2, wv[1] + 20);
    S.cam = cam([front[0] + Math.sin(ry) * 55 + 30, 26, front[1] + Math.cos(ry) * 55 + 30], [front[0], 6, front[1]], 44);
  }

  // =============================================================== Stark Expo
  function expo(S, D) {
    const B = base(S, D, 'night', { land: { park: '#26341f' } });
    const u = ll(D, 40.74610, -73.84485);
    L.unisphere(S, u[0], u[1]);
    const pool = new T.Mesh(new T.RingGeometry(14, 48, 64), new T.MeshPhysicalMaterial({ color: '#0d1b26', roughness: .05, metalness: .2, clearcoat: 1 })); pool.rotation.x = -Math.PI / 2; pool.position.set(u[0], .15, u[1]); S.add(pool);
    const rim = new T.Mesh(new T.TorusGeometry(48, .5, 6, 96), std('#9b978e', .8)); rim.rotation.x = Math.PI / 2; rim.position.set(u[0], .3, u[1]); S.add(rim);
    const jets = []; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; jets.push([u[0] + Math.cos(a) * 30, u[1] + Math.sin(a) * 30]); }
    const jp = new Float32Array(48 * 20 * 3), jg = new T.BufferGeometry(); jg.setAttribute('position', new T.BufferAttribute(jp, 3));
    S.add(new T.Points(jg, new T.PointsMaterial({ map: K.dotTex, color: '#cfe6ff', size: .8, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false })));
    S.up(t => { jets.forEach(([x, z], i) => { for (let k = 0; k < 20; k++) { const s = ((t * .8 + k / 20) % 1); const dx = x - u[0], dz = z - u[1], L2 = Math.hypot(dx, dz); jp.set([x - dx / L2 * s * 6, 9 * s * (1 - s) * 4, z - dz / L2 * s * 6], (i * 20 + k) * 3); } }); jg.attributes.position.needsUpdate = true; });
    // Expo pylons and light arches
    const red = emis('#ff3b2f', 3), gold = emis('#ffc874', 2.5);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = 80; const x = u[0] + Math.cos(a) * r, z = u[1] + Math.sin(a) * r; const py = box(2, 22, 2, std('#d9d7d2', .4, .3), x, 11, z); S.add(py); S.add(box(2.2, 18, .3, i % 2 ? red : gold, x, 11, z + 1.1)); }
    const R = rng(10), ds = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI + Math.PI * .2, r = 62; ds.push(L.drone(S, u[0] + Math.cos(a) * r, 0, u[1] + Math.sin(a) * r, -a - Math.PI / 2)); }
    const fl = []; for (let i = 0; i < 10; i++) fl.push(L.drone(S, u[0], 30, u[1], 0, true));
    S.up(t => fl.forEach((d, i) => { const a = t * .25 + i * .63; d.position.set(u[0] + Math.cos(a) * (60 + i * 5), 25 + Math.sin(t + i) * 8 + i * 3, u[1] + Math.sin(a) * (60 + i * 5)); d.rotation.y = -a; }));
    streak(S, (t, v) => { const a = t * .9; v.set(u[0] + Math.cos(a) * 45, 40 + Math.sin(a * 2) * 14, u[1] + Math.sin(a) * 45); }, '#ff6a3a', 50);
    streak(S, (t, v) => { const a = -t * .8 + 2; v.set(u[0] + Math.cos(a) * 55, 34 + Math.cos(a * 2) * 10, u[1] + Math.sin(a) * 55); }, '#c9d3dc', 50);
    // fireworks
    const fwN = 3, fw = [];
    for (let k = 0; k < fwN; k++) { const n = 140, p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const dir = []; for (let i = 0; i < n; i++) { const v = new T.Vector3(R() - .5, R() - .5, R() - .5).normalize(); dir.push(v); } const m = new T.PointsMaterial({ map: K.dotTex, color: ['#ff4a3a', '#ffd27a', '#ffffff'][k], size: 3, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); S.add(new T.Points(g, m)); fw.push({ p, g, dir, m, c: [u[0] + (R() - .5) * 200, 110 + R() * 60, u[1] - 120 - R() * 100] }); }
    S.up(t => fw.forEach((f, k) => { const s = ((t * .3 + k / fwN) % 1); f.dir.forEach((d, i) => f.p.set([f.c[0] + d.x * s * 40, f.c[1] + d.y * s * 40 - s * s * 20, f.c[2] + d.z * s * 40], i * 3)); f.g.attributes.position.needsUpdate = true; f.m.opacity = 1 - s; }));
    S.label('Unisphere', u[0], 48, u[1]);
    S.labelObj('Hammer drones', ds[4], 4);
    S.label('Iron Man and War Machine', u[0], 62, u[1] - 40);
    const ex = [u[0] + 80, u[1]]; S.label('Stark Expo pylons', ex[0], 26, ex[1]);
    S.cam = cam([u[0] + 95, 30, u[1] + 105], [u[0], 24, u[1]], 46);
  }

  // =============================================================== Harlem
  function harlem(S, D) {
    const B = base(S, D, 'night');
    const c = ll(D, 40.81002, -73.95005), st = mg(c, 0, -18);
    const R = rng(12);
    cars(S, spots(B.ix, 120, st[0], st[1], 300, R, 2.5).map(s => [s[0], s[1], s[2], R() < .35 ? 1.5 : 0]));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 7 + R() * 5; const s = box(4 + R() * 3, .8, 3 + R() * 2, std('#2c2c2e', .95), st[0] + Math.cos(a) * r, .3, st[1] + Math.sin(a) * r); s.rotation.set((R() - .5) * .9, a, (R() - .5) * .9); S.add(s); }
    const cr = new T.Mesh(new T.CircleGeometry(7, 24), std('#0d0d0d', 1)); cr.rotation.x = -Math.PI / 2; cr.position.set(st[0], .05, st[1]); S.add(cr);
    const half = mg(st, 25, 6), nypd = std('#e9ecef', .35, .4);
    for (const s of [-1, 1]) { const h = box(2.2, 1.6, 2, nypd, half[0] + s * 4, .9, half[1]); h.rotation.set(0, R(), s * .4); S.add(h); S.add(box(2.2, .25, 2.02, std('#1f4ea8', .4), half[0] + s * 4, .9, half[1])); }
    [mg(st, -40, 4), mg(st, 30, -10), mg(st, 70, 12), mg(st, -90, -8)].forEach(([x, z], i) => fire(S, x, 0, z, 1 + (i % 2) * .5));
    const down = mg(st, 55, -14);
    const hd = heli(); hd.position.set(down[0], 2.2, down[1]); hd.rotation.set(.2, 1, .5); S.add(hd); fire(S, down[0], 1, down[1], 1.3);
    const h = heli(); S.add(h);
    const spot = new T.Mesh(new T.ConeGeometry(14, 60, 24, 1, true), new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); S.add(spot);
    const sl = new T.SpotLight('#fff6e6', 30, 200, .25, .5, 1.2); S.add(sl, sl.target); sl.target.position.set(st[0], 0, st[1]);
    S.up(t => { const a = t * .15; h.position.set(st[0] + Math.cos(a) * 70, 62, st[1] + Math.sin(a) * 70); h.rotation.y = -a - Math.PI / 2; h.userData.spin(t); hd.userData.spin(0); spot.position.copy(h.position).add(new T.Vector3(st[0] - h.position.x, -62, st[1] - h.position.z).multiplyScalar(.5)); spot.lookAt(h.position); spot.rotateX(-Math.PI / 2); sl.position.copy(h.position); });
    S.label('Impact crater', st[0], 5, st[1]);
    S.label('Squad car, torn in half', half[0], 5, half[1]);
    S.label('Downed Black Hawk', down[0], 8, down[1]);
    S.labelObj('Army Black Hawk', h, 6);
    const lw = mg(st, -150, 0); S.label('West 125th Street', lw[0], 3, lw[1]);
    { const a = mg(st, -6, 0), b = mg(st, 6, 2); cast(S, [['hulk', a[0], 0, a[1], { pose: 'fight', scale: 2, ry: GRID + 1.57 }], ['abomination', b[0], 0, b[1], { pose: 'fight', scale: 2, ry: GRID - 1.57 }]]); }
    const p = mg(st, 120, -150); S.cam = cam([p[0], 45, p[1]], [st[0], 8, st[1]], 44);
  }

  // billboards on walls facing a point
  function billboards(S, lots, cx, cz, rad, R, max = 90, k = 1.8) {
    const ads = ['LUMEN', 'KESTREL', 'HALCYON', 'ORBIT 7', 'NOVA', 'MERIDIAN', 'TIDEWATER', 'ARCADIA', 'FLUX', 'PARAGON', 'VESPER', 'SUMMIT', 'ECHO', 'BROADWAY'];
    const pals = [['#e8212b', '#fff'], ['#0b0b0b', '#ffd400'], ['#1f5fd6', '#fff'], ['#ffd400', '#111'], ['#0f8f6a', '#fff'], ['#ff5a1f', '#fff'], ['#ffffff', '#e8212b'], ['#7a1fd6', '#fff'], ['#111', '#4fe3ff']];
    const texs = ads.map((w, i) => { const [bg, fg] = pals[i % pals.length]; return sign(w, { w: 512, h: 512, draw: (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.globalAlpha = .18; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(W * (.2 + j * .15), H * (.3 + (j % 2) * .4), 60 + j * 30, 0, 7); g.fill(); } g.globalAlpha = 1; g.font = '700 120px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText(w, W / 2, H * .58); g.font = '400 34px Roboto Condensed, sans-serif'; g.fillText(i % 3 ? 'NOW PLAYING' : 'TIMES SQUARE', W / 2, H * .75); } }); });
    let n = 0; const out = [];
    for (const l of lots) {
      if (n >= max || l.h < 14 || Math.hypot(l.x - cx, l.z - cz) > rad) continue;
      const r = l.ring;
      for (let i = 0; i < r.length && n < max; i++) {
        const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz); if (Ln < 9) continue;
        const nx = -dz / Ln, nz = dx / Ln, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, tx = cx - mx, tz = cz - mz, tl = Math.hypot(tx, tz);
        if ((nx * tx + nz * tz) / tl < .55) continue;
        const w = Math.min(Ln * .85, 34), h = Math.min(l.h * .55, 10 + R() * 18), y = 6 + h / 2 + R() * Math.max(0, Math.min(l.h - h - 8, 30));
        out.push(panel(S, texs[(R() * texs.length) | 0], w, h, mx + nx * .5, y, mz + nz * .5, Math.atan2(nx, nz), k));
        n++;
      }
    }
    return out;
  }

  // =============================================================== Times Square
  function times(S, D) {
    const B = base(S, D, 'day');
    const c = [0, 0], ots = ll(D, 40.75629, -73.98647), tk = ll(D, 40.75900, -73.98480);
    const R = rng(11);
    billboards(S, B.lots, c[0], c[1], 190, R, 110, 1.4);
    const ol = B.ix.near(ots[0], ots[1]);
    if (ol) for (let k = 0; k < 4; k++) panel(S, sign('', { w: 256, h: 256, draw: (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, ['#e8212b', '#1f5fd6', '#ffd400', '#0f8f6a'][k]); gr.addColorStop(1, '#111'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '700 70px Anton'; g.textAlign = 'center'; g.fillText(['LIVE', 'ORBIT 7', 'NOVA', 'TIDE'][k], W / 2, H * .6); } }), 16, 14, ots[0] + UP[0] * 12, 30 + k * 16, ots[1] + UP[1] * 12, GRID + Math.PI, 1.6);
    const ball = new T.Mesh(new T.IcosahedronGeometry(3, 2), new T.MeshStandardMaterial({ color: '#fff', emissive: '#bcd8ff', emissiveIntensity: 1.6, flatShading: true, metalness: .6, roughness: .2 })); ball.position.set(ots[0], (ol ? ol.h : 110) + 8, ots[1]); S.add(ball);
    const red = new T.MeshStandardMaterial({ color: '#7a0b10', emissive: '#ff1a24', emissiveIntensity: 1.3, roughness: .2, metalness: .1, transparent: true, opacity: .92 });
    const st = new T.Group(); st.position.set(tk[0], 0, tk[1]); st.rotation.y = GRID;
    for (let i = 0; i < 16; i++) st.add(box(18, .5 * (i + 1), 1.2, red, 0, .25 * (i + 1), -i * 1.2)); S.add(st);
    const sq = mg(c, 0, -30);
    const suv = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; suv.push([sq[0] + Math.cos(a) * 11, sq[1] + Math.sin(a) * 11, -a]); }
    cars(S, suv, { color: '#0a0a0b' });
    cars(S, spots(B.ix, 70, c[0], c[1], 320, R, 3).map(s => [s[0], s[1], s[2] + (R() < .5 ? Math.PI : 0), 0]), { pal: ['#f2c318', '#f2c318', '#f2c318', '#1d1f23', '#c9ccd1'] });
    crowd(S, spots(B.ix, 420, c[0], c[1], 110, R, 1.5).map(s => [s[0], s[1]]));
    S.label('One Times Square', ots[0], (ol ? ol.h : 110) + 16, ots[1]);
    S.label('TKTS red steps', tk[0], 11, tk[1]);
    S.label('S.H.I.E.L.D. SUVs', sq[0], 5, sq[1]);
    const bw = mg(c, -20, 60); S.label('Broadway', bw[0], 3, bw[1]);
    const p = mg(c, 40, -230); S.cam = cam([p[0], 40, p[1]], [c[0], 30, c[1]], 46);
  }

  // =============================================================== Sanctum + Mirror Dimension
  function sanctum(S, D, today) {
    const F = fitSanctum(D), s0 = [F.x, F.z], ry = F.ry;
    const near = (x, z) => Math.hypot(x - s0[0], z - s0[1]) < 260;
    const B = base(S, D, today ? 'dusk' : 'day', { filter: (x, z) => F.keep(x, z), split: near });
    placeSanctum(S, F, today ? .8 : 1.4);
    if (!today) {
      const pivot = new T.Group(); pivot.position.set(s0[0], 130, s0[1]); pivot.rotation.y = ry; pivot.updateMatrix();
      const inv = pivot.matrix.clone().invert();
      for (const k of [2, 3, 4]) { const mid = new T.Group(); mid.rotation.x = k * Math.PI / 3; mid.userData.k = k; const cl = B.parts[0].group.clone(); cl.applyMatrix4(inv); mid.add(cl); pivot.add(mid); }
      S.add(pivot); S.up(t => { pivot.children.forEach(m => { m.rotation.x = m.userData.k * Math.PI / 3 + Math.sin(t * .2) * .1; }); pivot.rotation.z = Math.sin(t * .1) * .05; });
      spell(S, s0[0] + Math.sin(ry) * 16, 3.5, s0[1] + Math.cos(ry) * 16, 3.2, { ry, col: '#ffa53a' });
      spell(S, s0[0] + Math.sin(ry) * 30 + 8, 6, s0[1] + Math.cos(ry) * 30, 5, { ry: ry + .8, col: '#ff8a2a', spin: -.6 });
      S.label('Mirror Dimension: Manhattan folding', s0[0], 230, s0[1]);
    }
    S.label('177A Bleecker Street', s0[0], 26, s0[1]);
    S.label('The Window of Worlds', s0[0] + Math.sin(ry) * 11, 13.2, s0[1] + Math.cos(ry) * 11);
    const fd = today ? 70 : 150, cp = [s0[0] + Math.sin(ry + .5) * fd, s0[1] + Math.cos(ry + .5) * fd];
    S.cam = cam([cp[0], today ? 16 : 34, cp[1]], [s0[0], today ? 10 : 60, s0[1]], today ? 44 : 54);
    // Today the street wall is the Greenwich Village district's, which the camera lift does not know: stand on Bleecker itself,
    // by the far kerb and up the street, looking back at the door.
    if (today && F.registry && K.districts && K.districts.get('greenwich')) { const o = 11.5, a = 40; S.cam = cam([s0[0] + Math.sin(ry) * (o + 7) + Math.cos(ry) * a, 6.5, s0[1] + Math.cos(ry) * (o + 7) - Math.sin(ry) * a], [s0[0], 10, s0[1]], 48); S.camPlanned = true; }
  }

  // =============================================================== Staten Island Ferry
  function ferry(S, D) {
    const lib = ll(D, 40.68925, -74.04450);
    const B = base(S, D, 'night', { shadow: 300, cut: [[lib[0], lib[1], 320]] }); L.liberty(S, lib[0], lib[1], 1, { ry: -.9 });
    const wtc = ll(D, 40.71274, -74.01338), wl = B.ix.near(wtc[0], wtc[1]);
    if (wl) { const sp = cyl(1.2, 2.5, 124, std('#cfd6dc', .3, .9), 8); sp.position.set(wl.x, wl.h + 62, wl.z); S.add(sp); glow(S, '#fff', 20, wl.x, wl.h + 124, wl.z, .9); }
    const g = new T.Group(); g.rotation.y = -.75; S.add(g);
    const a = L.ferryHalf(1), b = L.ferryHalf(-1); a.position.x = 4; b.position.x = -4; g.add(a, b);
    S.up(t => { a.rotation.z = Math.sin(t * .7) * .03; a.rotation.x = Math.sin(t * .5) * .02; a.position.y = Math.sin(t * .9) * .3; b.rotation.z = -Math.sin(t * .6 + 1) * .035; b.position.y = Math.sin(t * .8 + 2) * .35; a.position.x = 4 + Math.sin(t * .3) * .8; b.position.x = -4 - Math.sin(t * .3) * .8; });
    const R = rng(2), segs = [];
    for (let i = 0; i < 70; i++) { const y1 = -1 + R() * 14, z1 = (R() - .5) * 19; segs.push([4.2, y1, z1, -4.2, y1 + (R() - .5) * 3, z1 + (R() - .5) * 4]); }
    for (let i = 0; i < 12; i++) { const y = 2 + R() * 8; segs.push([0, y, -10, 0, y + (R() - .5) * 2, 10]); }
    const web = lines(S, segs, '#f2f2f2', .75, false); g.add(web);
    S.anchors.ferry = g; S.anchors.halves = [a, b]; S.anchors.web = web;
    const ir = new T.Group(); g.add(ir); const ig = glow(S, '#ff7a3a', 9, 0, 0, 0, 1); ir.add(ig);
    const sp = new Float32Array(60 * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    const spk = new T.Points(sg, new T.PointsMaterial({ map: K.dotTex, color: '#ffe0a0', size: .6, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); ir.add(spk);
    S.up(t => { ir.position.set(Math.sin(t * .4) * 1.5, -1 + Math.sin(t) * 2, 11 + Math.sin(t * .3) * 2); for (let i = 0; i < 60; i++) { const s = (t * 2 + i / 60) % 1; sp.set([Math.sin(i * 7) * s * 3, s * 2 - s * s * 5, Math.cos(i * 3) * s * 3], i * 3); } sg.attributes.position.needsUpdate = true; });
    const pl = new T.PointLight('#ffb070', 5, 60); pl.position.set(0, 4, 14); g.add(pl);
    S.label('Staten Island Ferry, cut in two', 0, 22, 0);
    S.label('Web lines', 0, 15, 0);
    S.labelObj('Iron Man welding the hull', ir, 4);
    if (wl) S.label('One World Trade Center', wl.x, wl.h + 140, wl.z);
    S.label('Statue of Liberty', lib[0], 105, lib[1]);
    rideAlong(S, ir, 'ironman', { pose: 'fly', scale: 1.6 });
    cast(S, [['spiderman', 2, 12, 4, { pose: 'crouch', scale: 1.6 }]]);
    S.cam = cam([60, 24, 85], [0, 6, -10], 44);
  }

  // =============================================================== Coney Island
  function coney(S, D) {
    const B = base(S, D, 'night', { land: { park: '#8f8169' } });
    const pj = ll(D, 40.57410, -73.98530), ww = ll(D, 40.57490, -73.97860), cy = ll(D, 40.57520, -73.97770);
    const red = std('#b3262a', .5, .5), white = std('#ece7dc', .7);
    // Parachute Jump
    const g = new T.Group(); g.position.set(pj[0], 0, pj[1]); S.add(g);
    const legs = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) legs.push([V3(sx * 8, 0, sz * 8), V3(sx * 3, 64, sz * 3)]);
    legs.forEach(([a2, b2]) => g.add(rod(a2, b2, .5, red, 6)));
    for (let y = 6; y < 64; y += 6) { const k = y / 64, w = 8 - 5 * k; for (let i = 0; i < 4; i++) { const p1 = legs[i][0].clone().lerp(legs[i][1], k), p2 = legs[(i + 1) % 4][0].clone().lerp(legs[(i + 1) % 4][1], k), p3 = legs[(i + 1) % 4][0].clone().lerp(legs[(i + 1) % 4][1], Math.min(1, (y + 6) / 64)); g.add(rod(p1, p2, .2, red, 4), rod(p1, p3, .14, red, 4)); } }
    for (let i = 0; i < 12; i++) { const a2 = i / 12 * 6.283; g.add(rod(V3(0, 68, 0), V3(Math.cos(a2) * 18, 63, Math.sin(a2) * 18), .25, red, 4)); }
    const ring = new T.Mesh(new T.TorusGeometry(18, .3, 6, 64), red); ring.rotation.x = Math.PI / 2; ring.position.y = 63; g.add(ring);
    g.add(rod(V3(0, 60, 0), V3(0, 72, 0), .6, red));
    // Wonder Wheel
    const wg = new T.Group(); wg.position.set(ww[0], 0, ww[1]); S.add(wg);
    const wheel = new T.Group(); wheel.position.y = 30; wg.add(wheel);
    for (const z of [-1.5, 1.5]) { const t2 = new T.Mesh(new T.TorusGeometry(22, .35, 6, 96), white); t2.position.z = z; wheel.add(t2); }
    for (let i = 0; i < 16; i++) { const a2 = i / 16 * 6.283; wheel.add(rod(V3(0, 0, 0), V3(Math.cos(a2) * 22, Math.sin(a2) * 22, 0), .15, white, 4)); }
    const gond = []; const gc = ['#c8262b', '#1f5fae', '#f2c318'];
    for (let i = 0; i < 24; i++) { const gd = box(2.2, 2.4, 2.8, std(gc[i % 3], .4, .2)); wg.add(gd); gond.push(gd); }
    const lp = []; for (let i = 0; i < 120; i++) { const a2 = i / 120 * 6.283; lp.push(Math.cos(a2) * 22, Math.sin(a2) * 22, 1.8); }
    const lgm = new T.BufferGeometry(); lgm.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    wheel.add(new T.Points(lgm, new T.PointsMaterial({ map: K.dotTex, color: '#ffd28a', size: 1.6, transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
    for (const s of [-1, 1]) { wg.add(rod(V3(s * 14, 0, -4), V3(0, 30, 0), .6, white)); wg.add(rod(V3(s * 14, 0, 4), V3(0, 30, 0), .6, white)); }
    S.up(t => { wheel.rotation.z = t * .05; gond.forEach((gd, i) => { const a2 = i / 24 * 6.283 + t * .05; gd.position.set(Math.cos(a2) * 22, 30 + Math.sin(a2) * 22 - 2, 0); }); });
    // Cyclone
    const cp = [[0, 5, 0], [18, 12, 0], [36, 26, 0], [44, 22, 0], [52, 4, 2], [62, 10, 4], [74, 18, 6], [86, 16, 10], [94, 14, 20], [90, 12, 30], [78, 6, 34], [64, 14, 34], [50, 4, 32], [38, 12, 30], [24, 6, 28], [12, 9, 24], [4, 7, 16], [0, 5, 8]];
    const cg = new T.Group(); cg.position.set(cy[0] - 45, 0, cy[1] - 17); cg.rotation.y = GRID; S.add(cg);
    const cc = curve(cp, true);
    cg.add(new T.Mesh(new T.TubeGeometry(cc, 400, .4, 5, true), std('#3a3c3f', .4, .8)));
    const posts = [], N = 160, tmp = new T.Vector3(), tan = new T.Vector3();
    for (let i = 0; i < N; i++) { cc.getPointAt(i / N, tmp); cc.getTangentAt(i / N, tan); const nx = -tan.z, nz = tan.x, nl = Math.hypot(nx, nz) || 1; for (const s of [-1.4, 1.4]) posts.push([tmp.x + nx / nl * s, tmp.y, tmp.z + nz / nl * s]); }
    const pg = new T.BoxGeometry(.3, 1, .3); pg.translate(0, .5, 0);
    const im = new T.InstancedMesh(pg, white, posts.length + N * 3), M = new T.Matrix4(), Q = new T.Quaternion(), Sv = new T.Vector3(); let n = 0;
    posts.forEach(([x, y, z]) => { M.compose(V3(x, 0, z), Q, Sv.set(1, y, 1)); im.setMatrixAt(n++, M); });
    for (let i = 0; i < N; i++) { const a2 = posts[i * 2], b2 = posts[i * 2 + 1]; for (let k = 1; k <= 3; k++) { const y = Math.min(a2[1], b2[1]) * k / 3.4; const dx = b2[0] - a2[0], dz = b2[2] - a2[2]; M.compose(V3(a2[0], y, a2[2]), Q.setFromAxisAngle(V3(0, 1, 0), -Math.atan2(dz, dx)).multiply(new T.Quaternion().setFromAxisAngle(V3(0, 0, 1), -Math.PI / 2)), Sv.set(1, Math.hypot(dx, dz), 1)); im.setMatrixAt(n++, M); } }
    im.count = n; im.castShadow = true; cg.add(im);
    // the cargo jet wreck on the beach
    const shore = toWater(D, pj[0], pj[1], 0, 1);
    const jp = [shore[0] + 40, shore[1] - 28];
    const jet = new T.Group(); jet.position.set(jp[0], 0, jp[1]); jet.rotation.y = -.4; S.add(jet);
    const skin = std('#8d9298', .45, .6);
    const f1 = cyl(3.2, 3.2, 26, skin, 20); f1.rotation.z = Math.PI / 2; f1.position.set(8, 3, 0); jet.add(f1);
    const nose = new T.Mesh(new T.SphereGeometry(3.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin); nose.rotation.z = -Math.PI / 2; nose.position.set(21, 3, 0); jet.add(nose);
    const f2 = cyl(3.1, 2, 20, skin, 20); f2.rotation.set(0, .5, Math.PI / 2 + .1); f2.position.set(-20, 3, 6); jet.add(f2);
    const fin = box(6, 8, .6, skin, -28, 9, 9); fin.rotation.y = .5; jet.add(fin);
    const wing = box(10, .8, 32, skin, 4, 3, -10); wing.rotation.set(.1, .2, -.08); jet.add(wing);
    const scar = new T.Mesh(new T.PlaneGeometry(90, 9), std('#3d3428', 1)); scar.rotation.x = -Math.PI / 2; scar.rotation.z = .4; scar.position.set(jp[0] + 30, .1, jp[1] - 12); S.add(scar);
    [[jp[0] + 6, jp[1]], [jp[0] - 14, jp[1] + 6], [jp[0] + 18, jp[1] - 10]].forEach(([x, z], i) => fire(S, x, 2, z, 1.2 + i * .3));
    S.label('Cargo jet wreck', jp[0], 16, jp[1]);
    S.label('Parachute Jump', pj[0], 78, pj[1]);
    S.label('Wonder Wheel', ww[0], 58, ww[1]);
    S.label('Cyclone', cy[0], 32, cy[1]);
    S.label('Coney Island beach', shore[0] - 120, 2, shore[1] - 20);
    cast(S, [['spiderman-homemade', jp[0] + 8, 0, jp[1] + 10, { pose: 'crouch', scale: 2.4 }]]);
    S.cam = cam([shore[0] + 120, 48, shore[1] + 150], [(pj[0] + ww[0]) / 2, 22, (pj[1] + ww[1]) / 2], 46);
  }

  // =============================================================== Washington Square, 2018
  function village(S, D) {
    const B = base(S, D, 'day');
    const ar = ll(D, 40.73116, -73.99706), fn = ll(D, 40.73082, -73.99754);
    L.arch(S, ar[0], ar[1], GRID);
    const basin = new T.Mesh(new T.CylinderGeometry(15, 15, 1, 48, 1, true), std('#cfc8bb', .8)); basin.position.set(fn[0], .5, fn[1]); S.add(basin);
    const wtr = new T.Mesh(new T.CircleGeometry(15, 48), new T.MeshPhysicalMaterial({ color: '#2b4a55', roughness: .05, clearcoat: 1 })); wtr.rotation.x = -Math.PI / 2; wtr.position.set(fn[0], .7, fn[1]); S.add(wtr);
    const R = rng(18), tp = [];
    for (const p of D.parks) { const o = K.toPts(p[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); const A = (x1 - x0) * (z1 - z0); for (let i = 0; i < Math.min(220, A / 300); i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (pip(x, z, o) && Math.hypot(x - fn[0], z - fn[1]) > 24 && Math.hypot(x - ar[0], z - ar[1]) > 20) tp.push([x, z, 1.1]); } }
    K.trees(S, tp);
    const q = mg(fn, 0, 30);
    L.qship(S, q[0], 175, q[1], 95);
    const beam = new T.Mesh(new T.CylinderGeometry(9, 12, 175, 32, 1, true), new T.MeshBasicMaterial({ color: '#bfe4ff', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); beam.position.set(q[0], 87, q[1]); S.add(beam);
    glow(S, '#bfe4ff', 50, q[0], 8, q[1], .6);
    cars(S, spots(B.ix, 90, fn[0], fn[1], 380, R, 3).map(s => [s[0], s[1], s[2], R() < .3 ? 1.4 : 0]));
    [mg(fn, 120, 80), mg(fn, -150, -40), mg(fn, 60, -170)].forEach(([x, z]) => fire(S, x, 0, z, 1.2));
    S.label('Washington Square Arch', ar[0], 28, ar[1]);
    S.label('Q-ship', q[0] + 80, 180, q[1]);
    S.label("Ebony Maw's beam", q[0], 60, q[1]);
    S.label('Fountain', fn[0], 4, fn[1]);
    { const a = mg(fn, -8, -14), b = mg(fn, -2, -16), c2 = mg(fn, 6, -12), d = mg(fn, 2, 6); cast(S, [['strange', a[0], 0, a[1], { pose: 'fight', scale: 2.5 }], ['wong', b[0], 0, b[1], { pose: 'fight', scale: 2.5 }], ['ironman-mk50', c2[0], 4, c2[1], { pose: 'fight', scale: 2.5 }], ['spiderman', d[0], 12, d[1], { pose: 'fly', scale: 2.5 }]]); }
    const p = mg(fn, 150, -260); S.cam = cam([p[0], 55, p[1]], [fn[0], 70, fn[1]], 48);
  }

  // =============================================================== GRC, 2024
  function grc(S, D) {
    const B = base(S, D, 'day', { cut: [[0, 0, 30]] });
    const ry = facing(B.ix, 0, 0);
    L.glassTower(S, 0, 0, 42, 42, 175, 'blue', .2);
    panel(S, sign('GRC', { w: 512, h: 256, col: '#fff', size: 180 }), 16, 8, Math.sin(ry) * 21.5, 160, Math.cos(ry) * 21.5, ry, 1.2);
    const R = rng(24);
    const h1 = heli({ col: '#d9dde2' }), h2 = heli({ col: '#1d2a3a' }); S.add(h1, h2);
    const wing = new T.Group(); for (const s of [-1, 1]) { const w = box(5, .1, 1.4, std('#e6ebf0', .2, .9)); w.position.x = s * 2.6; w.rotation.z = s * .25; wing.add(w); } wing.add(box(.6, 1.8, .5, std('#c8102e', .5), 0, -.6, 0)); S.add(wing);
    S.up(t => { const a = t * .2; h1.position.set(Math.cos(a) * 110, 80, Math.sin(a) * 110); h1.rotation.y = -a; h1.userData.spin(t); h2.position.set(Math.cos(-a + 2) * 160, 110, Math.sin(-a + 2) * 160); h2.rotation.y = a; h2.userData.spin(t); const b = t * .5; wing.position.set(Math.cos(b) * 70, 60 + Math.sin(b * 2) * 15, Math.sin(b) * 70); wing.rotation.y = -b; });
    streak(S, (t, v) => { const b = t * .5; v.set(Math.cos(b) * 70, 60 + Math.sin(b * 2) * 15, Math.sin(b) * 70); }, '#e9f2ff', 40);
    const sp = spots(B.ix, 30, 0, 0, 140, R, 3);
    sp.slice(0, 4).forEach(([x, z, a]) => { const tg = new T.Group(); tg.position.set(x, 0, z); tg.rotation.y = a; tg.add(box(7, 3.6, 2.6, std('#e5e1d8', .7), -1, 2.1, 0), box(2.4, 2.6, 2.5, std('#2e3a46', .4, .3), 3.6, 1.6, 0)); S.add(tg); });
    const lb = [];
    sp.slice(4, 16).forEach(([x, z, a]) => { cars(S, [[x, z, a, 0]], { color: '#f4f4f4' }); const r1 = box(.5, .2, .4, emis('#ff2030', 4), x, 2.2, z), b1 = box(.5, .2, .4, emis('#2050ff', 4), x + Math.cos(a) * .6, 2.2, z - Math.sin(a) * .6); S.add(r1, b1); lb.push([r1, b1]); });
    S.up(t => lb.forEach(([r1, b1], i) => { const on = Math.sin(t * 9 + i) > 0; r1.visible = on; b1.visible = !on; }));
    S.label('Global Repatriation Council (fictional HQ)', 0, 190, 0);
    S.labelObj('Sam Wilson, first flight as Captain America', wing, 4);
    S.labelObj('Hostage helicopter', h1, 6);
    if (sp[0]) S.label("Flag Smashers' trucks", sp[0][0], 8, sp[0][1]);
    rideAlong(S, wing, 'falcon', { pose: 'fly', scale: 1.4 });
    S.cam = cam([160, 70, 190], [0, 70, 0], 46);
  }

  // =============================================================== Far From Home reveal
  function reveal(S, D) {
    const B = base(S, D, 'dusk');
    const R = rng(31);
    let best = null, bs = 0;
    for (const l of B.lots) { if (l.h < 60 || Math.hypot(l.x, l.z) > 160) continue; const r = l.ring; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / Ln, nz = (b[0] - a[0]) / Ln, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (B.ix.inside(mx + nx * 25, mz + nz * 25)) continue; const sc = Math.min(Ln, 50); if (sc > bs) { bs = sc; best = { mx, mz, nx, nz, l, Ln }; } } }
    const scr = sign('', { w: 1024, h: 576, draw: (g, W, H) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, W, H); g.fillStyle = '#c4161c'; g.fillRect(0, 0, W, 96); g.fillStyle = '#fff'; g.font = '700 64px Anton, Impact'; g.fillText('BREAKING NEWS', 30, 72); g.font = '700 40px Roboto Condensed, sans-serif'; g.textAlign = 'right'; g.fillText('TheDailyBugle.net', W - 30, 64); g.textAlign = 'left'; const gr = g.createRadialGradient(W * .3, H * .55, 20, W * .3, H * .55, 260); gr.addColorStop(0, '#5f8f6a'); gr.addColorStop(1, '#101412'); g.fillStyle = gr; g.fillRect(40, 130, W * .52, 320); g.fillStyle = '#d6dad5'; g.beginPath(); g.arc(W * .3, H * .5, 70, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 52px Anton, Impact'; g.fillText("SPIDER-MAN'S", W * .6, 210); g.fillText('IDENTITY', W * .6, 272); g.fillText('REVEALED', W * .6, 334); g.fillStyle = '#c4161c'; g.fillRect(0, H - 110, W, 110); g.fillStyle = '#fff'; g.font = '700 70px Anton, Impact'; g.fillText('PETER PARKER', 30, H - 30); } });
    let sp = [0, 0];
    if (best) { const w = Math.min(best.Ln * .9, 46), h = w * .5625; panel(S, scr, w, h, best.mx + best.nx * .6, 30 + h / 2, best.mz + best.nz * .6, Math.atan2(best.nx, best.nz), 2.2); sp = [best.mx + best.nx * 30, best.mz + best.nz * 30]; S.label('TheDailyBugle.net broadcast', best.mx + best.nx, 36 + h, best.mz + best.nz); }
    crowd(S, spots(B.ix, 260, sp[0], sp[1], 45, R, 1.5).map(s => [s[0], s[1]]));
    const anc = [sp[0] + 60, 150, sp[1] - 40];
    const web = new T.BufferGeometry(); web.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    S.add(new T.Line(web, new T.LineBasicMaterial({ color: '#f4f4f4' })));
    const sm = new T.Mesh(new T.SphereGeometry(.9, 12, 8), std('#c4161c', .4)); S.add(sm);
    S.up(t => { const a = Math.sin(t * .9) * .9; const x = anc[0] + Math.sin(a) * 90, y = anc[1] - Math.cos(a) * 90, z = anc[2]; sm.position.set(x, y, z); web.attributes.position.setXYZ(0, ...anc); web.attributes.position.setXYZ(1, x, y, z); web.attributes.position.needsUpdate = true; });
    rideAlong(S, sm, 'spiderman-ffh', { pose: 'fly', scale: 1.6 });
    S.labelObj('Peter and MJ, swinging in', sm, 4);
    S.label('Crowd watching', sp[0], 5, sp[1]);
    const cp = [sp[0] + (best ? best.nx : 1) * 90 + 20, sp[1] + (best ? best.nz : 0) * 90];
    S.cam = cam([cp[0], 18, cp[1]], [best ? best.mx : 0, 40, best ? best.mz : 0], 48);
  }

  // =============================================================== Statue of Liberty, 2024
  function liberty(S, D, copper) {
    const B = base(S, D, 'night', { shadow: 220, cut: [[0, 0, 320]] });
    const ry = -2.4;
    const st = L.liberty(S, 0, 0, 1, { ry, copper });
    const wtc = ll(D, 40.71274, -74.01338), wl = B.ix.near(wtc[0], wtc[1]);
    if (wl) { const sp = cyl(1.2, 2.5, 124, std('#cfd6dc', .3, .9), 8); sp.position.set(wl.x, wl.h + 62, wl.z); S.add(sp); }
    const sc = new T.Group(); sc.rotation.y = ry; S.add(sc);
    const pipe = std('#6d7176', .5, .7), sb = new K.Batch();
    for (let y = 54; y <= 100; y += 2.4) { sb.box(0, 9, 22, .2, y, .2); sb.box(-11, 4.5, .2, 9, y, .2); sb.box(11, 4.5, .2, 9, y, .2); }
    for (let x = -11; x <= 11; x += 2.2) sb.box(x, 9, .2, .2, 54, 46);
    sc.add(sb.mesh(pipe));
    const sh = new T.Group(); sh.position.set(0, 80, 11); sc.add(sh);
    [[7, '#b3121b'], [5.6, '#e9e4dc'], [4.2, '#b3121b'], [2.8, '#1c3f8f']].forEach(([r, c], i) => { const d = cyl(r, r, .5, std(c, .35, .6), 48); d.rotation.x = Math.PI / 2; d.position.z = i * .2; sh.add(d); });
    const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 1.05 : 2.6; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sm = new T.Mesh(new T.ExtrudeGeometry(star, { depth: .3, bevelEnabled: false }), std('#e9e4dc', .35, .6)); sm.position.z = .9; sh.add(sm);
    const R = rng(55), cr = [], o = [-60, 150, -80];
    const crack = (p, d, n, w) => { let q = p.slice(); for (let i = 0; i < n; i++) { const nq = [q[0] + d[0] * w + (R() - .5) * w, q[1] + d[1] * w + (R() - .5) * w, q[2] + d[2] * w + (R() - .5) * w]; cr.push([...q, ...nq]); if (R() < .15) crack(nq, [d[0] + (R() - .5), d[1] + (R() - .5), d[2]], n - i - 1, w * .7); q = nq; } };
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; crack(o, [Math.cos(a), Math.sin(a), (R() - .5) * .4], 12, 14); }
    const cl = lines(S, cr, '#ffb347', 1); glow(S, '#ff9a2a', 160, o[0], o[1], o[2], .45);
    S.up(t => { cl.material.opacity = .7 + Math.sin(t * 3) * .3; });
    const ws = []; for (let i = 0; i < 26; i++) { ws.push([(R() - .5) * 20, 60 + R() * 40, 12 + R() * 6, (R() - .5) * 8, 70 + R() * 30, (R() - .5) * 6]); }
    const wl2 = lines(S, ws, '#f2f2f2', .6, false); wl2.rotation.y = ry;
    S.label(copper ? 'Statue of Liberty, restored copper' : 'Statue of Liberty', -Math.sin(ry) * 4, 112, 0);
    S.label('New Captain America shield', Math.sin(ry) * 11, 90, Math.cos(ry) * 11);
    S.label('Scaffolding', Math.sin(ry) * 9 + Math.cos(ry) * 11, 70, Math.cos(ry) * 9 - Math.sin(ry) * 11);
    S.label('Multiversal cracks', o[0], o[1] + 60, o[2]);
    if (wl) S.label('Lower Manhattan', wl.x, wl.h + 140, wl.z);
    cast(S, [-.5, 0, .5].map((d, i) => [['spiderman-tasm', 'spiderman-integrated', 'spiderman-raimi'][i], Math.sin(ry + d) * 12, 47, Math.cos(ry + d) * 12, { pose: i === 1 ? 'stand' : 'crouch', scale: 1.8, ry: ry + d }]));
    const cp = [Math.sin(ry) * 150 - 40, Math.cos(ry) * 150]; S.cam = cam([cp[0], 70, cp[1]], [0, 70, 0], 48);
  }

  // =============================================================== Rockefeller Center, Christmas
  function rockefeller(S, D) {
    const r30 = ll(D, 40.75890, -73.97934), rink = ll(D, 40.75874, -73.97870);
    const B = base(S, D, 'night', { cut: [[r30[0], r30[1], 40], [rink[0], rink[1], 22]] });
    const b = new K.Batch(), rf = new K.Batch(), rot = -GRID;
    [[34, 80, 0, 120], [28, 70, 120, 60], [24, 62, 180, 50], [18, 54, 230, 29]].forEach(([w, d, y, h], i) => b.box(r30[0], r30[1], w, d, y, h, rot, i, rf));
    S.add(b.mesh(K.facadeMat('deco', 1.4)), rf.mesh(std('#555', .8)));
    const ice = new T.Mesh(new T.PlaneGeometry(56, 34), new T.MeshPhysicalMaterial({ color: '#dfeaf2', roughness: .06, clearcoat: 1, metalness: .1 })); ice.rotation.set(-Math.PI / 2, 0, -GRID); ice.position.set(rink[0], .1, rink[1]); S.add(ice);
    const rg = new T.Group(); rg.position.set(rink[0], 0, rink[1]); rg.rotation.y = GRID; S.add(rg);
    for (const [w, d, x, z] of [[58, 1, 0, 17.5], [58, 1, 0, -17.5], [1, 36, 28.5, 0], [1, 36, -28.5, 0]]) rg.add(box(w, 1.2, d, std('#d9d3c6', .7), x, .6, z));
    const gold = std('#d4a640', .22, 1);
    const pr = new T.Mesh(new T.TorusGeometry(5, .35, 8, 48), gold); pr.position.set(-29, 6, 0); pr.rotation.y = Math.PI / 2; rg.add(pr);
    const fig = new T.Mesh(new T.CapsuleGeometry(1, 4.5, 4, 10), gold); fig.position.set(-29, 6.5, 0); fig.rotation.set(0, 0, 1.2); rg.add(fig);
    const fc = ['#c8102e', '#1f5fae', '#f2c318', '#0f8f6a', '#e9e4dc', '#7a1fd6'];
    for (let i = 0; i < 28; i++) { const t2 = i / 28, x = -27 + (i % 14) * 4.1, z = i < 14 ? 19 : -19; rg.add(box(.15, 9, .15, std('#ddd', .3, .8), x, 4.5, z)); const f = box(.05, 1.6, 2.4, std(fc[i % fc.length], .8), x, 8, z + (z > 0 ? 1.2 : -1.2)); rg.add(f); }
    const tr = new T.Group(); tr.position.set(-46, 0, 0); rg.add(tr);
    for (let k = 0; k < 7; k++) { const c = new T.Mesh(new T.ConeGeometry(8 - k * 1, 6, 18), std('#1f3a24', .9)); c.position.y = 4 + k * 3.2; c.castShadow = true; tr.add(c); }
    const R = rng(7), lp = [], lc = [];
    for (let i = 0; i < 700; i++) { const y = 2 + R() * 22, r = (8.2 - (y - 2) / 22 * 7.6) * (.95 + R() * .1), a = R() * 6.283; lp.push(Math.cos(a) * r, y, Math.sin(a) * r); const col = C(['#ffcf6a', '#ff4a3a', '#4fb3ff', '#ffffff', '#74e08a'][i % 5]); lc.push(col.r, col.g, col.b); }
    const lgm = new T.BufferGeometry(); lgm.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lgm.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
    const lm = new T.PointsMaterial({ map: K.dotTex, size: .9, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); tr.add(new T.Points(lgm, lm));
    S.up(t => { lm.size = .8 + Math.sin(t * 3) * .15; });
    const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .8 : 2; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const stm = new T.Mesh(new T.ExtrudeGeometry(star, { depth: .4, bevelEnabled: false }), emis('#ffe39a', 4)); stm.position.set(0, 27.5, 0); stm.rotation.y = Math.PI / 2; tr.add(stm);
    const tw = new T.Vector3(); tr.getWorldPosition(tw); rg.updateMatrixWorld(); tr.getWorldPosition(tw);
    glow(S, '#ffe39a', 14, tw.x, 27.5, tw.z, 1); glow(S, '#ffcf6a', 40, tw.x, 14, tw.z, .35);
    precip(S, { box: [rink[0] - 260, rink[0] + 260, rink[1] - 260, rink[1] + 260, 140], n: 5000, size: .55, speed: 4, drift: 1.2 });
    for (let k = 0; k < 4; k++) streak(S, (t, v) => { const s = ((t * .45 + k * .25) % 1); const a0 = mg(rink, -20 + k * 10, -40), a1 = mg(rink, 25 - k * 8, 30); v.set(a0[0] + (a1[0] - a0[0]) * s, 4 + Math.sin(s * Math.PI) * (14 + k * 4), a0[1] + (a1[1] - a0[1]) * s); }, '#b36bff', 18);
    S.label('30 Rockefeller Plaza', r30[0], 270, r30[1]);
    S.label('Rockefeller Center Christmas Tree', tw.x, 34, tw.z);
    S.label('The Rink', rink[0], 3, rink[1]);
    const pw = mg(rink, -29, 0); S.label('Prometheus', pw[0], 13, pw[1]);
    const ta = mg(rink, 5, 0); S.label("Kate's trick arrows", ta[0], 26, ta[1]);
    { const a = mg(rink, 4, -14), b = mg(rink, 8, -16); cast(S, [['hawkeye-2021', a[0], 0, a[1], { pose: 'fight', scale: 2.2 }], ['katebishop', b[0], 0, b[1], { pose: 'fight', scale: 2.2 }]]); }
    const p = mg(rink, 110, -60); S.cam = cam([p[0], 34, p[1]], [tw.x, 22, tw.z], 48);
  }

  // =============================================================== Gargantos
  function gargantos(S, D) {
    const B = base(S, D, 'day');
    const R = rng(91), sp = spots(B.ix, 1, 0, 0, 40, R, 8)[0] || [0, 0, 0];
    const gx = sp[0], gz = sp[1];
    const g = L.gargantos(S, gx, gz); g.rotation.y = -sp[2];
    S.add(L.bus(gx + 14, 16, gz + 6, sp[2], .4, .6));
    cars(S, spots(B.ix, 60, gx, gz, 200, R, 3).map(s => [s[0], s[1], s[2], R() < .3 ? 1.4 : 0]));
    spell(S, gx - 20, 6, gz + 22, 4, { ry: .6 }); spell(S, gx + 24, 9, gz + 26, 3.5, { ry: -.5, col: '#ffb347', spin: -.5 });
    haze(S, [[gx, 10, gz], [gx + 30, 20, gz - 20]], '#b8b4aa', 80, .3);
    S.label('Gargantos', gx, 42, gz);
    S.label('Bus, ripped off the avenue', gx + 14, 22, gz + 6);
    S.label('Spell circles: Strange and Wong', gx - 20, 13, gz + 22);
    cast(S, [['strange', gx - 22, 0, gz + 22, { pose: 'fight', scale: 2.4 }], ['wong', gx - 16, 0, gz + 26, { pose: 'fight', scale: 2.4 }]]);
    S.cam = cam([gx + 60, 20, gz + 75], [gx, 20, gz], 48);
  }

  // =============================================================== Hell's Kitchen
  function kitchen(S, D) {
    const B = base(S, D, 'night', { land: { rough: .25, metal: .5, land: '#25272b' } });
    L.fireEscapes(S, B.lots.filter(l => Math.hypot(l.x, l.z) < 220 && l.h < 32 && l.h > 10).map(l => { let bx = 0, bl = 0, best = null; const r = l.ring; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], Ln = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Ln > bl) { bl = Ln; best = [a, b]; } } return { l, e: best }; }).map(({ l, e }) => ({ x: (e[0][0] + e[1][0]) / 2, z: (e[0][1] + e[1][1]) / 2, w: Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), h: l.h, ang: Math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]) })));
    const R = rng(66);
    rain(S, { box: [-260, 260, -260, 260, 120], n: 4000 });
    const bar = B.ix.near(20, 20);
    if (bar) { const ry = facing(B.ix, bar.x, bar.z); panel(S, sign("JOSIE'S", { w: 512, h: 160, col: '#ff3a3a', size: 110, font: 'Roboto Condensed, sans-serif' }), 6, 1.9, bar.x + Math.sin(ry) * 8, 4.5, bar.z + Math.cos(ry) * 8, ry, 3); glow(S, '#ff3a3a', 12, bar.x + Math.sin(ry) * 9, 4.5, bar.z + Math.cos(ry) * 9, .5); S.label("Josie's", bar.x + Math.sin(ry) * 9, 8, bar.z + Math.cos(ry) * 9); }
    const bb = B.lots.filter(l => l.h > 25 && Math.hypot(l.x, l.z) < 160)[0];
    if (bb) { const ry = facing(B.ix, bb.x, bb.z); panel(S, sign('MAYOR FISK', { w: 1024, h: 384, draw: (g, W, H) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = '700 150px Anton, Impact'; g.textAlign = 'center'; g.fillText('MAYOR FISK', W / 2, H * .55); g.fillStyle = '#b3121b'; g.fillRect(0, H - 60, W, 60); } }), 18, 6.75, bb.x + Math.sin(ry) * 12, 16, bb.z + Math.cos(ry) * 12, ry, .6); S.label("Mayor Fisk's billboard", bb.x + Math.sin(ry) * 12, 22, bb.z + Math.cos(ry) * 12); }
    const vans = spots(B.ix, 10, 0, 0, 120, R, 3), lb = [];
    vans.forEach(([x, z, a]) => { const v = new T.Group(); v.position.set(x, 0, z); v.rotation.y = a; v.add(box(5.6, 2.4, 2.2, std('#0c0d0f', .3, .6), 0, 1.5, 0)); const r1 = box(.6, .2, .5, emis('#ff2030', 5), -.4, 2.8, 0), b1 = box(.6, .2, .5, emis('#2050ff', 5), .4, 2.8, 0); v.add(r1, b1); lb.push([r1, b1]); S.add(v); });
    S.up(t => lb.forEach(([r1, b1], i) => { const on = Math.sin(t * 10 + i) > 0; r1.visible = on; b1.visible = !on; }));
    if (vans[0]) S.label('Anti-Vigilante Task Force', vans[0][0], 6, vans[0][1]);
    spots(B.ix, 5, 0, 0, 120, R, 3).forEach(([x, z]) => haze(S, [[x, 2, z], [x, 6, z]], '#c7ccd4', 10, .25));
    cars(S, spots(B.ix, 50, 0, 0, 220, R, 3).map(s => [s[0], s[1], s[2], 0]));
    streetlightsAuto(S, B, 0, 0, 220, R);
    S.label("Hell's Kitchen", -120, 30, -60);
    cast(S, [['daredevil', 6, 0, 8, { pose: 'crouch', scale: 2 }]]);
    S.cam = cam([70, 14, 90], [0, 12, 0], 50);
  }
  // =============================================================== Stark Expo, 1943
  function expo43(S, D) {
    const B = base(S, D, 'night', { filter: (x, z, h, y) => y > 0 && y <= 1943, land: { park: '#22301c' } });
    const u = ll(D, 40.74610, -73.84485), R = rng(19);
    const cream = std('#e8e0cc', .6), red = emis('#ff4a3a', 2.4), gold = emis('#ffd28a', 2.4);
    const hall = new T.Group(); hall.position.set(u[0], 0, u[1] - 40); S.add(hall);
    hall.add(box(70, 16, 30, cream, 0, 8, 0));
    const archS = new T.Shape(); archS.moveTo(-14, 0); archS.lineTo(14, 0); archS.lineTo(14, 30); archS.lineTo(-14, 30); archS.lineTo(-14, 0);
    const hole = new T.Path(); hole.moveTo(-9, 0.01); hole.lineTo(9, .01); hole.lineTo(9, 16); hole.absarc(0, 16, 9, 0, Math.PI, false); hole.lineTo(-9, .01); archS.holes.push(hole);
    const front = new T.Mesh(new T.ExtrudeGeometry(archS, { depth: 3, bevelEnabled: false, curveSegments: 24 }), cream); front.position.z = 15; front.castShadow = true; hall.add(front);
    for (let k = 0; k < 9; k++) hall.add(box(.4, .4, 3.2, k % 2 ? red : gold, -12 + k * 3, 29, 16.5));
    panel(S, sign('STARK EXPO', { w: 1024, h: 160, col: '#fff', size: 120 }), 26, 4, u[0], 34, u[1] - 23.5, 0, 1.8);
    const stage = box(30, 1.4, 16, std('#3a2a20', .6), u[0], .7, u[1] - 12); S.add(stage);
    const car = L.oldCar('#b3121b', u[0], u[1] - 12, 0); car.scale.setScalar(1.3); S.add(car);
    for (const s of [-1, 1]) { const g = glow(S, '#bfe4ff', 4, 0, 0, 0, .9); car.add(g); g.position.set(s * 1.5, .1, 0); }
    S.up(t => { const k = (t * .2) % 1; car.position.y = k < .6 ? 1.4 + Math.sin(k / .6 * Math.PI) * 3.5 : 1.4; car.rotation.z = Math.sin(t * 2) * .04; });
    const beams = [];
    for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.ConeGeometry(9, 220, 20, 1, true), new T.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); b.geometry.translate(0, -110, 0); b.rotation.x = Math.PI; const g = new T.Group(); g.position.set(u[0] - 60 + i * 24, 0, u[1] - 70); g.add(b); S.add(g); beams.push(g); }
    S.up(t => beams.forEach((g, i) => { g.rotation.z = Math.sin(t * .3 + i) * .35; g.rotation.x = Math.cos(t * .25 + i * 1.3) * .2; }));
    const booth = new T.Group(); booth.position.set(u[0] + 40, 0, u[1] + 10); booth.add(box(8, 4, 5, std('#2d3b52', .6), 0, 2, 0), box(9, .6, 6, cream, 0, 4.3, 0)); S.add(booth);
    panel(S, sign('ENLIST', { w: 256, h: 64, col: '#fff', bg: '#b3121b', size: 48 }), 6, 1.5, u[0] + 40, 5.4, u[1] + 13.1, 0, 1);
    crowd(S, Array.from({ length: 360 }, () => [u[0] + (R() - .5) * 120, u[1] + 5 + R() * 60]), { pal: ['#2a2622', '#4a3f35', '#6b5a45', '#22303d', '#5b2a26', '#c9c0ad'] });
    S.label("Howard Stark's flying car", u[0], 10, u[1] - 12);
    S.label('Recruiting booth', u[0] + 40, 9, u[1] + 10);
    S.label('Stark Expo hall', u[0], 40, u[1] - 40);
    S.label('Searchlights', u[0] + 60, 120, u[1] - 120);
    S.cam = cam([u[0] + 70, 26, u[1] + 95], [u[0], 12, u[1] - 15], 46);
  }

  // =============================================================== Central Park farewell
  function centralpark(S, D) {
    const B = base(S, D, 'day', { land: { park: '#4a6a36' } });
    const f = ll(D, 40.77404, -73.97086), R = rng(29), tp = [];
    for (const p of D.parks) { const o = K.toPts(p[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); for (let i = 0; i < 2500 && tp.length < 1400; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (Math.hypot(x - f[0], z - f[1]) > 45 && pip(x, z, o)) tp.push([x, z, 1.1 + R() * .4]); } }
    K.trees(S, tp);
    const lake = toWater(D, f[0], f[1], -UP[0], -UP[1]);
    const stone = std('#c9b99b', .8), bronze = std('#4f6b5a', .45, .7);
    const plaza = new T.Mesh(new T.CircleGeometry(40, 48), std('#b8a88c', .9)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(f[0], .12, f[1]); S.add(plaza);
    const basin = new T.Mesh(new T.CylinderGeometry(16, 16, 1, 48, 1, true), stone); basin.position.set(f[0], .6, f[1]); S.add(basin);
    const wtr = new T.Mesh(new T.CircleGeometry(16, 48), new T.MeshPhysicalMaterial({ color: '#2f4f55', roughness: .05, clearcoat: 1 })); wtr.rotation.x = -Math.PI / 2; wtr.position.set(f[0], .8, f[1]); S.add(wtr);
    const ped = cyl(2, 3, 5, stone, 20); ped.position.set(f[0], 2.5, f[1]); S.add(ped);
    const bowl = cyl(5, 1.5, 1.2, stone, 24); bowl.position.set(f[0], 5.4, f[1]); S.add(bowl);
    const angel = new T.Mesh(new T.CapsuleGeometry(.8, 3, 4, 10), bronze); angel.position.set(f[0], 8.4, f[1]); S.add(angel);
    for (const s of [-1, 1]) { const w = box(3.4, .2, 1.4, bronze, f[0] + s * 1.6, 9.6, f[1]); w.rotation.z = s * .5; S.add(w); }
    const ter = new T.Group(); ter.position.set(f[0] + UP[0] * 40, 0, f[1] + UP[1] * 40); ter.rotation.y = GRID; S.add(ter);
    ter.add(box(60, 7, 10, stone, 0, 3.5, 0)); for (let i = -2; i <= 2; i++) ter.add(box(6, 4.6, .4, std('#3a3226', .9), i * 11, 2.3, 5.1));
    for (let i = 0; i < 8; i++) ter.add(box(18, .4, 1.6, stone, 0, .2 + i * .45, -6 - i * 1.6));
    const beam = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 900, 24, 1, true), new T.MeshBasicMaterial({ color: '#8fd6ff', transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false })); const bp = [f[0] + 22, f[1] + 10]; beam.position.set(bp[0], 450, bp[1]); S.add(beam);
    glow(S, '#8fd6ff', 30, bp[0], 2, bp[1], 1); glow(S, '#cfeeff', 70, bp[0], 30, bp[1], .4);
    S.up(t => { beam.material.opacity = .35 + Math.sin(t * 4) * .1; });
    cast(S, [['thor', bp[0] - 1.2, 0, bp[1], { scale: 2 }], ['loki-muzzled', bp[0] + 1.2, 0, bp[1], { scale: 2 }]]);
    S.label('Bethesda Fountain', f[0], 13, f[1]);
    S.label('Tesseract: Thor and Loki leave for Asgard', bp[0], 60, bp[1]);
    S.label('Bethesda Terrace', ter.position.x, 10, ter.position.z);
    S.label('The Lake', lake[0], 3, lake[1]);
    const p = mg(f, 120, -130); S.cam = cam([p[0], 50, p[1]], [f[0], 10, f[1]], 46);
  }

  // =============================================================== The cleanup, 2012
  async function damage(S, D) {
    const { B, gct, met } = await midtownCore(S, D, { pre: 'grey', sign: 'A' });
    const lp = [[-6, 260, 7], [-10, 200, 7], [-4, 140, 7], [6, 110, 7], [10, 90, 7]].map(([e, u, y]) => { const q = mg(gct, e, u + 100); return [q[0], y, q[1]]; });
    lp.push(...[[14, 40, 7], [10, 0, 7]].map(([e, u, y]) => { const q = mg(gct, e, u + 100); return [q[0], y, q[1]]; }));
    L.leviathan(S, lp, { speed: 0, dead: true });
    const R = rng(77), sp = spots(B.ix, 60, gct[0], gct[1], 300, R, 3);
    sp.slice(0, 8).forEach(([x, z, a], i) => { const tg = new T.Group(); tg.position.set(x, 0, z); tg.rotation.y = a; tg.add(box(8, 3.4, 2.6, std(i % 2 ? '#d8d2c4' : '#f0f0f0', .7), -1, 2, 0), box(2.6, 2.6, 2.5, std(i % 2 ? '#6b5a3a' : '#1b4f9c', .4, .3), 4, 1.6, 0)); S.add(tg); });
    for (let i = 0; i < 3; i++) { const s = sp[8 + i]; if (!s) break; const base0 = V3(s[0], 0, s[1]), tip = V3(s[0] + Math.cos(i) * 22, 30, s[1] + Math.sin(i) * 22); S.add(rod(base0, tip, .6, std('#e8b400', .5, .4), 6)); S.add(box(3, 3, 5, std('#e8b400', .5, .4), s[0], 1.6, s[1])); }
    for (let i = 0; i < 24; i++) { const s = sp[12 + i]; if (!s) break; const w = box(1.2 + R() * 2, .7, 3.4, std('#5b5f5a', .4, .7), s[0], .4, s[1]); w.rotation.set(R(), R() * 6, R()); S.add(w); }
    haze(S, sp.slice(0, 12).map(([x, z]) => [x, 18, z]), '#b9b3a8', 110, .3);
    S.label('Leviathan carcass on Park Avenue', lp[2][0], 22, lp[2][2]);
    S.label('Stark Tower, down to its A', met[0], 300, met[1]);
    if (sp[0]) S.label('Salvage and Damage Control trucks', sp[0][0], 8, sp[0][1]);
    if (sp[8]) S.label('Cranes clearing wreckage', sp[8][0], 34, sp[8][1]);
    const p = mg(gct, -170, 330); S.cam = cam([p[0], 70, p[1]], [lp[2][0], 20, lp[2][2]], 46);
  }

  // =============================================================== Ultron, 2015
  async function ultron(S, D) {
    const { B, met } = await midtownCore(S, D, { pre: 'night', sign: null, logo: true });
    for (let i = 0; i < 4; i++) glow(S, '#ffd9a8', 26, met[0] + (i - 1.5) * 8, 215, met[1], .7);
    const pl = new T.PointLight('#ffcf9a', 6, 140); pl.position.set(met[0], 218, met[1]); S.add(pl);
    const legion = []; for (let i = 0; i < 8; i++) legion.push(L.drone(S, met[0], 220, met[1], 0, true));
    legion.forEach(d => d.scale.setScalar(2.2));
    S.up(t => legion.forEach((d, i) => { const a = t * .35 + i * .8; d.position.set(met[0] + Math.cos(a) * (40 + i * 6), 200 + Math.sin(t + i) * 12, met[1] + Math.sin(a) * (40 + i * 6)); d.rotation.y = -a; }));
    const ul = L.drone(S, met[0] + 6, 214, met[1] + 4, 0, false); ul.scale.setScalar(2.4); ul.rotation.z = .3;
    const eye = glow(S, '#ff2a1a', 10, 0, 0, 0, 1); ul.add(eye); eye.position.set(0, 2.6, .3);
    S.label('Avengers Tower', met[0], 300, met[1]);
    S.label('Penthouse party', met[0], 226, met[1]);
    S.labelObj('Iron Legion', legion[2], 6);
    S.labelObj("Ultron's first body", ul, 7);
    const p = mg(met, -160, -230); S.cam = cam([p[0], 240, p[1]], [met[0], 205, met[1]], 44);
  }

  // =============================================================== Queens, 2016
  function queens(S, D) {
    const B = base(S, D, 'day');
    const home = B.lots.filter(l => l.h > 14 && l.h < 32).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    const ry = facing(B.ix, home.x, home.z), fr = [home.x + Math.sin(ry) * 14, home.z + Math.cos(ry) * 14];
    glow(S, '#ffd7a0', 30, home.x, home.h * .6, home.z, .35);
    const R = rng(16);
    cars(S, [[fr[0], fr[1], -ry + Math.PI / 2, 0]], { color: '#0d0e10' });
    S.add(box(4.2, .05, 1.8, emis('#ffffff', 1.5), fr[0], 1.2, fr[1]));
    cars(S, spots(B.ix, 40, home.x, home.z, 220, R, 3).map(s => [s[0], s[1], s[2], 0]));
    K.trees(S, spots(B.ix, 80, home.x, home.z, 200, R, 4).map(s => [s[0], s[1], .8]));
    streetlightsAuto(S, B, home.x, home.z, 200, R);
    S.label("The Parkers' building", home.x, home.h + 6, home.z);
    S.label("Tony Stark's car", fr[0], 5, fr[1]);
    S.cam = cam([fr[0] + Math.sin(ry + .8) * 60, 22, fr[1] + Math.cos(ry + .8) * 60], [home.x, 10, home.z], 46);
  }

  // =============================================================== Alexander Hamilton Bridge
  function bridge(S, D) {
    const B = base(S, D, 'day');
    let w0 = null, w1 = null;
    for (let x = -500; x <= 500; x += 4) { const wet = !inLand(D, x, 0); if (wet && w0 === null) w0 = x; if (!wet && w0 !== null && w1 === null) w1 = x; }
    const cx = w0 !== null ? (w0 + (w1 ?? w0 + 80)) / 2 : 0;
    const steel = std('#6f7f73', .5, .6), deck = std('#4a4b4e', .85), g = new T.Group(); g.position.set(cx, 0, 0); S.add(g);
    g.add(box(760, 2, 34, deck, 0, 31, 0));
    for (const s of [-1, 1]) g.add(box(760, 1.2, .5, steel, 0, 32.6, s * 17));
    const span = 170;
    for (const s of [-1, 1]) {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = -span / 2 + u * span; pts.push(V3(x, 6 + 22 * (1 - (2 * u - 1) ** 2), s * 12)); }
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 1.6, 8), steel));
      for (let i = 2; i <= 38; i += 3) { const p = pts[i]; g.add(rod(p, V3(p.x, 30, p.z), .45, steel, 6)); }
    }
    for (let x = -360; x <= 360; x += 30) { if (Math.abs(x) < span / 2 + 5) continue; g.add(box(4, 30, 28, std('#8b8577', .9), x, 15, 0)); }
    const R = rng(42), cl = [];
    for (let i = 0; i < 60; i++) { const x = cx - 360 + R() * 720, z = (R() - .5) * 28; cl.push([x, z, R() < .5 ? 0 : Math.PI, R() < .15 ? 1.2 : 0]); }
    const n0 = S.scene.children.length; cars(S, cl); S.scene.children.slice(n0).forEach(m => m.position.y = 32);
    const oc = new T.Group(); oc.position.set(cx + 40, 32, 4); S.add(oc);
    const metal = std('#8c9298', .25, .95), arms = [];
    for (let k = 0; k < 4; k++) { const root = new T.Group(); root.rotation.y = k * Math.PI / 2 + .4; root.rotation.z = .9; oc.add(root); let par = root; const ch = []; for (let i = 0; i < 12; i++) { const sg = new T.Group(); sg.position.x = i ? 1.6 : 0; const c = cyl(.32 - i * .015, .36 - i * .015, 1.7, metal, 8); c.rotation.z = Math.PI / 2; c.position.x = .8; sg.add(c); par.add(sg); par = sg; ch.push(sg); } const claw = glow(S, k % 2 ? '#ff5a3a' : '#ffcf5a', 4, 0, 0, 0, 1); par.add(claw); claw.position.x = 1.8; arms.push(ch); }
    S.up(t => arms.forEach((ch, k) => ch.forEach((s, i) => { s.rotation.z = Math.sin(t * 1.3 + k * 1.6 + i * .4) * .22 - .05; s.rotation.y = Math.cos(t + k + i * .3) * .15; })));
    oc.add(box(1.2, 2, .8, std('#2b2f2a', .7), 0, 1, 0));
    S.label('Alexander Hamilton Bridge', cx - 200, 44, 0);
    cast(S, [['spiderman-iron', cx + 26, 32, -2, { pose: 'fight', scale: 2 }]]);
    S.label('Doctor Octopus', cx + 40, 46, 4);
    S.label('Harlem River', cx, 3, 60);
    S.cam = cam([cx + 150, 60, 170], [cx + 20, 28, 0], 46);
  }

  // =============================================================== Josie's, c. 2025
  function josie(S, D) {
    const B = base(S, D, 'night', { land: { rough: .25, metal: .5, land: '#25272b' } });
    rain(S, { box: [-260, 260, -260, 260, 120], n: 4000 });
    const R = rng(67), bar = B.ix.near(20, 20), ry = facing(B.ix, bar.x, bar.z), fr = [bar.x + Math.sin(ry) * 8, bar.z + Math.cos(ry) * 8];
    panel(S, sign("JOSIE'S", { w: 512, h: 160, col: '#ff3a3a', size: 110, font: 'Roboto Condensed, sans-serif' }), 6, 1.9, fr[0], 4.5, fr[1], ry, 3);
    glow(S, '#ff3a3a', 12, fr[0] + Math.sin(ry), 4.5, fr[1] + Math.cos(ry), .5);
    const pl = new T.PointLight('#ffb070', 3, 30); pl.position.set(fr[0] + Math.sin(ry) * 2, 3, fr[1] + Math.cos(ry) * 2); S.add(pl);
    const across = B.lots.filter(l => l !== bar && l.h > 14 && Math.hypot(l.x - fr[0], l.z - fr[1]) < 70 && ((l.x - fr[0]) * Math.sin(ry) + (l.z - fr[1]) * Math.cos(ry)) > 10)[0];
    if (across) { glow(S, '#fff3e0', 6, across.x, across.h + 1.5, across.z, 1); S.label("Bullseye's rooftop", across.x, across.h + 6, across.z); }
    const lb = []; spots(B.ix, 4, fr[0], fr[1], 40, R, 3).forEach(([x, z, a]) => { cars(S, [[x, z, a, 0]], { color: '#f4f4f4' }); const r1 = box(.5, .2, .4, emis('#ff2030', 4), x, 2.2, z), b1 = box(.5, .2, .4, emis('#2050ff', 4), x + .6, 2.2, z); S.add(r1, b1); lb.push([r1, b1]); });
    S.up(t => lb.forEach(([r1, b1], i) => { const on = Math.sin(t * 9 + i) > 0; r1.visible = on; b1.visible = !on; }));
    cars(S, spots(B.ix, 40, 0, 0, 220, R, 3).map(s => [s[0], s[1], s[2], 0]));
    streetlightsAuto(S, B, 0, 0, 200, R);
    cast(S, [['daredevil', fr[0] + Math.sin(ry) * 6, 0, fr[1] + Math.cos(ry) * 6, { pose: 'run', scale: 2, ry }]]);
    if (across) cast(S, [['bullseye', across.x, across.h, across.z, { pose: 'fight', scale: 2, ry: ry + Math.PI }]]);
    S.label("Josie's", fr[0], 8, fr[1]);
    S.label("Hell's Kitchen", -120, 30, -60);
    S.cam = cam([fr[0] + Math.sin(ry + .7) * 55, 12, fr[1] + Math.cos(ry + .7) * 55], [fr[0], 6, fr[1]], 48);
  }

  function streetlightsAuto(S, B, cx, cz, rad, R) { const pts = spots(B.ix, 50, cx, cz, rad, R, 2); K.streetlights(S, pts.map(([x, z, a]) => [x, z, a])); pts.slice(0, 10).forEach(([x, z]) => { const p = new T.PointLight('#ffcf8a', 1.6, 30, 1.6); p.position.set(x, 8, z); S.add(p); }); }

  const REG = {
    battle: { data: 'battle', build: async (S, D) => battle(S, D, false) },
    heist: { data: 'battle', build: async (S, D) => battle(S, D, true) },
    void: { data: 'battle', build: voidScene },
    rebirth: { data: 'rebirth', build: rebirth, batch: false },   // few draws to save; merged, its walls lost their front-to-back order (+0.9 ms)
    expo: { data: 'expo', build: expo },
    harlem: { data: 'harlem', build: harlem },
    times: { data: 'times', build: times },
    sanctum: { data: 'sanctum', build: (S, D) => sanctum(S, D, false) },
    sanctumToday: { data: 'sanctum', build: (S, D) => sanctum(S, D, true) },
    ferry: { data: 'ferry', build: ferry },
    coney: { data: 'coney', build: coney },
    village: { data: 'village', build: village },
    grc: { data: 'grc', build: grc },
    reveal: { data: 'reveal', build: reveal },
    liberty: { data: 'liberty', build: (S, D) => liberty(S, D, false) },
    rockefeller: { data: 'rockefeller', build: rockefeller },
    gargantos: { data: 'gargantos', build: gargantos },
    kitchen: { data: 'kitchen', build: kitchen },
    expo43: { data: 'expo43', build: expo43 },
    centralpark: { data: 'centralpark', build: centralpark },
    damage: { data: 'battle', build: damage },
    ultron: { data: 'battle', build: ultron },
    queens: { data: 'queens', build: queens },
    bridge: { data: 'bridge', build: bridge },
    josie: { data: 'kitchen', build: josie },
    P,
  };
  // Helpers for scene builders that live in their own files (e.g. rebirth43.js).
  Object.defineProperty(REG, '_h', { value: { batchScene: S => batchScene(S), fitSanctum, placeSanctum, SANCTUM_LL, base, baseA, pause, cam, clearCam, cast, rideAlong, P, index, spots, facing, inLand, toWater, pip, edgeAng, streetlightsAuto }, enumerable: false });
  const YEAR = {battle: 2012, heist: 2012, void: 2027, rebirth: 1943, expo: 2010, harlem: 2008, times: 2011, sanctum: 2016, sanctumToday: 2026, ferry: 2016, coney: 2016, village: 2018, grc: 2024, reveal: 2024, liberty: 2024, rockefeller: 2024, gargantos: 2025, kitchen: 2026, expo43: 1943, centralpark: 2012, damage: 2012, ultron: 2015, queens: 2016, bridge: 2024, josie: 2025};
  // Scene files (rebirth43.js, liberty2024.js, scenes/*.js) replace a builder with `SC.key.build = fn`.
  // The accessor keeps the shared steps (year, staging, camera check) around whatever builder is set.
  // Static meshes are merged per material once a scene is built (lib.js K.batch); ?batch=0 turns it off, and
  // `batch: false` on an entry for that scene.
  const BATCH = !/[?&]batch=0/.test(location.search) && !!K.batch;
  function batchScene(S) { if (BATCH) { try { K.batch(S); } catch (e) { console.warn('batch', S.key, e); } } }
  function solidOf(D) {
    let at = null;
    return (x, z) => {
      if (!at) {
        const cell = 40, grid = new Map();
        (D.b || []).forEach((b, i) => {
          if (D.nearCount != null && i >= D.nearCount) return;
          const r = K.toPts(b[2]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
          for (const [px, pz] of r) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
          const lot = { r, h: b[0] / 10, x0, x1, z0, z1 };
          for (let u = Math.floor(x0 / cell); u <= Math.floor(x1 / cell); u++) for (let v = Math.floor(z0 / cell); v <= Math.floor(z1 / cell); v++) { const key = u * 4096 + v; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(lot); }
        });
        at = (px, pz) => { let h = 0; for (const l of grid.get(Math.floor(px / cell) * 4096 + Math.floor(pz / cell)) || []) if (px >= l.x0 && px <= l.x1 && pz >= l.z0 && pz <= l.z1 && l.h > h && pip(px, pz, l.r)) h = l.h; return h; };
      }
      return at(x, z);
    };
  }
  const RAW = {}; Object.defineProperty(REG, '_raw', { value: RAW, enumerable: false });
  Object.defineProperty(REG, '_year', { value: YEAR, enumerable: false });
  for (const k in REG) {
    if (k === 'P') continue;
    let raw = REG[k].build; RAW[k] = raw;
    // Async: a builder may slice itself (async, awaiting baseA and pause); between the shared steps the flight's
    // frames go through too. The batching (lib.js K.batch) runs last, on the finished scene.
    const wrapped = async (S, D) => {
      S.year = YEAR[k]; S.key = k; S.anchors = S.anchors || {}; S.noBatch = REG[k].batch === false;
      S.solid = S.solid || solidOf(D);   // roof height of the real building at a point (0 in the open): keeps a still's camera out of the houses (engine.js)
      await raw(S, D); await pause();
      if (staged(S)) { try { STAGE[k](S, D, { cast: S.castDefaults || [], rides: S.rides || [], anchors: S.anchors, lots: S._ix }); } catch (e) { console.warn('staging', k, e); } await pause(); }
      if (!REG[k].noClear && !S.camPlanned) clearCam(S);
      await pause(true);   // the batching gets a frame of its own
      batchScene(S);
    };
    Object.defineProperty(REG[k], 'build', { get: () => wrapped, set: f => { raw = f; }, enumerable: true });
    Object.defineProperty(REG[k], 'sliced', { get: () => raw.constructor.name === 'AsyncFunction', enumerable: false });
  }
  return REG;
})();
