// 616 NYC | Avengers Tower, 2015 (Avengers: Age of Ultron). The night of the party: the hammer game is over,
// a broken Iron Legion body has just limped into the lounge and the rest of the Legion is coming through the walls.
// Metres. Tower-local axes (as towers.js builds it): +x is the landing-deck nose (crosstown west), +z faces uptown,
// y is height above the street. The party floor is the glazed level over the hangar (218-232 m); this file cuts the
// tower's own facade away over the nose and the downtown side and builds the lounge and the lab inside it.
(() => {
  'use strict';
  const { T, std, emis, rng, ll, GRID, glow } = K;
  const { base, cam, P } = SC._h;
  const pi = Math.PI, tau = pi * 2;
  const v = (x, y, z) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // Time of day and weather (the film): a clear night. Global light, fog and exposure come from the shared 'night' preset.

  const F = 218.17;          // structural floor of the party level (top of the tower's slab)
  const FL = F + .45;        // finished floor of the lounge (the seating pit drops back to F)
  const MEZ = 224.6;         // lab mezzanine slab top
  const ROOF = 232;          // underside of the tower's roof slab
  const CUT = { x: 11.5, z: 16.5, y0: 218.3, y1: 232 };
  const noseAt = y => 28.8 + (y - F) / (ROOF - F) * 5.2;   // the nose glazing leans out as it rises

  // ---------------------------------------------------------------- instanced workshop
  // Everything is a box, ball, cylinder or tapered tube, batched per finish. A transform stack lets the
  // robots be posed in their own body frame.
  function kit(g) {
    const sets = new Map(), tmp = new T.Object3D(), up = v(0, 1, 0), stack = [new T.Matrix4()];
    const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 14, 10), egg = new T.SphereGeometry(.5, 14, 10), taper = new T.CylinderGeometry(.78, 1, 1, 10),
      drum = new T.CylinderGeometry(1, 1, 1, 20), hexG = new T.CylinderGeometry(.4, .5, 1, 6), facetG = new T.SphereGeometry(1, 7, 5);
    const top = () => stack[stack.length - 1];
    function save(mat, geo) {
      if (!sets.has(mat)) sets.set(mat, new Map());
      const shapes = sets.get(mat); if (!shapes.has(geo)) shapes.set(geo, []);
      tmp.updateMatrix(); shapes.get(geo).push(top().clone().multiply(tmp.matrix));
    }
    function form(geo, m, p, s, r = [0, 0, 0]) { tmp.position.set(...p); tmp.scale.set(...s); tmp.rotation.set(...r); tmp.quaternion.setFromEuler(tmp.rotation); save(m, geo); }
    function span(m, a, b, w, d = w, geo = cube) {
      const ax = v(b).sub(v(a)), len = ax.length(); if (len < 1e-5) return;
      tmp.position.set(...mix(a, b, .5)); tmp.scale.set(w, len, d); tmp.quaternion.setFromUnitVectors(up, ax.normalize()); save(m, geo);
    }
    return {
      box: (...a) => form(cube, ...a), oval: (...a) => form(ball, ...a), drum: (...a) => form(drum, ...a), span,
      limb: (m, a, b, r0, r1 = r0 * .78) => span(m, a, b, r1, r1, taper),
      seg: (m, a, b, r) => { const d = v(b).sub(v(a)).length(); span(m, mix(a, b, -.06), mix(a, b, 1.06), r * 2, r * 2, egg); },
      rod: (m, a, b, r) => span(m, a, b, r, r, drum),
      // angular armour: hexagonal tapered prisms for limbs, low-poly facets for helmets and joints, any custom plate
      hex: (m, a, b, r) => span(m, a, b, r * 2, r * 2, hexG), facet: (...a) => form(facetG, ...a), plate: (g, m, p, sc, r) => form(g, m, p, sc, r),
      push(mat) { stack.push(top().clone().multiply(mat)); }, pop() { stack.pop(); },
      finish(shadow = true) {
        for (const [mat, shapes] of sets) for (const [geo, ms] of shapes) {
          const b = new T.InstancedMesh(geo, mat, ms.length);
          ms.forEach((a, i) => b.setMatrixAt(i, a));
          b.castShadow = shadow; b.receiveShadow = true; g.add(b);
        }
      }
    };
  }
  function blooms(parent, pts, color, size, opacity) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    const o = new T.Points(g, new T.PointsMaterial({ map: K.glowTex, color, size, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    o.frustumCulled = false; parent.add(o); return o;
  }
  const canvasTex = (w, h, draw, rep) => { const t = K.tex(K.cv(w, h, draw)); if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };

  // ---------------------------------------------------------------- finishes
  const woodTex = canvasTex(512, 512, g => {
    const R = rng(7); g.fillStyle = '#6b4a33'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (let x = -((y * 7) % 190); x < 512; x += 192) {
      const c = 100 + R() * 14 | 0; g.fillStyle = `rgb(${c + 22},${c - 8},${c - 38})`; g.fillRect(x, y + 1, 190, 30);
      g.strokeStyle = 'rgba(40,24,14,.25)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, y + 4 + i * 5 + R() * 3); g.bezierCurveTo(x + 60, y + 2 + i * 6, x + 120, y + 6 + i * 5, x + 190, y + 3 + i * 6); g.stroke(); }
    }
  }, [6, 6]);
  const stoneTex = canvasTex(256, 256, g => {
    const R = rng(9); g.fillStyle = '#c9c4ba'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '90,86,80' : '255,255,250'},${R() * .12})`; g.fillRect(R() * 256, R() * 256, 2 + R() * 8, 1 + R() * 2); }
    g.strokeStyle = 'rgba(60,56,50,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254);
  }, [8, 8]);
  const slateTex = canvasTex(256, 256, g => {
    const R = rng(4); g.fillStyle = '#3a3e43'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,22,25' : '120,128,136'},${R() * .12})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 5, 1 + R() * 2); }
    g.strokeStyle = 'rgba(10,12,14,.6)'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254);
  });
  // J.A.R.V.I.S.'s interface on the lounge screen, breaking up.
  const uiTex = canvasTex(512, 288, g => {
    const R = rng(12); g.fillStyle = '#061420'; g.fillRect(0, 0, 512, 288);
    g.strokeStyle = '#ff9a2e'; g.lineWidth = 3; g.beginPath(); g.arc(256, 144, 92, 0, 5.2); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(256, 144, 70, 1, 6); g.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * tau, r = 104 + R() * 20; g.beginPath(); g.moveTo(256 + Math.cos(a) * 100, 144 + Math.sin(a) * 100); g.lineTo(256 + Math.cos(a) * r, 144 + Math.sin(a) * r); g.stroke(); }
    g.fillStyle = 'rgba(70,130,255,.55)'; for (let i = 0; i < 26; i++) g.fillRect(R() * 512, R() * 288, 20 + R() * 120, 2 + R() * 5);
    g.fillStyle = 'rgba(255,154,46,.5)'; for (let i = 0; i < 14; i++) g.fillRect(20, 20 + i * 9, 40 + R() * 80, 3);
  });
  const M = {
    wood: std('#ffffff', .38, 0, { map: woodTex }),
    stone: std('#ffffff', .3, 0, { map: stoneTex }),
    walnut: std('#4a3121', .5, .05), panel: std('#2b2622', .6, .1), plaster: std('#cfc8bc', .85), ceiling: std('#9d968b', .9),
    leather: std('#1d1a19', .55, .05), leatherBrown: std('#5a3424', .55, .05), cushion: std('#8c8378', .9), rug: std('#3e3a37', 1),
    rugEdge: std('#7d6a55', 1), chrome: std('#d6dadf', .18, 1), steel: std('#8c949c', .32, .85), blackMetal: std('#16181b', .4, .7),
    glass: new T.MeshPhysicalMaterial({ color: '#9fc4d6', roughness: .05, metalness: 0, transmission: 0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }),
    glassEdge: std('#bfe6f2', .2, .3, { emissive: '#7fd4ff', emissiveIntensity: .25 }),
    slateBox: std('#34383d', .6, .2), corridor: std('#596069', .8, .1), bar: std('#121214', .25, .3), barTop: std('#e9e6df', .18, .05), shelfLit: emis('#ffcf8a', 2.2), bottleA: std('#3c6b3a', .1, .2, { emissive: '#2e5a24', emissiveIntensity: .5 }),
    bottleB: std('#7a3b16', .1, .2, { emissive: '#8a4510', emissiveIntensity: .6 }), bottleC: std('#d9d2b8', .1, .1, { emissive: '#bfb38a', emissiveIntensity: .4 }),
    cove: emis('#ffd9a6', 2), coolCove: emis('#cfe8ff', 1.8), labWall: std('#2a2e33', .7, .3), screen: std('#ffffff', .3, 0, { map: uiTex, emissiveMap: uiTex, emissive: '#ffffff', emissiveIntensity: 1.3 }), screenDk: std('#0d1117', .3, .5),
    stoneEdge: std('#bdb6aa', .3), brushed: std('#b9bfc5', .28, .9), fabric: std('#cbc2b2', .95), cushionLt: std('#e4ddd0', .95), pillowA: std('#6f7d86', .95), pillowB: std('#a8834f', .95), piano: std('#0b0b0c', .12, .2),
    plant: std('#2f4a26', .9), plantHi: std('#4d6b33', .9), pot: std('#2e2b29', .7),
    redPaint: std('#9c1d22', .45, .5), bluePaint: std('#22447a', .45, .5),
    // The Iron Legion: pale silver-white shells over a dark grey under-structure, red and blue trim, white lights.
    shell: std('#d4d8dc', .42, .5, { envMapIntensity: .55 }), shellDk: std('#979ea6', .45, .55, { envMapIntensity: .55 }), under: std('#2e3237', .45, .7), joint: std('#1b1e22', .5, .6),
    legionRed: std('#a8232b', .38, .6), legionBlue: std('#2b4f8f', .38, .6), eyeW: emis('#e8f4ff', 5), chestW: emis('#f2fbff', 4.5),
    // Ultron's first body: the same shell, scorched, scraped and dripping, with the endoskeleton showing through.
    scorched: std('#5f646b', .66, .62), endo: std('#1d2024', .45, .8), wire: std('#151515', .6, .2), wireR: std('#7a1818', .6, .2),
    wireY: std('#a88a2a', .6, .2), oil: std('#050505', .08, .4), ultronEye: emis('#dff0ff', 7),
    // Mjolnir, the scepter, the Quinjet
    uru: std('#8e959b', .32, .9), uruDk: std('#5d646b', .4, .85), grip: std('#3a2418', .8, .1),
    scepterGold: std('#c9a24a', .3, .9), scepterBlade: std('#d2d6da', .2, 1), gem: emis('#8fd3ff', 6),
    jet: std('#3f454c', .45, .7), jetDk: std('#22262b', .5, .6), jetGlass: std('#0c1218', .08, .9), jetLight: emis('#ff3a2a', 4),
    holoO: new T.MeshBasicMaterial({ color: '#ff7a12', transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, wireframe: true }),
    holoB: new T.MeshBasicMaterial({ color: '#3f78ff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, wireframe: true }),
    holoPane: new T.MeshBasicMaterial({ color: '#2f8cff', transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
    holoPaneO: new T.MeshBasicMaterial({ color: '#ff8a1e', transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
    section: std('#0e1013', .7, .3), debris: std('#cfd3d6', .4, .3), shard: new T.MeshPhysicalMaterial({ color: '#cde7f2', roughness: .05, transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false }),
    spark: emis('#ffcf6a', 6), repulsor: new T.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }),
  };

  // ---------------------------------------------------------------- cutaway of the tower's own facade
  // A box of clipping planes over the nose and the downtown face of the party level. Only the tower's materials
  // carry it, so the interior built here is untouched. Local clipping is switched on by a tiny helper mesh.
  function cutTower(S, tower, root) {
    root.updateMatrixWorld(true);
    const local = [[[0, -1, 0], CUT.y0], [[0, 1, 0], -CUT.y1], [[-1, 0, 0], CUT.x], [[0, 0, 1], -CUT.z]];
    const planes = local.map(([n, c]) => new T.Plane(v(n), c).applyMatrix4(root.matrixWorld));
    const seen = new Set();
    tower.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.clippingPlanes = planes; m.clipIntersection = true; m.clipShadows = true; m.needsUpdate = true; } });
    const on = new T.Mesh(new T.PlaneGeometry(.01, .01), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    on.frustumCulled = false; on.onBeforeRender = r => { r.localClippingEnabled = true; }; root.add(on);
  }

  // ---------------------------------------------------------------- the party floor
  const boards = [], tiles = [], slate = [];
  function lounge(S, k, root) {
    const R = rng(15);
    // Section caps along the cut: dark slab edges so the cut reads as a section, not a hole.
    k.box(M.section, [(CUT.x + noseAt(F)) / 2, F - .02, -17.7], [noseAt(F) - CUT.x, .5, .3]);
    k.box(M.section, [(CUT.x + noseAt(ROOF)) / 2, ROOF + .2, -18.15], [noseAt(ROOF) - CUT.x, .45, .3]);
    k.span(M.section, [noseAt(F) - .2, F, 14.6], [noseAt(ROOF) - .2, ROOF, 14.6], .32, .32);

    // Finished floor: pale polished stone, raised round a sunken, wood-floored seating pit (x 17.5-25.5, z -5..7).
    const pit = { x0: 17.5, x1: 25.5, z0: -5, z1: 7 };
    const nose = noseAt(FL);
    const deck = (x0, x1, z0, z1) => { k.box(M.stoneEdge, [(x0 + x1) / 2, (F + FL) / 2 - .01, (z0 + z1) / 2], [x1 - x0, FL - F - .02, z1 - z0]); tiles.push([x0, x1, z0, z1, FL]); };
    deck(CUT.x, pit.x0, -17.4, 17.4); deck(pit.x1, nose - 1.2, -14.4, 14.4); deck(pit.x0, pit.x1, -17.4, pit.z0); deck(pit.x0, pit.x1, pit.z1, 17.4);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = s * (14.4 + i * .5); deck(pit.x1, nose - 1.2 - i * .5, Math.min(z, z + s * .5), Math.max(z, z + s * .5)); }
    boards.push([pit.x0, pit.x1, pit.z0, pit.z1, F + .03]);
    // pit steps and a chrome nosing round the edge
    for (const [a, b] of [[[pit.x0, pit.z0], [pit.x1, pit.z0]], [[pit.x0, pit.z1], [pit.x1, pit.z1]], [[pit.x0, pit.z0], [pit.x0, pit.z1]]]) k.span(M.chrome, [a[0], FL + .01, a[1]], [b[0], FL + .01, b[1]], .05, .05);
    k.box(M.wood, [pit.x1 - .45, F + .22, 1], [.9, .22, 5]);
    k.box(M.rug, [21.5, F + .05, 1], [6.2, .02, 8.4]); k.box(M.rugEdge, [21.5, F + .045, 1], [6.5, .02, 8.7]);

    // Back wall: walnut feature panels on the lounge, the doorway Ultron came through, a big screen; plaster above.
    for (let z = -17; z < 17; z += 1.2) {
      const door = z > 6.5 && z < 10, hole = z > -2.5 && z < .5;   // the doorway, and where a drone has burst through
      if (!door && !hole) k.box(M.walnut, [CUT.x + .12, (FL + MEZ) / 2, z + .6], [.24, MEZ - FL - .3, 1.16]);
      k.box(M.panel, [CUT.x + .05, (FL + MEZ) / 2, z], [.12, MEZ - FL - .3, .04]);
    }
    k.box(M.walnut, [CUT.x + .12, MEZ - 1.05, 8.8], [.24, 1.6, 3.6]);   // lintel over the doorway
    k.box(M.walnut, [CUT.x + .12, MEZ - 1.1, -.4], [.24, 1.4, 3.6]);    // what's left above the hole
    k.box(M.walnut, [CUT.x + .12, FL + .45, -.4], [.24, .9, 3.6]);
    // corridor behind the doorway, lit cold: the lab stair
    k.box(M.corridor, [CUT.x - 5, (FL + MEZ) / 2, 8.8], [.2, MEZ - FL, 4]); k.box(M.corridor, [CUT.x - 2.6, (FL + MEZ) / 2, 6.9], [5, MEZ - FL, .2]);
    k.box(M.corridor, [CUT.x - 2.6, (FL + MEZ) / 2, 10.7], [5, MEZ - FL, .2]); k.box(M.corridor, [CUT.x - 2.6, MEZ - .5, 8.8], [5, .2, 4]); k.box(M.coolCove, [CUT.x - 2.6, MEZ - .62, 8.8], [4.6, .04, .4]);
    k.box(M.stone, [CUT.x - 2.6, FL - .01, 8.8], [5, .04, 4]);
    // the store room behind the wall the drone came through: dark, a red emergency lamp, shelving knocked over
    k.box(M.labWall, [CUT.x - 3.2, (FL + MEZ) / 2, -.8], [.2, MEZ - FL, 6.6]);
    for (const z of [-4.1, 2.5]) k.box(M.labWall, [CUT.x - 1.6, (FL + MEZ) / 2, z], [3.2, MEZ - FL, .2]);
    k.box(M.labWall, [CUT.x - 1.6, MEZ - .4, -.8], [3.2, .2, 6.6]); k.box(M.slateBox, [CUT.x - 1.6, FL - .01, -.8], [3.2, .04, 6.6]);
    for (let i = 0; i < 3; i++) { k.box(M.steel, [CUT.x - 2.7, FL + .9 + i * .8, -.8], [.5, .04, 5.8]); }
    k.box(M.steel, [CUT.x - 1.4, FL + .6, -2.4], [.5, 1.6, .04], [0, .4, 1.1]);
    k.box(emis('#ff2a1a', 4), [CUT.x - 3.05, MEZ - 1.1, -.8], [.05, .12, .3]);
    // bar: backlit shelves of bottles on the back wall, a black counter with a pale top, stools
    k.box(M.bar, [CUT.x + .5, FL + 1.35, -10.5], [.5, 2.7, 9.6]);
    for (let s = 0; s < 4; s++) {
      const y = FL + 1.2 + s * .45; k.box(M.shelfLit, [CUT.x + .78, y - .03, -10.5], [.04, .03, 9.2]); k.box(M.barTop, [CUT.x + .62, y, -10.5], [.36, .03, 9.2]);
      for (let z = -14.9; z < -6.1; z += .17 + R() * .1) { const m = [M.bottleA, M.bottleB, M.bottleC][R() * 3 | 0], h = .22 + R() * .14; k.drum(m, [CUT.x + .6 + R() * .1, y + .015 + h / 2, z], [.038, h, .038]); }
    }
    k.box(M.brushed, [CUT.x + 2.4, FL + .52, -10.5], [.65, 1.04, 8.6]); for (let z = -14.6; z < -6.4; z += .9) k.box(M.bar, [CUT.x + 2.735, FL + .52, z], [.01, .98, .02]); k.box(M.barTop, [CUT.x + 2.4, FL + 1.07, -10.5], [.82, .06, 8.9]);
    k.box(M.cove, [CUT.x + 2.76, FL + .12, -10.5], [.04, .04, 8.4]);
    for (let z = -14; z <= -7; z += 1.15) { if (Math.abs(z + 9.4) < .4) continue; k.drum(M.chrome, [CUT.x + 3.3, FL + .38, z], [.04, .76, .04]); k.drum(M.leather, [CUT.x + 3.3, FL + .79, z], [.21, .08, .21]); k.drum(M.chrome, [CUT.x + 3.3, FL + .02, z], [.2, .03, .2]); }
    k.box(M.leather, [CUT.x + 3.6, FL + .3, -9.4], [.5, .2, .5], [0, 0, 1.3]);   // a stool knocked over
    // glasses and bottles on the bar top
    for (let i = 0; i < 16; i++) { const z = -14.6 + R() * 8.2, x = CUT.x + 2.2 + R() * .45; k.drum(i % 4 ? M.glass : M.bottleB, [x, FL + 1.1 + (i % 4 ? .06 : .14), z], i % 4 ? [.035, .12, .035] : [.04, .28, .04]); }
    // the screen beside the doorway
    k.box(M.screenDk, [CUT.x + .27, FL + 2.6, 3.4], [.06, 1.9, 3.3]); k.box(M.screen, [CUT.x + .31, FL + 2.6, 3.4], [.02, 1.7, 3.1]);

    // Seating: a curved sectional in pale fabric wrapped round the coffee table, open to the windows.
    const arcSofa = (cx, cz, r, t0, t1) => {
      const n = Math.round((t1 - t0) * r / .5), dt = (t1 - t0) / n;
      for (let i = 0; i < n; i++) {
        const t = t0 + (i + .5) * dt, x = cx + r * Math.cos(t), z = cz + r * Math.sin(t), len = r * dt * 1.04 + .02;
        k.push(new T.Matrix4().makeRotationY(Math.atan2(-Math.cos(t), -Math.sin(t))).setPosition(x, F, z));
        k.box(M.fabric, [0, .2, 0], [len, .4, 1]); k.box(M.fabric, [0, .62, -.4], [len * 1.06, .48, .22]); k.box(M.cushionLt, [0, .45, .06], [len, .12, .82]);
        if (i % 2 === 0) k.box(M.cushionLt, [0, .72, -.25], [len * 1.6, .36, .14], [-.18, 0, 0]);
        if (i % 5 === 2) k.box([M.pillowA, M.pillowB][i % 2], [0, .66, -.15], [.42, .36, .12], [-.25, 0, .15]);
        k.box(M.blackMetal, [0, .03, 0], [len, .06, .9]);
        k.pop();
      }
      for (const t of [t0, t1]) { k.push(new T.Matrix4().makeRotationY(Math.atan2(-Math.cos(t), -Math.sin(t))).setPosition(cx + r * Math.cos(t), F, cz + r * Math.sin(t))); k.box(M.fabric, [0, .42, 0], [.22, .44, 1]); k.pop(); }
    };
    arcSofa(22.2, 1, 3.5, pi * .42, pi * 1.58);
    // the coffee table with Mjolnir on it, beer bottles, glasses: the hammer game has just ended
    k.box(M.barTop, [21.8, F + .36, 1], [1.4, .06, 3.2]); k.box(M.brushed, [21.8, F + .16, 1], [1.2, .32, 2.9]);
    for (let i = 0; i < 9; i++) { const z = R() * 2.8 - .4, x = 21.3 + R() * 1; k.drum(i % 3 ? M.bottleA : M.glass, [x, F + .4 + (i % 3 ? .11 : .06), z], i % 3 ? [.03, .22, .03] : [.04, .12, .04]); }
    k.box(M.bottleA, [21.4, F + .43, 2.2], [.06, .06, .24], [0, .4, pi / 2]);   // one rolled over
    // the grand piano by the windows, lid up
    {
      const pg = (() => { const sh = new T.Shape(); sh.moveTo(-.75, -1); sh.lineTo(.75, -1); sh.lineTo(.75, .1); sh.bezierCurveTo(.75, .7, .2, .5, .05, 1.1); sh.lineTo(-.75, 1.1); sh.lineTo(-.75, -1); const g = new T.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-pi / 2); return g; })();
      k.push(new T.Matrix4().makeRotationY(-2.3).setPosition(26.9, FL, -6.8));
      k.plate(pg, M.piano, [0, .68, 0], [1, 1, 1]); k.plate(pg, M.piano, [0, 1.0, -.02], [.98, .02, .98], [-.62, 0, 0]);
      k.rod(M.piano, [.5, .98, 0], [.5, 1.5, -.3], .01);
      for (const [x, z] of [[-.6, -.9], [.6, -.9], [.4, .8]]) k.drum(M.piano, [x, .34, -z], [.06, .68, .06]);
      k.box(M.piano, [0, .74, 1.15], [1.5, .12, .3]); k.box(M.barTop, [0, .81, 1.18], [1.3, .02, .16]);
      for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box(M.piano, [-.62 + i * .073, .835, 1.14], [.03, .02, .09]);
      k.box(M.piano, [0, .46, 1.0], [.5, .4, .04]);   // the lyre
      k.box(M.piano, [0, .48, 1.75], [1, .5, .38]);   // bench
      k.pop();
    }

    // Cocktail tables, party leftovers, plants and floor lamps round the raised floor.
    for (const [x, z] of [[14.6, 13.4], [16.8, 15], [26.4, -12.6], [15, -1.8], [27.4, 11.8]]) {
      k.drum(M.chrome, [x, FL + .55, z], [.04, 1.1, .04]); k.drum(M.barTop, [x, FL + 1.1, z], [.38, .03, .38]); k.drum(M.chrome, [x, FL + .02, z], [.25, .03, .25]);
      for (let i = 0; i < 3; i++) k.drum(i ? M.glass : M.bottleC, [x + (R() - .5) * .4, FL + 1.12 + (i ? .06 : .13), z + (R() - .5) * .4], i ? [.035, .12, .035] : [.04, .26, .04]);
    }
    for (const [x, z, s] of [[12.6, 15.8, 1.2], [27.8, -14, 1], [12.6, -16.4, 1.1], [26.8, 14.2, .9]]) {
      k.drum(M.pot, [x, FL + .35 * s, z], [.35 * s, .7 * s, .35 * s]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * tau, h = (.9 + R() * .7) * s; k.span(i % 2 ? M.plant : M.plantHi, [x, FL + .65 * s, z], [x + Math.cos(a) * .55 * s, FL + .65 * s + h, z + Math.sin(a) * .55 * s], .16 * s, .02); }
    }
    for (const [x, z] of [[16.2, -6.5], [12.6, 12.4]]) { k.drum(M.blackMetal, [x, FL + .9, z], [.03, 1.8, .03]); k.drum(M.blackMetal, [x, FL + .02, z], [.22, .04, .22]); k.drum(M.cove, [x, FL + 1.82, z], [.22, .22, .22]); }
    // a long dining table along the far window with the party's plates and glasses
    k.box(M.walnut, [20.5, FL + .74, 13.8], [6.4, .06, 1.5]); for (const s of [-1, 1]) k.box(M.blackMetal, [20.5 + s * 2.8, FL + .36, 13.8], [.1, .72, 1.2]);
    for (let i = 0; i < 10; i++) { const x = 17.8 + i * .58; k.drum(M.barTop, [x, FL + .78, 13.3 + (i % 2) * 1], [.13, .01, .13]); k.drum(M.glass, [x + .15, FL + .84, 13.15 + (i % 2) * 1.3], [.035, .13, .035]); }
    for (let i = 0; i < 8; i++) { const x = 18 + i * .75; for (const s of [-1, 1]) { k.box(M.leather, [x, FL + .45, 13.8 + s * 1.05], [.45, .06, .45]); k.box(M.leather, [x, FL + .75, 13.8 + s * 1.28], [.45, .55, .05]); k.drum(M.chrome, [x, FL + .22, 13.8 + s * 1.05], [.03, .44, .03]); } }

    // Floating stair up to the mezzanine: steel stringers, stone treads, glass balustrades with steel rails.
    {
      const x0 = 24.25, x1 = 25.75, zb = 16.6, zt = 7.1, n = 34;
      for (let i = 0; i < n; i++) { const u = (i + .5) / n, z = zb + (zt - zb) * u, y = FL + (MEZ - FL) * (i + 1) / (n + 1); k.box(M.barTop, [(x0 + x1) / 2, y, z], [x1 - x0 - .1, .06, .3]); }
      for (const x of [x0, x1]) {
        k.span(M.brushed, [x, FL, zb + .2], [x, MEZ - .15, zt - .1], .06, .3);
        k.span(M.glass, [x, FL + .55, zb + .2], [x, MEZ + .4, zt - .1], .02, .95);
        k.span(M.chrome, [x, FL + 1.05, zb + .2], [x, MEZ + .9, zt - .1], .05, .05);
      }
      k.box(M.barTop, [(x0 + x1) / 2, MEZ - .08, 6.3], [x1 - x0, .16, 1.6]);
    }
    const mz = 24;   // mezzanine edge
    k.box(M.plaster, [(CUT.x + mz) / 2, MEZ - .2, 0], [mz - CUT.x, .4, 34.8]);
    slate.push([CUT.x, mz, -17.4, 17.4, MEZ + .03]);
    k.box(M.section, [mz, MEZ - .2, 0], [.12, .42, 34.8]);
    for (const [z0, z1] of [[-17, 5.4], [7.2, 13]]) { k.box(M.glass, [mz - .05, MEZ + .55, (z0 + z1) / 2], [.03, 1.05, z1 - z0]); k.box(M.chrome, [mz - .05, MEZ + 1.1, (z0 + z1) / 2], [.06, .05, z1 - z0]); }
    k.box(M.plaster, [(mz + 25.75) / 2, MEZ - .2, 6.3], [25.75 - mz, .4, 1.6]);
    // lounge ceiling under the mezzanine: coffers with warm coves; the double-height part runs up to the roof
    for (let x = CUT.x + 1.5; x < mz - 1; x += 3.2) for (let z = -15.5; z < 16; z += 3.4) { k.box(M.ceiling, [x, MEZ - .42, z], [2.9, .04, 3.1]); k.box(M.cove, [x, MEZ - .44, z], [2.2, .02, .08]); }
    k.box(M.ceiling, [(mz + noseAt(ROOF)) / 2, ROOF - .1, 0], [noseAt(ROOF) - mz, .2, 35.6]);
    for (let z = -15; z <= 15; z += 3) k.box(M.cove, [(mz + noseAt(ROOF)) / 2, ROOF - .22, z], [noseAt(ROOF) - mz - .5, .03, .12]);
    // pendant lights over the pit
    for (const [x, z] of [[21, -1.5], [21, 3.5], [23.2, 1]]) { k.rod(M.blackMetal, [x, MEZ - .44, z], [x, F + 3.6, z], .008); k.drum(M.cove, [x, F + 3.5, z], [.28, .14, .28]); }
    // floor-to-ceiling mullions on the far (uptown) side, seen from inside
    for (let x = CUT.x + 1; x < noseAt(F); x += 2.4) k.box(M.blackMetal, [x, (F + ROOF) / 2, 17.35], [.08, ROOF - F, .08]);

    // Damage from the first seconds of the fight: wall panels blown in, glass and debris across the floor.
    for (let i = 0; i < 70; i++) { const x = CUT.x + .6 + R() * 7, z = -4 + R() * 6; k.box(M.walnut, [x, FL + .03, z], [.1 + R() * .5, .04, .1 + R() * .35], [0, R() * tau, 0]); }
    for (let i = 0; i < 26; i++) { const x = CUT.x + .7 + R() * 4, z = -3.2 + R() * 4.6, y = FL + .4 + R() * 3.4; k.box(M.walnut, [x, y, z], [.06 + R() * .3, .04, .06 + R() * .25], [R() * tau, R() * tau, R() * tau]); }
    for (let i = 0; i < 40; i++) { const x = 14 + R() * 12, z = -10 + R() * 22; k.box(M.shard, [x, FL + .02, z], [.08 + R() * .25, .01, .08 + R() * .2], [0, R() * tau, 0]); }
    // the flipped coffee-side table and a smashed screen panel on the floor
    k.box(M.walnut, [24.9, F + .45, -1.4], [1, .05, .6], [1.2, .3, 0]);
    // oil trail from the doorway: Ultron's body is leaking
    for (let i = 0; i < 18; i++) { const u = i / 17, x = CUT.x + .4 + u * 2.9, z = 8.4 - u * .2 + (R() - .5) * .4; k.drum(M.oil, [x, FL + .005, z], [.02 + R() * .04, .004, .015 + R() * .03]); }
  }

  // Floor finishes with UVs in metres, so boards and tiles keep one size whatever the slab.
  function surfaces(root) {
    const plank = (list, map, size, rough, col) => {
      const p = [], n = [], u = [], idx = [];
      for (const [x0, x1, z0, z1, y] of list) { const o = p.length / 3; p.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); u.push(x0 / size, z0 / size, x1 / size, z0 / size, x1 / size, z1 / size, x0 / size, z1 / size); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(idx);
      const t = map.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 1);
      const m = new T.Mesh(g, std(col, rough, 0, { map: t })); m.receiveShadow = true; root.add(m);
    };
    plank(boards, woodTex, 3.2, .34, '#ffffff'); plank(tiles, stoneTex, 1.2, K.still ? .34 : .25, K.still ? '#a8a49c' : '#ffffff'); plank(slate, slateTex, 1.2, .5, '#ffffff');
  }

  // ---------------------------------------------------------------- Tony's lab on the mezzanine
  function lab(S, k, root) {
    const R = rng(22), y0 = MEZ + .04;
    // back wall: the Iron Legion bays, one empty and torn open
    for (let i = 0; i < 6; i++) {
      const z = -14 + i * 3.1;
      k.box(M.blackMetal, [CUT.x + .3, y0 + 1.5, z], [.6, 3, 2.6]); k.box(M.coolCove, [CUT.x + .62, y0 + 2.9, z], [.04, .05, 2.2]);
      for (const s of [-1, 1]) k.box(M.steel, [CUT.x + .7, y0 + 1.5, z + s * 1.25], [.2, 3, .14]);
      if (i === 3) { for (let j = 0; j < 8; j++) k.span(j % 2 ? M.wire : M.wireR, [CUT.x + .5, y0 + 2.6 - j * .1, z - .6 + j * .15], [CUT.x + 1.2 + R() * .8, y0 + .1, z - .7 + R() * 1.4], .025); k.box(M.shellDk, [CUT.x + 1.6, y0 + .1, z + .3], [.5, .14, .32], [0, .7, .2]); k.box(M.shell, [CUT.x + 2.1, y0 + .08, z - .5], [.3, .1, .45], [0, -.4, 0]); }
      else robot(k, { p: [CUT.x + 1.05, y0, z], yaw: pi / 2, standby: true, number: i + 1 });
    }
    k.box(M.labWall, [CUT.x + .05, (y0 + ROOF) / 2, 0], [.1, ROOF - y0, 34.8]);
    k.box(M.labWall, [(CUT.x + mz()) / 2, ROOF - .12, 0], [mz() - CUT.x, .2, 34.8]);
    for (let z = -16.5; z < 17; z += 2.2) k.box(M.joint, [CUT.x + .12, (y0 + ROOF) / 2, z], [.06, ROOF - y0, .08]);
    // workbenches, tool racks, monitors, the holo table
    for (const [x, z, ry] of [[16.5, -12, 0], [20.5, -12, 0], [16.5, 12.6, 0]]) {
      k.box(M.steel, [x, y0 + .9, z], [3, .06, 1.1]); k.box(M.blackMetal, [x, y0 + .45, z], [2.8, .9, .9]);
      for (let i = 0; i < 6; i++) k.box([M.steel, M.redPaint, M.blackMetal][i % 3], [x - 1.2 + i * .45, y0 + .97, z + (R() - .5) * .6], [.1 + R() * .3, .06 + R() * .12, .1 + R() * .2], [0, R() * tau, 0]);
      k.box(M.screenDk, [x, y0 + 1.6, z - .5], [1.6, .9, .04]); k.box(M.screen, [x, y0 + 1.6, z - .47], [1.5, .8, .02]);
    }
    k.drum(M.blackMetal, [18.6, y0 + .45, 1.5], [1.6, .9, 1.6]); k.drum(M.coolCove, [18.6, y0 + .92, 1.5], [1.5, .04, 1.5]);
    // the scepter cradle, empty now: the drone has it
    k.box(M.blackMetal, [15.4, y0 + .55, 5.8], [.9, 1.1, .9]); k.box(M.glassEdge, [15.4, y0 + 1.12, 5.8], [.82, .04, .82]);
    for (const s of [-1, 1]) k.box(M.steel, [15.4 + s * .3, y0 + 1.35, 5.8], [.06, .45, .3]);
    // glass partition walls of the lab
    for (const z of [-8.5, 8.4]) { k.box(M.glass, [19, y0 + 1.6, z], [8, 3.2, .03]); k.box(M.glassEdge, [19, y0 + 3.22, z], [8, .04, .05]); }
    // a DUM-E style arm and cable runs
    k.drum(M.blackMetal, [22.4, y0 + .2, -6], [.35, .4, .35]); k.limb(M.steel, [22.4, y0 + .4, -6], [22.1, y0 + 1.6, -5.6], .09); k.limb(M.steel, [22.1, y0 + 1.6, -5.6], [21.4, y0 + 1.3, -4.9], .07); k.box(M.blackMetal, [21.3, y0 + 1.25, -4.8], [.18, .18, .3]);
    for (let i = 0; i < 5; i++) k.span(M.wire, [CUT.x + .6, y0 + .03, -4 + i * .35], [18 - i * .3, y0 + .03, .6 + i * .3], .05, .03);
    // ceiling grid with cool light strips
    for (let x = CUT.x + 1.5; x < mz() - .5; x += 2.4) k.box(M.coolCove, [x, ROOF - .25, 0], [.08, .03, 32]);

    // Holograms: J.A.R.V.I.S.'s orange sphere being torn apart by Ultron's blue-grey lattice.
    const holo = new T.Group(); holo.position.set(18.6, y0 + 2.6, 1.5); root.add(holo);
    const jarvis = new T.Mesh(new T.IcosahedronGeometry(1.15, 2), M.holoO); holo.add(jarvis);
    const shards = []; for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.TetrahedronGeometry(.1 + R() * .18, 0), M.holoO); const a = R() * tau, b = R() * pi, r = 1.3 + R() * 1.1; m.position.set(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * .8, Math.sin(a) * Math.sin(b) * r); holo.add(m); shards.push(m); }
    const ultron = new T.Mesh(new T.IcosahedronGeometry(1.8, 1), M.holoB); holo.add(ultron);
    const lattice = []; for (let i = 0; i < 40; i++) { const a = R() * tau, b = R() * pi, r = 1.6 + R() * .5, p = [Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r]; lattice.push(0, 0, 0, ...p); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lattice, 3));
    holo.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#4f86ff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })));
    blooms(holo, [[0, 0, 0]], '#ffa040', 2.6, .35); blooms(holo, [[0, 0, 0]], '#7fa8ff', 4.5, .16);
    // floating panes of code round the table
    for (let i = 0; i < 9; i++) { const a = i / 9 * tau, p = new T.Mesh(new T.PlaneGeometry(.9, .55), i % 3 ? M.holoPane : M.holoPaneO); p.position.set(Math.cos(a) * 2.6, (R() - .3) * .8, Math.sin(a) * 2.6); p.lookAt(0, p.position.y, 0); holo.add(p); }
    S.up(t => { jarvis.rotation.y = t * .5; jarvis.rotation.x = Math.sin(t * .7) * .3; ultron.rotation.y = -t * .22; ultron.rotation.z = t * .13; shards.forEach((m, i) => { m.rotation.x = t * (1 + i % 3); m.position.multiplyScalar(1 + Math.sin(t * 1.3 + i) * .0015); }); jarvis.scale.setScalar(.9 + .1 * Math.sin(t * 5.3) * Math.sin(t * 1.7)); });
    const hl = new T.PointLight('#ff9a3a', 1.6, 12, 1.6); hl.position.set(18.6, y0 + 2.4, 1.5); root.add(hl);
    const hb = new T.PointLight('#7fa8ff', 1.8, 16, 1.6); hb.position.set(18.6, y0 + 3.5, 1.5); root.add(hb);
  }
  const mz = () => 24;

  // ---------------------------------------------------------------- Mjolnir
  function mjolnir(k, p, r, upright) {
    k.push(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)).setPosition(...p));
    // Head ~0.2 x 0.13 x 0.13 m on its side, as left on the table after everyone fails to lift it.
    if (upright) {
      k.box(M.uru, [0, .065, 0], [.13, .13, .21]); k.box(M.uruDk, [0, .065, .108], [.115, .115, .01]); k.box(M.uruDk, [0, .065, -.108], [.115, .115, .01]);
      for (const s of [-1, 1]) k.box(M.uruDk, [s * .066, .065, 0], [.006, .1, .18]);
      k.rod(M.grip, [0, .13, 0], [0, .43, 0], .017); for (let i = 0; i < 8; i++) k.drum(M.uruDk, [0, .15 + i * .035, 0], [.019, .006, .019]);
      k.drum(M.uru, [0, .44, 0], [.022, .03, .022]); k.span(M.grip, [0, .45, 0], [.06, .32, .02], .012, .004);
    } else {
      k.box(M.uru, [0, .36, 0], [.13, .13, .21]); k.box(M.uruDk, [0, .36, .108], [.115, .115, .01]); k.box(M.uruDk, [0, .36, -.108], [.115, .115, .01]);
      k.rod(M.grip, [0, 0, 0], [0, .3, 0], .017); k.drum(M.uru, [0, -.01, 0], [.022, .03, .022]);
    }
    k.pop();
  }

  // ---------------------------------------------------------------- Iron Legion drones and Ultron's first body
  // Posed by IK in a 1.95 m body frame (facing +z). o: { p, yaw, lean, roll, hands:[l, r], feet:[l, r], head:[pitch, yaw], ultron, standby, number }
  function ik(a, c, l1, l2, pole) {
    const A = v(a), C = v(c), d = Math.min(A.distanceTo(C), l1 + l2 - 1e-3), dir = C.clone().sub(A).normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const pl = v(pole).sub(A); const perp = pl.sub(dir.clone().multiplyScalar(pl.dot(dir))).normalize();
    return A.add(dir.multiplyScalar(l1 * ca)).add(perp.multiplyScalar(l1 * sa)).toArray();
  }
  const numberTex = new Map();
  const glowJets = [], glowPalms = [], glowEyes = [], glowChest = [];
  // ---------------------------------------------------------------- the Iron Legion
  // Sculpted, smooth-shaded parts: lathe profiles for the torso, limbs and helmet, bevelled extrusions bent round the
  // body for the chest plates and faceplate. Every profile is centred on the origin, half a unit in radius, one unit
  // tall along +y (proximal end at -y), so kit.span() can stretch it between two joints.
  const lathe = (pr, seg = 16) => new T.LatheGeometry(pr.map(([r, y]) => new T.Vector2(r, y)), seg);
  const bend = (g, kx, ky = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - kx * x * x - ky * y * y); } g.computeVertexNormals(); return g; };
  const shapeG = (pts, depth, bevel, seg = 3, kx = 0, ky = 0) => {
    const sh = new T.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
    const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 6 });
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(v(0, 0, 0)); g.translate(-c.x, -c.y, -c.z); return bend(g, kx, ky);
  };
  const G = {
    torso: lathe([[0, -.5], [.29, -.5], [.31, -.34], [.38, -.12], [.46, .06], [.5, .2], [.49, .32], [.43, .42], [.3, .49], [0, .5]], 22),
    ring: lathe([[0, -.5], [.42, -.5], [.5, -.25], [.5, .25], [.42, .5], [0, .5]], 18),
    pelvis: lathe([[0, -.5], [.2, -.5], [.36, -.3], [.47, 0], [.5, .3], [.46, .5], [0, .5]], 18),
    upper: lathe([[0, -.5], [.38, -.46], [.47, -.25], [.5, 0], [.47, .28], [.39, .47], [0, .5]], 14),
    fore: lathe([[0, -.5], [.34, -.47], [.4, -.3], [.47, 0], [.5, .26], [.47, .44], [0, .5]], 14),
    thigh: lathe([[0, -.5], [.43, -.47], [.5, -.3], [.48, -.02], [.42, .26], [.34, .46], [0, .5]], 14),
    shin: lathe([[0, -.5], [.36, -.47], [.47, -.28], [.5, -.12], [.43, .2], [.33, .44], [0, .5]], 14),
    helmet: lathe([[0, -.5], [.3, -.48], [.4, -.32], [.47, -.08], [.5, .14], [.46, .33], [.3, .47], [0, .5]], 22),
    band: new T.CylinderGeometry(.5, .5, 1, 18, 1, true),
    dome: new T.SphereGeometry(.5, 18, 9, 0, tau, 0, pi / 2),
    ball: new T.SphereGeometry(.5, 14, 10),
    cap: new T.CapsuleGeometry(.25, .5, 3, 8),
    // the chest plates: broad, swept up to the collar, rounded edges
    pec: shapeG([[-.5, .38], [.3, .5], [.5, .2], [.42, -.3], [.05, -.5], [-.48, -.34]], .12, .1, 3, .9, .3),
    // the faceplate: Iron Man's, brow line, cheek planes stepping in to a squared chin
    face: shapeG([[-.5, .5], [-.12, .44], [0, .5], [.12, .44], [.5, .5], [.48, .02], [.34, -.3], [.18, -.5], [-.18, -.5], [-.34, -.3], [-.48, .02]], .12, .08, 3, 1.4, .4),
    // Ultron's: the right half only, torn along a ragged line
    faceHalf: shapeG([[0, .5], [.12, .44], [.5, .5], [.48, .02], [.34, -.3], [.18, -.5], [.02, -.5], [.08, -.28], [-.04, -.1], [.06, .12], [-.03, .3]], .12, .08, 3, 1.4, .4),
    eye: shapeG([[-.5, .3], [.5, .5], [.42, -.5], [-.5, -.2]], .2, .04, 1),
    boot: shapeG([[-.5, .5], [0, .5], [.22, .14], [.5, -.18], [.5, -.5], [-.5, -.5]], .8, .12, 2),
    pack: shapeG([[-.5, .5], [.5, .5], [.4, -.5], [-.4, -.5]], .4, .12, 2, .6),
    flank: shapeG([[-.5, .5], [.5, .3], [.4, -.5], [-.5, -.2]], .1, .05, 2, .5),
  };
  M.shell.flatShading = false; M.shell.needsUpdate = true;
  M.shell.color.set('#d5dade'); M.shell.metalness = .62; M.shell.roughness = .26;
  M.scorched.flatShading = false; M.scorched.needsUpdate = true; M.scorched.color.set('#8a8e93'); M.scorched.roughness = .5;
  M.shellDk.flatShading = false; M.shellDk.needsUpdate = true; M.legionRed.flatShading = false; M.legionRed.needsUpdate = true;
  M.char = std('#1c1a18', .85, .3); M.fluid = std('#0b0c0d', .05, .6); M.rust = std('#5e2a22', .6, .5);
  M.mouthW = emis('#dff0ff', 6);

  // An Iron Legion drone (Age of Ultron): Iron Man's build in pale silver-white, broad chest, slim waist, round chest
  // repulsor, red accent bands, a helmet with the faceplate seams and slit eyes. Posed by IK in a 1.95 m body frame
  // facing +z. o: { p, yaw, lean, roll, hunch, hands:[l, r] (upper-body frame), feet:[l, r], toe:[l, r], head:[pitch, yaw, roll],
  // ultron, standby, number, fly, fire }
  function robot(k, o) {
    const ult = !!o.ultron, sb = !!o.standby;
    const mat = new T.Matrix4().compose(v(o.p), new T.Quaternion().setFromEuler(new T.Euler(o.lean || 0, o.yaw || 0, o.roll || 0, 'YXZ')), v(1, 1, 1));
    // the upper body bends at the waist (a hunch) separately from the legs
    const U = new T.Matrix4().makeTranslation(0, 1.0, 0).multiply(new T.Matrix4().makeRotationX(o.hunch || 0)).multiply(new T.Matrix4().makeTranslation(0, -1.0, 0));
    const MU = mat.clone().multiply(U);
    const W = q => v(q).applyMatrix4(mat).toArray(), WU = q => v(q).applyMatrix4(MU).toArray();
    const sh0 = ult ? M.scorched : M.shell, dk = ult ? M.endo : M.shellDk, red = ult ? M.rust : M.legionRed;
    const R = rng(Math.round(o.p[0] * 31 + o.p[2] * 17));
    const L = (m, a, b, wx, wz, g) => k.span(m, a, b, wx, wz, g);   // a lathe part between two points
    const band = (m, a, b, t, r) => { const p = mix(a, b, t), d = v(b).sub(v(a)).normalize().multiplyScalar(.018); k.span(m, v(p).sub(d).toArray(), v(p).add(d).toArray(), r, r, G.band); };
    const cable = (m, a, b, r = .0045, sag = .04) => { let prev = a; for (let i = 1; i <= 4; i++) { const t = i / 4, q = mix(a, b, t); q[1] -= sag * Math.sin(t * pi); k.span(m, prev, q, r, r); prev = q; } };
    const drip = (q, len) => { k.span(M.fluid, q, [q[0], q[1] - len, q[2] + .003], .012, .006); k.oval(M.fluid, [q[0], q[1] - len, q[2] + .003], [.005, .007, .004]); };
    const sh = [[-.2, 1.47, -.01], [.2, 1.47, -.01]], hp = [[-.095, .95, 0], [.095, .95, 0]];
    const hands0 = o.hands || (sb ? [[-.27, .86, .04], [.27, .86, .04]] : [[-.3, .88, .1], [.3, .88, .1]]);
    const feet0 = o.feet || [[-.12, .07, 0], [.12, .07, .02]];
    const reach = (a, c, L2) => { const A = v(a), C = v(c), d = A.distanceTo(C); return d <= L2 ? c : A.add(C.sub(A).multiplyScalar(L2 / d)).toArray(); };
    const hands = hands0.map((h, i) => reach(sh[i], h, .58)), feet = feet0.map((f, i) => reach(hp[i], f, .87));

    k.push(mat);
    // ---- hips and legs (body frame)
    L(sh0, [0, .86, 0], [0, 1.03, 0], .27, .2, G.pelvis);
    L(dk, [0, .83, .04], [0, .93, .07], .1, .07, G.ring);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, Hp = hp[i], Ft = feet[i], drag = ult && i === 0;
      const kn = ik(Hp, Ft, .44, .44, add3(Hp, [s * .06, -.4, drag ? .6 : 1.2]));
      k.span(M.joint, Hp, add3(Hp, [s * .02, -.05, 0]), .1, .1, G.ball);
      L(drag ? M.char : sh0, mix(Hp, kn, -.06), mix(Hp, kn, .96), .17, .18, G.thigh);
      if (!ult) band(red, Hp, kn, .3, .175); else if (!drag) band(M.char, Hp, kn, .55, .165);
      k.span(dk, add3(kn, [0, .03, 0]), add3(kn, [0, -.03, 0]), .1, .1, G.ball);
      k.span(sh0, add3(kn, [0, .02, .02]), add3(kn, [0, .02, .085]), .1, .09, G.dome);   // knee cap
      L(sh0, kn, mix(kn, Ft, .93), .14, .15, G.shin);
      if (!ult) band(red, kn, Ft, .82, .108);
      if (drag) { k.rod(M.steel, add3(Hp, [s * .07, -.05, -.03]), add3(kn, [s * .06, .05, -.04]), .012); cable(M.wire, add3(kn, [s * .05, .02, .03]), add3(mix(kn, Ft, .7), [s * .06, 0, .05]), .006, .05); }
      // boot: toe forward, or dragged with the toe down
      const pitch = (o.toe || [0, 0])[i];
      k.push(new T.Matrix4().makeTranslation(...Ft).multiply(new T.Matrix4().makeRotationX(pitch)));
      k.plate(G.boot, sh0, [0, -.035, .04], [.26, .095, .095], [0, -pi / 2, 0]);
      k.box(M.joint, [0, -.083, .04], [.09, .014, .23]);
      if (o.fly) glowJets.push(v(0, -.12, .03).applyMatrix4(new T.Matrix4().makeTranslation(...Ft).multiply(new T.Matrix4().makeRotationX(pitch))).applyMatrix4(mat).toArray());
      k.pop();
    }
    // ---- upper body (bent at the waist)
    k.push(U);
    k.rod(M.under, [0, .98, 0], [0, 1.2, 0], .1);
    for (let i = 0; i < 3; i++) L(i === 1 && ult ? M.char : sh0, [0, 1.02 + i * .055, .005], [0, 1.065 + i * .055, .005], .22 + i * .03, .17 + i * .012, G.ring);
    if (!ult) L(red, [0, 1.0, .005], [0, 1.02, .005], .23, .175, G.ring);
    L(sh0, [0, 1.16, -.01], [0, 1.58, -.01], .5, .3, G.torso);
    for (const s of [-1, 1]) {
      if (!(ult && s < 0)) k.plate(G.pec, sh0, [s * .095, 1.44, .122], [.19, .15, .2], [-.08, s * .38, s * -.06]);
      k.plate(G.flank, red, [s * .178, 1.3, .05], [.08, .15, .16], [0, s * 1.15, s * .1]);
    }
    // the chest repulsor
    k.drum(M.joint, [0, 1.4, .148], [.05, .025, .05], [pi / 2, 0, 0]);
    if (!ult) { k.drum(M.chestW, [0, 1.4, .162], [.036, .01, .036], [pi / 2, 0, 0]); glowChest.push(WU([0, 1.4, .18])); }
    else { k.drum(M.ultronEye, [0, 1.4, .158], [.02, .01, .02], [pi / 2, 0, 0]); glowChest.push(WU([0, 1.4, .17])); }
    L(dk, [0, 1.55, -.01], [0, 1.61, -.005], .16, .14, G.ring);
    k.plate(G.pack, sh0, [0, 1.38, -.135], [.2, .22, .09]); for (const s of [-1, 1]) k.drum(M.joint, [s * .07, 1.26, -.18], [.035, .05, .035]);
    // ---- head
    const hd = o.head || [0, 0, 0];
    const hm = new T.Matrix4().makeRotationFromEuler(new T.Euler(hd[0], hd[1], hd[2] || 0)).setPosition(0, 1.61, .01);
    k.push(hm);
    L(sh0, [0, .01, -.01], [0, .28, -.01], .2, .235, G.helmet);
    for (const s of [-1, 1]) { k.drum(dk, [s * .1, .13, -.02], [.032, .012, .032], [0, 0, pi / 2]); }
    if (!ult) {
      k.plate(G.face, sh0, [0, .115, .098], [.15, .19, .26]);
      for (const s of [-1, 1]) { k.plate(G.eye, M.eyeW, [s * .036, .16, .115], [.042, .011, .03], [0, s * .12, s * -.1]); }
      k.box(M.joint, [0, .062, .128], [.05, .004, .006]);                           // mouth line
      for (const s of [-1, 1]) glowEyes.push([v(s * .036, .16, .123).applyMatrix4(hm).applyMatrix4(MU).toArray(), false]);
    } else {
      // half the faceplate torn away: the inner frame, a burning eye in its socket, the lit mouth
      k.plate(G.faceHalf, sh0, [.038, .115, .098], [.15, .19, .26]);
      k.span(M.endo, [-.035, .06, .06], [-.035, .2, .07], .08, .09, G.ball);
      for (let j = 0; j < 3; j++) k.rod(M.steel, [-.07 + j * .022, .05, .095], [-.06 + j * .02, .1, .102], .004);
      k.rod(M.steel, [-.075, .095, .07], [-.07, .2, .08], .006);
      for (const s of [-1, 1]) k.plate(G.eye, M.ultronEye, [s * .036, .16, s < 0 ? .105 : .115], [.042, .012, .03], [0, s * .12, s * -.1]);
      k.box(M.mouthW, [.005, .07, .125], [.06, .008, .006], [0, 0, -.06]);
      for (let j = 0; j < 4; j++) cable(j % 2 ? M.wire : M.wireR, [-.04 + j * .012, .04, .07], [-.05 + j * .015, -.06 - R() * .05, .08 + R() * .03], .003, .015);
      drip([.03, .02, .11], .05); drip([-.03, .03, .1], .03);
      for (const s of [-1, 1]) glowEyes.push([v(s * .036, .16, s < 0 ? .113 : .123).applyMatrix4(hm).applyMatrix4(MU).toArray(), true]);
      glowEyes.push([v(.005, .07, .13).applyMatrix4(hm).applyMatrix4(MU).toArray(), true]);
    }
    k.pop();
    // ---- arms
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, S0 = sh[i], H = hands[i], bare = ult && i === 0;
      const el = ik(S0, H, .29, .28, [s * .6, 1.0, -.5]);
      k.span(sh0, add3(S0, [s * .02, .0, 0]), add3(S0, [s * .1, .07, 0]), .19, .2, G.dome);  // pauldron
      if (!ult) k.span(red, add3(S0, [s * .07, .045, 0]), add3(S0, [s * .085, .055, 0]), .17, .18, G.band);
      k.span(M.joint, add3(S0, [0, .03, 0]), add3(S0, [0, -.03, 0]), .1, .1, G.ball);
      if (!bare) { L(sh0, mix(S0, el, .05), mix(S0, el, 1), .13, .135, G.upper); if (!ult) band(red, S0, el, .75, .12); }
      else { k.rod(M.endo, S0, el, .022); k.rod(M.steel, add3(S0, [0, -.03, .03]), add3(el, [0, 0, .03]), .01); for (let j = 0; j < 4; j++) cable(j ? M.wire : M.wireR, add3(S0, [0, -.03 * j, .03]), add3(el, [(R() - .5) * .1, -.14 - R() * .18, .03 + R() * .05]), .005, .02); }
      k.span(M.joint, el, add3(el, [0, -.001, .001]), .085, .085, G.ball);
      if (!bare) L(sh0, el, mix(el, H, .97), .12, .125, G.fore); else { k.rod(M.endo, el, H, .018); k.rod(M.steel, add3(el, [.02, 0, 0]), add3(H, [.02, 0, 0]), .008); }
      if (!ult) band(red, el, H, .9, .124);
      // hand: a rounded palm, four two-joint fingers, a thumb
      const fw = v(H).sub(v(el)).normalize(); const side = v(fw).cross(v(0, 0, 1)); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
      const palm0 = v(H).addScaledVector(fw, .005).toArray(), palm1 = v(H).addScaledVector(fw, .09).toArray();
      k.span(bare ? M.endo : sh0, palm0, palm1, .09, .05, G.cap);
      const curl = o.claw && i === o.claw - 1 ? .5 : .15;
      for (let j = 0; j < 4; j++) {
        const off = (j - 1.5) * .02, b0 = v(palm1).addScaledVector(side, off), b1 = b0.clone().addScaledVector(fw, .04).add(v(0, 0, .01)), b2 = b1.clone().addScaledVector(fw, .03 * (1 - curl)).add(v(0, -.005, .03 * curl + .008));
        k.span(bare ? M.endo : dk, b0.toArray(), b1.toArray(), .02, .02, G.cap); k.span(bare ? M.steel : sh0, b1.toArray(), b2.toArray(), .018, .018, G.cap);
        if (ult && !bare && j % 2) drip(b2.toArray(), .04 + R() * .04);
      }
      { const t0 = v(H).addScaledVector(fw, .03).addScaledVector(side, -s * .042), t1 = t0.clone().addScaledVector(fw, .04).addScaledVector(side, -s * .01).add(v(0, 0, .02)); k.span(bare ? M.endo : sh0, t0.toArray(), t1.toArray(), .02, .02, G.cap); }
      if (!ult && !sb) { k.drum(M.chestW, v(H).addScaledVector(fw, .05).add(v(0, 0, .024)).toArray(), [.016, .004, .016], [pi / 2, 0, 0]); if (o.fly || o.fire === i) glowPalms.push(WU(v(H).addScaledVector(fw, .1).toArray())); }
    }
    if (ult) {
      // the damage: the torn chest cavity, hanging cables, scorched patches, pistons, fluid running down
      k.span(M.endo, [-.11, 1.33, .12], [-.08, 1.49, .12], .13, .06, G.ball);
      for (let j = 0; j < 4; j++) k.rod(j % 2 ? M.steel : M.wire, [-.15 + j * .025, 1.47, .135], [-.13 + j * .022, 1.33, .14], .007);
      for (let j = 0; j < 14; j++) { const a = R() * tau, m = j % 4 === 0 ? M.wireR : j % 4 === 1 ? M.wireY : M.wire; const s0 = [-.1 + Math.cos(a) * .05, 1.34 + R() * .12, .13]; cable(m, s0, [s0[0] + (R() - .5) * .12, .9 + R() * .3, .16 + R() * .06], .005, .06); }
      for (let j = 0; j < 8; j++) { const a = R() * tau; cable(j % 3 ? M.wire : M.wireR, [Math.cos(a) * .05, 1.56, Math.sin(a) * .04 + .03], [Math.cos(a) * .08 + (R() - .5) * .05, 1.42 - R() * .1, Math.sin(a) * .05 + .1], .004, .02); }
      k.rod(M.steel, [-.2, 1.44, .02], [-.27, 1.22, .07], .014);
      L(M.char, [.0, 1.3, -.012], [.0, 1.5, -.012], .49, .29, G.ring);   // a burnt band round the chest
      for (let j = 0; j < 8; j++) { const x = (R() - .3) * .24; drip([x, 1.2 + R() * .3, .15], .04 + R() * .08); }
      for (let j = 0; j < 4; j++) { const x = -.08 + j * .05; k.span(M.fluid, [x, 1.3, .15], [x + (R() - .5) * .03, 1.0 - R() * .08, .16], .01, .004); }
      k.plate(G.pec, M.scorched, [.1, 1.42, .118], [.2, .15, .35], [-.3, .5, .15]);   // the one chest plate left, buckled
    }
    if (o.number && !ult) {
      const key = o.number; if (!numberTex.has(key)) numberTex.set(key, std('#ffffff', .4, .4, { map: K.tex(K.cv(64, 32, g => { g.fillStyle = '#d9dde1'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#1b1e22'; g.font = '700 26px Roboto Condensed, Arial'; g.textAlign = 'center'; g.fillText(String(key).padStart(2, '0'), 32, 26); })) }));
      k.box(numberTex.get(key), [-.13, 1.27, .125], [.045, .022, .004], [0, -.45, 0]);
    }
    k.pop();   // upper body
    k.pop();
    return { mat, hand: WU(hands[1]), handL: WU(hands[0]), chest: WU([0, 1.36, 0]) };
  }

  // ---------------------------------------------------------------- the team, in party clothes
  // CH civilian figures re-dressed per character (no likenesses: neutral heads, only hair colour and length).
  const recol = new Map();
  function dress(fig, map) {
    fig.traverse(o => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material.color) return;
      const hx = '#' + o.material.color.getHexString(), to = map[hx]; if (!to) return;
      const key = o.material.uuid + to; if (!recol.has(key)) { const m = o.material.clone(); m.color.set(to); recol.set(key, m); }
      o.material = recol.get(key);
    });
  }
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990'];
  const skinMap = c => Object.fromEntries(SKINS.map(s => [s, c]));
  let person = function (S, root, kind, at, ry, o, dressMap, extra) {
    const holder = { add: g => root.add(g), up: f => S.up(f), label: () => {} };
    let f; try { f = CH.figure(holder, kind, at[0], at[2], { y: at[1], ry, ...o }); } catch (e) { console.warn('figure', kind, e); return null; }
    if (dressMap) dress(f, dressMap);
    if (extra) extra(f);
    return f;
  };
  function team(S, root, k, st) {
    if (!window.CH) return;
    const toU = st ? [st.U[0], 0, st.U[1]] : [14.2, 0, 8.3];   // Ultron, for facing
    const face = (x, z, t = toU) => Math.atan2(t[0] - x, t[2] - z);
    // the still places everyone itself: st.at[name] = [x, z, turn, { pose... }]
    const person0 = person, done = {};
    person = (S, root, kind, at, ry, o, map, extra) => {
      const name = NAMES[Object.keys(done).length], q = st && st.at[name]; done[name] = 1;
      if (q) { at = [q[0], floorAt(q[0], q[1]), q[1]]; ry = face(q[0], q[1]) + (q[2] || 0); o = { ...o, ...(q[3] || {}) }; }
      const f = person0(S, root, kind, at, ry, o, map, extra); if (st) st.fig[name] = f; return f;
    };
    // Thor: long blond hair, short beard, dark jacket over a henley; snatching up Mjolnir and swinging for Ultron.
    person(S, root, 'thor-street', [16.9, FL, 5.6], face(16.9, 5.6) - .35, { pose: 'punch', phase: 1.1 }, { '#15171c': '#2f3441', '#314057': '#262a30' }, f => {
      const h = f.rig.hands; h[0].children.filter(c => c.isGroup).forEach(c => c.visible = false);
      f.traverse(o => { if (o.isMesh && o.morphTargetInfluences) o.visible = false; });   // no coat tails at the party
      const kk = kit(h[1]); mjolnir(kk, [-.02, -.13, .047], [0, 0, .25], false); kk.finish();
    });
    // Steve: blue-grey shirt, dark trousers; squared up to Ultron.
    person(S, root, 'civilian', [19.6, FL, -7.6], face(19.6, -7.6) , { pose: 'fight', outfit: 'tailored', phase: .2 }, { '#323541': '#8ea7c2', '#161922': '#3a3d44', '#513227': '#9c7a4a', ...skinMap('#e2ad88') });
    // Tony: dark suit, dark shirt; turned to face what he built.
    person(S, root, 'civilian', [16.6, FL, 3.6], face(16.6, 3.6), { pose: 'stand', outfit: 'tailored' }, { '#323541': '#2a2b30', '#161922': '#1a1b1f', '#513227': '#2b1d16', ...skinMap('#d9a07c') });
    // Natasha: black, red shoulder-length hair; squaring up.
    person(S, root, 'civilian', [25.2, FL, 10.8], face(25.2, 10.8) + .3, { pose: 'fight', outfit: 'mj', phase: .7 }, { '#282b39': '#16161a', '#161922': '#121216', '#301c19': '#8a2f1b', ...skinMap('#efc4a6') });
    // Clint: down behind the bar.
    person(S, root, 'civilian', [CUT.x + 1.45, FL, -12.6], pi / 2 + .3, { pose: 'crouch', outfit: 'casual' }, { '#e4e0d8': '#2e2c2b', '#161922': '#2f3440', '#3d5577': '#2f3440', '#af8049': '#5c4433', ...skinMap('#d9a07c') });
    // Bruce: lavender shirt, turning to look.
    person(S, root, 'civilian', [17.4, FL, 12], face(17.4, 12), { pose: 'gesture' }, { '#ac5237': '#7c6f93', '#c59949': '#7c6f93', '#58848b': '#7c6f93', '#43556f': '#7c6f93', '#927593': '#7c6f93', '#383b40': '#7c6f93', '#161922': '#3b3833', '#513227': '#3a2e28', ...skinMap('#cf9b7a') });
    // Rhodey: dark suit, in the pit, braced.
    person(S, root, 'civilian', [24.2, F, -2.8], face(24.2, -2.8), { pose: 'fight', outfit: 'tailored', phase: 1.5 }, { '#323541': '#24272f', '#161922': '#1c1d22', '#513227': '#151110', ...skinMap('#6a4330') });
    // Maria Hill: dark top and trousers, hair back; pistol out.
    person(S, root, 'civilian', [27.4, FL, 4.2], face(27.4, 4.2), { pose: 'fight', outfit: 'mj', phase: 2.1 }, { '#282b39': '#262a33', '#161922': '#1b1d22', '#301c19': '#2a1a12', ...skinMap('#e8bb9a') }, f => {
      const kk = kit(f.rig.hands[1]); kk.box(M.blackMetal, [0, -.02, .09], [.03, .1, .17]); kk.box(M.blackMetal, [0, -.08, .03], [.028, .1, .04], [.25, 0, 0]); kk.finish();
    });
    person = person0;
  }
  const NAMES = ['thor', 'steve', 'tony', 'natasha', 'clint', 'bruce', 'rhodey', 'hill'];
  const floorAt = (x, z) => x > 17.5 && x < 25.5 && z > -5 && z < 7 ? F + .05 : FL;

  // ---------------------------------------------------------------- the Legion turns
  function legion(S, k, root, st) {
    // Ultron: limping in from the lab doorway, head cocked, dragging the stripped arm.
    // Hunched, facing the team, head up and cocked, the stripped arm hanging, the good hand clawed toward them,
    // the left leg dragging behind with the toe down.
    robot(k, { p: st ? [st.U[0], FL, st.U[1]] : [14.2, FL, 8.3], yaw: st ? st.Uyaw : Math.atan2(19.5 - 14.2, 1.5 - 8.3), roll: -.05, hunch: st ? .6 : .72, ultron: true, head: st ? [-.5, -.3, .26] : [-.62, .12, .24],
      hands: [[-.27, .86, -.18], [.3, 1.36, .48]], claw: 2, feet: [[-.16, .1, -.46], [.13, .07, .22]], toe: [.75, 0] });
    // Drone bursting in through the bar wall, arms forward.
    robot(k, { p: [CUT.x + 1.4, FL + 2.1, -.6], yaw: pi / 2 + .25, lean: .65, number: 4, fly: true,
      hands: [[-.3, 1.55, .5], [.32, 1.45, .55]], feet: [[-.15, .15, -.35], [.12, .3, -.1]] });
    // Drone over the bar end, firing at Steve.
    const d2 = robot(k, { p: [21.2, FL + 1.5, -10.2], yaw: Math.atan2(19.6 - 21.2, -7.6 + 10.2) , lean: .3, number: 2, fly: true, fire: 1,
      hands: [[-.35, 1.0, .1], [.25, 1.5, .62]], feet: [[-.14, .1, -.15], [.12, .2, -.25]] });
    // Drone at the window coming for Natasha and Hill.
    robot(k, { p: st ? st.drone : [27.2, FL + 1.1, 9], yaw: st ? Math.atan2(st.U[0] - st.drone[0], st.U[1] - st.drone[2]) : Math.atan2(25.2 - 27.2, 10.8 - 9) + .3, lean: .4, number: 6, fly: true,
      hands: [[-.3, 1.3, .55], [.33, 1.35, .5]], feet: [[-.12, .1, -.3], [.13, .25, -.2]] });
    // A repulsor bolt from the bar-end drone at Steve, with a scorch on the floor.
    const a = d2.hand, b = [19.9, FL + 1.2, -7.9];
    k.span(M.repulsor, a, b, .07, .07);
    blooms(root, [a], '#cfeeff', 1.4, .9); blooms(root, [b], '#e9f6ff', 1.1, .6);
    // sparks off the hole in the wall
    const R = rng(5), sp = [];
    for (let i = 0; i < 40; i++) sp.push([CUT.x + .4 + R() * 1.6, FL + 1 + R() * 3, -2.5 + R() * 3.4]);
    blooms(root, sp, '#ffc46a', .18, .9);
    const wl = new T.PointLight('#ffb35a', 2, 9, 1.8); wl.position.set(CUT.x + 1, FL + 2.4, -.8); root.add(wl);
  }

  // ---------------------------------------------------------------- outside: the scepter leaving, the Quinjet in the hangar
  function scepter(k, p, dir) {
    const d = v(dir).normalize(), a = v(p).addScaledVector(d, -.55).toArray(), b = v(p).addScaledVector(d, .62).toArray();
    k.rod(M.scepterGold, a, b, .016); k.oval(M.scepterGold, b, [.05, .05, .05]);
    k.span(M.scepterBlade, b, v(b).addScaledVector(d, .26).toArray(), .03, .012);
    k.oval(M.gem, v(b).addScaledVector(d, .06).toArray(), [.035, .035, .035]);
    return v(b).addScaledVector(d, .06).toArray();
  }
  function quinjet(k, p, ry) {
    k.push(new T.Matrix4().makeRotationY(ry).setPosition(...p));
    // ~19 m long, ~16 m span; dark grey; the 2015 jet with twin canted tail fins and nacelles in the wings.
    k.oval(M.jet, [0, 2.4, 0], [9.5, 1.6, 2.1]); k.box(M.jet, [-1.5, 2.1, 0], [12, 2, 3.4]);
    k.oval(M.jetGlass, [7.4, 3.1, 0], [2, .7, 1.2]);
    for (const s of [-1, 1]) {
      k.push(new T.Matrix4().makeTranslation(0, 2.2, s * 1.6));
      k.box(M.jet, [-2, 0, s * 3.2], [6.5, .35, 6.6], [0, s * .35, 0]); k.box(M.jetDk, [-1.6, .2, s * 3.8], [2.2, .9, 2.2]);
      k.box(M.jet, [-7.2, 1.8, s * .8], [3, 3.2, .25], [s * -.45, 0, .35]);
      k.drum(M.jetDk, [-6.5, -.1, s * 1.1], [.7, 2, .7], [0, 0, pi / 2]);
      k.box(M.jetLight, [-1.2, .05, s * 6.4], [.15, .1, .15]);
      k.pop();
    }
    for (const [x, z] of [[5, 0], [-3, 1.6], [-3, -1.6]]) k.drum(M.jetDk, [x, .5, z], [.18, 1, .18]);
    k.pop();
  }

  // ---------------------------------------------------------------- planned camera loop
  // The engine swings the azimuth round the home view. On top of that the camera holds the wide, pushes in on the
  // lounge, closer on Ultron and Thor, up to the lab, and back out. ?beat=0..3 pins one beat for review renders.
  function loop(S, beats, toW) {
    const qs = new URLSearchParams(location.search), q = qs.get('beat'), pin = q == null ? null : +q;
    // ?cam=x,y,z,tx,ty,tz (tower-local) with ?beat=5: a free review camera.
    if (qs.get('cam')) { const c = qs.get('cam').split(',').map(Number); beats[5] = { p: toW(c.slice(0, 3)), t: toW(c.slice(3, 6)) }; }
    const ss = T.MathUtils.smoothstep, saved = { p: new T.Vector3(), q: new T.Quaternion() }, mine = new T.Vector3();
    const key = [[0, 0], [.08, 0], [.14, 1], [.26, 1], [.32, 2], [.44, 2], [.5, 3], [.62, 3], [.68, 4], [.8, 4], [.88, 0], [1, 0]];
    let cam = null, live = !matchMedia('(prefers-reduced-motion: reduce)').matches || pin != null, held = false, st = null;
    addEventListener('pointerdown', () => { if (pin == null) live = false; }, { passive: true });
    const pose = (i, j, e) => ({ p: v(beats[i].p).lerp(v(beats[j].p), e), t: v(beats[i].t).lerp(v(beats[j].t), e) });
    S.up(t => {
      if (cam && held && cam.position.equals(mine)) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); } held = false;
      if (pin != null) { st = pin > 0 ? { w: 1, ...pose(pin, pin, 0) } : null; return; }
      const u = (t % 96) / 96; let i = 0; while (u > key[i + 1][0]) i++;
      const [u0, b0] = key[i], [u1, b1] = key[i + 1], e = ss(u, u0, u1);
      if (b0 === 0 && b1 === 0) st = null;
      else if (b0 === 0) st = { w: e, ...pose(b1, b1, 0) };
      else if (b1 === 0) st = { w: 1 - e, ...pose(b0, b0, 0) };
      else st = { w: 1, ...pose(b0, b1, e) };
    });
    const prev = S.cull;
    S.cull = c => {
      cam = c;
      if (live && st && st.w > 0) {
        saved.p.copy(c.position); saved.q.copy(c.quaternion); held = true;
        const look = new T.Vector3(); c.getWorldDirection(look); const tgt0 = c.position.clone().add(look.multiplyScalar(300));
        const w = st.w * st.w * (3 - 2 * st.w);
        c.position.lerp(st.p, w); c.lookAt(tgt0.lerp(st.t, w)); c.updateMatrixWorld(); mine.copy(c.position);
      }
      prev?.(c);
    };
  }

  // ---------------------------------------------------------------- the still
  // Laid out from the hero camera: `ahead` metres along its view and `side` metres to its right, on the floor.
  function plan() {
    const C = [12.35, FL + 1.5, 9.3], f = [.898, -.44], r = [.44, .898];
    const at = (ahead, side) => [C[0] + f[0] * ahead + r[0] * side, C[2] + f[1] * ahead + r[1] * side];
    const U = at(3.5, .95);
    return {
      C, T: [C[0] + f[0] * 12, FL + .2, C[2] + f[1] * 12], U, Uyaw: Math.atan2(f[0] * .72 - r[0] * .69, f[1] * .72 - r[1] * .69), at2: at,
      drone: [...at(17, -2.2).slice(0, 1), FL + 3.1, at(17, -2.2)[1]], fig: {},
      at: {
        thor: [...at(5.1, -.45), -.25, { pose: 'punch', phase: 1.1 }], steve: [...at(6.3, -1.55), 0, { pose: 'fight', phase: .2 }],
        tony: [...at(6.6, .7), .1, { pose: 'gesture', phase: .4 }], natasha: [...at(8.6, 1.9), .25, { pose: 'fight', phase: .7 }],
        clint: [...at(12.6, .7), 0, { pose: 'fight', phase: 1.9 }], bruce: [...at(9.6, .2), 0, { pose: 'gesture', phase: 2.2 }],
        rhodey: [...at(11.4, -1.3), 0, { pose: 'fight', phase: 1.5 }], hill: [...at(7.8, -2.6), 0, { pose: 'fight', phase: 2.1 }],
      },
    };
  }
  function dressStill(k, root, st) {
    const R = rng(2015), rn = (a, b) => a + R() * (b - a);
    // the glass the cutaway takes off: mullions, transoms and panes on the nose and the downtown side
    const nb = noseAt(FL), nt = noseAt(ROOF), ny = y => noseAt(y) - .05;
    for (let z = -14.4; z <= 14.41; z += 2.4) k.span(M.blackMetal, [nb, FL, z], [nt, ROOF, z], .09, .16);
    for (const y of [FL + .08, MEZ, ROOF - .2]) k.box(M.blackMetal, [ny(y), y, 0], [.14, .1, 28.8]);
    const pane = new T.MeshPhysicalMaterial({ color: '#b9d6e6', roughness: .04, metalness: 0, transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide });
    k.span(pane, [nb, FL, 0], [nt, ROOF, 0], .02, 28.8);
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 2; i++) { const u = i / 2; k.span(M.blackMetal, [nb - 3 * u, FL, s * (14.4 + 3 * u)], [nt - 3 * u, ROOF, s * (14.4 + 3 * u)], .09, .16); }
      for (const y of [FL + .08, MEZ, ROOF - .2]) k.span(M.blackMetal, [ny(y), y, s * 14.4], [ny(y) - 3, y, s * 17.4], .1, .14);
    }
    for (let x = CUT.x + .6; x < nb - 3; x += 2.4) k.box(M.blackMetal, [x, (FL + ROOF) / 2, -17.45], [.09, ROOF - FL, .16]);
    for (const y of [FL + .08, MEZ, ROOF - .2]) k.box(M.blackMetal, [(CUT.x + nb - 3) / 2, y, -17.45], [nb - 3 - CUT.x, .1, .14]);
    k.box(pane, [(CUT.x + nb - 3) / 2, (FL + ROOF) / 2, -17.5], [nb - 3 - CUT.x, ROOF - FL, .02]);
    // what he has dragged in: oil in a broken line from the doorway, a cable still caught on the frame, bits of shell
    const [ux, uz] = st.U;
    for (let i = 0; i < 46; i++) { const u = i / 45, x = CUT.x + .3 + (ux - CUT.x - .3) * u + rn(-.12, .12), z = 8.6 + (uz - 8.6) * u + rn(-.22, .22) + Math.sin(u * 9) * .12; k.drum(M.oil, [x, FL + .006, z], [rn(.015, .05), .004, rn(.012, .04)]); }
    for (let i = 0; i < 7; i++) k.drum(M.oil, [ux + rn(-.35, .35), FL + .006, uz + rn(-.35, .35)], [rn(.05, .16), .004, rn(.05, .14)]);
    for (let i = 0; i < 3; i++) { const a = [ux - .5 - i * .12, FL + .02, uz + .25 + i * .1], b = [CUT.x + .5 + i * .3, FL + .02, 8.2 + i * .35]; k.span([M.wire, M.wireR, M.wireY][i], a, mix(a, b, .5).map((q, j) => j === 2 ? q + .3 - i * .25 : q), .018); k.span([M.wire, M.wireR, M.wireY][i], mix(a, b, .5).map((q, j) => j === 2 ? q + .3 - i * .25 : q), b, .018); }
    for (let i = 0; i < 14; i++) { const u = R(), x = CUT.x + .6 + (ux - CUT.x) * u + rn(-.6, .6), z = 8.6 + (uz - 8.6) * u + rn(-.7, .7); k.box(i % 3 ? M.scorched : M.endo, [x, FL + .015, z], [rn(.03, .12), .02, rn(.03, .09)], [0, R() * tau, 0]); }
    // the party, a second after it stopped: glasses let go of, a tray going over, a bottle on its side still pouring
    const drop = (x, y, z, tip) => { k.drum(M.glass, [x, y, z], [.035, .12, .035], [tip, 0, tip * .6]); for (let i = 0; i < 5; i++) k.oval(M.bottleB, [x + rn(-.1, .1), y - .05 - i * .06, z + rn(-.1, .1)], [.012, .02, .012]); };
    const [tx, tz] = st.at.tony, [bx, bz] = st.at.bruce, [nx, nz] = st.at.natasha, [hx, hz] = st.at.thor;
    drop(bx - .35, floorAt(bx, bz) + .62, bz + .3, 1.2); drop(nx + .4, FL + .3, nz - .3, 2.1);
    for (const [x, z] of [[tx - .9, tz + .7], [hx + .7, hz + .9]]) {   // glasses already down and broken
      for (let i = 0; i < 16; i++) k.box(M.shard, [x + rn(-.3, .3), FL + .012, z + rn(-.3, .3)], [rn(.02, .08), .008, rn(.02, .06)], [rn(-.3, .3), R() * tau, 0]);
      k.drum(M.oilAmber || (M.oilAmber = std('#6a4a22', .08, .2)), [x, FL + .004, z], [rn(.12, .2), .003, rn(.09, .15)]);
    }
    // a cocktail table going over beside Thor, what was on it sliding off
    { const [x, z] = st.at2(5.6, -2.5);
      k.push(new T.Matrix4().makeRotationZ(.42).setPosition(x, FL, z));
      k.drum(M.chrome, [0, .55, 0], [.04, 1.1, .04]); k.drum(M.barTop, [0, 1.1, 0], [.38, .03, .38]); k.drum(M.chrome, [0, .02, 0], [.25, .03, .25]);
      k.pop();
      k.drum(M.bottleC, [x - .62, FL + .78, z + .1], [.04, .26, .04], [.9, 0, 1.2]); k.drum(M.glass, [x - .55, FL + .62, z - .15], [.035, .12, .035], [.4, 0, 1.9]); k.drum(M.glass, [x - .75, FL + .34, z + .2], [.035, .12, .035], [2.2, 0, .7]);
      k.drum(M.barTop, [x - .7, FL + .9, z - .05], [.13, .01, .13], [.5, 0, .9]);
    }
    // party things on the floor and the low wall of the pit: bottles, plates, napkins, a jacket over the sofa back
    for (let i = 0; i < 22; i++) { const [x, z] = st.at2(rn(3.5, 10), rn(-3, 3.2)), y = floorAt(x, z); if (Math.hypot(x - ux, z - uz) < .5) continue;
      if (i % 4 === 0) k.drum(M.bottleA, [x, y + .035, z], [.03, .22, .03], [pi / 2, 0, R() * tau]);
      else if (i % 4 === 1) k.box(M.cushionLt, [x, y + .008, z], [.16, .01, .16], [0, R() * tau, 0]);
      else k.drum(M.glass, [x, y + .036, z], [.035, .12, .035], [pi / 2, 0, R() * tau]); }
    k.box(M.leather, [18.9, F + .92, 3.9], [.7, .08, .5], [0, .9, .1]);
  }
  // heads on the thing in the doorway; the hands that held a glass a second ago
  function poseStill(st) {
    const fig = st.fig, look = (f, yaw, pitch) => { if (f && f.rig) { f.rig.head.rotation.y = yaw; f.rig.head.rotation.x = pitch; } };
    look(fig.thor, .3, -.05); look(fig.steve, .1, -.04); look(fig.tony, -.1, -.02); look(fig.natasha, -.3, 0); look(fig.bruce, 0, -.05); look(fig.rhodey, .1, -.1); look(fig.hill, 0, -.06); look(fig.clint, -.1, -.08);
  }

  // ---------------------------------------------------------------- build
  SC.ultron.build = async function (S, D) {
    const gct = ll(D, 40.75272, -73.97723), met = ll(D, 40.75352, -73.97653), chr = ll(D, 40.75162, -73.97546);
    const B = await SC._h.baseA(S, D, 'night', { cut: [[met[0], met[1], 48]], shadow: 140, at: [met[0], 210, met[1]] });
    const ry = GRID + pi;
    const tower = L.tower(S, met[0], met[1], { ry, variant: 'avengers', logo: true, lit: B.lit + .6 });
    await SC._h.pause();
    // Grand Central, the viaduct and the Chrysler Building below are the city's own (districts/gct.js)
    K.districts.use(S, D, 'gct', { without: ['crowd'] });

    const root = new T.Group(); root.position.set(met[0], 0, met[1]); root.rotation.y = ry; S.add(root);
    const toW = p => v(p).applyAxisAngle(v(0, 1, 0), ry).add(v(met[0], 0, met[1])).toArray();
    cutTower(S, tower, root);

    const k = kit(root);
    const st = K.still ? plan() : null;
    lounge(S, k, root); lab(S, k, root); legion(S, k, root, st); surfaces(root);
    if (st) dressStill(k, root, st);
    await SC._h.pause();
    // The drone that grabs the scepter, already out through the glazing over the deck and banking away west.
    const dz = robot(k, { p: [36.5, 222.6, -9.5], yaw: pi / 2 - .5, lean: 1.15, number: 5, fly: true,
      hands: [[-.3, 1.2, .3], [.38, 1.75, .45]], feet: [[-.12, .3, -.45], [.12, .45, -.5]] });
    const gem = scepter(k, dz.hand, [Math.cos(-.4), .25, Math.sin(-.4)]);
    blooms(root, [gem], '#8fd3ff', 1.8, .9);
    const gl = new T.PointLight('#8fd3ff', 1.6, 10, 1.8); gl.position.set(...gem); root.add(gl);
    quinjet(k, [17, 205.15, 0], 0);
    blooms(root, glowJets, '#ffe0b0', .55, .95); blooms(root, glowPalms, '#e2f4ff', .5, .95);
    blooms(root, glowEyes.filter(e => !e[1]).map(e => e[0]), '#d8ecff', .09, .9); blooms(root, glowEyes.filter(e => e[1]).map(e => e[0]), '#ffffff', .12, 1); blooms(root, glowChest, '#e6f6ff', .16, .8);
    k.finish(true);
    team(S, root, k, st);

    await SC._h.pause();
    // Interior light: warm in the lounge, cool in the lab; the cut glows out over Midtown.
    for (const [p, c, i, d] of [[[20.5, 223, 1], '#ffcf98', 4, 24], [[14.5, 222.6, -10.5], '#ffc68a', 2.2, 12], [[16, 222.6, 12], '#ffd2a0', 2, 13], [[27, 227.5, 0], '#ffdcb0', 2.2, 20], [[18, 230.8, 0], '#a9cfff', 1.6, 18]]) {
      const l = new T.PointLight(c, i, d, 1.4); l.position.set(...p); root.add(l);
    }
    const spill = new T.SpotLight('#ffd7a8', 3, 90, .7, .6, 1.2); spill.position.set(...toW([24, 228, 0])); spill.target.position.set(...toW([60, 205, -10])); S.add(spill, spill.target);
    await SC._h.pause();
    // A Quinjet-bay glow in the hangar under the lounge.
    const hang = new T.PointLight('#bcd9ff', 3, 30, 1.5); hang.position.set(...toW([14, 213, 0])); S.add(hang);

    await SC._h.pause();
    // Traffic on Park Avenue and 42nd round the terminal, headlights and tail lights at night.
    const R = rng(9), tl = [];
    for (let i = 0; i < 160; i++) {
      const along = (R() - .5) * 900, lane = (R() < .5 ? -1 : 1) * (2 + R() * 6), ax = R() < .6;
      const [x, z] = ax ? K.mg(gct, lane, along) : K.mg(gct, along, -18 + lane);
      if (B.ix.inside(x, z, 1)) continue;
      tl.push([x, 1, z]);
    }
    blooms(S.scene, tl.filter((_, i) => i % 2), '#ffe2b0', 3, .6); blooms(S.scene, tl.filter((_, i) => !(i % 2)), '#ff4a3a', 2.4, .55);

    S.label('Avengers Tower', ...toW([-5, 285, 0]));
    S.label('The party floor', ...toW([30, 226, -14]));
    S.label("Ultron's first body", ...toW(st ? [st.U[0], 220.9, st.U[1]] : [14.2, 221.5, 8.3]));
    S.label("Tony's lab", ...toW([16, 231, -12]));
    S.label('Iron Legion drone with the scepter', ...toW([34, 223.5, -8]));

    const beats = [
      // the opening: Ultron's entrance, over the team's shoulders as they turn to him
      { p: toW([22.4, FL + 2.1, 2]), t: toW([14.6, FL + 1.2, 7.9]) },
      { p: toW([268, 238, -205]), t: toW([6, 196, 0]) },
      { p: toW([54, 226.5, -33]), t: toW([19.5, 223.6, -.5]) },
      { p: toW([22.8, 221.1, 11.6]), t: toW([15.3, 219.8, 6.6]) },
      { p: toW([38, 230.5, -19]), t: toW([17.5, 227.6, 0]) },
    ];
    S.cam = cam(beats[0].p, beats[0].t, 40); S.camPlanned = true; S.swing = .45; S.near = .3;
    S.frameAt = (x, y, z) => toW([x, y, z]);
    if (st) {
      // One frame: from just inside the lab doorway, behind the broken drone's shoulder as it stops four steps into
      // the room; the party has turned to it, glasses still in hand, and Midtown stands in the glass behind them.
      S.still = 2; S.maxPolar = pi * .7;
      const tall = innerWidth < innerHeight * .8, ph = st.at2(12, 1.5);   // a phone held upright sees the middle of the frame: turn to keep the drone and Thor both in it
      S.cam = tall ? cam(toW(st.C), toW([ph[0], FL - .5, ph[1]]), 74) : cam(toW(st.C), toW(st.T), 52); S.orbit = { az: [-.05, .35], dist: [.6, 1.06], polar: [1.25, 1.72] };
      root.updateMatrixWorld(true); const inv = new T.Matrix4().copy(root.matrixWorld).invert(), q = new T.Vector3();
      S.solid = () => 0;   // the camera is inside the tower: the rooms' own walls keep it in
      S.blocked = (x, y, z) => { q.set(x, y, z).applyMatrix4(inv); return q.x < CUT.x + .45 || q.z > 16.9 || q.y < FL + .35 || q.y > MEZ - .7; };
      S.onStill = () => poseStill(st);
      if (window.STK) STK.hold(S);
      return;
    }
    loop(S, beats, toW);
  };
})();
