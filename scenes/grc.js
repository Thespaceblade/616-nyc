// 616 NYC | The GRC vote, 2024 (The Falcon and the Winter Soldier, ep. 6 "One World, One People"). Daylight in lower
// Manhattan: the Global Repatriation Council's headquarters locked down, the hostage helicopter gone over the rooftops,
// and a few blocks east the Flag Smashers' truck going over the edge of a construction pit, with Sam Wilson, flying as
// Captain America for the first time, under it on his wings. Bucky and John Walker are down in the pit with the Flag Smashers.
// The show gives no address (it was shot in Atlanta and the city is digital); the HQ sits on this file's data centre and
// the pit on the nearest open lot east of West Street. Metres; x east, z south.
(() => {
  'use strict';
  const { T, std, emis, rng, glow } = K;
  const { base, cam, P, facing, edgeAng } = SC._h;
  const pi = Math.PI, tau = pi * 2;
  const v = (x, y, z) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // A bright, slightly hazy afternoon, sun from the south-west over the Hudson.
  P.grcDay = {
    sky: { top: '#3f78b8', mid: '#c9d7e3', bot: '#9ba6ad', sun: [-.45, .62, .5], sunCol: '#fff3dc', fog: '#bfcad3', near: 520, far: 3800 },
    li: { sky: '#d6e2ee', ground: '#4a4439', hemi: 1.1, sunCol: '#fff1d8', sun: 2.8, dir: [-.45, .7, .5] }, lit: .1, exp: 1,
  };

  // ---------------------------------------------------------------- instanced workshop (as in ultron.js)
  function kit(g) {
    const sets = new Map(), tmp = new T.Object3D(), up = v(0, 1, 0), stack = [new T.Matrix4()];
    const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 14, 10), drum = new T.CylinderGeometry(1, 1, 1, 18), wheel = new T.CylinderGeometry(1, 1, 1, 16);
    const top = () => stack[stack.length - 1];
    function save(mat, geo) { if (!sets.has(mat)) sets.set(mat, new Map()); const sh = sets.get(mat); if (!sh.has(geo)) sh.set(geo, []); tmp.updateMatrix(); sh.get(geo).push(top().clone().multiply(tmp.matrix)); }
    function form(geo, m, p, s, r = [0, 0, 0]) { tmp.position.set(...p); tmp.scale.set(...s); tmp.rotation.set(...r); tmp.quaternion.setFromEuler(tmp.rotation); save(m, geo); }
    function span(m, a, b, w, d = w, geo = cube) { const ax = v(b).sub(v(a)), len = ax.length(); if (len < 1e-5) return; tmp.position.set(...mix(a, b, .5)); tmp.scale.set(w, len, d); tmp.quaternion.setFromUnitVectors(up, ax.normalize()); save(m, geo); }
    return {
      box: (...a) => form(cube, ...a), oval: (...a) => form(ball, ...a), drum: (...a) => form(drum, ...a), span,
      rod: (m, a, b, r) => span(m, a, b, r, r, drum), tyre: (m, p, r, w, ry = 0) => form(wheel, m, p, [r, w, r], [pi / 2, ry, 0]),
      push(mat) { stack.push(top().clone().multiply(mat)); }, pop() { stack.pop(); },
      finish(shadow = true) { for (const [mat, shapes] of sets) for (const [geo, ms] of shapes) { const b = new T.InstancedMesh(geo, mat, ms.length); ms.forEach((a, i) => b.setMatrixAt(i, a)); b.castShadow = shadow; b.receiveShadow = true; g.add(b); } }
    };
  }
  const frame = (x, y, z, ry, rx = 0, rz = 0) => new T.Matrix4().compose(v(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), v(1, 1, 1));
  function blooms(parent, pts, color, size, opacity) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    const o = new T.Points(g, new T.PointsMaterial({ map: K.glowTex, color, size, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    o.frustumCulled = false; parent.add(o); return o;
  }
  const canvasTex = (w, h, draw) => K.tex(K.cv(w, h, draw));

  // ---------------------------------------------------------------- finishes
  const concreteTex = canvasTex(256, 256, g => { const R = rng(3); g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${R() < .5 ? '80,76,70' : '240,236,228'},${R() * .1})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 3); } for (let y = 0; y < 256; y += 64) { g.fillStyle = 'rgba(70,66,60,.25)'; g.fillRect(0, y, 256, 2); } });
  const dirtTex = canvasTex(256, 256, g => { const R = rng(8); g.fillStyle = '#6e5a43'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '40,30,20' : '160,140,110'},${R() * .25})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 4, 1 + R() * 3); } });
  const fenceTex = canvasTex(256, 128, g => { g.fillStyle = '#25456b'; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 128); g.fillStyle = '#e8e4da'; g.font = '700 18px Roboto Condensed, Arial'; g.fillText('POST NO BILLS', 70, 70); });
  const bannerTex = canvasTex(128, 256, g => { g.fillStyle = '#1f4f8f'; g.fillRect(0, 0, 128, 256); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.arc(64, 96, 34, 0, tau); g.stroke(); g.lineWidth = 3; g.beginPath(); g.ellipse(64, 96, 14, 34, 0, 0, tau); g.stroke(); g.beginPath(); g.moveTo(30, 96); g.lineTo(98, 96); g.stroke(); g.fillStyle = '#ffffff'; g.font = '700 30px Roboto Condensed, Arial'; g.textAlign = 'center'; g.fillText('GRC', 64, 178); });
  const lineTex = canvasTex(256, 32, g => { g.fillStyle = '#f2d21b'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#111'; g.font = '700 20px Arial'; g.fillText('POLICE LINE  DO NOT CROSS', 6, 23); });
  const nypdTex = canvasTex(256, 64, g => { g.fillStyle = '#f4f5f6'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1d3f8e'; g.fillRect(0, 34, 256, 10); g.fillStyle = '#1d3f8e'; g.font = '700 22px Arial'; g.fillText('NYPD', 150, 28); });
  const M = {
    concrete: std('#ffffff', .85, 0, { map: concreteTex }), concreteDk: std('#8f8a80', .9), bronze: new T.MeshPhysicalMaterial({ color: '#3a3226', metalness: .6, roughness: .18, clearcoat: .3 }),
    lobby: std('#d9c9a4', .2, .1, { emissive: '#e9d6a8', emissiveIntensity: .35 }), lobbyGlass: new T.MeshPhysicalMaterial({ color: '#7d8c92', roughness: .05, metalness: .2, transparent: true, opacity: .45 }),
    granite: std('#8a8680', .45, .1), paving: std('#a8a39a', .8), planter: std('#6f6a63', .8), shrub: std('#3d5a2c', .9), shrubHi: std('#557a37', .9),
    pole: std('#c9ccce', .3, .8), banner: std('#ffffff', .7, 0, { map: bannerTex, side: T.DoubleSide }),
    dirt: std('#ffffff', .95, 0, { map: dirtTex }), slurry: std('#7f796f', .9), tieback: std('#5d5850', .7, .3), waler: std('#7b3d24', .6, .5), strut: std('#5f6a73', .5, .6),
    puddle: std('#56616a', .08, .4), rebar: std('#6b3e26', .7, .4), plywood: std('#b48a5a', .8), fence: std('#ffffff', .8, 0, { map: fenceTex }), scaffold: std('#9aa2a8', .45, .7), plank: std('#7a6347', .9),
    yellow: std('#e5b31c', .5, .3), cab: std('#26313b', .3, .5), steelBeam: std('#4d555c', .55, .6), crane: std('#d9a21f', .5, .3),
    armour: std('#2b2f33', .5, .55), armourDk: std('#171a1d', .55, .5), tyre: std('#141414', .9), rim: std('#5b6168', .4, .7), winGlass: std('#0e151b', .08, .9),
    headL: emis('#fff6e0', 3), tailL: emis('#ff2a1a', 3), policeW: std('#ffffff', .4, 0, { map: nypdTex }), policeBlue: std('#1d3f8e', .45, .2), white: std('#eef0f2', .45, .1),
    lightR: emis('#ff2030', 5), lightB: emis('#2050ff', 5), van: std('#f1f1ef', .45, .1), dish: std('#d8dadc', .4, .5), mast: std('#a3a8ad', .35, .8),
    barrier: std('#1f4fa8', .6, .1), barrierW: std('#ffffff', .6, .1, { map: lineTex }), tape: std('#ffffff', .5, 0, { map: lineTex, side: T.DoubleSide }),
    scorch: std('#1a1714', .95), smoke: std('#3b3836', 1), heliBody: std('#3a4048', .45, .5), heliW: std('#eef0f2', .4, .3), heliB: std('#1d3f8e', .45, .3), rotor: std('#151515', .5, .5),
    redwing: std('#d8dadd', .35, .6), redwingR: std('#b51c30', .4, .4),
    flagCols: ['#b22234', '#0a3161', '#009246', '#ffcc00', '#d52b1e', '#ffffff', '#002395', '#ef3340', '#00843d', '#1eb53a'].map(c => std(c, .8, 0, { side: T.DoubleSide })),
  };

  // ---------------------------------------------------------------- the GRC headquarters (stand-in: a concrete-and-bronze 1980s tower,
  // after the Atlanta building the show used, with a glazed lobby under a deep canopy)
  function headquarters(k, H, ry) {
    const Wd = 34, Hh = 118, fl = 3.9;
    k.push(frame(H[0], 0, H[1], ry));
    // podium lobby, set back, two storeys of glass under a concrete canopy
    k.box(M.lobby, [0, 4.5, 0], [Wd - 6, 9, Wd - 6]);
    for (let i = -6; i <= 6; i++) { k.box(M.concreteDk, [i * 2.3, 4.5, (Wd - 6) / 2 + .1], [.25, 9, .25]); k.box(M.concreteDk, [(Wd - 6) / 2 + .1, 4.5, i * 2.3], [.25, 9, .25]); }
    k.box(M.lobbyGlass, [0, 4.5, (Wd - 6) / 2 + .2], [Wd - 6.2, 8.8, .06]);
    k.box(M.concrete, [0, 9.6, 2], [Wd + 2, 1.2, Wd + 6]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(M.concrete, [s * (Wd / 2 - 1.6), 4.8, t * (Wd / 2 - 1.6)], [3.2, 9.6, 3.2]);
    // shaft: deep concrete fins, bronze glass between, chamfered corners
    k.box(M.bronze, [0, 10.2 + (Hh - 10.2) / 2, 0], [Wd - 1, Hh - 10.2, Wd - 1]);
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) {
      k.box(M.concrete, [i * 3, 10.2 + (Hh - 10.2) / 2, s * (Wd / 2)], [.7, Hh - 10.2, 1.4]);
      k.box(M.concrete, [s * (Wd / 2), 10.2 + (Hh - 10.2) / 2, i * 3], [1.4, Hh - 10.2, .7]);
    }
    for (let y = 10.2 + fl; y < Hh; y += fl) { k.box(M.concrete, [0, y, 0], [Wd + .2, .45, Wd + .2]); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(M.concrete, [s * (Wd / 2 - .6), 10.2 + (Hh - 10.2) / 2, t * (Wd / 2 - .6)], [2.2, Hh - 10.2, 2.2], [0, pi / 4, 0]);
    // crown: plant screen, roof deck, helipad on top where the hostage helicopter lifted off
    k.box(M.concrete, [0, Hh + 1.5, 0], [Wd + .6, 3, Wd + .6]); k.box(M.concreteDk, [0, Hh + 4.5, -4], [18, 3, 14]);
    k.drum(M.granite, [0, Hh + 3.1, 8], [7, .2, 7]); k.drum(M.white, [0, Hh + 3.22, 8], [6.4, .05, 6.4]); k.drum(M.granite, [0, Hh + 3.24, 8], [5.6, .05, 5.6]);
    k.box(M.white, [0, Hh + 3.26, 8], [.6, .02, 4]); k.box(M.white, [-1.4, Hh + 3.26, 8], [.5, .02, 4]); k.box(M.white, [1.4, Hh + 3.26, 8], [.5, .02, 4]);
    // banners on the canopy face and the entrance
    for (const x of [-12, -6, 6, 12]) k.box(M.banner, [x, 6.4, Wd / 2 + 4.9], [2.2, 4.4, .05]);
    k.pop();
  }

  // ---------------------------------------------------------------- the plaza under lockdown
  // The HQ fronts a narrow forecourt on the road; the lockdown fills the road, and the press and onlookers wait on the
  // waterfront lawn beyond. Anything that would land in a real building is skipped.
  function plaza(S, k, H, ry, R, ix) {
    const fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    const at = (a, b) => [H[0] + fx * a + rx * b, H[1] + fz * a + rz * b];   // a: out from the entrance, b: across
    const free = (x, z, pad = 2) => !ix.inside(x, z, pad);
    // forecourt paving, planters, flagpoles with member-state colours along the kerb
    const p0 = at(21.5, 0); k.push(frame(p0[0], 0, p0[1], ry)); k.box(M.paving, [0, .06, 0], [44, .1, 9]); k.pop();
    for (const b of [-15, -6, 6, 15]) { const [x, z] = at(20.2, b); if (!free(x, z, 1)) continue; k.box(M.planter, [x, .45, z], [3.2, .9, 2.2], [0, ry, 0]); for (let i = 0; i < 6; i++) k.oval(i % 2 ? M.shrub : M.shrubHi, [x + (R() - .5) * 2, 1.1 + R() * .3, z + (R() - .5) * 2], [.8, .55, .8]); }
    for (let i = 0; i < 10; i++) { const [x, z] = at(25, -19 + i * 4.2); if (!free(x, z, 1)) continue; k.rod(M.pole, [x, 0, z], [x, 11, z], .07); k.box(M.flagCols[i % M.flagCols.length], [x + rx * .95, 10, z + rz * .95], [1.8, 1.15, .02], [0, ry + pi / 2 + .1 * Math.sin(i), 0]); }
    // NYPD barricades along the kerb line, police tape
    for (let i = 0; i < 17; i++) { const [x, z] = at(26.6, -21 + i * 2.6); if (!free(x, z, 1)) continue; k.push(frame(x, 0, z, ry + pi / 2)); k.box(M.barrierW, [0, 1, 0], [2.4, .25, .06]); k.box(M.barrier, [0, .55, 0], [2.3, .1, .05]); for (const s of [-1, 1]) { k.box(M.barrier, [s * 1.05, .5, .3], [.07, 1, .07], [-.3, 0, 0]); k.box(M.barrier, [s * 1.05, .5, -.3], [.07, 1, .07], [.3, 0, 0]); } k.pop(); }
    // police cars, an ESU truck and news vans in the road
    const sp = [[30, -16, .2], [31, -7, -.3], [30.5, 9, .1], [31, 18, .4], [37.5, -20, 1.4], [37.5, 15, 1.5]];
    const lights = [];
    sp.forEach(([a, b, d]) => { const [x, z] = at(a, b); if (free(x, z, 2)) lights.push(...policeCar(k, x, z, ry + pi / 2 + d)); });
    { const [x, z] = at(36.5, -4); if (free(x, z, 3)) esu(k, x, z, ry + pi / 2 + .05); }
    for (const [a, b] of [[40, -34], [44, -42]]) { const [x, z] = at(a, b); if (free(x, z, 3)) newsVan(k, x, z, ry + pi / 2 + (R() - .5) * .3); }
    return { lights, at, free };
  }
  function policeCar(k, x, z, ry) {
    k.push(frame(x, 0, z, ry));
    k.box(M.white, [0, .78, 0], [4.9, .8, 1.95]); k.box(M.policeW, [0, .82, .985], [4.6, .5, .01]); k.box(M.policeW, [0, .82, -.985], [4.6, .5, .01], [0, pi, 0]);
    k.box(M.white, [-.3, 1.45, 0], [2.7, .7, 1.8]); k.box(M.winGlass, [-.3, 1.45, 0], [2.6, .55, 1.84]); k.box(M.winGlass, [.95, 1.42, 0], [.3, .5, 1.7], [0, 0, .5]);
    k.box(M.cab, [-.3, 1.84, 0], [.4, .1, 1.3]); k.box(M.lightR, [-.3, 1.92, .4], [.3, .1, .5]); k.box(M.lightB, [-.3, 1.92, -.4], [.3, .1, .5]);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { k.tyre(M.tyre, [s * 1.5, .36, t * .9], .36, .25); k.tyre(M.rim, [s * 1.5, .36, t * 1.02], .22, .02); }
    k.box(M.headL, [2.46, .9, .6], [.04, .12, .3]); k.box(M.headL, [2.46, .9, -.6], [.04, .12, .3]); k.box(M.tailL, [-2.46, .95, .7], [.04, .14, .25]); k.box(M.tailL, [-2.46, .95, -.7], [.04, .14, .25]);
    k.pop();
    const c = Math.cos(ry), s = Math.sin(ry);
    return [[x - .3 * c + .4 * s, 1.95, z + .3 * s + .4 * c, 0], [x - .3 * c - .4 * s, 1.95, z + .3 * s - .4 * c, 1]];
  }
  function esu(k, x, z, ry) {
    k.push(frame(x, 0, z, ry));
    k.box(M.white, [-.8, 1.9, 0], [6.4, 2.9, 2.5]); k.box(M.policeBlue, [-.8, 1.4, 0], [6.42, .5, 2.52]);
    k.box(M.white, [3.3, 1.4, 0], [1.9, 1.9, 2.4]); k.box(M.winGlass, [3.7, 1.8, 0], [1, .7, 2.42]); k.box(M.winGlass, [4.22, 1.8, 0], [.05, .7, 2.1]);
    k.box(M.lightR, [3.3, 2.42, .6], [.4, .14, .6]); k.box(M.lightB, [3.3, 2.42, -.6], [.4, .14, .6]);
    for (const xx of [-3, -1.6, 3.3]) for (const t of [-1, 1]) k.tyre(M.tyre, [xx, .5, t * 1.05], .5, .35);
    k.pop();
  }
  function newsVan(k, x, z, ry) {
    k.push(frame(x, 0, z, ry));
    k.box(M.van, [0, 1.25, 0], [5.6, 2.1, 2.1]); k.box(M.winGlass, [2.4, 1.6, 0], [.6, .7, 2.12]);
    k.rod(M.mast, [-1.4, 2.3, 0], [-1.4, 9.5, 0], .12); k.drum(M.dish, [-1.4, 9.7, 0], [.8, .1, .8], [.6, 0, 0]); k.box(M.dish, [.4, 2.45, 0], [1.6, .2, 1.4]);
    k.drum(M.dish, [.4, 2.9, 0], [.7, .08, .7], [1, 0, 0]);
    for (const xx of [-1.8, 1.8]) for (const t of [-1, 1]) k.tyre(M.tyre, [xx, .38, t * .95], .38, .25);
    k.pop();
  }

  // ---------------------------------------------------------------- the construction pit
  function pit(S, k, C, ry, R) {
    const Lx = 36, Lz = 28, Dp = 14;   // the VFX team varied the depth shot to shot; 14 m reads as four storeys
    k.push(frame(C[0], 0, C[1], ry));
    // floor, slurry walls with rows of tie-backs, a timber waler and steel struts across
    const floor = new T.Mesh(new T.PlaneGeometry(Lx, Lz), M.dirt); floor.rotation.x = -pi / 2; floor.position.y = -Dp; floor.receiveShadow = true;
    for (const [w, d, x, z, r] of [[Lx, Dp, 0, -Lz / 2, 0], [Lx, Dp, 0, Lz / 2, pi], [Lz, Dp, -Lx / 2, 0, pi / 2], [Lz, Dp, Lx / 2, 0, -pi / 2]]) {
      k.push(frame(x, -Dp / 2, z, r)); k.box(M.slurry, [0, 0, -.4], [w, Dp, .8]);
      for (let yy = -Dp / 2 + 3; yy < Dp / 2 - 1; yy += 3.5) { k.box(M.waler, [0, yy, .25], [w - 1, .5, .4]); for (let xx = -w / 2 + 2; xx < w / 2 - 1; xx += 3) k.box(M.tieback, [xx, yy, .5], [.3, .3, .3]); }
      for (let xx = -w / 2 + 1; xx < w / 2; xx += 2.4) k.box(M.concreteDk, [xx, 0, .02], [.05, Dp, .02]);
      k.pop();
    }
    for (const yy of [-4, -9]) for (const xx of [-Lx / 2 + 4, Lx / 2 - 2.5]) k.box(M.strut, [xx, yy, 0], [.6, .6, Lz - .6]);
    for (const zz of [-Lz / 2, Lz / 2]) for (const s of [-1, 1]) k.span(M.strut, [s * (Lx / 2 - .4), -4, zz * .6], [s * (Lx / 2 - 5), -4, zz * .98], .5);
    // the work going on down there: rebar mats, formwork, an excavator, a stair tower, beams stacked, puddles
    for (let i = 0; i < 6; i++) { const x = -12 + i * 4.2; for (let j = 0; j < 14; j++) k.box(M.rebar, [x, -Dp + .15, -10 + j * .4], [3.6, .04, .04]); for (let j = 0; j < 9; j++) k.box(M.rebar, [x - 1.6 + j * .4, -Dp + .2, -7.4], [.04, .04, 5.4]); }
    for (let i = 0; i < 4; i++) k.box(M.plywood, [-4 + i * 2.5, -Dp + 1.2, 11.5], [2.4, 2.4, .1]);
    k.push(frame(10, -Dp, 5, 2.4)); k.box(M.yellow, [0, 1.2, 0], [3.2, 1.3, 2.4]); k.box(M.cab, [.6, 2.3, .5], [1.4, 1.3, 1.1]); k.box(M.armourDk, [0, .45, 0], [3.8, .9, 2.8]);
    k.span(M.yellow, [-.6, 2.2, -.5], [-3.5, 4.4, -.5], .45, .5); k.span(M.yellow, [-3.5, 4.4, -.5], [-5, 1.2, -.5], .35, .4); k.box(M.armourDk, [-5.2, .8, -.5], [1, .9, 1.1]); k.pop();
    for (let lv = 0; lv < 4; lv++) { const y = -Dp + lv * 3.5; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod(M.scaffold, [15 + a * 1.2, y, -11 + b * 1.2], [15 + a * 1.2, y + 3.5, -11 + b * 1.2], .05); k.box(M.plank, [15, y + 3.4, -11], [2.4, .06, 2.4]); k.span(M.scaffold, [13.8, y, -9.8], [16.2, y + 3.5, -12.2], .05); }
    for (let i = 0; i < 7; i++) k.box(M.steelBeam, [2 + (i % 2) * .2, -Dp + .25 + i * .45, -9], [10, .4, .35], [0, .02 * i, 0]);
    for (let i = 0; i < 8; i++) k.drum(M.puddle, [(R() - .5) * 26, -Dp + .02, (R() - .5) * 18], [.8 + R() * 1.6, .01, .6 + R() * 1.2]);
    // street edge: plywood fence (blue, as the city's construction fences are), smashed open where the truck went through
    for (const s of [-1, 1]) for (let xx = -Lx / 2; xx < Lx / 2; xx += 2.44) { if (s < 0 && xx > -6 && xx < 4) continue; k.box(M.fence, [xx + 1.22, 1.22, s * (Lz / 2 + .3)], [2.4, 2.44, .05]); }
    for (const s of [-1, 1]) for (let zz = -Lz / 2; zz < Lz / 2; zz += 2.44) k.box(M.fence, [s * (Lx / 2 + .3), 1.22, zz + 1.22], [.05, 2.44, 2.4]);
    for (let i = 0; i < 6; i++) k.box(M.fence, [-5 + i * 1.7, .3 + R() * .4, -Lz / 2 - 1.6 - R() * 2], [2.4, .05, 1.2], [R() * .4, R() * 3, R() * .4]);
    // a tower crane over the far corner
    k.box(M.concreteDk, [-14, -Dp + .5, 9], [4, 1, 4]); for (let y = -Dp; y < 46; y += 3) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod(M.crane, [-14 + a * .9, y, 9 + b * .9], [-14 + a * .9, y + 3, 9 + b * .9], .09);
    for (let y = -Dp; y < 46; y += 3) k.span(M.crane, [-14.9, y, 9.9], [-13.1, y + 3, 8.1], .06);
    k.box(M.crane, [-4, 47, 9], [42, 1.4, 1.4]); k.box(M.cab, [-14, 45.5, 7.9], [2, 2.2, 1.6]); k.box(M.concreteDk, [-27, 46.3, 9], [6, 2.2, 2]); k.rod(M.cab, [3, 46.3, 9], [3, 20, 9], .03); k.box(M.steelBeam, [3, 19.6, 9], [6, .35, .3]);
    k.pop();
    const g = new T.Group(); g.position.set(C[0], 0, C[1]); g.rotation.y = ry; g.add(floor); S.add(g);
    return { Lx, Lz, Dp };
  }

  // Cut the street over the pit: every material base() made that reaches the footprint is cloned with four clipping planes.
  function digPit(S, before, C, ry, Lx, Lz) {
    const g = new T.Object3D(); g.position.set(C[0], 0, C[1]); g.rotation.y = ry; g.updateMatrixWorld();
    const planes = [[[-1, 0, 0], -Lx / 2], [[1, 0, 0], -Lx / 2], [[0, 0, -1], -Lz / 2], [[0, 0, 1], -Lz / 2]].map(([n, c]) => new T.Plane(v(n), c).applyMatrix4(g.matrixWorld));
    // clipped where -Lx/2 < x < Lx/2 and -Lz/2 < z < Lz/2 (local): n.p + c < 0 for all four
    const box = new T.Box3(v(C[0] - 30, -5, C[1] - 30), v(C[0] + 30, 400, C[1] + 30)), bb = new T.Box3(), clone = new Map();
    const fix = m => { if (!clone.has(m)) { const c = m.clone(); c.clippingPlanes = planes; c.clipIntersection = true; c.clipShadows = true; clone.set(m, c); } return clone.get(m); };
    S.scene.traverse(o => {
      if (!o.isMesh || before.has(o) || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.isInstancedMesh) { o.computeBoundingBox?.(); bb.copy(o.boundingBox || o.geometry.boundingBox).applyMatrix4(o.matrixWorld); } else { o.updateMatrixWorld(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); }
      if (!bb.intersectsBox(box)) return;
      o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
    });
    const on = new T.Mesh(new T.PlaneGeometry(.01, .01), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    on.frustumCulled = false; on.onBeforeRender = r => { r.localClippingEnabled = true; }; on.position.set(C[0], -50, C[1]); S.add(on);
  }

  // ---------------------------------------------------------------- vehicles of the fight
  function armouredTruck(k, m4) {
    // ~7.2 m armoured truck, dark grey, the hostage transport the Flag Smashers took
    k.push(m4);
    k.box(M.armour, [-1, 1.95, 0], [5, 2.7, 2.5]); k.box(M.armourDk, [-1, .7, 0], [5.2, .35, 2.4]);
    k.box(M.armour, [2.5, 1.55, 0], [2, 1.9, 2.4]); k.box(M.armour, [3.25, 1.05, 0], [.8, .9, 2.4]);
    k.box(M.winGlass, [2.95, 2.1, 0], [.9, .6, 2.42]); k.box(M.winGlass, [3.48, 2.05, 0], [.05, .6, 2.1], [0, 0, .2]);
    k.box(M.armourDk, [3.7, .75, 0], [.3, .5, 2.5]); k.box(M.headL, [3.66, 1.25, .85], [.04, .2, .3]); k.box(M.headL, [3.66, 1.25, -.85], [.04, .2, .3]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(M.armourDk, [-3 + i * 1.3, 2.2, s * 1.26], [.6, .2, .03]);
    k.box(M.armourDk, [-3.52, 1.9, 0], [.05, 2.3, 2.2]); k.box(M.armourDk, [-1, 3.32, 0], [1, .1, 1]);
    for (const xx of [-2.6, -1.4, 2.6]) for (const t of [-1, 1]) { k.tyre(M.tyre, [xx, .55, t * 1.1], .55, .4); k.tyre(M.rim, [xx, .55, t * 1.31], .32, .02); }
    k.pop();
  }
  function heli(k, m4, police) {
    k.push(m4);
    const body = police ? M.heliW : M.heliBody;
    k.oval(body, [0, 0, 0], [3.2, 1.4, 1.35]); k.oval(M.winGlass, [2.1, .35, 0], [1.4, .9, 1.15]);
    k.span(body, [-1.5, .3, 0], [-9.5, .9, 0], .7, .55); k.box(body, [-9.6, 1.8, 0], [1.4, 2.2, .2], [0, 0, -.35]); k.box(body, [-8.8, .9, 0], [.5, .1, 2.6]);
    if (police) { k.box(M.heliB, [0, -.2, 0], [5.2, .5, 2.74]); k.box(M.heliB, [-5, .6, 0], [6, .3, .62]); }
    for (const s of [-1, 1]) { k.rod(M.rotor, [1.2, -1.2, s * 1], [-1.6, -1.2, s * 1], .08); k.span(M.rotor, [.5, -.6, s * .9], [.5, -1.2, s * 1], .06); }
    k.box(M.rotor, [0, 1.6, 0], [.5, .5, .5]);
    k.pop();
  }
  function rotorDisc(S, at, r) {
    const g = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color: '#1a1a1a', transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }));
    g.rotation.x = -pi / 2; g.position.set(...at); S.add(g);
    const b = new T.Group(); b.position.set(...at); S.add(b);
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.BoxGeometry(r * 2, .06, .35), M.rotor); m.rotation.y = i * pi / 4; b.add(m); }
    S.up(t => { b.rotation.y = t * 24; });
  }

  // ---------------------------------------------------------------- people
  const recol = new Map();
  function dress(fig, map) {
    fig.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.color) return; const hx = '#' + o.material.color.getHexString(), to = map[hx]; if (!to) return; const key = o.material.uuid + to; if (!recol.has(key)) { const m = o.material.clone(); m.color.set(to); recol.set(key, m); } o.material = recol.get(key); });
  }
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990'];
  const ANY = ['#ac5237', '#c59949', '#58848b', '#43556f', '#927593', '#383b40'];
  function person(S, kind, x, y, z, ry, o, map, extra) {
    if (!window.CH) return null;
    let f; try { f = CH.figure(S, kind, x, z, { y, ry, ...o }); } catch (e) { console.warn('figure', kind, e); return null; }
    if (map) dress(f, map); if (extra) extra(f); return f;
  }
  // Sam's Captain America suit: CH's 'falcon' is already the Wakandan suit (white, navy, red-and-white stripes, red goggles).
  // On top: the navy chest panel behind a white star, and the wings repainted white.
  function sam(S, x, y, z, ry, o, push) {
    return person(S, 'falcon', x, y, z, ry, o, { '#c6cfd1': '#eceef0', '#283645': '#33435c', '#20468b': '#f4f2ec' }, f => {
      const t = f.rig.trunk, prof = [[.2, .34], [.236, .43], [.236, .537], [.16, .6]].map(([r, yy]) => new T.Vector2(r * 1.035, yy));
      const plate = new T.Mesh(new T.LatheGeometry(prof, 16, -.95, 1.9), std('#1f3567', .55, .05)); plate.scale.z = .70 * 1.04; plate.castShadow = true; t.add(plate);
      const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * tau + pi / 2, r = i % 2 ? .034 : .085; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const sm = new T.Mesh(new T.ExtrudeGeometry(st, { depth: .006, bevelEnabled: false }), std('#f4f2ec', .4, .1)); sm.position.set(0, .468, .178); t.add(sm);
      if (push) S.up(() => push(f));
    });
  }

  // ---------------------------------------------------------------- planned camera loop (see ultron.js)
  function loop(S, beats) {
    const qs = new URLSearchParams(location.search), q = qs.get('beat'), pin = q == null ? null : +q;
    if (qs.get('cam')) { const c = qs.get('cam').split(',').map(Number); beats[4] = { p: c.slice(0, 3), t: c.slice(3, 6) }; }
    const ss = T.MathUtils.smoothstep, saved = { p: new T.Vector3(), q: new T.Quaternion() }, mine = new T.Vector3();
    const key = [[0, 0], [.1, 0], [.18, 1], [.32, 1], [.38, 2], [.52, 2], [.58, 3], [.7, 3], [.8, 0], [1, 0]];
    let cam = null, live = !matchMedia('(prefers-reduced-motion: reduce)').matches || pin != null, held = false, st = null;
    addEventListener('pointerdown', () => { if (pin == null) live = false; }, { passive: true });
    const pose = (i, j, e) => ({ p: v(beats[i].p).lerp(v(beats[j].p), e), t: v(beats[i].t).lerp(v(beats[j].t), e) });
    S.up(t => {
      if (cam && held && cam.position.equals(mine)) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); } held = false;
      if (pin != null) { st = pin > 0 ? { w: 1, ...pose(pin, pin, 0) } : null; return; }
      const u = (t % 96) / 96; let i = 0; while (u > key[i + 1][0]) i++;
      const [u0, b0] = key[i], [u1, b1] = key[i + 1], e = ss(u, u0, u1);
      if (b0 === 0 && b1 === 0) st = null; else if (b0 === 0) st = { w: e, ...pose(b1, b1, 0) }; else if (b1 === 0) st = { w: 1 - e, ...pose(b0, b0, 0) }; else st = { w: 1, ...pose(b0, b1, e) };
    });
    const prev = S.cull;
    S.cull = c => {
      cam = c;
      if (live && st && st.w > 0) {
        saved.p.copy(c.position); saved.q.copy(c.quaternion); held = true;
        const look = new T.Vector3(); c.getWorldDirection(look); const tgt0 = c.position.clone().add(look.multiplyScalar(300)), w = st.w * st.w * (3 - 2 * st.w);
        c.position.lerp(st.p, w); c.lookAt(tgt0.lerp(st.t, w)); c.updateMatrixWorld(); mine.copy(c.position);
      }
      prev?.(c);
    };
  }

  // ---------------------------------------------------------------- build
  SC.grc.build = function (S, D) {
    const before = new Set(); S.scene.traverse(o => before.add(o));
    const H = [0, 0];
    const B = base(S, D, 'grcDay', { cut: [[H[0], H[1], 22]], shadow: 200, at: [25, 0, 30] });
    // The site's data puts the GRC where the Winter Garden stands at Brookfield Place; it faces west-north-west
    // across the road (North End Avenue's extension) to the waterfront plaza and the North Cove.
    const ryH = -1.805;
    // the pit: the open ground beside West Street south of the HQ, its long side on the avenue
    const C = [44, 64], ryP = -1.471;
    digPit(S, before, C, ryP, 36, 28);
    const R = rng(24), k = kit(S.scene);
    headquarters(k, H, ryH);
    const { lights, at: atH, free } = plaza(S, k, H, ryH, R, B.ix);
    const P0 = pit(S, k, C, ryP, R);

    // pit-local helper
    const cP = Math.cos(ryP), sP = Math.sin(ryP);
    const pw = (x, y, z) => [C[0] + x * cP + z * sP, y, C[1] - x * sP + z * cP];
    const pr = a => ryP + a;
    // The truck Karli drove off the edge: nose down over the north wall, rear wheels still on the street.
    const tipA = .86, edge = -P0.Lz / 2;
    const T1 = new T.Matrix4().compose(v(pw(-1, 0, edge)), new T.Quaternion().setFromEuler(new T.Euler(0, pr(-pi / 2), 0, 'YXZ')), v(1, 1, 1))
      .multiply(new T.Matrix4().makeRotationZ(-tipA)).multiply(new T.Matrix4().makeTranslation(1.6, 0, 0));
    armouredTruck(k, T1);
    const bumper = v(5.4, .9, 0).applyMatrix4(T1).toArray();
    // The second truck, set alight on the street, doors open, hostages out.
    const T2 = new T.Matrix4().compose(v(pw(-15, 0, edge - 13)), new T.Quaternion().setFromEuler(new T.Euler(0, pr(.35), 0)), v(1, 1, 1));
    armouredTruck(k, T2);
    const fireAt = v(-1, 2, 0).applyMatrix4(T2).toArray();
    k.drum(M.scorch, [fireAt[0], .03, fireAt[2]], [4.5, .02, 3.5]);
    // police cars that followed, the Flag Smashers' roadblock car slewed across the lane
    lights.push(...policeCar(k, ...(p => [p[0], p[2]])(pw(-30, 0, edge - 6)), pr(.2)));
    lights.push(...policeCar(k, ...(p => [p[0], p[2]])(pw(12, 0, edge - 15)), pr(-2.3)));
    // helicopters: the hostage helicopter away over the rooftops toward the East River, NYPD following
    const h1 = frame(...pw(80, 150, -120), pr(-.6), 0, .12); heli(k, h1, false); rotorDisc(S, v(0, 1.75, 0).applyMatrix4(h1).toArray(), 6.5);
    const h2 = frame(...pw(10, 110, -60), pr(-.9), 0, .1); heli(k, h2, true); rotorDisc(S, v(0, 1.75, 0).applyMatrix4(h2).toArray(), 6.5);
    // Redwing, hovering by Sam
    const rw = pw(-4, -1.5, edge + 2.5); k.push(frame(...rw, pr(.8))); k.box(M.redwing, [0, 0, 0], [.5, .1, .25]); for (const s of [-1, 1]) { k.box(M.redwing, [0, 0, s * .32], [.25, .03, .5], [0, .3 * s, 0]); k.box(M.redwingR, [-.2, .02, s * .5], [.12, .04, .12]); } k.pop();
    k.finish(true);

    // fire and smoke from the burning truck
    K.fire(S, fireAt[0], 1.2, fireAt[2], .8, { smokeCol: '#2a2725' });
    const pl = new T.PointLight('#ff8a3a', 3, 30, 1.6); pl.position.set(fireAt[0], 4, fireAt[2]); S.add(pl);
    // police light bars
    const red = [], blue = []; lights.forEach(([x, y, z, c]) => (c ? blue : red).push([x, y, z]));
    const rb = blooms(S.scene, red, '#ff2a2a', 1.6, .9), bb = blooms(S.scene, blue, '#3060ff', 1.6, .9);
    S.up(t => { const on = Math.sin(t * 9) > 0; rb.material.opacity = on ? .95 : .15; bb.material.opacity = on ? .15 : .95; });

    // --- the cast
    // Sam under the truck's nose, wings out, driving it back up over the edge.
    const sp = pw(-1, 0, edge + 4.9), samY = bumper[1] - 2.05;
    sam(S, sp[0], samY, sp[2], pr(pi), { pose: 'hover' }, f => { const a = f.rig.arms; a[0].reach(-.24, 1.02, .2, -1, 0, 0); a[1].reach(.24, 1.04, .2, 1, 0, 0); f.rig.trunk.rotation.x = -.18; });
    blooms(S.scene, [pw(-1.3, samY - .25, edge + 5.3), pw(-.7, samY - .25, edge + 5.3)], '#cfe6ff', 1.2, .6);
    // Bucky, in the pit after the fall, getting up to go after them; black-and-gold arm.
    person(S, 'civilian', ...(p => [p[0], -P0.Dp, p[2]])(pw(4, 0, -6)), pr(-2.4), { pose: 'fight', outfit: 'tailored' }, { '#323541': '#1c2027', '#161922': '#22262c', '#513227': '#231a15', ...Object.fromEntries(SKINS.map(s => [s, '#e2ad88'])) }, f => {
      const kk = kit(f.rig.hands[1]); kk.oval(std('#141518', .3, .8), [0, -.02, .02], [.052, .066, .044]); kk.box(std('#c9a24a', .3, .9), [0, .012, .02], [.108, .012, .09]); kk.box(std('#c9a24a', .3, .9), [0, -.03, .02], [.106, .01, .088]); kk.finish(false);
    });
    // John Walker, homemade shield up, under a pile of Flag Smashers.
    person(S, 'cap', ...(p => [p[0], -P0.Dp, p[2]])(pw(-6, 0, -3.5)), pr(2.6), { pose: 'fight' }, { '#245ca8': '#1a2236', '#c21c28': '#6e2228', '#a72435': '#6e2228', '#b51c30': '#7a2228', '#eee9dc': '#b4b1aa', '#182c49': '#141b2a', '#acbdc9': '#8f9498' });
    // Flag Smashers: dark clothes, black masks with the red handprint.
    // The mask: a black hood over the whole head (CH heads span about +-.14 x .17 m) with the red handprint across the face.
    const hand = new T.Shape(); hand.moveTo(-.036, -.05); hand.lineTo(.036, -.05); hand.lineTo(.04, .005);
    for (const [x, h] of [[.03, .052], [.011, .062], [-.009, .06], [-.028, .048]]) { hand.lineTo(x + .008, .005); hand.lineTo(x + .008, h); hand.lineTo(x - .008, h); hand.lineTo(x - .008, .008); }
    hand.lineTo(-.04, .0); hand.lineTo(-.062, .018); hand.lineTo(-.068, .008); hand.lineTo(-.042, -.03); hand.lineTo(-.036, -.05);
    const handGeo = new T.ExtrudeGeometry(hand, { depth: .006, bevelEnabled: false }), hood = new T.SphereGeometry(1, 16, 12);
    const hoodM = std('#101113', .75, 0), handM = std('#b3171c', .6, 0);
    const mask = f => { const h = f.rig.head, m = new T.Mesh(hood, hoodM); m.scale.set(.146, .186, .176); m.position.set(0, .012, 0); m.castShadow = true; h.add(m); const p = new T.Mesh(handGeo, handM); p.position.set(0, .01, .17); p.rotation.x = -.12; p.scale.setScalar(1.25); h.add(p); };
    const fsMap = Object.fromEntries([...ANY.map(c => [c, '#2a2b2e']), ['#161922', '#1c1d20']]);
    [[-4, 0, -1.5, 1.8, 'punch'], [-7.5, 0, -6, .6, 'fight'], [-3.2, 0, -5.4, -.4, 'fall'], [5.5, 0, -8.5, 2.4, 'fight'], [7.5, 0, -4, -1.2, 'run'], [-9.5, 0, -2, 2.2, 'crouch']].forEach(([x, , z, r, pose], i) => {
      const p = pw(x, 0, z); person(S, 'civilian', p[0], -P0.Dp, p[2], pr(r), { pose, phase: i * .7 }, fsMap, mask);
    });
    // Flag Smashers on the street at the second truck, and the freed council members
    [[-12, edge - 16, 'run', .8], [-18, edge - 9, 'fight', 2.2]].forEach(([x, z, pose, r], i) => { const p = pw(x, 0, z); person(S, 'civilian', p[0], 0, p[2], pr(r), { pose, phase: i }, fsMap, mask); });
    [[-20, edge - 15, 1.9], [-21.5, edge - 13.5, 1.6], [-22, edge - 16.5, 2.3], [-19, edge - 17.8, 2]].forEach(([x, z, r], i) => { const p = pw(x, 0, z); person(S, 'civilian', p[0], 0, p[2], pr(r), { pose: i % 2 ? 'run' : 'crouch', outfit: 'tailored', phase: i }); });
    // police behind the cars, a crowd held back at the corner filming on phones
    const cop = { '#645e48': '#1f2a44', '#161922': '#1b2233' };
    [[-28, edge - 9, .3, 'crouch'], [-32, edge - 4, .1, 'fight'], [10, edge - 18, -2.2, 'crouch'], [14, edge - 12.5, -2.5, 'fight']].forEach(([x, z, r, pose]) => { const p = pw(x, 0, z); person(S, 'civilian', p[0], 0, p[2], pr(r), { pose, outfit: 'uniform' }, cop); });
    for (let i = 0; i < 10; i++) { const p = pw(-38 - R() * 10, 0, edge - 22 - R() * 9); if (!free(p[0], p[2], 1)) continue; person(S, 'civilian', p[0], 0, p[2], pr(1.1 + (R() - .5) * .8), { pose: i % 3 ? 'watch' : 'gesture', phase: R() * 3 }); }
    // at the HQ: cops on the barricade line, press and onlookers held back across the road toward the lawn
    for (let i = 0; i < 8; i++) { const [x, z] = atH(27.6, -18 + i * 5); if (free(x, z, .5)) person(S, 'civilian', x, 0, z, ryH, { pose: 'stand', outfit: 'uniform' }, cop); }
    for (let i = 0, n = 0; i < 40 && n < 16; i++) { const [x, z] = atH(42 + R() * 10, -46 + R() * 34); if (!free(x, z, 1)) continue; n++; person(S, 'civilian', x, 0, z, ryH + pi + (R() - .5) * .6, { pose: R() < .4 ? 'watch' : 'stand', phase: R() * 3, outfit: R() < .3 ? 'casual' : '' }); }
    for (let i = 0; i < 4; i++) { const [x, z] = atH(41, -28 + i * 2.2); if (free(x, z, 1)) person(S, 'civilian', x, 0, z, ryH + pi, { pose: 'gesture', outfit: 'casual' }); }

    S.label('Global Repatriation Council', H[0], 128, H[1]);
    S.label('Sam Wilson, first flight as Captain America', ...pw(-1.3, 6, edge + 1));
    S.label('Construction pit', ...pw(0, 2, 8));
    S.label('Hostage helicopter', ...v(0, 6, 0).applyMatrix4(h1).toArray());
    S.label('Bucky and John Walker', ...pw(-1, -P0.Dp + 3.5, -5));

    const mid = mix([H[0], 0, H[1]], [C[0], 0, C[1]], .5);
    const beats = [
      { p: [210, 140, -100], t: [15, 10, 40] },
      { p: pw(-20, 19, edge - 13), t: pw(0, -5, edge + 4) },
      { p: pw(14, -6.5, 8), t: pw(-2.5, -1.2, edge + .5) },
      { p: (([x, z]) => [x, 12, z])(atH(58, -40)), t: [atH(14, 0)[0], 16, atH(14, 0)[1]] },
    ];
    S.cam = cam(beats[0].p, beats[0].t, 42); S.camPlanned = true; S.swing = .5; S.near = .3;
    loop(S, beats);
  };
})();
