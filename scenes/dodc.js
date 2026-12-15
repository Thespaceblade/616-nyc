// 616 NYC | Department of Damage Control headquarters, 2027-28. Spider-Man: Brand New Day, the Savage Hulk.
// Metres. World: x east, z south. The tower works in a local frame turned to the lot: local +x is the sheer
// east front over the street, local -z runs up the block (NNE).
//
// Sourced: Jean Grey takes over Bruce Banner and sends him into DODC headquarters; with his inhibitor gone
// and Jean out of his head he becomes the Savage Hulk ("No Banner. Only Hulk.") and fights Spider-Man
// inside and outside the building (Wikipedia plot, Nerdist, ILM). ILM's Savage Hulk is green, about a foot
// and a half taller than earlier Hulks (a 9 ft stand-in on set), with a smaller head and longer arms, often
// hunched, dirty with ash, dust and bullet casings; brown torn trousers (Hasbro figure). The fight ends
// outside: the Hulk slides down the face of a tall grey building and falls off it, dragged down by pieces of
// the building that Spider-Man has webbed to him; smoke rises from the building, debris lies round its
// base, police and emergency vehicles wait below (ILM, Screen Rant trailer notes, recaps). The HQ was
// designed from Senate House, London, a Portland-stone tower of the 1930s, and grown taller (production
// designer Charles Wood; movie-locations). A recap puts the attack in the morning.
// Inferred: where in Manhattan (only "downtown": here on the federal block at Foley Square, in place of
// 26 Federal Plaza), the tower's height and massing, clear weather, the exact breach and fall positions,
// the crowd. Frank Castle is in the fight (he shoots at the Hulk, then Jean takes him over) but not on the
// facade at this moment, so he is not shown.
(() => {
  'use strict';
  const { T, std, rng, cv, tex, C } = K;
  const { base, cam, P, pip } = SC._h;
  const PI = Math.PI, TAU = PI * 2;
  const V = (...p) => new T.Vector3(...p);
  const q = new URLSearchParams(location.search);
  const LAT = 40.7154, LON = -74.0044;

  // Clear late-summer morning; the sun low in the east-southeast, lighting the front.
  P.bndMorning = { tod: 'morning', weather: 'clear',
    sky: { top: '#3f78b8', mid: '#c9dbe8', bot: '#a6b2bb', sun: [.78, .32, .28], sunCol: '#fff0d6', fog: '#bfcdd8', near: 900, far: 7000 },
    li: { sky: '#dce8f3', ground: '#4d473d', hemi: .95, sunCol: '#ffecd0', sun: 2.1, dir: [.78, .42, .3] }, lit: .1, exp: 1,
  };

  // ------------------------------------------------------------------ materials
  // Portland stone with recessed window bays: one tile = 2 bays (3 m) x 2 floors (4 m).
  const BAY = 3, FLOOR = 4;
  let stoneMap = null, plainMap = null;
  function facadeTex() {
    if (stoneMap) return stoneMap;
    const g0 = (g, broken) => {
      g.fillStyle = '#d3cec3'; g.fillRect(0, 0, 256, 256);
      const R = rng(broken ? 9 : 5);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '90,86,78' : '255,255,250'},${.04 + R() * .05})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 2); }
      g.strokeStyle = 'rgba(80,76,70,.25)'; g.lineWidth = 1;
      for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
      for (let bx = 0; bx < 2; bx++) for (let fy = 0; fy < 2; fy++) {
        const x = bx * 128 + 30, y = fy * 128 + 22, w = 68, h = 82;
        g.fillStyle = '#b9b4a9'; g.fillRect(x - 6, y - 4, w + 12, h + 30);                // recessed bay
        g.fillStyle = '#28323a'; g.fillRect(x, y, w, h);                                      // glass
        g.fillStyle = 'rgba(160,190,215,.25)'; g.fillRect(x, y, w, h * .45);
        g.fillStyle = '#5b5f60'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * .62, w, 3);
        g.fillStyle = '#a8a397'; g.fillRect(x - 6, y + h + 6, w + 12, 18);                  // spandrel
      }
    };
    stoneMap = tex(cv(256, 256, g => g0(g, false)));
    stoneMap.wrapS = stoneMap.wrapT = T.RepeatWrapping;
    plainMap = tex(cv(128, 128, g => { g.fillStyle = '#d3cec3'; g.fillRect(0, 0, 128, 128); const R = rng(3); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,86,78,${.04 + R() * .05})`; g.fillRect(R() * 128, R() * 128, 2, 1); } g.strokeStyle = 'rgba(80,76,70,.3)'; for (let y = 0; y < 128; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } }));
    plainMap.wrapS = plainMap.wrapT = T.RepeatWrapping;
    return stoneMap;
  }
  const mats = {};
  const stone = () => mats.stone || (mats.stone = std('#a6a49e', .82, 0, { map: facadeTex() }));
  const plain = () => mats.plain || (facadeTex(), mats.plain = std('#a6a49e', .86, 0, { map: plainMap }));

  // A wall plane in the tower frame, outward normal given; UVs in tiles so the map repeats at true size.
  function wall(parent, w, h, x, y, z, ry, m = stone(), holes = []) {
    const s = new T.Shape([V(-w / 2, 0), V(w / 2, 0), V(w / 2, h), V(-w / 2, h)].map(p => new T.Vector2(p.x, p.y)));
    for (const hole of holes) s.holes.push(new T.Path(hole.map(([u, v]) => new T.Vector2(u, v))));
    const g = new T.ShapeGeometry(s);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / (2 * BAY), pos.getY(i) / (2 * FLOOR));
    const me = new T.Mesh(g, m); me.position.set(x, y, z); me.rotation.y = ry; me.castShadow = me.receiveShadow = true; parent.add(me); return me;
  }
  // A block: four faces and a roof. Faces: +x (front), -x, +z, -z.
  function block(parent, x0, x1, z0, z1, y0, y1, o = {}) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0;
    if (!o.skipFront) wall(parent, d, h, x1, y0, (z0 + z1) / 2, PI / 2, stone(), o.frontHoles || []);
    wall(parent, d, h, x0, y0, (z0 + z1) / 2, -PI / 2);
    wall(parent, w, h, (x0 + x1) / 2, y0, z1, 0);
    wall(parent, w, h, (x0 + x1) / 2, y0, z0, PI);
    const roof = new T.Mesh(new T.BoxGeometry(w + .6, .5, d + .6), std('#a9a59c', .9)); roof.position.set((x0 + x1) / 2, y1 + .25, (z0 + z1) / 2); roof.castShadow = roof.receiveShadow = true; parent.add(roof);
    // parapet coping
    const cop = std('#c9c4b8', .8);
    for (const [cx, cz, cw, cd] of [[x1, (z0 + z1) / 2, .7, d + .7], [x0, (z0 + z1) / 2, .7, d + .7], [(x0 + x1) / 2, z1, w + .7, .7], [(x0 + x1) / 2, z0, w + .7, .7]]) { const c = new T.Mesh(new T.BoxGeometry(cw, 1.1, cd), cop); c.position.set(cx, y1 + .55, cz); c.castShadow = true; parent.add(c); }
  }

  // ------------------------------------------------------------------ the tower
  // Massing after Senate House: a broad podium, two set-back stages, a crown; the front rises sheer.
  const FRONT = 22;
  const BREACH = { z0: -6.5, z1: 4.5, y0: 84, y1: 93.5 };
  function tower(S, site) {
    const R = rng(1937);
    block(site, -22, FRONT, -36, 36, 0, 36);
    block(site, -17, FRONT, -26, 26, 36, 64);
    // The tower stage: its front has the breach the Hulk came out of.
    const hz = (BREACH.z0 + BREACH.z1) / 2, jag = [];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = 1 + (R() - .5) * .28; jag.push([hz + Math.cos(a) * (BREACH.z1 - BREACH.z0) / 2 * r, (BREACH.y0 + BREACH.y1) / 2 - 64 + Math.sin(a) * (BREACH.y1 - BREACH.y0) / 2 * r]); }
    // ShapeGeometry is in the wall's own frame: u along the wall (which for +x faces runs -z), v up from y0.
    block(site, -12, FRONT, -17, 17, 64, 112, { frontHoles: [jag.map(([z, y]) => [-z, y])] });
    block(site, -5, 15, -10, 10, 112, 124);
    // Vertical piers on the front: the Art Deco stripes that run to the top.
    const pier = std('#cbc6ba', .8);
    for (const zz of [-34, -26, -17, -10, 10, 17, 26, 34]) { const top = Math.abs(zz) > 26 ? 36 : Math.abs(zz) > 17 ? 64 : 112; const p = new T.Mesh(new T.BoxGeometry(.9, top, 1.4), pier); p.position.set(FRONT + .45, top / 2, zz); p.castShadow = true; site.add(p); }
    // Ground floor: a dark stone base, bronze doors in the centre, steps.
    const baseM = std('#7d7a72', .7), bronze = std('#4a3b25', .4, .7);
    const b = new T.Mesh(new T.BoxGeometry(.6, 6, 72), baseM); b.position.set(FRONT + .3, 3, 0); site.add(b);
    for (const zz of [-6, 0, 6]) { const d = new T.Mesh(new T.BoxGeometry(.4, 5, 4), bronze); d.position.set(FRONT + .65, 2.5, zz); site.add(d); }
    for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.BoxGeometry(1, .18, 20), baseM); s.position.set(FRONT + 1 + i, .09 + (3 - i) * .18, 0); s.receiveShadow = true; site.add(s); }
    // Inside the breach: a wrecked floor plate, slabs, fire glow.
    const slab = std('#7b7a76', .9), dark = std('#1e1d1c', .95);
    // The gutted room behind the hole: an inside-out box so every wall reads from within.
    const room = new T.Mesh(new T.BoxGeometry(14, 13, 18), std('#3a3733', .95, 0, { side: T.BackSide })); room.position.set(FRONT - 7.2, 88.5, hz); site.add(room);
    for (let i = 0; i < 14; i++) { const d = new T.Mesh(new T.BoxGeometry(.8 + R() * 1.4, .5 + R(), .8 + R()), std(R() < .5 ? '#55504a' : '#2a2725', .9)); d.position.set(FRONT - 2 - R() * 11, 84.6 + R() * .6, hz + (R() - .5) * 15); d.rotation.set(R(), R() * 3, R()); site.add(d); }
    for (const y of [84, 88, 92]) { const s = new T.Mesh(new T.BoxGeometry(8, .35, 13), slab); s.position.set(FRONT - 4, y, hz); s.rotation.z = (R() - .5) * .08; s.castShadow = true; site.add(s); }
    const glow = new T.PointLight('#ff9a4a', 4, 18, 2); glow.position.set(FRONT - 5, 86, hz); site.add(glow);
    K.glow({ add: o => site.add(o) }, '#ff8c3a', 4, FRONT - 3, 86.5, hz, .45);
    // Broken stone hanging round the hole, rebar.
    const rub = std('#c2bdb1', .9);
    for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 5.2 + R() * 1.4; const m = new T.Mesh(new T.BoxGeometry(.4 + R() * .9, .3 + R() * .8, .4 + R() * .9), rub); m.position.set(FRONT + .2 + R() * .5, 88.7 + Math.sin(a) * r * .85, hz + Math.cos(a) * r); m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = true; site.add(m); }
    // The slide: a gouge down the front from the breach, windows smashed out along it.
    const gouge = std('#5e5a53', 1);
    for (let y = 46; y < BREACH.y0; y += 1.6) { const g = new T.Mesh(new T.BoxGeometry(.15, 1.7, 2.2 + R() * 1.2), gouge); g.position.set(FRONT + .03, y, hz - 1 + Math.sin(y * .2) * .8); site.add(g); }
    for (let y = 48; y < 84; y += 4) for (const dz of [-3, 0, 3]) if (R() < .55) { const w = new T.Mesh(new T.BoxGeometry(.12, 2.4, 2.3), dark); w.position.set(FRONT + .07, y + 1, hz + dz - 1); site.add(w); }
    return hz;
  }

  // Smoke: soft sprites in a leaning column from the breach.
  function smoke(S, site, at) {
    const tx = tex(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
    const R = rng(44), puffs = [];
    for (const [col, n, size, op] of [['#5d5a56', 70, 16, .5], ['#8e8a84', 50, 24, .35], ['#3a3836', 30, 9, .6]]) {
      const pos = [];
      for (let i = 0; i < n; i++) { const t = R(); pos.push(at[0] + 2 + t * 22 + (R() - .5) * 6 * (1 + t), at[1] + t * 70 + (R() - .5) * 6, at[2] - t * 30 + (R() - .5) * 8 * (1 + t)); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      const p = new T.Points(g, new T.PointsMaterial({ color: col, size, map: tx, transparent: true, opacity: op, depthWrite: false })); site.add(p); puffs.push(p);
    }
    S.up(t => puffs.forEach((p, i) => { p.position.x = Math.sin(t * .1 + i) * 1.5; p.position.y = (t * .6 + i * 3) % 6 - 3; }));
  }

  // ------------------------------------------------------------------ people
  function hulk(S, site, x, y, z, o = {}) {
    const f = CH.figure({ add: c => site.add(c), up: S.up, label: () => {} }, 'hulk', x, z, { y, scale: 1.05, pose: o.pose || 'fall', ry: o.ry || 0, phase: o.phase || 0 });
    // ILM's Savage Hulk: greener, a smaller head, dirty; brown torn trousers.
    const skin = new Map(), pants = std('#4b3b2a', .95, 0), dirt = std('#3c3a2f', .95);
    f.traverse(m => {
      if (!m.isMesh || !m.material?.color) return;
      const h = m.material.color.getHexString();
      if (h === '394827') { if (!skin.has(m.material)) { const c = m.material.clone(); c.color.set('#4d6a2c'); skin.set(m.material, c); } m.material = skin.get(m.material); }
      else if (h === '392745') m.material = pants;
      else if (h === '211e22') m.material = dirt;
    });
    f.rig.head.scale.setScalar(.88);
    // Ragged trouser hems and a few dust patches.
    for (const k of f.rig.knees) for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.ConeGeometry(.05, .16, 4), pants); r.position.set((i - 2) * .05, -.2, (i % 2) * .04); r.rotation.x = PI; k.add(r); }
    return f;
  }

  function strand(site, a, b, r = .03) {
    const d = V(...b).sub(V(...a)), L = d.length();
    const m = new T.Mesh(new T.CylinderGeometry(r, r, L, 5), std('#eef0ea', .6, 0, { emissive: '#777', emissiveIntensity: .3 }));
    m.position.copy(V(...a).add(V(...b)).multiplyScalar(.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); site.add(m); return m;
  }

  // The fall: the Hulk tumbling backwards off the front, hauled by webbed slabs of the building; Spider-Man
  // dropping beside him with lines on the slabs.
  function fall(S, site, hz) {
    const R = rng(7);
    const H = hulk(S, site, FRONT + 4.2, 40, hz, { pose: 'fall', ry: -PI / 2 });
    H.rotation.z = .5; H.rotation.x = .2;
    const rub = std('#cbc6ba', .88), glass = std('#28323a', .15, .5);
    const slabs = [[FRONT + 6.5, 47, hz - 2.5, 2.2], [FRONT + 3.5, 49.5, hz + 2, 1.8], [FRONT + 8.5, 44, hz + 1.5, 1.4], [FRONT + 5, 52.5, hz - .5, 2.6]];
    for (const [x, y, z, s] of slabs) {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(R() * 2, R() * 3, R() * 2); site.add(g);
      const m = new T.Mesh(new T.BoxGeometry(s, s * .55, s * 1.3), rub); m.castShadow = true; g.add(m);
      const w = new T.Mesh(new T.BoxGeometry(s * .5, s * .56, s * .4), glass); w.position.x = s * .2; g.add(w);
      strand(site, [x, y, z], [FRONT + 4.2, 41.5, hz], .045);                         // webbed to him
    }
    // Spider-Man, head down off the face, lines up to two slabs.
    const sp = SC.roosevelt.fig({ add: c => site.add(c), up: S.up, label: () => {} }, 'spidey', FRONT + 9, hz + 5, { y: 0, pose: 'web-pull', scale: .93, phase: .3 });
    sp.position.y = 42.5; sp.rotation.set(0, -PI / 2 - .6, PI * .85);
    const a = V(), b = V();
    for (const [i, [x, y, z]] of [[0, slabs[0]], [1, slabs[2]]]) {
      const line = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 5), std('#eef0ea', .6, 0, { emissive: '#777', emissiveIntensity: .3 })); site.add(line);
      S.up(() => { sp.rig.hands[i].getWorldPosition(a); site.worldToLocal(a); b.set(x, y, z); const d = b.clone().sub(a), L = d.length(); line.position.copy(a).add(b).multiplyScalar(.5); line.scale.set(.02, L, .02); line.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
    }
    // Falling chips of stone round them.
    for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.BoxGeometry(.2 + R() * .4, .15 + R() * .3, .2 + R() * .4), rub); m.position.set(FRONT + 2 + R() * 10, 30 + R() * 30, hz + (R() - .5) * 12); m.rotation.set(R() * 3, R() * 3, R() * 3); site.add(m); }
    return { H, sp };
  }

  // Street: police and emergency vehicles nosed in at the foot of the building, light bars going, debris,
  // a cordon with onlookers (the crowd is inferred).
  function street(S, D, site, B, toW, hz) {
    const R = rng(12), bars = [];
    const veh = (x, z, ry, kind) => {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; site.add(g);
      const L = kind === 'fire' ? 11 : kind === 'ems' ? 6.6 : 5, W = kind === 'fire' ? 2.5 : 2.1, Hh = kind === 'fire' ? 3.1 : kind === 'ems' ? 2.7 : 1.5;
      const col = kind === 'fire' ? '#b3141b' : kind === 'ems' ? '#f2f2ee' : '#f4f6f8';
      const body = new T.Mesh(new T.BoxGeometry(L, Hh - .4, W), std(col, .35, .3)); body.position.y = .4 + (Hh - .4) / 2; body.castShadow = true; g.add(body);
      if (kind === 'nypd') { const cab = new T.Mesh(new T.BoxGeometry(2.6, .7, 1.9), std('#151a20', .1, .6)); cab.position.set(-.2, Hh + .25, 0); g.add(cab); const st = new T.Mesh(new T.BoxGeometry(L + .02, .25, W + .02), std('#1d3b8f', .5)); st.position.y = .95; g.add(st); }
      if (kind === 'ems') { const st = new T.Mesh(new T.BoxGeometry(L + .02, .3, W + .02), std('#c4161c', .5)); st.position.y = 1.3; g.add(st); }
      if (kind === 'fire') { const lad = new T.Mesh(new T.BoxGeometry(8, .3, .8), std('#c9ccd0', .3, .8)); lad.position.set(-.5, Hh + .4, 0); g.add(lad); }
      for (const [wx, wz] of [[L / 2 - 1, W / 2], [L / 2 - 1, -W / 2], [-L / 2 + 1, W / 2], [-L / 2 + 1, -W / 2]]) { const w = new T.Mesh(new T.CylinderGeometry(.38, .38, .3, 12), std('#141414', .8)); w.rotation.x = PI / 2; w.position.set(wx, .38, wz); g.add(w); }
      const top = kind === 'nypd' ? Hh + .65 : Hh + .05;
      for (const s of [-1, 1]) { const m = new T.MeshBasicMaterial({ color: s < 0 ? '#ff2020' : (kind === 'nypd' ? '#2a55ff' : '#ff2020') }); const l = new T.Mesh(new T.BoxGeometry(.3, .16, .6), m); l.position.set(kind === 'nypd' ? -.2 : L / 2 - .4, top, s * .45); g.add(l); bars.push([m, m.color.clone(), s, R() * TAU]); }
    };
    const lane = FRONT + 15;
    [[lane, hz - 26, .3, 'nypd'], [lane + 2, hz - 18, -.4, 'nypd'], [lane - 1, hz + 20, PI + .2, 'nypd'], [lane + 3, hz + 27, PI - .5, 'nypd'],
      [lane + 7, hz - 6, PI / 2 + .1, 'fire'], [lane + 4, hz + 9, -.1, 'ems'], [lane + 11, hz + 16, .5, 'nypd'], [lane + 10, hz - 22, PI / 2, 'ems'], [lane + 14, hz + 2, .2, 'nypd']]
      .forEach(([x, z, r, k]) => veh(x, z, r, k));
    const off = C('#1a0808');
    S.up(t => bars.forEach(([m, c, s, ph]) => m.color.copy(Math.sin(t * 9 + ph + (s > 0 ? PI : 0)) > 0 ? c : off)));
    // Rubble on the pavement under the front.
    const rub = std('#bdb8ac', .9), glass = std('#3a4650', .1, .6);
    for (let i = 0; i < 90; i++) { const s = .2 + R() * R() * 1.6; const m = new T.Mesh(new T.BoxGeometry(s, s * .6, s * 1.2), R() < .15 ? glass : rub); m.position.set(FRONT + 1.5 + R() * 9, s * .3, hz + (R() - .5) * 22); m.rotation.set(R() * .6, R() * 3, R() * .6); m.castShadow = true; site.add(m); }
    // Cordon and onlookers across the street (inferred).
    const tape = std('#f2c318', .6);
    const t = new T.Mesh(new T.BoxGeometry(44, .08, .04), tape); t.position.set(48, 1, -44); site.add(t);
    const people = { add: c => site.add(c), up: () => {}, label: () => {} };
    const outfits = ['casual', 'tailored', 'student', 'crew', 'mj'];
    for (let i = 0; i < 36; i++) CH.figure(people, 'civilian', 27 + R() * 42, -45.5 - R() * 4, { ry: (R() - .5) * .8, pose: R() < .2 ? 'watch' : 'stand', outfit: outfits[(R() * outfits.length) | 0], phase: R() * 3 });
    // Officers by the cars.
    for (let i = 0; i < 8; i++) { const f = CH.figure(people, 'civilian', lane - 3 + R() * 12, hz - 28 + R() * 56, { ry: -PI / 2 + (R() - .5) * 1.4, pose: R() < .4 ? 'watch' : 'stand', outfit: 'uniform', phase: R() * 3 });
      f.traverse(m => { if (m.isMesh && m.material?.color?.getHexString() === '645e48') m.material = std('#1d2a44', .8); }); }
  }

  // Planned loop (shared with the Roosevelt Island scene).
  const beats = (S, keys) => SC.roosevelt.beats(S, keys);

  SC.dodc = { at: [LAT, LON], r: 500, sky: 1500, build(S, D) {
    S.year = 2028; S.key = 'dodc'; S.season = 'summer';
    // 26 Federal Plaza's lot (its centroid in this frame) gives way to the DODC tower.
    const lot = [-3, -21];
    const site = new T.Group(); site.position.set(12, 0, -8); site.rotation.y = -.57; S.add(site); site.updateMatrixWorld(true);
    const toW = (x, y, z) => V(x, y, z).applyMatrix4(site.matrixWorld).toArray();
    const B = base(S, D, 'bndMorning', { cut: [[lot[0], lot[1], 30]], shadow: 260, at: [12, 40, -8] });
    const hz = tower(S, site);
    smoke(S, site, [FRONT + 1, 90, hz]);
    const { H, sp } = fall(S, site, hz);
    street(S, D, site, B, toW, hz);

    const lab = (t, x, y, z) => S.label(t, ...toW(x, y, z));
    lab('Department of Damage Control', 0, 132, 0);
    lab('The Savage Hulk', FRONT + 4, 46, hz);
    lab('Spider-Man', FRONT + 9, 44, hz + 5);

    // Wide from over Foley Square; along the front to the fall; down among the patrol cars; back.
    const WIDE = [toW(185, 78, 30), toW(FRONT, 56, 0), 42];
    const FALL = [toW(FRONT + 13, 44.5, hz + 9), toW(FRONT + 5.5, 42.5, hz + 3), 46];
    const STREET = [toW(72, 2, -22), toW(FRONT + 6, 22, hz + 2), 58];
    const BREACH_V = [toW(FRONT + 40, 92, hz - 30), toW(FRONT, 88, hz), 36];
    S.cam = cam(...WIDE);
    S.hero = cam(...FALL);
    if (q.get('cam')) { const c = q.get('cam').split('_').map(Number); S.cam = cam(toW(c[0], c[1], c[2]), toW(c[3], c[4], c[5]), c[6] || 42); }
    S.camPlanned = true; S.near = .3;
    if (q.get('beat') === 'off' || q.get('cam')) { S.swing = .5; return; }
    beats(S, [[0, WIDE], [10, WIDE], [17, BREACH_V], [25, BREACH_V], [31, FALL], [43, FALL], [50, STREET], [61, STREET], [70, WIDE]]);
  } };
})();
