// 616 NYC • West 125th Street, Harlem, 2008. The Incredible Hulk, the Battle of Harlem:
// at night, in front of the Apollo Theater, the Hulk (9 ft) has torn an NYPD car in half and wears the halves
// as fists against the Abomination (11 ft). Burning cabs and squad cars, an overturned MTA bus on fire,
// the crater where Banner fell from General Ross's helicopter, the Army's Black Hawk circling with its searchlight,
// soldiers and Humvees holding both ends of the block. Hotel Theresa on the corner of Adam Clayton Powell Jr. Blvd.
// Metres; x east, z south. Avenue frame: e along 125th Street (east), u uptown (north).
(() => {
  'use strict';
  if (!window.SC || !SC.harlem) return;
  const { T, std, rng, cv, tex, C } = K;
  const PI = Math.PI;
  const kit = SC._kit616;

  SC.harlem.data = 'harlem';
  SC.harlem.build = function (S, D) {
    if (!kit) return;   // scenes/times.js supplies the shared workshop and figure tools
    const { workshop, vehicle, recolor, legs, bake, crowd, POSE, at2, toEU, head } = kit;
    S.camPlanned = true;
    const R = rng(808);
    const P = SC._h.P;
    // Night (the 125th Street fight was shot over four nights): sodium-orange street glow under a dark sky.
    P.harlem2008 = {
      sky: { top: '#04060c', mid: '#241f26', bot: '#120e10', stars: .4, sun: [.3, .4, -.6], sunCol: '#2a2430', fog: '#1d1716', near: 240, far: 2100 },
      li: { sky: '#5b5c7c', ground: '#2a1a0e', hemi: .5, sunCol: '#a8b6ff', sun: .42, dir: [.35, .7, -.45] }, lit: 1.7, exp: 1.05,
    };
    // 125th Street: the roadway centre runs at u = -31 in this frame; the Apollo's front is the north building line.
    const UC = -31, EAST = K.GRID + PI / 2, WEST = K.GRID - PI / 2, NORTH = K.GRID + PI, SOUTH = K.GRID;
    const FE = 26;                     // the fight, just east of the Apollo marquee
    const F = at2(FE, UC), CR = at2(64, UC + 2);   // fight centre, Banner's crater
    S.streetCut = [[F[0], F[1], 16], [CR[0], CR[1], 10]];
    // The Apollo's own lot is rebuilt below (front, auditorium and the neighbour), so leave it out of the survey city.
    const apAt = at2(10, 15), apHit = (x, z, h) => Math.abs(h - 20.9) < 1 && Math.hypot(x - apAt[0], z - apAt[1]) < 24;
    const B = SC._h.base(S, D, 'harlem2008', { shadow: 220, at: [F[0], 0, F[1]], filter: (x, z, h) => !apHit(x, z, h) });
    const ix = B.ix;

    const A = workshop(S, true), Far = workshop(S, false);
    const M = A.M;

    // ---------------------------------------------------------------- the Apollo Theater, 253 W 125th St
    // Three-storey front of white glazed terracotta over a glass ground floor: four bays between fluted pilasters,
    // dentil cornice; the marquee across the front; the vertical blade sign near the west end.
    const apU = -15.2, apE0 = -5.5, apE1 = 9.5;
    const apC = (apE0 + apE1) / 2, apW = apE1 - apE0;
    const AP = workshop(S, true);
    const ap = at2(apC, apU);
    const lettersTex = (lines, o = {}) => tex(cv(o.w || 1024, o.h || 256, g => {
      const W = o.w || 1024, H = o.h || 256;
      g.fillStyle = o.bg || '#f7f1dd'; g.fillRect(0, 0, W, H);
      if (o.bulbs) { g.fillStyle = '#ffd36a'; for (let x = 10; x < W; x += 22) { g.beginPath(); g.arc(x, 9, 5, 0, 7); g.fill(); g.beginPath(); g.arc(x, H - 9, 5, 0, 7); g.fill(); } }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach(([t, y, size, col, font]) => { g.fillStyle = col || '#111'; g.font = `${font || 800} ${size}px Arial, sans-serif`; g.fillText(t, W / 2, H * y, W * .94); });
    }));
    AP.at(ap[0], 0, ap[1], SOUTH, () => {   // local +z faces south onto 125th Street; local x runs west -> east reversed
      const terra = '#ece6d6', tr = M.matte, w = apW + .2;
      AP.box(terra, 0, 9.6, .25, w, 9.2, .5, tr);                       // floors 2-3
      AP.box('#d9d2bf', 0, 14.55, .45, w + .5, .5, .9, tr);             // cornice
      for (let i = 0; i < 36; i++) AP.box('#e9e3d2', -w / 2 + .2 + i * (w - .4) / 35, 14.18, .62, .16, .2, .24, tr);   // dentils
      AP.box(terra, 0, 15.6, .25, w, 1.6, .5, tr);                       // parapet
      for (let i = 0; i <= 4; i++) {                                     // fluted pilasters
        const x = -w / 2 + .35 + i * (w - .7) / 4;
        AP.box('#f3eee1', x, 9.6, .6, .7, 9, .3, tr);
        for (const d of [-.2, 0, .2]) AP.box('#cfc8b4', x + d, 9.6, .76, .05, 8.6, .04, tr);
        AP.box('#e2dbc8', x, 14.0, .66, .9, .5, .42, tr);               // capital
      }
      for (let i = 0; i < 4; i++) {                                      // paired windows per bay, two floors
        const x = -w / 2 + .35 + (i + .5) * (w - .7) / 4;
        for (const y of [7.4, 11.4]) {
          AP.box('#1c1a17', x, y, .5, 2.5, 2.4, .06, M.glass);
          AP.box(i % 2 ? '#a67b45' : '#d9a560', x, y, .535, 2.3, 2.2, .02, M.lit);   // lit rooms behind
          AP.box('#d8d1be', x, y - 1.3, .6, 2.8, .18, .3, tr);           // sill
          AP.box('#ece6d6', x, y, .54, .12, 2.4, .08, tr);              // mullion
        }
      }
      // ground floor: glass storefront and doors, the steel half-round box office at the west end
      AP.box('#2a2622', 0, 2.4, .1, w, 4.8, .2, tr);
      AP.box('#f0c77a', -1.2, 1.7, .22, w - 4.2, 3.0, .04, M.lit);
      for (let i = 0; i < 6; i++) AP.box('#16181a', -1.2 - (w - 4.2) / 2 + i * (w - 4.2) / 5, 1.7, .26, .12, 3.1, .08, M.metal);
      AP.cyl('#b8bcc0', -w / 2 + 1.6, 1.3, 1.1, 1.05, 2.6, M.metal);       // box office drum at the west end (local +x is east)
      AP.box('#fbe7a8', -w / 2 + 1.6, 1.4, 2.1, .9, .7, .1, M.lit);
      AP.cyl('#9aa0a6', -w / 2 + 1.6, 2.7, 1.1, 1.15, .2, M.metal);
      // marquee: projecting box with chaser bulbs top and bottom
      const mw = w * .78;
      AP.box('#1a1714', 0, 5.75, 1.75, mw, 2.1, 3.3, M.matte);
      AP.box('#ffd36a', 0, 4.68, 1.75, mw - .2, .06, 3.1, M.lit);
      for (let i = 0; i < 26; i++) for (const y of [4.82, 6.72]) AP.ball(i % 2 ? '#ffe9a8' : '#ffb347', -mw / 2 + .2 + i * (mw - .4) / 25, y, 3.43, .07, .07, .07, M.lit);
      for (const sx of [-1, 1]) AP.rod('#24211d', [sx * (mw / 2 - .4), 6.8, 3.3], [sx * (mw / 2 - .8), 11.6, .3], .03);
      // the building behind: front block, the taller auditorium, and the four-storey neighbour to the east
      AP.box('#8a7f72', 0, 8.1, -4, w, 16.2, 8, tr);
      AP.box('#5d4a3e', 3, 10.45, -32, 27, 20.9, 50, tr);
      AP.box('#6e3a2c', w / 2 + 8.8, 7.2, -4.5, 17.2, 14.4, 9, tr);
      AP.box('#3b2b24', w / 2 + 8.8, 14.6, -4.3, 17.6, .4, 9.6, tr);
      for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) AP.box((f * 6 + i) % 3 ? '#f2c27c' : '#1e1d1c', w / 2 + 1.6 + i * 2.85, 6.2 + f * 3, .02, 1.3, 1.8, .05, M.lit);
      AP.box('#c9a15a', w / 2 + 8.8, 1.7, .02, 15, 3, .05, M.lit);
      AP.box('#2a2622', w / 2 + 8.8, 3.6, .2, 17, .5, .4, tr);
      // blade sign near the west end: red with yellow letters, standing from the marquee to the parapet
      AP.box('#b3171d', -w / 2 + 2.6, 11.2, 1.35, .45, 8.2, 2.1, M.paint);
      AP.box('#ffcc33', -w / 2 + 2.6, 11.2, 2.42, .5, 8.4, .06, M.lit);
      AP.box('#ffcc33', -w / 2 + 2.6, 15.45, 1.35, .5, .14, 2.2, M.lit);
    });
    AP.finish('Apollo Theater');
    {   // lettering: marquee front and ends, the blade sign's two faces
      const mw = (apW + .2) * .78, put = (map, w, h, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; S.add(m); return m; };
      const fz = apU - 3.42, front = at2(apC, fz);
      put(lettersTex([['APOLLO', .3, 92, '#c8102e', 900], ['AMATEUR NIGHT  •  WEDNESDAYS', .62, 54, '#111'], ['TICKETS AT BOX OFFICE', .85, 34, '#333']], { bulbs: 1 }), mw - .3, 1.75, front[0], 5.75, front[1], SOUTH);
      const endT = lettersTex([['APOLLO', .5, 120, '#c8102e', 900]], { w: 512, h: 256, bulbs: 1 });
      for (const s of [-1, 1]) { const q = at2(apC + s * (mw / 2 + .02), apU - 1.75); put(endT, 3.1, 1.75, q[0], 5.75, q[1], s < 0 ? WEST : EAST); }
      const blade = tex(cv(128, 1024, g => { g.fillStyle = '#b3171d'; g.fillRect(0, 0, 128, 1024); g.fillStyle = '#ffd23a'; g.font = '900 130px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'APOLLO'.split('').forEach((c, i) => g.fillText(c, 64, 100 + i * 165)); }));
      const bx = apE1 - .1 - 2.6 + .1;   // mirrors the box-office side (west end)
      for (const s of [-1, 1]) { const q = at2(apE0 + 2.6 - .1, apU - 1.35); const off = at2(s * .24, 0); put(blade, 2.0, 7.9, q[0] + off[0], 11.2, q[1] + off[1], s < 0 ? WEST : EAST); }
      void bx;
    }
    S.label('Apollo Theater', ap[0], 18, ap[1]);

    // ---------------------------------------------------------------- Hotel Theresa, 125th St & Adam Clayton Powell Jr. Blvd
    // Thirteen storeys of white terracotta (1913) on the south-west corner; the "HOTEL THERESA" sign at the top.
    const thLot = ix.inside(...at2(150, -76)) || ix.near(...at2(150, -76));
    if (thLot) {
      const eu = thLot.ring.map(p => toEU(p[0], p[1])), e0 = Math.min(...eu.map(q => q[0])), e1 = Math.max(...eu.map(q => q[0])), u1 = Math.max(...eu.map(q => q[1])), u0 = Math.min(...eu.map(q => q[1]));
      const H = thLot.h, wall = (w, rows, cols) => tex(cv(512, 1024, g => {
        g.fillStyle = '#d9d3c4'; g.fillRect(0, 0, 512, 1024);
        const ch = 1024 / rows, cw = 512 / cols, wr = rng(cols * 31 + rows);
        for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) { g.fillStyle = wr() < .4 ? '#f0c27a' : '#1d2026'; g.fillRect(c * cw + cw * .22, r * ch + ch * .2, cw * .56, ch * .55); }
        g.fillStyle = '#bdb6a5'; g.fillRect(0, 0, 512, ch * .7); for (let c = 0; c < cols; c++) g.fillRect(c * cw + cw * .9, 0, cw * .1, 1024);
      }));
      const mk = (w, h, map, cx, cz, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), std('#fff', .8, 0, { map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .35 })); m.position.set(cx, h / 2, cz); m.rotation.y = ry; S.add(m); };
      const nW = e1 - e0, eW = u1 - u0, n = at2((e0 + e1) / 2, u1 + .25), ea = at2(e1 + .25, (u0 + u1) / 2);
      mk(nW, H, wall(nW, 13, Math.round(nW / 2.6)), n[0], n[1], NORTH + PI);
      mk(eW, H, wall(eW, 13, Math.round(eW / 2.6)), ea[0], ea[1], EAST);
      const sg = lettersTex([['HOTEL THERESA', .5, 150, '#f4efe2', 900]], { bg: '#26221e', w: 1024, h: 192 });
      const sgm = new T.Mesh(new T.PlaneGeometry(Math.min(16, nW * .9), 2.8), new T.MeshBasicMaterial({ map: sg, toneMapped: false }));
      const q = at2((e0 + e1) / 2, u1 + .4); sgm.position.set(q[0], H + 1.6, q[1]); sgm.rotation.y = NORTH + PI; S.add(sgm);
      Far.at(q[0], H, q[1], NORTH, () => { Far.box('#1d1d1d', -6, 1.6, .3, .12, 3.2, .12, Far.M.metal); Far.box('#1d1d1d', 6, 1.6, .3, .12, 3.2, .12, Far.M.metal); });
      S.label('Hotel Theresa', q[0], H + 6, q[1]);
    }

    // ---------------------------------------------------------------- the wrecked street
    // Banner's impact crater: a dished hole with heaved slabs of asphalt round the rim.
    const crater = new T.Mesh(new T.CircleGeometry(4.2, 28), std('#0b0b0b', 1)); crater.rotation.x = -PI / 2; crater.position.set(CR[0], .21, CR[1]); S.add(crater);
    const ring = new T.Mesh(new T.RingGeometry(4, 6.4, 28), std('#1b1a19', .95)); ring.rotation.x = -PI / 2; ring.position.set(CR[0], .22, CR[1]); S.add(ring);
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * 6.283 + R() * .2, r = 4.4 + R() * 1.4, x = CR[0] + Math.cos(a) * r, z = CR[1] + Math.sin(a) * r;
      A.at(x, .3, z, a, () => A.box('#2c2b2a', 0, 0, 0, 1.2 + R() * 1.6, .32, .9 + R() * 1.2, M.matte), .35 + R() * .5, (R() - .5) * .6);
    }
    // loose debris along the block: asphalt, masonry, glass
    for (let i = 0; i < 170; i++) {
      const e = FE - 70 + R() * 150, u = UC - 9 + R() * 18, [x, z] = at2(e, u); if (ix.inside(x, z, .3)) continue;
      const s = .15 + Math.pow(R(), 2.5) * 1.3, W = e > FE - 15 && e < FE + 50 ? A : Far;
      W.at(x, s * .3, z, R() * 6.28, () => W.box(R() < .5 ? '#3a3734' : R() < .5 ? '#8b8277' : '#5d5246', 0, 0, 0, s * (1 + R()), s * .6, s, W.M.matte), (R() - .5) * 1.2, (R() - .5) * 1.2);
    }
    // overturned, burnt and burning vehicles: cabs, 2008 NYPD Crown Victorias, an MTA bus on its side
    const fires = [];
    const charred = '#211d1a';
    const wreck = (kind, e, u, ry, o = {}) => {
      const [x, z] = at2(e, u), W = Math.abs(e - FE) < 60 ? A : Far;
      if (o.flip) W.at(x, kind === 'bus' ? 1.3 : o.flip === 2 ? 1.0 : 1.62, z, ry, () => vehicle(W, kind, 0, 0, 0, o), o.flip === 2 ? 0 : PI, o.flip === 2 ? PI / 2 : .12);
      else vehicle(W, kind, x, z, ry, o);
      if (o.fire) fires.push([x, z, o.fire]);
    };
    wreck('bus', FE + 46, UC + 3.5, EAST + .25, { flip: 2, fire: 1.35 });
    wreck('nypd', FE - 13, UC - 4.5, NORTH + .9, { flip: 1, fire: .9 });
    wreck('taxi', FE + 14, UC + 6, WEST + 2.4, { col: charred, fire: 1 });
    wreck('taxi', FE - 34, UC - 2, EAST - .6, { flip: 1 });
    wreck('sedan', FE + 28, UC - 6.5, SOUTH + .4, { col: charred, fire: .8 });
    wreck('nypd', FE + 82, UC + 1, WEST - .3, { col: '#5a5c5e', fire: .9 });
    wreck('van', FE - 52, UC + 5, NORTH + .2, { flip: 2 });
    wreck('taxi', FE + 100, UC - 4, EAST + 1.7, {});
    wreck('nypd', FE - 74, UC + 3, EAST + .1, {});
    wreck('sedan', FE + 62, UC - 6, WEST + .1, { col: '#3a1d1d' });
    fires.forEach(([x, z, k]) => K.fire(S, x, 1.2, z, k));
    // the torn police car: the halves are the Hulk's gloves; the axle and frame lie at his feet
    {
      const [x, z] = at2(FE - 4.5, UC + 2.2);
      A.at(x, 0, z, EAST + .5, () => { A.box('#2b2c2e', 0, .35, 0, 1.2, .25, 1.5, M.metal); A.whl('#151516', .8, .35, .2, .35, .25); A.whl('#151516', -.8, .35, .2, .35, .25); for (let i = 0; i < 6; i++) A.box(i % 2 ? '#f2f3f4' : '#1f47a0', (R() - .5) * 3, .05, (R() - .5) * 3, .5 + R() * .6, .04, .3 + R() * .4, M.paint, 0, R() * 6); });
    }
    // a heavy chain lying in the street (the fight ends with the Hulk choking the Abomination with a chain)
    {
      const link = new T.TorusGeometry(.16, .045, 6, 12); link.scale(1, 1.6, 1);
      const n = 34, im = new T.InstancedMesh(link, std('#4d4943', .55, .8), n), Mx = new T.Matrix4(), q = new T.Quaternion(), e3 = new T.Euler();
      for (let i = 0; i < n; i++) {
        const s = i * .42, [x, z] = at2(FE + 7 + s * .9, UC - 3.2 + Math.sin(s * .5) * 1.4);
        e3.set(PI / 2, K.GRID + Math.sin(s * .5) * .4 + PI / 2, i % 2 ? PI / 2 : 0, 'YXZ'); q.setFromEuler(e3);
        Mx.compose(new T.Vector3(x, .26, z), q, new T.Vector3(1, 1, 1)); im.setMatrixAt(i, Mx);
      }
      im.castShadow = true; im.name = 'Chain'; S.add(im);
    }
    // roll-down shutters on the shopfronts near the fight, and a street vendor's table knocked over
    for (const [e, u] of [[FE - 26, UC + 13], [FE + 34, UC + 13], [FE + 52, UC - 13], [FE - 40, UC - 13]]) {
      const [x, z] = at2(e, u); A.at(x, 0, z, u > UC ? SOUTH : NORTH, () => { A.box('#8d8c87', 0, 1.6, 0, 6, 3.1, .12, M.metal); for (let i = 0; i < 10; i++) A.box('#6a6964', 0, .3 + i * .3, .07, 6, .03, .02, M.metal); });
    }

    // ---------------------------------------------------------------- the Army: Humvees and soldiers holding the block ends
    const humvee = (W, x, z, ry) => W.at(x, 0, z, ry, () => {
      const sand = '#6d6a52', m = W.M;
      for (const sx of [-1, 1]) for (const sz of [1.6, -1.6]) W.whl('#1b1b1a', sx * 1.0, .48, sz, .48, .38);
      W.box(sand, 0, 1.05, 0, 2.18, .8, 4.6, m.matte); W.box(sand, 0, 1.75, -.5, 2.1, .7, 2.4, m.matte);
      W.box('#20251f', 0, 1.8, .74, 2.0, .45, .05, m.glass, -.3);
      W.box(sand, 0, 2.3, -.6, .9, .35, .9, m.matte); W.cyl('#2a2a26', 0, 2.55, .1, .06, 1.4, m.metal, PI / 2);   // turret and gun
      W.box('#2a2a26', 0, .9, 2.32, 1.9, .3, .1, m.metal);
      for (const sx of [-1, 1]) W.box('#ffe3a0', sx * .8, 1.2, 2.31, .2, .12, .05, m.lit);
    });
    for (const [e, ry] of [[FE - 118, EAST], [FE - 112, EAST + .5], [FE + 128, WEST], [FE + 122, WEST - .45]]) { const [x, z] = at2(e, UC + (e < FE ? -2 : 3)); humvee(Far, x, z, ry); }
    const helmet = new T.SphereGeometry(.13, 10, 6, 0, PI * 2, 0, PI / 2), rifle = new T.BoxGeometry(.06, .08, .82);
    const soldierV = i => near => bake('civilian', {
      seed: 40 + i, seed2: 7 + i * 3, outfit: 'uniform', pose: 'stand',
      after: f => {
        const r = f.rig; r.arms[1].reach(.1, .42, .5); r.arms[0].reach(-.06, .4, .46); legs(f, [-.35 + i * .1, .25, .3, .1], .04);
        const h = new T.Mesh(helmet, std('#6b6c58')); h.position.set(0, .1, 0); r.head.add(h);
        const g = new T.Mesh(rifle, std('#1b1b1b')); g.position.set(0, 0, .25); r.hands[1].add(g);
      },
      map: h => h === '645e48' || h === '161922' ? (i % 2 ? '#7c8170' : '#868a77') : h === '15171c' ? '#5a4c3a' : null,
    }, near ? 0 : .07);
    const troops = [];
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
      const e = FE + side * (104 + R() * 14), u = UC - 6 + R() * 12, [x, z] = at2(e, u);
      troops.push({ x, z, ry: side < 0 ? EAST + (R() - .5) * .5 : WEST + (R() - .5) * .5, v: k % 3 });
    }
    crowd(S, troops, [0, 1, 2].map(soldierV), false);

    // ---------------------------------------------------------------- people running from the fight
    const runPose = (f, s) => { legs(f, [-.75 * s, .35, .55 * s, 1.0], .06); f.rig.arms[0].reach(-.3, .1, .3 * s); f.rig.arms[1].reach(.3, .1, -.25 * s); f.rig.trunk.rotation.x = .18; };
    const fleeT = ['#2b3442', '#7a2c2a', '#c8c1b3', '#3d5f3a', '#1d1f24', '#b46b2c', '#253f66', '#8b8f96'];
    const fleeV = i => near => bake('civilian', {
      seed: 60 + i * 5, seed2: 3 + i * 9, outfit: ['', 'casual', 'student', 'mj', '', 'tailored', '', 'mj'][i], pose: 'stand',
      after: f => runPose(f, i % 2 ? 1 : -1),
      map: h => ['ac5237', 'c59949', '58848b', '43556f', '927593', '383b40', '747b89', 'e4e0d8', '282b39', '323541'].includes(h) ? fleeT[i] : null,
    }, near ? 0 : .085);
    const fleeing = [];
    for (let k = 0; k < 900 && fleeing.length < 70; k++) {
      const side = R() < .5 ? -1 : 1, e = FE + side * (30 + Math.pow(R(), .8) * 95), u = UC - 15 + R() * 30, [x, z] = at2(e, u);
      if (ix.inside(x, z, .5) || fleeing.some(p => Math.hypot(p.x - x, p.z - z) < 1)) continue;
      fleeing.push({ x, z, ry: (side < 0 ? WEST : EAST) + (R() - .5) * .6, v: (R() * 8) | 0 });
    }
    crowd(S, fleeing, [0, 1, 2, 3, 4, 5, 6, 7].map(fleeV), false);

    // ---------------------------------------------------------------- Hulk vs Abomination
    // Film heights: Hulk 9 ft (2.74 m), Abomination 11 ft (3.35 m); characters.js builds them at 2.62 and 2.93 m.
    const hp = at2(FE - 2.1, UC + .6), bp = at2(FE + 2.2, UC - .5);
    const hulk = CH.figure(S, 'hulk', hp[0], hp[1], { ry: head(bp[0] - hp[0], bp[1] - hp[1]), scale: 1.046, pose: 'punch' });
    const abom = CH.figure(S, 'abomination', bp[0], bp[1], { ry: head(hp[0] - bp[0], hp[1] - bp[1]) + .25, scale: 1.145, pose: 'fight' });
    // the two halves of the squad car on his fists (white with the blue NYPD stripe, crushed open ends)
    const halfCar = front => {
      const g = new T.Group(), white = std('#eef0f1', .35, .35), blue = std('#1f47a0', .4, .3), dark = std('#121416', .2, .6), tyre = std('#151516', .9);
      const bx = (m, w, h, d, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
      bx(white, 1.9, .62, 2.3, 0, 0, 1.15); bx(blue, 1.92, .13, 2.1, 0, .05, 1.15);
      bx(dark, 1.7, .45, front ? .9 : 1.0, 0, .52, front ? .45 : .5);
      bx(white, 1.72, .06, front ? .9 : 1.0, 0, .76, front ? .45 : .5);
      bx(dark, 1.95, .2, .14, 0, -.2, 2.32);
      for (const sx of [-1, 1]) { const w = new T.Mesh(new T.CylinderGeometry(.34, .34, .24, 14), tyre); w.rotation.z = PI / 2; w.position.set(sx * .85, -.32, 1.5); g.add(w); }
      if (front) { bx(std('#e01822', .3, 0, { emissive: '#e01822', emissiveIntensity: 1 }), .5, .1, .25, .3, .84, .3); bx(std('#1f4dff', .3, 0, { emissive: '#1f4dff', emissiveIntensity: 1 }), .5, .1, .25, -.3, .84, .3); }
      bx(std('#3b3a38', .8, .5), 1.85, .7, .1, 0, .1, 0);          // torn face
      return g;
    };
    [0, 1].forEach(i => { const c = halfCar(i === 1); c.scale.set(.56 / 1.046, .62 / 1.046, .5 / 1.046); c.rotation.set(PI / 2, 0, 0); c.position.set(0, .12, 0); hulk.rig.hands[i].add(c); });   // crushed round each fist
    S.labelObj('Hulk', hulk, 3.3);
    S.labelObj('Abomination', abom, 3.9);
    S.label('Banner\'s impact crater', CR[0], 2.5, CR[1]);
    { const [x, z] = at2(FE + 46, UC + 3.5); S.label('MTA bus, burning', x, 5, z); }

    // ---------------------------------------------------------------- the Army helicopter with its searchlight
    const heli = K.heli({ col: '#343a2e' }); heli.scale.setScalar(.92); S.add(heli);
    const beam = new T.Mesh(new T.ConeGeometry(7, 1, 28, 1, true), new T.MeshBasicMaterial({ color: '#fff4dc', transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    beam.geometry.translate(0, -.5, 0); S.add(beam);
    const pool = new T.Mesh(new T.CircleGeometry(6, 28), new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .06, blending: T.AdditiveBlending, depthWrite: false })); pool.rotation.x = -PI / 2; S.add(pool);
    const sl = new T.SpotLight('#fff3dc', 3.2, 200, .13, .55, 1.0); S.add(sl, sl.target);
    const Fv = new T.Vector3(F[0], 0, F[1]), up = new T.Vector3(), aim = new T.Vector3(), tmp = new T.Vector3();
    const heliAt = t => { const a = t * .11; return up.set(F[0] + Math.cos(a) * 55, 58, F[1] + Math.sin(a) * 55); };
    S.up(t => {
      const p = heliAt(t), a = t * .11; heli.position.copy(p); heli.rotation.set(.08, -a - PI / 2 + PI, 0); heli.userData.spin(t);
      aim.set(F[0] + Math.sin(t * .37) * 4, 0, F[1] + Math.cos(t * .29) * 3);
      sl.position.copy(p); sl.target.position.copy(aim);
      const d = tmp.copy(aim).sub(p), L = d.length();
      beam.position.copy(p); beam.scale.set(1, L, 1); beam.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize());
      pool.position.set(aim.x, .25, aim.z);
    });
    S.labelObj('Army Black Hawk', heli, 6);

    // a little sodium light on the street near the fight (the lamps themselves come from the city detail)
    for (const e of [FE - 30, FE + 30]) { const [x, z] = at2(e, UC); const l = new T.PointLight('#ffb35c', .8, 55, 1.4); l.position.set(x, 8, z); S.add(l); }

    A.finish('Harlem street'); Far.finish('Harlem street far');
    { const [x, z] = at2(FE - 150, UC); S.label('West 125th Street', x, 3, z); }
    { const [x, z] = at2(190, UC - 30); S.label('Adam Clayton Powell Jr. Blvd', x, 3, z); }
    S.stats = { troops: troops.length, fleeing: fleeing.length, fires: fires.length };

    // ---------------------------------------------------------------- camera
    S.near = .3;
    const Fc = new T.Vector3(F[0], 2.4, F[1]);
    const w0 = at2(FE + 88, UC - 4), wideP = new T.Vector3(w0[0], 13, w0[1]), wideT = new T.Vector3();
    { const t2 = at2(FE - 8, UC + 3); wideT.set(t2[0], 5, t2[1]); }
    const blocked = (P0, Q0) => { for (let k = 1; k < 60; k++) { const u = k / 60, x = P0.x + (Q0.x - P0.x) * u, y = P0.y + (Q0.y - P0.y) * u, z = P0.z + (Q0.z - P0.z) * u; const l = ix.inside(x, z, 1); if (l && l.h + 2 > y) return true; } return false; };
    for (let k = 0; k < 40 && blocked(wideP, wideT); k++) wideP.y += 3;
    const p1 = at2(FE + 26, UC - 3.5), pushP = new T.Vector3(p1[0], 3.2, p1[1]);
    const ap2 = at2(apC, apU - 2), apollo = new T.Vector3(ap2[0], 6, ap2[1]);
    beats(S, { wideP, wideT, pushP, F: Fc, apollo, hulk: new T.Vector3(hp[0], 0, hp[1]) });
  };

  // Planned loop: wide over 125th Street from the south-east (14 s) -> push in down the street to the fight (8 s)
  // -> low circle round the two of them (16 s) -> from behind the Abomination over to the Hulk and the Apollo marquee (7 s)
  // -> rise back to the wide (8 s). Dragging hands the camera to the viewer. ?beat=<s> or ?cam=x,y,z,tx,ty,tz,fov pins it.
  function beats(S, c) {
    const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
    const D = { wide: 14, push: 8, circle: 16, apollo: 7, back: 8 }, per = D.wide + D.push + D.circle + D.apollo + D.back;
    const P = new T.Vector3(), Q = new T.Vector3(), tmp = new T.Vector3();
    const R0 = 10.5, a0 = Math.atan2(c.pushP.x - c.F.x, c.pushP.z - c.F.z);
    const ring = (a, out, y = 1.4) => out.set(c.F.x + Math.sin(a) * R0, y, c.F.z + Math.cos(a) * R0);
    const sway = (k, out) => { const d = c.wideP.clone().sub(c.wideT), a = Math.sin(k * PI * 2) * .06; out.set(c.wideT.x + d.x * Math.cos(a) + d.z * Math.sin(a), c.wideP.y, c.wideT.z - d.x * Math.sin(a) + d.z * Math.cos(a)); };
    const look = c.F.clone(), ringStart = new T.Vector3(); ring(a0, ringStart);
    // over-the-shoulder: behind the Abomination, looking past the Hulk to the marquee
    const toA = c.apollo.clone().sub(c.F).setY(0).normalize(), ots = new T.Vector3(c.F.x - toA.x * 9 + toA.z * 2.5, 2.2, c.F.z - toA.z * 9 - toA.x * 2.5);
    const otsT = c.apollo.clone().lerp(c.hulk.clone().setY(2.8), .45);
    function pose(t) {
      if (t < D.wide) { sway(t / D.wide, P); Q.copy(c.wideT); return 50; }
      t -= D.wide;
      if (t < D.push) { const u = sm(t / D.push); sway(1, tmp); P.lerpVectors(tmp, c.pushP, Math.min(1, u * 1.5)); if (u > .66) P.lerpVectors(c.pushP, ringStart, (u - .66) / .34); P.y = lerp(tmp.y, 1.4, Math.min(1, u * 1.15)); Q.lerpVectors(c.wideT, look, u); return lerp(50, 58, u); }
      t -= D.push;
      if (t < D.circle) { ring(a0 + sm(t / D.circle) * PI * 2, P); Q.copy(look); return 58; }
      t -= D.circle;
      if (t < D.apollo) { const u = sm(Math.min(1, t / 3)); ring(a0, tmp); P.lerpVectors(tmp, ots, u); Q.lerpVectors(look, otsT, u); return lerp(58, 50, u); }
      t -= D.apollo;
      const u = sm(t / D.back); sway(0, tmp); P.lerpVectors(ots, tmp, u); P.y = lerp(2.2, tmp.y, u); Q.lerpVectors(otsT, c.wideT, u); return 50;
    }
    sway(0, P);
    S.cam = { p: P.toArray(), t: c.wideT.toArray(), fov: 50 };
    S.swing = 1e-6;
    const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
    const pin = qs && qs.get('beat'), cq = qs && qs.get('cam');
    if (pin != null && pin !== '') { const f = pose(+pin); S.cam = { p: P.toArray(), t: Q.toArray(), fov: f }; return; }
    if (cq) { const v = cq.split(',').map(Number); S.cam = { p: v.slice(0, 3), t: v.slice(3, 6), fov: v[6] || 50 }; return; }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    S.beatPose = t => { const f = pose(((t % per) + per) % per); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    const st = new WeakMap();
    S.scene.onBeforeRender = (r, sc, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S); if (!v || !v.controls) return;
      let s = st.get(v); if (!s) { s = { on: false }; st.set(v, s); }
      if (!v.swing) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; v.controls.minDistance = 2; }
      const f = pose(S.beatT != null ? S.beatT : (S.t - s.t0) % per);
      v.controls.target.copy(Q); cam.position.copy(P); cam.lookAt(Q); cam.updateMatrixWorld();
      if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }
})();
