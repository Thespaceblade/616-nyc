// 616 NYC | Moving-day crash (Spider-Man: Homecoming, autumn 2016 in story). Night on Coney Island beach, one loop:
// the cloaked Stark cargo jet, Peter riding its back, comes in low over Surf Avenue past the Parachute Jump, belly-
// lands on the sand east of the Steeplechase Pier, skids east ploughing a burning furrow, breaks its back and throws
// its crates. The Vulture rises out of the wreck in his Mark 2 wings, slashes at Peter, takes the crate of arc
// reactors; Peter hauls him back on two web lines, the unstable wings blow, and Peter drags Toomes out of the fire
// and webs him to the crate for the police. Beach, boardwalk, groynes and coastline surveyed (OpenStreetMap).
// Metres. Beach-local axes: +x east along the beach, +z out to sea.
(() => {
  'use strict';
  const { T, std, rng, cv, tex } = K;
  const { base, cam, P } = SC._h;
  const pi = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const BEACH = .147;   // the shore runs a little north of east here (Riegelmann Boardwalk, OSM)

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
  // The jet as separable pieces, each built in plane coordinates (nose toward -x) so that with identity transforms
  // they make the whole aircraft; the crash animation moves each from the flying pose to where it comes to rest.
  function jet(R, glitch) {
    const skin = new T.MeshStandardMaterial({ map: tiles(), roughness: .34, metalness: .72, color: '#a3aab3', envMapIntensity: 1.2 });
    const inner = std('#26282c', .75, .3);
    inner.side = T.DoubleSide;
    const mesh = (geo, m, parent) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const front = new T.Group(), rear = new T.Group(), torn = new T.Group();
    mesh(airframe(-24, -.6, -40, 40), skin, front);
    mesh(airframe(.8, 22, -12.5, 40), skin, rear);
    mesh(airframe(2, 17.5, -40, -13.5, 24, 16), skin, torn);
    // the open cargo bay either side of the break
    for (const [grp, x, s] of [[front, -.6, -1], [rear, .8, 1]]) {
      const sh = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24, 1, true, 0, pi), inner); sh.scale.set(2.1, 1.4, 5.4); sh.rotation.set(0, 0, pi / 2); sh.position.set(x + s * .7, 1.2, 0); grp.add(sh);
      const gk = kit();
      gk.box(Mt.metal, '#3a3d42', x + s * 3, .15, 0, 6, .12, 9);
      for (let i = 0; i < 26; i++) { const z = -12 + i * .96 + (R() - .5) * .3, h = topY(x, z) - botY(x, z); if (h < .3) continue;
        gk.box(Mt.matte, R() < .5 ? '#121110' : '#2a2724', x + (R() - .3) * .5 * s, botY(x, z) + h * (.2 + R() * .6), z, .25 + R() * .3, h * (.4 + R() * .6), .2, R() * .3, 0, (R() - .5) * .6); }
      for (let i = 0; i < 6; i++) { const z = -5 + i * 2; gk.rod(Mt.metal, '#55595e', [x, botY(x, z) + .2, z], [x + s * (1 + R() * 2), botY(x, z) + .2 - R(), z + (R() - .5)], .04); }
      for (let i = 1; i < 6; i++) gk.box(Mt.metal, '#2b2e33', x + s * i * 1.1, 1.3, 0, .14, 2.6, 8.6);
      gk.finish(grp, true);
    }
    // rear: canted twin fins and the four engines on its back, the outer two burning once it is down
    const rk = kit(), burners = [];
    rk.box(Mt.paint, '#4e535a', 18.5, topY(18.5, 5) + 2.3, 5, 4.6, 4.8, .35, -.38, 0, .5);
    rk.box(Mt.paint, '#4e535a', 18.5, topY(18.5, -5) + 2.3, -5, 4.6, 4.8, .35, .38, 0, .5);
    for (const z of [-6.8, -2.6, 2.6, 6.8]) {
      const y = topY(12, z) + 1.05;
      rk.cyl(Mt.metal, '#3c4249', 12.5, y, z, 1.15, 6.2, 0, 0, pi / 2); rk.cyl(Mt.metal, '#2c3136', 12.5, y - .7, z, .4, 3.4, 0, 0, pi / 2);
      rk.cyl(Mt.matte, '#0d0f11', 9.38, y, z, .98, .06, 0, 0, pi / 2); rk.cyl(Mt.metal, '#80878e', 9.42, y, z, .22, .08, 0, 0, pi / 2);
      burners.push(V(15.66, y, z));
    }
    rk.finish(rear, true);
    const nozzle = new T.MeshBasicMaterial({ color: '#ff7a2a', toneMapped: false });
    burners.forEach(p => { const m = new T.Mesh(new T.CircleGeometry(.82, 18), nozzle); m.position.copy(p); m.rotation.y = pi / 2; rear.add(m); });
    // front: dark sensor glazing on the nose
    const fk = kit();
    for (let i = 0; i < 5; i++) fk.box(Mt.glass, '#0b1117', -19.6 + i * .02, topY(-19.6, 0) * .88 - i * .04, (i - 2) * .9, 1.4, .3, .82, 0, 0, -.42);
    fk.finish(front, true);
    // cloaking tiles: on in flight, failing after the crash
    const gl = [];
    for (let i = 0; i < 90; i++) {
      const sec = i % 2 ? front : rear, x = sec === front ? -20 + R() * 19 : 2 + R() * 18, b = lin(SPAN, x) * .9, z = (R() * 2 - 1) * Math.min(b, 30);
      if (sec === rear && z < -12) continue;
      const y = topY(x, z) + .03, dx = (topY(x + .2, z) - topY(x - .2, z)) / .4, dz = (topY(x, z + .2) - topY(x, z - .2)) / .4;
      const m = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ color: R() < .5 ? '#9ff4ff' : '#c9d6ff', transparent: true, opacity: 0, side: T.DoubleSide, toneMapped: false, depthWrite: false }));
      m.position.set(x, y, z); m.lookAt(x - dx, y + 1, z - dz); sec.add(m); gl.push([m, R() * 10, 1.5 + R() * 5]);
    }
    glitch.push(gl);
    // cargo crates: Damage Control's yellow-banded containers
    const crate = (open) => {
      const g = new T.Group(), k = kit();
      k.box(Mt.metal, '#b9bdc0', 0, 0, 0, 2.4, 1.6, 1.6);
      for (const sx of [-1, 1]) { k.box(Mt.paint, '#d5ab18', sx * 1.1, 0, 0, .14, 1.62, 1.62); k.box(Mt.paint, '#141414', sx * 1.1, 0, 0, .15, .2, 1.63); }
      k.box(Mt.paint, '#2c3a52', 0, .2, .81, 1.2, .5, .02);
      if (open) { k.box(Mt.metal, '#b9bdc0', 0, .95, -1.1, 2.4, .08, 1.6, -1.1); k.ball(Mt.metal, '#b3202a', .3, .55, .1, .3, .32, .34); k.ball(Mt.metal, '#d7a643', .38, .55, .36, .2, .14, .06); }
      k.finish(g, true); return g;
    };
    const crates = [[1.5, 9, .4, 0], [-1, 13, 1.2, .2], [16, 15, -.5, 0, 1], [24, 6, .3, .4], [36, 4, 2, 0], [47, 1, .8, .3], [61, 5, -.3, 0], [76, 3, 1.4, .25], [-6, -11, .2, 0]]
      .map(([x, z, ry, tilt, open]) => ({ g: crate(open), end: [x, .82, z], rot: [tilt, ry, tilt * .5] }));
    // debris down the furrow, revealed as the jet passes
    const debris = [];
    for (let i = 0; i < 90; i++) { const x = 14 + Math.pow(R(), .7) * 140, z = (R() - .5) * (8 + x * .08); debris.push({ x, m: new T.Matrix4().compose(V(x, .14 + R() * .25, z), new T.Quaternion().setFromEuler(new T.Euler(R() * .5, R() * 6, R() * .4)), V(.5 + R() * 2.4, .06 + R() * .2, .4 + R() * 1.8)), c: R() < .35 ? '#1b1a19' : '#6b7178' }); }
    const engine = new T.Group(); { const k = kit(); k.cyl(Mt.metal, '#3c4249', 0, 0, 0, 1.15, 6, 0, 0, pi / 2); k.cyl(Mt.matte, '#0d0f11', -3.02, 0, 0, .98, .06, 0, 0, pi / 2); k.finish(engine, true); }
    return { front, rear, torn, crates, debris, engine, skin };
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
    g.userData.swipe = 0; g.userData.over = 0;
    S.up(t => wings.forEach(o => {
      const sw = g.userData.swipe, ov = g.userData.over;
      if (o.w) { o.w.rotation.z = o.s * (.12 * Math.sin(t * 2.2) + sw * .9 * Math.sin(t * 13) + ov * .2 * Math.sin(t * 31)); o.w.rotation.x = .55 + .08 * Math.sin(t * 2.2 + 1) - sw * .45; }
      else o.gl.material.opacity = ov ? Math.random() : (o.s < 0 && o.t > .5 ? .5 + .5 * Math.abs(Math.sin(t * 17) * Math.sin(t * 5.3)) : .55 + .1 * Math.sin(t * 9));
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

  // ------------------------------------------------------------------ the crash and the fight, one 60 s loop
  // Old-frame (the wreck group, mirrored so the jet travels east): +x is back along the furrow, nose toward -x.
  const TOT = 60, TA = 6, V0 = 55, SD = 150, AC = V0 * V0 / (2 * SD), TS = 2 * SD / V0, TD = TA, TR = TA + TS;
  const TB = TD + (V0 - Math.sqrt(V0 * V0 - 2 * AC * (SD - 70))) / AC;      // the back breaks at 70 m from rest
  const T_EX = 38.4;
  const skidS = t => t < TD ? SD : t > TR ? 0 : SD - (V0 * (t - TD) - .5 * AC * (t - TD) ** 2);
  const speed = t => t < TD ? 75 : t > TR ? 0 : V0 - AC * (t - TD);
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const GROYNES = [[[40.57166, -73.98213], [40.57128, -73.98159]], [[40.5718, -73.97996], [40.57126, -73.97938]], [[40.57205, -73.97779], [40.57121, -73.97806]], [[40.5722, -73.97559], [40.57142, -73.97545]], [[40.57244, -73.97343], [40.57169, -73.97327]], [[40.57273, -73.97153], [40.57199, -73.97117]], [[40.57304, -73.96963], [40.57233, -73.96925]], [[40.57102, -73.98872], [40.57069, -73.98866]], [[40.57122, -73.98655], [40.57101, -73.98648]], [[40.57151, -73.98433], [40.57124, -73.98426]], [[40.57073, -73.99088], [40.57028, -73.99076]]];

  SC.coney.build = function (S, D) {
    const ll = (a, b) => K.ll(D, a, b);
    const W0 = ll(40.5721, -73.9817);
    const root = new T.Group(); root.position.set(W0[0], 0, W0[1]); root.rotation.y = BEACH;
    const toW = p => V(...p).applyAxisAngle(V(0, 1, 0), BEACH).add(V(W0[0], 0, W0[1])).toArray();
    const toL = ([x, z]) => { const v = V(x - W0[0], 0, z - W0[1]).applyAxisAngle(V(0, 1, 0), -BEACH); return [v.x, v.z]; };
    const B = base(S, D, 'night', { shadow: 90, at: toW([-20, 0, 10]), land: { park: '#28301f' } });
    S.near = .2; S.add(root);
    const R = rng(77);
    const q = new URLSearchParams(location.search), pin = q.has('bt') ? +q.get('bt') : null;
    const clock = () => pin != null ? (pin < 0 ? 56 : pin) : S.t % TOT;

    // ---- the beach: one surveyed sand surface from the boardwalk to under the surf
    const walk = WALK.map(p => ll(...p)), coast = COAST.map(p => ll(...p));
    const wL = walk.map(toL).sort((a, b) => a[0] - b[0]), cL = coast.map(toL).sort((a, b) => a[0] - b[0]);
    const at = (pl, x) => { if (x <= pl[0][0]) return pl[0][1]; for (let i = 1; i < pl.length; i++) if (x <= pl[i][0]) { const [a, A] = pl[i - 1], [b, Bv] = pl[i]; return A + (Bv - A) * (x - a) / (b - a); } return pl[pl.length - 1][1]; };
    const sandTex = tex(cv(1024, 1024, g => {
      const Rs = rng(31); g.fillStyle = '#c9b996'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 26000; i++) { const v = Rs(); g.fillStyle = v < .5 ? `rgba(92,78,58,${.05 + Rs() * .1})` : `rgba(246,238,215,${.05 + Rs() * .1})`; g.fillRect(Rs() * 1024, Rs() * 1024, 1 + Rs() * 2.5, 1 + Rs() * 2); }
      g.strokeStyle = 'rgba(120,104,80,.13)'; g.lineWidth = 2; for (let y = 0; y < 1024; y += 13) { g.beginPath(); g.moveTo(0, y + Rs() * 2); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * .01 + y) * 2); g.stroke(); }   // rake lines
      for (let k = 0; k < 3; k++) {   // beach-cleaner tyre tracks with their treads
        const y0 = 120 + k * 330 + Rs() * 60, amp = 30 + Rs() * 60, ph = Rs() * 6;
        for (const off of [0, 58]) for (let x = 0; x < 1024; x += 3) { const y = y0 + off + Math.sin(x / 1024 * pi * 2 + ph) * amp; g.fillStyle = 'rgba(88,74,54,.08)'; g.fillRect(x, y, 3, 16); if (x % 9 === 0) { g.fillStyle = 'rgba(70,58,42,.1)'; g.fillRect(x, y + 2, 2, 12); } }
      }
      for (let i = 0; i < 260; i++) { const x = Rs() * 1024, y = Rs() * 1024; g.fillStyle = 'rgba(96,80,60,.18)'; g.beginPath(); g.ellipse(x, y, 4, 7, Rs() * 3, 0, pi * 2); g.fill(); }  // footprints
    }));
    sandTex.wrapS = sandTex.wrapT = T.RepeatWrapping; sandTex.anisotropy = 8;
    const ripple = (x, z) => Math.sin(x * .31 + z * .07) * Math.sin(z * .23 - x * .05) + .5 * Math.sin(x * .9 + z * 1.3);
    const mound = (x, z) => Math.max(0, Math.sin(x * .021 + 1.3) * Math.sin(x * .047 + z * .03));
    const sandY = (x, z) => { const zw = at(wL, x) + 10, zc = at(cL, x), v = (z - zw) / (zc + 24 - zw);
      if (v > 1) return .05 - Math.min(1.85, (z - zc - 24) * .078);
      return .05 + .42 * Math.pow(Math.max(0, 1 - v), 1.6) + ripple(x, z) * .035 * (v < .86 ? 1 : 0) + mound(x, z) * Math.pow(Math.max(0, 1 - v * 1.8), 2) * .5; };
    {
      const xs = []; for (let x = -480; x <= 480; x += 4) xs.push(x);
      const NR = 44, P = [], C = [], UV = [], I = [], c = new T.Color(), dry = new T.Color('#c3b291'), damp = new T.Color('#9a8a6c'), wet = new T.Color('#5f5444'), deep = new T.Color('#3a342a');
      xs.forEach(x => { const zw = at(wL, x) + 10, zc = at(cL, x);
        for (let r = 0; r <= NR; r++) { const z = r <= 38 ? zw + (zc + 24 - zw) * (r / 38) ** .9 : zc + 24 + (r - 38) * 4.5, v = (z - zw) / (zc + 24 - zw);
          P.push(x, sandY(x, z), z); UV.push(x / 44, z / 44);
          if (v < .72) c.copy(dry).lerp(damp, Math.max(0, (v - .55) / .17) * .5); else if (v < .9) c.copy(dry).lerp(damp, .5).lerp(wet, (v - .72) / .18); else c.copy(wet).lerp(deep, Math.min(1, (v - .9) / .3));
          const n = .95 + .1 * Math.sin(x * .13 + z * .11); C.push(c.r * n, c.g * n, c.b * n); } });
      for (let i = 0; i < xs.length - 1; i++) for (let r = 0; r < NR; r++) { const a = i * (NR + 1) + r, b = a + NR + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      const m = new T.Mesh(g, std('#ffffff', .96, 0, { map: sandTex, vertexColors: true })); m.receiveShadow = true; root.add(m);
      // the glassy band where the swash has just drained back
      const P2 = [], C2 = [], I2 = [];
      xs.forEach(x => { const zc = at(cL, x); [[4, 0], [12, .55], [20, .8], [27, .85]].forEach(([o, a]) => { const z = zc + o; P2.push(x, sandY(x, z) + .012, z); C2.push(.24, .21, .17, a); }); });
      for (let i = 0; i < xs.length - 1; i++) for (let r = 0; r < 3; r++) { const a = i * 4 + r, b = a + 4; I2.push(a, a + 1, b, b, a + 1, b + 1); }
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(C2, 4)); g2.setIndex(I2); g2.computeVertexNormals();
      root.add(new T.Mesh(g2, std('#ffffff', .18, .1, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.5 })));
      // foam: the swash sliding up and back, and broken lines of surf rolling in
      const foamTex = tex(cv(512, 128, g => { const Rf = rng(8); g.clearRect(0, 0, 512, 128); for (let i = 0; i < 420; i++) { const x = Rf() * 512, y = 20 + Rf() * 88 * Rf(), w = 6 + Rf() * 60; g.fillStyle = `rgba(255,255,255,${.2 + Rf() * .6})`; g.fillRect(x, y, w, 1 + Rf() * 3); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < 512; x += 2) g.fillRect(x, 14 + Math.sin(x * .05) * 4 + Math.sin(x * .21) * 2, 2, 5); }));
      foamTex.wrapS = T.RepeatWrapping;
      const strip = (w, op) => { const n = xs.length, P3 = new Float32Array(n * 2 * 3), U3 = [], I3 = []; for (let i = 0; i < n; i++) U3.push(i * .14, 1, i * .14, 0);
        for (let i = 0; i < n - 1; i++) { const a = i * 2; I3.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        const g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.BufferAttribute(P3, 3)); g3.setAttribute('uv', new T.Float32BufferAttribute(U3, 2)); g3.setIndex(I3);
        const o = new T.Mesh(g3, new T.MeshBasicMaterial({ map: foamTex, color: '#dfe8ea', transparent: true, opacity: op, depthWrite: false, fog: true })); o.frustumCulled = false; root.add(o);
        return { o, set(off, y = null) { const p = g3.attributes.position.array; xs.forEach((x, i) => { const zc = at(cL, x) + off + 1.5 * Math.sin(x * .05 + off * .3), yy = y ?? sandY(x, zc) + .03; p.set([x, yy, zc, x, yy, zc + w], i * 6); }); g3.attributes.position.needsUpdate = true; g3.computeBoundingSphere(); } }; };
      const swash = strip(5, .55), surf = [0, 1, 2, 3].map(() => strip(4, .5));
      S.up(t => {
        const sw = Math.sin(t * .62); swash.set(17 - 6 * sw); swash.o.material.opacity = .35 + .25 * Math.max(0, -sw);
        surf.forEach((f, j) => { const u = ((t / 9 + j / 4) % 1); f.set(80 - u * 54, -1.12); f.o.material.opacity = Math.sin(u * pi) * .55; });
      });
    }

    // ---- boardwalk, pier, lifeguard chairs, groynes, rides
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
    // the rock groynes, surveyed (OpenStreetMap man_made=groyne), stepping out into the surf
    for (const [a, b] of GROYNES) { const A = ll(...a), Bq = ll(...b), n = Math.max(6, Math.round(Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) / 1.5)); for (let i = 0; i <= n; i++) { const u = i / n; bk.stone(R() < .5 ? '#3e3c38' : '#4b4842', A[0] + (Bq[0] - A[0]) * u + (R() - .5) * 2, -.3 + R() * .5 - u * .6, A[1] + (Bq[1] - A[1]) * u + (R() - .5) * 2, 1.1 + R() * .9, R() * 6); } }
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

    // ---- the wreck group: mirrored old frame so the jet comes in from the west and ploughs east
    const wreck = new T.Group(); wreck.scale.x = -1; root.add(wreck);
    const wW = p => toW([-p[0], p[1], p[2]]);
    const glitch = [], J = jet(rng(9), glitch);
    [J.front, J.rear, J.torn].forEach(g => { g.matrixAutoUpdate = false; wreck.add(g); });
    const FIN = { front: [V(-1.5, 1.1, 0), new T.Quaternion().setFromEuler(new T.Euler(.07, .05, -.035))], rear: [V(3.4, 1.9, 3.2), new T.Quaternion().setFromEuler(new T.Euler(-.11, -.3, .06))], torn: [V(26, .55, -26), new T.Quaternion().setFromEuler(new T.Euler(pi - .04, .55, .02))] };
    const TC = V(10, 0, -27);   // the torn wing's own middle, its spin pivot
    // approach path (old frame): in over Surf Avenue past the Parachute Jump, down onto the sand east of the pier
    const path = new T.CatmullRomCurve3([V(600, 105, -250), V(410, 62, -112), V(270, 24, -28), V(196, 6, -3), V(SD, 1.1, 0)], false, 'centripetal');
    const Mtmp = new T.Matrix4(), U0 = V(0, 1, 0);
    function planePose(t, out) {   // [pos, quat] of the whole jet
      if (t < TD) {
        const u = t / TA, p = path.getPointAt(u), f = path.getTangentAt(u).negate(), f2 = path.getTangentAt(Math.min(1, u + .04)).negate();
        const turn = f.clone().cross(f2).y, roll = Math.max(-.45, Math.min(.45, turn * 14)) * (1 - sm((u - .8) / .2));
        const X = f.clone().negate(), Z = X.clone().cross(U0).normalize(), Y = Z.clone().cross(X);
        const q = new T.Quaternion().setFromRotationMatrix(Mtmp.makeBasis(X, Y, Z)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
        // flare: the nose comes up over the last second
        q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -.12 * sm((u - .82) / .18)));
        out[0].copy(p); out[1].copy(q); return;
      }
      const s = skidS(t), k = speed(t) / V0;
      out[0].set(s, 1.1 + .12 * Math.sin(t * 21) * k, .8 * Math.sin((t - TD) * .9) * k);
      out[1].setFromEuler(new T.Euler(.05 * Math.sin(t * 17) * k, .04 * Math.sin(t * 2.1) * k, -.06 * k + .02 * Math.sin(t * 13) * k));
    }
    const pp = [V(), new T.Quaternion()], pb = [V(), new T.Quaternion()];
    const setM = (g, p, qq, piv) => { g.matrix.compose(p, qq, V(1, 1, 1)); if (piv) g.matrix.multiply(new T.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z)); g.matrixWorldNeedsUpdate = true; };
    const frontPose = (t, out) => { planePose(t, out); if (t >= TD) { const u = sm((t - TD) / TS); out[0].lerp(FIN.front[0].clone().add(V(skidS(t), 0, 0)), u); out[1].slerp(FIN.front[1], u); } };
    frontPose(TB, pb);
    function placeJet(t) {
      frontPose(t, pp); setM(J.front, pp[0], pp[1]);
      if (t < TB) { setM(J.rear, pp[0], pp[1]); setM(J.torn, pp[0].clone().add(TC.clone().applyQuaternion(pp[1])), pp[1], TC); return; }
      const v1 = Math.min(1, (t - TB) / (TR + .8 - TB)), e1 = 1 - (1 - v1) ** 2;
      setM(J.rear, pb[0].clone().lerp(FIN.rear[0], e1).add(V(0, Math.sin(pi * v1) * 1.4, 0)), pb[1].clone().slerp(FIN.rear[1], e1).multiply(new T.Quaternion().setFromAxisAngle(U0, .55 * Math.sin(pi * v1))));
      const v2 = Math.min(1, (t - TB) / (TR + 1.4 - TB)), e2 = 1 - (1 - v2) ** 2, P0 = pb[0].clone().add(TC.clone().applyQuaternion(pb[1])), P1 = FIN.torn[0].clone().add(TC.clone().applyQuaternion(FIN.torn[1]));
      setM(J.torn, P0.lerp(P1, e2).add(V(0, Math.sin(pi * v2) * 9, 0)), pb[1].clone().slerp(FIN.torn[1], e2).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), pi * 2 * e2)), TC);
    }
    // crates thrown from the bay
    J.crates.forEach((c, i) => { c.g.matrixAutoUpdate = true; wreck.add(c.g); c.t0 = TB + .2 + i * .22; c.h = 3 + R() * 5; c.spin = (R() - .5) * 10; c.from = pb[0].clone().add(V(8, 1.4, (R() - .5) * 4).applyQuaternion(pb[1])); });
    function placeCrates(t) { J.crates.forEach(c => { const v = (t - c.t0) / 2.2; c.g.visible = v >= 0; if (v < 0) return; const e = Math.min(1, v), end = V(...c.end);
      c.g.position.copy(c.from).lerp(end, 1 - (1 - e) ** 1.6).add(V(0, Math.sin(pi * e) * c.h, 0)); c.g.rotation.set(c.rot[0] * e + c.spin * (1 - e), c.rot[1] + c.spin * .5 * (1 - e), c.rot[2]); }); }
    // debris, revealed behind the jet
    const dIM = new T.InstancedMesh(cube, Mt.metal, J.debris.length); dIM.castShadow = dIM.receiveShadow = true; dIM.frustumCulled = false; wreck.add(dIM);
    J.debris.forEach((d, i) => dIM.setColorAt(i, new T.Color(d.c)));
    const ZERO = new T.Matrix4().makeScale(0, 0, 0); let dShown = -1;
    function placeDebris(t) { const s = t < TD ? 1e9 : skidS(t) + 10; let n = 0; J.debris.forEach((d, i) => { const on = d.x > s; dIM.setMatrixAt(i, on ? d.m : ZERO); n += on; }); if (n !== dShown) { dIM.instanceMatrix.needsUpdate = true; dShown = n; } }
    // a torn-off engine left behind in the furrow
    J.engine.position.set(54, 1.05, -3.5); J.engine.rotation.set(0, .5, .08); wreck.add(J.engine);
    // the furrow, columns ordered from the touchdown point toward the wreck so it can be drawn as it is cut
    const FX0 = 12, FX1 = SD + 12, FN = 150, FZ = 40, FW = 26;
    const furrow = (() => {
      const P = [], C = [], I = [], c = new T.Color(), Rf = rng(12);
      for (let i = 0; i <= FN; i++) { const x = FX1 - (FX1 - FX0) * i / FN, fade = Math.max(.15, Math.min(1, (FX1 - x) / 25)) * Math.max(.4, 1 - (FX1 - x) / 400);
        for (let j = 0; j <= FZ; j++) { const z = -FW / 2 + FW * j / FZ, w = 4.2 + 1.1 * Math.sin(x * .07) + (x - FX0) * .008, a = Math.abs(z - .6 * Math.sin(x * .02)) / w;
          const ridge = Math.exp(-((a - 1.05) ** 2) * 9) * (.9 * fade + .1), trough = a < 1 ? -.16 * (1 - a * a) : 0, edge = Math.max(0, 1 - Math.abs(z) / (FW / 2));
          P.push(x, (ridge + trough + (Rf() - .5) * .07) * Math.min(1, edge * 3), z);
          const burn = a < 1 ? .78 : Math.max(0, 1 - (a - 1) * 2) * .25; c.set('#9a8a6c').lerp(new T.Color('#231e1a'), burn); C.push(c.r, c.g, c.b); } }
      for (let i = 0; i < FN; i++) for (let j = 0; j < FZ; j++) { const a = i * (FZ + 1) + j, b = a + FZ + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      const m = new T.Mesh(g, std('#ffffff', .97, 0, { vertexColors: true, map: sandTex, polygonOffset: true, polygonOffsetFactor: -1 })); m.position.y = .34; m.receiveShadow = true; m.frustumCulled = false; wreck.add(m); return m; })();
    const placeFurrow = t => { const s = t < TD ? FX1 : skidS(t) + 12, cols = Math.max(0, Math.min(FN, Math.floor((FX1 - s) / (FX1 - FX0) * FN))); furrow.geometry.setDrawRange(0, cols * FZ * 6); };
    { const g = new T.SphereGeometry(1, 28, 10, 0, pi * 2, 0, pi / 2), m = new T.Mesh(g, std('#8d7d62', .98, 0, { map: sandTex })); m.scale.set(2.6, .75, 7.5); m.position.set(-24.8, .1, 0); m.receiveShadow = m.castShadow = true; wreck.add(m); J.heap = m; }
    // fires: captured so they only burn once the jet is down
    const fireSet = (p, k, o, when) => { const n0 = S.scene.children.length; K.fire(S, p[0], p[1], p[2], k, o); const objs = S.scene.children.slice(n0); return { objs, when }; };
    const fires = [];
    [[-1.5, 4.4, 6, 1.05], [10, 6.2, 9, .85], [30, 1.2, -24, .9], [12, 3, -6, .65], [57, 1, -2, .6]].forEach(([x, y, z, k], i) => fires.push(fireSet(wW([x, y, z]), k, { smokeCol: '#151312' }, t => t > TR - .4 + i * .3)));
    [52, 92, 130].forEach((x, i) => fires.push(fireSet(wW([x, .4, (R() - .5) * 5]), .5, { smoke: i !== 1, smokeCol: '#141210' }, t => t > TD && skidS(t) < x - 6)));
    // sand thrown up and sparks off the belly while it skids
    const NSP = 900, sand = points(NSP, 3.2, '#cdb892', K.smokeTex, false, .55), spark = points(260, .32, '#ffc070', K.dotTex, true, 1);
    wreck.add(sand.o, spark.o);
    const sp = []; for (let i = 0; i < NSP; i++) sp.push([R(), (R() - .5) * 2, R(), R(), R()]);
    const kp = []; for (let i = 0; i < 260; i++) kp.push([R(), (R() - .5) * 2, R(), R(), R()]);
    function placeSpray(t) {
      const emit = (arr, pts, life, up, out, spread) => { for (let i = 0; i < arr.length; i++) { const [b, side, a, c, d] = arr[i], tb = TD + b * (TS - .4), dt = t - tb;
        if (dt < 0 || dt > life || t > TR + life) { pts.pos[i * 3 + 1] = -99; continue; }
        const s0 = skidS(tb), v = speed(tb), x = s0 - 18 + a * 30, z = side * (4 + c * spread), vx = -v * (.15 + .35 * d), vy = up * (.5 + a), vz = side * out * (.3 + c);
        pts.pos.set([x + vx * dt, Math.max(.05, .4 + vy * dt - 4.9 * dt * dt), z + vz * dt], i * 3); } pts.g.attributes.position.needsUpdate = true; };
      emit(sp, sand, 1.6, 7, 9, 22); emit(kp, spark, .7, 4, 6, 10);
    }

    // ---- Spider-Man (homemade suit): one figure per beat
    const fig = (pose, o = {}) => { const h = new T.Group(); root.add(h); h.visible = false; let f = null; try { f = CH.figure({ add: x => h.add(x), up: fn => S.up(fn), scene: S.scene }, 'spiderman-homemade', 0, 0, { pose, phase: R(), ...o }); } catch (e) { console.warn('coney figure', e); } return { h, f }; };
    const vul = vulture(S, R); vul.g.visible = false; root.add(vul.g);
    const hookA = new T.Object3D(), hookB = new T.Object3D(); vul.g.add(hookA, hookB); hookA.position.set(.2, 1.3, .1); hookB.position.set(-.2, 1.25, .1);
    // Toomes after the explosion: the jacket, no wings, face down in the sand
    const toomes = new T.Group(); toomes.visible = false; root.add(toomes);
    const tHook = new T.Object3D(); toomes.add(tHook); tHook.position.set(0, .2, 1.3);
    try { const tb = CH.figure({ add: x => toomes.add(x), up: fn => S.up(fn), scene: S.scene }, 'civilian', 0, 0, { pose: 'stand', outfit: 'tailored' }); tb.traverse(o => { if (o.isMesh && o.material && o.material.color && '#' + o.material.color.getHexString() === '#323541') o.material = std('#4d3322', .82); }); tb.rotation.x = pi / 2; tb.position.set(0, .22, -.9); } catch (e) { }
    const sCrouch = window.CH ? fig('crouch') : null, sFight = window.CH ? fig('fight') : null, sPull = window.CH ? fig('web-pull', { targets: [hookB, hookA] }) : null,
      sRun = window.CH ? fig('run') : null, sDrag = window.CH ? fig('web-pull', { targets: [tHook, tHook] }) : null;
    const lean = (F, amt) => F && F.f && S.up(t => { const r = F.f.rig; if (!r || !F.h.visible) return; (r.knees || []).forEach((k2, i) => { k2.rotation.x = .5 + .05 * Math.sin(t * 3 + i); }); (r.legs || []).forEach((l, i) => { l.rotation.x = -.35 + (i ? .25 : -.1); l.rotation.z = (i ? 1 : -1) * .14; }); });
    lean(sPull); lean(sDrag);
    // the arc reactor crate
    const crate = new T.Group(); root.add(crate);
    { const ck = kit(); ck.box(Mt.metal, '#7e8488', 0, 0, 0, 1.8, 1.2, 1.2); for (const sx of [-1, 1]) ck.box(Mt.paint, '#d5ab18', sx * .85, 0, 0, .12, 1.22, 1.22);
      for (let i = 0; i < 3; i++) { ck.cyl(Mt.lit, '#8ff0ff', -.5 + i * .5, .1, .61, .17, .03, pi / 2, 0, 0); ck.cyl(Mt.metal, '#d0d6da', -.5 + i * .5, .1, .62, .2, .02, pi / 2, 0, 0); } ck.finish(crate, true); }
    { const cl = new T.PointLight('#7fe8ff', .5, 8, 1.6); crate.add(cl); cl.position.set(0, .3, 1.8); K.glow({ add: o => crate.add(o) }, '#8ff0ff', 1.3, 0, .1, .7, .55); }
    const CR0 = V(8.5, .75, 30.5), CRF = V(8.8, .62, 33.2), VP = V(6, 5.6, 36), SP = V(-3.2, .07, 44.5), SPF = V(-4.5, .07, 40), L1 = V(-6, .07, 37.5), FS = V(4.6, .2, 31), SS = V(3.2, .2, 38);
    const fsFire = fireSet(toW([FS.x, .3, FS.z - 1.2]), .55, { smokeCol: '#151312' }, t => t > T_EX);
    fires.push(fsFire);
    // the explosion
    const boom = K.glow({ add: o => root.add(o) }, '#ffb35a', 1, 0, 0, 0, 0), boomL = new T.PointLight('#ffb060', 0, 55, 1.8); root.add(boomL);
    const NB = 240, burst = points(NB, .22, '#ffb060', K.dotTex, true, 1); root.add(burst.o);
    const bv = []; for (let i = 0; i < NB; i++) { const a = R() * pi * 2, e = R() * pi - pi / 2, s = 6 + R() * 14; bv.push([Math.cos(a) * Math.cos(e) * s, Math.abs(Math.sin(e)) * s + 2, Math.sin(a) * Math.cos(e) * s]); }
    const shards = []; for (let i = 0; i < 14; i++) { const m = new T.Mesh(cube, std('#5d6463', .4, .8)); m.scale.set(.3, 2 + R() * 1.5, .04); m.castShadow = true; m.visible = false; root.add(m); shards.push([m, V((R() - .5) * 9, 2 + R() * 5, (R() - .5) * 9), V(R(), R(), R()).multiplyScalar(8)]); }
    const sparks = points(160, .12, '#ffd08a', K.dotTex); root.add(sparks.o);
    const sv = []; for (let i = 0; i < 160; i++) sv.push([R(), (R() - .5) * 3, R() * 2, (R() - .5) * 3, .5 + R()]);
    // web lines tying Toomes to the crate, for the police
    const webM = std('#eef3f6', .5, 0, { emissive: '#8a9096', emissiveIntensity: .3 }), ties = [];
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.CylinderGeometry(.025, .025, 1, 5, 1, true), webM); m.visible = false; root.add(m); ties.push(m); }
    const line = (m, a, b) => { const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(U0, d.clone().normalize()); m.scale.y = d.length(); };
    const face = (h, p) => { const d = p.clone().sub(h.position); h.rotation.y = Math.atan2(d.x, d.z); };
    const tmp = V(), tmp2 = V();

    // ---- the timeline
    let release = null;
    function play(t) {
      placeJet(t); placeCrates(t); placeDebris(t); placeFurrow(t); placeSpray(t);
      root.updateMatrixWorld(true);
      fires.forEach(f => { const on = f.when(t); f.objs.forEach(o => { o.visible = on; }); });
      glitch.forEach(gl => gl.forEach(([m, ph, spd]) => { m.material.opacity = t < TD ? .25 + .3 * Math.max(0, Math.sin(S.t * spd * 2 + ph)) : Math.max(0, Math.sin(S.t * spd + ph) - .65) * 2.4; }));
      J.heap.visible = t > TR - .5;
      // Spider-Man
      [sCrouch, sFight, sPull, sRun, sDrag].forEach(F => F && (F.h.visible = false));
      if (sCrouch) {
        const H = sCrouch.h;
        if (t < TB) { H.visible = true; root.worldToLocal(J.front.localToWorld(H.position.set(-7, topY(-7, 1.5) + .02, 1.5))); root.worldToLocal(J.front.localToWorld(tmp.set(-9, topY(-7, 1.5), 1.5))); face(H, tmp); H.rotation.x = 0; release = null; }
        else if (t < 24) { if (!release) release = H.position.clone(); const v = Math.min(1, (t - TB) / 1.8); H.visible = true; H.position.copy(release).lerp(L1, sm(v)).add(V(0, Math.sin(pi * v) * 7, 0)); H.rotation.x = v < 1 ? -v * pi * 2 : 0; if (v >= 1) face(H, V(-4, 2, 6)); }
        else if (t > 50) { H.visible = true; H.position.set(SS.x - 1.6, .07, SS.z + 1.4); face(H, SS); H.rotation.x = 0; }
      }
      // Vulture
      let vp = null; vul.g.visible = false; vul.g.userData.swipe = 0; vul.g.userData.over = 0;
      if (t >= 20 && t < T_EX) {
        vul.g.visible = true;
        if (t < 24) { const u = sm((t - 20) / 4); vp = V(-14, 1.5, 6).lerp(V(-3, 5.5, 26), u); }
        else if (t < 30) { const tau = t - 24, Lg = Math.exp(-(((tau - 1.6) / .45) ** 2)) + Math.exp(-(((tau - 4.2) / .45) ** 2)); vp = V(-2 + 2.5 * Math.sin(.9 * tau), 4.4 + .6 * Math.sin(1.7 * tau), 32 + 1.8 * Math.cos(.9 * tau)); vp.lerp(SPF.clone().add(V(0, 1.6, -1)), .55 * Lg); vul.g.userData.swipe = Lg; }
        else if (t < 32) { const u = sm((t - 30) / 2); vp = V(-2 + 2.5 * Math.sin(5.4), 4.4, 32 + 1.8 * Math.cos(5.4)).lerp(CR0.clone().add(V(0, 2.3, 0)), u); }
        else { const u = sm((t - 32) / 2.5); vp = CR0.clone().add(V(0, 2.3, 0)).lerp(VP, u).add(V(0, .25 * Math.sin(t * 2.2), 0)); }
        if (t > 37) { vul.g.userData.over = 1; vp.add(V((Math.random() - .5) * .25, (Math.random() - .5) * .25, (Math.random() - .5) * .25)); }
        vul.g.position.copy(vp);
        const target = t < 30 ? (t < 24 ? L1 : SPF) : SP; tmp2.copy(target).setY(vp.y); vul.g.lookAt(tmp2); vul.g.rotateX(.12);
      }
      // crate
      if (t >= 32 && t < T_EX && vp) { crate.position.copy(vp).add(V(0, -2.1, .1)); crate.rotation.set(0, vul.g.rotation.y, .04 * Math.sin(t * 2)); }
      else if (t >= T_EX) { const v = Math.min(1, (t - T_EX) / .8); crate.position.copy(VP.clone().add(V(0, -2.1, 0))).lerp(CRF, v * v); crate.rotation.set(.1 * v, -.85, .3 * v); }
      else { crate.position.copy(CR0); crate.rotation.set(0, .4, 0); }
      crate.visible = t > TR;
      // the fight beats
      if (t >= 24 && t < 30 && sFight) { const H = sFight.h, tau = t - 24, Lg = Math.exp(-(((tau - 1.6) / .45) ** 2)) - Math.exp(-(((tau - 4.2) / .45) ** 2)); H.visible = true; H.position.copy(SPF).add(V(1.4 * Lg, 0, .6 * Math.abs(Lg))); face(H, vul.g.position); }
      if (t >= 30 && t < T_EX && sPull) { const H = sPull.h; H.visible = true; H.position.copy(SP); face(H, vul.g.position); H.rotation.set(-.24, H.rotation.y, 0, 'YXZ'); }
      if (t >= T_EX + .2 && t < 44 && sRun) { const H = sRun.h, u = sm((t - T_EX - .2) / 5); H.visible = true; H.position.copy(SP).lerp(V(FS.x - 2.2, .07, FS.z + 4.2), u); face(H, FS); }
      // after the explosion: Toomes in the fire, hauled clear, webbed to the crate
      toomes.visible = t >= T_EX;
      if (toomes.visible) { const u = sm((t - 44) / 6); toomes.position.copy(FS).lerp(SS, u); toomes.rotation.y = -.9 + .3 * u; }
      if (t >= 44 && t < 50 && sDrag) { const H = sDrag.h, u = sm((t - 44) / 6); H.visible = true; H.position.copy(V(FS.x - 2.2, .07, FS.z + 4.2)).lerp(V(SS.x - 2.8, .07, SS.z + 5.6), u); face(H, toomes.position); H.rotation.set(-.22, H.rotation.y, 0, 'YXZ'); }
      ties.forEach((m, i) => { m.visible = t > 50; if (m.visible) line(m, toomes.position.clone().add(V(-.3 + i * .3, .25, .2 * i)), CRF.clone().add(V(-.6 + i * .6, .3, -.4))); });
      // overload sparks, the explosion and the blades
      const tau = t - T_EX;
      boom.visible = boomL.visible = burst.o.visible = tau > 0 && tau < 3;
      if (boom.visible) { const f = Math.exp(-tau * 1.8); boom.scale.setScalar(6 + 30 * (1 - Math.exp(-tau * 6))); boom.material.opacity = f; boom.position.copy(VP); boomL.position.copy(VP); boomL.intensity = 22 * f;
        for (let i = 0; i < NB; i++) { const [vx, vy, vz] = bv[i]; burst.pos.set([VP.x + vx * tau, Math.max(.05, VP.y + vy * tau - 4.9 * tau * tau), VP.z + vz * tau], i * 3); } burst.g.attributes.position.needsUpdate = true; burst.m.opacity = Math.max(0, 1 - tau / 3); }
      shards.forEach(([m, v, w]) => { m.visible = tau > 0; if (!m.visible) return; const tl = (v.y + Math.sqrt(v.y * v.y + 19.6 * (VP.y - .06))) / 9.8, d = Math.min(tau, tl); m.position.set(VP.x + v.x * d, Math.max(.06, VP.y + v.y * d - 4.9 * d * d), VP.z + v.z * d); if (tau < tl) m.rotation.set(w.x * tau, w.y * tau, w.z * tau); else m.rotation.set(pi / 2, w.y, 0); });
      sparks.o.visible = vul.g.visible && t > 31;
      if (sparks.o.visible) { const tb = vul.g.position, k = vul.g.userData.over ? 2.2 : 1; for (let i = 0; i < 160; i++) { const [p, vx, vy, vz, l] = sv[i], u = ((p + S.t / l * k) % 1) * l; sparks.pos.set([tb.x - 1.6 + vx * u * k, tb.y + 1.4 + vy * u - 4.9 * u * u, tb.z + 1.5 + vz * u * k], i * 3); } sparks.g.attributes.position.needsUpdate = true; }
    }
    S.up(() => play(clock()));

    // ---- camera: follow the jet in, track the skid, crane over the wreck, circle the fight, push in on the rescue
    const plane = V();
    const shots = [
      [0, t => [V(-138, 2.4, 31), plane.clone().add(V(0, 2, 0)), 48]],
      [TD + .2, t => [V(Math.min(plane.x + 30, 40), 5, 33), plane.clone().add(V(-4, 2, 0)), 46]],
      [13, t => { const u = sm((t - 13) / 7); return [V(42, 9, 50).lerp(V(66, 20, 54), u), V(-4, 4, 4), 48]; }],
      [20, t => { const a = .2 + .055 * (t - 20), F = V(1.2, 3, 39); return [F.clone().add(V(17 * Math.sin(a), 1.8 + .6 * Math.sin(t * .3), 17 * Math.cos(a))), F.clone().add(V(0, .4, -1)), 46]; }],
      [T_EX - 1.4, t => { const u = sm((t - T_EX + 1.4) / 12); return [V(-13, 3.4, 51).lerp(V(-7, 2.4, 46), u), V(4, 2.4 - 1.2 * u, 34), 48]; }],
      [50, t => { const u = sm((t - 50) / 10); return [V(-7, 2.4, 46).lerp(V(64, 26, 70), u), V(4, 1.2, 37).lerp(V(-20, 8, -6), u), 46 + 4 * u]; }],
    ];
    const poseAt = t => { root.worldToLocal(J.front.localToWorld(plane.set(-6, 1, 0))); let i = 0; while (i + 1 < shots.length && t >= shots[i + 1][0]) i++; let [p, tg, f] = shots[i][1](t);
      if (i > 0 && t - shots[i][0] < 1.3) { const [p0, t0, f0] = shots[i - 1][1](shots[i][0]), u = sm((t - shots[i][0]) / 1.3); p = p0.lerp(p, u); tg = t0.lerp(tg, u); f = f0 + (f - f0) * u; }
      return [p, tg, f]; };
    S.beatPose = t => { const [p, tg, f] = poseAt(t); return { p: toW(p.toArray()), t: toW(tg.toArray()), fov: f }; };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, st = new WeakMap(), prev = S.cull;
    S.cull = c => {
      prev?.(c);
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === c && v.S === S);
      let s = st.get(c); if (!s) { s = { on: false }; st.set(c, s); }
      if (!(pin != null || (v && v.swing && !reduce))) { s.on = false; return; }
      if (!s.on) { s.on = true; if (v && v.controls) v.controls.minDistance = 2; }
      const [p, tg, f] = poseAt(clock()), P = V(...toW(p.toArray())), Q = V(...toW(tg.toArray()));
      if (v && v.controls) v.controls.target.copy(Q);
      c.position.copy(P); c.lookAt(Q); c.updateMatrixWorld();
      if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
    };

    S.label('Stark cargo jet', ...wW([0, 14, 0]));
    S.labelObj('Vulture', vul.g, 3);
    if (sPull && sPull.f) S.labelObj('Spider-Man', sPull.f, 2.2);
    const pj = ll(40.57298, -73.9844), ww = ll(40.57404, -73.97915), cy = ll(40.57459, -73.97772);
    S.label('Parachute Jump', pj[0], 86, pj[1]); S.label('Wonder Wheel', ww[0], 52, ww[1]); S.label('Cyclone', cy[0], 30, cy[1]);
    S.cam = cam(toW([92, 30, 62]), toW([-24, 8, -14]), 48); S.camPlanned = true; S.swing = 1e-6;
    S.anchors.jet = root; S.anchors.vulture = vul.g;
  };
})();
