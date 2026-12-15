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
    li: { sky: '#dce6f0', ground: '#5a5146', hemi: 1.12, sunCol: '#fff0d6', sun: 2.5, dir: [-.35, .75, .55] }, lit: .08, exp: 1,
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

  // ------------------------------------------------------------------ vehicles
  function vehicles(A, list, mats) {
    for (const v of list) A.at(v.x, v.y || 0, v.z, v.ry, () => {
      const L = v.kind === 'suv' ? 4.9 : 4.8, Wd = 1.86, col = v.col;
      if (v.kind === 'suv') {
        A.box(mats.paint, col, 0, .85, 0, L, .95, Wd); A.box(mats.paint, col, -.3, 1.62, 0, L - 1.5, .7, Wd - .1);
        A.box(mats.glass, '#141a20', -.3, 1.64, 0, L - 1.4, .55, Wd - .02);
      } else {
        A.box(mats.paint, col, 0, .68, 0, L, .62, Wd); A.box(mats.paint, col, -.25, 1.22, 0, 2.5, .52, Wd - .2);
        A.box(mats.glass, '#141a20', -.25, 1.24, 0, 2.55, .44, Wd - .12); A.box(mats.paint, col, 1.65, .92, 0, 1.4, .16, Wd - .02, 0, 0, -.06);
      }
      if (v.taxi) { A.box(mats.lamp, '#fff0c0', -.2, 1.56, 0, .55, .18, .28); A.box(mats.paint, '#151515', 0, .74, 0, L - .8, .06, Wd + .015); }
      if (v.crushed) A.box(mats.paint, col, -.25, 1.05, 0, 2.6, .2, Wd - .1, 0, 0, .12);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(mats.tyre, '#141414', sx * (L / 2 - .9), .34, sz * (Wd / 2 - .05), .34, .24, Math.PI / 2);
      A.box(mats.lamp, '#fff4dc', L / 2 + .01, .78, .6, .04, .12, .3); A.box(mats.lamp, '#fff4dc', L / 2 + .01, .78, -.6, .04, .12, .3);
      A.box(mats.red, '#c8241a', -L / 2 - .01, .82, .62, .04, .14, .28); A.box(mats.red, '#c8241a', -L / 2 - .01, .82, -.62, .04, .14, .28);
    }, v.rx || 0, v.rz || 0);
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
  // Strange's wedding tuxedo: black dinner suit, white shirt front.
  const tuxM = std('#101114', .5, 0), shirtM = std('#f1efe9', .6, 0);
  function tuxedo(f) { repaint(f, { '#323541': tuxM, '#161922': tuxM }); if (f) { const s = new T.Mesh(new T.BoxGeometry(.13, .22, .02), shirtM); s.position.set(0, 1.38, .15); f.add(s); const bt = new T.Mesh(new T.BoxGeometry(.1, .035, .025), tuxM); bt.position.set(0, 1.49, .165); f.add(bt); } return f; }
  // America Chavez: denim jacket with a star on the back, striped tee, dark jeans, red-and-white trainers.
  let denimM;
  function america(S, parent, x, y, z, o) {
    const f = fig(S, parent, 'civilian', x, y, z, { outfit: 'mj', ...o });
    if (!f) return f;
    denimM = denimM || std('#ffffff', .85, 0, { map: canvasTex(128, 128, g => { g.fillStyle = '#4f6f9c'; g.fillRect(0, 0, 128, 128); const R = rng(5); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '10,20,40'},${R() * .12})`; g.fillRect(R() * 128, R() * 128, 1, 3); } }) });
    repaint(f, { '#282b39': denimM, '#161922': std('#20232b', .8) });
    const star = new T.Mesh(new T.CircleGeometry(.075, 5), std('#f4f1ea', .7)); star.position.set(0, 1.33, -.135); star.rotation.y = Math.PI; f.add(star);
    const red = new T.Mesh(new T.CircleGeometry(.04, 5), std('#c8302b', .7)); red.position.set(0, 1.33, -.137); red.rotation.y = Math.PI; f.add(red);
    const tee = new T.Mesh(new T.BoxGeometry(.11, .2, .02), std('#ffffff', .8, 0, { map: canvasTex(16, 32, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2efe8' : '#b8342c'; g.fillRect(0, i * 4, 16, 4); } }) })); tee.position.set(0, 1.3, .14); f.add(tee);
    for (const s of [-1, 1]) { const sh = new T.Mesh(new T.BoxGeometry(.1, .07, .26), std('#e9e4dc', .6)); sh.position.set(s * .1, .04, .03); f.add(sh); const st = new T.Mesh(new T.BoxGeometry(.105, .02, .2), std('#c3261f', .6)); st.position.set(s * .1, .07, .03); f.add(st); }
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

  function buildGargantos(S, parent) {
    const { map, bump } = skinTex();
    const skin = new T.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, map, bumpMap: bump, bumpScale: .9, roughness: .46, metalness: 0, clearcoat: .55, clearcoatRoughness: .32, transparent: true });
    map.repeat.set(2, 1);
    const body = new T.Group(); body.name = 'Gargantos'; parent.add(body);
    // head: a lumpy ellipsoid, the crown swelling up and back
    const hg = new T.SphereGeometry(1, 72, 54), hp = hg.attributes.position, hc = [];
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
      const n = 1 + .05 * Math.sin(7 * x + 3 * y) * Math.sin(6 * z + 2 * y) + .03 * Math.sin(13 * x + 1) * Math.sin(11 * y + z) + .02 * Math.sin(23 * y + 9 * z);
      x *= n; y *= n; z *= n;
      if (y > 0 && z < .3) { const k = y * (.3 - z); y += .45 * k; z -= .35 * k; }
      if (z > .55 && y > .2 && y < .62) z += .05;                  // brow over the eye
      hp.setXYZ(i, x * 4.1, y * 3.8, z * 3.9);
      const belly = ss(-.15, -.75, y), dark = ss(.2, .9, y) * .35;
      const c = C('#5b6a3a').lerp(C('#c9bf95'), belly).multiplyScalar(1 - dark); hc.push(c.r, c.g, c.b);
    }
    hg.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); hg.computeVertexNormals();
    const head = new T.Mesh(hg, skin); head.castShadow = head.receiveShadow = true; body.add(head);
    // the eye: about 4.6 m across, wet, green iris; lids and membranes round it
    const eyeG = new T.Group(); eyeG.position.set(0, .3, 2.6); body.add(eyeG);
    const eyeM = new T.MeshPhysicalMaterial({ map: eyeTex(), roughness: .12, clearcoat: 1, clearcoatRoughness: .05, transparent: true });
    const eye = new T.Mesh(new T.SphereGeometry(2.3, 48, 32), eyeM); eye.castShadow = true; eyeG.add(eye);
    const lidM = skin;
    const lidU = new T.Mesh(new T.SphereGeometry(2.42, 40, 14, 0, tau, 0, Math.PI / 2), lidM), lidL = new T.Mesh(new T.SphereGeometry(2.42, 40, 14, 0, tau, Math.PI / 2, Math.PI / 2), lidM);
    [lidU, lidL].forEach(l => { const c = []; for (let i = 0; i < l.geometry.attributes.position.count; i++) c.push(.38, .44, .26); l.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3)); l.castShadow = true; });
    const lids = new T.Group(); lids.position.copy(eyeG.position); lids.add(lidU, lidL); body.add(lids);
    const memM = new T.MeshPhysicalMaterial({ color: '#8f6a55', roughness: .3, clearcoat: .8, transparent: true });
    const mem = new T.Mesh(new T.TorusGeometry(2.36, .2, 10, 48), memM); mem.position.set(0, .3, 3.05); mem.scale.set(1, .96, .6); body.add(mem);
    // nostrils and a ridge of folds between eye and mouth
    for (const s of [-1, 1]) { const n = new T.Mesh(new T.SphereGeometry(.28, 12, 8), std('#1a1a12', .5)); n.scale.set(.5, 1, .35); n.position.set(s * 2.25, -1.25, 3.0); n.rotation.z = s * .5; body.add(n); }
    // the mouth: a wide toothed slot under the eye
    const mouth = new T.Group(); mouth.position.set(0, -2.55, 2.85); mouth.rotation.x = .45; body.add(mouth);
    const gullet = new T.Mesh(new T.SphereGeometry(1, 24, 12), std('#3a0e10', .5)); gullet.scale.set(1.6, .55, .8); mouth.add(gullet);
    const toothM = std('#e6dcc0', .35), jawU = new T.Group(), jawL = new T.Group(); mouth.add(jawU, jawL);
    for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 2.6, x = Math.sin(a) * 1.7, z = Math.cos(a) * .85 - .1; const tu = new T.Mesh(new T.ConeGeometry(.1, .42, 6), toothM); tu.position.set(x, .12, z); tu.rotation.x = Math.PI; jawU.add(tu); const tl = new T.Mesh(new T.ConeGeometry(.09, .36, 6), toothM); tl.position.set(x * .95, -.12, z * .95); jawL.add(tl); }
    const lipU = new T.Mesh(new T.TorusGeometry(1.0, .22, 8, 30, Math.PI), skin), lipL = lipU.clone();
    [lipU, lipL].forEach(l => { const c = []; for (let i = 0; i < l.geometry.attributes.position.count; i++) c.push(.62, .55, .4); l.geometry = l.geometry.clone(); l.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3)); l.rotation.x = -Math.PI / 2; l.scale.set(1.75, .95, 1); });
    lipU.position.y = .18; lipL.position.y = -.18; lipL.rotation.z = Math.PI; lipL.rotation.x = Math.PI / 2; jawU.add(lipU); jawL.add(lipL);
    // eight arms
    const arms = [];
    for (let i = 0; i < 8; i++) {
      const t = liveTube(64, 16, skin, '#56653a', '#d3c6a0', 7);
      body.parent.add(t.mesh); arms.push(t);
    }
    const suckM = new T.MeshStandardMaterial({ color: '#d9c9a6', roughness: .5 });
    const suckG = new T.CylinderGeometry(1, .8, 1, 12, 1, true); suckG.translate(0, .5, 0);
    const suckers = new T.InstancedMesh(suckG, suckM, 8 * 60); suckers.castShadow = true; suckers.frustumCulled = false; body.parent.add(suckers);
    const hookM = std('#2a2418', .4), hooks = new T.InstancedMesh(new T.ConeGeometry(.3, 1, 5), hookM, 8 * 60); hooks.frustumCulled = false; body.parent.add(hooks);
    const mats = new Set([suckM, hookM]); body.traverse(o => { if (o.isMesh) { o.material.transparent = true; mats.add(o.material); } });
    return { body, head, eyeG, eye, lids, lidU, lidL, mouth, jawU, jawL, arms, suckers, hooks, mats: [...mats], skin };
  }

  // ------------------------------------------------------------------ BUILD
  SC.gargantos.build = function (S, D) {
    const cG = Math.cos(SG), sG = Math.sin(SG);
    const toW = (x, z) => [x * cG + z * sG, -x * sG + z * cG];
    const toL = (x, z) => [x * cG - z * sG, x * sG + z * cG];
    const cutW = (x, z, r) => { const p = toW(x, z); return [p[0], p[1], r]; };
    S.streetCut = [cutW(16, .5, 13), cutW(-30, .5, 7), cutW(-10, 0, 6), cutW(-3, -3.7, 3), cutW(-9.5, 6, 5.5), cutW(-1.5, 2.5, 4)];
    S.season = 'summer';
    const hero = (x, z, h, y) => { const l = toL(x, z); return y > 0 && y < 1912 && Math.abs(l[0]) < 160 && Math.abs(l[1]) < 120; };
    // the loft buildings (before 1912) within the view take the cast-iron front
    const heroK = new Set(), key = (x, z) => x.toFixed(2) + ',' + z.toFixed(2);
    D.b.forEach(b => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); x /= r.length; z /= r.length; if (hero(x, z, 0, b[1])) heroK.add(key(x, z)); });
    const B = H.base(S, D, 'sohoDay', { shadow: 220, at: [0, 0, 0], lit: .08, split: (x, z) => heroK.has(key(x, z)) });
    const iron = castIron();
    // only the old loft buildings take the cast-iron front
    B.parts[0].group.traverse(o => { if (o.isMesh && o.name === 'Building walls') { o.material = iron; o.castShadow = o.receiveShadow = true; } });
    [...B.parts[0].group.children].forEach(o => { if (!/Building (walls|roofs)/.test(o.name)) B.parts[0].group.remove(o); });

    const root = new T.Group(); root.rotation.y = SG; root.name = 'Spring Street'; S.add(root);
    const W = (x, y, z) => { const p = toW(x, z); return [p[0], y, p[1]]; };
    const R = rng(2022);
    const A = workshop(root);
    const paint = std('#ffffff', .4, .2), glass = std('#ffffff', .1, .7), tyre = std('#ffffff', .9), lampM = emis('#ffffff', 1.2), redM = emis('#ffffff', .8), ironK = std('#ffffff', .55, .35), stone = std('#ffffff', .85);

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
    // vault-light panels in the sidewalks (glass lenses in iron)
    const vaultT = canvasTex(256, 256, g => { g.fillStyle = '#4d4b47'; g.fillRect(0, 0, 256, 256); for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.fillStyle = '#9ab0b4'; g.beginPath(); g.arc(x, y, 5, 0, tau); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, tau); g.fill(); } });
    vaultT.wrapS = vaultT.wrapT = T.RepeatWrapping; vaultT.repeat.set(6, 1);
    const vaultM = std('#ffffff', .35, .4, { map: vaultT });
    for (const [x0, x1, zf, dir] of [[-29, -16, NF, 1], [10, 30, NF, 1], [-28, -14, SF, -1], [2, 9, SF, -1]]) { const v = new T.Mesh(new T.PlaneGeometry(x1 - x0, 1.2), vaultM); v.rotation.x = -Math.PI / 2; v.position.set((x0 + x1) / 2, .17, zf + dir * 2.1); v.receiveShadow = true; root.add(v); }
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
    // sidewalk shed (scaffold) on the Mercer end of the south side
    { const x0 = 12, x1 = 29, zf = SF, z1 = CS + .3; A.box(std('#ffffff', .8), '#2f5a3a', (x0 + x1) / 2, 3.25, (zf + z1) / 2, x1 - x0, .25, zf - z1); A.box(std('#ffffff', .8), '#2f5a3a', (x0 + x1) / 2, 3.65, z1 + .05, x1 - x0, .7, .06);
      for (let x = x0; x <= x1; x += 2.4) { A.box(ironK, '#3f6a48', x, 1.6, z1 + .1, .12, 3.2, .12); A.box(ironK, '#3f6a48', x, 1.6, zf - .3, .12, 3.2, .12); } }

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

    // ---------------- traffic: stopped, wrecked, parked
    const vmats = { paint, glass, tyre, lamp: lampM, red: redM };
    const parked = [[-26, CS - 1.1, 0, '#2d3a4f'], [-20.5, CS - 1.1, 0, '#c9c6bf'], [-2, CS - 1.1, 0, '#1b1c1f'], [3.5, CS - 1.1, 0, '#7d1f1f'], [33, CS - 1.1, 0, '#44515a']];
    vehicles(A, [
      ...parked.map(([x, z, ry, col]) => ({ x, z, ry, col })),
      { x: 6.5, z: 2.0, ry: .25, col: '#f2b51d', taxi: 1, crushed: 1 },                 // a cab the arms came down on
      { x: 22, y: 1.55, z: -1.6, ry: .6, col: '#e9e7e2', kind: 'suv', rz: Math.PI },   // upside down
      { x: 29, z: 1.5, ry: -.12, col: '#f2b51d', taxi: 1 },
      { x: -44, z: 1.2, ry: 0, col: '#f2b51d', taxi: 1 }, { x: -50, z: -1.3, ry: .03, col: '#3a3f46' },
    ], vmats);
    // the car the invisible thing throws at the start
    const thrownCar = new T.Group(); root.add(thrownCar);
    { const tA = workshop(thrownCar); vehicles(tA, [{ x: 0, z: 0, ry: 0, col: '#8b8f94' }], vmats); tA.finish(); thrownCar.children.forEach(o => { o.position.y -= .75; }); }

    // ---------------- the bus (two halves)
    const busL = busHalf(-1), busR = busHalf(1); root.add(busL, busR);
    S.label('The bus', ...W(-30, 4.5, 0));

    // ---------------- the lamp pole Strange tears out, and the stump it leaves
    const LP = [-3, CN + .45];
    const pole = lampPole(); root.add(pole);
    const stump = new T.Mesh(new T.CylinderGeometry(.16, .22, .5, 8), std('#585c60', .5, .5)); stump.position.set(LP[0], .25, LP[1]); root.add(stump);

    // ---------------- Gargantos
    const G = buildGargantos(S, root);
    S.label('Gargantos', ...W(14, 20, .5));
    const BC = V(14, 9.5, .6);
    // arm bases on the underside ring, in body space (forward = +z)
    const ARM = [25, -25, 70, -70, 130, -130, 180, 100].map(d => d * Math.PI / 180);

    // ---------------- cast
    const shown = (f, v) => { if (f) f.visible = v; };
    const tuxStand = tuxedo(fig(S, root, 'civilian', -9.3, TER.y + .06, TER.z0 + .8, { outfit: 'tailored', ry: Math.PI, pose: 'watch' }));
    const tuxJump = tuxedo(fig(S, root, 'civilian', 0, 0, 0, { outfit: 'tailored', pose: 'fall' }));
    const strFly = fig(S, root, 'strange', 0, 0, 0, { pose: 'fly' });
    const STR = V(-11, 0, .6);
    const strCast = fig(S, root, 'strange', STR.x, 0, STR.z, { pose: 'cast', ry: Math.PI / 2 });
    const wong = fig(S, root, 'wong', -15.5, 0, -2.2, { pose: 'cast', ry: Math.PI / 2 + .15 });
    const amRun = america(S, root, 0, 0, 1.8, { pose: 'run', ry: -Math.PI / 2 });
    const amHide = america(S, root, -14.6, 0, 1.9, { pose: 'crouch', ry: Math.PI / 2 - .3 });
    // Christine and the wedding guests at the parapet
    const bride = fig(S, root, 'civilian', -8.1, TER.y + .06, TER.z0 + .85, { outfit: 'mj', ry: Math.PI, pose: 'watch' });
    repaint(bride, { '#282b39': std('#f6f3ee', .7), '#161922': std('#f6f3ee', .7) });
    if (bride) { const dress = new T.Mesh(new T.ConeGeometry(.42, 1.0, 16, 1, true), std('#f6f3ee', .7)); dress.position.y = .5; bride.add(dress); }
    const guests = [];
    for (let i = 0; i < 11; i++) {
      const gx = lerp(TER.x0 + .5, TER.x1 - .5, (i % 6) / 5) + (R() - .5) * .3, gz = TER.z0 + .8 + Math.floor(i / 6) * 1.3 + R() * .4;
      if (Math.abs(gx + 9.3) < .5 && gz < TER.z0 + 1.4) continue;
      const f = fig(S, root, 'civilian', gx, TER.y + .06, gz, { outfit: i % 3 ? 'tailored' : 'mj', ry: Math.PI + (R() - .5) * .6, pose: i % 4 === 0 ? 'gesture' : 'watch' });
      if (f && i % 3 === 0) repaint(f, { '#282b39': std(['#7a2a3a', '#2a4a6a', '#c8a27a', '#1c4a3a'][i % 4], .6) });
      guests.push(f);
    }
    // people running from it
    const runners = [];
    for (let i = 0; i < 16; i++) {
      const lane = [CN - 1.4, CS + 1.5, CN - .6, CS + .8, 1.0][i % 5], f = fig(S, root, 'civilian', 0, 0, lane, { outfit: ['casual', 'tailored', '', 'student', ''][i % 5], pose: 'run', ry: -Math.PI / 2, phase: R() * 6 });
      runners.push({ f, x0: 4 - R() * 10, v: 3.6 + R() * 1.6, ph: R() * 20, lane });
    }
    // people who stopped to look, at Greene and Mercer
    for (let i = 0; i < 12; i++) {
      const west = i < 7, x = west ? -38 - R() * 6 : 44 + R() * 5, z = (R() - .5) * 12;
      fig(S, root, 'civilian', x, 0, z, { ry: west ? Math.PI / 2 : -Math.PI / 2, pose: R() < .4 ? 'gesture' : 'watch', outfit: ['casual', '', 'tailored', 'student'][i % 4] });
    }
    S.label('Spring Street', ...W(-52, 6, .5));
    S.label('Greene Street', ...W(-37, 8, -18));
    S.label('Mercer Street', ...W(42, 8, -18));

    // ---------------- spells
    const spellG = (col, r, spin) => { const g = new T.Group(); root.add(g); K.spell({ add: o => g.add(o), up: f => S.up(f) }, 0, 0, 0, r, { col, spin }); g.visible = false; return g; };
    const saw = spellG('#ff8a24', 2.1, 9); saw.position.set(STR.x + 1.4, 2.0, STR.z); saw.rotation.y = Math.PI / 2;
    const reveal = spellG('#ff9a30', 2.6, 1.6); reveal.position.set(STR.x + 1.1, 2.3, STR.z); reveal.rotation.y = Math.PI / 2;
    const lift = spellG('#ffa040', 1.2, 2.5);
    const portal = new T.Group(); root.add(portal); portal.position.set(-19.5, 1.25, -2.2); portal.rotation.y = Math.PI / 2;
    { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i / n * tau, r = 1.25 + (Math.random() - .5) * .1; p.set([Math.cos(a) * r, Math.sin(a) * r, 0], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); portal.add(new T.Points(g, new T.PointsMaterial({ color: '#ffb040', size: .09, map: K.dotTex || null, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))); portal.add(K.glow({ add: o => portal.add(o) }, '#ff9a30', 4, 0, 0, 0, .5)); }
    // spell whips: glowing tubes, rewritten every frame
    const whipM = new T.MeshBasicMaterial({ color: '#ff8a1c', transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const whips = [0, 1, 2].map(() => { const w = liveTube(28, 6, whipM, '#ffa53a', '#ffa53a'); w.mesh.castShadow = false; root.add(w.mesh); return w; });
    // ichor when the pole goes in; dust and grit where arms hit the street
    const burstN = 600, burstG = new T.BufferGeometry(), burstP = new Float32Array(burstN * 3), burstV = [];
    for (let i = 0; i < burstN; i++) burstV.push(V(Math.random() - .5, Math.random() * .8, Math.random() - .5).normalize().multiplyScalar(2 + Math.random() * 7));
    burstG.setAttribute('position', new T.BufferAttribute(burstP, 3));
    const burst = new T.Points(burstG, new T.PointsMaterial({ color: '#c7d24a', size: .3, map: K.dotTex, transparent: true, opacity: .9, depthWrite: false })); burst.frustumCulled = false; root.add(burst);
    const dustN = 900, dustG = new T.BufferGeometry(), dustP = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) { const a = Math.random() * tau, r = 3 + Math.random() * 12; dustP.set([16 + Math.cos(a) * r, Math.random() * 4, .5 + Math.sin(a) * r * .45], i * 3); }
    dustG.setAttribute('position', new T.BufferAttribute(dustP, 3));
    const dust = new T.Points(dustG, new T.PointsMaterial({ color: '#cfc4b0', size: 2.4, map: K.smokeTex || null, transparent: true, opacity: .22, depthWrite: false })); root.add(dust);
    // the severed arm
    const cutArm = liveTube(30, 14, G.skin, '#56653a', '#d3c6a0', 3); root.add(cutArm.mesh);
    { const pts = []; for (let i = 0; i < 30; i++) { const u = i / 29; pts.push(V(4 + u * 7.5, .35 + Math.sin(u * 9) * .08, 3.4 - Math.sin(u * 4.2) * 1.6 + u * .4)); } cutArm.update(pts, u => lerp(.55, .07, u), V(0, -1, 0)); }

    A.finish();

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
      const d = V(.18, .32, 1).normalize(), tip = V(0, .3, 2.6).addScaledVector(d, 1.2);
      const m = new T.Matrix4().compose(tip, new T.Quaternion().setFromUnitVectors(up, d), V(1, 1, 1));
      return G.body.matrix.clone().multiply(m);
    };
    const poleAim = () => { const p = V(-5, 6.6, -1.2), eyeL = bodyToLocal(V(0, .3, 2.6)); return new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(up, p.clone().sub(eyeL).normalize()), V(1, 1, 1)); };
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
      G.body.position.set(BC.x - lunge + shake, lerp(BC.y + bob, 3.9, dead), BC.z + Math.sin(t * .7) * .3 * (1 - dead));
      G.body.rotation.set(0, -Math.PI / 2 + Math.sin(t * .5) * .12 * (1 - dead), 0); G.body.rotation.x = 0;
      G.body.rotateX(lerp(-.05 + Math.sin(t * .9) * .04, .55, dead)); G.body.rotateZ(lerp(0, .18, dead) + shake * .1);
      G.body.updateMatrix();
      // --- eye: tracks Strange (or America before he lands), blinks; fixed once stabbed
      const tgtL = t < 5 ? V(lerp(8, -14, sat(t / 5.5)), 1.4, 1.8) : V(STR.x, 1.6, STR.z);
      if (t < 30.4) { root.updateMatrixWorld(); const wt = root.localToWorld(tgtL.clone()); G.eyeG.lookAt(wt); }
      const blink = (t % 5.3) < .2 ? 1 : 0, shut = t > 30.4 ? .55 + .45 * ss(31, 34, t) : blink;
      G.lidU.rotation.x = lerp(-.78, 0, shut); G.lidL.rotation.x = lerp(.85, 0, shut);
      // --- mouth
      const roar = Math.max(ss(6.4, 7, t) * (1 - ss(8, 8.8, t)), ss(10.4, 10.9, t) * (1 - ss(11.6, 12.4, t)), ss(23.2, 23.6, t) * (1 - ss(24.2, 25, t)), ss(30.4, 30.7, t) * (1 - ss(31.4, 33, t)));
      G.jawL.position.y = -.1 - roar * .9; G.jawU.position.y = .05 + roar * .25; G.mouth.scale.set(1 + roar * .15, 1 + roar * .9, 1);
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
      const bodyBottom = bodyToLocal(V(0, -3.2, 0));
      for (let i = 0; i < 8; i++) {
        const a = ARM[i], ph = i * 1.7;
        const base = bodyToLocal(V(Math.sin(a) * 2.5, -2.9, Math.cos(a) * 2.5));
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
        if (dead > 0) { const lim = base.clone().addScaledVector(out, 12 + (i % 3) * 3); lim.y = .3; lim.z = Math.max(NF + .8, Math.min(SF - .8, lim.z)); tip = tip.clone().lerp(lim, dead); arch = lerp(arch, .8, dead); }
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
        w.mesh.visible = on; if (!on) return;
        const pts = []; for (let k = 0; k < 28; k++) { const u = k / 27; const p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * sag + Math.sin(u * 14 - t * 9 + ph) * .12 * Math.sin(u * Math.PI); pts.push(p); }
        w.update(pts, () => .075, V(0, 1, 0));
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
      if (burst.visible) { const eyeL = bodyToLocal(V(0, .6, 4.6)); for (let i = 0; i < burstN; i++) { const v = burstV[i]; burstP[i * 3] = eyeL.x + v.x * bt - 2.2 * bt; burstP[i * 3 + 1] = eyeL.y + v.y * bt - 4.9 * bt * bt; burstP[i * 3 + 2] = eyeL.z + v.z * bt; } burstG.attributes.position.needsUpdate = true; burst.material.opacity = .9 * (1 - bt / 1.6); }
      dust.material.opacity = .1 + .14 * vis + .2 * ss(32, 34.5, t) * (1 - ss(38, 44, t));
      // --- runners flee west, away from it
      for (const r of runners) if (r.f) { const x = r.x0 - ((t * r.v + r.ph * r.v) % 52); r.f.position.x = x; r.f.visible = x > -46; }
    });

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
      aerial: [[-6, 64, 9], [8, 0, .5], 42],
      terrace2: [[-8.6, 9.9, 1.4], [-9.4, 8.6, 14], 50],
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
