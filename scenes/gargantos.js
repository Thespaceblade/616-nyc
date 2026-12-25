// 616 NYC: Doctor Strange in the Multiverse of Madness (2022): Gargantos on Spring Street.
// An invisible thing tears up a SoHo street under Christine's wedding reception. Strange goes over the rail
// in his tuxedo, comes down in his robes, makes the creature visible and saws the bus it throws in half;
// Wong arrives, they bind it with spell whips, cut off a tentacle, and Strange drives a torn-off street-lamp
// pole into its eye.
// Street frame: x runs along Spring Street towards Broadway (east), z = the downtown (south) side, metres.
// The scene data is centred on Spring Street between Greene Street (x = -37) and Mercer Street (x = +42),
// the block the MCU location records give for the sequence (shot on a London backlot).
(() => {
  if (!window.SC || !SC.gargantos || !window.K) return;
  const H = SC._h, { T, std, emis, rng, C } = K;
  const Q = new URLSearchParams(location.search);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const tau = Math.PI * 2, sat = v => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const u = sat((v - a) / (b - a)); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;

  // Spring Street here: roadbed z -4.0..+5.1 (30 ft), north building line z = -6.7, south z = +8.1.
  const SG = -Math.atan2(41, 64);                  // Spring Street bearing in scene axes (measured centreline)
  const NF = -6.68, SF = 8.08, CN = -4.0, CS = 5.1;
  const LOOP = 48;
  // Spring Street between Greene and Mercer, not the Midtown origin the scene list gives
  SC.gargantos.at = [40.72362, -74.00000]; SC.gargantos.r = 480; SC.gargantos.sky = 1500;

  H.P.sohoDay = {
    sky: { top: '#5f8fc4', mid: '#d6dee4', bot: '#a8adb0', sun: [-.35, .62, .7], sunCol: '#fff1d8', fog: '#c9d0d6', near: 260, far: 2600 },
    li: { sky: '#dce6f0', ground: '#5a5146', hemi: 1.12, sunCol: '#fff0d6', sun: 2.5, dir: [-.35, .75, .55] }, lit: .08, exp: 1, time: 'day', weather: 'clear',
  };

  // ------------------------------------------------------------------ workshop: instanced by geometry + finish
  function workshop(parent, shadow = true) {
    const groups = new Map();
    const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 16, 12), cone = new T.ConeGeometry(1, 1, 10);
    const E = new T.Euler();
    const matrix = (x, y, z, w, h, d, a = 0, b = 0, c = 0) => new T.Matrix4().makeRotationFromEuler(E.set(a, b, c, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    let frame = new T.Matrix4();
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = frame; frame = prev.clone().multiply(matrix(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); frame = prev; }
    function part(g, m, col, tr) { const k = g.uuid + '/' + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([frame.clone().multiply(tr), C(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => part(cube, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx = 0, rz = 0) => part(drum, m, col, matrix(x, y, z, r, h, r, rx, 0, rz));
    const oval = (m, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => part(egg, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cone_ = (m, col, x, y, z, r, h, rx = 0, rz = 0) => part(cone, m, col, matrix(x, y, z, r, h, r, rx, 0, rz));
    function rod(m, col, a, b, r) { const A = V(...a), B = V(...b), u = B.clone().sub(A); part(drum, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.clone().normalize()), V(r, u.length(), r))); }
    function finish() {
      for (const { g, m, list } of groups.values()) {
        const mesh = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, b); });
        mesh.castShadow = shadow; mesh.receiveShadow = shadow; parent.add(mesh);
      }
      groups.clear();
    }
    return { at, box, cyl, oval, cone: cone_, rod, finish };
  }
  const canvasTex = (w, h, draw, srgb = true) => K.tex(K.cv(w, h, draw), srgb);

  // ------------------------------------------------------------------ SoHo cast iron
  // Painted iron fronts of the 1870s: a column on every pier, tall windows with segmental heads, an
  // entablature at every floor. The shared walls give one bay per 0.25 u; storeys are laid out here from
  // world height at 4.6 m (the tall floors of the loft buildings), not the shared 3.3 m.
  let ironMat;
  function castIron() {
    if (ironMat) return ironMat;
    const W = 512, Hh = 768, bw = W / 4, fh = Hh / 6;
    const map = canvasTex(W, Hh, g => {
      const R = rng(18); g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 9000; i++) { const v = 190 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.22)`; g.fillRect(R() * W, R() * Hh, 2, 2); }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
        const x = i * bw, y = j * fh;
        g.fillStyle = '#cfc7b8'; g.fillRect(x, y + fh * .86, bw, fh * .14);                  // entablature
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + fh * .86, bw, 3);
        g.fillStyle = '#efe9dd'; g.fillRect(x, y, bw * .16, fh * .86);                       // column
        g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + bw * .13, y, bw * .03, fh * .86);
        g.fillStyle = '#d9d1c2'; g.fillRect(x - 2, y + fh * .02, bw * .2, fh * .06);          // capital
        // window: segmental head, two-over-two sash
        const wx = x + bw * .27, ww = bw * .62, wy = y + fh * .12, wh = fh * .68;
        g.fillStyle = '#9a9384'; g.beginPath(); g.moveTo(wx - 4, wy + 8); g.quadraticCurveTo(wx + ww / 2, wy - 14, wx + ww + 4, wy + 8); g.lineTo(wx + ww + 4, wy + wh + 4); g.lineTo(wx - 4, wy + wh + 4); g.fill();
        g.fillStyle = '#20262c'; g.beginPath(); g.moveTo(wx, wy + 10); g.quadraticCurveTo(wx + ww / 2, wy - 8, wx + ww, wy + 10); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.fill();
        const q = g.createLinearGradient(wx, wy, wx + ww, wy + wh); q.addColorStop(0, 'rgba(160,190,215,.35)'); q.addColorStop(.6, 'rgba(40,50,60,0)'); g.fillStyle = q; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = '#ece6da'; g.fillRect(wx, wy + wh * .52, ww, 4); g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        g.fillStyle = '#c4bcad'; g.fillRect(wx - 6, wy + wh + 2, ww + 12, 7);                 // sill
      }
    });
    const m = new T.MeshStandardMaterial({ map, roughness: .78, metalness: .05, vertexColors: true });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGsY;').replace('#include <project_vertex>', '#include <project_vertex>\nvGsY = (modelMatrix * vec4(transformed, 1.)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGsY;')
        .replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D(map, vec2(vUv.x, vGsY / 27.6));
          diffuseColor *= sampledDiffuseColor;`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vColor * 1.15;');
    };
    m.customProgramCacheKey = () => 'soho-cast-iron';
    ironMat = m; return m;
  }

  // ------------------------------------------------------------------ storefronts
  function shopTex(seed, kind) {
    return canvasTex(1024, 256, g => {
      const R = rng(seed);
      g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 1024, 256);
      const bays = 4 + (R() * 2 | 0), bw = 1024 / bays;
      for (let i = 0; i < bays; i++) {
        const x = i * bw + bw * .08, w = bw * .84;
        const q = g.createLinearGradient(0, 30, 0, 230); q.addColorStop(0, '#30373d'); q.addColorStop(1, '#14181b'); g.fillStyle = q; g.fillRect(x, 26, w, 206);
        if (kind === 'shop') {                    // a boutique: warm interior, a rail of clothes, mannequins
          g.fillStyle = 'rgba(255,226,180,.32)'; g.fillRect(x, 26, w, 60);
          for (let k = 0; k < 9; k++) { g.fillStyle = ['#b9a58f', '#3b3f48', '#d9d4ca', '#8a3d39', '#566a7a'][(R() * 5) | 0]; g.fillRect(x + 10 + k * (w - 20) / 9, 120, (w - 20) / 11, 60 + R() * 20); }
          if (R() < .7) { g.fillStyle = '#d8d0c4'; g.beginPath(); g.arc(x + w * .5, 92, 9, 0, tau); g.fill(); g.fillRect(x + w * .5 - 12, 102, 24, 70); }
        } else if (kind === 'gallery') { g.fillStyle = '#f2efe8'; g.fillRect(x + 6, 40, w - 12, 180); g.fillStyle = ['#c43b2e', '#2a5a8a', '#e3b23c', '#222'][(R() * 4) | 0]; g.fillRect(x + w * .3, 80, w * .4, 70); }
        else { g.fillStyle = 'rgba(255,214,150,.4)'; g.fillRect(x, 26, w, 206); g.fillStyle = '#5a2b1e'; for (let k = 0; k < 3; k++) g.fillRect(x + 10 + k * w / 3, 170, w / 4, 50); }
        const s = g.createLinearGradient(x, 26, x + w, 232); s.addColorStop(0, 'rgba(255,255,255,.18)'); s.addColorStop(.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,.08)'); g.fillStyle = s; g.fillRect(x, 26, w, 206);
        g.fillStyle = '#2a2e31'; g.fillRect(x, 26, w, 4); g.fillRect(x + w / 2 - 2, 26, 4, 206);
      }
      g.fillStyle = '#cfc8ba'; g.fillRect(0, 0, 1024, 22); g.fillStyle = '#9c968a'; g.fillRect(0, 232, 1024, 24);
    });
  }

  // ------------------------------------------------------------------ cars: side profiles extruded, real glass, wheels in arches
  const CAR = {
    sedan: { L: 4.88, W: 1.84, wb: 1.42, wr: .34, yb: .3, top: [[2.44, .32], [2.48, .62], [2.3, .8], [1.05, .96], [.32, 1.43], [-.95, 1.45], [-1.76, 1.02], [-2.36, .98], [-2.46, .64], [-2.42, .32]], glass: [[.98, .99], [.34, 1.39], [-.93, 1.41], [-1.64, 1.02]] },
    suv: { L: 4.92, W: 1.92, wb: 1.46, wr: .38, yb: .38, top: [[2.45, .42], [2.48, .84], [2.26, 1.04], [1.22, 1.13], [.55, 1.73], [-2.2, 1.77], [-2.43, 1.22], [-2.46, .42]], glass: [[1.15, 1.16], [.58, 1.69], [-2.14, 1.72], [-2.32, 1.2]] },
    van: { L: 4.4, W: 1.7, wb: 1.36, wr: .33, yb: .33, top: [[2.2, .36], [2.23, .8], [1.92, 1.03], [1.16, 1.3], [.74, 1.87], [-2.13, 1.9], [-2.2, .36]], glass: [[1.12, 1.33], [.77, 1.81], [-2.04, 1.84], [-2.1, 1.31]] },
  };
  const carGeoC = {}, paintC = {};
  const glassM = new T.MeshPhysicalMaterial({ color: '#121820', roughness: .05, metalness: .3, clearcoat: 1 });
  const tyreM = std('#151515', .9), rimM = std('#b9bdc1', .3, .8), trimM = std('#1c1e20', .6, .2), headM = emis('#fff2d6', .5), tailM = emis('#d0201a', .6);
  function carGeo(kind) {
    if (carGeoC[kind]) return carGeoC[kind];
    const c = CAR[kind], s = new T.Shape(), r = c.wr + .07;
    s.moveTo(...c.top[0]); c.top.slice(1).forEach(p => s.lineTo(...p));
    s.lineTo(-c.wb - r, c.yb); s.absarc(-c.wb, c.wr, r, Math.PI, 0, true); s.lineTo(c.wb - r, c.yb); s.absarc(c.wb, c.wr, r, Math.PI, 0, true); s.lineTo(...c.top[0]);
    const d = c.W - .12, body = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 3, curveSegments: 12 }); body.translate(0, 0, -d / 2);
    const gs = new T.Shape(); gs.moveTo(...c.glass[0]); c.glass.slice(1).forEach(p => gs.lineTo(...p)); gs.lineTo(...c.glass[0]);
    const side = new T.ShapeGeometry(gs);
    const quad = (a, b, w) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a[0], a[1], -w, b[0], b[1], -w, b[0], b[1], w, a[0], a[1], w], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); return g; };
    const ws = quad([c.glass[0][0] + .06, c.glass[0][1] - .02], [c.glass[1][0] + .05, c.glass[1][1] + .02], c.W / 2 - .1);
    const rw = quad([c.glass[2][0] - .05, c.glass[2][1] + .02], [c.glass[3][0] - .06, c.glass[3][1] - .02], c.W / 2 - .1);
    return (carGeoC[kind] = { body, side, ws, rw, tyre: new T.CylinderGeometry(c.wr, c.wr, .24, 22), rim: new T.CylinderGeometry(c.wr * .62, c.wr * .62, .25, 14) });
  }
  function car(kind, col, o = {}) {
    const c = CAR[kind], G = carGeo(kind), g = new T.Group();
    const paint = paintC[col] || (paintC[col] = new T.MeshPhysicalMaterial({ color: col, roughness: .35, metalness: .4, clearcoat: .8, clearcoatRoughness: .2 }));
    const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, 0); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; };
    add(G.body, paint);
    for (const sz of [-1, 1]) { const w = add(G.side, glassM, 0, 0, sz * (c.W / 2 + .004)); if (sz < 0) w.rotation.y = Math.PI, w.scale.x = -1; }
    add(G.ws, glassM); add(G.rw, glassM);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(G.tyre, tyreM, sx * c.wb, c.wr, sz * (c.W / 2 - .15), Math.PI / 2); add(G.rim, rimM, sx * c.wb, c.wr, sz * (c.W / 2 - .14), Math.PI / 2); }
    const bx = (m, x, y, z, w, h, d) => { const k = add(new T.BoxGeometry(w, h, d), m, x, y, z); k.castShadow = false; return k; };
    const fx = c.top[1][0], rx = c.top[c.top.length - 2][0];
    for (const sz of [-1, 1]) { bx(headM, fx - .02, c.top[1][1] - .02, sz * (c.W / 2 - .26), .06, .1, .32); bx(tailM, rx + .02, c.top[c.top.length - 2][1] - .02, sz * (c.W / 2 - .2), .06, .12, .3); bx(paint, c.glass[0][0] - .12, c.glass[0][1] + .02, sz * (c.W / 2 + .07), .14, .09, .12); }
    bx(trimM, fx + .02, c.yb + .12, 0, .08, .16, c.W - .1); bx(trimM, rx - .02, c.yb + .12, 0, .08, .16, c.W - .1);
    bx(trimM, (c.glass[1][0] + c.glass[2][0]) / 2, (c.glass[0][1] + c.glass[1][1]) / 2, 0, .1, c.glass[1][1] - c.glass[0][1], c.W + .012);   // B pillar
    if (o.taxi) {   // NYC yellow cab: roof light, black rocker band, a medallion number on the door
      const top = Math.max(...c.top.map(p => p[1]));
      bx(emis('#fff4d8', .9), (c.glass[1][0] + c.glass[2][0]) / 2, top + .16, 0, .8, .26, .2);
      bx(trimM, 0, c.yb + .28, 0, c.L - 1.2, .08, c.W + .01);
    }
    if (o.crushed) { g.scale.y = .8; g.rotation.z = .05; }
    return g;
  }

  // ------------------------------------------------------------------ people of this scene, built as their own figures
  // Same proportions as the shared figures (hip .94 m, about 1.8 m tall); neutral, featureless faces.
  const capC = {}, ballG = new T.SphereGeometry(1, 16, 12);
  const torsoProfile = wide => [[.108, -.08], [.165, .01], [.15, .15], [wide, .43], [wide, .53], [.13, .6], [.065, .63]].map(([r, y]) => new T.Vector2(r, y));
  function limb(parent, m, r, len, y) { const key = r + '/' + len, geo = capC[key] || (capC[key] = new T.CapsuleGeometry(r, Math.max(.01, len - 2 * r), 4, 10)); const k = new T.Mesh(geo, m); k.position.y = y; k.castShadow = true; parent.add(k); return k; }
  function blob(parent, m, x, y, z, sx, sy, sz) { const k = new T.Mesh(ballG, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.castShadow = true; parent.add(k); return k; }
  function bx(parent, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.castShadow = true; parent.add(k); return k; }
  const PM = {};
  function pmats() {
    if (PM.tux) return PM;
    PM.tux = std('#0f1013', .62); PM.satin = new T.MeshStandardMaterial({ color: '#191a1f', roughness: .18, metalness: .1 }); PM.shirt = std('#f3f1ec', .6);
    PM.patent = new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: .12, metalness: .2 });
    PM.ivory = new T.MeshStandardMaterial({ color: '#f4efe5', roughness: .55, map: canvasTex(128, 128, g => { g.fillStyle = '#f4efe5'; g.fillRect(0, 0, 128, 128); const R = rng(8); g.strokeStyle = 'rgba(200,190,170,.5)'; for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(R() * 128, R() * 128, 2 + R() * 5, 0, tau); g.stroke(); } }) });
    PM.lace = new T.MeshStandardMaterial({ color: '#fbf8f2', roughness: .7, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false });
    PM.veil = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8, transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false });
    PM.denim = std('#ffffff', .85, 0, { map: canvasTex(128, 128, g => { g.fillStyle = '#55779f'; g.fillRect(0, 0, 128, 128); const R = rng(5); for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '10,20,40'},${R() * .14})`; g.fillRect(R() * 128, R() * 128, 1, 3); } g.strokeStyle = '#c99a4a'; g.setLineDash([3, 3]); g.lineWidth = 1.4; for (const x of [40, 88]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } }) });
    PM.denimLt = std('#8aa6c6', .85); PM.jeans = std('#262c3a', .85);
    PM.stripe = std('#ffffff', .8, 0, { map: canvasTex(32, 64, g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f3efe8' : '#c0332b'; g.fillRect(0, i * 4, 32, 4); } }) });
    PM.white = std('#f2f0ea', .5); PM.red = std('#c62a22', .5); PM.sole = std('#e9e5dc', .7);
    return PM;
  }
  // pose: 'stand' | 'watch' | 'hold' | 'fall' | 'run' | 'crouch'
  function person(S, parent, x, y, z, o) {
    const M = pmats(), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g);
    const woman = o.outfit !== 'tux', skin = std(o.skin || '#d9a07c', .6), hairM = std(o.hair || '#2a1f1a', .7);
    const pose = o.pose || 'stand', hip = pose === 'crouch' ? .42 : pose === 'run' ? .9 : .94;
    const pelvis = new T.Group(); pelvis.position.y = hip; g.add(pelvis);
    const trunk = new T.Group(); pelvis.add(trunk);
    const top = { tux: M.tux, gown: M.ivory, chavez: M.stripe }[o.outfit];
    const legM = { tux: M.tux, gown: skin, chavez: M.jeans }[o.outfit];
    const torso = new T.Mesh(new T.LatheGeometry(torsoProfile(woman ? .2 : .228), 24), top); torso.scale.z = .7; torso.castShadow = true; trunk.add(torso);
    blob(pelvis, legM, 0, .01, 0, .17, .12, .125);
    // legs
    const hips = [], knees = [];
    for (const s of [-1, 1]) {
      const hj = new T.Group(); hj.position.set(s * .094, 0, 0); pelvis.add(hj); hips.push(hj);
      limb(hj, legM, .07, .44, -.22);
      const kn = new T.Group(); kn.position.y = -.44; hj.add(kn); knees.push(kn);
      limb(kn, legM, .053, .42, -.21);
      const foot = o.outfit === 'tux' ? M.patent : o.outfit === 'chavez' ? M.white : M.ivory;
      bx(kn, foot, 0, -.445, .05, .095, .07, .25);
      if (o.outfit === 'chavez') { bx(kn, M.red, s * .049, -.43, .05, .006, .06, .2); bx(kn, M.sole, 0, -.475, .05, .1, .025, .26); bx(kn, M.white, 0, -.38, .0, .1, .09, .12); }
      if (o.outfit === 'tux') { bx(hj, M.satin, s * .07, -.22, 0, .006, .4, .02); bx(kn, M.satin, s * .054, -.2, 0, .006, .38, .02); }
    }
    // arms
    const sh = [], el = [];
    const armM = { tux: M.tux, gown: skin, chavez: M.denim }[o.outfit];
    for (const s of [-1, 1]) {
      const sj = new T.Group(); sj.position.set(s * (woman ? .19 : .215), .52, 0); trunk.add(sj); sh.push(sj);
      blob(sj, armM, 0, 0, 0, .06, .06, .06);
      limb(sj, armM, .043, .28, -.15);
      const ej = new T.Group(); ej.position.y = -.3; sj.add(ej); el.push(ej);
      limb(ej, armM, .037, .25, -.13);
      blob(ej, skin, 0, -.29, .01, .042, .055, .03);
      if (o.outfit === 'tux') { const cuff = new T.Mesh(new T.CylinderGeometry(.04, .04, .03, 10), M.shirt); cuff.position.y = -.245; ej.add(cuff); }
      if (o.outfit === 'chavez') { const cuff = new T.Mesh(new T.CylinderGeometry(.045, .045, .05, 10), M.denimLt); cuff.position.y = -.22; ej.add(cuff); }
      if (o.outfit === 'gown') { limb(sj, M.lace, .05, .29, -.15); limb(ej, M.lace, .043, .26, -.13); }
    }
    // head
    const neck = new T.Mesh(new T.CylinderGeometry(.045, .05, .1, 10), skin); neck.position.y = .66; trunk.add(neck);
    const head = new T.Group(); head.position.y = .79; trunk.add(head);
    blob(head, skin, 0, 0, 0, .092, .114, .1);
    if (o.outfit === 'tux') {   // swept-back dark hair, grey at the temples, a trimmed goatee
      blob(head, hairM, 0, .045, -.012, .096, .085, .1); for (const s of [-1, 1]) blob(head, std('#9a9690', .7), s * .085, .01, -.01, .022, .04, .05);
      blob(head, hairM, 0, -.085, .078, .03, .03, .022);
    } else if (o.outfit === 'gown') {  // a low chignon under the veil
      blob(head, hairM, 0, .04, -.015, .097, .088, .1); blob(head, hairM, 0, -.02, -.11, .055, .05, .05);
    } else {  // dark curls up in a high bun
      blob(head, hairM, 0, .045, -.012, .1, .09, .105); blob(head, hairM, 0, .12, -.05, .06, .055, .06); for (const s of [-1, 1]) blob(head, hairM, s * .07, -.08, -.04, .025, .07, .025);
    }
    // outfit details on the trunk
    const frontZ = y0 => { const p = torsoProfile(woman ? .2 : .228); let r = .15; for (let i = 0; i < p.length - 1; i++) if (y0 >= p[i].y && y0 <= p[i + 1].y) r = lerp(p[i].x, p[i + 1].x, (y0 - p[i].y) / (p[i + 1].y - p[i].y)); return r * .7; };
    if (o.outfit === 'tux') {
      const v = new T.Shape(); v.moveTo(-.065, .6); v.lineTo(.065, .6); v.lineTo(0, .33); v.lineTo(-.065, .6);
      const shirt = new T.Mesh(new T.ShapeGeometry(v), M.shirt); shirt.position.z = frontZ(.47) + .006; trunk.add(shirt);
      for (const s of [-1, 1]) { const l = new T.Shape(); l.moveTo(s * .065, .6); l.lineTo(s * .11, .58); l.lineTo(s * .085, .46); l.lineTo(s * .012, .33); l.lineTo(s * .065, .6); const lap = new T.Mesh(new T.ShapeGeometry(l), M.satin); lap.position.z = frontZ(.47) + .01; if (s < 0) lap.material = M.satin; trunk.add(lap); }
      for (const s of [-1, 1]) { const b = new T.Mesh(new T.ConeGeometry(.02, .045, 6), M.satin); b.rotation.z = s * Math.PI / 2; b.position.set(s * .022, .585, frontZ(.58) + .02); trunk.add(b); }
      blob(trunk, M.tux, 0, .31, frontZ(.31) + .004, .012, .012, .006); bx(trunk, M.shirt, -.12, .5, frontZ(.5) + .006, .04, .018, .006);
      const skirt = new T.Mesh(new T.LatheGeometry([[.168, .02], [.178, -.1], [.185, -.2]].map(([r, yy]) => new T.Vector2(r, yy)), 24, .35, tau - .7), M.tux); skirt.scale.z = .72; skirt.castShadow = true; trunk.add(skirt);
    }
    if (o.outfit === 'gown') {
      // A-line skirt from the waist with a short train, lace over the shoulders, the veil, the bouquet
      const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new T.Vector2(.16 + Math.pow(u, 1.5) * .42, .02 - u * (hip + .02))); }
      const sg = new T.LatheGeometry(pts, 36), sp = sg.attributes.position;
      for (let i = 0; i < sp.count; i++) { const yy = sp.getY(i), zz = sp.getZ(i), u = sat(-yy / hip); if (zz < 0) sp.setZ(i, zz - u * u * .45); }
      sg.computeVertexNormals(); const skirt = new T.Mesh(sg, M.ivory); skirt.castShadow = true; pelvis.add(skirt);
      const lace = new T.Mesh(new T.LatheGeometry(torsoProfile(.205).slice(3), 24), M.lace); lace.scale.z = .74; trunk.add(lace);
      const veil = new T.Mesh(new T.ConeGeometry(.3, 1.0, 24, 1, true, Math.PI * .6, Math.PI * .8), M.veil); veil.position.set(0, -.42, -.06); veil.rotation.x = -.12; head.add(veil);
      const bq = new T.Group(); bq.position.set(0, .22, frontZ(.3) + .17); trunk.add(bq);
      const R = rng(12); for (let i = 0; i < 14; i++) blob(bq, std(['#ffffff', '#f3d9de', '#f7efe6'][i % 3], .6), (R() - .5) * .14, (R() - .3) * .1, (R() - .5) * .1, .035, .035, .035);
      for (let i = 0; i < 5; i++) blob(bq, std('#5f7a46', .7), (R() - .5) * .18, -.04, (R() - .5) * .12, .03, .015, .05);
    }
    if (o.outfit === 'chavez') {
      // open denim jacket over the striped tee: collar, pocket flaps, pins; the star patch on the back
      const jk = new T.Mesh(new T.LatheGeometry(torsoProfile(.214).map(v => new T.Vector2(v.x * 1.07, v.y)), 24, .42, tau - .84), M.denim); jk.scale.z = .74; jk.castShadow = true; trunk.add(jk);
      const hem = new T.Mesh(new T.LatheGeometry([new T.Vector2(.172, .02), new T.Vector2(.172, -.04)], 24, .42, tau - .84), M.denimLt); hem.scale.z = .74; trunk.add(hem);
      const col = new T.Mesh(new T.TorusGeometry(.085, .025, 6, 16, Math.PI * 1.4), M.denim); col.rotation.set(Math.PI / 2, 0, Math.PI * .8); col.position.y = .62; trunk.add(col);
      for (const s of [-1, 1]) bx(trunk, M.denimLt, s * .1, .45, frontZ(.45) + .022, .07, .045, .008);
      [['#e8c13a', .11, .37], ['#d23a5a', .09, .3], ['#3a8ad2', -.1, .38], ['#f2f2f2', -.12, .31], ['#5fbf6a', .12, .25]].forEach(([c, px, py]) => { const p = new T.Mesh(new T.CylinderGeometry(.013, .013, .006, 10), std(c, .4, .3)); p.rotation.x = Math.PI / 2; p.position.set(px, py, frontZ(py) + .03); trunk.add(p); });
      const patch = new T.Group(); patch.position.set(0, .42, -frontZ(.42) * 1.07 - .018); patch.rotation.y = Math.PI; trunk.add(patch);
      const disc = new T.Mesh(new T.CircleGeometry(.085, 24), std('#1f3f86', .7)); patch.add(disc);
      const ring = new T.Mesh(new T.RingGeometry(.072, .085, 24), std('#c8302b', .7)); ring.position.z = .001; patch.add(ring);
      const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .026 : .062; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const star = new T.Mesh(new T.ShapeGeometry(st), std('#f4f1ea', .6)); star.position.z = .002; patch.add(star);
    }
    // pose
    const set = (a, b, c, d) => { [0, 1].forEach(i => { hips[i].rotation.x = a[i]; knees[i].rotation.x = b[i]; sh[i].rotation.x = c[i]; el[i].rotation.x = d[i]; }); };
    if (pose === 'watch' || pose === 'stand') { set([0, 0], [0, 0], [.08, -.05], [-.25, -.15]); sh[0].rotation.z = -.08; sh[1].rotation.z = .08; }
    if (pose === 'hold') { set([0, 0], [0, 0], [-.45, -.45], [-1.15, -1.15]); sh[0].rotation.z = .25; sh[1].rotation.z = -.25; }
    if (pose === 'fall') { set([-.7, .15], [1.1, .4], [-.4, -.2], [-.5, -.6]); sh[0].rotation.z = -1.9; sh[1].rotation.z = 1.9; trunk.rotation.x = .15; }
    if (pose === 'crouch') { set([-1.6, -1.25], [2.2, 1.9], [-.9, -.7], [-1.1, -1.3]); trunk.rotation.x = .45; head.rotation.x = -.4; }
    if (pose === 'run') {
      trunk.rotation.x = .28; head.rotation.x = -.25;
      const ph = o.phase || 0;
      S.up(t => { const w = Math.sin(t * 8 + ph), l = Math.max(0, Math.cos(t * 8 + ph)), r = Math.max(0, -Math.cos(t * 8 + ph));
        hips[0].rotation.x = -.75 * w; hips[1].rotation.x = .75 * w; knees[0].rotation.x = .25 + 1.2 * r; knees[1].rotation.x = .25 + 1.2 * l;
        sh[0].rotation.x = .8 * w; sh[1].rotation.x = -.8 * w; el[0].rotation.x = el[1].rotation.x = -1.3; pelvis.position.y = hip + .04 * Math.abs(Math.cos(t * 8 + ph)); });
    }
    g.traverse(k => { if (k.isMesh) k.receiveShadow = true; });
    return g;
  }

  // The bus: an MTA 40 ft low-floor bus in today's white, blue-band livery, built as two lengthwise halves so
  // the spell can saw it through the middle. Nose at -x.
  function busHalf(side) {
    const g = new T.Group(), L = 12.2, Hb = 3.0, Wd = 2.59, w = Wd / 2;
    const sideT = canvasTex(1024, 256, cx => {
      cx.fillStyle = '#f2f3f1'; cx.fillRect(0, 0, 1024, 256);
      cx.fillStyle = '#163f8c'; cx.fillRect(0, 196, 1024, 40); cx.fillStyle = '#2f8fd8'; cx.fillRect(0, 186, 1024, 8);
      cx.fillStyle = '#16191c'; cx.fillRect(10, 52, 1004, 96);
      for (let x = 10; x < 1014; x += 112) { cx.fillStyle = '#e9ebea'; cx.fillRect(x, 52, 6, 96); }
      cx.fillStyle = 'rgba(150,180,205,.25)'; cx.fillRect(10, 52, 1004, 30);
      cx.fillStyle = '#1b1f22'; cx.fillRect(side > 0 ? 40 : 860, 52, 70, 184); cx.fillRect(side > 0 ? 470 : 470, 52, 76, 184);   // doors
      cx.fillStyle = '#9aa0a3'; cx.fillRect(0, 236, 1024, 20);
    });
    if (side < 0) { sideT.wrapS = T.RepeatWrapping; sideT.repeat.x = -1; }
    const cutT = canvasTex(1024, 256, cx => {
      cx.fillStyle = '#3a3e42'; cx.fillRect(0, 0, 1024, 256);
      cx.fillStyle = '#6d7276'; cx.fillRect(0, 200, 1024, 56);
      for (let x = 30; x < 1000; x += 70) { cx.fillStyle = '#1f4a8a'; cx.fillRect(x, 120, 46, 80); cx.fillRect(x - 4, 150, 54, 16); }
      cx.fillStyle = '#c9a428'; for (let x = 10; x < 1014; x += 112) cx.fillRect(x, 20, 6, 180);
      cx.fillStyle = '#b8bcc0'; cx.fillRect(0, 0, 1024, 14); cx.fillStyle = '#d6d9d6'; cx.fillRect(0, 14, 1024, 4);
      const R = rng(side + 3); cx.strokeStyle = '#ffb648'; cx.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = R() * 1024, y = R() * 256; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 6, y + 10); cx.stroke(); }
    });
    const frontT = canvasTex(256, 256, cx => {
      cx.fillStyle = '#f2f3f1'; cx.fillRect(0, 0, 256, 256);
      cx.fillStyle = '#121518'; cx.fillRect(14, 30, 228, 120);
      cx.fillStyle = '#ff9b1f'; cx.font = '700 22px Arial'; cx.textAlign = 'center'; cx.fillText('NOT IN SERVICE', 128, 22);
      cx.fillStyle = '#163f8c'; cx.fillRect(0, 196, 256, 40); cx.fillStyle = '#fff6d8'; cx.fillRect(18, 170, 40, 16); cx.fillRect(198, 170, 40, 16);
    });
    frontT.wrapS = T.RepeatWrapping; frontT.repeat.x = .5; frontT.offset.x = side > 0 ? .5 : 0;
    const white = std('#f2f3f1', .45, .1), cut = std('#ffffff', .8, .2, { map: cutT }), sideM = std('#ffffff', .4, .1, { map: sideT }), front = std('#ffffff', .4, .1, { map: frontT });
    const mats = [front, front, white, std('#2a2c2e', .8), side > 0 ? sideM : cut, side > 0 ? cut : sideM];
    // BoxGeometry faces: +x, -x, +y, -y, +z, -z. Nose (-x) and tail (+x) share the front art.
    const body = new T.Mesh(new T.BoxGeometry(L, Hb - .45, w), mats); body.position.set(0, .45 + (Hb - .45) / 2, side * w / 2); g.add(body);
    const roofBox = new T.Mesh(new T.BoxGeometry(L - 4, .3, w * .8), white); roofBox.position.set(.8, Hb + .15, side * w * .45); g.add(roofBox);
    const tyre = std('#141414', .9), hub = std('#b5b8bb', .4, .6);
    for (const x of [-3.6, 2.4]) { const t = new T.Mesh(new T.CylinderGeometry(.5, .5, .3, 16), tyre); t.rotation.x = Math.PI / 2; t.position.set(x, .5, side * (w - .2)); g.add(t); const h = new T.Mesh(new T.CylinderGeometry(.24, .24, .32, 12), hub); h.rotation.x = Math.PI / 2; h.position.copy(t.position); g.add(h); }
    g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    return g;
  }

  // ------------------------------------------------------------------ a street-lamp pole (the spear)
  function lampPole() {
    const g = new T.Group(), grey = std('#7b8084', .45, .55), dark = std('#3d4144', .5, .5);
    const pole = new T.Mesh(new T.CylinderGeometry(.085, .15, 8.6, 8), grey); pole.position.y = 4.3; g.add(pole);
    const collar = new T.Mesh(new T.CylinderGeometry(.2, .22, .5, 8), dark); collar.position.y = .6; g.add(collar);
    const arm = new T.Mesh(new T.CylinderGeometry(.06, .07, 2.4, 8), grey); arm.position.set(0, 8.75, 1.1); arm.rotation.x = 1.25; g.add(arm);
    const head = new T.Mesh(new T.SphereGeometry(1, 14, 8), dark); head.scale.set(.32, .16, .7); head.position.set(0, 9.05, 2.25); g.add(head);
    const lens = new T.Mesh(new T.CircleGeometry(.24, 12), emis('#fff3d0', .6)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 8.88, 2.25); g.add(lens);
    // the torn base: jagged steel
    for (let i = 0; i < 6; i++) { const c = new T.Mesh(new T.ConeGeometry(.05, .35, 4), grey); const a = i / 6 * tau; c.position.set(Math.cos(a) * .1, -.1, Math.sin(a) * .1); c.rotation.set(Math.PI + Math.sin(a) * .4, 0, Math.cos(a) * .4); g.add(c); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // ------------------------------------------------------------------ figures
  const has = k => window.CH && CH.kinds.includes(k);
  function fig(S, parent, kind, x, y, z, o = {}) {
    if (!window.CH) return null;
    const P = { add: g => parent.add(g), up: f => S.up(f), label: () => {} };
    try { return CH.figure(P, has(kind) ? kind : 'civilian', x, z, { y, ...o }); } catch (e) { console.warn('figure', kind, e); return null; }
  }
  function repaint(f, swap) {
    f?.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return; const k = '#' + o.material.color.getHexString(); if (swap[k]) o.material = swap[k]; });
    return f;
  }
  // ------------------------------------------------------------------ Gargantos
  // The film's creature (Luma Pictures, after Shuma-Gorath): a single huge green eye in a head of mottled
  // olive hide with a pale underside, nostrils and extra membranes round the eye, a toothed mouth below it,
  // eight long arms with hooked suckers. Head about 8 m across; arms about 20 m.
  function skinTex() {
    const map = canvasTex(1024, 512, g => {
      const R = rng(66); g.fillStyle = '#b8b8b0'; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 900; i++) { const x = R() * 1024, y = R() * 512, r = 6 + R() * 28, q = g.createRadialGradient(x, y, 0, x, y, r); const d = R() < .6; q.addColorStop(0, d ? 'rgba(40,46,30,.55)' : 'rgba(235,235,200,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 14000; i++) { const v = R() < .5 ? 60 : 230; g.fillStyle = `rgba(${v},${v},${v - 20},${.1 + R() * .15})`; g.beginPath(); g.arc(R() * 1024, R() * 512, .8 + R() * 2.2, 0, tau); g.fill(); }
      // carved runes along the crown
      g.strokeStyle = 'rgba(30,28,18,.55)'; g.lineWidth = 3;
      for (let i = 0; i < 26; i++) { const x = 20 + i * 39, y = 120 + Math.sin(i) * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y - 16); g.lineTo(x + 20, y); g.moveTo(x + 10, y - 16); g.lineTo(x + 10, y + 14); if (i % 3 === 0) { g.moveTo(x, y + 8); g.arc(x + 10, y + 8, 10, Math.PI, 0); } g.stroke(); }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const bump = canvasTex(512, 256, g => { const R = rng(9); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 9000; i++) { const v = R() < .5 ? 40 : 220; g.fillStyle = `rgba(${v},${v},${v},${.2 + R() * .3})`; g.beginPath(); g.arc(R() * 512, R() * 256, .6 + R() * 2.6, 0, tau); g.fill(); } }, false);
    bump.wrapS = bump.wrapT = T.RepeatWrapping;
    return { map, bump };
  }
  function eyeTex() {
    return canvasTex(1024, 512, g => {
      const R = rng(4); g.fillStyle = '#e9dfc4'; g.fillRect(0, 0, 1024, 512);
      const q0 = g.createRadialGradient(256, 256, 120, 256, 256, 520); q0.addColorStop(0, 'rgba(0,0,0,0)'); q0.addColorStop(1, 'rgba(150,70,60,.55)'); g.fillStyle = q0; g.fillRect(0, 0, 1024, 512);
      g.strokeStyle = 'rgba(160,30,30,.55)';
      for (let i = 0; i < 60; i++) { let x = R() * 1024, y = R() * 512; g.lineWidth = .6 + R() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (256 - x) * .05 + (R() - .5) * 30; y += (256 - y) * .05 + (R() - .5) * 30; g.lineTo(x, y); } g.stroke(); }
      // iris centred at u = .25 (+z on the sphere): green with an amber collar, dark limbal ring, round pupil
      const cx = 256, cy = 256, r = 92;
      const q = g.createRadialGradient(cx, cy, 10, cx, cy, r); q.addColorStop(0, '#6b4a1c'); q.addColorStop(.32, '#9a7a2c'); q.addColorStop(.5, '#6f8a3a'); q.addColorStop(.85, '#4b6b33'); q.addColorStop(1, '#1d2a17');
      g.fillStyle = q; g.beginPath(); g.ellipse(cx, cy, r, r, 0, 0, tau); g.fill();
      for (let i = 0; i < 260; i++) { const a = R() * tau, r0 = 26 + R() * 20, r1 = r * (.7 + R() * .3); g.strokeStyle = `rgba(${R() < .5 ? '220,200,120' : '20,40,15'},${.15 + R() * .25})`; g.lineWidth = .8 + R(); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
      g.fillStyle = '#060606'; g.beginPath(); g.arc(cx, cy, 30, 0, tau); g.fill();
    });
  }
  // A tube whose spine is rewritten every frame (parallel-transport frames, fixed index buffer).
  function liveTube(N, M, mat, colTop, colUnder, vRep = 6) {
    const pos = new Float32Array(N * (M + 1) * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), uv = new Float32Array(N * (M + 1) * 2), idx = [];
    const cT = C(colTop), cU = C(colUnder);
    for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) {
      const k = i * (M + 1) + j, th = j / M * tau, u = ss(.15, .85, Math.cos(th)), c = cT.clone().lerp(cU, u);
      col.set([c.r, c.g, c.b], k * 3); uv.set([j / M, i / (N - 1) * vRep], k * 2);
      if (i < N - 1 && j < M) { const a = k, b = k + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    const Tn = V(0, 0, 0), Nn = V(0, -1, 0), Bn = V(), d = V(), p = V();
    const frames = [];
    for (let i = 0; i < N; i++) frames.push({ p: V(), n: V(), b: V(), t: V(), r: 0 });
    function update(pts, radius, N0) {
      Nn.copy(N0 || V(0, -1, 0));
      for (let i = 0; i < N; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
        Tn.subVectors(b, a); if (Tn.lengthSq() < 1e-8) Tn.set(0, 1, 0); Tn.normalize();
        Nn.addScaledVector(Tn, -Nn.dot(Tn)); if (Nn.lengthSq() < 1e-6) Nn.set(Tn.y, -Tn.x, 0); Nn.normalize();
        Bn.crossVectors(Tn, Nn);
        const r = radius(i / (N - 1)), F = frames[i]; F.p.copy(pts[i]); F.n.copy(Nn); F.b.copy(Bn); F.t.copy(Tn); F.r = r;
        for (let j = 0; j <= M; j++) {
          const th = j / M * tau, c = Math.cos(th), s = Math.sin(th);
          d.set(Nn.x * c + Bn.x * s, Nn.y * c + Bn.y * s, Nn.z * c + Bn.z * s);
          const rr = r * (1 - .14 * Math.max(0, c));
          p.copy(pts[i]).addScaledVector(d, rr);
          const k = (i * (M + 1) + j) * 3; pos[k] = p.x; pos[k + 1] = p.y; pos[k + 2] = p.z; nor[k] = d.x; nor[k + 1] = d.y; nor[k + 2] = d.z;
        }
      }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    }
    return { mesh, update, frames };
  }

  // 3D value noise for the hide
  const hash3 = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
  function vnoise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    let r = 0;
    for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
    return r;
  }
  const fbm = (x, y, z) => vnoise(x, y, z) * .55 + vnoise(x * 2.1, y * 2.1, z * 2.1) * .28 + vnoise(x * 4.3, y * 4.3, z * 4.3) * .17;
  const EYE_C = [0, .4, 1.7], EYE_R = 3.0;

  function buildGargantos(S, parent) {
    const { map, bump } = skinTex();
    const skin = new T.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, map, bumpMap: bump, bumpScale: 1.4, roughness: .5, metalness: 0, clearcoat: .5, clearcoatRoughness: .35, transparent: true });
    map.repeat.set(3, 2);
    const body = new T.Group(); body.name = 'Gargantos'; parent.add(body);
    const top = C('#56653a'), under = C('#cbbd92'), dark = C('#2f3a22');
    // the head is a cowl behind and round the eye: lumpy, ridged, warty
    const hg = new T.SphereGeometry(1, 110, 80), hp = hg.attributes.position, hc = [];
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
      let r = 1 + (fbm(x * 2.6 + 3, y * 2.6, z * 2.6) - .5) * .26 + Math.pow(vnoise(x * 9, y * 9, z * 9), 3) * .1;
      const ridge = Math.exp(-Math.pow(x / .16, 2)) * ss(-.2, .5, y) * ss(.6, -.4, z) * .1;      // a ridge down the crown
      r += ridge;
      let px = x * 3.9 * r, py = y * 4.0 * r, pz = z * 3.5 * r;
      if (y > .1 && z < .2) { const k = (y - .1) * (.2 - z); py += 1.1 * k; pz -= .9 * k; }         // crown swells up and back
      hp.setXYZ(i, px, py + .9, pz - 1.4);
      const n = fbm(x * 5, y * 5 + 7, z * 5);
      const c = top.clone().lerp(under, ss(-.05, -.7, y)).lerp(dark, ss(.55, .75, n) * .6).multiplyScalar(.85 + n * .3); hc.push(c.r, c.g, c.b);
    }
    hg.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); hg.computeVertexNormals();
    const head = new T.Mesh(hg, skin); head.castShadow = head.receiveShadow = true; body.add(head);
    // warts and lumps over the hide
    { const n = 700, wg = new T.SphereGeometry(1, 8, 6), wm = new T.InstancedMesh(wg, skin, n), M4 = new T.Matrix4(), q = new T.Quaternion(), R = rng(31), col = [];
      for (let i = 0; i < n; i++) {
        const k = (R() * hp.count) | 0, v = V(hp.getX(k), hp.getY(k), hp.getZ(k)), nr = V(hg.attributes.normal.getX(k), hg.attributes.normal.getY(k), hg.attributes.normal.getZ(k));
        if (v.z > 1.2 && Math.hypot(v.x - EYE_C[0], v.y - EYE_C[1]) < EYE_R + .3) { i--; continue; }
        const s = .08 + Math.pow(R(), 2.5) * .45; q.setFromUnitVectors(V(0, 1, 0), nr);
        M4.compose(v.addScaledVector(nr, s * .2), q, V(s, s * .55, s)); wm.setMatrixAt(i, M4);
        wm.setColorAt(i, (v.y < -.5 ? under : top).clone().multiplyScalar(.75 + R() * .35));
      }
      wm.castShadow = true; body.add(wm); }
    // the eye: about 6 m across, the face of the thing
    const eyeG = new T.Group(); eyeG.position.set(...EYE_C); body.add(eyeG);
    const eyeM = new T.MeshPhysicalMaterial({ map: eyeTex(), roughness: .1, clearcoat: 1, clearcoatRoughness: .04, transparent: true });
    const eye = new T.Mesh(new T.SphereGeometry(EYE_R, 64, 40), eyeM); eye.castShadow = true; eyeG.add(eye);
    const lidU = new T.Mesh(new T.SphereGeometry(EYE_R + .14, 48, 16, 0, tau, 0, Math.PI / 2), skin), lidL = new T.Mesh(new T.SphereGeometry(EYE_R + .14, 48, 16, 0, tau, Math.PI / 2, Math.PI / 2), skin);
    [lidU, lidL].forEach(l => { const p = l.geometry.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const f = 1 + (vnoise(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2) - .5) * .06; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); c.push(.4, .45, .28); } l.geometry.computeVertexNormals(); l.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3)); l.castShadow = true; });
    const lids = new T.Group(); lids.position.copy(eyeG.position); lids.add(lidU, lidL); body.add(lids);
    // the socket rim: thick folded flesh round the eye, and a wet pink inner membrane
    const rimG = new T.TorusGeometry(EYE_R + .1, .62, 18, 96), rp = rimG.attributes.position, rc = [];
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), a = Math.atan2(y, x), f = 1 + (fbm(x * .8, y * .8, z * 2) - .5) * .5 + Math.sin(a * 14) * .04; const R0 = EYE_R + .1, cx = Math.cos(a) * R0, cy = Math.sin(a) * R0; rp.setXYZ(i, cx + (x - cx) * f, cy + (y - cy) * f, z * f); const c = top.clone().lerp(dark, .3); rc.push(c.r, c.g, c.b); }
    rimG.computeVertexNormals(); rimG.setAttribute('color', new T.Float32BufferAttribute(rc, 3));
    const rim = new T.Mesh(rimG, skin); rim.position.set(EYE_C[0], EYE_C[1], EYE_C[2] + .9); rim.scale.set(1, 1, .7); rim.castShadow = true; body.add(rim);
    const memM = new T.MeshPhysicalMaterial({ color: '#9a6a5a', roughness: .25, clearcoat: .9, transparent: true });
    const mem = new T.Mesh(new T.TorusGeometry(EYE_R - .05, .16, 10, 72), memM); mem.position.set(EYE_C[0], EYE_C[1], EYE_C[2] + 1.55); mem.scale.set(1, 1, .5); body.add(mem);
    // nostril slits under the eye
    for (const s of [-1, 1]) { const n = new T.Mesh(new T.SphereGeometry(.3, 12, 8), std('#161610', .5)); n.scale.set(.45, 1, .3); n.position.set(s * .9, -2.15, 2.95); n.rotation.z = s * .6; body.add(n); }
    // the beak: hooked horny jaws in a ring of fleshy lips, teeth inside
    const mouth = new T.Group(); mouth.position.set(0, -3.0, 2.1); mouth.rotation.x = .55; body.add(mouth);
    const lipG = new T.TorusGeometry(1.15, .45, 14, 48), lp = lipG.attributes.position, lc = [];
    for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), y = lp.getY(i), a = Math.atan2(y, x), f = 1 + Math.sin(a * 11) * .12; lp.setXYZ(i, x * f, y * f, lp.getZ(i)); const c = under.clone().lerp(C('#9a6552'), .4); lc.push(c.r, c.g, c.b); }
    lipG.computeVertexNormals(); lipG.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
    const lips = new T.Mesh(lipG, skin); lips.rotation.x = Math.PI / 2; lips.scale.set(1.15, 1, .8); mouth.add(lips);
    const gullet = new T.Mesh(new T.CircleGeometry(1.05, 32), std('#2a0a0c', .6)); gullet.rotation.x = Math.PI / 2; gullet.position.y = .15; mouth.add(gullet);
    const beakM = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .25, clearcoat: .9, transparent: true });
    function jaw(len, rad, hook) {
      const gg = new T.ConeGeometry(rad, len, 24, 12, false, 0, Math.PI * 1.15), p = gg.attributes.position, c = [];
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = (len / 2 - y) / len; z += u * u * hook; x *= 1.25; p.setXYZ(i, x, y, z); const k = ss(.2, 1, u); const cc = C('#b98a3e').lerp(C('#1b1610'), k); c.push(cc.r, cc.g, cc.b); }
      gg.translate(0, -len / 2, 0); gg.computeVertexNormals(); gg.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return gg;
    }
    const jawU = new T.Group(), jawL = new T.Group(); mouth.add(jawU, jawL);
    const up1 = new T.Mesh(jaw(1.7, .78, .75), beakM); up1.rotation.set(Math.PI, 0, 0); up1.position.set(0, .2, -.15); jawU.add(up1);
    const lo1 = new T.Mesh(jaw(1.25, .62, -.5), beakM); lo1.rotation.set(0, Math.PI, 0); lo1.position.set(0, -.05, .1); jawL.add(lo1);
    up1.castShadow = lo1.castShadow = true;
    const toothM = std('#e8dfc6', .35);
    for (let i = 0; i < 22; i++) { const a = i / 22 * tau, t1 = new T.Mesh(new T.ConeGeometry(.08, .38, 6), toothM); t1.position.set(Math.cos(a) * .95, .12, Math.sin(a) * .95); t1.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); mouth.add(t1); }
    // eight arms round the mouth on the underside
    const arms = [];
    for (let i = 0; i < 8; i++) { const t = liveTube(64, 16, skin, '#56653a', '#d3c6a0', 7); body.parent.add(t.mesh); arms.push(t); }
    const suckM = new T.MeshStandardMaterial({ color: '#d9c9a6', roughness: .5, transparent: true });
    const suckG = new T.CylinderGeometry(1, .8, 1, 12, 1, true); suckG.translate(0, .5, 0);
    const suckers = new T.InstancedMesh(suckG, suckM, 8 * 60); suckers.castShadow = true; suckers.frustumCulled = false; body.parent.add(suckers);
    const hookM = new T.MeshStandardMaterial({ color: '#2a2418', roughness: .4, transparent: true }), hooks = new T.InstancedMesh(new T.ConeGeometry(.3, 1, 5), hookM, 8 * 60); hooks.frustumCulled = false; body.parent.add(hooks);
    const mats = new Set([suckM, hookM]); body.traverse(o => { if (o.isMesh) { o.material.transparent = true; mats.add(o.material); } });
    return { body, head, eyeG, eye, lids, lidU, lidL, mouth, jawU, jawL, arms, suckers, hooks, mats: [...mats], skin };
  }

  // ------------------------------------------------------------------ BUILD
  // Spring Street at the frozen moment (street frame: x east, z south, metres): passers-by getting clear, and the
  // ordinary furniture and litter of a SoHo block. Nothing here is from the film.
  function stillSpring(S, root, B, toW) {
    const into = { add: o => root.add(o), up: f => S.up(f), scene: S.scene }, k = STK.kit(into, { seed: 2022 }), R = k.R, rn = k.rnd;
    const eye = [-18.6, 3.5], keep = [[-11, .6], [-15.5, -2.2], [-14.6, 1.9]];
    const free = (x, z) => { const w = toW(x, z); if (B.ix && B.ix.inside(w[0], w[1], .5)) return false; if (Math.hypot(x - eye[0], z - eye[1]) < 4.5) return false;
      for (const [hx, hz] of keep) { if (Math.hypot(x - hx, z - hz) < 1.6) return false; }
      const dx = x - eye[0], dz = z - eye[1], ux = 14, uz = -4.1, tt = (dx * ux + dz * uz) / (ux * ux + uz * uz); return !(tt > 0 && tt < 1 && Math.hypot(dx - ux * tt, dz - uz * tt) < 1.3 && x < -4); };
    let n = 0;
    for (let i = 0; i < 160 && n < 26; i++) {
      const sideS = i % 2, x = rn(-34, 2), z = sideS ? rn(4.4, 6.6) : rn(-6.6, -4.4);
      const onRoad = i % 5 === 0, zz = onRoad ? rn(-3.4, 3.6) : z;
      if (!free(x, zz)) continue;
      const back = R() < .22;
      k.person(x, zz, back ? Math.PI / 2 + rn(-.4, .4) : -Math.PI / 2 + rn(-.4, .4), { into, pose: back ? (R() < .5 ? 'crouch' : 'watch') : 'run' }); n++;
    }
    // kerbs
    for (const [s, zk] of [[-1, -4.1], [1, 4.1]]) {
      k.hydrant(-14 + s * 3, zk - s * .1); k.bin(-13.5 + s * 2, zk + s * .5); k.bin(-28 - s * 2, zk + s * .5); k.signpost(-12.5 + s * 1.5, zk + s * .3, s > 0 ? 0 : Math.PI, '#1f6a3a', 2.8);
      for (const x of [-31, -26, -9, -4]) k.meter(x + s, zk + s * .35);
      k.bikeRack(-24 + s * 2, zk + s * 1.6, Math.PI / 2, 3); k.bike(-24 + s * 2, zk + s * 1.9, Math.PI / 2 + .1, s > 0 ? '#2f5d8a' : '#8a2a2a'); k.planter(-7 + s * 2, zk + s * 1.8, 1); k.planter(-30 + s, zk + s * 1.8, 1);
    }
    k.cafe(-11.5, 5.9, 0, 1); k.cafe(-9.6, 6.3, .8, 0); k.cafe(-13.2, 6.2, 2, 1); k.sandwich(-8.2, 5.4, 1.2); k.newsbox(-12, -4.5, Math.PI, '#b3261e'); k.newsbox(-11.2, -4.5, Math.PI, '#24427c');
    k.bags(-26.5, -4.7, 5); k.crate(-27.5, -5.9, .3, .5); k.crate(-27.2, -5.9, .9, .45, '#7a5a3a', .5);
    // cars left at the kerb and in the road, a cab slewed across the lane
    k.car(-25.5, -2.6, Math.PI / 2 + .1, { type: 'taxi' }); k.car(-32, 2.4, Math.PI / 2 - .05, { type: 'suv', col: '#1d1f23' }); k.car(-27, 3.1, Math.PI / 2 + .3, { type: 'sedan', col: '#c9ccd1' });
    k.car(-6.5, -2.9, Math.PI / 2 - .6, { type: 'sedan', col: '#6b0f14', wreck: .5 }); k.car(-2.5, 3.2, -Math.PI / 2 + .3, { type: 'van', col: '#e8e6e0', wreck: .35 });
    // the road: cobble patches, cracks toward the creature, broken glass and cast-iron fragments, paper
    k.manhole(-14, .2, 1); k.manhole(-23, -1.2); k.grate(-17, -3.9, Math.PI / 2);
    k.crack(-9, .6, 8, Math.PI / 2 + .2); k.crack(-8, -1.6, 6, Math.PI / 2 - .3); k.crack(-12, 2.2, 5, Math.PI / 2 + .5); k.crack(-4, .5, 7, Math.PI / 2);
    k.rubble(-5.5, .8, 3.2, 40, ['#5b5852', '#6f6b66', '#3a3a3c', '#8a8680'], { big: 1, heap: .35 }); k.rubble(-9.5, -3, 1.8, 18, ['#b9b4a8', '#8a8680', '#6f6b66'], { big: .7 }); k.rubble(-13, 3.4, 1.4, 12, ['#b9b4a8', '#8a8680'], { big: .6, dust: false });
    k.shards(-10, 0, 5, 90); k.shards(-15, -1, 3, 40); k.shards(-7, 3.6, 2.5, 40); k.shards(-12.5, -3.8, 2, 30);
    k.papers(-16, 0, 6, 30); k.papers(-26, 1, 6, 20); k.leaves(-18, 0, 8, 60, ['#4a6a3a', '#6a7a3a', '#7a6a3a']);
    k.small(); for (let i = 0; i < 60; i++) { const x = rn(-22, 0), z = rn(-5, 5); if (Math.hypot(x - eye[0], z - eye[1]) > 4) k.add('paint', 'quad', k.pick(['#e8e4d8', '#d9d4c6', '#f2efe6']), x, .4 + R() * R() * 9, z, rn(.2, .3), 1, rn(.26, .4), rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); } k.big();
    k.dust(-6, .5, 5, 8, { y: .6, h: 2.2, size: 3.6, shade: .72, alpha: .14 });
    k.finish('gargantos still', root);
    STK.hold(S);
  }
  SC.gargantos.build = async function (S, D) {
    const cG = Math.cos(SG), sG = Math.sin(SG);
    const toW = (x, z) => [x * cG + z * sG, -x * sG + z * cG];
    const toL = (x, z) => [x * cG - z * sG, x * sG + z * cG];
    const cutW = (x, z, r) => { const p = toW(x, z); return [p[0], p[1], r]; };
    S.streetCut = [cutW(16, .5, 13), cutW(-30, .5, 7), cutW(-10, 0, 6), cutW(-3, -3.7, 3), cutW(-9.5, 6, 5.5), cutW(-1.5, 2.5, 4)];
    S.season = 'summer';
    const hero = (x, z, h, y) => { const l = toL(x, z); return y > 0 && y < 1912 && Math.abs(l[0]) < 160 && Math.abs(l[1]) < 120; };
    await SC._h.pause();
    // the loft buildings (before 1912) within the view take the cast-iron front
    const heroK = new Set(), key = (x, z) => x.toFixed(2) + ',' + z.toFixed(2);
    D.b.forEach(b => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); x /= r.length; z /= r.length; if (hero(x, z, 0, b[1])) heroK.add(key(x, z)); });
    const B = await SC._h.baseA(S, D, 'sohoDay', { time: 'day', weather: 'clear', shadow: 220, at: [0, 0, 0], lit: .08, split: (x, z) => heroK.has(key(x, z)) });
    const iron = castIron();
    await SC._h.pause();
    // only the old loft buildings take the cast-iron front
    B.parts[0].group.traverse(o => { if (o.isMesh && o.name === 'Building walls') { o.material = iron; o.castShadow = o.receiveShadow = true; } });
    [...B.parts[0].group.children].forEach(o => { if (!/Building (walls|roofs)/.test(o.name)) B.parts[0].group.remove(o); });

    const root = new T.Group(); root.rotation.y = SG; root.name = 'Spring Street'; S.add(root);
    const W = (x, y, z) => { const p = toW(x, z); return [p[0], y, p[1]]; };
    const R = rng(2022);
    const A = workshop(root);
    const paint = std('#ffffff', .4, .2), glass = std('#ffffff', .1, .7), tyre = std('#ffffff', .9), lampM = emis('#ffffff', 1.2), redM = emis('#ffffff', .8), ironK = std('#ffffff', .55, .35), stone = std('#ffffff', .85);

    await SC._h.pause();
    // ---------------- the block faces between Greene and Mercer (measured lots)
    const north = [[-30.2, -21.9, 29.2], [-21.9, -14.4, 29.7], [-14.4, -2.7, 25.0], [-2.7, 9.0, 26.9], [8.9, 31.6, 30.5]];
    const south = [[-29.7, -12.9, 29.0], [-12.9, -6.1, 7.7], [-6.1, .8, 28.4], [.7, 9.5, 28.1], [9.4, 31.5, 30.2]];
    const kinds = ['shop', 'gallery', 'shop', 'cafe', 'shop'];
    const shopMats = [0, 1, 2, 3, 4, 5].map(i => std('#ffffff', .25, .1, { map: shopTex(10 + i, kinds[i % 5]) }));
    const face = (x0, x1, h, zf, dir, i) => {
      const w = x1 - x0, mid = (x0 + x1) / 2;
      const sf = new T.Mesh(new T.PlaneGeometry(w - .2, 4.4), shopMats[i % shopMats.length]); sf.position.set(mid, 2.2, zf + dir * .04); sf.rotation.y = dir > 0 ? 0 : Math.PI; sf.receiveShadow = true; root.add(sf);
      // iron columns on the shop front, the floor band, the cornice with brackets
      for (let x = x0 + .25; x <= x1 - .2; x += Math.max(2.2, (w - .5) / Math.round((w - .5) / 3))) { A.box(ironK, '#e1d9c9', x, 2.2, zf + dir * .14, .32, 4.4, .24); A.box(ironK, '#d5ccbb', x, 4.25, zf + dir * .2, .46, .3, .3); }
      A.box(ironK, '#d8d0c0', mid, 4.65, zf + dir * .22, w, .5, .42);
      if (h > 12) { A.box(ironK, '#cfc6b4', mid, h - .45, zf + dir * .45, w + .1, .9, .9); for (let x = x0 + .4; x < x1; x += 1.1) A.box(ironK, '#c3baa8', x, h - 1.15, zf + dir * .35, .22, .55, .6); A.box(ironK, '#bdb4a2', mid, h + .05, zf + dir * .55, w + .2, .14, 1.1); }
      // loading dock with vault-light sidewalk in front
      if (i % 2 === 0 && h > 12) { A.box(stone, '#8d8a84', mid, .45, zf + dir * .7, w - .6, .9, 1.4); A.box(ironK, '#3c3e40', mid, .91, zf + dir * 1.38, w - .6, .05, .08); }
    };
    north.forEach(([a, b, h], i) => face(a, b, h, NF, 1, i));
    south.forEach(([a, b, h], i) => face(a, b, h, SF, -1, i + 2));
    await SC._h.pause();
    // vault-light panels in the sidewalks (glass lenses in iron)
    const vaultT = canvasTex(256, 256, g => { g.fillStyle = '#4d4b47'; g.fillRect(0, 0, 256, 256); for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.fillStyle = '#9ab0b4'; g.beginPath(); g.arc(x, y, 5, 0, tau); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, tau); g.fill(); } });
    vaultT.wrapS = vaultT.wrapT = T.RepeatWrapping; vaultT.repeat.set(6, 1);
    const vaultM = std('#ffffff', .35, .4, { map: vaultT });
    for (const [x0, x1, zf, dir] of [[-29, -16, NF, 1], [10, 30, NF, 1], [-28, -14, SF, -1], [2, 9, SF, -1]]) { const v = new T.Mesh(new T.PlaneGeometry(x1 - x0, 1.2), vaultM); v.rotation.x = -Math.PI / 2; v.position.set((x0 + x1) / 2, .17, zf + dir * 2.1); v.receiveShadow = true; root.add(v); }
    await SC._h.pause();
    // fire escapes on the Spring Street fronts
    const fireEscape = (x0, x1, h, zf, dir) => {
      const w = Math.min(6, x1 - x0 - 2), mid = (x0 + x1) / 2;
      for (let y = 4.6 + 4.6; y < h - 1; y += 4.6) {
        A.box(ironK, '#17191b', mid, y, zf + dir * .55, w, .06, 1.0);
        A.box(ironK, '#17191b', mid, y + .95, zf + dir * 1.03, w, .04, .04); A.box(ironK, '#17191b', mid, y + .5, zf + dir * 1.03, w, .03, .03);
        for (let x = mid - w / 2; x <= mid + w / 2 + .01; x += .5) A.box(ironK, '#17191b', x, y + .48, zf + dir * 1.03, .025, .95, .025);
        const a = [mid - w / 2 + .5, y + .05, zf + dir * .6], b = [mid + w / 2 - 1.4, y + 4.55, zf + dir * .6];
        A.rod(ironK, '#17191b', a, b, .035); A.rod(ironK, '#17191b', [a[0], a[1], a[2] + dir * .45], [b[0], b[1], b[2] + dir * .45], .035);
        for (let k = 1; k < 12; k++) { const u = k / 12; A.box(ironK, '#17191b', lerp(a[0], b[0], u), lerp(a[1], b[1], u), zf + dir * .82, .18, .03, .45); }
      }
      A.box(ironK, '#17191b', mid + w / 2 - .5, 6.9, zf + dir * .9, .4, 4.2, .04);   // drop ladder
    };
    fireEscape(-21.9, -14.4, 29.7, NF, 1); fireEscape(-2.7, 9, 26.9, NF, 1); fireEscape(-29.7, -12.9, 29, SF, -1); fireEscape(.7, 9.5, 28.1, SF, -1);
    await SC._h.pause();
    // sidewalk shed (scaffold) on the Mercer end of the south side
    { const x0 = 12, x1 = 29, zf = SF, z1 = CS + .3; A.box(std('#ffffff', .8), '#2f5a3a', (x0 + x1) / 2, 3.25, (zf + z1) / 2, x1 - x0, .25, zf - z1); A.box(std('#ffffff', .8), '#2f5a3a', (x0 + x1) / 2, 3.65, z1 + .05, x1 - x0, .7, .06);
      for (let x = x0; x <= x1; x += 2.4) { A.box(ironK, '#3f6a48', x, 1.6, z1 + .1, .12, 3.2, .12); A.box(ironK, '#3f6a48', x, 1.6, zf - .3, .12, 3.2, .12); } }

    await SC._h.pause();
    // ---------------- the wedding reception: the roof court on the two-storey building, south side
    const TER = { x0: -12.7, x1: -6.3, y: 7.7, z0: SF + .2, z1: 20 };
    {
      const deck = new T.Mesh(new T.PlaneGeometry(TER.x1 - TER.x0, TER.z1 - TER.z0), std('#7a5a40', .7)); deck.rotation.x = -Math.PI / 2; deck.position.set((TER.x0 + TER.x1) / 2, TER.y + .06, (TER.z0 + TER.z1) / 2); deck.receiveShadow = true; root.add(deck);
      A.box(stone, '#d8d1c2', (TER.x0 + TER.x1) / 2, TER.y + .5, TER.z0 + .1, TER.x1 - TER.x0, 1.0, .25);                           // parapet
      A.box(ironK, '#1b1d1f', (TER.x0 + TER.x1) / 2, TER.y + 1.12, TER.z0 + .1, TER.x1 - TER.x0, .05, .06);
      for (let x = TER.x0 + .2; x < TER.x1; x += .4) A.box(ironK, '#1b1d1f', x, TER.y + 1.05, TER.z0 + .1, .03, .2, .03);
      for (let i = 0; i < 4; i++) { const tx = lerp(TER.x0 + 1.3, TER.x1 - 1.3, i % 2), tz = TER.z0 + 3 + Math.floor(i / 2) * 4; A.cyl(std('#ffffff', .7), '#f4f2ec', tx, TER.y + .8, tz, .75, .04); A.cyl(std('#ffffff', .7), '#f4f2ec', tx, TER.y + .42, tz, .76, .74); A.cyl(glass, '#e6eef2', tx, TER.y + .95, tz, .06, .25); A.oval(std('#ffffff', .6), ['#f0d9e0', '#ffffff', '#e9c7cf'][i % 3], tx, TER.y + 1.0, tz, .18, .14, .18); }
      // flower arch and string lights between the party walls
      for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; A.oval(std('#ffffff', .7), k % 2 ? '#f6f1ea' : '#e8b8c4', (TER.x0 + TER.x1) / 2 + Math.cos(a) * 1.6, TER.y + .1 + Math.sin(a) * 2.6, TER.z1 - 1.5, .32, .32, .32); }
      for (let z = TER.z0 + 1.5; z < TER.z1; z += 2.5) for (let k = 0; k <= 10; k++) { const u = k / 10; A.oval(emis('#ffe2a8', 1.6), '#ffe2a8', lerp(TER.x0, TER.x1, u), TER.y + 3.4 - Math.sin(u * Math.PI) * .5, z, .06, .06, .06); }
    }
    S.label('The wedding reception', ...W(-9.5, TER.y + 4.5, 12));

    await SC._h.pause();
    // ---------------- traffic: stopped, wrecked, parked
    const parked = [[-26, 'sedan', '#2d3a4f'], [-20.5, 'suv', '#c9c6bf'], [-2, 'sedan', '#1b1c1f'], [3.5, 'sedan', '#7d1f1f'], [33, 'suv', '#44515a']];
    const place = (k, x, y, z, ry, rx = 0, rz = 0) => { k.position.set(x, y, z); k.rotation.set(rx, ry, rz); root.add(k); return k; };
    parked.forEach(([x, kind, col]) => place(car(kind, col), x, 0, CS - 1.1, 0));
    place(car('van', '#f2b51d', { taxi: 1, crushed: 1 }), 6.5, 0, 2.0, .25);           // a cab the arms came down on
    place(car('suv', '#e9e7e2'), 22, CAR.suv.top[5][1] + .02, -1.6, .6, 0, Math.PI);  // upside down
    place(car('sedan', '#f2b51d', { taxi: 1 }), 29, 0, 1.5, -.12);
    place(car('van', '#f2b51d', { taxi: 1 }), -44, 0, 1.2, 0); place(car('sedan', '#3a3f46'), -50, 0, -1.3, .03);
    await SC._h.pause();
    // the car the invisible thing throws at the start
    const thrownCar = new T.Group(); root.add(thrownCar);
    { const k = car('sedan', '#8b8f94'); k.position.y = -.75; thrownCar.add(k); }

    await SC._h.pause();
    // ---------------- the bus (two halves)
    const busL = busHalf(-1), busR = busHalf(1); root.add(busL, busR);
    S.label('The bus', ...W(-30, 4.5, 0));

    await SC._h.pause();
    // ---------------- the lamp pole Strange tears out, and the stump it leaves
    const LP = [-3, CN + .45];
    const pole = lampPole(); root.add(pole);
    const stump = new T.Mesh(new T.CylinderGeometry(.16, .22, .5, 8), std('#585c60', .5, .5)); stump.position.set(LP[0], .25, LP[1]); root.add(stump);

    await SC._h.pause();
    // ---------------- Gargantos
    const G = buildGargantos(S, root);
    S.label('Gargantos', ...W(14, 20, .5));
    const BC = V(14, 9.5, .6);
    const pool = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshPhysicalMaterial({ color: '#4a5a1c', roughness: .1, clearcoat: 1, transparent: true, opacity: .85 })); pool.rotation.x = -Math.PI / 2; pool.position.set(16, .19, .8); pool.scale.set(.01, .01, 1); root.add(pool);
    await SC._h.pause();
    // arm bases on the underside ring, in body space (forward = +z)
    const ARM = [25, -25, 70, -70, 130, -130, 180, 100].map(d => d * Math.PI / 180);

    await SC._h.pause();
    // ---------------- cast
    const shown = (f, v) => { if (f) f.visible = v; };
    const tuxStand = person(S, root, -9.3, TER.y + .06, TER.z0 + .8, { outfit: 'tux', ry: Math.PI, pose: 'watch', skin: '#e0b494', hair: '#3a2c24' });
    const tuxJump = person(S, root, 0, 0, 0, { outfit: 'tux', pose: 'fall', skin: '#e0b494', hair: '#3a2c24' });
    const strFly = fig(S, root, 'strange', 0, 0, 0, { pose: 'fly' });
    const STR = V(-11, 0, .6);
    const strCast = fig(S, root, 'strange', STR.x, 0, STR.z, { pose: 'cast', ry: Math.PI / 2 });
    const wong = fig(S, root, 'wong', -15.5, 0, -2.2, { pose: 'cast', ry: Math.PI / 2 + .15 });
    const amRun = person(S, root, 0, 0, 1.8, { outfit: 'chavez', pose: 'run', ry: -Math.PI / 2, skin: '#b07a55', hair: '#1c1512' });
    const amHide = person(S, root, -14.6, 0, 1.9, { outfit: 'chavez', pose: 'crouch', ry: Math.PI / 2 - .3, skin: '#b07a55', hair: '#1c1512' });
    await SC._h.pause();
    // Christine and the wedding guests at the parapet
    person(S, root, -8.1, TER.y + .06, TER.z0 + .85, { outfit: 'gown', ry: Math.PI, pose: 'hold', skin: '#ecc4a6', hair: '#9b7448' });
    const guests = [];
    for (let i = 0; i < 11; i++) {
      const gx = lerp(TER.x0 + .5, TER.x1 - .5, (i % 6) / 5) + (R() - .5) * .3, gz = TER.z0 + .8 + Math.floor(i / 6) * 1.3 + R() * .4;
      if (Math.abs(gx + 9.3) < .5 && gz < TER.z0 + 1.4) continue;
      const f = fig(S, root, 'civilian', gx, TER.y + .06, gz, { outfit: i % 3 ? 'tailored' : 'mj', ry: Math.PI + (R() - .5) * .6, pose: i % 4 === 0 ? 'gesture' : 'watch' });
      if (f && i % 3 === 0) repaint(f, { '#282b39': std(['#7a2a3a', '#2a4a6a', '#c8a27a', '#1c4a3a'][i % 4], .6) });
      guests.push(f);
    }
    await SC._h.pause();
    // people running from it
    const runners = [];
    for (let i = 0; i < 16; i++) {
      const lane = [CN - 1.4, CS + 1.5, CN - .6, CS + .8, 1.0][i % 5], f = fig(S, root, 'civilian', 0, 0, lane, { outfit: ['casual', 'tailored', '', 'student', ''][i % 5], pose: 'run', ry: -Math.PI / 2, phase: R() * 6 });
      runners.push({ f, x0: 4 - R() * 10, v: 3.6 + R() * 1.6, ph: R() * 20, lane });
    }
    await SC._h.pause();
    // people who stopped to look, at Greene and Mercer
    for (let i = 0; i < 12; i++) {
      const west = i < 7, x = west ? -38 - R() * 6 : 44 + R() * 5, z = (R() - .5) * 12;
      fig(S, root, 'civilian', x, 0, z, { ry: west ? Math.PI / 2 : -Math.PI / 2, pose: R() < .4 ? 'gesture' : 'watch', outfit: ['casual', '', 'tailored', 'student'][i % 4] });
    }
    S.label('Spring Street', ...W(-52, 6, .5));
    S.label('Greene Street', ...W(-37, 8, -18));
    S.label('Mercer Street', ...W(42, 8, -18));

    await SC._h.pause();
    // ---------------- spells
    const spellG = (col, r, spin) => { const g = new T.Group(); root.add(g); K.spell({ add: o => g.add(o), up: f => S.up(f) }, 0, 0, 0, r, { col, spin }); g.visible = false; return g; };
    const saw = spellG('#ff8a24', 2.1, 9); saw.position.set(STR.x + 1.4, 2.0, STR.z); saw.rotation.y = Math.PI / 2;
    const reveal = spellG('#ff9a30', 2.6, 1.6); reveal.position.set(STR.x + 1.1, 2.3, STR.z); reveal.rotation.y = Math.PI / 2;
    const lift = spellG('#ffa040', 1.2, 2.5);
    const portal = new T.Group(); root.add(portal); portal.position.set(-19.5, 1.25, -2.2); portal.rotation.y = Math.PI / 2;
    { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i / n * tau, r = 1.25 + (Math.random() - .5) * .1; p.set([Math.cos(a) * r, Math.sin(a) * r, 0], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); portal.add(new T.Points(g, new T.PointsMaterial({ color: '#ffb040', size: .09, map: K.dotTex || null, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))); portal.add(K.glow({ add: o => portal.add(o) }, '#ff9a30', 4, 0, 0, 0, .5)); }
    await SC._h.pause();
    // spell whips: glowing tubes, rewritten every frame
    const whipM = new T.MeshBasicMaterial({ color: '#ffc46a', transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const glowM = new T.MeshBasicMaterial({ color: '#ff6a10', transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const whips = [0, 1, 2].map(() => { const w = liveTube(28, 8, whipM, '#ffffff', '#ffffff'), h = liveTube(28, 8, glowM, '#ffffff', '#ffffff'); w.mesh.castShadow = h.mesh.castShadow = false; root.add(w.mesh, h.mesh); w.halo = h; return w; });
    await SC._h.pause();
    // ichor when the pole goes in; dust and grit where arms hit the street
    const burstN = 600, burstG = new T.BufferGeometry(), burstP = new Float32Array(burstN * 3), burstV = [];
    for (let i = 0; i < burstN; i++) burstV.push(V(Math.random() - .5, Math.random() * .8, Math.random() - .5).normalize().multiplyScalar(2 + Math.random() * 7));
    burstG.setAttribute('position', new T.BufferAttribute(burstP, 3));
    const burst = new T.Points(burstG, new T.PointsMaterial({ color: '#c7d24a', size: .3, map: K.dotTex, transparent: true, opacity: .9, depthWrite: false })); burst.frustumCulled = false; root.add(burst);
    const dustN = 900, dustG = new T.BufferGeometry(), dustP = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) { const a = Math.random() * tau, r = 3 + Math.random() * 12; dustP.set([16 + Math.cos(a) * r, Math.random() * 4, .5 + Math.sin(a) * r * .45], i * 3); }
    dustG.setAttribute('position', new T.BufferAttribute(dustP, 3));
    const dust = new T.Points(dustG, new T.PointsMaterial({ color: '#cfc4b0', size: 2.4, map: K.smokeTex || null, transparent: true, opacity: .22, depthWrite: false })); root.add(dust);
    await SC._h.pause();
    // the severed arm
    const cutArm = liveTube(30, 14, G.skin, '#56653a', '#d3c6a0', 3); root.add(cutArm.mesh);
    { const pts = []; for (let i = 0; i < 30; i++) { const u = i / 29; pts.push(V(4 + u * 7.5, .35 + Math.sin(u * 9) * .08, 3.4 - Math.sin(u * 4.2) * 1.6 + u * .4)); } cutArm.update(pts, u => lerp(.55, .07, u), V(0, -1, 0)); }

    A.finish();

    await SC._h.pause();
    // ---------------- animation
    const frozen = Q.has('vt') ? +Q.get('vt') : null;
    const clock = t => frozen ?? (t % LOOP);
    const busHeld = () => { const p = V(20.5, 12.5, 2.8); return { p, yaw: .35, roll: -.25, pitch: .15 }; };
    const curve = new T.CatmullRomCurve3([V(), V(), V(), V(), V()], false, 'centripetal');
    const tmpM = new T.Matrix4(), q = new T.Quaternion(), qa = new T.Quaternion(), e3 = new T.Euler();
    const Mi = new T.Matrix4(), sc = V(), wv = V(), up = V(0, 1, 0);
    const handOf = (x, z, ry, dy = 1.35) => V(x + Math.sin(ry) * .5, dy, z + Math.cos(ry) * .5);
    const bodyToLocal = v => v.clone().applyMatrix4(G.body.matrix);
    const poleImpact = () => { // pole pose stuck in the eye, from the body's current transform
      const d = V(.18, .32, 1).normalize(), tip = V(...EYE_C).addScaledVector(d, EYE_R - 1.2);
      const m = new T.Matrix4().compose(tip, new T.Quaternion().setFromUnitVectors(up, d), V(1, 1, 1));
      return G.body.matrix.clone().multiply(m);
    };
    const poleAim = () => { const p = V(-5, 6.6, -1.2), eyeL = bodyToLocal(V(...EYE_C)); return new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(up, p.clone().sub(eyeL).normalize()), V(1, 1, 1)); };
    const setFrom = (o, m) => { m.decompose(o.position, o.quaternion, o.scale); };

    S.up(t0 => {
      const t = clock(t0);
      // --- visibility of the creature: invisible, revealed at 5.2-6.6, fades again at the loop end
      const vis = ss(5.2, 6.6, t) * (1 - ss(46.2, 47.8, t));
      const flash = Math.exp(-Math.pow((t - 6.0) / .5, 2));
      G.mats.forEach(m => { m.opacity = .06 + .94 * vis; m.depthWrite = vis > .5; if (m.emissive) { m.emissive.set('#ff7a1a'); m.emissiveIntensity = flash * .8; } });
      const showShadow = vis > .5; G.head.castShadow = showShadow; G.arms.forEach(a => { a.mesh.castShadow = showShadow; });
      // --- body motion: bob and lunge, convulse when the pole goes in, collapse
      const dead = ss(31.4, 34.6, t), shake = t > 30.4 && t < 31.6 ? Math.sin(t * 60) * .25 * (31.6 - t) : 0;
      const bob = Math.sin(t * 1.1) * .35 * (1 - dead), lunge = Math.exp(-Math.pow((t - 8.8) / .7, 2)) * 1.6;
      G.body.position.set(BC.x - lunge + shake + dead * 2, lerp(BC.y + bob, 3.6, dead), BC.z + Math.sin(t * .7) * .3 * (1 - dead));
      G.body.rotation.set(0, -Math.PI / 2 + Math.sin(t * .5) * .12 * (1 - dead), 0); G.body.rotation.x = 0;
      G.body.rotateX(lerp(-.05 + Math.sin(t * .9) * .04, -1.05, dead)); G.body.rotateZ(lerp(0, .22, dead) + shake * .1);
      G.body.updateMatrix();
      // --- eye: tracks Strange (or America before he lands), blinks; fixed once stabbed
      const tgtL = t < 5 ? V(lerp(8, -14, sat(t / 5.5)), 1.4, 1.8) : V(STR.x, 1.6, STR.z);
      if (t < 30.4) { root.updateMatrixWorld(); const wt = root.localToWorld(tgtL.clone()); G.eyeG.lookAt(wt); }
      const blink = (t % 5.3) < .2 ? 1 : 0, shut = t > 30.4 ? .55 + .45 * ss(31, 34, t) : blink;
      G.lidU.rotation.x = lerp(-.78, 0, shut); G.lidL.rotation.x = lerp(.85, 0, shut);
      // --- mouth
      const roar = Math.max(ss(6.4, 7, t) * (1 - ss(8, 8.8, t)), ss(10.4, 10.9, t) * (1 - ss(11.6, 12.4, t)), ss(23.2, 23.6, t) * (1 - ss(24.2, 25, t)), ss(30.4, 30.7, t) * (1 - ss(31.4, 33, t)));
      G.jawU.rotation.x = -roar * .45; G.jawL.rotation.x = roar * .6; G.mouth.scale.set(1 + roar * .12, 1, 1 + roar * .12);
      // --- the bus: held, thrown, sawn in half, the halves crashing either side
      const hb = busHeld();
      let bp, byaw = 0, broll = 0, bpitch = 0, split = 0;
      if (t < 8.6) { bp = hb.p.clone(); bp.y += Math.sin(t * 1.3) * .5; byaw = hb.yaw + Math.sin(t * .9) * .1; broll = hb.roll; bpitch = hb.pitch; }
      else if (t < 11.6) {
        const u = sat((t - 8.6) / 1.9);
        bp = V(lerp(hb.p.x, -32, u), lerp(hb.p.y, 1.6, u) + Math.sin(u * Math.PI) * 2.5, lerp(hb.p.z, .6, Math.min(1, u * 2)));
        byaw = lerp(hb.yaw, 0, ss(0, .35, u)); broll = lerp(hb.roll, 0, ss(0, .3, u)); bpitch = lerp(hb.pitch, 0, ss(0, .4, u));
        split = sat((STR.x + 5.5 - bp.x) / 9);
        if (t > 10.5) { const k = ss(10.5, 11.6, t); bp.x = lerp(-32, -30.5, k); bp.y = lerp(bp.y, 0, k); }
      } else { bp = V(-30.5, 0, .6); split = 1; }
      const bySplit = (side) => {
        const g = side < 0 ? busL : busR, s = split;
        g.position.set(bp.x - s * (side < 0 ? 1 : 2.2), Math.max(0, bp.y), bp.z + side * s * (side < 0 ? 4.55 : 3.6));
        g.rotation.set(0, 0, 0); g.rotateY(byaw + side * s * .22); g.rotateX(broll + side * s * .1); g.rotateZ(bpitch - (t > 11 ? side * .03 : 0));
      };
      bySplit(-1); bySplit(1);
      // --- the car the invisible creature throws (0.8-2.6)
      { const u = sat((t - .8) / 1.8), p0 = V(18, .75, -2.4), p1 = V(-1.5, .75, -2.8);
        thrownCar.position.set(lerp(p0.x, p1.x, u), lerp(p0.y, p1.y, u) + Math.sin(u * Math.PI) * 6.5 * (t < 2.6 ? 1 : 0), lerp(p0.z, p1.z, u));
        thrownCar.rotation.set(u * 2.4 * (t < 2.6 ? 1 : 0) + (t >= 2.6 ? Math.PI : 0), .4, u * 1.1 * (t < 2.6 ? 1 : 0)); if (t >= 2.6) thrownCar.position.y = 1.5; }
      // --- arms
      const bodyBottom = bodyToLocal(V(0, -3.5, .4));
      for (let i = 0; i < 8; i++) {
        const a = ARM[i], ph = i * 1.7;
        const base = bodyToLocal(V(Math.sin(a) * 2.2, -3.2 + Math.cos(a) * .3, .4 + Math.cos(a) * 1.9));
        const out = base.clone().sub(bodyBottom).setY(0).normalize();
        let tip, arch = 3.2;
        switch (i) {
          case 0: tip = V(-1 + Math.sin(t * 1.3) * 2.2, 2.6 + Math.sin(t * .9 + 1) * 1.6, 2.2 + Math.sin(t * .7) * 1.5); if (t > 16 && t < 23) tip = V(-2.5, 3.5, 3.4); break;
          case 1: tip = t < 8.6 ? null : V(1.5 + Math.sin(t * .6) * 1.5, .25, -2.8); arch = 4; break;
          case 2: tip = V(7.5, .25, 6.6); arch = 4.5; break;
          case 3: tip = V(7.5, 11.5 + Math.sin(t * .8) * .4, NF + .9); arch = 2.5; break;
          case 4: tip = V(24, 16 + Math.sin(t * .6) * .6, SF - .9); arch = 2; break;
          case 5: tip = t < 8.6 ? null : V(25, .25, -5); arch = 4; break;
          case 6: tip = V(31, .25, 1.2 + Math.sin(t * .4)); arch = 4; break;
          case 7: tip = V(17 + Math.sin(t * 1.1) * 3, 21 + Math.sin(t * .8 + 2) * 2.2, 4.5 + Math.sin(t * .5) * 1.5); if (t > 16 && t < 23.2) tip = V(16, 14, 6); break;
        }
        if (!tip) {  // holding the bus by its ends
          const end = V(i === 1 ? -4.8 : 4.6, 1.4, 0).applyEuler(e3.set(broll, byaw, bpitch, 'YXZ')).add(bp);
          tip = end; arch = 2.2;
        }
        if (t > 8.6 && t < 9.4 && (i === 1 || i === 5)) { const k = ss(8.6, 9.4, t); tip = tip.clone().lerp(V(lerp(10, 2, k), lerp(9, .3, k), (i === 1 ? -2 : -4)), k); }
        // limp when dead
        if (dead > 0) { const lim = base.clone().addScaledVector(out, 13 + (i % 3) * 3); const zc = Math.max(NF + .5, Math.min(SF - .5, lim.z)); lim.y = .35 + Math.min(4, Math.abs(lim.z - zc) * .8); lim.z = zc; tip = tip.clone().lerp(lim, dead); arch = lerp(arch, .8, dead); }
        const p1 = base.clone().addScaledVector(out, 3).add(V(0, -1.2, 0));
        const mid = p1.clone().lerp(tip, .55); mid.y += arch;
        const pre = tip.clone().lerp(mid, .3);
        curve.points[0].copy(base); curve.points[1].copy(p1); curve.points[2].copy(mid); curve.points[3].copy(pre); curve.points[4].copy(tip);
        const pts = curve.getSpacedPoints(63);
        const side = V(-out.z, 0, out.x), w = .35 * (1 - dead);
        for (let k = 0; k < 64; k++) { const u = k / 63; pts[k].addScaledVector(side, Math.sin(u * 9 - t * 2.4 + ph) * w * u * 1.6).y += Math.sin(u * 7 - t * 1.9 + ph) * w * u; }
        // the tip curls
        for (let k = 52; k < 64; k++) { const u = (k - 52) / 11, c = u * u * 1.4; pts[k].addScaledVector(side, Math.sin(u * 3) * c).y += (1 - Math.cos(u * 3)) * c * .5; }
        // arm 7 is cut through at 23.2
        let cutAt = 1;
        if (i === 7 && t >= 23.25) { cutAt = .52; const kc = Math.round(cutAt * 63); for (let k = kc + 1; k < 64; k++) pts[k].copy(pts[kc]); }
        G.arms[i].update(pts, u => (u > cutAt ? 0 : lerp(1.05, .07, Math.pow(u, .8))), V(0, -1, 0));
      }
      // suckers and hooks along the underside
      let n = 0;
      for (let i = 0; i < 8; i++) {
        const fr = G.arms[i].frames;
        for (let k = 6; k < 62; k += 2) for (const rowA of [-.42, .42]) {
          const F = fr[k]; if (F.r < .03 || n >= 480) continue;
          const dir = F.n.clone().multiplyScalar(Math.cos(rowA)).addScaledVector(F.b, Math.sin(rowA)).normalize();
          q.setFromUnitVectors(up, dir); const s = F.r * .34;
          tmpM.compose(F.p.clone().addScaledVector(dir, F.r * .78), q, sc.set(s, s * .55, s)); G.suckers.setMatrixAt(n, tmpM);
          tmpM.compose(F.p.clone().addScaledVector(dir, F.r * .95), q, sc.set(s * .4, s * .8, s * .4)); G.hooks.setMatrixAt(n, tmpM);
          n++;
        }
      }
      for (let k = n; k < 480; k++) { tmpM.makeScale(0, 0, 0); G.suckers.setMatrixAt(k, tmpM); G.hooks.setMatrixAt(k, tmpM); }
      G.suckers.instanceMatrix.needsUpdate = true; G.hooks.instanceMatrix.needsUpdate = true;
      G.suckers.visible = G.hooks.visible = vis > .4;
      cutArm.mesh.visible = t >= 23.25 && t < 46.2;
      if (cutArm.mesh.visible) { const k = ss(23.25, 24.1, t); cutArm.mesh.position.set(0, (1 - k) * 12, 0); cutArm.mesh.rotation.z = (1 - k) * .4; }

      // --- Strange: on the terrace in his tuxedo, over the rail, down in his robes
      shown(tuxStand, t < 3.6); shown(tuxJump, t >= 3.6 && t < 4.3); shown(strFly, t >= 4.3 && t < 5.0); shown(strCast, t >= 5.0);
      const jp = u => V(lerp(-9.3, STR.x, u), lerp(TER.y + .3, 0, u) + Math.sin(u * Math.PI) * 2.2, lerp(TER.z0 + .6, STR.z, u));
      if (tuxJump && t >= 3.6 && t < 4.3) { tuxJump.position.copy(jp((t - 3.6) / 1.4)); tuxJump.rotation.set(0, Math.PI, 0); }
      if (strFly && t >= 4.3 && t < 5.0) { strFly.position.copy(jp((t - 3.6) / 1.4)); strFly.rotation.set(0, Math.PI * .75, 0); }
      saw.visible = t > 9.5 && t < 10.9; if (saw.visible) saw.scale.setScalar(ss(9.5, 9.8, t) * (1 - ss(10.6, 10.9, t)) + .01);
      reveal.visible = t > 5.0 && t < 6.9; if (reveal.visible) { const k = ss(5, 5.6, t) * (1 - ss(6.4, 6.9, t)); reveal.scale.setScalar(.2 + k * 1.2); }
      // America: running from it, then down behind Strange
      shown(amRun, t < 5.4); shown(amHide, t >= 5.4);
      if (amRun && t < 5.4) amRun.position.set(lerp(8, -14.6, t / 5.4), 0, 1.9);
      // Wong steps out of a sling-ring portal
      portal.visible = t > 14.8 && t < 16.6; if (portal.visible) { const k = ss(14.8, 15.3, t) * (1 - ss(16.1, 16.6, t)); portal.scale.setScalar(.05 + k); portal.rotation.z = t * 3; }
      shown(wong, t >= 15.5); if (wong && t >= 15.5) wong.position.x = lerp(-19.5, -15.5, ss(15.5, 16.6, t));
      // --- whips: Strange and Wong bind two arms (16-23); Strange's cuts arm 7 at 23.2
      const strHand = handOf(STR.x, STR.z, Math.PI / 2), wongHand = handOf(-15.5, -2.2, Math.PI / 2 + .15);
      const whipTo = (w, a, b, on, sag, ph) => {
        w.mesh.visible = w.halo.mesh.visible = on; if (!on) return;
        const pts = []; for (let k = 0; k < 28; k++) { const u = k / 27; const p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * sag + Math.sin(u * 14 - t * 9 + ph) * .12 * Math.sin(u * Math.PI); pts.push(p); }
        w.update(pts, () => .12, V(0, 1, 0)); w.halo.update(pts, () => .34, V(0, 1, 0));
      };
      const f0 = G.arms[0].frames[40].p, f2 = G.arms[3].frames[34].p, f7 = G.arms[7].frames[33].p;
      whipTo(whips[0], strHand, f0, t > 16.2 && t < 23, 1.2, 0);
      whipTo(whips[1], wongHand, f2, t > 16.8 && t < 23, 1.6, 2);
      whipTo(whips[2], strHand, f7, t > 22.9 && t < 23.35, .5, 4);
      // --- the lamp pole: wrenched out (27.2), held aimed (28.6-29.9), driven into the eye (29.9-30.4)
      stump.visible = t > 27.3 && t < 46;
      if (t < 27.3 || t > 46) { pole.position.set(LP[0], 0, LP[1]); pole.quaternion.identity(); pole.rotation.y = Math.PI; lift.visible = false; }
      else if (t < 29.9) {
        const u = ss(27.3, 28.8, t), aim = poleAim(), p0 = V(LP[0], 0, LP[1]), q0 = new T.Quaternion().setFromEuler(e3.set(0, Math.PI, 0)), pA = V(), qA = new T.Quaternion();
        aim.decompose(pA, qA, sc); pole.position.copy(p0.lerp(pA, u)); pole.quaternion.copy(q0.slerp(qA, u)); pole.scale.set(1, 1, 1);
        lift.visible = true; lift.position.copy(pole.position).add(V(0, 2, 0)); lift.lookAt(root.localToWorld(V(STR.x, 2, STR.z))); lift.rotation.y += 0;
      } else if (t < 30.4) {
        const u = ss(29.9, 30.4, t), aim = poleAim(), imp = poleImpact(), pA = V(), qA = new T.Quaternion(), pB = V(), qB = new T.Quaternion();
        aim.decompose(pA, qA, sc); imp.decompose(pB, qB, sc); pole.position.copy(pA.lerp(pB, u)); pole.quaternion.copy(qA.slerp(qB, u)); lift.visible = false;
      } else { setFrom(pole, poleImpact()); pole.scale.set(1, 1, 1); lift.visible = false; }
      // --- ichor
      const bt = t - 30.4; burst.visible = bt > 0 && bt < 1.6;
      if (burst.visible) { const eyeL = bodyToLocal(V(EYE_C[0], EYE_C[1] + .3, EYE_C[2] + EYE_R)); for (let i = 0; i < burstN; i++) { const v = burstV[i]; burstP[i * 3] = eyeL.x + v.x * bt - 2.2 * bt; burstP[i * 3 + 1] = eyeL.y + v.y * bt - 4.9 * bt * bt; burstP[i * 3 + 2] = eyeL.z + v.z * bt; } burstG.attributes.position.needsUpdate = true; burst.material.opacity = .9 * (1 - bt / 1.6); }
      { const k = ss(32.5, 38, t) * (1 - ss(46, 47.8, t)); pool.visible = k > .01; pool.scale.set(.1 + k * 6.5, .1 + k * 4.2, 1); }
      dust.material.opacity = .1 + .14 * vis + .2 * ss(32, 34.5, t) * (1 - ss(38, 44, t));
      // --- runners flee west, away from it
      for (const r of runners) if (r.f) { const x = r.x0 - ((t * r.v + r.ph * r.v) % 52); r.f.position.x = x; r.f.visible = x > -46; }
    });

    await SC._h.pause();
    // ---------------- camera: a planned 48 s loop with push-ins; any drag hands the camera to the viewer
    const KEYS = {
      open: [[-78, 15, 1.2], [12, 9, .5], 40],
      terrace: [[-11.6, 9.6, 1.0], [-9.0, 8.7, 9.6], 44],
      leap: [[-25, 3.0, -4.6], [-11, 4.2, 3], 48],
      reveal: [[-21, 1.7, 3.6], [11, 8.5, .5], 50],
      bus: [[-17.5, 1.45, -2.4], [3, 4.5, .6], 56],
      garg: [[-1.5, 2.0, 1.2], [13.5, 10, .3], 50],
      wong: [[-28.5, 2.4, 4.8], [-15, 1.7, -1.6], 44],
      chains: [[-33, 14, 6.4], [6, 7, .3], 44],
      sever: [[-7, 2.0, 6.2], [12, 4.5, 2.5], 50],
      lamp: [[-18.5, 4.6, 6.2], [-4, 6, -1.5], 46],
      impale: [[1, 10.6, 5.2], [11.6, 9.8, .6], 40],
      impale2: [[6.2, 10.4, 4.2], [11.6, 9.6, .6], 36],
      fall: [[-15, 5.5, -5.6], [12, 4, .5], 48],
      aerial: [[-4, 44, 7], [15, 1.5, .6], 46],
      terrace2: [[-8.6, 9.9, 1.4], [-9.4, 8.6, 14], 50],
      // close views for review (vc=)
      americaC: [[-12.2, 1.3, 3.6], [-14.6, .7, 1.9], 40], brideC: [[-8.4, 9.2, 5.6], [-8.6, 8.7, 9.2], 40], runC: [[-7, 1.5, 4.5], [-10, 1, 1.8], 45], jumpC: [[-6, 6.5, 1], [-10, 5.5, 5], 50], headC: [[-6, 4, 3], [12, 8, .5], 45],
    };
    const PATH = [[0, 'open'], [2.4, 'open'], [3.4, 'terrace'], [4.4, 'leap'], [6.2, 'reveal'], [8.4, 'bus'], [11.4, 'bus'], [13, 'garg'], [15.2, 'wong'], [17.5, 'chains'], [21.8, 'chains'], [23, 'sever'], [25.5, 'sever'], [27.4, 'lamp'], [29.4, 'lamp'], [30.4, 'impale'], [32, 'impale2'], [34.2, 'fall'], [38, 'aerial'], [41.5, 'aerial'], [44.5, 'terrace2'], [46.4, 'terrace2'], [LOOP, 'open']];
    const toWv = a => V(...W(a[0], a[1], a[2]));
    const sm = u => u * u * u * (u * (u * 6 - 15) + 10);
    const tourAt = tl => {
      let i = 0; while (i < PATH.length - 2 && PATH[i + 1][0] <= tl) i++;
      const [t0, a] = PATH[i], [t1, b] = PATH[i + 1], u = t1 > t0 ? sat((tl - t0) / (t1 - t0)) : 1, e = sm(u);
      const A1 = KEYS[a], B1 = KEYS[b];
      const qA = toWv(A1[1]), qB = toWv(B1[1]), oA = toWv(A1[0]).sub(qA), oB = toWv(B1[0]).sub(qB);
      const dA = oA.length(), dB = oB.length(), d = Math.exp(Math.log(dA) + (Math.log(dB) - Math.log(dA)) * e);
      const qq = qA.clone().lerp(qB, e), dir = oA.normalize().lerp(oB.normalize(), e).normalize();
      return { p: qq.clone().addScaledVector(dir, d), q: qq, fov: A1[2] + (B1[2] - A1[2]) * e };
    };
    const vc = Q.get('vc');
    const k0 = frozen != null && !vc ? tourAt(frozen) : null;
    S.cam = k0 ? H.cam(k0.p.toArray(), k0.q.toArray(), k0.fov) : vc && KEYS[vc] ? H.cam(toWv(KEYS[vc][0]).toArray(), toWv(KEYS[vc][1]).toArray(), KEYS[vc][2]) : H.cam(toWv(KEYS.open[0]).toArray(), toWv(KEYS.open[1]).toArray(), KEYS.open[2]);
    S.swing = .5; S.camPlanned = true; S.near = .1;
    if (K.still) {
      // One frame from the scene's own clock, inside its bus beat: from the roadway at knee height a few metres behind
      // the caster, looking east up Spring Street at the bus coming apart and the creature over it.
      S.still = 9.7; S.stillFrom = 6; S.maxPolar = Math.PI * .74; S.swing = 0;
      S.cam = H.cam(W(-18.6, 1.0, 3.5), W(-4.5, 6.4, -.6), 62); S.orbit = { az: [-.4, .4], dist: [.5, 1.8], polar: [.95, Math.PI * .7] };
      if (window.STK) { await SC._h.pause(); stillSpring(S, root, B, toW); }
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let view = null;
    S.up(t => {
      if (still || frozen != null) return;
      if (!view || view.S !== S) view = (window.NYC && NYC.views || []).find(v => v.S === S && v.controls) || null;
      if (!view || !view.swing || (view.opts.passive && !Q.has('tour'))) return;
      const k = tourAt(clock(t)), c = view.controls;
      c.minDistance = .5; c.maxDistance = 6000;
      c.target.copy(k.q); view.cam.position.copy(k.p); if (view.cam.fov !== k.fov) { view.cam.fov = k.fov; view.cam.updateProjectionMatrix(); }
      view.azimuth = Math.atan2(k.p.x - k.q.x, k.p.z - k.q.z) - view.swing * Math.sin((S.t - (view.swingStart || 0)) * .055);
    });
    void Mi; void wv; void qa; void B;
  };
})();
