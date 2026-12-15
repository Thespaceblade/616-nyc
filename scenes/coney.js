// 616 NYC | Moving-day crash (Spider-Man: Homecoming, autumn 2016 in story). Night on Coney Island beach.
// The cloaked Stark cargo jet has belly-landed along the sand east of the Steeplechase Pier, broken its back and
// spilled the Avengers' crates down a burning furrow. In the wreck the Vulture, his Mark 2 wings failing, lifts the
// crate of arc reactors off the sand; Peter, in his homemade suit, leaps off the broken fuselage and webs him.
// The Parachute Jump, the Thunderbolt, the Wonder Wheel and the Cyclone are lit up behind the boardwalk.
// Metres. Beach-local axes (the wreck group): +x east along the beach, +z out to sea.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, P } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const BEACH = .147;   // the shore runs a little north of east here (Riegelmann Boardwalk, OSM)

  P.coneyNight = {
    sky: { top: '#04060d', mid: '#1e2436', bot: '#0b0d14', stars: .45, sun: [.3, .35, .88], sunCol: '#28304a', fog: '#1a1e2c', near: 450, far: 4200 },
    li: { sky: '#5a6690', ground: '#1d1813', hemi: .62, sunCol: '#aebdff', sun: .7, dir: [.25, .6, .75] }, lit: 1.8, exp: 1.18,
  };
  // Surveyed lines (OpenStreetMap): the boardwalk's centreline and the high-water coastline, west to east.
  const WALK = [[40.57158, -73.99255], [40.57174, -73.99046], [40.57202, -73.98929], [40.5725, -73.98735], [40.57255, -73.98519], [40.57263, -73.98448], [40.57274, -73.98355], [40.5729, -73.98215], [40.57304, -73.98095], [40.57317, -73.97978], [40.5733, -73.97856], [40.57345, -73.97723], [40.57359, -73.97581], [40.57391, -73.97293], [40.57414, -73.97129], [40.57455, -73.96906]];
  const COAST = [[40.57022, -73.99296], [40.57045, -73.99077], [40.57066, -73.98938], [40.57084, -73.98793], [40.57103, -73.98646], [40.57123, -73.98499], [40.57134, -73.98423], [40.57148, -73.9835], [40.57159, -73.98276], [40.5718, -73.98141], [40.57189, -73.98055], [40.57201, -73.97927], [40.57206, -73.97848], [40.57205, -73.97707], [40.57217, -73.97624], [40.5723, -73.97493], [40.5724, -73.97405], [40.57252, -73.97277], [40.57262, -73.97149], [40.5728, -73.9708], [40.57291, -73.96957], [40.57319, -73.96819]];

  // ------------------------------------------------------------------ instanced workshop
  const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 16, 11),
    cone = new T.CylinderGeometry(0, 1, 1, 10), rock = new T.DodecahedronGeometry(1, 0);
  const Mt = {
    paint: std('#fff', .5, .12), metal: std('#fff', .32, .75), matte: std('#fff', .86), wood: std('#fff', .9),
    glass: std('#fff', .08, .4, { envMapIntensity: 1.4 }),
    lit: new T.MeshBasicMaterial({ color: '#fff' }), hot: new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }),
  };
  Mt.lit.userData.noShadow = Mt.hot.userData.noShadow = true;
  function kit() {
    const groups = new Map(); let M = new T.Matrix4();
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = M; M = M.clone().multiply(mat(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); M = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([M.clone().multiply(tr), new T.Color(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(cube, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, ry, rz) => part(drum, m, col, mat(x, y, z, r, h, r, rx, ry, rz));
    const ball = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(egg, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const stone = (col, x, y, z, s, ry) => part(rock, Mt.matte, col, mat(x, y, z, s, s * .7, s, 0, ry, 0));
    function rod(m, col, a, b, r, g = drum) { const A = V(...a), B = V(...b), u = B.clone().sub(A), L = u.length(); if (L < 1e-4) return; part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.normalize()), V(r, L, r))); }
    const geo = (g, m, col) => part(g, m, col, new T.Matrix4());
    function finish(parent, shadow = true) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); });
        im.castShadow = shadow && !m.userData.noShadow; im.receiveShadow = !m.userData.noShadow; im.frustumCulled = false;
        parent.add(im);
      }
      groups.clear();
    }
    return { at, box, cyl, ball, stone, rod, geo, finish };
  }
  function points(n, size, color, map, add = true, op = 1) {
    const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const col = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.PointsMaterial({ map, color, size, vertexColors: true, transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false });
    const o = new T.Points(g, m); o.frustumCulled = false; return { o, pos, col, g, m };
  }
  const flatShape = pts => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; };
  const slabGeo = (pts, y, h) => new T.ExtrudeGeometry(flatShape(pts), { depth: h, bevelEnabled: false }).rotateX(-pi / 2).translate(0, y, 0);

  // ------------------------------------------------------------------ the Stark cargo jet, broken on the sand
  // A blended-wing freighter in cloaking tiles (Imageworks: tiles after BAE's Adaptiv camouflage), four engines on
  // its back. Plane-local: +x is the nose.
  let tileMap;
  function tiles() {
    if (tileMap) return tileMap;
    const R = rng(3);
    tileMap = tex(cv(512, 512, g => {
      g.fillStyle = '#5a6068'; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 70 + R() * 40 | 0, b = R() < .06; g.fillStyle = b ? `rgb(${120 + R() * 60 | 0},${150 + R() * 70 | 0},${170 + R() * 60 | 0})` : `rgb(${v},${v + 4},${v + 9})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
      g.strokeStyle = 'rgba(15,17,20,.9)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); }
    }));
    tileMap.wrapS = tileMap.wrapT = T.RepeatWrapping; tileMap.repeat.set(3, 3);
    return tileMap;
  }
  // Plan and thickness of the blended wing (plane-local metres, nose toward -x, z across the span).
  const lin = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, A] = pts[i - 1], [b, Bv] = pts[i]; return A + (Bv - A) * (x - a) / (b - a); } return pts[pts.length - 1][1]; };
  const SPAN = [[-24, 0], [-22, 2.4], [-18, 4.6], [-12, 6.4], [-6, 8.4], [12, 26], [16.5, 26.6], [18.5, 10], [22, 7.5]];
  const THK = [[-24, 0], [-22, 1.5], [-18, 3], [-10, 4.1], [4, 4.3], [14, 3.4], [22, 1.8]];
  const thick = (x, z) => { const b = Math.max(lin(SPAN, x), .01), fw = Math.min(6.2, b), a = Math.abs(z);
    const tf = lin(THK, x) * Math.sqrt(Math.max(0, 1 - (a / fw) ** 2)), tw = 1.1 * Math.sqrt(Math.max(0, 1 - a / b)) * Math.min(1, b / 8);
    return Math.max(tf, tw); };
  const topY = (x, z) => thick(x, z) * .7, botY = (x, z) => -thick(x, z) * .3;
  // Loft one piece of the airframe between x0..x1 and z0..z1 (clipped to the plan), closed round its borders.
  function airframe(x0, x1, z0, z1, nu = 56, nv = 44) {
    const P = [], UV = [], I = [], grid = (top) => { const base = P.length / 3;
      for (let i = 0; i <= nu; i++) { const x = x0 + (x1 - x0) * i / nu, b = lin(SPAN, x), za = Math.max(-b, z0), zb = Math.min(b, z1);
        for (let j = 0; j <= nv; j++) { const z = za + (zb - za) * j / nv; P.push(x, top ? topY(x, z) : botY(x, z), z); UV.push(x / 16, z / 16); } }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1;
        if (top) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
      return base; };
    const t = grid(true), bt = grid(false), at = (g, i, j) => g + i * (nv + 1) + j;
    const strip = (pairs) => { for (let k = 0; k < pairs.length - 1; k++) { const [a, b] = pairs[k], [c, d] = pairs[k + 1]; I.push(a, c, b, b, c, d, a, b, c, b, d, c); } };
    strip([...Array(nv + 1)].map((_, j) => [at(t, 0, j), at(bt, 0, j)])); strip([...Array(nv + 1)].map((_, j) => [at(t, nu, j), at(bt, nu, j)]));
    strip([...Array(nu + 1)].map((_, i) => [at(t, i, 0), at(bt, i, 0)])); strip([...Array(nu + 1)].map((_, i) => [at(t, i, nv), at(bt, i, nv)]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  function jet(S, root, R, fires, glitch) {
    const skin = new T.MeshStandardMaterial({ map: tiles(), roughness: .34, metalness: .72, color: '#a3aab3', envMapIntensity: 1.2 });
    const burnt = std('#151311', .95), inner = std('#26282c', .75, .3);
    const k = kit();
    const mesh = (geo, m, parent) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    // Front: nose and forward wing, dug into the sand nose-down with its port wingtip buried
    const front = new T.Group(); front.position.set(-1.5, 1.1, 0); front.rotation.set(.07, .05, -.035); root.add(front);
    mesh(airframe(-24, -.6, -40, 40), skin, front);
    // Rear: broken off at the wing root, slewed round and rolled onto its port side, starboard outer wing gone
    const rear = new T.Group(); rear.position.set(3.4, 1.9, 3.2); rear.rotation.set(-.11, -.3, .06); root.add(rear);
    mesh(airframe(.8, 22, -12.5, 40), skin, rear);
    // the torn-off starboard outer wing, upside down on the sand behind
    const torn = new T.Group(); torn.position.set(26, .55, -26); torn.rotation.set(pi - .04, .55, .02); root.add(torn);
    mesh(airframe(2, 17.5, -40, -13.5, 24, 16), skin, torn);
    // Open cargo bay at the break: dark interior shells, floor, ribs and frames, charred edges
    const bay = (grp, x, s) => {
      const sh = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24, 1, true, 0, pi), inner); sh.scale.set(2.1, 1.4, 5.4); sh.rotation.set(0, 0, pi / 2); sh.position.set(x + s * .7, 1.2, 0); sh.material.side = T.DoubleSide; grp.add(sh);
      k.at(0, 0, 0, 0, () => {});
      return sh;
    };
    bay(front, -.6, -1); bay(rear, .8, 1);
    for (const [grp, x, s, sec] of [[front, -.6, -1, 'f'], [rear, .8, 1, 'r']]) {
      const gk = kit();
      gk.box(Mt.metal, '#3a3d42', x + s * 3, .15, 0, 6, .12, 9);
      for (let i = 0; i < 26; i++) { const z = -12 + i * .96 + (R() - .5) * .3, h = topY(x, z) - botY(x, z); if (h < .3) continue;
        gk.box(Mt.matte, R() < .5 ? '#121110' : '#2a2724', x + (R() - .3) * .5 * s, botY(x, z) + h * (.2 + R() * .6), z, .25 + R() * .3, h * (.4 + R() * .6), .2, R() * .3, 0, (R() - .5) * .6); }
      for (let i = 0; i < 6; i++) { const z = -5 + i * 2; gk.rod(Mt.metal, '#55595e', [x, botY(x, z) + .2, z], [x + s * (1 + R() * 2), botY(x, z) + .2 - R(), z + (R() - .5)], .04); }
      for (let i = 1; i < 6; i++) { const xx = x + s * i * 1.1; gk.box(Mt.metal, '#2b2e33', xx, 1.3, 0, .14, 2.6, 8.6); }
      gk.finish(grp, true);
    }
    // canted twin fins on the rear piece, one snapped off and lying on the sand
    k.at(3.4, 1.9, 3.2, -.3, () => {
      k.box(Mt.paint, '#4e535a', 18.5, topY(18.5, 5) + 2.3, 5, 4.6, 4.8, .35, -.38, 0, .5);
      k.box(Mt.paint, '#4e535a', 18.5, topY(18.5, -5) + .6, -5, 2.4, 1.4, .35, .38, 0, .5);
    }, -.11, .06);
    k.box(Mt.paint, '#4e535a', 31, .3, 13, 4.6, .3, 3.6, .1, .7, .05);
    // four engines mounted on the back of the rear section, the outer two still burning
    const eng = [];
    for (const z of [-6.8, -2.6, 2.6, 6.8]) {
      k.at(3.4, 1.9, 3.2, -.3, () => {
        const y = topY(12, z) + 1.05;
        k.cyl(Mt.metal, '#3c4249', 12.5, y, z, 1.15, 6.2, 0, 0, pi / 2);
        k.cyl(Mt.metal, '#2c3136', 12.5, y - .7, z, .4, 3.4, 0, 0, pi / 2);
        k.cyl(Mt.matte, '#0d0f11', 9.38, y, z, .98, .06, 0, 0, pi / 2);
        k.cyl(Mt.metal, '#80878e', 9.42, y, z, .22, .08, 0, 0, pi / 2);
        k.cyl(Mt.hot, z > 5 ? '#ff6a1a' : z < -5 ? '#ff8a3a' : '#2a1610', 15.62, y, z, .82, .06, 0, 0, pi / 2);
        eng.push([12.5, y, z]);
      }, -.11, .06);
    }
    // nose sensor glazing and the dark windscreen band
    k.at(-1.5, 1.1, 0, .05, () => { for (let i = 0; i < 5; i++) k.box(Mt.glass, '#0b1117', -19.6 + i * .02, topY(-19.6, 0) * .88 - i * .04, (i - 2) * .9, 1.4, .3, .82, 0, 0, -.42); }, .07, -.035);
    // cargo crates spilled from the bay and down the furrow
    const crates = [];
    const crate = (x, z, ry, tilt, open) => {
      k.at(x, .82, z, ry, () => {
        k.box(Mt.metal, '#c3c7ca', 0, 0, 0, 2.4, 1.6, 1.6);
        for (const sx of [-1, 1]) k.box(Mt.paint, '#d5ab18', sx * 1.1, 0, 0, .14, 1.62, 1.62);
        for (const sx of [-1, 1]) k.box(Mt.paint, '#141414', sx * 1.1, 0, 0, .15, .2, 1.63);
        k.box(Mt.paint, '#2c3a52', 0, .2, .81, 1.2, .5, .02);
        if (open) k.box(Mt.metal, '#b9bdc0', 0, .95, -1.1, 2.4, .08, 1.6, -1.1);
      }, tilt, tilt * .5);
      crates.push([x, z]);
    };
    [[1.5, 9, .4, 0], [-1, 13, 1.2, .2], [16, 15, -.5, 0, 1], [24, 6, .3, .4], [36, 4, 2, 0], [47, 1, .8, .3], [61, 5, -.3, 0], [76, 3, 1.4, .25], [-6, -11, .2, 0]].forEach(c => crate(...c));
    // an open crate of Iron Man parts: a helmet and an arm on the sand
    k.ball(Mt.metal, '#b3202a', 17.2, .4, 17.4, .3, .32, .34); k.ball(Mt.metal, '#d7a643', 17.45, .4, 17.62, .2, .14, .06);
    k.rod(Mt.metal, '#b3202a', [15.4, .2, 18.2], [16.5, .25, 18.9], .12); k.ball(Mt.metal, '#d7a643', 16.6, .25, 19, .13, .13, .13);
    // debris down the furrow: skin panels, tiles, a torn-off engine
    for (let i = 0; i < 80; i++) { const x = 14 + Math.pow(R(), .7) * 170, z = (R() - .5) * (8 + x * .08); k.box(Mt.metal, R() < .35 ? '#1b1a19' : '#6b7178', x, .12 + R() * .25, z, .5 + R() * 2.4, .06 + R() * .2, .4 + R() * 1.8, R() * .5, R() * 6, R() * .4); }
    k.cyl(Mt.metal, '#3c4249', 54, 1.05, -3.5, 1.15, 6, 0, .5, pi / 2 + .08); k.cyl(Mt.hot, '#ff5a12', 56.6, 1.2, -1.8, .8, .06, 0, .5, pi / 2 + .08);
    k.finish(root, true);
    // Damaged cloaking tiles flicker on and off across the skin
    const gl = [];
    for (let i = 0; i < 70; i++) {
      const sec = i % 2 ? front : rear, x = sec === front ? -20 + R() * 19 : 2 + R() * 18, b = lin(SPAN, x) * .9, z = (R() * 2 - 1) * Math.min(b, sec === rear ? 30 : 30);
      if (sec === rear && z < -12) continue;
      const y = topY(x, z) + .03, dx = (topY(x + .2, z) - topY(x - .2, z)) / .4, dz = (topY(x, z + .2) - topY(x, z - .2)) / .4;
      const m = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ color: R() < .5 ? '#9ff4ff' : '#c9d6ff', transparent: true, opacity: 0, side: T.DoubleSide, toneMapped: false, depthWrite: false }));
      m.position.set(x, y, z); m.lookAt(x - dx, y + 1, z - dz); sec.add(m); gl.push([m, R() * 10, 1.5 + R() * 5]);
    }
    glitch.push(gl);
    fires.push([-1.5, 4.4, 6], [10, 6.2, 9], [30, 1.2, -24], [12, 3, -6], [57, 1, -2]);
    return { front, rear, crates, eng };
  }

  // ------------------------------------------------------------------ the Vulture, Mark 2 wing suit
  // Brown shearling-collared flight jacket over a dark flight suit, the green-eyed helmet, talon boots, and the big
  // second-generation wings: about 9.8 m tip to tip (fxguide), steel blade feathers on articulated spars, turbines.
  function vulture(S, R) {
    const g = new T.Group(); let body = null;
    const jacket = std('#4d3322', .82), suitM = std('#2f332b', .7), fur = std('#d8ccb4', .95), gun = std('#3a3e40', .35, .8), gunD = std('#24282b', .4, .7),
      blade = std('#5d6463', .38, .82), bladeE = std('#8a918f', .3, .85), eye = new T.MeshBasicMaterial({ color: '#7dff5a', toneMapped: false });
    if (window.CH) {
      body = CH.figure({ add: o => g.add(o), up: f => S.up(f), scene: S.scene }, 'civilian', 0, 0, { pose: 'hover', outfit: 'tailored' });
      body.traverse(o => {
        if (!o.isMesh || !o.material || !o.material.color) return;
        const h = '#' + o.material.color.getHexString();
        o.material = h === '#323541' ? jacket : o.material.roughness > .5 && o.material.color.getHSL({}).l < .12 ? suitM : o.material;
      });
      const head = body.rig.head;
      head.children.forEach(c => { if (c.isMesh) c.visible = false; });
      const hk = new T.Group(); head.add(hk);
      const add = (geo, m, p, s, r = [0, 0, 0]) => { const o = new T.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; hk.add(o); return o; };
      add(egg, gun, [0, .1, .01], [.2, .22, .235]);
      add(egg, gunD, [0, .19, -.02], [.06, .1, .24]);                                  // crest
      add(cone, gun, [0, .05, .23], [.07, .16, .07], [pi / 2 + .25, 0, 0]);              // beak
      for (const s of [-1, 1]) add(egg, eye, [s * .085, .13, .19], [.07, .045, .04], [0, s * .45, s * -.25]);
      add(egg, gunD, [0, -.04, .14], [.13, .08, .1]);                                   // respirator
      // shearling collar
      const col = new T.Mesh(new T.TorusGeometry(.17, .06, 8, 18), fur); col.rotation.x = pi / 2; col.position.set(0, .62, -.01); body.rig.trunk.add(col);
      // talon boots: three claws forward and a spur
      for (const f of body.rig.feet) for (const [x, ry] of [[-.05, -.3], [0, 0], [.05, .3], [0, pi]]) { const c = new T.Mesh(cone, gun); c.scale.set(.025, .14, .025); c.position.set(x, -.06, ry === pi ? -.08 : .14); c.rotation.set(ry === pi ? -pi / 2 - .4 : pi / 2 + .5, ry, 0); f.add(c); }
    }
    // Harness and wing rig on the back (upper body frame)
    const rig = new T.Group(); rig.position.set(0, 1.42, -.2); g.add(rig);
    const rk = kit();
    rk.box(Mt.metal, '#30353a', 0, 0, -.1, .52, .62, .22); rk.box(Mt.metal, '#3e4448', 0, -.36, -.08, .3, .14, .2);
    for (const s of [-1, 1]) { rk.rod(Mt.metal, '#2a2e32', [s * .16, .28, .02], [s * .2, -.3, .14], .03); rk.box(Mt.lit, '#7dff5a', s * .12, .1, -.22, .05, .05, .01); }
    rk.finish(rig, true);
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new T.Group(); w.position.set(s * .3, .15, -.25); rig.add(w);
      const wk = kit();
      // main spar: shoulder, elbow, wrist
      const P0 = [0, 0, 0], P1 = [s * 1.5, .55, -.2], P2 = [s * 3.1, .9, -.1], P3 = [s * 4.6, .6, .05];
      wk.rod(Mt.metal, '#3a3f43', P0, P1, .07); wk.rod(Mt.metal, '#3a3f43', P1, P2, .06); wk.rod(Mt.metal, '#3a3f43', P2, P3, .045);
      for (const p of [P1, P2]) wk.ball(Mt.metal, '#2c3034', ...p, .11, .11, .11);
      // blade feathers: long tapered steel plates rooted along the spar, fanning from straight down at the body
      // to straight out at the tip like a bird's primaries, each overlapping the one behind
      const N = 15;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), a = u < .45 ? V(...P0).lerp(V(...P1), u / .45) : u < .8 ? V(...P1).lerp(V(...P2), (u - .45) / .35) : V(...P2).lerp(V(...P3), (u - .8) / .2);
        const len = 1.5 + 1.9 * Math.sin(u * pi * .8) + (u > .8 ? .5 : 0), fan = .05 + u * u * 1.45, wd = .36 - u * .12;
        if (s < 0 && (i === 10 || i === 12)) continue;                       // two blades shot away on the left wing
        wk.at(a.x, a.y, a.z - .015 * i, 0, () => {
          wk.box(Mt.metal, i % 2 ? '#646b6a' : '#575e5d', 0, -len / 2, 0, wd, len, .035);
          wk.box(Mt.metal, '#9aa19f', s * wd * .42, -len / 2, .01, .05, len * .97, .04);
          wk.box(Mt.metal, '#2b2f31', 0, -.08, 0, wd * 1.1, .16, .07);
        }, 0, s * fan);
      }
      // two turbines per wing on the inner spar (Mark 2)
      for (const [t, r] of [[.35, .26], [.62, .22]]) {
        const c = V(...P0).lerp(V(...P2), t);
        wk.at(c.x, c.y - .28, c.z - .18, 0, () => { wk.cyl(Mt.metal, '#2b2f33', 0, 0, 0, r, .32, pi / 2, 0, 0); wk.cyl(Mt.matte, '#0d0f11', 0, 0, .02, r * .82, .3, pi / 2, 0, 0); wk.cyl(Mt.metal, '#787f84', 0, 0, .1, r * .25, .1, pi / 2, 0, 0); });
        const gl = K.glow({ add: o => w.add(o) }, s < 0 && t > .5 ? '#ff7a2a' : '#ffcf8a', r * 5, c.x, c.y - .28, c.z - .45, .7);
        wings.push({ gl, s, t });
      }
      wk.finish(w, true);
      w.rotation.set(.55, s * .2, 0);
      wings.push({ w, s });
    }
    S.up(t => wings.forEach(o => {
      if (o.w) { o.w.rotation.z = o.s * .12 * Math.sin(t * 2.2); o.w.rotation.x = .55 + .08 * Math.sin(t * 2.2 + 1); }
      else o.gl.material.opacity = (o.s < 0 && o.t > .5 ? .5 + .5 * Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)) : .55 + .1 * Math.sin(t * 9));
    }));
    return { g, body };
  }

  // Parachute Jump (1939, landmark): open steel tower 80 m to the top, a twelve-armed canopy frame at the crown.
  // Since 2006 it carries an LED light show at night; here the colours wash slowly round the frame.
  function parachuteJump(S, x, z, lights) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = BEACH; S.add(g);
    const k = kit(), red = '#b8352a', legs = [];
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) legs.push([V(sx * 7.5, 0, sz * 7.5), V(sx * 2.2, 62, sz * 2.2)]);
    legs.forEach(([a, b]) => k.rod(Mt.paint, red, a.toArray(), b.toArray(), .42));
    for (let y = 0; y < 62; y += 5.2) {
      const u0 = y / 62, u1 = Math.min(1, (y + 5.2) / 62);
      for (let i = 0; i < 4; i++) {
        const a0 = legs[i][0].clone().lerp(legs[i][1], u0), b0 = legs[(i + 1) % 4][0].clone().lerp(legs[(i + 1) % 4][1], u0);
        const a1 = legs[i][0].clone().lerp(legs[i][1], u1), b1 = legs[(i + 1) % 4][0].clone().lerp(legs[(i + 1) % 4][1], u1);
        k.rod(Mt.paint, red, a0.toArray(), b0.toArray(), .16); k.rod(Mt.paint, red, a0.toArray(), b1.toArray(), .1); k.rod(Mt.paint, red, b0.toArray(), a1.toArray(), .1);
        if (i < 2) lights.push([x, a0, b0, 'leg']);
      }
    }
    k.rod(Mt.paint, red, [0, 0, 0], [0, 80, 0], .7);
    for (let y = 8; y < 62; y += 10) k.cyl(Mt.paint, '#9a2c24', 0, y, 0, 1.4, 1.2);
    const ring = new T.Mesh(new T.TorusGeometry(18.5, .32, 6, 72), std(red, .5, .12)); ring.rotation.x = pi / 2; ring.position.y = 64; g.add(ring);
    const ring2 = new T.Mesh(new T.TorusGeometry(9, .22, 6, 48), std(red, .5, .12)); ring2.rotation.x = pi / 2; ring2.position.y = 70; g.add(ring2);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * pi * 2, c = Math.cos(a), s = Math.sin(a);
      k.rod(Mt.paint, red, [0, 76, 0], [c * 18.5, 64, s * 18.5], .24); k.rod(Mt.paint, red, [c * 2.2, 62, s * 2.2], [c * 18.5, 64, s * 18.5], .16);
      k.rod(Mt.paint, red, [c * 18.5, 64, s * 18.5], [c * 18.5, 58, s * 18.5], .06);
    }
    // base pavilion
    k.box(Mt.paint, '#d9d1c2', 0, 1.5, 0, 16, 3, 16); k.box(Mt.paint, '#2a2622', 0, 3.1, 0, 16.6, .3, 16.6);
    k.finish(g, true);
    // LED points on the crown and up the legs
    const pts = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * pi * 2; for (let u = 0; u <= 1; u += .1) pts.push(V(Math.cos(a) * 18.5 * u, 76 - 12 * u, Math.sin(a) * 18.5 * u)); }
    for (let i = 0; i < 96; i++) { const a = i / 96 * pi * 2; pts.push(V(Math.cos(a) * 18.5, 64, Math.sin(a) * 18.5)); }
    for (const [a, b] of legs) for (let u = 0; u <= 1; u += .04) pts.push(a.clone().lerp(b, u));
    const p = points(pts.length, 1.6, '#ffffff', K.glowTex, true, .95);
    pts.forEach((q, i) => p.pos.set([q.x, q.y, q.z], i * 3)); g.add(p.o);
    const c = new T.Color();
    S.up(t => { pts.forEach((q, i) => { c.setHSL(((q.y / 80) * .5 + t * .03) % 1, .85, .6); p.col.set([c.r, c.g, c.b], i * 3); }); p.g.attributes.color.needsUpdate = true; });
    return g;
  }
  // Deno's Wonder Wheel (1920): 150 ft, 24 cars, 16 of them sliding on serpentine rails inside the rim.
  function wonderWheel(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = BEACH; S.add(g);
    const wheel = new T.Group(); wheel.position.y = 24; g.add(wheel);
    const wk = kit(), white = '#e8e2d4';
    for (const zz of [-1.6, 1.6]) { const t = new T.Mesh(new T.TorusGeometry(21.5, .3, 6, 120), std(white, .6)); t.position.z = zz; wheel.add(t); const t2 = new T.Mesh(new T.TorusGeometry(13, .2, 6, 90), std(white, .6)); t2.position.z = zz; wheel.add(t2); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * pi * 2, c = Math.cos(a), s = Math.sin(a); for (const zz of [-1.6, 1.6]) { wk.rod(Mt.paint, white, [0, 0, zz * .4], [c * 21.5, s * 21.5, zz], .16); wk.rod(Mt.paint, white, [c * 13, s * 13, zz], [Math.cos(a + .39) * 21.5, Math.sin(a + .39) * 21.5, zz], .1); } }
    wk.cyl(Mt.metal, '#6a6e72', 0, 0, 0, 1.1, 4.2, pi / 2, 0, 0);
    wk.finish(wheel, false);
    const lk = kit();
    for (const s of [-1, 1]) { lk.rod(Mt.paint, white, [s * 15, 0, -5], [0, 24, -2.2], .55); lk.rod(Mt.paint, white, [s * 15, 0, 5], [0, 24, 2.2], .55); lk.rod(Mt.paint, white, [s * 15, 0, -5], [s * 15, 0, 5], .4); }
    lk.box(Mt.paint, '#b52a2a', 0, 2.5, 6, 12, 5, 3); lk.box(Mt.lit, '#ffd27a', 0, 5.6, 7.6, 10, 1.1, .1);
    lk.finish(g, true);
    const cars = [], cols = ['#c8262b', '#1f5fae', '#f2c318', '#2c8a45'];
    for (let i = 0; i < 24; i++) { const ck = kit(), c = new T.Group(); ck.box(Mt.paint, cols[i % 4], 0, -1.6, 0, 2.2, 2.2, 2.6); ck.box(Mt.paint, '#f0eadc', 0, -.35, 0, 2.4, .25, 2.8); ck.box(Mt.lit, '#ffe9b0', 0, -1.4, 1.31, 1.6, .9, .02); ck.box(Mt.lit, '#ffe9b0', 0, -1.4, -1.31, 1.6, .9, .02); ck.finish(c, false); g.add(c); cars.push([c, i % 3 !== 0]); }
    const bulbs = [];
    for (let i = 0; i < 160; i++) { const a = i / 160 * pi * 2; bulbs.push(V(Math.cos(a) * 21.5, Math.sin(a) * 21.5, 1.8)); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * pi * 2; for (let u = .1; u < 1; u += .08) bulbs.push(V(Math.cos(a) * 21.5 * u, Math.sin(a) * 21.5 * u, 1.75)); }
    const p = points(bulbs.length, 1.1, '#ffd690', K.glowTex, true, .9); bulbs.forEach((q, i) => p.pos.set([q.x, q.y, q.z], i * 3)); wheel.add(p.o);
    S.up(t => {
      wheel.rotation.z = t * .04;
      cars.forEach(([c, slide], i) => { const a = i / 24 * pi * 2 + t * .04, r = slide ? 17 + 3.6 * Math.sin(a * 2 + i) : 21.5; c.position.set(Math.cos(a) * r, 24 + Math.sin(a) * r, 0); });
    });
    return g;
  }
  // The Cyclone (1927): white-painted timber lattice under a twisting out-and-back track.
  function cyclone(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = BEACH; S.add(g);
    const cp = [[-50, 2, 12], [-34, 12, 12], [-20, 25.9, 12], [-12, 22, 12], [-4, 3, 10], [8, 14, 8], [22, 19, 4], [36, 16, -2], [46, 14, -10], [42, 12, -18], [28, 6, -20], [14, 14, -20], [0, 4, -18], [-14, 12, -16], [-28, 6, -12], [-40, 9, -4], [-50, 6, 4]];
    const c = new T.CatmullRomCurve3(cp.map(p => V(...p)), true, 'centripetal');
    g.add(new T.Mesh(new T.TubeGeometry(c, 500, .45, 6, true), std('#3a2a22', .7)));
    const k = kit(), tmp = V(), tan = V();
    for (let i = 0; i < 220; i++) {
      c.getPointAt(i / 220, tmp); c.getTangentAt(i / 220, tan);
      const n = V(-tan.z, 0, tan.x).normalize();
      for (const s of [-1.6, 1.6]) { const p = tmp.clone().addScaledVector(n, s); k.box(Mt.wood, '#e9e4d8', p.x, p.y / 2, p.z, .28, p.y, .28); }
      if (i % 2 === 0) for (let y = 3; y < tmp.y; y += 3.2) k.box(Mt.wood, '#e9e4d8', tmp.x, y, tmp.z, .12, .12, 3.4, 0, Math.atan2(n.x, n.z) + pi / 2, 0);
      if (i % 3 === 0) k.box(Mt.paint, '#b8262a', tmp.x, tmp.y + .55, tmp.z, .9, .12, .9);
    }
    k.finish(g, false);
    const bulbs = []; for (let i = 0; i < 260; i++) { c.getPointAt(i / 260, tmp); bulbs.push(tmp.clone().add(V(0, .9, 0))); }
    const p = points(bulbs.length, .9, '#ffe2a8', K.glowTex, true, .8); bulbs.forEach((q, i) => p.pos.set([q.x, q.y, q.z], i * 3)); g.add(p.o);
    return g;
  }
  // The Thunderbolt (2014): a vertical lift, a beyond-vertical drop and a loop, steel track on white columns.
  function thunderbolt(S, x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = BEACH + .1; S.add(g);
    const cp = [[-30, 2, 0], [-26, 2, 0], [-24, 35, 0], [-21, 36, 0], [-17, 18, 0], [-12, 3, 0], [0, 6, 0], [6, 20, 0], [0, 30, .5], [-6, 20, 1], [0, 6, 2], [14, 8, 3], [24, 14, 0], [32, 5, -6], [26, 3, -14], [10, 9, -14], [-8, 4, -12], [-24, 3, -6]];
    const c = new T.CatmullRomCurve3(cp.map(p => V(...p)), true, 'centripetal');
    const red = std('#d8452a', .45, .3);
    for (const off of [-.55, .55]) { const pts = c.getSpacedPoints(400).map(p => p.clone().add(V(0, 0, off))); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 600, .16, 6, true), red)); }
    g.add(new T.Mesh(new T.TubeGeometry(c, 600, .3, 6, true), std('#9a9ea2', .4, .6)));
    const k = kit(), tmp = V();
    for (let i = 0; i < 60; i++) { c.getPointAt(i / 60, tmp); if (tmp.y > 2.5) k.cyl(Mt.paint, '#e8e8e4', tmp.x, tmp.y / 2, tmp.z - .8, .35, tmp.y); }
    k.finish(g, false);
    return g;
  }

  // ------------------------------------------------------------------ camera
  const SHOTS = [
    { p: [92, 30, 62], t: [-24, 8, -14], fov: 48, hold: 12, drift: .12 },
    { p: [-12, 2.2, 53], t: [1.5, 3.6, 39.5], fov: 42, hold: 11, drift: .2, move: 8, via: [[40, 14, 64]] },
    { p: [-48, 7, 40], t: [4, 4.5, 16], fov: 50, hold: 11, drift: .16, move: 9, via: [[-36, 5, 52]] },
    { p: [92, 30, 62], t: [-24, 8, -14], fov: 48, hold: 0, move: 9, via: [[-20, 22, 80], [40, 30, 86]] },
  ];
  function loop(S, toW) {
    const q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null;
    const W = a => V(...toW(a)), sm = x => x * x * (3 - 2 * x);
    const legs = []; let tot = 0;
    SHOTS.forEach((s, i) => {
      if (i > 0) { const a = SHOTS[i - 1], path = new T.CatmullRomCurve3([a.p, ...(s.via || []), s.p].map(W), false, 'centripetal'); legs.push({ kind: 'move', a, b: s, path, t0: tot, d: s.move }); tot += s.move; }
      if (s.hold) { legs.push({ kind: 'hold', s, t0: tot, d: s.hold }); tot += s.hold; }
    });
    const P0 = V(), Q0 = V(), tmp = V();
    function held(s, u, out, look) { const t = W(s.t), p = W(s.p), a = (u - .5) * (s.drift || 0), d = p.clone().sub(t); out.set(t.x + d.x * Math.cos(a) + d.z * Math.sin(a), p.y, t.z - d.x * Math.sin(a) + d.z * Math.cos(a)); look.copy(t); }
    function pose(t) {
      t = ((t % tot) + tot) % tot;
      const L = legs.find(l => t >= l.t0 && t < l.t0 + l.d) || legs[0], u = (t - L.t0) / L.d;
      if (L.kind === 'hold') { held(L.s, u, P0, Q0); return L.s.fov; }
      const e = sm(u); L.path.getPointAt(e, P0);
      held(L.a, 1, tmp, Q0); const qa = Q0.clone(); held(L.b, 0, tmp, Q0); Q0.lerpVectors(qa, Q0.clone(), sm(Math.min(1, u * 1.25)));
      return L.a.fov + (L.b.fov - L.a.fov) * e;
    }
    S.beatPose = t => { const f = pose(t); return { p: P0.toArray(), t: Q0.toArray(), fov: f }; };
    if (pin === -1) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; if (v && v.controls) v.controls.minDistance = 2; }
      const f = pose(pin != null ? pin : S.t - s.t0);
      if (v && v.controls) v.controls.target.copy(Q0);
      c.position.copy(P0); c.lookAt(Q0); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };
  }
  // Turn a holder so local axis `ax` (through local point `piv`) lies along `dir`, local +z toward `face`, piv at `at`.
  function aim(h, piv, ax, at, dir, face) {
    const y1 = V(...ax).normalize(), z1 = V(0, 0, 1).addScaledVector(y1, -y1.z).normalize(), x1 = y1.clone().cross(z1);
    const Y = dir.clone().normalize(), F = face.clone(), Z = F.addScaledVector(Y, -Y.dot(F)).normalize(), X = Y.clone().cross(Z);
    const m = new T.Matrix4().makeBasis(X, Y, Z).multiply(new T.Matrix4().makeBasis(x1, y1, z1).transpose());
    h.quaternion.setFromRotationMatrix(m);
    h.position.copy(at).sub(V(...piv).applyQuaternion(h.quaternion));
  }

  // ------------------------------------------------------------------ the scene
  SC.coney.build = function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    const W0 = ll(40.5721, -73.9817);
    const root = new T.Group(); root.position.set(W0[0], 0, W0[1]); root.rotation.y = BEACH;
    const toW = p => V(...p).applyAxisAngle(V(0, 1, 0), BEACH).add(V(W0[0], 0, W0[1])).toArray();
    const B = base(S, D, 'coneyNight', { shadow: 90, at: toW([10, 0, 0]), land: { park: '#28301f' } });
    S.near = .2; S.add(root);

    // Beach: sand from the boardwalk to the waterline, a wet band and the surf
    const walk = WALK.map(p => ll(...p)), coast = COAST.map(p => ll(...p));
    const R = rng(77);
    const sandMap = tex(cv(512, 512, g => { g.fillStyle = '#b7a585'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = R(); g.fillStyle = `rgba(${v < .5 ? '70,60,45' : '235,225,200'},${.05 + R() * .08})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); } }));
    sandMap.wrapS = sandMap.wrapT = T.RepeatWrapping;
    const sandPoly = [...walk.map(([x, z]) => [x, z + 10]), ...coast.slice().reverse().map(([x, z]) => [x, z + 8])];
    const sg = new T.ShapeGeometry(flatShape(sandPoly)); sg.rotateX(-pi / 2);
    { const p = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 40, p.getZ(i) / 40); }
    const sand = new T.Mesh(sg, std('#a89878', .95, 0, { map: sandMap })); sand.position.y = .06; sand.receiveShadow = true; S.add(sand);
    // the foreshore: dry sand darkening to wet, glassy at the water's edge, sloping under the surf
    const ribbon = (rows, mat, uvL = 20) => {
      const P = [], C = [], UV = [], I = [], n = coast.length, c = new T.Color();
      coast.forEach(([x, z], i) => { const a = coast[Math.max(0, i - 1)], b = coast[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, s = nz > 0 ? 1 : -1;
        rows.forEach(([off, y, col], r) => { P.push(x + nx * s * off, y, z + nz * s * off); c.set(col); C.push(c.r, c.g, c.b); UV.push(i * 40 / uvL, r / (rows.length - 1)); }); });
      const m = rows.length; for (let i = 0; i < n - 1; i++) for (let r = 0; r < m - 1; r++) { const a = i * m + r, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      const o = new T.Mesh(g, mat); o.receiveShadow = true; S.add(o); return o;
    };
    ribbon([[0, .061, '#a89878'], [9, .07, '#8a7c62'], [18, .07, '#5b5141'], [26, .03, '#463e32'], [44, -1.7, '#3a3428']], std('#ffffff', .5, .05, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    // surf: broken foam lines rolling in
    const foamTex = tex(cv(512, 64, g => { const Rf = rng(8); g.clearRect(0, 0, 512, 64); for (let i = 0; i < 260; i++) { const x = Rf() * 512, y = 20 + Rf() * 24, w = 10 + Rf() * 70; g.fillStyle = `rgba(255,255,255,${.25 + Rf() * .6})`; g.fillRect(x, y, w, 1 + Rf() * 4); } }));
    foamTex.wrapS = T.RepeatWrapping;
    const surf = [];
    for (let j = 0; j < 3; j++) {
      const o = ribbon([[28 + j * 11, -1.06, '#ffffff'], [33 + j * 11, -1.06, '#ffffff']], new T.MeshBasicMaterial({ map: foamTex, vertexColors: true, color: '#c9d6dc', transparent: true, opacity: .5, depthWrite: false }), 30 + j * 7);
      o.receiveShadow = false; surf.push(o);
    }
    S.up(t => surf.forEach((m, j) => { m.material.opacity = .12 + .38 * Math.max(0, Math.sin(t * .55 - j * 1.4)); }));

    // Riegelmann Boardwalk: timber deck on piles, rail, lamps, benches, ramps to the sand
    const bk = kit(), lampPts = [];
    for (let i = 0; i < walk.length - 1; i++) {
      const [ax, az] = walk[i], [bx, bz] = walk[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
      bk.at((ax + bx) / 2, 0, (az + bz) / 2, ry, () => {
        bk.box(Mt.wood, '#6d5236', 0, 2.2, 0, L + .1, .25, 24);
        for (let u = -L / 2; u < L / 2; u += 1.2) bk.box(Mt.wood, '#5a422b', u, 2.34, 0, .05, .02, 24);
        for (let u = -L / 2 + 2; u < L / 2; u += 6) for (const zz of [-10, -3, 3, 10]) bk.box(Mt.wood, '#3f3223', u, 1.05, zz, .35, 2.1, .35);
        for (let u = -L / 2; u < L / 2; u += 2.5) { bk.box(Mt.metal, '#2c3a34', u, 2.9, 12, .07, 1.1, .07); }
        bk.box(Mt.metal, '#2c3a34', 0, 3.4, 12, L, .08, .08); bk.box(Mt.metal, '#2c3a34', 0, 2.9, 12, L, .05, .05);
        for (let u = -L / 2 + 9; u < L / 2; u += 18) {
          bk.cyl(Mt.metal, '#20262a', u, 4.6, 11.3, .1, 4.6); bk.ball(Mt.lit, '#fff1d2', u, 7.1, 11.3, .35, .35, .35);
          lampPts.push([u, ry, (ax + bx) / 2, (az + bz) / 2]);
          bk.box(Mt.wood, '#4a3a2a', u + 4, 2.75, 9.5, 2.2, .1, .6); bk.box(Mt.wood, '#4a3a2a', u + 4, 3.1, 9.8, 2.2, .5, .08);
        }
      });
    }
    // lamp glows (world positions)
    const lg = [];
    lampPts.forEach(([u, ry, cx, cz]) => { const x = cx + Math.cos(ry) * u + Math.sin(ry) * 11.3, z = cz - Math.sin(ry) * u + Math.cos(ry) * 11.3; lg.push([x, 7.1, z]); });
    { const p = points(lg.length, 3.2, '#ffdca8', K.glowTex, true, .6); lg.forEach((q, i) => p.pos.set(q, i * 3)); S.add(p.o); }
    // Steeplechase Pier (1904, rebuilt 1992), out over the surf
    const p0 = ll(40.57263, -73.98400), p1 = ll(40.57014, -73.98343);
    { const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
      bk.at((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2, ry, () => {
        bk.box(Mt.wood, '#6d5236', 0, 2.4, 0, L, .3, 10);
        for (let u = -L / 2; u < L / 2; u += 6) for (const zz of [-4, 0, 4]) bk.box(Mt.wood, '#3a2e22', u, .5, zz, .4, 4, .4);
        for (const zz of [-5, 5]) { bk.box(Mt.metal, '#2c3a34', 0, 3.5, zz, L, .07, .07); for (let u = -L / 2; u < L / 2; u += 15) { bk.cyl(Mt.metal, '#20262a', u, 4.8, zz, .09, 4.6); bk.ball(Mt.lit, '#fff1d2', u, 7.2, zz, .3, .3, .3); } }
      });
    }
    // Lifeguard chairs and a rock jetty east of the wreck
    for (const lx of [-160, -60, 95, 190, 290]) {
      const p = toW([lx, 0, 32]);
      bk.at(p[0], 0, p[2], -BEACH, () => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) bk.box(Mt.wood, '#e8e2d6', sx * .8, 1.4, sz * .7, .14, 2.8, .14, sz * .12, 0, -sx * .1); bk.box(Mt.wood, '#e8e2d6', 0, 2.9, 0, 1.4, .1, 1.1); bk.box(Mt.wood, '#e8e2d6', 0, 3.5, -.5, 1.4, 1.1, .1); });
    }
    for (let i = 0; i < 46; i++) { const p = toW([255 + (R() - .5) * 6, 0, 10 + i * 1.6]); bk.stone('#3e3c38', p[0], .2 + R() * .4, p[2], 1 + R() * .8, R() * 6); }
    bk.finish(S.scene ? { add: o => S.add(o) } : root, true);

    // Behind the boardwalk: the rides, lit
    const lights = [];
    parachuteJump(S, ...ll(40.57298, -73.9844), lights);
    wonderWheel(S, ...ll(40.57404, -73.97915));
    cyclone(S, ...ll(40.57459, -73.97772));
    thunderbolt(S, ...ll(40.57418, -73.98229));
    // Luna Park and the arcades: strings of coloured bulbs over the rides between the boardwalk and Surf Avenue
    { const pts = [], cols = []; const c = new T.Color(), RL = rng(5);
      for (let i = 0; i < 700; i++) { const x = -150 + RL() * 450, z = -150 - RL() * 60, p = toW([x, 0, z]); if (B.ix.inside(p[0], p[2])) continue; pts.push([p[0], 2 + RL() * 9, p[2]]); c.setHSL(RL(), .8, .6); cols.push(c.r, c.g, c.b); }
      const p = points(pts.length, 1.1, '#ffffff', K.glowTex, true, .85); pts.forEach((q, i) => p.pos.set(q, i * 3)); p.col.set(cols); S.add(p.o);
      S.up(t => { p.m.opacity = .7 + .15 * Math.sin(t * 3); }); }

    // ---- the wreck
    const fires = [], glitch = [];
    const J = jet(S, root, rng(9), fires, glitch);
    // the furrow the jet ploughed down the beach, sand thrown up either side
    // the furrow the jet ploughed down the beach: a scorched trough with sand banked up either side
    { const L = 200, Wd = 26, nx = 160, nz = 40, g = new T.PlaneGeometry(L, Wd, nx, nz); g.rotateX(-pi / 2);
      const pos = g.attributes.position, col = [], c = new T.Color(), Rf = rng(12);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + L / 2, z = pos.getZ(i), fade = Math.max(0, 1 - x / 210), w = 4.2 + 1.2 * Math.sin(x * .07) + x * .012, a = Math.abs(z - .6 * Math.sin(x * .02)) / w;
        const ridge = Math.exp(-((a - 1.05) ** 2) * 9) * (.95 * fade + .1), trough = a < 1 ? -.28 * fade * (1 - a * a) : 0, edge = Math.max(0, 1 - Math.abs(z) / (Wd / 2));
        pos.setY(i, (ridge + trough + (Rf() - .5) * .06) * Math.min(1, edge * 3));
        const burn = a < 1 ? (.55 + .25 * fade) : 0; c.set('#74684f').lerp(new T.Color('#2a2420'), burn * Math.min(1, x / 12 + .3)); col.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const f = new T.Mesh(g, std('#ffffff', .96, 0, { vertexColors: true })); f.position.set(12 + L / 2, .09, 2); f.receiveShadow = true; root.add(f); }
    // sand heaped against the nose where it dug in
    { const g = new T.SphereGeometry(1, 28, 10, 0, pi * 2, 0, pi / 2); const m = new T.Mesh(g, std('#6f6250', .98)); m.scale.set(2.6, .75, 7.5); m.position.set(-24.8, 0, 0); m.receiveShadow = m.castShadow = true; root.add(m); }
    const fireW = fires.map(p => toW(p));
    fireW.forEach((p, i) => K.fire(S, p[0], p[1], p[2], [1.05, .85, .9, .65, .6][i] || .6, { smokeCol: '#151312' }));
    for (let i = 0; i < 3; i++) { const p = toW([70 + i * 38, .3, 2 + (R() - .5) * 6]); K.fire(S, p[0], p[1], p[2], .45 + R() * .3, { smoke: i % 2 === 0, smokeCol: '#141210' }); }
    S.up(t => glitch.forEach(gl => gl.forEach(([m, ph, sp]) => { m.material.opacity = Math.max(0, Math.sin(t * sp + ph) - .65) * 2.4; })));

    // ---- the arc reactor crate, the Vulture lifting it, Spider-Man leaping to web him
    const ck = kit(), CR = [9.2, 0, 15.5];
    const vul = vulture(S, R);
    const VP = V(6, 5.6, 36);
    vul.g.position.copy(VP); vul.g.rotation.set(.12, -.85, .05); root.add(vul.g);
    S.up(t => { vul.g.position.y = VP.y + .25 * Math.sin(t * 2.2); vul.g.rotation.z = .05 + .05 * Math.sin(t * 1.3); });
    // the crate, hanging from his talons
    const crate = new T.Group(); root.add(crate);
    ck.box(Mt.metal, '#7e8488', 0, 0, 0, 1.8, 1.2, 1.2); for (const sx of [-1, 1]) ck.box(Mt.paint, '#e0b417', sx * .85, 0, 0, .12, 1.22, 1.22);
    for (let i = 0; i < 3; i++) { ck.cyl(Mt.lit, '#8ff0ff', -.5 + i * .5, .1, .61, .17, .03, pi / 2, 0, 0); ck.cyl(Mt.metal, '#d0d6da', -.5 + i * .5, .1, .62, .2, .02, pi / 2, 0, 0); }
    ck.finish(crate, true);
    const cl = new T.PointLight('#7fe8ff', .5, 8, 1.6); crate.add(cl); cl.position.set(0, .3, 1.8);
    K.glow({ add: o => crate.add(o) }, '#8ff0ff', 1.3, 0, .1, .7, .55);
    S.up(() => { crate.position.set(vul.g.position.x, vul.g.position.y - 2.1, vul.g.position.z + .1); crate.rotation.set(0, -.85, .04 * Math.sin(S.t * 2)); });
    // sparks from the failing turbine
    const sp = points(160, .12, '#ffd08a', K.dotTex); root.add(sp.o);
    const sv = []; for (let i = 0; i < 160; i++) sv.push([R(), (R() - .5) * 3, R() * 2, (R() - .5) * 3, .5 + R()]);
    // Spider-Man, homemade suit, mid-leap from the broken fuselage with a line on the Vulture's harness
    let spidey = null; const hook = new T.Object3D(); vul.g.add(hook); hook.position.set(.2, 1.3, .1);
    if (window.CH) {
      try {
        const SP = V(-3.2, .07, 44.5);
        const h = new T.Group(); h.position.copy(SP); root.add(h);
        const hook2 = new T.Object3D(); vul.g.add(hook2); hook2.position.set(-.2, 1.25, .1);
        spidey = CH.figure({ add: o => h.add(o), up: f => S.up(f), scene: S.scene }, 'spiderman-homemade', 0, 0, { pose: 'web-pull', phase: .2, targets: [hook2, hook] });
        const place = () => { const d = root.worldToLocal(vul.g.getWorldPosition(V())).sub(SP); h.rotation.set(-.24, Math.atan2(d.x, d.z), 0, 'YXZ'); };
        S.up(t => { const r = spidey.rig; if (!r) return; (r.knees || []).forEach((k, i) => { k.rotation.x = .5 + .05 * Math.sin(t * 3 + i); }); (r.legs || []).forEach((l, i) => { l.rotation.x = -.35 + (i ? .25 : -.1); l.rotation.z = (i ? 1 : -1) * .14; }); });
        place(); S.up(place);
      } catch (e) { console.warn('coney spidey', e); }
    }
    S.up(t => {
      const tb = vul.g.position;
      for (let i = 0; i < 160; i++) { const [p, vx, vy, vz, l] = sv[i], u = ((p + t / l) % 1) * l; sp.pos.set([tb.x - 1.6 + vx * u, tb.y + 1.4 + vy * u - 4.9 * u * u, tb.z + 1.5 + vz * u], i * 3); }
      sp.g.attributes.position.needsUpdate = true;
    });
    // key and rim light for the fight: fire from below, cold moon fill from the sea
    const key = new T.PointLight('#ff9a4a', 2.6, 26, 1.5); key.position.copy(V(...toW([3, 2.5, 30]))); S.add(key);
    const rimL = new T.PointLight('#a9c0ff', 1.4, 22, 1.6); rimL.position.copy(V(...toW([-6, 8, 50]))); S.add(rimL);

    S.label('Stark cargo jet', ...toW([0, 14, 0]));
    if (spidey) S.labelObj('Spider-Man', spidey, 2.2);
    S.labelObj('Vulture', vul.g, 3);
    const pj = ll(40.57298, -73.9844), ww = ll(40.57404, -73.97915), cy = ll(40.57459, -73.97772);
    S.label('Parachute Jump', pj[0], 86, pj[1]); S.label('Wonder Wheel', ww[0], 52, ww[1]); S.label('Cyclone', cy[0], 30, cy[1]);

    S.cam = cam(toW(SHOTS[0].p), toW(SHOTS[0].t), SHOTS[0].fov); S.camPlanned = true; S.swing = 1e-6;
    loop(S, toW);
    S.anchors.jet = root; S.anchors.vulture = vul.g; if (spidey) S.anchors.spidey = spidey;
  };
})();
