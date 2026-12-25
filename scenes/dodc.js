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
  const { base, cam, P } = SC._h;
  const PI = Math.PI, TAU = PI * 2;
  const V = (...p) => new T.Vector3(...p);
  const q = new URLSearchParams(location.search);
  const LAT = 40.7154, LON = -74.0044;

  // Clear late-summer morning; the sun low in the east-southeast, lighting the front. Declared for the
  // shared lighting; the scene adds no global lights of its own.
  P.bndMorning = { tod: 'morning', weather: 'clear',
    sky: { top: '#3f78b8', mid: '#c9dbe8', bot: '#a6b2bb', sun: [.78, .32, .28], sunCol: '#fff0d6', fog: '#bfcdd8', near: 900, far: 7000 },
    li: { sky: '#dce8f3', ground: '#4d473d', hemi: .95, sunCol: '#ffecd0', sun: 2.1, dir: [.78, .42, .3] }, lit: .1, exp: 1,
  };

  // ------------------------------------------------------------------ Portland stone
  // One facade tile is 6 m (two bays) by 8 m (two floors). Portland stone weathers grey with darker
  // streaks under every ledge. Three window patterns after Senate House: tall paired lights in recessed
  // channels between the piers (main), small square lights (the crown), tall framed windows (the base).
  const TW = 6, TH = 8;
  const maps = {};
  function stoneGround(g, w, h, seed) {
    const R = rng(seed);
    g.fillStyle = '#a6a5a0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 70; i++) { g.fillStyle = `rgba(${R() < .55 ? '70,68,62' : '225,222,212'},${.035 + R() * .05})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2); }
    // Weathering streaks.
    for (let i = 0; i < 18; i++) { const x = R() * w, y0 = R() * h, L = 20 + R() * 90; const gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, 'rgba(60,60,58,.18)'); gr.addColorStop(1, 'rgba(60,60,58,0)'); g.fillStyle = gr; g.fillRect(x, y0, 2 + R() * 5, L); }
    // Ashlar courses.
    g.strokeStyle = 'rgba(70,68,62,.28)'; g.lineWidth = 1;
    for (let y = 0; y <= h; y += h / 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }
  function facadeMap(kind) {
    if (maps[kind]) return maps[kind];
    const m = tex(cv(256, 341, g => {
      stoneGround(g, 256, 341, kind.length * 7);
      const glass = (x, y, w, h) => {
        g.fillStyle = '#7f7b72'; g.fillRect(x - 3, y - 3, w + 6, h + 6);              // reveal
        g.fillStyle = '#233039'; g.fillRect(x, y, w, h);
        const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(170,200,225,.35)'); gr.addColorStop(.5, 'rgba(170,200,225,.05)'); gr.addColorStop(1, 'rgba(170,200,225,.2)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = '#3d4446'; for (let k = 1; k < 3; k++) g.fillRect(x, y + h * k / 3 - 1, w, 2); g.fillRect(x + w / 2 - 1, y, 2, h);
        g.fillStyle = 'rgba(40,40,38,.25)'; g.fillRect(x - 3, y + h + 3, w + 6, 10);     // drip stain under the sill
      };
      for (let b = 0; b < 2; b++) for (let f = 0; f < 2; f++) {
        const bx = b * 128, fy = f * 170.5;
        if (kind === 'main') {
          g.fillStyle = '#8f8b81'; g.fillRect(bx + 26, fy, 76, 170.5);                 // recessed channel
          glass(bx + 32, fy + 24, 28, 104); glass(bx + 68, fy + 24, 28, 104);
          g.fillStyle = '#9b978d'; g.fillRect(bx + 30, fy + 140, 68, 24);               // spandrel
          g.strokeStyle = 'rgba(60,58,54,.45)'; g.lineWidth = 2;                        // fluted relief
          for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(bx + 36 + k * 11, fy + 143); g.lineTo(bx + 36 + k * 11, fy + 161); g.stroke(); }
        } else if (kind === 'square') {
          glass(bx + 44, fy + 52, 40, 44);
        } else {
          glass(bx + 30, fy + 18, 68, 140);
          g.fillStyle = '#4a3b25'; g.fillRect(bx + 30, fy + 84, 68, 5);                 // bronze transom
        }
      }
    }));
    m.wrapS = m.wrapT = T.RepeatWrapping;
    return (maps[kind] = m);
  }
  // A chevron frieze for the ornament bands at each setback.
  function friezeMap() {
    if (maps.frieze) return maps.frieze;
    const m = tex(cv(256, 64, g => {
      stoneGround(g, 256, 64, 31);
      g.fillStyle = 'rgba(50,48,44,.35)';
      for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 16, 14); g.lineTo(x + 32, 54); g.lineTo(x + 26, 54); g.lineTo(x + 16, 28); g.lineTo(x + 6, 54); g.fill(); }
      g.fillStyle = 'rgba(255,255,250,.18)'; g.fillRect(0, 4, 256, 4); g.fillStyle = 'rgba(40,40,38,.3)'; g.fillRect(0, 58, 256, 4);
    }));
    m.wrapS = m.wrapT = T.RepeatWrapping;
    return (maps.frieze = m);
  }
  const mats = {};
  const stoneMat = kind => mats[kind] || (mats[kind] = std('#9d9c98', .86, 0, { map: facadeMap(kind) }));
  const pierMat = () => mats.pier || (mats.pier = std('#8f8b83', .84, 0, { map: (() => { const m = tex(cv(64, 256, g => stoneGround(g, 64, 256, 77))); m.wrapS = m.wrapT = T.RepeatWrapping; return m; })() }));
  const friezeMat = () => mats.frieze || (mats.frieze = std('#9d9c98', .82, 0, { map: friezeMap() }));

  // A wall plane; UVs in tiles so the map repeats at true size. Holes are in the wall's own (u, v) frame.
  function wall(parent, w, h, x, y, z, ry, m, holes = [], tw = TW, th = TH) {
    const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([a, b]) => new T.Vector2(a, b)));
    for (const hole of holes) s.holes.push(new T.Path(hole.map(([u, v]) => new T.Vector2(u, v))));
    const g = new T.ShapeGeometry(s);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / tw, pos.getY(i) / th);
    const me = new T.Mesh(g, m); me.position.set(x, y, z); me.rotation.y = ry; me.castShadow = me.receiveShadow = true; parent.add(me); return me;
  }
  // Piers collected for one instanced draw.
  const piers = [];
  // A block: four faces, roof, frieze band and coping; piers every 6 m on every face.
  function block(parent, x0, x1, z0, z1, y0, y1, o = {}) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0, kind = o.kind || 'main';
    const faces = [[d, x1, (z0 + z1) / 2, PI / 2, 'x1'], [d, x0, (z0 + z1) / 2, -PI / 2, 'x0'], [w, (x0 + x1) / 2, z1, 0, 'z1'], [w, (x0 + x1) / 2, z0, PI, 'z0']];
    for (const [len, cx, cz, ry, id] of faces) {
      if (o.base && y0 === 0) {
        wall(parent, len, 8, cx, 0, cz, ry, stoneMat('base'));
        wall(parent, len, h - 8, cx, 8, cz, ry, stoneMat(kind), id === 'x1' ? (o.frontHoles || []).map(hh => hh.map(([u, v]) => [u, v - 8])) : []);
      } else wall(parent, len, h, cx, y0, cz, ry, stoneMat(kind), id === 'x1' ? (o.frontHoles || []) : []);
      // Frieze band just under the parapet.
      const fz = wall(parent, len + .02, 1.6, cx, y1 - 1.6, cz, ry, friezeMat(), [], 8, 1.6);
      fz.position.add(V(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(.06));
      // Piers.
      const n = Math.floor(len / 6);
      for (let i = 0; i <= n; i++) {
        const u = -len / 2 + (len - n * 6) / 2 + i * 6;
        const nx = Math.sin(ry), nz = Math.cos(ry), tx = Math.cos(ry), tz = -Math.sin(ry);
        const px = cx + nx * .25 + tx * u, pz = cz + nz * .25 + tz * u;
        const cut = o.pierCut && id === 'x1' ? o.pierCut(pz) : null;
        if (cut) { piers.push([px, y0, pz, ry, cut[0] - y0]); piers.push([px, cut[1], pz, ry, y1 - 1.6 - cut[1]]); }
        else piers.push([px, y0 + (o.base && y0 === 0 ? 8 : 0), pz, ry, y1 - 1.6 - y0 - (o.base && y0 === 0 ? 8 : 0)]);
      }
    }
    const roof = new T.Mesh(new T.BoxGeometry(w - .2, .4, d - .2), std('#8d8a84', .95)); roof.position.set((x0 + x1) / 2, y1 + .2, (z0 + z1) / 2); roof.receiveShadow = true; parent.add(roof);
    const cop = std('#97938b', .8);
    for (const [cx, cz, cw, cd] of [[x1, (z0 + z1) / 2, .8, d + .8], [x0, (z0 + z1) / 2, .8, d + .8], [(x0 + x1) / 2, z1, w + .8, .8], [(x0 + x1) / 2, z0, w + .8, .8]]) { const c = new T.Mesh(new T.BoxGeometry(cw, .9, cd), cop); c.position.set(cx, y1 + .45, cz); c.castShadow = true; parent.add(c); }
  }
  function finishPiers(parent) {
    const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
    const m = new T.InstancedMesh(g, pierMat(), piers.length), M = new T.Matrix4(), Q = new T.Quaternion();
    piers.forEach(([x, y, z, ry, h], i) => { Q.setFromAxisAngle(V(0, 1, 0), ry); M.compose(V(x, y, z), Q, V(1.1, Math.max(.01, h), .5)); m.setMatrixAt(i, M); });
    m.castShadow = m.receiveShadow = true; parent.add(m);
  }

  // ------------------------------------------------------------------ the tower
  // Massing after Senate House: a broad podium, two set-back stages, a crown of fins; the front rises sheer.
  const FRONT = 22;
  const BREACH = { z0: -6.5, z1: 4.5, y0: 84, y1: 93.5 };
  function tower(S, site) {
    const R = rng(1937);
    const hz = (BREACH.z0 + BREACH.z1) / 2;
    block(site, -22, FRONT, -36, 36, 0, 36, { base: true });
    block(site, -17, FRONT, -26, 26, 36, 64);
    const jag = [];
    for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 1 + (R() - .5) * .3; jag.push([hz + Math.cos(a) * (BREACH.z1 - BREACH.z0) / 2 * r, (BREACH.y0 + BREACH.y1) / 2 - 64 + Math.sin(a) * (BREACH.y1 - BREACH.y0) / 2 * r]); }
    // u along a +x face runs toward -z.
    block(site, -12, FRONT, -17, 17, 64, 112, { frontHoles: [jag.map(([z, y]) => [-z, y])], pierCut: z => z > BREACH.z0 - .6 && z < BREACH.z1 + .6 ? [BREACH.y0 - .6, BREACH.y1 + .6] : null });
    block(site, -5, 15, -10, 10, 112, 124, { kind: 'square' });
    // Crown: fins and a lantern stage.
    const fin = std('#918d85', .82);
    for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { const f = new T.Mesh(new T.BoxGeometry(.7, 9, 1.6), fin); f.position.set(5 + i * 2.6, 128.5, s * 10.4); f.castShadow = true; site.add(f); }
    block(site, 0, 10, -5, 5, 124, 133, { kind: 'square' });
    piers.length && finishPiers(site);
    // Entrance: a tall portal with bronze screen, a dark granite base course, steps.
    const gran = std('#5d5b57', .45, .05), bronze = std('#5a4528', .38, .75);
    const plinth = new T.Mesh(new T.BoxGeometry(.5, 1.2, 72), gran); plinth.position.set(FRONT + .25, .6, 0); site.add(plinth);
    const portal = new T.Mesh(new T.BoxGeometry(.9, 12, 12), std('#97938b', .8)); portal.position.set(FRONT + .45, 6, 0); site.add(portal);
    const screen = new T.Mesh(new T.BoxGeometry(.3, 10, 9), bronze); screen.position.set(FRONT + .95, 5.2, 0); site.add(screen);
    for (let i = -4; i <= 4; i++) { const m = new T.Mesh(new T.BoxGeometry(.12, 10, .12), std('#2b2219', .4, .6)); m.position.set(FRONT + 1.12, 5.2, i); site.add(m); }
    for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.BoxGeometry(1, .18, 16), gran); s.position.set(FRONT + 1.4 + i, .09 + (3 - i) * .18, 0); s.receiveShadow = true; site.add(s); }
    // The gutted room behind the breach: inside-out so every wall reads from within; floor plates, fire.
    const room = new T.Mesh(new T.BoxGeometry(14, 13, 18), std('#3a3733', .95, 0, { side: T.BackSide })); room.position.set(FRONT - 7.2, 88.5, hz); site.add(room);
    for (let i = 0; i < 16; i++) { const d = new T.Mesh(new T.BoxGeometry(.8 + R() * 1.4, .5 + R(), .8 + R()), std(R() < .5 ? '#55504a' : '#2a2725', .9)); d.position.set(FRONT - 2 - R() * 11, 84.6 + R() * .6, hz + (R() - .5) * 15); d.rotation.set(R(), R() * 3, R()); site.add(d); }
    for (const y of [84, 88, 92]) { const s = new T.Mesh(new T.BoxGeometry(8, .35, 13), std('#7b7a76', .9)); s.position.set(FRONT - 4, y, hz); s.rotation.z = (R() - .5) * .08; s.castShadow = true; site.add(s); }
    const glow = new T.PointLight('#ff9a4a', 4, 18, 2); glow.position.set(FRONT - 5, 86, hz); site.add(glow);
    K.glow({ add: o => site.add(o) }, '#ff8c3a', 3.5, FRONT - 3, 86.5, hz, .4);
    // Broken stone and bent rebar round the hole.
    const rub = std('#8a857c', .9), rust = std('#6b3d22', .7, .4);
    for (let i = 0; i < 30; i++) { const a = R() * TAU, r = 5.2 + R() * 1.2; const m = new T.Mesh(rockGeo(.5 + R() * .9, .3 + R() * .7, .4 + R() * .8, R), rub); m.position.set(FRONT + .2 + R() * .4, 88.7 + Math.sin(a) * r * .85, hz + Math.cos(a) * r); m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = true; site.add(m); }
    for (let i = 0; i < 14; i++) { const a = R() * TAU, r = 5 + R() * .6; const p0 = V(FRONT, 88.7 + Math.sin(a) * r * .85, hz + Math.cos(a) * r); rebar(site, p0, V(R() * 1.6, (R() - .5) * 1.2, (R() - .5) * 1.2), rust, R); }
    return hz;
  }

  // ------------------------------------------------------------------ broken stone
  // A rough lump: a subdivided box with every vertex pushed about, one face kept flat if asked.
  function rockGeo(w, h, d, R, flatFront = false) {
    const g = new T.BoxGeometry(w, h, d, flatFront ? 5 : 3, flatFront ? 4 : 3, 2), p = g.attributes.position, a = Math.min(w, h, d) * (flatFront ? .3 : .28);
    const key = new Map();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
      if (!key.has(k)) {
        const front = flatFront && z > d / 2 - 1e-4, edge = Math.abs(x) > w / 2 - 1e-4 || Math.abs(y) > h / 2 - 1e-4;
        // A facade chunk keeps its dressed face and back flat; the broken edges are jagged.
        const back = flatFront && z < -d / 2 + 1e-4;
        key.set(k, front || back ? [edge ? (R() - .5) * a * 1.4 : 0, edge ? (R() - .5) * a * 1.4 : 0, back && edge ? (R() - .5) * a * .6 : 0] : [(R() - .5) * a * 2, (R() - .5) * a * 2, (R() - .5) * a * (flatFront ? .4 : 2)]);
      }
      const o = key.get(k); p.setXYZ(i, x + o[0], y + o[1], z + o[2]);
    }
    g.computeVertexNormals(); return g;
  }
  function rebar(parent, p0, dir, m, R) {
    const pts = [p0.clone()], n = 4;
    for (let i = 1; i <= n; i++) pts.push(p0.clone().addScaledVector(dir, i / n).add(V((R() - .5) * .15, -((i / n) ** 2) * .3, (R() - .5) * .15)));
    const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 8, .02, 5), m); parent.add(t); return t;
  }
  // A torn-off piece of the facade: a Portland-stone slab whose outer face still carries a window and its
  // frame, broken edges all round, rebar sticking out, dust streaming behind it.
  let dustTex = null;
  function chunk(parent, x, y, z, w, h, d, seed, rot) {
    const R = rng(seed), g = new T.Group(); g.position.set(x, y, z); g.rotation.set(...rot); parent.add(g);
    const geo = rockGeo(w, h, d, R, true);
    // UVs on the outer face so the facade map lands at true size.
    const uv = geo.attributes.uv, pos = geo.attributes.position, nrm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / TW + .1, (pos.getY(i) + h / 2) / TH + .2);
    const broken = std('#9a958b', .95, 0, { map: (() => { const m = tex(cv(64, 64, gg => stoneGround(gg, 64, 64, seed))); return m; })() });
    const mesh = new T.Mesh(geo, [broken, broken, broken, broken, stoneMat('main'), broken]); mesh.castShadow = true; g.add(mesh);
    // Window frame and cracked glass on the outer face.
    const fr = std('#3d4446', .4, .6), gl = new T.MeshStandardMaterial({ color: '#4a5d6b', roughness: .1, metalness: .4, transparent: true, opacity: .75 });
    const fw = Math.min(w * .45, 1.2), fh = Math.min(h * .7, 2.2), fx = (R() - .5) * w * .2;
    for (const [bx, by, bw, bh] of [[fx, fh / 2, fw + .12, .08], [fx, -fh / 2, fw + .12, .08], [fx - fw / 2, 0, .08, fh], [fx + fw / 2, 0, .08, fh], [fx, 0, .05, fh]]) { const b = new T.Mesh(new T.BoxGeometry(bw, bh, .1), fr); b.position.set(bx, by, d / 2 + .02); g.add(b); }
    const pane = new T.Mesh(new T.PlaneGeometry(fw * .48, fh * .9), gl); pane.position.set(fx - fw / 4, 0, d / 2 + .01); g.add(pane);
    const rust = std('#6b3d22', .7, .4);
    for (let i = 0; i < 5; i++) { const s = R() < .5 ? -1 : 1; rebar(g, V(s * w / 2 * .9, (R() - .5) * h * .8, (R() - .5) * d * .5), V(s * (.4 + R() * .6), (R() - .5) * .5, (R() - .5) * .4), rust, R); }
    // Dust trail: sprites strung out above (it is falling).
    dustTex = dustTex || tex(cv(64, 64, gg => { const r = gg.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = r; gg.fillRect(0, 0, 64, 64); }));
    const pts = [];
    for (let i = 0; i < 26; i++) { const t = R(); pts.push(x + (R() - .5) * w * (1 + t * 2), y + h * .4 + t * t * 9, z + (R() - .5) * w * (1 + t * 2)); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    parent.add(new T.Points(pg, new T.PointsMaterial({ color: '#d9d2c2', size: 1.8, map: dustTex, transparent: true, opacity: .38, depthWrite: false })));
    return g;
  }

  // ------------------------------------------------------------------ the Savage Hulk
  // Built here at 2.75 m (ILM's 9 ft stand-in). Massive chest, traps rising to the jaw, long arms, short
  // heavy legs, a small head with a heavy brow and jaw, dark hair, ragged brown trousers, bare dirty feet.
  // Joints are groups so the pose is set by rotation; ellipsoid muscles over lathed limbs.
  function skinTex() {
    if (maps.skin) return maps.skin;
    const m = tex(cv(256, 256, g => {
      const R = rng(61);
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '40,40,40' : '210,210,210'},${.08 + R() * .1})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); }
      g.strokeStyle = 'rgba(240,240,240,.55)'; g.lineWidth = 2.2;
      for (let i = 0; i < 14; i++) { let x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 30; y += 14 + R() * 18; g.lineTo(x, y); } g.stroke(); }
    }), false);
    m.wrapS = m.wrapT = T.RepeatWrapping; m.repeat.set(3, 3);
    return (maps.skin = m);
  }
  function hulkFigure() {
    const skin = std('#3d5a1f', .58, 0, { bumpMap: skinTex(), bumpScale: .012 });
    const dirty = std('#33401f', .8, 0, { bumpMap: skinTex(), bumpScale: .015 });
    const vein = std('#35511d', .55);
    const pants = std('#4a3626', .95, 0, { bumpMap: skinTex(), bumpScale: .006 });
    const hair = std('#1a1815', .8), lip = std('#5a2a24', .7), tooth = std('#e8e2cf', .4), eyeM = std('#20301a', .3);
    const ball = new T.SphereGeometry(1, 20, 14);
    const G = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const ell = (p, m, [x, y, z], [a, b, c], [rx, ry, rz] = [0, 0, 0]) => { const e = new T.Mesh(ball, m); e.position.set(x, y, z); e.scale.set(a, b, c); e.rotation.set(rx, ry, rz); e.castShadow = true; p.add(e); return e; };
    const limb = (p, m, len, radii, flat = 1) => { const pts = [[0, 0], ...radii, [1, 0]].map(([t, r]) => new T.Vector2(r, -t * len)).reverse(); const l = new T.Mesh(new T.LatheGeometry(pts, 18), m); l.scale.z = flat; l.castShadow = true; p.add(l); return l; };
    const veinOn = (p, pts, r = .009) => { const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a => V(...a))), 12, r, 5), vein); p.add(t); };

    const root = new T.Group();
    const hips = G(root, 0, 1.2, 0);
    ell(hips, pants, [0, -.04, 0], [.44, .26, .31]);
    ell(hips, pants, [0, .1, -.04], [.42, .14, .3]);
    const spine = G(hips, 0, .12, 0);
    ell(spine, skin, [0, .14, .04], [.38, .3, .28]);                          // abdomen
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) ell(spine, skin, [s * .075, .06 + r * .1, .28 - r * .01], [.07, .05, .035]);   // abs
    for (const s of [-1, 1]) ell(spine, skin, [s * .3, .12, .02], [.13, .22, .2]);   // obliques
    const chest = G(spine, 0, .36, 0);
    ell(chest, skin, [0, .14, -.02], [.52, .42, .37]);                        // rib cage
    ell(chest, skin, [0, .2, -.24], [.44, .38, .17]);                         // back
    ell(chest, skin, [0, .5, -.12], [.2, .14, .16]);                          // trapezius centre
    for (const s of [-1, 1]) {
      ell(chest, skin, [s * .2, .27, .25], [.27, .18, .14], [.1, 0, s * .22]);  // pectorals
      ell(chest, skin, [s * .43, .04, -.08], [.2, .38, .26], [0, 0, s * .12]);  // lats
      ell(chest, skin, [s * .25, .5, -.1], [.3, .17, .21], [0, 0, s * .5]);     // traps
      for (let k = 0; k < 3; k++) ell(chest, skin, [s * .44, .02 + k * .09, .14], [.06, .04, .05]);   // serratus
    }
    const neck = G(chest, 0, .6, .02);
    limb(neck, skin, .16, [[0, .18], [.5, .17], [1, .15]]);
    for (const s of [-1, 1]) ell(neck, skin, [s * .07, .07, .07], [.05, .11, .05], [.3, 0, s * .3]);
    const head = G(neck, 0, .1, .04);
    ell(head, skin, [0, .15, -.01], [.118, .13, .135]);                       // cranium
    ell(head, skin, [0, .205, .1], [.125, .038, .05], [.15, 0, 0]);           // brow ridge
    for (const s of [-1, 1]) ell(head, skin, [s * .03, .225, .115], [.035, .02, .025], [0, 0, s * .5]);  // furrow
    for (const s of [-1, 1]) ell(head, skin, [s * .08, .13, .08], [.045, .035, .04]);   // cheekbones
    ell(head, skin, [0, .14, .14], [.03, .035, .03]);                         // nose
    for (const s of [-1, 1]) { ell(head, eyeM, [s * .045, .17, .118], [.017, .012, .01]); ell(head, skin, [s * .118, .15, -.01], [.02, .035, .025]); }
    const jaw = G(head, 0, .1, .02);
    ell(jaw, skin, [0, -.035, .05], [.125, .07, .1]);                         // jaw
    ell(jaw, skin, [0, -.05, .12], [.06, .045, .04]);                         // chin
    ell(head, lip, [0, .07, .12], [.06, .028, .03]);                          // open mouth
    for (let i = -3; i <= 3; i++) { const t = new T.Mesh(new T.BoxGeometry(.012, .016, .01), tooth); t.position.set(i * .014, .088, .135); head.add(t); const b = t.clone(); b.position.y = .053; head.add(b); }
    jaw.rotation.x = .28;
    // Hair: a cap and ragged tufts.
    ell(head, hair, [0, .215, -.03], [.125, .085, .14]);
    const RH = rng(5);
    for (let i = 0; i < 18; i++) { const a = RH() * TAU, e = .15 + RH() * .9, dir = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) - .35).normalize(); const c = new T.Mesh(new T.ConeGeometry(.032, .1, 5), hair); c.position.set(dir.x * .11, .2 + dir.y * .07, -.03 + dir.z * .12); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir); head.add(c); }

    const arms = [], legs = [];
    for (const s of [-1, 1]) {
      const sh = G(chest, s * .6, .42, -.02);
      ell(sh, skin, [s * .04, 0, 0], [.23, .21, .23]);                        // deltoid
      limb(sh, skin, .64, [[0, .19], [.25, .2], [.6, .17], [.9, .14], [1, .13]]);
      ell(sh, skin, [0, -.28, .08], [.14, .19, .13]);                         // biceps
      ell(sh, skin, [0, -.26, -.08], [.14, .21, .13]);                        // triceps
      veinOn(sh, [[s * .05, -.12, .2], [s * .03, -.25, .21], [s * .06, -.4, .18], [s * .04, -.55, .14]]);
      const el = G(sh, 0, -.64, 0);
      limb(el, skin, .62, [[0, .15], [.22, .17], [.55, .14], [.85, .1], [1, .09]], .9);
      ell(el, skin, [0, -.16, .05], [.125, .18, .11]);                        // flexors
      ell(el, skin, [s * .05, -.14, -.04], [.1, .17, .1]);                    // extensors
      veinOn(el, [[0, -.05, .16], [s * .03, -.2, .165], [-s * .01, -.35, .13], [s * .02, -.5, .1]]);
      veinOn(el, [[s * .06, -.1, .12], [s * .08, -.3, .1], [s * .05, -.5, .08]], .007);
      const wr = G(el, 0, -.62, 0);
      ell(wr, dirty, [0, -.1, 0], [.1, .12, .06]);                            // palm
      const fingers = [];
      for (let f = 0; f < 4; f++) {
        const f1 = G(wr, (f - 1.5) * .05, -.2, .01);
        limb(f1, dirty, .11, [[0, .03], [1, .027]]);
        const f2 = G(f1, 0, -.11, 0);
        limb(f2, dirty, .09, [[0, .027], [.8, .024], [1, .012]]);
        fingers.push([f1, f2]);
      }
      const th = G(wr, s * .09, -.06, .05); th.rotation.set(-.7, 0, s * .45);
      limb(th, dirty, .12, [[0, .033], [1, .022]]);
      arms.push({ sh, el, wr, fingers, th, s });
    }
    for (const s of [-1, 1]) {
      const th = G(hips, s * .24, -.02, 0);
      limb(th, pants, .6, [[0, .25], [.3, .26], [.7, .21], [1, .16]]);
      ell(th, pants, [0, -.25, .08], [.19, .25, .15]);                        // quads
      const kn = G(th, 0, -.6, 0);
      limb(kn, pants, .27, [[0, .17], [.6, .175], [1, .17]]);
      const RT = rng(s > 0 ? 3 : 4);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; const c = new T.Mesh(new T.ConeGeometry(.045, .08 + RT() * .1, 3), pants); c.position.set(Math.sin(a) * .16, -.3 - RT() * .04, Math.cos(a) * .16); c.rotation.x = PI; kn.add(c); }
      limb(kn, skin, .52, [[0, .15], [.3, .165], [.7, .12], [1, .09]]);
      ell(kn, skin, [0, -.3, -.07], [.11, .14, .1]);                          // calf below the hem
      const an = G(kn, 0, -.52, 0);
      ell(an, dirty, [0, -.04, .08], [.095, .065, .19]);                      // foot
      for (let t = 0; t < 4; t++) ell(an, dirty, [(t - 1.5) * .04, -.06, .25], [.022, .02, .03]);
      legs.push({ th, kn, an, s });
    }
    root.userData = { hips, spine, chest, neck, head, jaw, arms, legs };
    return root;
  }

  // ------------------------------------------------------------------ the fall
  // He is facing the wall, sliding: right hand clawed into the stone above, left raking the face, a knee
  // jammed against it; the webbed slabs below him are hauling him off.
  function fall(S, site, hz) {
    const R = rng(7);
    const H = hulkFigure(), u = H.userData;
    site.add(H);
    // Pose. Figure frame: +z forward, +x his left. His left side is to the wall, chest turned out to the
    // street: the left hand is clawed into the stone above him, the right arm flung out, roaring over his
    // shoulder at Spider-Man; the left foot scrabbles at the face, the right leg hangs.
    H.rotation.set(0, PI - .62, 0);
    u.hips.rotation.set(.18, 0, -.12);
    u.spine.rotation.set(.16, -.12, -.06); u.chest.rotation.set(.12, -.22, -.08);
    u.neck.rotation.set(.1, 0, 0); u.head.rotation.set(-.12, -.62, .08);
    const [aR, aL] = [u.arms[0], u.arms[1]];               // s = -1 (right), +1 (left)
    aL.sh.rotation.set(-.25, 0, 2.9); aL.el.rotation.set(-.45, 0, 0); aL.wr.rotation.set(-.5, 0, .15);
    aR.sh.rotation.set(-1.05, 0, -.85); aR.el.rotation.set(-.55, 0, 0); aR.wr.rotation.set(.35, 0, 0);
    for (const [f1, f2] of aL.fingers) { f1.rotation.x = -.75; f2.rotation.x = -1.05; }
    for (const [f1, f2] of aR.fingers) { f1.rotation.x = -.55; f2.rotation.x = -.8; }
    const [lR, lL] = [u.legs[0], u.legs[1]];
    lL.th.rotation.set(-.95, 0, .42); lL.kn.rotation.x = 1.45; lL.an.rotation.x = -.35;
    lR.th.rotation.set(.32, 0, -.14); lR.kn.rotation.x = .75; lR.an.rotation.x = .55;
    // Place him: the clawing left hand's fingertips in the face, nothing else through it.
    H.position.set(FRONT + 1.5, 41, hz);
    H.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(site.matrixWorld).invert(), M = new T.Matrix4(), bb = new T.Box3();
    let minX = Infinity;
    H.traverse(m => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); bb.copy(m.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); minX = Math.min(minX, bb.min.x); });
    H.position.x += FRONT + .02 - minX;
    H.updateMatrixWorld(true);
    const tip = V(); aL.fingers[1][1].localToWorld(tip.set(0, -.09, 0)); site.worldToLocal(tip);
    // Breathing tremor.
    S.up(t => { u.chest.scale.setScalar(1 + .012 * Math.sin(t * 2.4)); u.jaw.rotation.x = .26 + .05 * Math.sin(t * 5.1); });
    // Claw marks: four grooves from the hand up the face (he has slid down this far).
    const groove = std('#3b3935', 1), handTip = tip.clone(); handTip.x = FRONT;
    for (let f = 0; f < 4; f++) { const g = new T.Mesh(new T.BoxGeometry(.02, 14, .08), groove); g.position.set(FRONT + .012, handTip.y + 7.2, handTip.z + (f - 1.5) * .12 + Math.sin(f) * .03); site.add(g); }
    for (let y = handTip.y + 1; y < BREACH.y0; y += 2.2) { const d = new T.Mesh(rockGeo(.6, .5, .4, R), std('#6a665e', 1)); d.position.set(FRONT + .05, y, handTip.z + (R() - .5) * 1.8); d.scale.x = .2; site.add(d); }
    // The webbed slabs hanging below him, each on a taut line to his body.
    const hip = V(); u.hips.localToWorld(hip.set(0, 0, 0)); site.worldToLocal(hip);
    const knee = V(); lL.kn.localToWorld(knee.set(0, -.3, 0)); site.worldToLocal(knee);
    const silk = std('#eef0ea', .6, 0, { emissive: '#777', emissiveIntensity: .3 });
    const line = (a, b, r = .035) => { const d = b.clone().sub(a), L = d.length(); const m = new T.Mesh(new T.CylinderGeometry(r, r, L, 5), silk); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); site.add(m); };
    const slabs = [[FRONT + 3.4, hip.y - 4.2, hz - 1.6, 2.6, 1.8, 1.1, 11], [FRONT + 5.2, hip.y - 3.4, hz + 1.8, 2.1, 1.5, .9, 12], [FRONT + 2.6, hip.y - 6.8, hz + .8, 3, 2, 1.2, 13], [FRONT + 6.2, hip.y - 5.8, hz - 3.6, 1.6, 1.2, .8, 14]];
    const slabPos = [];
    slabs.forEach(([x, y, z, w, h, d, seed], i) => {
      chunk(site, x, y, z, w, h, d, seed, [(R() - .5) * .9, PI / 2 - .6 + (R() - .5) * .9, (R() - .5) * .9]);   // dressed face toward the street
      line(V(x, y + h * .4, z), i % 2 ? knee : hip, .04);
      slabPos.push(V(x, y, z));
    });
    // Spider-Man: same build as on Roosevelt Island, dropping head-first off the face beside him, both
    // lines on the slabs.
    const sp = SC.roosevelt.fig({ add: c => site.add(c), up: S.up, label: () => {} }, 'spidey', FRONT + 5.2, hz - 3, { y: 0, pose: 'web-pull', phase: .3 });
    sp.position.y = hip.y - 1; sp.rotation.set(.25, -PI / 2 - .35, PI * .78);
    const a = V(), b = V();
    [slabPos[1], slabPos[3]].forEach((sl, i) => {
      const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 5), silk); site.add(m);
      S.up(() => { sp.rig.hands[i].getWorldPosition(a); site.worldToLocal(a); b.copy(sl); const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(.02, L, .02); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
    });
    // Falling chips round them.
    const chip = std('#8c887f', .9);
    for (let i = 0; i < 46; i++) { const m = new T.Mesh(rockGeo(.25 + R() * .4, .2 + R() * .3, .2 + R() * .35, R), chip); m.position.set(FRONT + 1 + R() * 8, hip.y - 14 + R() * 26, hz + (R() - .5) * 12); m.rotation.set(R() * 3, R() * 3, R() * 3); site.add(m); }
    return { H, sp, hip };
  }

  // ------------------------------------------------------------------ vehicles
  // Side profile extruded across the width, glass band, wheels, light bar, livery.
  function profileBody(pts, width, m, bevel = .05) {
    const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    const g = new T.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    const me = new T.Mesh(g, m); me.castShadow = true; return me;
  }
  const liveryCache = {};
  function livery(kind) {
    if (liveryCache[kind]) return liveryCache[kind];
    const m = tex(cv(512, 128, g => {
      if (kind === 'nypd') {
        g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#16348a'; g.fillRect(0, 70, 512, 16); g.fillStyle = '#7fa6d9'; g.fillRect(0, 88, 512, 5);
        g.fillStyle = '#16348a'; g.font = 'bold 34px Arial, sans-serif'; g.fillText('NYPD', 300, 60);
        g.font = 'bold 12px Arial, sans-serif'; g.fillText('COURTESY  PROFESSIONALISM  RESPECT', 250, 110);
      } else if (kind === 'ems') {
        g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#c4161c'; g.fillRect(0, 74, 512, 20); g.fillStyle = '#f08a1c'; g.fillRect(0, 96, 512, 6);
        g.fillStyle = '#c4161c'; g.font = 'bold 30px Arial, sans-serif'; g.fillText('FDNY EMS', 180, 56);
      } else {
        g.fillStyle = '#b3141b'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 10);
        g.fillStyle = '#d9b44a'; g.font = 'bold 28px Georgia, serif'; g.fillText('F.D.N.Y.', 200, 70);
      }
    }));
    return (liveryCache[kind] = m);
  }
  function wheel(g, x, z, r = .38, w = .27) {
    const t = new T.Mesh(new T.CylinderGeometry(r, r, w, 18), std('#171717', .85)); t.rotation.x = PI / 2; t.position.set(x, r, z); g.add(t);
    const rim = new T.Mesh(new T.CylinderGeometry(r * .62, r * .62, w + .02, 12), std('#b8bcc0', .3, .8)); rim.rotation.x = PI / 2; rim.position.set(x, r, z); g.add(rim);
  }
  const bars = [];
  function lightBar(g, x, y, z, L = 1.3) {
    const base = new T.Mesh(new T.BoxGeometry(.35, .1, L), std('#151515', .5)); base.position.set(x, y, z); g.add(base);
    for (let i = 0; i < 4; i++) { const red = i % 2 === 0, m = new T.MeshBasicMaterial({ color: red ? '#ff2a2a' : '#2a5bff' }); const l = new T.Mesh(new T.BoxGeometry(.3, .1, L / 4 - .02), m); l.position.set(x, y + .1, z - L / 2 + L / 8 + i * L / 4); g.add(l); bars.push([m, m.color.clone(), i, Math.random() * 6]); }
  }
  function vehicle(parent, kind, x, z, ry) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    const glass = std('#1a2229', .08, .7), black = std('#1b1b1b', .6);
    if (kind === 'nypd') {
      // Police Interceptor Utility: 5.05 m.
      const body = profileBody([[-2.5, .32], [2.5, .32], [2.55, .78], [2.42, 1.02], [1.25, 1.12], [.45, 1.7], [-2.15, 1.72], [-2.5, 1.28], [-2.55, .78]], 1.98, std('#ffffff', .3, .3, { map: livery('nypd') }));
      body.geometry.attributes.uv && (() => { const uv = body.geometry.attributes.uv, p = body.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 2.6) / 5.2, (p.getY(i) - .3) / 1.45); })();
      g.add(body);
      const gh = profileBody([[1.2, 1.13], [.47, 1.66], [-2.1, 1.68], [-2.42, 1.3], [-2.38, 1.13]], 2.0, glass, .02); gh.position.y = .002; g.add(gh);
      const roof = new T.Mesh(new T.BoxGeometry(2.4, .06, 1.8), std('#f4f6f8', .3, .3)); roof.position.set(-.85, 1.72, 0); g.add(roof);
      const push = new T.Mesh(new T.BoxGeometry(.15, .5, 1.5), black); push.position.set(2.6, .7, 0); g.add(push);
      for (const s of [-1, 1]) { const hl = new T.Mesh(new T.BoxGeometry(.06, .12, .35), new T.MeshBasicMaterial({ color: '#fff6e0' })); hl.position.set(2.52, .92, s * .7); g.add(hl); const tl = new T.Mesh(new T.BoxGeometry(.06, .3, .12), new T.MeshBasicMaterial({ color: '#c41010' })); tl.position.set(-2.55, 1.1, s * .85); g.add(tl); }
      for (const [wx, wz] of [[1.5, .86], [1.5, -.86], [-1.5, .86], [-1.5, -.86]]) wheel(g, wx, wz, .37);
      lightBar(g, -.6, 1.78, 0, 1.4);
    } else if (kind === 'ems') {
      // Type III ambulance: van cab and a box body, 6.8 m.
      const cab = profileBody([[1.2, .42], [3.3, .42], [3.35, .9], [3.1, 1.25], [2.3, 1.45], [1.75, 2.2], [1.2, 2.25]], 2.1, std('#f4f4f0', .3, .3));
      g.add(cab);
      const ws = profileBody([[2.28, 1.47], [1.78, 2.15], [1.6, 2.15], [1.6, 1.47]], 2.12, glass, .02); g.add(ws);
      const box = new T.Mesh(new T.BoxGeometry(4.4, 2.35, 2.4), std('#ffffff', .35, .2, { map: livery('ems') })); box.position.set(-1.05, 1.62, 0); box.castShadow = true; g.add(box);
      for (const [wx, wz] of [[2.6, .95], [2.6, -.95], [-1.9, .95], [-1.9, -.95]]) wheel(g, wx, wz, .4);
      lightBar(g, 1.5, 2.3, 0, 1.6);
      for (const s of [-1, 1]) lightBar(g, -3.2, 2.82, s * 1.05, .3);
    } else {
      // FDNY pumper: tilt cab and a body of compartments, hose bed, ladders on the rack; 10.5 m.
      const red = std('#b3141b', .3, .35, { map: livery('fire') });
      const cab = profileBody([[2.6, .55], [5.2, .55], [5.25, 1.4], [5.15, 3.0], [2.6, 3.05]], 2.5, red); g.add(cab);
      const ws = profileBody([[5.16, 1.9], [5.12, 2.85], [3.6, 2.9], [3.6, 1.9]], 2.52, glass, .02); g.add(ws);
      const roofband = new T.Mesh(new T.BoxGeometry(2.6, .12, 2.5), std('#f4f4f0', .4)); roofband.position.set(3.9, 3.08, 0); g.add(roofband);
      const body = new T.Mesh(new T.BoxGeometry(7.6, 2.4, 2.5), std('#b3141b', .3, .35)); body.position.set(-1.2, 1.75, 0); body.castShadow = true; g.add(body);
      const door = std('#c4c8cc', .35, .8);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const d = new T.Mesh(new T.BoxGeometry(1.5, 1.6, .04), door); d.position.set(-4.3 + i * 1.75, 1.8, s * 1.26); g.add(d); for (let k = 0; k < 8; k++) { const r = new T.Mesh(new T.BoxGeometry(1.5, .02, .05), std('#8a8e92', .4, .7)); r.position.set(-4.3 + i * 1.75, 1.05 + k * .2, s * 1.27); g.add(r); } }
      const bed = new T.Mesh(new T.BoxGeometry(4, .35, 2.2), std('#2a2a2a', .8)); bed.position.set(-3, 3.12, 0); g.add(bed);
      for (const s of [-1, 1]) { const lad = new T.Mesh(new T.BoxGeometry(7, .12, .5), std('#d0d3d6', .3, .85)); lad.position.set(-1.4, 3.4, s * .7); g.add(lad); for (let k = 0; k < 18; k++) { const rg = new T.Mesh(new T.BoxGeometry(.05, .1, .5), std('#d0d3d6', .3, .85)); rg.position.set(-4.8 + k * .4, 3.4, s * .7); g.add(rg); } }
      const bump = new T.Mesh(new T.BoxGeometry(.35, .45, 2.5), std('#c4c8cc', .3, .85)); bump.position.set(5.35, .8, 0); g.add(bump);
      for (const [wx, wz] of [[4, 1.05], [4, -1.05], [-3.2, 1.05], [-3.2, -1.05], [-4.3, 1.05], [-4.3, -1.05]]) wheel(g, wx, wz, .5, .35);
      lightBar(g, 4.2, 3.15, 0, 2);
    }
    return g;
  }

  // ------------------------------------------------------------------ street
  function street(S, site, hz) {
    const R = rng(12);
    const lane = FRONT + 15;
    [[lane, hz - 26, .3, 'nypd'], [lane + 2, hz - 18, -.4, 'nypd'], [lane - 1, hz + 18, PI + .2, 'nypd'], [lane + 4, hz + 12, PI - .5, 'nypd'],
      [lane + 8, hz - 7, PI / 2 + .1, 'fire'], [lane + 5, hz + 5, -.1, 'ems'], [lane + 14, hz + 11, .5, 'nypd'], [lane + 13, hz - 21, PI / 2, 'ems'], [lane + 18, hz - 1, .2, 'nypd']]
      .forEach(([x, z, r, k]) => vehicle(site, k, x, z, r));
    const off = C('#1a0808');
    S.up(t => bars.forEach(([m, c, i, ph]) => m.color.copy(Math.sin(t * 8 + ph + i * PI / 2) > .2 ? c : off)));
    // Rubble on the pavement under the front.
    const rub = std('#8e8a81', .9), glass = std('#3a4650', .1, .6);
    for (let i = 0; i < 110; i++) { const s = .15 + R() * R() * 1.5; const m = new T.Mesh(rockGeo(s, s * .6, s * 1.1, R), R() < .12 ? glass : rub); m.position.set(FRONT + 1.5 + R() * 10, s * .25, hz + (R() - .5) * 24); m.rotation.y = R() * 3; m.castShadow = true; site.add(m); }
    // Cordon on the east side of the plaza: NYPD sawhorse barricades, tape, and the crowd behind them
    // (the crowd is inferred).
    const blue = std('#2a4fa8', .6), white = std('#f2f2ee', .6), tape = std('#f2c318', .55);
    const cx = 88;
    for (let z = -34; z <= 10; z += 2.6) {
      const b = new T.Group(); b.position.set(cx, 0, hz + z); site.add(b);
      const top = new T.Mesh(new T.BoxGeometry(.12, .3, 2.4), blue); top.position.y = 1.05; b.add(top);
      const st = new T.Mesh(new T.BoxGeometry(.13, .08, 2.4), white); st.position.set(0, 1.08, 0); b.add(st);
      for (const s of [-1, 1]) for (const k of [-1, 1]) { const leg = new T.Mesh(new T.BoxGeometry(.06, 1.1, .06), blue); leg.position.set(k * .2, .52, s * 1.05); leg.rotation.z = k * .18; b.add(leg); }
    }
    const tp = new T.Mesh(new T.BoxGeometry(.03, .08, 46), tape); tp.position.set(cx - 1.2, 1, hz - 12); site.add(tp);
    const people = { add: c => site.add(c), up: () => {}, label: () => {} };
    const outfits = ['casual', 'tailored', 'student', 'crew', 'mj', 'casual'];
    for (let i = 0; i < 46; i++) {
      const row = i % 3;
      CH.figure(people, 'civilian', cx + 1 + row * .8 + R() * .5, hz - 33 + R() * 42, { ry: -PI / 2 + (R() - .5) * .9, pose: R() < .3 ? 'watch' : R() < .4 ? 'gesture' : 'stand', outfit: outfits[(R() * outfits.length) | 0], phase: R() * 3 });
    }
    // Officers inside the cordon and by the cars.
    for (let i = 0; i < 10; i++) { const f = CH.figure(people, 'civilian', i < 5 ? cx - 2.5 - R() * 2 : lane - 3 + R() * 14, i < 5 ? hz - 30 + R() * 36 : hz - 22 + R() * 40, { ry: i < 5 ? PI / 2 + (R() - .5) * .6 : -PI / 2 + (R() - .5) * 1.4, pose: R() < .5 ? 'watch' : 'gesture', outfit: 'uniform', phase: R() * 3 });
      f.traverse(m => { if (m.isMesh && m.material?.color?.getHexString() === '645e48') m.material = std('#1d2a44', .8); }); }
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

  // Planned loop (shared with the Roosevelt Island scene).
  const beats = (S, keys) => SC.roosevelt.beats(S, keys);

  SC.dodc = { at: [LAT, LON], r: 500, sky: 1500, async build(S, D) {
    S.year = 2028; S.key = 'dodc'; S.season = 'summer';
    piers.length = 0; bars.length = 0;
    await SC._h.pause();
    // 26 Federal Plaza's lot (its centroid in this frame) gives way to the DODC tower.
    const lot = [-3, -21];
    const site = new T.Group(); site.position.set(12, 0, -8); site.rotation.y = -.57; S.add(site); site.updateMatrixWorld(true);
    const toW = (x, y, z) => V(x, y, z).applyMatrix4(site.matrixWorld).toArray();
    await SC._h.baseA(S, D, 'bndMorning', { cut: [[lot[0], lot[1], 30]], shadow: 260, at: [12, 40, -8] });
    await SC._h.pause();
    const hz = tower(S, site);
    await SC._h.pause();
    smoke(S, site, [FRONT + 1, 90, hz]);
    await SC._h.pause();
    const { hip } = fall(S, site, hz);
    await SC._h.pause();
    street(S, site, hz);

    const lab = (t, x, y, z) => S.label(t, ...toW(x, y, z));
    lab('Department of Damage Control', 0, 140, 0);
    lab('The Savage Hulk', FRONT + 2, hip.y + 3, hz);
    lab('Spider-Man', FRONT + 5.2, hip.y + 1, hz - 3);

    await SC._h.pause();
    // Wide from over Foley Square; the breach; close on the fall; behind the crowd at the cordon; back.
    const WIDE = [toW(185, 78, 30), toW(FRONT, 56, 0), 42];
    const BREACH_V = [toW(FRONT + 40, 92, hz - 30), toW(FRONT, 88, hz), 36];
    const FALL = [toW(FRONT + 9, hip.y + 1.6, hz - 9.5), toW(FRONT + 3, hip.y - 1.6, hz), 50];
    const FALL_C = [toW(FRONT + 4.6, hip.y + .9, hz - 3.4), toW(FRONT + 1.4, hip.y + .7, hz + .2), 50];
    const STREET = [toW(108, 3.2, hz - 9), toW(FRONT + 8, 22, hz - 2), 52];
    S.cam = cam(...WIDE);
    S.hero = cam(...FALL);
    if (q.get('cam')) { const c = q.get('cam').replace(/m/g, '-').split('_').map(Number); S.cam = cam(toW(c[0], c[1], c[2]), toW(c[3], c[4], c[5]), c[6] || 42); }
    S.camPlanned = true; S.near = .2;
    if (K.still && !q.get('cam')) {
      // One frame (the fall is already held): in the air a few metres off the stone face and just below them, looking
      // up along it: the hands dragging down the wall, the slabs on their lines, the figure hauling beside him, the
      // smoke from the breach above and the stone coming down with them.
      S.still = 2; S.swing = 0; S.maxPolar = PI * .78;
      S.cam = cam(toW(FRONT + 10.5, hip.y - 3.8, hz - 4.8), toW(FRONT + 2, hip.y - .4, hz + .3), 52); S.orbit = { az: [-.5, .35], dist: [.6, 2.4], polar: [1.0, PI * .72] };
      if (window.STK) {
        await SC._h.pause();
        const into = { add: o => site.add(o), up: S.up, scene: S.scene }, kk = STK.kit(into, { seed: 2028 }), Rk = kk.R, rn = kk.rnd;
        const stone = ['#8f8b82', '#a39e93', '#77736b', '#b5b0a4', '#5f5c56'];
        // stone torn off the face, falling with them: fist to suitcase size, thicker near the wall
        kk.small();
        for (let i = 0; i < 170; i++) { const x = FRONT + .3 + Rk() * Rk() * 9, y = hip.y + rn(-16, 14), z = hz + rn(-6, 6), sz = .08 + Rk() * Rk() * .55; if (Math.hypot(x - FRONT - 10.5, z - hz + 4.8) < 3.5) continue;
          kk.add('matte', Rk() < .6 ? 'rock' : 'tet', kk.pick(stone), x, y, z, sz * rn(.7, 1.5), sz * rn(.5, 1), sz * rn(.7, 1.3), rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
        // office paper and window glass out of the breach
        for (let i = 0; i < 120; i++) { const x = FRONT + .5 + Rk() * 12, y = hip.y + rn(-14, 22), z = hz + rn(-8, 8); if (Math.hypot(x - FRONT - 10.5, z - hz + 4.8) < 3.5) continue; kk.add('paint', 'quad', kk.pick(['#e8e4d8', '#f2efe6', '#d9d4c6']), x, y, z, .21, 1, .3, rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
        for (let i = 0; i < 90; i++) { const x = FRONT + .4 + Rk() * 6, y = hip.y + rn(-10, 16), z = hz + rn(-5, 5), g = rn(.05, .2); kk.add('glass', 'tri', '#bfd6e2', x, y, z, g, 1, g * rn(.8, 2), rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
        kk.big();
        // dust smeared down the face where he has slid, and trailing off the slabs
        const puffs = []; for (let i = 0; i < 16; i++) puffs.push([FRONT + .8 + Rk() * 1.5, hip.y + 2 + i * 1.6 + rn(-.5, .5), hz + rn(-1.5, 1.5), rn(2.2, 4.5), .7, .16]);
        for (let i = 0; i < 8; i++) puffs.push([FRONT + rn(2, 6), hip.y - rn(1, 6), hz + rn(-3, 2), rn(1.5, 3), .74, .12]);
        kk.smoke(puffs);
        kk.finish('dodc still', site);
        STK.hold(S);
      }
      return;
    }
    if (q.get('beat') === 'off' || q.get('cam')) { S.swing = .5; return; }
    beats(S, [[0, WIDE], [10, WIDE], [17, BREACH_V], [25, BREACH_V], [31, FALL], [43, FALL_C], [50, STREET], [61, STREET], [70, WIDE]]);
  } };
  // Static parts drawn merged once built (scenes.js batchScene); this entry replaces the shared wrapper.
  { const d = SC.dodc, f = d.build; d.build = async function (S, D) { await f.call(this, S, D); await SC._h?.pause?.(true); SC._h?.batchScene?.(S); }; }
})();
