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

  // ---------------------------------------------------------------- the two of them, closer to the 2008 film
  // characters.js builds both as stylised figures; here their skin is replaced with textured, sheened materials and the
  // anatomy the film shows is added onto their own rig parts (coordinates are the figures' local units).
  const ball = new T.SphereGeometry(1, 18, 12), cone = new T.ConeGeometry(1, 1, 9); cone.translate(0, .5, 0);
  function skinTex(kind) {
    const R = rng(kind === 'hulk' ? 77 : 91), W = 512;
    const col = cv(W, W, g => {
      if (kind === 'hulk') {
        g.fillStyle = '#5d7536'; g.fillRect(0, 0, W, W);
        for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? 'rgba(40,58,22,.08)' : 'rgba(132,150,78,.07)'; g.beginPath(); g.arc(R() * W, R() * W, 4 + R() * 26, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(38,54,24,.55)'; g.lineCap = 'round';
        for (let v = 0; v < 26; v++) { let x = R() * W, y = R() * W; g.lineWidth = 2 + R() * 2.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - .5) * 46; y += 18 + R() * 24; g.lineTo(x, y); } g.stroke(); }
      } else {
        g.fillStyle = '#979a6e'; g.fillRect(0, 0, W, W);   // sickly tan-green flesh
        for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(118,128,84,.16)', 'rgba(178,140,116,.14)', 'rgba(92,86,60,.12)', 'rgba(196,182,140,.12)'][i % 4]; g.beginPath(); g.ellipse(R() * W, R() * W, 6 + R() * 34, 4 + R() * 22, R() * 3, 0, 7); g.fill(); }
        g.lineCap = 'round';
        for (let v = 0; v < 34; v++) {   // branching veins under thin skin
          let x = R() * W, y = R() * W, a = R() * 6.28; g.strokeStyle = R() < .6 ? 'rgba(88,74,92,.5)' : 'rgba(70,92,74,.45)';
          for (let k = 0; k < 10; k++) { const w = 3.2 - k * .25; g.lineWidth = Math.max(.8, w); a += (R() - .5) * .9; const nx = x + Math.cos(a) * 18, ny = y + Math.sin(a) * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
            if (R() < .3) { g.lineWidth = Math.max(.6, w * .5); g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(a + 1.2) * 14, ny + Math.sin(a + 1.2) * 14); g.stroke(); } x = nx; y = ny; }
        }
        for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(214,196,160,.28)'; g.lineWidth = 2 + R() * 3; const x = R() * W, y = R() * W; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 30, y + 30, x + (R() - .5) * 20, y + 60 + R() * 40); g.stroke(); }   // tendon cords
      }
    });
    const bump = cv(W, W, g => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 6000; i++) { g.fillStyle = R() < .5 ? '#6c6c6c' : '#959595'; g.fillRect(R() * W, R() * W, 1 + R() * 2, 1 + R() * 2); }
      g.strokeStyle = '#c8c8c8'; g.lineCap = 'round';
      for (let v = 0; v < (kind === 'hulk' ? 26 : 30); v++) { let x = R() * W, y = R() * W, a = R() * 6.28; g.lineWidth = kind === 'hulk' ? 3 : 2.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { a += (R() - .5) * .5; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } g.stroke(); }
    });
    const m = tex(col), b = tex(bump); for (const t of [m, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); }
    return { m, b };
  }
  function physical(o) { return new T.MeshPhysicalMaterial(o); }
  function swap(f, fn) { f.traverse(o => { if (!o.isMesh) return; const to = fn(o.material.color.getHexString(), o); if (to) o.material = to; }); }
  function add(parent, g, m, p, sc, rot) { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...sc); if (rot) o.rotation.set(...rot); o.castShadow = true; parent.add(o); return o; }
  function dressHulk(f) {
    const t = skinTex('hulk');
    const skin = physical({ color: '#ffffff', map: t.m, bumpMap: t.b, bumpScale: .012, roughness: .5, sheen: .5, sheenColor: '#b6d27a', sheenRoughness: .6, clearcoat: .15, clearcoatRoughness: .6 });
    const dark = physical({ color: '#7f8f62', map: t.m, roughness: .55 });
    const pants = std('#3c2a55', .92), hair = std('#141310', .7);
    swap(f, h => h === '394827' ? skin : ['42512d', '29301c', '1d2117'].includes(h) ? dark : h === '392745' ? pants : h === '211e22' ? hair : null);
    const r = f.rig;
    for (const s of [-1, 1]) {   // chest, traps, lats, obliques, abdominals
      add(r.trunk, ball, skin, [s * .17, .6, .17], [.18, .13, .1], [0, 0, s * .25]);
      add(r.trunk, ball, skin, [s * .17, .78, -.02], [.17, .075, .11], [0, 0, -s * .45]);
      add(r.trunk, ball, skin, [s * .34, .45, -.03], [.08, .2, .12]);
      add(r.trunk, ball, skin, [s * .26, .2, .1], [.08, .11, .08]);
      for (const y of [.14, .25, .36]) add(r.trunk, ball, skin, [s * .066, y, .19], [.06, .05, .04]);
    }
    add(r.trunk, new T.CylinderGeometry(.13, .16, .18, 16), skin, [0, .85, 0], [1, 1, 1]);
    r.arms.forEach((a, i) => {   // deltoids, biceps, triceps, forearms
      const s = i ? 1 : -1;
      add(a.upper, ball, skin, [s * .47, .55, 0], [.16, .15, .17]);
      add(a.upper, ball, skin, [s * .43, .39, .1], [.1, .13, .1]);
      add(a.upper, ball, skin, [s * .44, .4, -.06], [.085, .13, .085]);
      add(a.fore, ball, skin, [s * .43, .13, .09], [.095, .13, .095]);
    });
    add(r.head, ball, skin, [0, .065, .135], [.125, .03, .045]);                 // heavy brow
    add(r.head, ball, skin, [0, -.105, .075], [.125, .07, .09]);                 // square jaw
    const R = rng(5);
    for (let i = 0; i < 14; i++) {   // short, messy dark hair
      const a = R() * PI * 2, rr = .04 + R() * .08;
      add(r.head, cone, hair, [Math.cos(a) * rr, .14 + R() * .03, Math.sin(a) * rr - .03], [.035, .07 + R() * .04, .035], [(R() - .5) * .9 - .3, 0, (R() - .5) * .9]);
    }
  }
  // Bone that grows out of the flesh: a curved horn whose base flares into the skin, coloured skin -> bone by height.
  // Unit space matches characters.js bone shafts (y from -.5 at the root to +.5 at the tip, radius 1 at the root).
  const growth = (() => {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T.Vector2(Math.max(.001, Math.pow(1 - t, 1.25) * (1 + .7 * Math.pow(1 - t, 8))), t - .5)); }
    const g = new T.LatheGeometry(pts, 10), P = g.attributes.position, col = [], sk = C('#9d936c'), bn = C('#e1d4ae'), tmp = new T.Color();
    for (let i = 0; i < P.count; i++) { const t = P.getY(i) + .5; P.setZ(i, P.getZ(i) - .22 * t * t); tmp.copy(sk).lerp(bn, Math.min(1, Math.max(0, (t - .18) / .32))); col.push(tmp.r, tmp.g, tmp.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  })();
  function dressAbomination(f, S) {
    const t = skinTex('abom');
    const skin = physical({ color: '#ffffff', map: t.m, bumpMap: t.b, bumpScale: .025, roughness: .48, sheen: .7, sheenColor: '#d9c09a', sheenRoughness: .5, clearcoat: .3, clearcoatRoughness: .5 });
    const sinew = physical({ color: '#c9b38c', map: t.m, bumpMap: t.b, bumpScale: .035, roughness: .4, clearcoat: .45, clearcoatRoughness: .4 });
    const shade = physical({ color: '#8f8a66', map: t.m, bumpMap: t.b, bumpScale: .025, roughness: .5, sheen: .5, sheenColor: '#c9b48c' });
    const boneM = physical({ color: '#ffffff', vertexColors: true, roughness: .38, clearcoat: .4, clearcoatRoughness: .35, bumpMap: t.b, bumpScale: .01 });
    const vein = physical({ color: '#6c5e66', roughness: .45, clearcoat: .5 });
    const sinewBone = physical({ color: '#d6c8a0', roughness: .4, clearcoat: .4 });
    // stock shafts become grown horns; flesh and sinew get the textured skin
    f.traverse(o => {
      if (!o.isMesh) return; const h = o.material.color.getHexString();
      if (h === 'c1ac76') { const q = o.geometry.parameters || {}; if (o.geometry.type === 'CylinderGeometry' && q.radiusBottom === 1 && q.height === 1) o.geometry = growth; o.material = o.geometry === growth ? boneM : sinewBone; }
      else if (h === '777348') o.material = skin; else if (h === '938452') o.material = sinew; else if (h === '545939') o.material = shade;
    });
    const r = f.rig;
    const horn = (parent, p, len, rad, rot) => add(parent, growth, boneM, p, [rad, len, rad], rot);
    for (let i = 0; i < 8; i++) horn(r.trunk, [0, .14 + i * .09, -.27 - Math.sin(i / 7 * PI) * .04], .1 + (i % 2) * .05, .045, [-2.0 + i * .05, 0, 0]);   // spinal processes
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) add(r.trunk, ball, sinew, [s * .385, .32 + i * .1, .03], [.028, .02, .14], [0, s * .35, 0]);   // ribs under the skin
      add(r.trunk, ball, sinew, [s * .2, .76, .12], [.17, .022, .028], [0, 0, -s * .2]);                                  // collarbones
      horn(r.trunk, [s * .44, .72, -.1], .22, .06, [-.3, 0, -s * .7]);                                                    // shoulder spurs
      horn(r.trunk, [s * .3, .79, -.17], .14, .04, [-.9, 0, -s * .35]);
      // neck tendons and veins
      add(r.trunk, new T.TubeGeometry(K.curve([[s * .06, .6, .14], [s * .1, .7, .13], [s * .08, .8, .1]]), 10, .018, 6), sinew, [0, 0, 0], [1, 1, 1]);
      add(r.trunk, new T.TubeGeometry(K.curve([[s * .16, .55, .19], [s * .11, .44, .21], [s * .14, .32, .2], [s * .1, .2, .19]]), 12, .007, 5), vein, [0, 0, 0], [1, 1, 1]);
    }
    r.arms.forEach((a, i) => {
      const s = i ? 1 : -1;
      for (let k = 0; k < 2; k++) horn(a.fore, [s * .45, .17 - k * .09, -.03], .1, .03, [-1.3, 0, s * .35]);      // forearm spurs
      add(a.fore, new T.TubeGeometry(K.curve([[s * .41, .22, .09], [s * .44, .12, .12], [s * .42, .02, .13]]), 10, .012, 5), sinew, [0, 0, 0], [1, 1, 1]);   // forearm tendon
      add(a.fore, new T.TubeGeometry(K.curve([[s * .45, .2, .06], [s * .47, .1, .08], [s * .44, 0, .1]]), 10, .006, 5), vein, [0, 0, 0], [1, 1, 1]);
      add(a.upper, new T.TubeGeometry(K.curve([[s * .43, .5, .12], [s * .45, .38, .15], [s * .42, .26, .12]]), 10, .007, 5), vein, [0, 0, 0], [1, 1, 1]);
    });
    // reptilian skull: long and low, a bony crest back over the crown, fins for ears, heavy brow over sunken eyes
    r.head.scale.multiply(new T.Vector3(.96, .88, 1.28));
    for (let i = 0; i < 5; i++) horn(r.head, [0, .15 - i * .012, .08 - i * .07], .07 + i * .012, .03, [-1.9, 0, 0]);
    for (const s of [-1, 1]) {
      add(r.head, cone, shade, [s * .21, .03, -.06], [.045, .17, .016], [0, s * .5, -s * 1.3]);
      add(r.head, ball, sinew, [s * .1, -.02, .14], [.06, .02, .035]);
      add(r.head, ball, shade, [s * .055, .0, .12], [.035, .02, .02]);                        // sunken sockets
    }
    add(r.head, ball, sinew, [0, .07, .15], [.19, .03, .05]);
    add(r.head, ball, skin, [0, -.09, .12], [.11, .055, .1]);                                 // projecting jaw
    // hunched, predatory: low crouch, head thrust forward, clawed hands reaching; a slow breathing sway
    const { legs: setLegs } = SC._kit616;
    setLegs(f, [-.62, .85, -.05, .55], .14);
    r.trunk.rotation.x += .32; r.head.rotation.x = -.55;
    S.up(tt => {
      const b = Math.sin(tt * 1.7), w = Math.sin(tt * .9);
      r.trunk.rotation.y = .22 * w; r.head.rotation.y = -.15 * w;
      r.arms[0].reach(-.34, .34 + .04 * b, .42 + .03 * w, -1, -.4, -1);
      r.arms[1].reach(.38, .46 - .05 * b, .28 - .04 * w, 1, -.4, -1);
    });
  }
  // A Crown Victoria half in the 2008 NYPD livery, crushed shut round a fist: torn open end at local z = 0, extending +z.
  function crushedHalf(front, seed) {
    const R = rng(seed), g = new T.Group(), put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const L = 1.08, W = .94, H = .74;   // a Crown Vic half crushed down to a gauntlet round the fist, as in the film
    const livery = tex(cv(512, 256, c => {
      c.fillStyle = '#eef0f1'; c.fillRect(0, 0, 512, 256);
      c.fillStyle = '#1f47a0'; c.fillRect(0, 128, 512, 34); c.fillStyle = '#e8ecf4'; c.fillRect(0, 164, 512, 4);
      c.fillStyle = '#1f47a0'; c.font = '900 54px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('POLICE', 256, 112);
      c.fillStyle = 'rgba(40,40,40,.35)'; for (let i = 0; i < 40; i++) c.fillRect(R() * 512, R() * 256, 4 + R() * 40, 1 + R() * 3);   // scrapes
    }));
    const white = std('#eef0f1', .38, .35), side = std('#fff', .4, .3, { map: livery }), torn = std('#1d1d1e', .85, .4), glass = std('#0f1418', .1, .6), tyre = std('#141415', .9);
    const body = new T.BoxGeometry(W, H * .62, L, 6, 3, 8), P = body.attributes.position;
    for (let i = 0; i < P.count; i++) {   // crumple: squeeze and buckle the torn end, dent the rest
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 - (z + L / 2) / L;   // k = 1 at the torn end
      const squeeze = 1 - .32 * k * k;
      P.setXYZ(i, x * squeeze + (R() - .5) * .14 * k, y * (1 - .2 * k * k) + (R() - .5) * .12 * k + (R() - .5) * .03, z + (R() - .5) * .22 * k * k);
    }
    body.computeVertexNormals(); body.translate(0, 0, L / 2);
    const bm = new T.Mesh(body, [side, side, white, white, front ? std('#1b1c1e', .5, .5) : std('#d8dadc', .4, .4), torn]); bm.castShadow = true; g.add(bm);
    const cab = new T.BoxGeometry(W * .82, H * .36, L * .5, 4, 2, 4), Q = cab.attributes.position;
    for (let i = 0; i < Q.count; i++) Q.setXYZ(i, Q.getX(i) * (1 - .15 * (Q.getZ(i) < 0 ? 1 : 0)) + (R() - .5) * .06, Q.getY(i) + (R() - .5) * .07, Q.getZ(i) + (R() - .5) * .06);
    cab.computeVertexNormals(); cab.translate(0, H * .49, L * .3);
    const cm = new T.Mesh(cab, [glass, glass, white, white, glass, torn]); cm.castShadow = true; g.add(cm);
    if (front) {   // light bar and headlamps
      put(new T.Mesh(new T.BoxGeometry(.34, .08, .18), std('#e01822', .3, 0, { emissive: '#e01822', emissiveIntensity: 1.4 })), .18, H * .72, .25);
      put(new T.Mesh(new T.BoxGeometry(.34, .08, .18), std('#1f4dff', .3, 0, { emissive: '#1f4dff', emissiveIntensity: 1.4 })), -.18, H * .72, .25);
      for (const sx of [-1, 1]) put(new T.Mesh(new T.BoxGeometry(.22, .09, .03), new T.MeshBasicMaterial({ color: '#fff6dd' })), sx * W * .32, .05, L + .01);
    } else for (const sx of [-1, 1]) put(new T.Mesh(new T.BoxGeometry(.2, .11, .03), new T.MeshBasicMaterial({ color: '#c0141c' })), sx * W * .34, .08, L + .01);
    for (const sx of [-1, 1]) { const w = new T.Mesh(new T.CylinderGeometry(.22, .22, .17, 16), tyre); w.rotation.z = PI / 2; w.position.set(sx * W * .46, -H * .25, L - .34); g.add(w); }
    for (let i = 0; i < 9; i++) {   // torn sheet metal round the opening
      const sh = new T.Mesh(new T.BoxGeometry(.03 + R() * .04, .16 + R() * .24, .14 + R() * .2), R() < .6 ? white : torn);
      const a = R() * PI * 2; sh.position.set(Math.cos(a) * W * .36, Math.sin(a) * H * .26, .02); sh.rotation.set((R() - .5) * 1.4, (R() - .5) * 1.4, a); g.add(sh);
    }
    return g;
  }

  SC.harlem.data = 'harlem';
  SC.harlem.build = async function (S, D) {
    if (!kit) return;   // scenes/times.js supplies the shared workshop and figure tools
    const { workshop, vehicle, recolor, legs, bake, crowd, POSE, at2, toEU, head } = kit;
    S.camPlanned = true;
    const R = rng(808);
    await SC._h.pause();
    // Night, dry (the 125th Street fight was shot over four nights). Global light comes from the shared look;
    // the burning wrecks, the searchlight and the street lamps are the only local lights.
    // 125th Street: the roadway centre runs at u = -31 in this frame; the Apollo's front is the north building line.
    const UC = -31, EAST = K.GRID + PI / 2, WEST = K.GRID - PI / 2, NORTH = K.GRID + PI, SOUTH = K.GRID;
    const FE = K.still ? 6 : 26;       // the fight, just east of the Apollo marquee (the still stands them under it)
    const F = at2(FE, UC), CR = at2(64, UC + 2);   // fight centre, Banner's crater
    S.streetCut = [[F[0], F[1], 16], [CR[0], CR[1], 10]];
    await SC._h.pause();
    // The Apollo's own lot is rebuilt below (front, auditorium and the neighbour), so leave it out of the survey city.
    const apAt = at2(10, 15), apHit = (x, z, h) => Math.abs(h - 20.9) < 1 && Math.hypot(x - apAt[0], z - apAt[1]) < 24;
    const B = await SC._h.baseA(S, D, 'night', { shadow: 220, at: [F[0], 0, F[1]], filter: (x, z, h) => !apHit(x, z, h) });
    const ix = B.ix;

    const A = workshop(S, true), Far = workshop(S, false);
    const M = A.M;

    await SC._h.pause();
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

    await SC._h.pause();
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

    await SC._h.pause();
    // ---------------------------------------------------------------- the wrecked street
    // Banner's impact crater: a dished hole with heaved slabs of asphalt round the rim.
    const crater = new T.Mesh(new T.CircleGeometry(4.2, 28), std('#0b0b0b', 1)); crater.rotation.x = -PI / 2; crater.position.set(CR[0], .21, CR[1]); S.add(crater);
    const ring = new T.Mesh(new T.RingGeometry(4, 6.4, 28), std('#1b1a19', .95)); ring.rotation.x = -PI / 2; ring.position.set(CR[0], .22, CR[1]); S.add(ring);
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * 6.283 + R() * .2, r = 4.4 + R() * 1.4, x = CR[0] + Math.cos(a) * r, z = CR[1] + Math.sin(a) * r;
      A.at(x, .3, z, a, () => A.box('#2c2b2a', 0, 0, 0, 1.2 + R() * 1.6, .32, .9 + R() * 1.2, M.matte), .35 + R() * .5, (R() - .5) * .6);
    }
    await SC._h.pause();
    // loose debris along the block: asphalt, masonry, glass
    for (let i = 0; i < 170; i++) {
      const e = FE - 70 + R() * 150, u = UC - 9 + R() * 18, [x, z] = at2(e, u); if (ix.inside(x, z, .3)) continue;
      const s = .15 + Math.pow(R(), 2.5) * 1.3, W = e > FE - 15 && e < FE + 50 ? A : Far;
      if (K.still && s > .45 && Math.abs(e - FE) < 12 && u < UC + 3) continue;   // nothing big between the still's camera and the two of them
      W.at(x, s * .3, z, R() * 6.28, () => W.box(R() < .5 ? '#3a3734' : R() < .5 ? '#8b8277' : '#5d5246', 0, 0, 0, s * (1 + R()), s * .6, s, W.M.matte), (R() - .5) * 1.2, (R() - .5) * 1.2);
    }
    await SC._h.pause();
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
    wreck('taxi', FE + (K.still ? 9.5 : 14), UC + (K.still ? 6.6 : 6), WEST + 2.4, { col: charred, fire: 1 });
    wreck('taxi', FE - 34, UC - 2, EAST - .6, { flip: 1 });
    wreck('sedan', FE + 28, UC - 6.5, SOUTH + .4, { col: charred, fire: .8 });
    wreck('nypd', FE + 82, UC + 1, WEST - .3, { col: '#5a5c5e', fire: .9 });
    wreck('van', FE - 52, UC + 5, NORTH + .2, { flip: 2 });
    wreck('taxi', FE + 100, UC - 4, EAST + 1.7, {});
    wreck('nypd', FE - 74, UC + 3, EAST + .1, {});
    wreck('sedan', FE + 62, UC - 6, WEST + .1, { col: '#3a1d1d' });
    {
      const before = new Set(); S.scene.traverse(o => { if (o.isPointLight) before.add(o); });
      fires.forEach(([x, z, k]) => K.fire(S, x, 1.2, z, k));
      S.scene.traverse(o => { if (o.isPointLight && !before.has(o)) { o.distance = 30; o.decay = 2; o.color.set('#ff8a3c'); } });   // local warm pools, not an orange street
    }
    await SC._h.pause();
    // the torn police car: the halves are the Hulk's gloves; the axle and frame lie at his feet
    {
      const [x, z] = at2(FE - 4.5, UC + 2.2);
      A.at(x, 0, z, EAST + .5, () => { A.box('#2b2c2e', 0, .35, 0, 1.2, .25, 1.5, M.metal); A.whl('#151516', .8, .35, .2, .35, .25); A.whl('#151516', -.8, .35, .2, .35, .25); for (let i = 0; i < 6; i++) A.box(i % 2 ? '#f2f3f4' : '#1f47a0', (R() - .5) * 3, .05, (R() - .5) * 3, .5 + R() * .6, .04, .3 + R() * .4, M.paint, 0, R() * 6); });
    }
    await SC._h.pause();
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
    await SC._h.pause();
    // roll-down shutters on the shopfronts near the fight, and a street vendor's table knocked over
    for (const [e, u] of [[FE - 26, UC + 13], [FE + 34, UC + 13], [FE + 52, UC - 13], [FE - 40, UC - 13]]) {
      const [x, z] = at2(e, u); A.at(x, 0, z, u > UC ? SOUTH : NORTH, () => { A.box('#8d8c87', 0, 1.6, 0, 6, 3.1, .12, M.metal); for (let i = 0; i < 10; i++) A.box('#6a6964', 0, .3 + i * .3, .07, 6, .03, .02, M.metal); });
    }

    await SC._h.pause();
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

    await SC._h.pause();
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

    await SC._h.pause();
    // ---------------------------------------------------------------- Hulk vs Abomination
    // Film heights: Hulk 9 ft (2.74 m), Abomination 11 ft (3.35 m); characters.js builds them at 2.62 and 2.93 m.
    const hp = K.still ? at2(FE - 1.05, UC + .4) : at2(FE - 2.1, UC + .6), bp = K.still ? at2(FE + 1.1, UC - .3) : at2(FE + 2.2, UC - .5);
    const ups0 = S.ups.length;
    const hulk = CH.figure(S, 'hulk', hp[0], hp[1], { ry: head(bp[0] - hp[0], bp[1] - hp[1]), scale: 1.046, pose: 'punch' });
    const abom = CH.figure(S, 'abomination', bp[0], bp[1], { ry: head(hp[0] - bp[0], hp[1] - bp[1]) + .25, scale: 1.145, pose: 'stand' });
    if (K.still) S.ups.length = ups0;   // the still poses the two of them itself: their own motion must not run over it
    dressHulk(hulk); dressAbomination(abom, S);
    await SC._h.pause();
    // the two halves of the squad car crushed round his fists; each follows its forearm every frame
    const gloves = [0, 1].map(i => { const c = crushedHalf(i === 1, 900 + i); S.add(c); return c; });
    const E = new T.Vector3(), W = new T.Vector3(), Dz = new T.Vector3(), Xa = new T.Vector3(), Ya = new T.Vector3(), Mb = new T.Matrix4(), Yup = new T.Vector3(0, 1, 0);
    const glove = () => {
      hulk.updateMatrixWorld(true);
      gloves.forEach((c, i) => {
        const s = i ? 1 : -1, f = hulk.rig.arms[i].fore;
        E.set(s * .409, .235, .04).applyMatrix4(f.matrixWorld); W.set(s * .425, -.014, .11).applyMatrix4(f.matrixWorld);
        Dz.subVectors(W, E).normalize(); Xa.crossVectors(Yup, Dz); if (Xa.lengthSq() < 1e-4) Xa.set(1, 0, 0); Xa.normalize(); Ya.crossVectors(Dz, Xa);
        Mb.makeBasis(Xa, Ya, Dz); c.quaternion.setFromRotationMatrix(Mb); c.rotateZ(s * .35);
        c.position.copy(W).addScaledVector(Dz, -.24);
      });
    };
    S.up(glove);
    S.labelObj('Hulk', hulk, 3.3);
    S.labelObj('Abomination', abom, 3.9);
    S.label('Banner\'s impact crater', CR[0], 2.5, CR[1]);
    { const [x, z] = at2(FE + 46, UC + 3.5); S.label('MTA bus, burning', x, 5, z); }

    await SC._h.pause();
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


    A.finish('Harlem street'); Far.finish('Harlem street far');
    { const [x, z] = at2(FE - 150, UC); S.label('West 125th Street', x, 3, z); }
    { const [x, z] = at2(190, UC - 30); S.label('Adam Clayton Powell Jr. Blvd', x, 3, z); }
    S.stats = { troops: troops.length, fleeing: fleeing.length, fires: fires.length };

    await SC._h.pause();
    // ---------------------------------------------------------------- camera
    S.near = .3;
    const Fc = new T.Vector3(F[0], 2.4, F[1]);
    const w0 = at2(FE + 34, UC - 1.5), wideP = new T.Vector3(w0[0], 6.5, w0[1]), wideT = new T.Vector3();
    { const t2 = at2(FE - 3, UC + 2); wideT.set(t2[0], 3.2, t2[1]); }
    const blocked = (P0, Q0) => { for (let k = 1; k < 60; k++) { const u = k / 60, x = P0.x + (Q0.x - P0.x) * u, y = P0.y + (Q0.y - P0.y) * u, z = P0.z + (Q0.z - P0.z) * u; const l = ix.inside(x, z, 1); if (l && l.h + 2 > y) return true; } return false; };
    for (let k = 0; k < 40 && blocked(wideP, wideT); k++) wideP.y += 3;
    const p1 = at2(FE + 15, UC - 4), pushP = new T.Vector3(p1[0], 2.6, p1[1]);
    const ap2 = at2(apC, apU - 2), apollo = new T.Vector3(ap2[0], 6, ap2[1]);
    beats(S, { wideP, wideT, pushP, F: Fc, apollo, hulk: new T.Vector3(hp[0], 0, hp[1]) });
    // the still's frame: x east along 125th Street from the fight, z uptown
    S.frameAt = (e, y, u) => { const q = at2(FE + e, UC + u); return [q[0], y, q[1]]; };
    if (K.still) {
      // One frame: the two of them locked chest to chest in the middle of 125th Street, the Hulk's car-door fist
      // coming up under the Abomination's jaw, the Apollo's marquee and blade sign lit over their shoulders.
      // From the gutter on the downtown side, a car's length east of them.
      S.still = 3; S.maxPolar = PI * .7; S.swing = 0; S.scene.onBeforeRender = () => {};
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? { p: S.frameAt(-.9, .8, -9.4), t: S.frameAt(.1, 2.3, .2), fov: 70 } : { p: S.frameAt(-1.3, .8, -6.8), t: S.frameAt(.35, 2.2, .2), fov: 52 };
      S.orbit = { az: [-.5, .55], dist: [.55, 1.8], polar: [.9, PI * .64] };
      S.onStill = () => {
        const h = hulk.rig, a = abom.rig;
        legs(hulk, [-.7, .55, .5, .25], .1); h.trunk.rotation.x = .3; h.trunk.rotation.y = .1; h.arms[0].reach(-.3, 1.04, .22); h.arms[1].reach(.44, .26, -.2); h.head.rotation.x = -.12; h.head.rotation.y = .1;
        legs(abom, [.45, .3, -.55, .5], .09); a.trunk.rotation.x = .2; a.trunk.rotation.y = .2; a.arms[0].reach(-.16, .5, .58); a.arms[1].reach(.42, 1.02, .12); a.head.rotation.x = .28; a.head.rotation.y = -.15;
        glove();
      };
      if (window.STK) { await SC._h.pause(); dress(S, { F, FE, UC, at2, ix, GRID: K.GRID }); }
    }
  };

  // 125th Street at the frozen moment: what the two of them have done to it, and who is still on it.
  // Local frame: x east of the fight, z downtown (metres).
  function dress(S, c) {
    const k = STK.kit(S, { seed: 2008 }), rnd = k.rnd, PIh = PI / 2;
    k.push(c.F[0], 0, c.F[1], c.GRID);
    const y0 = .2;   // the roadway of this scene lies a hand above zero
    k.push(0, y0, 0);
    // the roadway broken under them: cracks out from their feet, heaved slabs, patches, covers
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rnd(-.15, .15); k.crack(Math.sin(a) * 1.2, Math.cos(a) * 1.2, rnd(3, 7.5), a, '#0e0e10'); }
    for (let i = 0; i < 26; i++) { const a = rnd(6.3), d = rnd(1.6, 6.5); k.rock('matte', k.pick(['#2c2b2a', '#3a3734', '#262524']), Math.sin(a) * d, -.04, Math.cos(a) * d, rnd(.4, 1.1), rnd(.1, .22), rnd(.3, .8), rnd(6.3), rnd(-.2, .2), rnd(-.2, .2)); }
    for (let i = 0; i < 22; i++) { const e = rnd(-16, 16), u = rnd(-6.5, 6.5); k.slab(k.pick(['#35363a', '#2c2d30', '#3d3e42']), e, u, rnd(.8, 2.4), rnd(1.2, 4.5), PIh + rnd(-.04, .04), .012); }
    for (const [e, u, st] of [[7.5, 2.4, 1], [-6, -3, 0], [12.5, -3.5, 0]]) k.manhole(e, u, st);
    const rb = { dust: false, heap: 0, big: .55 };
    k.rubble(4.5, 4.6, 3.2, 46, ['#2c2b2a', '#3a3734', '#4a4743', '#8b8277', '#5d5246'], rb); k.rubble(-3.5, -3, 3, 30, ['#2c2b2a', '#3a3734', '#8a8680'], rb);
    k.rubble(-3.5, 6.2, 2.4, 30, ['#3a3734', '#4a4743', '#6f6b66'], rb); k.rubble(0, 1.5, 4, 40, ['#2c2b2a', '#3a3734', '#262524'], { ...rb, big: .4 });
    k.shards(3.6, 5.2, 2.6, 90); k.shards(-2.5, 2, 3, 60); k.shards(7.5, 6.5, 1.6, 50, '#d9e4ea');
    // what is left of the squad car between them and the camera: a door, the light bar, a wheel, the hood
    k.box('paint', '#eef0f1', 2.9, .02, 5.3, 1.1, .06, .9, .5, .05, .12); k.box('paint', '#2b4c8c', 2.9, .09, 5.3, 1.12, .012, .2, .5, .05, .12);
    k.box('matte', '#15171a', 4.9, .02, 3.6, 1.2, .08, .26, -.7); k.glow('#ff2a2a', 4.62, .1, 3.37, .46, .09, .2, 3, -.7); k.glow('#2a5cff', 5.18, .1, 3.83, .46, .09, .2, 1, -.7);
    k.cyl('matte', '#151516', 1.2, 0, 6.3, .33, .24, 12); k.cyl('metal', '#8f9499', 1.2, .2, 6.3, .2, .06, 10);
    k.box('paint', '#b9bcc0', 3.8, .02, 3, 1.4, .05, 1.1, 2.2, -.12, 0);
    // the kerbs: a hydrant sheared off and running, a lamp post brought down across the road, signs, boxes, a bus shelter's glass
    k.pop();
    k.hydrant(8.8, 8.6); for (let i = 0; i < 9; i++) k.puddle(7.5 - i * .9 + rnd(-.4, .4), 7.6 - i * .28 + rnd(-.5, .5), rnd(1.2, 2.6), rnd(.8, 1.6), rnd(3));
    k.puddle(3.2, 6.6, 2.4, 1.4); k.puddle(-.5, 5.4, 1.8, 1.2);
    k.push(-10.5, .2, 2.5, 1.7, 1, PIh * .97); k.cyl('metal', '#2b3a33', 0, 0, 0, .09, 7.4, 8); k.box('metal', '#2b3a33', 0, 7.4, .5, .3, .14, 1.1); k.pop();
    k.signpost(-9.6, 8.6, PIh, '#1f6a3a'); k.bin(-11.5, 8.8); k.newsbox(11.2, 8.7, PI, '#b3261e'); k.newsbox(11.9, 8.75, PI + .2, '#24427c');
    k.push(10.4, .22, 7.3, .6, 1, PIh, 0); k.newsbox(0, 0, 0, '#d9a520'); k.pop();
    k.papers(4, 7, 6, 26); k.papers(-6, -8, 7, 20);
    for (const [e, u, ry] of [[-13, -8.8, 0], [-4.5, -8.9, 0], [9, -8.8, 0]]) k.lamp(e, u, ry, 7.5, '#2b3a33', 1);
    k.bikeRack(13.5, -8.9, PIh, 3); k.bin(5.6, -9); k.signpost(1.5, -8.8, -PIh, '#24427c'); k.hydrant(-8.5, -8.7);
    k.barrier(-10.5, -7.4, .25); k.barrier(-13.2, -7.6, -.5); k.trafficCone(-8.9, -6.6, 1); k.trafficCone(-11.8, -6.2);
    // the block's own wrecks, near enough to read: a cab on its roof behind them, a squad car nosed into the kerb
    k.car(-9.5, 3.4, 2.5, { type: 'taxi', wreck: .8 }); k.car(12.5, 6.2, -.7, { type: 'police', wreck: .35, lit: 1 });
    k.car(-16, -5.5, PIh + .2, { type: 'sedan', wreck: .5, col: '#211d1a' });
    k.plume(-9.5, 1.4, 3.4, 22, { size: 2.2, wind: [.25, -.3], shade: .1, alpha: .5 }); k.plume(-16, 1.2, -5.5, 26, { size: 2.6, wind: [.25, -.3], shade: .08, alpha: .55 });
    k.dust(0, 0, 9, 26, { y: .4, h: 1.6, size: 3.2, shade: .5, alpha: .12 });
    k.pop();
    // who is left: two officers down behind the squad car, people going flat under the marquee or running west
    const P = (e, u, face, o) => { const q = c.at2(c.FE + e, c.UC + u); const t = face == null ? Math.atan2(c.F[0] - q[0], c.F[1] - q[1]) : face; return k.person(q[0], q[1], t, { y: Math.abs(u) > 8.2 ? .32 : .2, ...o }); };
    P(13.9, -7.6, null, { role: 'cop', pose: 'crouch' }); P(14.9, -6.4, null, { role: 'cop', pose: 'crouch' });
    const west = c.GRID - PI / 2, east = c.GRID + PI / 2;
    for (const [e, u, t, pose] of [[-6.5, 10.8, west - .3, 'run'], [-9, 9.6, west, 'run'], [-3, 11.6, null, 'crouch'], [2.2, 11.9, null, 'watch'], [4.4, 10.9, null, 'crouch'], [9.5, 10.4, east + .2, 'run'], [12.2, 11.2, east, 'run'], [-12.5, 10.5, west + .2, 'run'], [-15, 9.4, west, 'run'], [16.5, 9.8, east - .2, 'run'], [-7.5, -9.8, west, 'run'], [10.5, -10.4, null, 'crouch']]) P(e, u, t, { pose, lod: 1 });
    k.finish('125th Street, still');
    STK.hold(S);
  }

  // Planned loop: wide down 125th Street from the east, the fighters already large (10 s) -> push in to them (6 s)
  // -> low circle round the two of them (16 s) -> from behind the Abomination over to the Hulk and the Apollo marquee (7 s)
  // -> back to the wide (7 s). Dragging hands the camera to the viewer. ?beat=<s> or ?cam=x,y,z,tx,ty,tz,fov pins it.
  function beats(S, c) {
    const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
    const D = { wide: 10, push: 6, circle: 16, apollo: 7, back: 7 }, per = D.wide + D.push + D.circle + D.apollo + D.back;
    const P = new T.Vector3(), Q = new T.Vector3(), tmp = new T.Vector3();
    const R0 = 8.2, a0 = Math.atan2(c.pushP.x - c.F.x, c.pushP.z - c.F.z);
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
