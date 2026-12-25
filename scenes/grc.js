// 616 NYC | The GRC vote, 2024 (The Falcon and the Winter Soldier, ep. 6 "One World, One People"). Night in lower
// Manhattan: the Global Repatriation Council's headquarters locked down, the hostage helicopter gone over the rooftops,
// and a few blocks east the Flag Smashers' truck going over the edge of a construction pit, with Sam Wilson, flying as
// Captain America for the first time, under it on his wings. Bucky and John Walker are down in the pit with the Flag Smashers.
// The show gives no address (it was shot in Atlanta and the city is digital); the HQ sits on this file's data centre and
// the pit on the nearest open lot east of West Street. Metres; x east, z south.
(() => {
  'use strict';
  const { T, std, emis, rng, glow } = K;
  const { base, cam, P, facing, edgeAng, streetlightsAuto } = SC._h;
  const pi = Math.PI, tau = pi * 2;
  const v = (x, y, z) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // Time of day and weather (the show): night. The helicopter chase up the East River and the street fight are night shots;
  // global light, fog and exposure come from the shared 'night' preset. Local practicals only: street lamps, lit office floors,
  // the pit's work lights, the helicopter's searchlight, police light bars and the burning truck.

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
  // One soldier-pile bay of the pit wall, 2.4 m wide by 14 m deep: concrete cap beam, timber lagging between the
  // piles, a band of exposed soil (fill, sand, clay, gravel) and then the Manhattan schist the footings sit on.
  const wallTex = canvasTex(256, 1536, g => {
    const R = rng(17), m = 1536 / 14, Y = y => y * m;
    g.fillStyle = '#9d988f'; g.fillRect(0, 0, 256, Y(.9));
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,58,54,${R() * .15})`; g.fillRect(R() * 256, R() * Y(.9), 2, 2); }
    for (let y = .9; y < 8; y += .25) {
      const c = 96 + R() * 40 | 0; g.fillStyle = `rgb(${c},${c * .74 | 0},${c * .5 | 0})`; g.fillRect(0, Y(y), 256, Y(.25) - 2);
      g.fillStyle = 'rgba(30,22,14,.8)'; g.fillRect(0, Y(y) + Y(.25) - 3, 256, 3);
      for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(50,35,20,${R() * .3})`; g.fillRect(R() * 256, Y(y) + R() * Y(.22), 20 + R() * 60, 1); }
      if (R() < .3) { g.fillStyle = 'rgba(80,60,40,.35)'; g.fillRect(R() * 200, Y(y), 30 + R() * 50, Y(.25)); }
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,50,30,${R() * .25})`; g.fillRect(R() * 256, Y(1 + R() * 7), 3, 10 + R() * 50); }   // seepage
    const bands = [['#7a5a3c', .35], ['#a5844f', .4], ['#6d6a63', .3], ['#8c7b62', .25], ['#5f4a35', .3]];
    let y0 = 8; for (const [c, h] of bands) { g.fillStyle = c; g.fillRect(0, Y(y0), 256, Y(h) + 1); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < .5 ? '30,25,20' : '200,190,170'},${R() * .3})`; g.beginPath(); g.arc(R() * 256, Y(y0 + R() * h), 1 + R() * 3, 0, tau); g.fill(); } y0 += h; }
    g.fillStyle = '#6a6a66'; g.fillRect(0, Y(y0), 256, 1536 - Y(y0));
    for (let i = 0; i < 140; i++) { const x = R() * 256, yy = Y(y0) + R() * (1536 - Y(y0)), w = 20 + R() * 70, h = 10 + R() * 40, c = 80 + R() * 50 | 0; g.fillStyle = `rgb(${c},${c - 2},${c - 6})`; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy - h * .3); g.lineTo(x + w * .8, yy + h); g.lineTo(x - w * .1, yy + h * .8); g.closePath(); g.fill(); g.strokeStyle = 'rgba(30,30,28,.6)'; g.lineWidth = 1.5; g.stroke(); }
    for (let i = 0; i < 40; i++) { const yy = Y(y0) + R() * (1536 - Y(y0)); g.strokeStyle = `rgba(${R() < .5 ? '45,45,42' : '170,168,160'},${.3 + R() * .3})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(0, yy); g.lineTo(256, yy - 40 - R() * 30); g.stroke(); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(220,225,230,${R() * .25})`; g.fillRect(R() * 256, Y(y0) + R() * (1536 - Y(y0)), 1, 1); }
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(25,28,30,.5)'; const x = R() * 256, yy = Y(y0) + R() * (1536 - Y(y0)); g.fillRect(x, yy, 4 + R() * 26, 2 + R() * 5); }   // drill marks, fractures
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, Y(.9), 10, Y(8.6 - .9)); g.fillRect(246, Y(.9), 10, Y(8.6 - .9));
  });
  wallTex.wrapS = T.RepeatWrapping;
  const M = {
    wall: std('#ffffff', .92, 0, { map: wallTex }), pile: std('#5a4636', .6, .55), lagging: std('#6d5238', .9),
    truckBody: std('#30353a', .45, .55), truckTrim: std('#1b1e21', .5, .5), chrome: std('#b9bec2', .25, .9), amber: emis('#ffae2a', 2.2), grille: std('#0f1012', .6, .6), hub: std('#8d939a', .35, .8),
    deckSteel: std('#6e7a82', .55, .6), bridgeBlue: std('#7c8f99', .5, .55), roadway: std('#3d3f42', .9), rail: std('#a9b1b6', .4, .6),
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
    officeLit: emis('#ffd9a0', 1.1), officeCool: emis('#d6e6ff', .9), workLamp: emis('#fff4dc', 6), beam: new T.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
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
    // office floors still lit for the vote: some bays warm, a few cool
    for (let y = 10.2 + fl / 2, f = 0; y < Hh - 1; y += fl, f++) for (let i = -5; i < 5; i++) for (let side = 0; side < 4; side++) {
      const h = Math.sin(f * 12.9898 + i * 78.233 + side * 37.719) * 43758.5453, r = h - Math.floor(h); if (r < .38) continue;
      const m = r > .9 ? M.officeCool : M.officeLit, c = (i + .5) * 3, o = Wd / 2 - .45, dims = [2.2, fl - 1.2, .04];
      if (side === 0) k.box(m, [c, y, o], dims); else if (side === 1) k.box(m, [c, y, -o], dims); else if (side === 2) k.box(m, [o, y, c], [.04, dims[1], 2.2]); else k.box(m, [-o, y, c], [.04, dims[1], 2.2]);
    }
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
    const walls = [], floor = new T.Mesh(new T.PlaneGeometry(Lx, Lz), M.dirt); floor.rotation.x = -pi / 2; floor.position.y = -Dp; floor.receiveShadow = true;
    for (const [w, d, x, z, r] of [[Lx, Dp, 0, -Lz / 2, 0], [Lx, Dp, 0, Lz / 2, pi], [Lz, Dp, -Lx / 2, 0, pi / 2], [Lz, Dp, Lx / 2, 0, -pi / 2]]) {
      // the textured face (one bay of the texture per 2.4 m), steel H-piles down to the rock, walers with tieback heads
      const face = new T.PlaneGeometry(w, Dp), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2.4);
      const fm = new T.Mesh(face, M.wall); fm.position.set(x, -Dp / 2, z); fm.rotation.y = r; fm.receiveShadow = true; walls.push(fm);
      k.push(frame(x, -Dp / 2, z, r)); k.box(M.concreteDk, [0, 0, -.5], [w, Dp, .9]);
      const top = Dp / 2;
      for (let xx = -w / 2 + 1.2; xx < w / 2; xx += 2.4) { k.box(M.pile, [xx, top - 4.75, .1], [.36, 8.1, .03]); k.box(M.pile, [xx, top - 4.75, .03], [.03, 8.1, .14]); }
      for (const yy of [top - 3, top - 6.4]) { k.box(M.waler, [0, yy, .3], [w - .6, .45, .38]); k.box(M.waler, [0, yy - .3, .3], [w - .6, .06, .4]); for (let xx = -w / 2 + 2.4; xx < w / 2 - 1; xx += 2.4) { k.box(M.tieback, [xx, yy, .55], [.32, .32, .14]); k.rod(M.tieback, [xx, yy, .6], [xx, yy, .85], .05); } }
      k.pop();
    }
    for (const yy of [-4, -9]) for (const xx of [-Lx / 2 + 4, Lx / 2 - 2.5]) k.box(M.strut, [xx, yy, 0], [.6, .6, Lz - .6]);
    for (const zz of [-Lz / 2, Lz / 2]) for (const s of [-1, 1]) k.span(M.strut, [s * (Lx / 2 - .4), -4, zz * .6], [s * (Lx / 2 - 5), -4, zz * .98], .5);
    // the work going on down there: rebar mats, formwork, an excavator, a stair tower, beams stacked, puddles
    for (let i = 0; i < 6; i++) { const x = -12 + i * 4.2; for (let j = 0; j < 14; j++) k.box(M.rebar, [x, -Dp + .15, -10 + j * .4], [3.6, .04, .04]); for (let j = 0; j < 9; j++) k.box(M.rebar, [x - 1.6 + j * .4, -Dp + .2, -7.4], [.04, .04, 5.4]); }
    for (let i = 0; i < 4; i++) k.box(M.plywood, [-4 + i * 2.5, -Dp + 1.2, 11.5], [2.4, 2.4, .1]);
    // column cages waiting for formwork: twelve verticals in a ring, square ties every 30 cm, a footing pad of dowels
    for (const cx of [-8, 3, 12]) { const cz = 10.6; k.box(M.concreteDk, [cx, -Dp + .3, cz], [2.2, .6, 2.2]);
      for (let i = 0; i < 12; i++) { const a = i / 12 * tau; k.rod(M.rebar, [cx + Math.cos(a) * .38, -Dp + .6, cz + Math.sin(a) * .38], [cx + Math.cos(a) * .38, -Dp + 7.4, cz + Math.sin(a) * .38], .016); }
      for (let y = -Dp + .9; y < -Dp + 7.2; y += .3) for (let j = 0; j < 4; j++) { const a = j * pi / 2; k.box(M.rebar, [cx + Math.cos(a) * .4, y, cz + Math.sin(a) * .4], [Math.abs(Math.sin(a)) * .8 + .02, .014, Math.abs(Math.cos(a)) * .8 + .02]); }
    }
    for (let i = 0; i < 30; i++) { const x = -14 + (i % 10) * 1.8, z = 3 + (i / 10 | 0) * 2.2; k.rod(M.rebar, [x, -Dp, z], [x, -Dp + .9, z], .014); }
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
    const g = new T.Group(); g.position.set(C[0], 0, C[1]); g.rotation.y = ry; g.add(floor); walls.forEach(w => g.add(w)); S.add(g);
    return { Lx, Lz, Dp };
  }

  // Cut the street over the pit: every material base() made that reaches the footprint is cloned with four clipping planes.
  function digPit(S, before, C, ry, Lx, Lz) {
    const g = new T.Object3D(); g.position.set(C[0], 0, C[1]); g.rotation.y = ry; g.updateMatrixWorld();
    const planes = [[[-1, 0, 0], -Lx / 2], [[1, 0, 0], -Lx / 2], [[0, 0, -1], -Lz / 2], [[0, 0, 1], -Lz / 2]].map(([n, c]) => new T.Plane(v(n), c).applyMatrix4(g.matrixWorld));
    // clipped where -Lx/2 < x < Lx/2 and -Lz/2 < z < Lz/2 (local): n.p + c < 0 for all four
    const box = new T.Box3(v(C[0] - 30, -5, C[1] - 30), v(C[0] + 30, 400, C[1] + 30)), bb = new T.Box3(), clone = new Map();
    // Clones keep any shader patch (the shared city's materials rely on onBeforeCompile, which Material.clone() drops);
    // the sky and other raw shader materials are left alone.
    const fix = m => { if (m.isShaderMaterial) return m; if (!clone.has(m)) { const c = m.clone(); c.clippingPlanes = planes; c.clipIntersection = true; c.clipShadows = true; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; clone.set(m, c); } return clone.get(m); };
    S.scene.traverse(o => {
      if (!o.isMesh || before.has(o) || !o.geometry || o === S.skyMesh) return;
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
    // ~7.4 m armoured cash-in-transit style truck: conventional cab with a sloped hood, a steel box with chamfered
    // top edges, gun ports, rear doors, dual rear wheels. Local x forward, y up, z across; the origin is on the ground.
    k.push(m4);
    const B = M.truckBody, D = M.truckTrim;
    // chassis, rails, bumpers
    k.box(D, [0, .78, 0], [7.2, .28, 1.1]); k.box(D, [3.72, .72, 0], [.22, .34, 2.5]); k.box(M.chrome, [3.84, .72, 0], [.04, .1, 2.3]);
    for (const s of [-1, 1]) k.box(D, [3.86, .6, s * .7], [.12, .12, .1]);
    k.box(D, [-3.68, .74, 0], [.2, .26, 2.46]);
    // hood, grille, fenders, headlamps
    k.box(B, [3.05, 1.32, 0], [1.3, .82, 2.06]); k.box(B, [3.05, 1.76, 0], [1.24, .08, 1.96], [0, 0, -.12]);
    k.box(M.grille, [3.71, 1.3, 0], [.05, .62, 1.3]); for (let i = 0; i < 6; i++) k.box(M.chrome, [3.74, 1.04 + i * .105, 0], [.02, .025, 1.28]);
    for (const s of [-1, 1]) {
      k.box(B, [2.95, 1.08, s * 1.12], [1.5, .5, .32]); k.box(D, [2.95, .92, s * 1.14], [1.3, .26, .3]);
      k.box(M.headL, [3.73, 1.32, s * .84], [.03, .22, .3]); k.box(M.amber, [3.72, 1.08, s * 1.08], [.03, .1, .16]);
      k.box(M.chrome, [3.73, 1.32, s * .84], [.02, .26, .34]);
    }
    // cab: armoured doors with slit windows, slanted windscreen, roof lights, mirrors, steps
    k.box(B, [1.6, 1.95, 0], [1.6, 2.1, 2.36]); k.box(B, [1.7, 3.04, 0], [1.4, .1, 2.3]);
    k.box(M.winGlass, [2.42, 2.38, 0], [.06, .72, 1.96], [0, 0, .32]); k.box(D, [2.43, 2.38, 0], [.08, .06, 2.06], [0, 0, .32]);
    for (const s of [-1, 1]) {
      k.box(M.winGlass, [1.75, 2.42, s * 1.185], [.95, .48, .02]); k.box(D, [1.62, 1.65, s * 1.19], [1.3, 1.25, .02]);
      k.box(M.chrome, [1.15, 1.9, s * 1.2], [.18, .04, .03]);
      k.box(D, [1.6, .6, s * 1.15], [.6, .05, .25]); k.box(D, [1.6, .32, s * 1.12], [.6, .05, .22]);
      k.span(D, [2.35, 2.5, s * 1.18], [2.55, 2.45, s * 1.45], .04); k.box(D, [2.56, 2.25, s * 1.46], [.08, .42, .2]); k.box(M.winGlass, [2.6, 2.25, s * 1.46], [.01, .36, .16]);
    }
    for (let i = -2; i <= 2; i++) k.box(M.amber, [2.2, 3.12, i * .32], [.12, .07, .14]);
    // the box: walls, chamfered roof edges, roof hatch and vents, gun ports, seam lines, rub rails
    k.box(B, [-1.35, 2.0, 0], [4.6, 2.3, 2.5]); k.box(B, [-1.35, 3.23, 0], [4.5, .16, 2.06]);
    for (const s of [-1, 1]) {
      k.box(B, [-1.35, 3.08, s * 1.13], [4.56, .36, .3], [s * -.6, 0, 0]);
      k.box(D, [-1.35, 1.0, s * 1.27], [4.6, .1, .04]); k.box(D, [-1.35, 2.75, s * 1.265], [4.5, .04, .02]);
      for (let i = 0; i < 4; i++) { const x = -3.1 + i * 1.15; k.box(D, [x, 2.2, s * 1.262], [.02, 2.0, .02]); k.box(M.grille, [x + .55, 2.3, s * 1.262], [.18, .1, .02]); k.box(D, [x + .55, 2.3, s * 1.27], [.26, .18, .01]); }
      for (let i = 0; i < 16; i++) k.oval(M.chrome, [-3.55 + i * .29, 1.15, s * 1.27], [.018, .018, .01]);
      k.box(M.amber, [-3.4, 1.25, s * 1.27], [.1, .06, .02]); k.box(M.tailL, [-1.3, 1.25, s * 1.27], [.1, .06, .02]);
      k.drum(D, [.15, .98, s * .9], [.24, .7, .24], [pi / 2, 0, 0]); k.box(D, [-.6, .95, s * 1.0], [.5, .4, .3]);
    }
    k.box(D, [-1.6, 3.33, 0], [.8, .06, .8]); k.box(M.grille, [-.4, 3.34, .5], [.4, .1, .3]); k.box(M.grille, [-2.6, 3.34, -.5], [.4, .1, .3]);
    // rear doors, hinges, handles, lights
    k.box(D, [-3.66, 1.95, 0], [.04, 2.1, 2.3]); k.box(B, [-3.67, 1.95, .58], [.03, 2.0, 1.1]); k.box(B, [-3.67, 1.95, -.58], [.03, 2.0, 1.1]);
    for (const s of [-1, 1]) { for (const y of [1.2, 2.0, 2.8]) k.box(M.chrome, [-3.69, y, s * 1.14], [.03, .14, .06]); k.box(M.chrome, [-3.7, 1.9, s * .08], [.03, .3, .04]); k.box(M.tailL, [-3.72, 1.15, s * 1.0], [.03, .22, .16]); k.box(M.amber, [-3.72, 1.42, s * 1.0], [.03, .1, .16]); }
    k.box(M.grille, [-3.7, 2.55, .58], [.02, .12, .2]); k.box(M.grille, [-3.7, 2.55, -.58], [.02, .12, .2]);
    // wheels: single front, dual rear, with fenders, hubs, lug rings and mudflaps
    const wheel = (x, s, dual) => {
      const z = s * (dual ? .92 : 1.02);
      k.tyre(M.tyre, [x, .52, z], .52, .32); if (dual) k.tyre(M.tyre, [x, .52, z + s * .34], .52, .3);
      const zo = z + s * (dual ? .5 : .17); k.tyre(M.rim, [x, .52, zo], .3, .02); k.tyre(M.hub, [x, .52, zo + s * .01], .14, .03);
      for (let i = 0; i < 8; i++) { const a = i / 8 * tau; k.oval(M.chrome, [x + Math.cos(a) * .21, .52 + Math.sin(a) * .21, zo + s * .015], [.022, .022, .015]); }
    };
    for (const s of [-1, 1]) { wheel(2.75, s, false); wheel(-2.1, s, true); wheel(-3.0, s, true); k.box(D, [-2.55, 1.15, s * 1.18], [2.0, .08, .3]); k.box(D, [-3.62, .6, s * 1.05], [.04, .5, .4]); k.box(D, [2.0, .6, s * 1.08], [.04, .4, .3]); }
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

  // ---------------------------------------------------------------- the Manhattan Bridge, where Sam set the police helicopter down
  // Simplified at true size: 448 m main span, 221 m side spans, steel towers 102 m above the water, the deck truss about
  // 41 m up, four main cables, a 36 m roadway. Returns a frame helper along the deck (u metres from mid-span, w across).
  function manhattanBridge(S, k, D) {
    const ll = K.ll, A = ll(D, 40.71385, -73.99470), Bk = ll(D, 40.70138, -73.98674);   // Manhattan and Brooklyn anchorages
    const mid = [(A[0] + Bk[0]) / 2, (A[1] + Bk[1]) / 2], dx = Bk[0] - A[0], dz = Bk[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const ry = Math.atan2(ux, uz) - pi / 2;   // local +x along the bridge toward Brooklyn
    const at = (u, y, w) => [mid[0] + ux * u + uz * w, y, mid[1] + uz * u - ux * w];
    const deckY = 41, half = L / 2, tw = 224;
    k.push(frame(mid[0], 0, mid[1], ry));
    // deck: stiffening truss sides, upper roadway, lower deck, lattice
    k.box(M.roadway, [0, deckY, 0], [L, .5, 26]); k.box(M.deckSteel, [0, deckY - 6.5, 0], [L, .4, 30]);
    for (const w of [-15, 15, -5, 5]) { k.box(M.deckSteel, [0, deckY - .2, w], [L, .7, .5]); k.box(M.deckSteel, [0, deckY - 6.8, w], [L, .7, .5]); }
    for (let x = -half; x < half; x += 7.5) for (const w of [-15, 15]) { k.span(M.deckSteel, [x, deckY - 6.8, w], [x + 7.5, deckY - .2, w], .3); k.box(M.deckSteel, [x, deckY - 3.5, w], [.35, 6.6, .35]); }
    for (const w of [-13.4, 13.4]) k.box(M.rail, [0, deckY + .7, w], [L, .9, .15]);
    for (let x = -half; x < half; x += 9) k.box(M.rail, [x, deckY + .27, 0], [4, .02, .15]);
    // towers: two legs with the arched portal and cross braces, on granite piers
    for (const s of [-1, 1]) {
      const x = s * tw; k.box(M.concrete, [x, 4, 0], [22, 12, 44]);
      for (const w of [-16, 16]) { k.box(M.bridgeBlue, [x, 55, w], [6.5, 102, 7]); for (let y = 12; y < 104; y += 8) k.box(M.bridgeBlue, [x, y, w], [7.2, .5, 7.6]); }
      for (const y of [deckY + 14, 78, 98]) k.box(M.bridgeBlue, [x, y, 0], [5.5, 4, 26]);
      for (let i = 0; i < 9; i++) { const a = i / 8 * pi; k.box(M.bridgeBlue, [x, 88 + Math.sin(a) * 8, -13 * Math.cos(a)], [5, 1.6, 4.5], [Math.cos(a) * .9, 0, 0]); }
      k.box(M.bridgeBlue, [x, 104, 0], [7.5, 2.5, 40]);
    }
    for (const s of [-1, 1]) k.box(M.concrete, [s * half, 22, 0], [30, 44, 46]);
    k.pop();
    // main cables (catenary) and suspenders
    const cable = std('#8a979e', .4, .7), cables = [];
    for (const w of [-15, -12, 12, 15]) {
      const pts = [];
      for (let i = 0; i <= 80; i++) { const u = -half + i / 80 * L; let y;
        if (Math.abs(u) <= tw) y = 104 - (104 - deckY - 2) * (1 - (u / tw) ** 2);
        else { const f = (Math.abs(u) - tw) / (half - tw); y = 104 - (104 - deckY - 3) * f + 18 * f * (1 - f); }
        pts.push(v(at(u, y, w))); }
      cables.push(pts); const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, .55, 6), cable); S.add(m);
    }
    const susp = new T.InstancedMesh(new T.CylinderGeometry(.06, .06, 1, 4), cable, 4 * 110), dummy = new T.Object3D(); let n = 0;
    cables.forEach(pts => { const curve = new T.CatmullRomCurve3(pts); for (let i = 1; i < 110 && n < susp.count; i++) { const p = curve.getPoint(i / 110), h = p.y - deckY; if (h < 1.5) continue; dummy.position.set(p.x, deckY + h / 2, p.z); dummy.scale.set(1, h, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); susp.setMatrixAt(n++, dummy.matrix); } });
    susp.count = n; S.add(susp);
    return { at, ry, deckY };
  }

  // Bake posed figures into one mesh per material, so a crowd costs a few dozen draw calls instead of thousands.
  // CH figures stop animating once detached (their torso leaves the scene graph with the root).
  function bake(S, figs) {
    const groups = new Map(), mw = new T.Matrix4(), im = new T.Matrix4();
    const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    S.scene.updateMatrixWorld(true);
    const push = (mat, geo, m) => {
      const key = mat; if (!groups.has(key)) groups.set(key, []);
      const g = geo.index ? geo : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
      groups.get(key).push([g, m.clone()]);
    };
    for (const f of figs) if (f) f.traverse(o => {
      if (!o.isMesh || !o.geometry?.attributes?.position || Array.isArray(o.material) || !visible(o)) return;
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); push(o.material, o.geometry, mw.multiplyMatrices(o.matrixWorld, im)); }
      else push(o.material, o.geometry, o.matrixWorld);
    });
    const nm = new T.Matrix3(), p = new T.Vector3(), q = new T.Vector3();
    for (const [mat, list] of groups) {
      let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
      const uvs = !!mat.map && list.every(([g]) => g.attributes.uv), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = uvs ? new Float32Array(nv * 2) : null, idx = new Uint32Array(ni);
      let ov = 0, oi = 0;
      for (const [g, m] of list) {
        nm.getNormalMatrix(m); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
        for (let i = 0; i < P.count; i++) {
          p.fromBufferAttribute(P, i).applyMatrix4(m); pos.set([p.x, p.y, p.z], (ov + i) * 3);
          if (N) { q.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([q.x, q.y, q.z], (ov + i) * 3); }
          if (uv) uv.set([U.getX(i), U.getY(i)], (ov + i) * 2);
        }
        for (let i = 0; i < I.count; i++) idx[oi + i] = I.getX(i) + ov;
        ov += P.count; oi += I.count;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; S.scene.add(mesh);
    }
    for (const f of figs) if (f) f.parent?.remove(f);
  }

  // ---------------------------------------------------------------- planned camera loop (see ultron.js)
  function loop(S, beats) {
    const qs = new URLSearchParams(location.search), q = qs.get('beat'), pin = q == null ? null : +q;
    if (qs.get('cam')) { const c = qs.get('cam').split(',').map(Number); beats[5] = { p: c.slice(0, 3), t: c.slice(3, 6) }; }
    const ss = T.MathUtils.smoothstep, saved = { p: new T.Vector3(), q: new T.Quaternion() }, mine = new T.Vector3();
    const key = [[0, 0], [.08, 0], [.14, 1], [.26, 1], [.31, 2], [.42, 2], [.47, 3], [.57, 3], [.63, 4], [.75, 4], [.83, 0], [1, 0]];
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
  SC.grc.build = async function (S, D) {
    const before = new Set(); S.scene.traverse(o => before.add(o));
    const H = [0, 0];
    const B = await SC._h.baseA(S, D, 'night', { cut: [[H[0], H[1], 22]], shadow: 200, at: [25, 0, 30] });
    await SC._h.pause();
    // The site's data puts the GRC where the Winter Garden stands at Brookfield Place; it faces west-north-west
    // across the road (North End Avenue's extension) to the waterfront plaza and the North Cove.
    const ryH = -1.805;
    await SC._h.pause();
    // the pit: the open ground beside West Street south of the HQ, its long side on the avenue
    const C = [44, 64], ryP = -1.471;
    digPit(S, before, C, ryP, 36, 28);
    const R = rng(24), k = kit(S.scene);
    headquarters(k, H, ryH);
    const { lights, at: atH, free } = plaza(S, k, H, ryH, R, B.ix);
    const P0 = pit(S, k, C, ryP, R);

    await SC._h.pause();
    // pit-local helper
    const cP = Math.cos(ryP), sP = Math.sin(ryP);
    const pw = (x, y, z) => [C[0] + x * cP + z * sP, y, C[1] - x * sP + z * cP];
    const pr = a => ryP + a;
    await SC._h.pause();
    // The truck Karli drove off the edge: nose down over the north wall, rear wheels still on the street.
    const tipA = .86, edge = -P0.Lz / 2;
    const T1 = new T.Matrix4().compose(v(pw(-1, 0, edge)), new T.Quaternion().setFromEuler(new T.Euler(0, pr(-pi / 2), 0, 'YXZ')), v(1, 1, 1))
      .multiply(new T.Matrix4().makeRotationZ(-tipA)).multiply(new T.Matrix4().makeTranslation(1.6, 0, 0));
    armouredTruck(k, T1);
    const bumper = v(5.4, .9, 0).applyMatrix4(T1).toArray();
    await SC._h.pause();
    // The second truck, set alight on the street, doors open, hostages out.
    const T2 = new T.Matrix4().compose(v(pw(-15, 0, edge - 13)), new T.Quaternion().setFromEuler(new T.Euler(0, pr(.35), 0)), v(1, 1, 1));
    armouredTruck(k, T2);
    const fireAt = v(-1, 2, 0).applyMatrix4(T2).toArray();
    k.drum(M.scorch, [fireAt[0], .03, fireAt[2]], [4.5, .02, 3.5]);
    await SC._h.pause();
    // police cars that followed, the Flag Smashers' roadblock car slewed across the lane
    lights.push(...policeCar(k, ...(p => [p[0], p[2]])(pw(-30, 0, edge - 6)), pr(.2)));
    lights.push(...policeCar(k, ...(p => [p[0], p[2]])(pw(12, 0, edge - 15)), pr(-2.3)));
    await SC._h.pause();
    // helicopters: the hostage helicopter away over the rooftops toward the East River, NYPD following
    const h1 = frame(...pw(80, 150, -120), pr(-.6), 0, .12); heli(k, h1, false); rotorDisc(S, v(0, 1.75, 0).applyMatrix4(h1).toArray(), 6.5);
    await SC._h.pause();
    // The NYPD helicopter Sam guided down onto the Manhattan Bridge roadway, rotor stopped, traffic halted around it.
    const MB = manhattanBridge(S, k, D), hb = MB.at(-140, MB.deckY + 2.2, -3);
    const h2 = frame(hb[0], hb[1], hb[2], MB.ry + .5, 0, .04); heli(k, h2, true);
    k.push(h2); for (let i = 0; i < 4; i++) k.box(M.rotor, [0, 1.75, 0], [12.5, .07, .35], [0, i * pi / 4, 0]); for (const s of [-1, 1]) k.box(M.rotor, [-1, -1.3 + .05, s * 1], [3.2, .06, .12]); k.pop();
    const CARC = ['#2b2d31', '#8a8d91', '#e7e7e4', '#5a1f22', '#1f2c45', '#4b4f52'].map(c => std(c, .35, .5)), bridgeCars = [];
    for (let i = 0; i < 9; i++) { const u = -175 + i * 9.5 + (i % 3) * 2, w = [-9, -3, 3, 9][i % 4]; if (Math.abs(u + 140) < 12 && Math.abs(w + 3) < 6) continue; bridgeCars.push([u, w]); }
    bridgeCars.forEach(([u, w], i) => { const c = MB.at(u, MB.deckY + .25, w); if (i % 3 === 0) lights.push(...policeCar(k, c[0], c[2], MB.ry + (i % 2 ? 0 : pi) + (i % 5 - 2) * .05)); else { k.push(frame(c[0], c[1], c[2], MB.ry + (i % 2 ? 0 : pi))); k.box(CARC[i % CARC.length], [0, .75, 0], [4.5, .8, 1.85]); k.box(CARC[i % CARC.length], [-.3, 1.3, 0], [2.5, .5, 1.72]); k.box(M.winGlass, [-.3, 1.35, 0], [2.4, .55, 1.7]); for (const a of [-1.45, 1.45]) for (const b of [-.85, .85]) k.tyre(M.tyre, [a, .34, b], .34, .22); k.pop(); } });
    lights.forEach(l => { if (l.length === 4 && l[1] < 3 && Math.hypot(l[0] - hb[0], l[2] - hb[2]) < 60) l[1] += MB.deckY + .25; });
    await SC._h.pause();
    // Redwing, hovering by Sam
    const rw = pw(-4, -1.5, edge + 2.5); k.push(frame(...rw, pr(.8))); k.box(M.redwing, [0, 0, 0], [.5, .1, .25]); for (const s of [-1, 1]) { k.box(M.redwing, [0, 0, s * .32], [.25, .03, .5], [0, .3 * s, 0]); k.box(M.redwingR, [-.2, .02, s * .5], [.12, .04, .12]); } k.pop();
    k.finish(true);

    await SC._h.pause();
    // fire and smoke from the burning truck; the fire's halo sprite is cut back so it reads at street level
    const n0 = S.scene.children.length;
    K.fire(S, fireAt[0], 1.2, fireAt[2], .6, { smokeCol: '#2a2725' });
    S.scene.children.slice(n0).forEach(o => { if (o.isSprite) o.scale.multiplyScalar(.38); if (o.isPointLight) o.distance *= .6; });
    const pl = new T.PointLight('#ff8a3a', 1.6, 22, 1.6); pl.position.set(fireAt[0], 4, fireAt[2]); S.add(pl);
    await SC._h.pause();
    // street lamps round the HQ and the pit
    streetlightsAuto(S, B, 25, 30, 190, R);
    await SC._h.pause();
    // the pit's work lights: two masts on the street edge throwing light down the walls
    // and a third on the far side lighting the truck and Sam against the north wall
    for (const [x, z, ax, ay, az, I] of [[-15, edge - 1.2, -4.5, -P0.Dp, 4, 3], [15, edge - 1.2, 4.5, -P0.Dp, 4, 3], [4, -edge + 1.2, -1, -1.5, edge + 3, 5]]) {
      const m = pw(x, 0, z), hd = pw(x, 9.2, z + (z < 0 ? .5 : -.5)), aim = pw(ax, ay, az);
      const g = new T.Group(); S.add(g);
      const mast = new T.Mesh(new T.CylinderGeometry(.09, .12, 9.2, 8), M.scaffold); mast.position.set(m[0], 4.6, m[2]); g.add(mast);
      for (const d of [-.5, .5]) { const lamp = new T.Mesh(new T.BoxGeometry(.6, .45, .2), M.workLamp); lamp.position.set(hd[0] + d * Math.cos(ryP), hd[1], hd[2] - d * Math.sin(ryP)); lamp.lookAt(...aim); g.add(lamp); }
      const sp = new T.SpotLight('#fff1d8', I, 60, I > 3 ? .45 : .7, .5, 1.4); sp.position.set(...hd); sp.target.position.set(...aim); S.add(sp); S.add(sp.target);
    }
    blooms(S.scene, [pw(-15.5, 9.2, edge - .7), pw(-14.5, 9.2, edge - .7), pw(14.5, 9.2, edge - .7), pw(15.5, 9.2, edge - .7), pw(3.5, 9.2, -edge + .7), pw(4.5, 9.2, -edge + .7)], '#fff4dc', 2.2, .8);
    await SC._h.pause();
    // the hostage helicopter's searchlight sweeping the rooftops
    {
      const src = v(1.8, -1.2, 0).applyMatrix4(h1), aim = v(...pw(30, 0, -60));
      const sl = new T.SpotLight('#e8efff', 6, 260, .09, .4, 1.2); sl.position.copy(src); sl.target.position.copy(aim); S.add(sl); S.add(sl.target);
      const len = src.distanceTo(aim), cone = new T.Mesh(new T.ConeGeometry(len * .09, len, 20, 1, true), M.beam);
      cone.position.copy(src).lerp(aim, .5); cone.quaternion.setFromUnitVectors(v(0, -1, 0), aim.clone().sub(src).normalize()); S.add(cone);
      blooms(S.scene, [src.toArray()], '#ffffff', 3, 1);
    }
    await SC._h.pause();
    // police light bars
    const red = [], blue = []; lights.forEach(([x, y, z, c]) => (c ? blue : red).push([x, y, z]));
    const rb = blooms(S.scene, red, '#ff2a2a', 1.6, .9), bb = blooms(S.scene, blue, '#3060ff', 1.6, .9);
    S.up(t => { const on = Math.sin(t * 9) > 0; rb.material.opacity = on ? .95 : .15; bb.material.opacity = on ? .15 : .95; });

    await SC._h.pause();
    // --- the cast. Everyone but Sam is baked into merged meshes after the first frames (see bake()).
    const crowd = [], add = f => (crowd.push(f), f);
    await SC._h.pause();
    // Sam under the truck's nose, wings out, driving it back up over the edge.
    const sp = pw(-1, 0, edge + 4.9), samY = bumper[1] - 1.55;
    sam(S, sp[0], samY, sp[2], pr(pi), { pose: 'hover' }, f => { const a = f.rig.arms; a[0].reach(-.24, 1.02, .2, -1, 0, 0); a[1].reach(.24, 1.04, .2, 1, 0, 0); f.rig.trunk.rotation.x = -.18; });
    blooms(S.scene, [pw(-1.3, samY - .25, edge + 5.3), pw(-.7, samY - .25, edge + 5.3)], '#cfe6ff', 1.2, .6);
    await SC._h.pause();
    // Bucky, knocked down in the pit with Walker, getting up; short hair, dark jacket, the black-and-gold arm.
    add(person(S, 'civilian', ...(p => [p[0], -P0.Dp, p[2]])(pw(4, 0, -6)), pr(-2.4), { pose: 'fight', outfit: 'tailored' }, { '#323541': '#1c2027', '#161922': '#22262c', '#513227': '#231a15', ...Object.fromEntries(SKINS.map(s => [s, '#e2ad88'])) }, f => {
      const kk = kit(f.rig.hands[1]); kk.oval(std('#141518', .3, .8), [0, -.02, .02], [.052, .066, .044]); kk.box(std('#c9a24a', .3, .9), [0, .012, .02], [.108, .012, .09]); kk.box(std('#c9a24a', .3, .9), [0, -.03, .02], [.106, .01, .088]); kk.finish(false);
    }));
    await SC._h.pause();
    // John Walker, homemade shield up, under a pile of Flag Smashers.
    add(person(S, 'cap', ...(p => [p[0], -P0.Dp, p[2]])(pw(-6, 0, -3.5)), pr(2.6), { pose: 'fight' }, { '#245ca8': '#1a2236', '#c21c28': '#6e2228', '#a72435': '#6e2228', '#b51c30': '#7a2228', '#eee9dc': '#b4b1aa', '#182c49': '#141b2a', '#acbdc9': '#8f9498' }));
    await SC._h.pause();
    // Flag Smashers: black hoods with the red handprint across the face (CH heads span about +-.14 x .17 m),
    // in their own mixed, makeshift dark clothes: work jackets, hoodies, cargo trousers, jeans.
    const hand = new T.Shape(); hand.moveTo(-.036, -.05); hand.lineTo(.036, -.05); hand.lineTo(.04, .005);
    for (const [x, h] of [[.03, .052], [.011, .062], [-.009, .06], [-.028, .048]]) { hand.lineTo(x + .008, .005); hand.lineTo(x + .008, h); hand.lineTo(x - .008, h); hand.lineTo(x - .008, .008); }
    hand.lineTo(-.04, .0); hand.lineTo(-.062, .018); hand.lineTo(-.068, .008); hand.lineTo(-.042, -.03); hand.lineTo(-.036, -.05);
    const handGeo = new T.ExtrudeGeometry(hand, { depth: .006, bevelEnabled: false }), hood = new T.SphereGeometry(1, 16, 12);
    const hoodM = std('#101113', .75, 0), handM = std('#b3171c', .6, 0);
    const mask = f => { const h = f.rig.head, m = new T.Mesh(hood, hoodM); m.scale.set(.146, .186, .176); m.position.set(0, .012, 0); m.castShadow = true; h.add(m); const p = new T.Mesh(handGeo, handM); p.position.set(0, .01, .17); p.rotation.x = -.12; p.scale.setScalar(1.25); h.add(p); };
    const TOPS = ['#2f3a2c', '#3b2f27', '#24272d', '#4a3a2a', '#2c3442', '#3d3d3a', '#472a2a', '#30302c'], LEGS = ['#1c1d20', '#2a3140', '#3a3529', '#26282b', '#2f2a24'];
    const fsMap = i => Object.fromEntries([...ANY.map(c => [c, TOPS[i % TOPS.length]]), ['#161922', LEGS[(i * 3) % LEGS.length]]]);
    [[-4, 0, -1.5, 1.8, 'punch'], [-7.5, 0, -6, .6, 'fight'], [-3.2, 0, -5.4, -.4, 'fall'], [5.5, 0, -8.5, 2.4, 'fight'], [7.5, 0, -4, -1.2, 'run'], [-9.5, 0, -2, 2.2, 'crouch']].forEach(([x, , z, r, pose], i) => {
      const p = pw(x, 0, z); add(person(S, 'civilian', p[0], -P0.Dp, p[2], pr(r), { pose, phase: i * .7 }, fsMap(i), mask));
    });
    [[-12, edge - 16, 'run', .8], [-18, edge - 9, 'fight', 2.2]].forEach(([x, z, pose, r], i) => { const p = pw(x, 0, z); add(person(S, 'civilian', p[0], 0, p[2], pr(r), { pose, phase: i }, fsMap(i + 6), mask)); });
    await SC._h.pause();
    // Batroc, back for the escape: shaved head, black tactical jacket over a plate carrier, mid-kick at the police line.
    { const p = pw(-24, 0, edge - 11); add(person(S, 'civilian', p[0], 0, p[2], pr(1.3), { pose: 'punch', outfit: 'tailored', phase: .4 }, { '#323541': '#1d1f22', '#161922': '#202226', '#513227': '#c58c66', ...Object.fromEntries(SKINS.map(s => [s, '#c58c66'])) }, f => {
      const kk = kit(f.rig.trunk); kk.box(std('#2d3128', .8, .1), [0, .42, .02], [.36, .3, .3]); for (const x of [-.1, 0, .1]) kk.box(std('#23261f', .8, .1), [x, .36, .17], [.08, .1, .04]); kk.finish(false);
      const hk = kit(f.rig.head); hk.oval(std('#3a2a20', .9, 0), [0, -.1, .105], [.06, .04, .04]); hk.finish(false);
    })); if (!K.still) S.label('Batroc', p[0], 3, p[2]); }
    await SC._h.pause();
    // the freed GRC delegates: light suits, white shirts, out of the burning truck and running
    const SUITS = ['#666a71', '#857a66', '#4e5a67', '#75695f'];
    [[-20, edge - 15, 1.9], [-21.5, edge - 13.5, 1.6], [-22, edge - 16.5, 2.3], [-19, edge - 17.8, 2]].forEach(([x, z, r], i) => { const p = pw(x, 0, z); add(person(S, 'civilian', p[0], 0, p[2], pr(r), { pose: i % 2 ? 'run' : 'crouch', outfit: 'tailored', phase: i }, { '#323541': SUITS[i], '#161922': SUITS[i] })); });
    await SC._h.pause();
    // NYPD: navy uniforms and peaked caps
    const cop = { '#645e48': '#1b2741', '#161922': '#1b2233', '#be6e1f': '#2b3346' }, capGeo = new T.CylinderGeometry(.135, .12, .07, 14), capM = std('#141a2a', .6, .1), peakM = std('#0b0d12', .3, .2), badgeM = std('#d0b56a', .3, .9);
    const nypd = f => { const h = f.rig.head, c = new T.Mesh(capGeo, capM); c.position.set(0, .16, -.005); h.add(c); const pk = new T.Mesh(new T.BoxGeometry(.2, .012, .08), peakM); pk.position.set(0, .13, .13); pk.rotation.x = .25; h.add(pk); const b = new T.Mesh(new T.BoxGeometry(.03, .035, .01), badgeM); b.position.set(0, .17, .135); h.add(b); };
    [[-28, edge - 9, .3, 'crouch'], [-32, edge - 4, .1, 'fight'], [10, edge - 18, -2.2, 'crouch'], [14, edge - 12.5, -2.5, 'fight'], [-27, edge - 13.5, -1.9, 'fight']].forEach(([x, z, r, pose]) => { const p = pw(x, 0, z); add(person(S, 'civilian', p[0], 0, p[2], pr(r), { pose, outfit: 'uniform' }, cop, nypd)); });
    for (let i = 0; i < 10; i++) { const p = pw(-38 - R() * 10, 0, edge - 22 - R() * 9); if (!free(p[0], p[2], 1)) continue; add(person(S, 'civilian', p[0], 0, p[2], pr(1.1 + (R() - .5) * .8), { pose: i % 3 ? 'watch' : 'gesture', phase: R() * 3 })); }
    await SC._h.pause();
    // at the HQ: cops on the barricade line, press and onlookers held back across the road toward the lawn
    for (let i = 0; i < 8; i++) { const [x, z] = atH(27.6, -18 + i * 5); if (free(x, z, .5)) add(person(S, 'civilian', x, 0, z, ryH, { pose: 'stand', outfit: 'uniform' }, cop, nypd)); }
    for (let i = 0, n = 0; i < 40 && n < 16; i++) { const [x, z] = atH(42 + R() * 10, -46 + R() * 34); if (!free(x, z, 1)) continue; n++; add(person(S, 'civilian', x, 0, z, ryH + pi + (R() - .5) * .6, { pose: R() < .4 ? 'watch' : 'stand', phase: R() * 3, outfit: R() < .3 ? 'casual' : '' })); }
    for (let i = 0; i < 4; i++) { const [x, z] = atH(41, -28 + i * 2.2); if (free(x, z, 1)) add(person(S, 'civilian', x, 0, z, ryH + pi, { pose: 'gesture', outfit: 'casual' })); }
    await SC._h.pause();
    // on the bridge: the two pilots out of the helicopter, officers, drivers out of their cars
    [[-132, -8, 'gesture', .3], [-134, -5.5, 'stand', 2.6], [-128, 2, 'watch', -1.2], [-150, 4, 'stand', 1.4], [-120, -9, 'watch', 2], [-158, -6, 'gesture', .8]].forEach(([u, w, pose, r], i) => { const c = MB.at(u, MB.deckY + .25, w); add(person(S, 'civilian', c[0], c[1], c[2], MB.ry + r, { pose, phase: i, outfit: i < 2 ? 'crew' : i < 4 ? 'uniform' : '' }, i < 4 ? cop : null, i >= 2 && i < 4 ? nypd : null)); });
    if (K.still && window.STK) {
      // The still: seen from down in the pit as Sam takes the truck's weight. Up on the street the fence is down
      // and the police and a few of the freed delegates are at the broken edge, looking over.
      const sk = STK.kit(S, { seed: 2024 }), rnd = sk.rnd;
      [[-5.4, .5, 'watch', 'cop'], [-4.2, .7, 'gesture', 'cop'], [-3.1, .45, 'crouch', ''], [1.6, .5, 'gesture', 'cop'], [2.7, .8, 'watch', ''], [3.8, .5, 'watch', 'cop'], [5.2, .9, 'gesture', '']].forEach(([x, back, pose, role], i) => {
        const q = pw(x, 0, edge - back); add(sk.person(q[0], q[2], pr((i % 3 - 1) * .25), { pose, role, outfit: role ? undefined : 'tailored', phase: i }));
      });
      sk.push(C[0], 0, C[1], ryP);
      // the edge the truck went over: kerb broken away, fence boards and posts going down with it, the wall scraped
      for (let i = 0; i < 9; i++) { sk.push(-4.5 + i * .95 + rnd(-.3, .3), -1 - rnd(7), edge + .6 + rnd(2.6), rnd(6), 1, rnd(-1.2, 1.2), rnd(-1.2, 1.2)); i % 3 ? sk.box('paint', '#2f5f9a', 0, 0, 0, rnd(.5, 1.3), .04, rnd(.3, .7)) : sk.rock('matte', '#7d7a74', 0, 0, 0, rnd(.25, .6), rnd(.2, .4), rnd(.25, .5)); sk.pop(); }
      for (let i = 0; i < 14; i++) sk.rock('matte', sk.pick(['#7d7a74', '#5f5c57', '#8f8a80']), -3.4 + rnd(5), -rnd(.5), edge + rnd(.1, .5), rnd(.2, .7), rnd(.15, .4), rnd(.2, .5), rnd(6));
      // what has already hit the floor under it
      sk.push(0, -P0.Dp, 0); sk.rubble(-1, edge + 2.6, 3.2, 46, ['#7d7a74', '#5f5c57', '#8f8a80', '#6d5a48'], { dust: false, heap: .25, big: .5 });
      for (let i = 0; i < 7; i++) sk.box('paint', '#2f5f9a', -4 + rnd(6), .05 + i * .02, edge + 1 + rnd(4), rnd(.8, 2.2), .04, rnd(.5, 1.1), rnd(6), rnd(-.1, .1), rnd(-.1, .1));
      sk.shards(-1, edge + 3, 3.5, 60); sk.pop();
      sk.pop();
      const d0 = pw(-1, 0, edge + 1.2); sk.dust(d0[0], d0[2], 3, 10, { y: -5, h: 4.5, size: 2.4, shade: .5, alpha: .13 });
      const d1 = pw(-1, 0, edge + 2.5); sk.dust(d1[0], d1[2], 3.5, 8, { y: -P0.Dp + .4, h: 1.5, size: 3, shade: .5, alpha: .14 });
      sk.finish('GRC pit, still');
    }
    { let fr = 0; S.up(() => { if (++fr === 3) bake(S, crowd); }); }

    S.label('Global Repatriation Council', H[0], 128, H[1]);
    S.label('Sam Wilson, first flight as Captain America', ...pw(-1.3, K.still ? samY - 1.3 : 6, edge + (K.still ? 5 : 1)));
    S.label('Construction pit', ...pw(0, 2, 8));
    S.label('Hostage helicopter', ...v(0, 6, 0).applyMatrix4(h1).toArray());
    S.label('NYPD helicopter set down on the Manhattan Bridge', hb[0], hb[1] + 9, hb[2]);
    S.label('Bucky and John Walker', ...pw(-1, -P0.Dp + 3.5, -5));

    const mid = mix([H[0], 0, H[1]], [C[0], 0, C[1]], .5);
    const hq = (a, b, y) => (([x, z]) => [x, y, z])(atH(a, b));
    const beats = [
      { p: [170, 240, -120], t: [18, 4, 35] },
      { p: pw(-12, 7, 11), t: pw(-1, -2.5, edge + 4) },
      { p: pw(14, -6.5, 8), t: pw(-2.5, -1.2, edge + .5) },
      { p: hq(58, -40, 12), t: hq(14, 0, 16) },
      { p: MB.at(-95, MB.deckY + 16, 30), t: MB.at(-140, MB.deckY + 2, -3) },
    ];
    S.frameAt = pw;
    if (K.still) {
      S.still = 2; S.near = .3; S.swing = 0;
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? cam(pw(8.5, -10, 1.5), pw(-1, -2.6, -11), 64) : cam(pw(5.6, -9.3, -2.6), pw(-1, -2.9, -10.5), 50);
      S.maxPolar = pi * .8; S.camFloor = -P0.Dp + .8; S.solid = () => -P0.Dp;
      S.orbit = { az: [-.45, .3], dist: [.7, 1.25], polar: [1.75, 2.35] };
      return;
    }
    S.cam = cam(beats[0].p, beats[0].t, 42); S.camPlanned = true; S.swing = .5; S.near = .3;
    loop(S, beats);
  };
})();
