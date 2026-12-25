// 616 NYC • Daredevil: Born Again (2025-26). Hell's Kitchen.
// This file holds the Hell's Kitchen kit (window.HK: grid frame, instanced workshop, walk-ups, fire escapes,
// street furniture, cars, Task Force officers, posed figures, planned camera loop) that scenes/josie.js
// also uses, and the 'kitchen' scene: Mayor Fisk's curfew night at Tenth Avenue and West 47th Street.
// Local frame: metres, +x east along the streets, +z south along the avenues, y up, origin at the
// centre of the intersection.
(() => {
  'use strict';
  const { T, std, rng, cv, tex, C } = K;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (...p) => new T.Vector3(...p);
  const GRID = K.GRID;
  const sm = x => x * x * (3 - 2 * x);
  const white = '#ffffff';

  // ---------------------------------------------------------------- textures (built once per page)
  const TX = {};
  function once(key, fn) { if (!TX[key]) TX[key] = K.shared(fn()); return TX[key]; }
  // Light bricks and dark mortar, so instance colour picks the brick: red, brown, painted cream.
  const brickMap = () => once('brick', () => tex(cv(512, 512, g => {
    const R = rng(48);
    g.fillStyle = '#6c6866'; g.fillRect(0, 0, 512, 512);
    const rows = 36, cols = 12, h = 512 / rows, w = 512 / cols;
    for (let i = 0; i < rows; i++) for (let j = -1; j <= cols; j++) {
      const x = (j + (i % 2) * .5) * w, y = i * h, l = 74 + R() * 22, sat = 4 + R() * 9;
      g.fillStyle = `hsl(${12 + R() * 16},${sat}%,${l}%)`;
      g.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
      if (R() < .12) { g.fillStyle = 'rgba(30,20,15,.18)'; g.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4); }
    }
    for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? 'rgba(20,14,10,.10)' : 'rgba(255,250,240,.08)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
    // soot streaks running down from sills
    for (let i = 0; i < 26; i++) { const x = R() * 512, gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(10,8,6,.0)'); gr.addColorStop(.5, 'rgba(10,8,6,.10)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + R() * 18, 512); }
  })));
  // Two more bonds so neighbouring buildings differ: a common bond with dark-glazed header courses and
  // grey mortar, and an old painted brick with the paint flaking back to red.
  const brickMap2 = () => once('brick2', () => tex(cv(512, 512, g => {
    const R = rng(91);
    g.fillStyle = '#4e4b49'; g.fillRect(0, 0, 512, 512);
    const rows = 40, h = 512 / rows;
    for (let i = 0; i < rows; i++) {
      const header = i % 6 === 0, cols = header ? 24 : 12, w = 512 / cols;
      for (let j = -1; j <= cols; j++) {
        const x = (j + (i % 2) * .5) * w, l = header ? 48 + R() * 14 : 70 + R() * 24;
        g.fillStyle = `hsl(${8 + R() * 22},${header ? 14 : 6 + R() * 10}%,${l}%)`;
        g.fillRect(x + 1.6, i * h + 1.6, w - 3.2, h - 3.2);
        if (R() < .07) { g.fillStyle = 'rgba(255,240,220,.12)'; g.fillRect(x + 1.6, i * h + 1.6, w - 3.2, h - 3.2); }
      }
    }
    for (let i = 0; i < 14000; i++) { g.fillStyle = i % 2 ? 'rgba(15,10,8,.12)' : 'rgba(255,250,240,.06)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
    for (let i = 0; i < 10; i++) { const x = R() * 512, y = R() * 512, r = 30 + R() * 70, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(25,18,12,.16)'); q.addColorStop(1, 'rgba(25,18,12,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  })));
  const brickMap3 = () => once('brick3', () => tex(cv(1024, 1024, g => {
    const R = rng(23), N = 1024, rows = 72, cols = 24, h = N / rows, w = N / cols;
    // coursed red brick underneath
    g.fillStyle = '#6a625c'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < rows; i++) for (let j = -1; j <= cols; j++) { g.fillStyle = `hsl(${10 + R() * 14},${30 + R() * 16}%,${30 + R() * 12}%)`; g.fillRect((j + (i % 2) * .5) * w + 1.3, i * h + 1.3, w - 2.6, h - 2.6); }
    // the old paint, on its own layer: cream, with the coursing still showing through as faint joints
    const P = document.createElement('canvas'); P.width = P.height = N; const q = P.getContext('2d');
    q.fillStyle = '#ddd5c6'; q.fillRect(0, 0, N, N);
    q.fillStyle = 'rgba(90,80,70,.22)'; for (let i = 0; i <= rows; i++) q.fillRect(0, i * h - .8, N, 1.6);
    for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) q.fillRect((j + (i % 2) * .5) * w - .7, i * h, 1.4, h);
    for (let i = 0; i < 30000; i++) { q.fillStyle = i % 2 ? 'rgba(60,50,40,.07)' : 'rgba(255,255,250,.08)'; q.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 3); }
    // flaking: a few large irregular patches, each a cluster of soft blobs plus whole bricks lifted at the ragged edge
    q.globalCompositeOperation = 'destination-out';
    const wrap = (fn, x, y) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) fn(x + dx, y + dy); };
    for (let k = 0; k < 4; k++) {
      const cx = R() * N, cy = R() * N, rx = 50 + R() * 110, ry = 30 + R() * 70;
      for (let i = 0; i < 70; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()), x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, r = 8 + R() * 22 * (1.2 - d);
        wrap((X, Y) => { const gr = q.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.6, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(X - r, Y - r, 2 * r, 2 * r); }, x, y);
      }
      for (let i = 0; i < 34; i++) {
        const a = R() * 6.283, d = .8 + R() * .5, row = Math.floor((cy + Math.sin(a) * ry * d) / h), col = Math.floor((cx + Math.cos(a) * rx * d) / w - (row % 2) * .5);
        q.fillStyle = `rgba(0,0,0,${.5 + R() * .5})`;
        wrap((X, Y) => q.fillRect(X, Y, w - 1, h - 1), (col + (row % 2) * .5) * w + .5, row * h + .5);
      }
    }
    q.globalCompositeOperation = 'source-over';
    g.drawImage(P, 0, 0);
    // grime and soot running down
    for (let i = 0; i < 40; i++) { const x = R() * N, y = R() * N, wd = 8 + R() * 26, ln = 160 + R() * 420, gr = g.createLinearGradient(0, y, 0, y + ln); gr.addColorStop(0, 'rgba(30,24,18,.22)'); gr.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = gr; g.fillRect(x, y, wd, ln); if (y + ln > N) g.fillRect(x, y - N, wd, ln); }
  })));
  // Lit rooms seen through a window: a few kinds of interior, so a facade never reads as evenly lit panels.
  const winMap = i => once('win' + i, () => tex(cv(64, 96, g => {
    const R = rng(300 + i), gr = (a, b) => { const q = g.createLinearGradient(0, 0, 0, 96); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    const kind = i % 7;
    g.fillStyle = kind === 3 ? gr('#24314f', '#0d1120') : kind === 4 ? gr('#eef3f2', '#a9b4b0') : gr('#ffe2b0', '#9a5a2a'); g.fillRect(0, 0, 64, 96);
    if (kind === 0 || kind === 5) { const q = g.createRadialGradient(20 + R() * 24, 22, 2, 32, 30, 40); q.addColorStop(0, 'rgba(255,250,230,.9)'); q.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 96); }
    if (kind === 0) { g.fillStyle = 'rgba(40,22,12,.85)'; g.fillRect(0, 70, 64, 26); g.fillRect(8, 60, 30, 12); }          // sofa back, shelf
    if (kind === 1 || kind === 6) { g.fillStyle = kind === 1 ? '#d9c39a' : '#e8e2d2'; const n = kind === 1 ? 60 : 30; for (let y = 0; y < n; y += 4) g.fillRect(0, y, 64, 2.6); }   // blinds part-way down
    if (kind === 2) { g.fillStyle = '#5a1a14'; g.fillRect(0, 0, 18, 96); g.fillRect(46, 0, 18, 96); g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 2; x < 64; x += 6) if (x < 18 || x > 46) g.fillRect(x, 0, 2, 96); }   // curtains
    if (kind === 3) { const q = g.createRadialGradient(40, 56, 2, 40, 56, 34); q.addColorStop(0, 'rgba(150,200,255,.95)'); q.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 96); g.fillStyle = '#05070c'; g.fillRect(0, 74, 64, 22); }   // TV glow
    if (kind === 4) { g.fillStyle = '#6a7270'; g.fillRect(0, 0, 64, 20); g.fillRect(0, 62, 64, 34); g.fillStyle = '#fff'; g.fillRect(4, 22, 56, 3); }   // kitchen, fluorescent
    if (kind === 5) { g.fillStyle = '#14100c'; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(32 + (R() - .5) * 30, 66 + R() * 10, 3 + R() * 5, 9 + R() * 8, (R() - .5) * 1.4, 0, 7); g.fill(); } g.fillRect(22, 82, 20, 14); }   // plant on the sill
    if (kind === 6) { g.fillStyle = 'rgba(20,12,8,.8)'; g.beginPath(); g.ellipse(36, 60, 9, 11, 0, 0, 7); g.fill(); g.fillRect(24, 68, 24, 28); }   // someone at the window
  })));
  const sootMap = () => once('soot', () => tex(cv(32, 128, g => {
    const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 128);
    const h = g.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 32, 128);
  })));
  const stoneMap = () => once('stone', () => tex(cv(256, 256, g => {
    const R = rng(9);
    g.fillStyle = '#8f8b85'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `hsl(35,6%,${68 + R() * 12}%)`; g.fillRect(j * 64 + (i % 2) * 32 + 1, i * 32 + 1, 62, 30); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)'; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  })));
  const tinMap = () => once('tin', () => tex(cv(128, 128, g => {   // pressed-tin ceiling
    g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 32 + 16, y = j * 32 + 16, r = g.createRadialGradient(x - 3, y - 3, 1, x, y, 15);
      r.addColorStop(0, '#e2dccf'); r.addColorStop(1, '#8a8478'); g.fillStyle = r; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
      g.strokeStyle = '#7d776c'; g.strokeRect(i * 32 + 1, j * 32 + 1, 30, 30);
    }
  })));
  const floorMap = () => once('floor', () => tex(cv(256, 256, g => {     // old hex tile with grime
    const R = rng(3);
    g.fillStyle = '#3b3633'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 270; y += 9) for (let x = 0; x < 270; x += 10) { g.fillStyle = R() < .1 ? '#2a2422' : `hsl(30,8%,${58 + R() * 14}%)`; g.beginPath(); g.arc(x + (y / 9 % 2) * 5, y, 4.3, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(20,14,10,.12)'; g.beginPath(); g.arc(R() * 256, R() * 256, 10 + R() * 30, 0, 7); g.fill(); }
  })));
  const woodMap = () => once('wood', () => tex(cv(256, 256, g => {
    const R = rng(5);
    g.fillStyle = '#5b3a24'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${20 + R() * 40},${10 + R() * 20},5,${.2 + R() * .3})`; g.lineWidth = 1 + R() * 2; const y = R() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + R() * 8 - 4, 170, y + R() * 8 - 4, 256, y); g.stroke(); }
  })));

  // A material whose texture is laid out in grid-aligned world metres (facades, floors), so one
  // instanced material tiles correctly on boxes of every size.
  function gridUV(mat, tile) {
    const c = Math.cos(GRID).toFixed(5), s = Math.sin(GRID).toFixed(5), ns = (-Math.sin(GRID)).toFixed(5);
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      {
      #ifdef USE_INSTANCING
        mat4 gm_ = modelMatrix * instanceMatrix;
      #else
        mat4 gm_ = modelMatrix;
      #endif
        vec3 gp_ = (gm_ * vec4(position, 1.)).xyz, gn_ = normalize(mat3(gm_) * normal);
        float lx_ = dot(gp_.xz, vec2(${c}, ${ns})), lz_ = dot(gp_.xz, vec2(${s}, ${c}));
        float nx_ = abs(dot(gn_.xz, vec2(${c}, ${ns})));
        vec2 q_ = abs(gn_.y) > .6 ? vec2(lx_, lz_) : nx_ > .6 ? vec2(lz_, gp_.y) : vec2(lx_, gp_.y);
        vUv = q_ / ${tile.toFixed(3)};
      }`);
    };
    mat.customProgramCacheKey = () => 'hk-grid-' + tile;
    return mat;
  }
  const textCache = new Map();
  // Canvas text: bg null = transparent. font like 'bold 80px Arial'. Returns a texture.
  function label(str, o = {}) {
    const key = JSON.stringify([str, o]);
    if (textCache.has(key)) return textCache.get(key);
    const W = o.W || 512, H = o.H || 128;
    const t = K.shared(tex(cv(W, H, g => {
      if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
      if (o.draw) { o.draw(g, W, H); return; }
      g.font = o.font || `bold ${Math.floor(H * .62)}px Arial, Helvetica, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.blur || 18; }
      g.fillStyle = o.ink || '#fff';
      const lines = String(str).split('\n'), lh = H / lines.length;
      lines.forEach((l, i) => g.fillText(l, W / 2, lh * (i + .54), W * .94));
      if (o.glow) { g.shadowBlur = 0; g.fillStyle = o.core || '#fff'; g.globalAlpha = .55; lines.forEach((l, i) => g.fillText(l, W / 2, lh * (i + .54), W * .94)); }
    })));
    textCache.set(key, t);
    return t;
  }

  // ---------------------------------------------------------------- grid frame
  function frame(I0) {
    const O = new T.Matrix4().makeRotationY(GRID).setPosition(I0[0], 0, I0[1]);
    const w = (x, y, z) => V(x, y, z).applyMatrix4(O);
    return { O, I0, w, wa: (x, y, z) => w(x, y, z).toArray(), ry: a => a + GRID };
  }

  // ---------------------------------------------------------------- workshop: one draw per geometry+finish
  function workshop(S, O, opt = {}) {
    let parent = O.clone();
    const groups = new Map(), mats = new Map();
    const G = {
      cube: new T.BoxGeometry(), drum: new T.CylinderGeometry(1, 1, 1, 14), hex: new T.CylinderGeometry(1, 1, 1, 6),
      egg: new T.SphereGeometry(1, 14, 10), dome: new T.SphereGeometry(1, 14, 7, 0, PI * 2, 0, half),
      plane: new T.PlaneGeometry(), cone: new T.CylinderGeometry(.02, 1, 1, 14), tube: new T.CylinderGeometry(1, 1, 1, 8, 1, true)
    };
    const M = {
      matte: std(white, .86), paint: std(white, .55, .05), metal: std(white, .38, .72), iron: std(white, .62, .55),
      glass: std(white, .22, .05, { envMapIntensity: .6 }), pane: std(white, .3, 0, { envMapIntensity: .08 }), enamel: std(white, .28, .15), rubber: std(white, .92),
      lit: new T.MeshBasicMaterial({ color: white }),
      see: std(white, .05, .1, { transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 1.5 }),
      brick: gridUV(std(white, .9, 0, { map: brickMap(), bumpMap: brickMap(), bumpScale: .045 }), 2.4),
      brick2: gridUV(std(white, .88, 0, { map: brickMap2(), bumpMap: brickMap2(), bumpScale: .05 }), 2.7),
      brick3: gridUV(std(white, .7, 0, { map: brickMap3(), bumpMap: brickMap3(), bumpScale: .03 }), 4.8),
      stone: gridUV(std(white, .82, 0, { map: stoneMap(), bumpMap: stoneMap(), bumpScale: .02 }), 1.6),
      tin: gridUV(std(white, .45, .4, { map: tinMap(), bumpMap: tinMap(), bumpScale: .03 }), .6),
      tile: gridUV(std(white, .35, 0, { map: floorMap() }), 1.3),
      wood: std(white, .5, 0, { map: woodMap() }),
      wet: std(white, .12, .3),
    };
    const matrix = (x, y, z, w, h, d, a, b, c) => new T.Matrix4().makeRotationFromEuler(new T.Euler(a, b, c, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = parent; parent = parent.clone().multiply(matrix(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); parent = prev; }
    function part(g, m, col, tr) {
      const k = g.uuid + '/' + m.uuid;
      if (!groups.has(k)) groups.set(k, { g, m, list: [] });
      groups.get(k).list.push([parent.clone().multiply(tr), typeof col === 'object' ? col : C(col)]);
    }
    const box = (col, x, y, z, w, h, d, m = M.matte, rx = 0, ry = 0, rz = 0) => part(G.cube, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (col, x, y, z, r, h, m = M.matte, rx = 0, rz = 0, g = G.drum, ry = 0) => part(g, m, col, matrix(x, y, z, r, h, r, rx, ry, rz));
    const oval = (col, x, y, z, w, h, d, m = M.matte, rx = 0, ry = 0, rz = 0) => part(G.egg, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    function rod(col, a, b, r, m = M.metal, g = G.drum) {
      const A = V(...a), B = V(...b), u = B.clone().sub(A);
      const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.clone().normalize());
      part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), q, V(r, u.length(), r)));
    }
    // A flat textured card (sign, poster, decal). Faces +z in the current frame.
    function card(map, x, y, z, w, h, o = {}) {
      const key = map.uuid + (o.lit ? 'L' : 'S') + (o.add ? 'A' : '') + (o.k || 1);
      if (!mats.has(key)) mats.set(key, o.lit
        ? new T.MeshBasicMaterial({ map, transparent: true, depthWrite: !o.add, blending: o.add ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide, toneMapped: !o.raw, fog: !o.add })
        : std(white, o.rough ?? .7, 0, { map, transparent: true, alphaTest: .35, side: T.DoubleSide, emissiveMap: o.k ? map : null, emissive: o.k ? C('#ffffff') : C('#000'), emissiveIntensity: o.k || 0 }));
      part(G.plane, mats.get(key), o.col || white, matrix(x, y, z, w, h, 1, o.rx || 0, o.ry || 0, o.rz || 0));
    }
    function finish(shadow = true) {
      const out = [];
      for (const { g, m, list } of groups.values()) {
        const mesh = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, b); });
        mesh.castShadow = shadow && !m.isMeshBasicMaterial && !m.transparent;
        mesh.receiveShadow = shadow && !m.isMeshBasicMaterial;
        if (m.transparent) mesh.renderOrder = 2;
        mesh.frustumCulled = false;
        S.add(mesh); out.push(mesh);
      }
      groups.clear();
      return out;
    }
    const count = () => { let n = 0; for (const { g, list } of groups.values()) n += (g.index ? g.index.count : g.attributes.position.count) / 3 * list.length; return n; };
    return { at, box, cyl, rod, oval, card, part, finish, count, M, G, get parent() { return parent; } };
  }

  // ---------------------------------------------------------------- buildings
  // A pre-war walk-up on a rectangular lot. Local box x0..x1, z0..z1; faces: which sides get the
  // street treatment ('n' faces -z, 's' faces +z, 'w' faces -x, 'e' faces +x).
  function walkup(A, o) {
    const R = rng(o.seed || 7), M = A.M;
    const { x0, x1, z0, z1 } = o, W = x1 - x0, Dp = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const gh = o.ground ?? 4.3, fh = o.storey ?? 3.05, n = o.floors ?? 5, H = gh + fh * (n - 1), top = H + (o.parapet ?? .9);
    const brick = o.brick || '#8a4632', trim = o.trim || '#d8cfbf', sill = o.sill || '#b9ae9c', frameC = o.frame || '#ece6da';
    const y0 = o.solidFrom || 0, BM = [M.brick, M.brick2, M.brick3][o.brickStyle || 0];
    A.box(brick, cx, (top + y0) / 2, cz, W, top - y0, Dp, BM);
    // roof: tar, coping, bulkhead, chimneys, vents
    A.box('#2c2b2a', cx, H + .05, cz, W - .5, .1, Dp - .5, M.matte);
    for (const s of sides) { A.box(sill, cx, top + .06, s > 0 ? z1 - .15 : z0 + .15, W + .04, .12, .34, M.stone); A.box(sill, s > 0 ? x1 - .15 : x0 + .15, top + .06, cz, .34, .12, Dp, M.stone); }
    if (!o.noBulkhead) {
      const bx = o.bulk?.[0] ?? cx + W * .18, bz = o.bulk?.[1] ?? cz + Dp * .2;
      A.box(brick, bx, H + 1.35, bz, 2.6, 2.7, 3.4, M.brick); A.box('#3a3836', bx, H + 2.75, bz, 2.9, .12, 3.7, M.matte);
      if (!o.bulkOpen) A.box('#4a4f52', bx - 1.31, H + 1.1, bz + .4, .06, 2.05, .95, M.paint);
    }
    for (let i = 0; i < 2 + (R() * 3 | 0); i++) { const x = x0 + 1 + R() * (W - 2), z = z0 + 1 + R() * (Dp - 2); A.box(brick, x, top + .5, z, .7, 1.4, .5, M.brick); A.box('#58534e', x, top + 1.25, z, .8, .1, .6, M.matte); }
    for (let i = 0; i < 3; i++) { const x = x0 + 1.5 + R() * (W - 3), z = z0 + 1.5 + R() * (Dp - 3); A.cyl('#8c9194', x, H + .5, z, .18, 1, M.metal); A.cyl('#8c9194', x, H + 1.05, z, .26, .12, M.metal); }
    if (o.ac) for (let i = 0; i < o.ac; i++) { const x = x0 + 2 + R() * (W - 4), z = z0 + 2 + R() * (Dp - 4); A.box('#9a9d9c', x, H + .55, z, 1.2, 1, .9, M.paint); A.cyl('#2a2c2e', x, H + 1.06, z, .38, .04, M.metal); }
    if (o.tank) watertank(A, o.tank[0], H, o.tank[1], R);
    // facades
    const faces = o.faces || [];
    for (const f of faces) {
      const side = typeof f === 'string' ? f : f.side, fo = typeof f === 'object' ? f : {};
      const len = side === 'n' || side === 's' ? W : Dp;
      // u along the face from left to right as seen from outside; place(u, y, out) -> local
      const place = (u, y, d) => side === 's' ? [x0 + u, y, z1 + d] : side === 'n' ? [x1 - u, y, z0 - d] : side === 'w' ? [x0 - d, y, z0 + u] : [x1 + d, y, z1 - u];
      const ry = side === 's' ? 0 : side === 'n' ? PI : side === 'w' ? -half : half;
      const bays = fo.bays || Math.max(2, Math.round(len / 2.35));
      const step = len / bays;
      // ground floor
      if (fo.shop !== false) storefront(A, place, ry, len, gh, R, { ...(o.shop || {}), ...(fo.shop || {}) });
      // belt course and cornice
      { const [x, , z] = place(len / 2, 0, .06); A.at(x, 0, z, ry, () => { A.box(trim, 0, gh + .12, 0, len + .1, .25, .16, M.stone); }); }
      { const [x, , z] = place(len / 2, 0, 0); A.at(x, 0, z, ry, () => {
        if (o.cornice !== false) {
          A.box(o.corniceC || '#5c534b', 0, H + .35, .32, len + .7, .45, .64, M.paint);
          A.box(o.corniceC || '#5c534b', 0, H + .65, .38, len + .9, .18, .76, M.paint);
          A.box(o.corniceC || '#5c534b', 0, H - .05, .14, len + .4, .35, .28, M.paint);
          for (let u = -len / 2 + .5; u <= len / 2 - .4; u += step / 2) A.box(o.corniceC || '#5c534b', u, H + .05, .3, .18, .55, .5, M.paint);
        }
      }); }
      // weathering: repointed patches of slightly different brick, soot under the cornice and down from sills
      for (let i = 0; i < 3 + (R() * 4 | 0); i++) {
        const u = 1 + R() * (len - 2), y = gh + .5 + R() * (H - gh - 1.5), [x, , z] = place(u, 0, 0), pw = .8 + R() * 2.4, ph = .5 + R() * 1.6;
        A.at(x, 0, z, ry, () => A.box(C(brick).offsetHSL((R() - .5) * .03, (R() - .5) * .1, (R() - .5) * .08), 0, y, .006, pw, ph, .02, BM));
      }
      { const [x, , z] = place(len / 2, 0, 0); A.at(x, 0, z, ry, () => A.card(sootMap(), 0, H - 1.2, .02, len, 2.4, { lit: true, col: '#000000' })); }
      // upper windows
      for (let fl = 1; fl < n; fl++) {
        const y0 = gh + (fl - 1) * fh + .85, wh = fh * .56, ww = Math.min(1.15, step * .52);
        for (let b = 0; b < bays; b++) {
          if (fo.skip && fo.skip(fl, b)) continue;
          const u = (b + .5) * step, [x, , z] = place(u, 0, 0);
          A.at(x, 0, z, ry, () => {
            const lit = R() < (o.lit ?? .3), shade = R();
            A.box('#16181a', 0, y0 + wh / 2, -.06, ww, wh, .2, M.matte);                     // reveal
            // frame as four bars, so the pane and the room behind it show through the opening
            A.box(frameC, 0, y0 + wh + .01, .02, ww + .1, .08, .06, M.paint); A.box(frameC, 0, y0 - .01, .02, ww + .1, .08, .06, M.paint);
            for (const sd of sides) A.box(frameC, sd * (ww / 2 + .01), y0 + wh / 2, .02, .08, wh + .1, .06, M.paint);
            if (lit) {
              // a room behind the glass, at its own brightness: most dim, a few bright
              const b = shade < .15 ? 1 : shade < .5 ? .55 + R() * .3 : .25 + R() * .3;
              A.box('#0b0d10', 0, y0 + wh / 2, .03, ww - .08, wh - .08, .02, M.pane);
              A.card(winMap(R() * 7 | 0), 0, y0 + wh / 2, .042, ww - .08, wh - .08, { lit: true, col: C(white).multiplyScalar(b) });
            } else {
              A.box(R() < .5 ? '#0e1216' : '#151a1f', 0, y0 + wh / 2, .035, ww - .08, wh - .08, .02, M.pane);
              if (shade < .35) A.box(['#2a241e', '#3a2a22', '#1f2a30'][R() * 3 | 0], 0, y0 + wh * (.82 - shade), .045, ww - .1, wh * (.2 + shade), .01, M.matte);   // blind down, room dark
            }
            if (R() < .5) A.card(sootMap(), 0, y0 - .9, .03, ww * .7, 1.6, { lit: true, col: '#000000', ry: 0 });
            A.box(frameC, 0, y0 + wh / 2, .06, ww - .06, .05, .03, M.paint);              // meeting rail
            A.box(sill, 0, y0 - .06, .1, ww + .24, .1, .2, M.stone);
            A.box(o.lintel || trim, 0, y0 + wh + .14, .05, ww + .3, .26, .1, M.stone);
            if (R() < (o.ac2 ?? .12)) { A.box('#d7d8d4', 0, y0 + .2, .32, ww * .85, .42, .55, M.paint); A.box('#8f9290', 0, y0 + .2, .6, ww * .8, .35, .01, M.metal); }
          });
        }
      }
      if (fo.escape) fireEscape(A, place, ry, fo.escape, gh, fh, n, step);
    }
    return { H, top, gh, fh };
  }
  function watertank(A, x, H, z, R) {
    const M = A.M, y = H + 3.2;
    for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) A.box('#3d3a37', x + dx, H + 1.6, z + dz, .18, 3.2, .18, M.iron);
    A.box('#3d3a37', x, y, z, 3.4, .2, 3.4, M.iron);
    A.cyl('#6b5442', x, y + 2.1, z, 1.85, 4, M.wood, 0, 0, A.G.drum);
    for (let i = 0; i < 4; i++) A.cyl('#2b2b2b', x, y + .6 + i * 1, z, 1.88, .05, M.iron);
    A.cyl('#4a3b30', x, y + 4.45, z, 1.95, .7, M.matte, 0, 0, A.G.cone);
  }
  // Classic NYC fire escape: slatted landings, railings, stairs between floors and a drop ladder.
  function fireEscape(A, place, ry, e, gh, fh, n, step) {
    const M = A.M, col = e.col || '#1d1e20';
    const u0 = e.at * step - (e.span || 2) * step / 2, u1 = u0 + (e.span || 2) * step, w = u1 - u0, uc = (u0 + u1) / 2, d = 1.15;
    const [x, , z] = place(uc, 0, 0);
    A.at(x, 0, z, ry, () => {
      for (let fl = 1; fl < n; fl++) {
        const y = gh + (fl - 1) * fh + .72;
        A.box(col, 0, y, d / 2 + .05, w, .05, d, M.iron);
        for (let k = -w / 2 + .1; k < w / 2; k += .14) A.box(col, k, y + .03, d / 2 + .05, .025, .03, d, M.iron);
        A.box(col, 0, y + 1, d + .05, w, .04, .04, M.iron); A.box(col, 0, y + .55, d + .05, w, .03, .03, M.iron);
        for (const s of sides) { A.box(col, s * w / 2, y + 1, d / 2 + .05, .04, .04, d, M.iron); A.box(col, s * w / 2, y + .5, d + .05, .04, 1, .04, M.iron); }
        for (let k = -w / 2; k <= w / 2 + .01; k += .32) A.box(col, k, y + .5, d + .05, .016, 1, .016, M.iron);
        for (const s of sides) A.rod(col, [s * (w / 2 - .1), y - .95, .02], [s * (w / 2 - .1), y - .04, d * .85], .022, M.iron);   // brackets
        if (fl < n - 1) {   // stair to the landing above, alternating sides
          const s = fl % 2 ? 1 : -1, a = [s * (w / 2 - 1.95), y, .62], b = [s * (w / 2 - .25), y + fh, .62];
          for (const dz of [-.3, .3]) A.rod(col, [a[0], a[1], a[2] + dz], [b[0], b[1], b[2] + dz], .025, M.iron);
          for (let i = 1; i < 10; i++) { const t = i / 10; A.box(col, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .62, .2, .03, .6, M.iron); }
          A.rod(col, [a[0], a[1] + .9, .95], [b[0], b[1] + .9, .95], .015, M.iron);
        }
      }
      // drop ladder, raised, under the first landing
      const y1 = gh + .72;
      for (const dx of [-.22, .22]) A.box(col, w / 2 - .6 + dx, y1 - 1.6, d + .02, .04, 3.2, .04, M.iron);
      for (let i = 0; i < 10; i++) A.box(col, w / 2 - .6, y1 - 3.1 + i * .32, d + .02, .44, .025, .025, M.iron);
    });
  }
  // Ground-floor shop. o.kind: 'deli' | 'bar' | 'laundry' | 'closed' | 'plain'. o.gate: roll-down shutter.
  function storefront(A, place, ry, len, gh, R, o) {
    const M = A.M, kind = o.kind || 'plain';
    const [x, , z] = place(len / 2, 0, 0);
    A.at(x, 0, z, ry, () => {
      const fascia = o.fascia || ['#1f3b2c', '#5a1d1b', '#202326', '#2c3442', '#6b5a2a'][R() * 5 | 0];
      A.box(fascia, 0, gh - .55, .1, len - .2, .9, .14, M.paint);
      A.box('#191a1b', 0, .25, .06, len - .2, .5, .1, M.stone);                 // bulkhead
      const doorU = o.door ?? (len / 2 - 1.1);
      for (const s of sides) A.box('#2b2c2e', s * (len / 2 - .12), gh / 2, .1, .24, gh, .18, M.paint);   // piers
      if (o.gate) {
        A.box('#6f7376', 0, gh * .45, .14, len - .5, gh * .9, .04, M.metal);
        for (let y = .1; y < gh * .9; y += .09) A.box('#55595c', 0, y, .17, len - .5, .02, .02, M.metal);
        A.box('#3c3f42', 0, gh * .9 + .14, .2, len - .4, .3, .3, M.metal);
        if (o.tag) A.card(o.tag, (R() - .5) * (len - 3), 1.35, .2, Math.min(3, len - 1), 1.5);
        return;
      }
      A.box(kind === 'laundry' ? '#f3f0e0' : '#2a2117', 0, 2.05, -.25, len - .5, 3.1, .05, kind === 'laundry' ? M.lit : M.matte);   // shop interior backdrop
      A.box('#151719', 0, 2.05, .05, len - .5, 3.1, .02, M.see);
      for (let u = -len / 2 + .3; u <= len / 2 - .2; u += 1.6) A.box('#1f2124', u, 2.05, .1, .08, 3.1, .1, M.metal);
      A.box('#3a2a1c', doorU, 1.2, .07, 1.0, 2.3, .08, M.wood);
      A.box('#ffe2a8', doorU, 1.6, .1, .55, .9, .02, M.lit);
      if (o.sign) A.card(o.sign, 0, gh - .55, .18, Math.min(len - .6, 7), .7, { k: 1.2 });
      if (o.awning) { A.box(o.awning, 0, gh - 1.25, .75, len - .4, .06, 1.5, M.paint, .32); A.box(o.awning, 0, gh - 1.62, 1.45, len - .4, .3, .04, M.paint); }
      if (kind === 'deli') {   // lit shelves behind the glass, open sign
        for (let i = 0; i < 4; i++) A.box(['#d8483a', '#f0c640', '#3b7fc4', '#e8e3d6'][i], -len / 4 + i * .2, 1.0 + i * .5, -.18, len * .45, .32, .08, M.lit);
        A.card(label('OPEN', { W: 256, H: 96, ink: '#ff3b3b', glow: '#ff2020', font: 'bold 64px Arial' }), len / 4, 2.4, .16, .9, .34, { lit: true, add: true });
      }
    });
  }

  // ---------------------------------------------------------------- street furniture (local positions)
  function streetlamp(A, x, z, ry, o = {}) {   // NYC cobra-head
    const M = A.M, col = o.col || '#5f6366', h = o.h || 9;
    A.at(x, 0, z, ry, () => {
      A.cyl(col, 0, .4, 0, .2, .8, M.iron); A.cyl(col, 0, h / 2, 0, .1, h, M.iron);
      A.rod(col, [0, h - .3, 0], [0, h + .4, .9], .07, M.iron); A.rod(col, [0, h + .4, .9], [0, h + .55, 2.4], .06, M.iron);
      A.box(col, 0, h + .55, 2.75, .45, .22, .95, M.paint);
      A.box(o.lamp || '#ffb066', 0, h + .42, 2.75, .32, .05, .7, M.lit);
    });
  }
  function hydrant(A, x, z, col = '#c8b232') {
    const M = A.M; A.cyl(col, x, .35, z, .14, .7, M.paint); A.cyl(col, x, .74, z, .1, .12, M.paint, 0, 0, A.G.dome);
    A.cyl(col, x, .78, z, .03, .1, M.paint); A.cyl(col, x, .45, z, .07, .5, M.paint, half); A.cyl(col, x, .02, z, .2, .05, M.paint);
  }
  function trash(A, x, z, n, R) {
    for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * .8; A.oval(R() < .8 ? '#0b0b0c' : '#d5d2c8', x + Math.cos(a) * r, .28 + (i > 4 ? .35 : 0), z + Math.sin(a) * r, .42 + R() * .12, .34, .38, A.M.wet, 0, R() * 3); }
  }
  function steamStack(A, S, kit, x, z, R) {   // Con Ed orange-and-white steam chimney
    const M = A.M;
    for (let i = 0; i < 5; i++) A.cyl(i % 2 ? '#f2f0ea' : '#f06a1a', x, .3 + i * .55, z, .34 - i * .03, .55, M.paint);
    A.cyl('#2d2d2d', x, .05, z, .5, .1, M.metal);
    kit.steam(S, kit.F.w(x, 3, z), 1.4);
  }
  function mailbox(A, x, z, ry) { const M = A.M; A.at(x, 0, z, ry, () => { A.box('#1d4f91', 0, .75, 0, .5, .8, .55, M.paint); A.cyl('#1d4f91', 0, 1.15, 0, .275, .5, M.paint, 0, half, A.G.drum); for (const s of sides) A.box('#1b1d1e', s * .2, .17, 0, .06, .35, .5, M.iron); }); }
  function streetSign(A, x, z, a, b, ry = 0) {   // green NYC street name blades
    const M = A.M; A.cyl('#4a4f52', x, 1.6, z, .045, 3.2, M.iron);
    A.at(x, 3.1, z, ry, () => { A.card(label(a, { W: 512, H: 96, bg: '#0f6b3c', ink: '#fff', font: 'bold 62px Arial' }), .45, 0, 0, 1.15, .22, { ry: 0 }); });
    A.at(x, 3.38, z, ry + half, () => { A.card(label(b, { W: 512, H: 96, bg: '#0f6b3c', ink: '#fff', font: 'bold 62px Arial' }), .45, 0, 0, 1.15, .22); });
  }
  function barrier(A, x, z, ry, col = '#cfc9bd') { A.at(x, 0, z, ry, () => { A.box(col, 0, .2, 0, 3, .4, .6, A.M.stone); A.box(col, 0, .55, 0, 3, .4, .3, A.M.stone); A.box(col, 0, .8, 0, 3, .12, .18, A.M.stone); }); }
  function sawhorse(A, x, z, ry, txt) {
    const M = A.M; A.at(x, 0, z, ry, () => {
      A.box('#2a5aa8', 0, .95, 0, 2.4, .22, .05, M.paint);
      if (txt) A.card(txt, 0, .95, .03, 2.3, .2);
      for (const s of sides) for (const t of sides) A.rod('#2a5aa8', [s * 1, 1, 0], [s * 1.05, 0, t * .35], .04, M.paint);
    });
  }

  // ---------------------------------------------------------------- vehicles (local; length along x)
  function car(A, x, z, ry, o = {}) {
    const M = A.M, col = o.col || '#2a2d33', type = o.type || 'sedan';
    A.at(x, 0, z, ry, () => {
      const L = type === 'suv' ? 4.9 : 4.75, hb = type === 'suv' ? .82 : .66, cab = type === 'suv' ? .72 : .55;
      A.box(col, 0, .3 + hb / 2, 0, L, hb, 1.86, M.enamel);
      A.box(col, L * .32, .32 + hb + .03, 0, L * .3, .08, 1.78, M.enamel, 0, 0, -.06);
      A.box(col, -L * .37, .32 + hb + .02, 0, L * .22, .06, 1.78, M.enamel);
      A.box('#0f1418', -L * .03, .3 + hb + cab / 2, 0, L * (type === 'suv' ? .6 : .5), cab, 1.62, M.glass);
      A.box(col, -L * .05, .3 + hb + cab + .03, 0, L * (type === 'suv' ? .58 : .42), .07, 1.56, M.enamel);
      for (const s of sides) for (const t of sides) { A.cyl('#111', s * L * .3, .36, t * .86, .36, .26, M.rubber, half); A.cyl('#8b8f93', s * L * .3, .36, t * .995, .21, .02, M.metal, half); }
      for (const t of sides) {
        A.box(o.lights === false ? '#999' : '#fff4dc', L / 2 + .01, .3 + hb * .7, t * .62, .04, .12, .36, o.lights === false ? M.paint : M.lit);
        A.box('#ff1d1d', -L / 2 - .01, .3 + hb * .72, t * .64, .04, .1, .34, M.lit);
        A.box(col, L * .18, .3 + hb + .25, t * .98, .12, .1, .16, M.enamel);
      }
      A.box('#1a1a1a', L / 2 + .04, .45, 0, .08, .28, 1.8, M.rubber); A.box('#1a1a1a', -L / 2 - .04, .45, 0, .08, .28, 1.8, M.rubber);
      if (type === 'taxi') { A.box('#f4f4f0', -.2, .3 + hb + cab + .2, 0, .9, .26, .3, M.lit); A.box('#111', 0, .3 + hb * .55, .935, L * .9, .06, .01, M.paint); A.box('#111', 0, .3 + hb * .55, -.935, L * .9, .06, .01, M.paint); }
      if (type === 'nypd') {
        for (const t of sides) { A.box('#1c3f94', 0, .3 + hb * .5, t * .935, L * .95, .1, .01, M.paint); A.card(label('NYPD', { W: 256, H: 96, ink: '#1c3f94', font: 'bold 72px Arial' }), .2, .3 + hb * .72, t * .94, .9, .32, { ry: t > 0 ? 0 : PI }); }
        o.bar = true;
      }
    });
    if (o.bar) return lightbar(A, x, z, ry, type === 'suv' ? 2.15 : 1.96);
  }
  // Task Force armoured truck, after a BearCat-class rescue vehicle: boxy, high, black.
  function truck(A, x, z, ry, o = {}) {
    const M = A.M, col = o.col || '#141517';
    A.at(x, 0, z, ry, () => {
      A.box(col, -.5, 1.75, 0, 4.6, 1.9, 2.42, M.enamel);
      A.box(col, 2.3, 1.25, 0, 1.6, 1.1, 2.3, M.enamel); A.box(col, 2.0, 1.95, 0, 1.0, .5, 2.3, M.enamel, 0, 0, -.6);
      A.box('#0c0f12', 1.62, 2.25, 0, .06, .55, 2.0, M.glass, 0, 0, -.25);
      for (const t of sides) { A.box('#0c0f12', .7, 2.25, t * 1.22, .9, .45, .04, M.glass); A.box('#0c0f12', -1.2, 2.25, t * 1.22, .5, .35, .04, M.glass); A.box('#2b2d30', .1, 1.75, t * 1.225, .03, 1.7, .03, M.metal); }
      A.box(col, -2.81, 1.6, 0, .04, 1.6, 1.4, M.enamel); A.box('#2b2d30', -2.84, 1.6, 0, .03, 1.2, .9, M.metal);
      A.box('#262729', 3.15, .75, 0, .18, .5, 2.2, M.metal); for (const t of sides) A.box('#262729', 3.25, .95, t * .7, .1, .8, .1, M.metal);
      A.cyl(col, -.8, 2.95, 0, .55, .45, M.enamel); A.box('#222', -.8, 3.25, 0, .9, .06, .9, M.metal);
      for (const s of [-1.6, 1.9]) for (const t of sides) { A.cyl('#0d0d0d', s, .52, t * 1.05, .52, .38, M.rubber, half); A.cyl('#5a5e62', s, .52, t * 1.25, .28, .03, M.metal, half); }
      for (const t of sides) { A.box('#fff6e0', 3.11, 1.2, t * .85, .04, .18, .3, M.lit); A.box('#ff2020', -2.84, 1.0, t * .95, .03, .2, .2, M.lit); }
      if (o.decal) for (const t of sides) A.card(o.decal, -.6, 1.7, t * 1.215, 2.4, .8, { ry: t > 0 ? 0 : PI });
    });
    return lightbar(A, x, z, ry, 2.7, -.2);
  }
  // Light bar: returns flashers to be driven by kit.flash().
  function lightbar(A, x, z, ry, y, dx = -.2) {
    const out = [];
    A.at(x, 0, z, ry, () => { A.box('#1a1a1a', dx, y, 0, .35, .08, 1.3, A.M.metal); });
    const p = (dz) => { const m = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z); return V(dx, y + .1, dz).applyMatrix4(m); };
    out.push({ p: p(-.38), col: '#ff1a2a' }, { p: p(.38), col: '#1f4bff' });
    return out;
  }

  // ---------------------------------------------------------------- figures
  const SKIN = new Set(['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e']);
  function repaint(root, fn) {
    const cache = new Map();
    root.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const hex = '#' + o.material.color.getHexString(), to = fn(hex, o);
      if (!to || to === hex) return;
      const k = o.material.uuid + to;
      if (!cache.has(k)) { const m = o.material.clone(); m.color = C(to); cache.set(k, m); }
      o.material = cache.get(k);
    });
  }
  // A figure in a static, hand-set pose: built in the rig's bind pose, then joints turned by set(rig).
  function pose(S, kind, p, ry, o = {}) {
    if (!window.CH) return null;
    const f = CH.figure(S, kind, p.x, p.z, { y: p.y, ry, pose: o.pose || 'stand', outfit: o.outfit || '', scale: o.scale || 1, phase: o.phase || 0 });
    if (o.paint) repaint(f, o.paint);
    if (o.set) o.set(f.rig, f);
    if (o.live) S.up(t => o.live(f.rig, t, f));
    return f;
  }
  const headOf = f => f.rig.head, trunkOf = f => f.rig.trunk;
  function attach(parent, mesh, x, y, z, rx = 0, ry = 0, rz = 0) { mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = true; parent.add(mesh); return mesh; }
  const PARTS = {};
  function parts() {
    if (PARTS.box) return PARTS;
    PARTS.box = new T.BoxGeometry(); PARTS.cyl = new T.CylinderGeometry(1, 1, 1, 10); PARTS.dome = new T.SphereGeometry(1, 16, 8, 0, PI * 2, 0, half * 1.05); PARTS.ball = new T.SphereGeometry(1, 14, 10);
    PARTS.black = std('#101113', .55, .1); PARTS.gear = std('#1b1c1f', .8); PARTS.gun = std('#16171a', .4, .6); PARTS.helmet = std('#151618', .35, .2);
    PARTS.skull = std(white, .6, 0, { map: skullTex(), transparent: true, alphaTest: .4 });
    PARTS.visor = std('#0b0c0e', .05, .4);
    return PARTS;
  }
  const mk = (g, m, s) => { const o = new T.Mesh(g, m); o.scale.set(...s); return o; };
  // White skull with flag stripes in the teeth: the Task Force's adopted Punisher badge.
  function skullTex() {
    return once('skull', () => tex(cv(256, 256, g => {
      g.fillStyle = '#f2f0ea'; g.strokeStyle = '#f2f0ea';
      g.beginPath(); g.ellipse(128, 104, 82, 84, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(66, 140); g.lineTo(82, 236); g.lineTo(174, 236); g.lineTo(190, 140); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.ellipse(92, 116, 26, 30, -.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(164, 116, 26, 30, .3, 0, 7); g.fill();
      g.beginPath(); g.moveTo(128, 140); g.lineTo(116, 166); g.lineTo(140, 166); g.fill();
      for (let i = 0; i < 6; i++) g.fillRect(84 + i * 15, 186, 4, 50);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#2a4f9a'; g.fillRect(86, 196, 84, 6); g.fillStyle = '#b3192b'; g.fillRect(86, 210, 84, 6); g.fillRect(86, 224, 84, 6);
    })));
  }
  // A Task Force officer in the figures' own style: black fatigues, plate carrier with the skull,
  // helmet and balaclava, carbine. stance: 'aim' | 'aimUp' | 'ready' | 'kneel' | 'grab' | 'point'.
  function officer(S, p, ry, stance = 'aim', o = {}) {
    const Pp = parts();
    const f = pose(S, 'civilian', p, ry, {
      outfit: 'uniform',
      paint: hex => SKIN.has(hex) ? null : (o.tan && /^#[3-6]/.test(hex) ? '#3b3a33' : '#141518'),
    });
    if (!f) return null;
    const r = f.rig, tr = r.trunk, hd = r.head;
    // body armour
    attach(tr, mk(Pp.box, Pp.gear, [.42, .36, .31]), 0, .4, .01);
    attach(tr, mk(Pp.box, Pp.skull, [.2, .2, 1]), 0, .43, .162);
    for (const s of [-1, 0, 1]) attach(tr, mk(Pp.box, Pp.gear, [.09, .1, .06]), s * .11, .25, .17);
    attach(tr, mk(Pp.box, Pp.gear, [.4, .06, .26]), 0, .07, 0);
    attach(tr, mk(Pp.box, Pp.black, [.06, .08, .08]), .14, .62, .1);   // radio
    // head: balaclava, helmet, NVG mount. The balaclava replaces the face and hair (the sculpted head is
    // deeper at the back than the old head ball, so it would show through).
    hd.children.forEach(m => { if (m.isMesh) m.visible = false; });
    attach(hd, mk(Pp.ball, Pp.black, [.134, .166, .152]), 0, 0, -.014);
    attach(tr, mk(Pp.cyl, Pp.black, [.074, .2, .072]), 0, .68, 0);   // the balaclava's neck
    attach(hd, mk(Pp.dome, Pp.helmet, [.165, .15, .175]), 0, .025, -.01);
    attach(hd, mk(Pp.box, Pp.helmet, [.06, .05, .04]), 0, .12, .17);
    if (o.visor) attach(hd, mk(Pp.box, Pp.visor, [.2, .06, .05]), 0, .03, .13);
    // carbine in trunk space, pointing along +z
    const gun = new T.Group(); tr.add(gun);
    gun.add(mk(Pp.box, Pp.gun, [.05, .08, .36]), mk(Pp.box, Pp.gun, [.04, .05, .3]));
    gun.children[1].position.set(0, .01, .3);
    const brl = mk(Pp.cyl, Pp.gun, [.012, .22, .012]); brl.rotation.x = half; brl.position.set(0, .015, .55); gun.add(brl);
    const mag = mk(Pp.box, Pp.gun, [.035, .14, .06]); mag.position.set(0, -.09, .06); mag.rotation.x = .25; gun.add(mag);
    const stock = mk(Pp.box, Pp.gun, [.04, .09, .2]); stock.position.set(0, -.01, -.24); gun.add(stock);
    const sight = mk(Pp.box, Pp.gun, [.03, .04, .09]); sight.position.set(0, .07, .04); gun.add(sight);
    const lamp = mk(Pp.cyl, Pp.gun, [.018, .05, .018]); lamp.rotation.x = half; lamp.position.set(.035, -.01, .4); gun.add(lamp);
    gun.traverse(m => { if (m.isMesh) m.castShadow = true; });
    const set = {
      aim: () => { gun.position.set(.07, .5, .2); gun.rotation.set(0, -.06, 0); r.arms[1].reach(.09, .46, .16, 1, -1, -.5); r.arms[0].reach(.02, .47, .45, -1, -1, -.2); hd.rotation.y = .05; },
      aimUp: () => { gun.position.set(.06, .54, .17); gun.rotation.set(-.62, -.05, 0); r.arms[1].reach(.08, .45, .12, 1, -1, -.5); r.arms[0].reach(.02, .66, .4, -1, -1, -.2); hd.rotation.x = -.45; tr.rotation.x = -.12; },
      ready: () => { gun.position.set(.03, .32, .24); gun.rotation.set(.65, .5, 0); r.arms[1].reach(.1, .28, .17); r.arms[0].reach(-.08, .22, .38); },
      kneel: () => { set.aim(); r.body.position.y = -.42; r.legs[0].rotation.x = -1.45; r.knees[0].rotation.x = 1.45; r.legs[1].rotation.x = .05; r.knees[1].rotation.x = 1.55; r.feet[1].rotation.x = .6; },
      grab: () => { gun.position.set(-.18, .3, -.12); gun.rotation.set(1.2, 0, .3); r.arms[1].reach(.2, .45, .55, 1, -1, -.3); r.arms[0].reach(-.1, .35, .5); tr.rotation.x = .3; },
      point: () => { gun.position.set(.03, .32, .24); gun.rotation.set(.65, .5, 0); r.arms[1].reach(.15, .3, .2); r.arms[0].reach(-.15, .62, .6, -1, -1, -.2); hd.rotation.x = -.15; },
    };
    (set[stance] || set.aim)();
    if (stance !== 'kneel') { r.legs[0].rotation.x = -.28; r.knees[0].rotation.x = .3; r.legs[1].rotation.x = .2; r.knees[1].rotation.x = .2; r.feet[0].rotation.x = 0; r.body.position.y = -.035; }
    if (o.light) { const sl = new T.SpotLight('#eef4ff', 6, 30, .32, .5, 1.4); sl.position.copy(lamp.position); gun.add(sl); sl.target.position.set(.035, -.01, 6); gun.add(sl.target); }
    return f;
  }

  // ---------------------------------------------------------------- atmosphere and light
  function kit(S, D, I0) {
    const F = frame(I0);
    const flashers = [], lights = [];
    const k = {
      F,
      // a warm or cold point light at a local position
      light(col, intensity, dist, x, y, z, decay = 1.6) { const l = new T.PointLight(col, intensity, dist, decay); l.position.copy(F.w(x, y, z)); S.add(l); lights.push(l); return l; },
      glow(col, size, x, y, z, op = 1) { const p = F.w(x, y, z); return K.glow(S, col, size, p.x, p.y, p.z, op); },
      // rising steam, puffs recycled
      steam(S, p, s = 1, col = '#d9dde2') {
        const n = 7, g = new T.Group(); g.position.copy(p); S.add(g);
        const puffs = [];
        for (let i = 0; i < n; i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: smoke(), color: col, transparent: true, opacity: .0, depthWrite: false })); g.add(sp); puffs.push(sp); }
        S.up(t => puffs.forEach((sp, i) => { const u = ((t * .22 + i / n) % 1); sp.position.set(Math.sin(i * 2 + t * .3) * .6 * u * s, u * 7 * s, Math.cos(i * 3) * .4 * u * s); const z = (1.4 + u * 4.5) * s; sp.scale.set(z, z, 1); sp.material.opacity = .45 * Math.sin(u * PI); sp.material.rotation = i + t * .1; }));
        return g;
      },
      // ground mist: big soft sprites low over the street
      mist(pts, col = '#8a96a6', size = 14, op = .18) {
        const mat = new T.SpriteMaterial({ map: smoke(), color: col, transparent: true, opacity: op, depthWrite: false });
        pts.forEach(([x, y, z], i) => { const sp = new T.Sprite(mat); sp.position.copy(F.w(x, y, z)); sp.scale.set(size * (1 + (i % 3) * .3), size * .45, 1); sp.material.rotation = i; S.add(sp); });
      },
      // Wet sheen over the paving: patchy, dark, glossy, so the lights streak in it. rects: [x0,x1,z0,z1,y]
      wet(rects) {
        const mat = gridUV(std('#07080a', .07, .85, { alphaMap: puddleMap(), transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, envMapIntensity: 1.3 }), 7);
        for (const [x0, x1, z0, z1, y] of rects) { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat); m.rotation.x = -half; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); const g = new T.Group(); g.matrixAutoUpdate = false; g.matrix.copy(F.O); g.add(m); m.receiveShadow = true; S.add(g); g.updateMatrixWorld(true); }
      },
      // Long soft reflections of a light in the wet street, stretched toward a viewpoint.
      streak(col, x, z, y, len, wid, toward, op = .55) {
        const p = F.w(x, y, z), c = V(...toward), d = V(c.x - p.x, 0, c.z - p.z).normalize();
        const m = new T.Mesh(new T.PlaneGeometry(wid, len), new T.MeshBasicMaterial({ map: streakMap(), color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
        m.rotation.order = 'YXZ'; m.rotation.set(-half, Math.atan2(d.x, d.z), 0); m.position.copy(p).addScaledVector(d, len / 2 - .3); m.renderOrder = 3; S.add(m); return m;
      },
// Police light bars, given in the scene's own street frame. A bar's red and blue are never lit together,
      // so each pair shares one lamp that changes colour with them.
      flash(list) { list.forEach((f, i) => { const p = F.w(f.p.x, f.p.y, f.p.z), m = K.glow(S, f.col, 2.2, p.x, p.y, p.z, .95), n = flashers.length; let l = n % 2 ? flashers[n - 1].l : n < 6 ? new T.PointLight(f.col, 5, 22, 1.8) : null; if (l && !(n % 2)) { l.position.copy(p); S.add(l); } flashers.push({ m, l, col: C(f.col).clone(), ph: n }); }); },
    };
    S.up(t => flashers.forEach((f, i) => { const on = Math.sin(t * 9 + (i % 2) * PI + (i >> 1) * .7) > 0; f.m.material.opacity = on ? .95 : .06; if (f.l && on) f.l.color.copy(f.col); }));
    return k;
  }
  function puddleMap() {
    return once('puddle', () => { const t = tex(cv(256, 256, g => {
      const R = rng(77); g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) { const x = R() * 256, y = R() * 256, r = 10 + R() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
      for (let i = 0; i < 30; i++) { const x = R() * 256, y = R() * 256, r = 8 + R() * 30, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
    }), false); return t; });
  }
  function streakMap() {
    return once('streak', () => tex(cv(64, 256, g => {
      const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 256; y += 9) g.fillRect(0, y, 64, 3);
    })));
  }
  function smoke() {
    return once('hksmoke', () => tex(cv(128, 128, g => {
      const R = rng(12);
      for (let i = 0; i < 30; i++) { const x = 30 + R() * 68, y = 30 + R() * 68, r = 16 + R() * 30, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    })));
  }

  // ---------------------------------------------------------------- planned camera loop
  // keys: [{p:[x,y,z], t:[x,y,z], fov, hold, move}] in world coords. The loop holds each key and eases
  // to the next along a smooth path. ?beat=0..1 pins the clock (fraction of the loop), ?beat=b2 pins
  // the middle of key 2's hold. Any pointer input hands the camera to the viewer where it is.
  function loop(S, keys) {
    S.camPlanned = true; S.swing = .25;
    const q = new URLSearchParams(location.search).get('beat');
    const shot = /shot\.html$/.test(location.pathname);
    let live = !matchMedia('(prefers-reduced-motion: reduce)').matches && (!shot || q != null);
    const times = []; let total = 0;
    keys.forEach(k => { times.push(total); total += k.hold + k.move; });
    let pin = null;
    if (q != null) { const m = /^b(\d+)$/.exec(q); pin = m ? times[+m[1]] + keys[+m[1]].hold * .6 : (+q) * total; }
    const Pv = keys.map(k => V(...k.p)), Qv = keys.map(k => V(...k.t));
    const P = V(), Q = V();
    function at(t) {
      t = ((t % total) + total) % total;
      let i = 0; while (i < keys.length - 1 && t >= times[i + 1]) i++;
      const k = keys[i], j = (i + 1) % keys.length, u = t - times[i];
      if (u < k.hold) { // slow drift during the hold
        const d = Math.sin(u / k.hold * PI) * (k.drift ?? .6);
        P.copy(Pv[i]); const side = V().subVectors(Qv[i], Pv[i]).cross(V(0, 1, 0)).normalize(); P.addScaledVector(side, d);
        Q.copy(Qv[i]); return k.fov;
      }
      const e = sm(sm((u - k.hold) / k.move));
      const a = Pv[i], b = Pv[j], lift = k.arc ?? Math.min(8, a.distanceTo(b) * .15);
      P.lerpVectors(a, b, e); P.y += Math.sin(e * PI) * lift;
      Q.lerpVectors(Qv[i], Qv[j], e);
      return k.fov + (keys[j].fov - k.fov) * e;
    }
    const saved = { p: V(), q: new T.Quaternion(), fov: 45 }; let held = null, view = null;
    const stop = () => {
      if (!live || pin != null) return; live = false;
      if (view && view.controls) { view.controls.minDistance = 2; view.controls.target.copy(Q); view.cam.position.copy(P); view.cam.fov = saved.fov; view.cam.updateProjectionMatrix(); held = null; }
    };
    addEventListener('pointerdown', stop, { passive: true }); addEventListener('wheel', stop, { passive: true });
    S.beatPose = t => { const f = at(t); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    S.loopLength = total;
    // Put the viewer's own camera back before the orbit controls update (S.up runs first each frame).
    S.up(() => {
      if (held) { const c = held; c.position.copy(saved.p); c.quaternion.copy(saved.q); if (c.fov !== saved.fov) { c.fov = saved.fov; c.updateProjectionMatrix(); } }
      held = null;
    });
    const prev = S.cull;
    S.cull = c => {
      if (live) {
        view = window.NYC && NYC.views.find(v => v.cam === c) || view;
        saved.p.copy(c.position); saved.q.copy(c.quaternion); saved.fov = c.fov; held = c;
        const f = at(pin ?? S.t);
        c.position.copy(P); c.lookAt(Q); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
      }
      prev?.(c);
    };
  }

  window.HK = { frame, workshop, walkup, watertank, fireEscape, storefront, streetlamp, hydrant, trash, steamStack, mailbox, streetSign, barrier, sawhorse, car, truck, lightbar, repaint, pose, officer, kit, loop, label, smoke, SKIN, attach, parts, mk, skullTex, gridUV };

  // ================================================================ the 'kitchen' scene
  // Season two: Mayor Fisk's curfew (8 pm) and the Anti-Vigilante Task Force on the streets of Hell's
  // Kitchen. A Task Force checkpoint at Tenth Avenue and West 47th Street, a curfew-breaker on his
  // knees, the mayor on a generator-powered screen, and Daredevil, in the black season-two suit,
  // dropping off a fire escape onto them.
  const I_KITCHEN = [-55.4, -88.7];   // Tenth Avenue x West 47th Street (OSM node), in data 'kitchen' metres

  SC._h.P.hkCurfew = {
    sky: { top: '#020308', mid: '#1d2433', bot: '#0d1017', stars: .4, sun: [-.35, .35, .55], sunCol: '#141c2c', fog: '#1b2130', near: 120, far: 1500 },
    li: { sky: '#33415f', ground: '#120e0b', hemi: .24, sunCol: '#8fa6dc', sun: .38, dir: [-.35, .7, .5] }, lit: 1.6, exp: 1.18, wet: true,
  };

  function avtfDecal() { return label('ANTI-VIGILANTE TASK FORCE', { W: 1024, H: 320, draw: (g, W, H) => { g.drawImage(skullTex().image, 20, 20, 280, 280); g.fillStyle = '#e9e6de'; g.font = 'bold 86px Arial'; g.textBaseline = 'middle'; g.fillText('AVTF', 330, 110); g.font = 'bold 40px Arial'; g.fillText('ANTI-VIGILANTE TASK FORCE', 330, 200); g.fillText('NEW YORK CITY', 330, 250); } }); }
  function fiskPoster() {
    return label('MAYOR FISK', { W: 512, H: 768, draw: (g, W, H) => {
      g.fillStyle = '#0e1a33'; g.fillRect(0, 0, W, H);
      // stylised portrait: bald head, white suit, no features
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#22345c'); gr.addColorStop(1, '#0b1428'); g.fillStyle = gr; g.fillRect(16, 16, W - 32, H * .62);
      g.fillStyle = '#efe9dc'; g.beginPath(); g.moveTo(70, H * .64); g.quadraticCurveTo(W / 2, H * .3, W - 70, H * .64); g.fill();
      g.fillStyle = '#d9b49a'; g.beginPath(); g.ellipse(W / 2, H * .25, 66, 82, 0, 0, 7); g.fill();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(W / 2 - 18, H * .38); g.lineTo(W / 2 + 18, H * .38); g.lineTo(W / 2, H * .52); g.fill();
      g.fillStyle = '#c8102e'; g.fillRect(0, H * .66, W, 10);
      g.fillStyle = '#f4f1ea'; g.font = 'bold 92px Arial'; g.textAlign = 'center'; g.fillText('FISK', W / 2, H * .8);
      g.font = 'bold 36px Arial'; g.fillText('MAYOR OF NEW YORK', W / 2, H * .88); g.fillStyle = '#c8102e'; g.font = 'bold 30px Arial'; g.fillText('SAFE STREETS', W / 2, H * .95);
    } });
  }
  function curfewSign() { return label('CURFEW', { W: 512, H: 512, draw: (g, W, H) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8102e'; g.fillRect(0, 0, W, 120); g.fillStyle = '#fff'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('CURFEW', W / 2, 92); g.fillStyle = '#111'; g.font = 'bold 120px Arial'; g.fillText('8 PM', W / 2, 270); g.font = 'bold 34px Arial'; g.fillText('BY ORDER OF THE MAYOR', W / 2, 360); g.fillText('VIGILANTE ACTIVITY', W / 2, 420); g.fillText('IS ILLEGAL', W / 2, 462); } }); }
  function ddTag() { return label('DD', { W: 512, H: 256, draw: (g, W, H) => { g.strokeStyle = '#b3121b'; g.lineWidth = 22; g.lineCap = 'round'; g.lineJoin = 'round'; for (const dx of [0, 130]) { g.beginPath(); g.moveTo(110 + dx, 40); g.lineTo(110 + dx, 210); g.moveTo(100 + dx, 40); g.quadraticCurveTo(230 + dx, 40, 225 + dx, 125); g.quadraticCurveTo(225 + dx, 210, 100 + dx, 210); g.stroke(); } g.fillStyle = 'rgba(179,18,27,.8)'; for (let i = 0; i < 9; i++) g.fillRect(160 + i * 18, 212, 4, 10 + (i * 37 % 30)); } }); }

  // Fisk on the screen: a tiny scene with the mayor at a podium, rendered into the screen's texture.
  function fiskScreen(S, k, A, x, y, z, ry, w, h) {
    const rt = new T.WebGLRenderTarget(640, 360, { samples: 2 });
    rt.texture.encoding = T.sRGBEncoding;
    const mini = new T.Scene(); mini.background = C('#0f1d3a');
    const mcam = new T.PerspectiveCamera(30, 16 / 9, .1, 50); mcam.position.set(.4, 1.55, 4.3); mcam.lookAt(0, 1.35, 0);
    mini.add(new T.HemisphereLight('#c8d6ff', '#20202a', 1.2)); const key = new T.DirectionalLight('#fff4e6', 2.2); key.position.set(2, 4, 5); mini.add(key);
    const shim = { add: o => mini.add(o), up: f => S.up(f), label: () => {} };
    if (window.CH) { try { CH.figure(shim, 'kingpin', 0, 0, { pose: 'gesture', ry: 0 }); } catch (e) { console.warn('fisk', e); } }
    const pod = new T.Mesh(new T.BoxGeometry(.9, 1.15, .5), std('#3b2618', .5)); pod.position.set(0, .575, .62); mini.add(pod);
    const seal = new T.Mesh(new T.CircleGeometry(.2, 24), std('#d7c48a', .4, .5)); seal.position.set(0, .7, .875); mini.add(seal);
    const flagUS = tex(cv(190, 100, g => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2f0ea' : '#b3192b'; g.fillRect(0, i * 100 / 13, 190, 100 / 13 + 1); } g.fillStyle = '#2a3f7a'; g.fillRect(0, 0, 76, 54); g.fillStyle = '#fff'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(5 + x * 12, 5 + y * 10, 3, 3); }));
    const flagNY = tex(cv(150, 100, g => { ['#1f4e9e', '#f2f0ea', '#f28c28'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 50, 0, 50, 100); }); g.fillStyle = '#1f4e9e'; g.beginPath(); g.arc(75, 50, 14, 0, 7); g.fill(); }));
    for (const [px, map, fw] of [[-1.3, flagUS, .95], [1.3, flagNY, .75]]) {
      const pole = new T.Mesh(new T.CylinderGeometry(.02, .02, 2.6), std('#c9a75a', .3, .8)); pole.position.set(px, 1.3, -.6); mini.add(pole);
      const fl = new T.Mesh(new T.PlaneGeometry(fw, .5, 8, 1), std(white, .8, 0, { map, side: T.DoubleSide }));
      const pa = fl.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 7) * .04);
      fl.position.set(px + (px < 0 ? 1 : -1) * (fw / 2 + .02), 2.3, -.6); mini.add(fl);
    }
    const back = new T.Mesh(new T.PlaneGeometry(9, 5), std('#16264a', .9)); back.position.set(0, 2, -1.2); mini.add(back);
    // the screen
    const mat = new T.MeshBasicMaterial({ map: rt.texture, toneMapped: true });
    const scr = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    const pw = k.F.w(x, y, z); scr.position.copy(pw); scr.rotation.y = k.F.ry(ry); S.add(scr);
    let n = 0;
    scr.onBeforeRender = (r) => {
      if (n++ % 4) return;
      const prev = r.getRenderTarget(), xr = r.xr.enabled, sh = r.shadowMap.autoUpdate;
      r.xr.enabled = false; r.shadowMap.autoUpdate = false;
      r.setRenderTarget(rt); r.clear(); r.render(mini, mcam); r.setRenderTarget(prev);
      r.xr.enabled = xr; r.shadowMap.autoUpdate = sh;
    };
    return scr;
  }

  // The corner at the frozen moment: a wet avenue with what a closed-down block leaves on it, the checkpoint's
  // own clutter, and the neighbours who have not gone in. Local metres: x across the avenue (west -), z down it.
  function stillDress(S, F, face) {
    const k = STK.kit(S, { seed: 2026 }), rnd = k.rnd;
    k.push(F.I0[0], 0, F.I0[1], GRID);
    // roadway: patches, cracks, covers, standing water in the gutters and the low spots
    for (let i = 0; i < 22; i++) k.slab(k.pick(['#1b1d20', '#24262a', '#16181a', '#2a2c30']), rnd(-7.5, 7.5), rnd(5, 40), rnd(.8, 2.6), rnd(1.2, 5), rnd(-.05, .05), .012);
    for (let i = 0; i < 18; i++) k.crack(rnd(-8, 8), rnd(4, 38), rnd(2, 6), rnd(-.5, .5) + (i % 3 ? 0 : 1.5), '#08090a');
    for (const [x, z] of [[-5.2, 7.8], [-1, 9.5], [.5, 20], [4, 14.5], [-3, 30]]) k.manhole(x, z);
    k.grate(-8.3, 6.4, PI / 2); k.grate(-8.3, 24.5, PI / 2); k.grate(8.1, 16, PI / 2);
    for (const [x, z, w, d] of [[-6.6, 6.6, 1.5, 1], [-1.8, 14.5, 2.2, 1.3], [2.2, 7, 1.5, 1], [4.6, 22, 1.9, 1.1], [-3.4, 21.5, 1.4, 1.8], [-8.2, 10, .5, 2.6], [-8.2, 17, .55, 3.2], [-8.25, 23, .5, 2], [8.1, 11, .5, 3], [8.1, 21, .5, 2.4], [-5, -1, 2, 1.2], [1, 1.5, 1.6, 1]]) k.puddle(x, z, w, d);
    k.papers(-5.5, 11, 5.5, 26); k.papers(-11.5, 14, 3, 12); k.papers(3, 24, 5, 14);
    // the checkpoint: cones, a spike strip, flares burning on the wet road, crates of the task force's kit
    for (const [x, z, tip] of [[-6.4, 24.6, 0], [-3.6, 24.9, 0], [-.8, 24.5, 1], [2.2, 24.8, 0], [5.2, 24.6, 0], [7.6, 25.2, 0], [-7.6, 22, 0]]) k.trafficCone(x, z, tip);
    k.slab('#0a0a0b', -.5, 23.3, 11, .22, 0, .03); for (let x = -5.8; x < 5; x += .35) k.box('metal', '#8f949a', x, .03, 23.3, .03, .06, .03);
    for (const [x, z] of [[-4.6, 21.6], [1.4, 21.9], [5.8, 20.6]]) { k.box('paint', '#b3261e', x, .02, z, .3, .05, .05, rnd(3)); k.glow('#ff3a22', x + .16, .09, z, .14, .1, .14, 6); }
    k.crate(6.6, 27, .2, .6, '#2b2f2a'); k.crate(7.1, 26.2, 1.1, .5, '#2b2f2a'); k.crate(6.7, 27, .5, .45, '#3a3f38', .6);
    k.jersey(9.6, 27.4, 0); k.jersey(-9.9, 27.4, 0);
    // west pavement, under the fire escape: the tailor's and the grocer's leavings, bikes, boxes, bins
    k.bags(-9.7, 9.4, 6); k.bags(-9.6, 15.4, 8); k.bags(-9.7, 21.4, 5); k.bags(-14.6, 17.2, 4); k.bags(-9.8, 33, 7);
    k.bin(-9.8, 12.2); k.bin(-9.8, 18.6);
    k.newsbox(-9.9, 16.6, PI / 2, '#b3261e'); k.newsbox(-9.9, 17.2, PI / 2, '#24427c');
    k.bikeRack(-10.1, 13.6, PI / 2, 3); k.bike(-10.2, 13.2, .1, '#2f5d8a'); k.bike(-10.15, 14.4, -.05, '#8a2f2f', -.3);
    k.sandwich(-13.2, 8.6, PI / 2 + .3); k.signpost(-9.6, 19.6, PI / 2, '#b3261e'); k.signpost(-9.6, 8.2, PI / 2);
    k.crate(-14.7, 21.6, 0, .5); k.crate(-14.7, 22.4, .1, .5); k.crate(-14.6, 21.9, .2, .45, '#7a8a5a', .5); k.crate(-14.2, 23.2, .6, .4, '#9a6a3a');
    k.planter(-14.6, 12.6, .9); k.planter(-14.6, 10.4, .9);
    // east pavement
    k.bags(9.5, 12.5, 6); k.bags(9.4, 20.4, 5); k.bin(9.5, 16.8); k.signpost(9.4, 8.4, -PI / 2, '#b3261e'); k.newsbox(9.7, 23, -PI / 2, '#d9a520');
    k.pop();
    // neighbours out past curfew, keeping to the walls and the doorways
    const P = (x, z, tx, tz, pose, outfit) => { const q = F.w(x, 0, z); return k.person(q.x, q.z, F.ry(face(x, z, tx, tz)), { y: .17, pose, outfit, lod: 1 }); };
    P(-14.6, 14.2, -6, 11, 'watch', 'casual'); P(-14.2, 15.3, -6, 11, 'hold', 'student'); P(-14.7, 24.6, -11.5, 20, 'watch', 'crew');
    P(12.6, 13.4, -12, 11, 'watch', 'casual');
    k.finish('Tenth Avenue, still');
    STK.hold(S);
  }

  SC.kitchen.data = 'kitchen';
  SC.kitchen.build = async function (S, D) {
    const { base } = SC._h;
    const k = kit(S, D, I_KITCHEN), F = k.F, w = F.w;
    const hero = w(-8, 0, 17);
    await SC._h.baseA(S, D, 'hkCurfew', { shadow: 140, at: hero.toArray(), wet: true, lit: 1.6, land: { rough: .25, metal: .5, land: '#25272b' } });
    S.near = .2;
    const R = rng(2026);
    const A = workshop(S, F.O);
    const M = A.M;
    const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
    await SC._h.pause();
    // The hero facade: the Tenth Avenue face of the corner walk-up at x -15.5, z 7.5-15.6 (1910, 19.4 m), gets a fire escape. Daredevil has just come off its second landing.
    fireEscape(A, (u, y, d) => [-15.5 + d, y, 15.6 - u], half, { at: 1.64, span: 2 }, 4.3, 3.05, 6, 2.5);
    await SC._h.pause();
    // --- the checkpoint: barriers across the avenue south of the corner, trucks, light tower, the screen
    for (let i = 0; i < 6; i++) barrier(A, -7.5 + i * 3, 27.5, 0);
    for (const x of [-9.8 - 1.6, 9.7 + 1.8]) sawhorse(A, x, 27.5, 0, label('POLICE LINE DO NOT CROSS', { W: 512, H: 48, bg: '#2a5aa8', ink: '#fff', font: 'bold 30px Arial' }));
    for (const x of [-4.5, 4.5]) A.card(curfewSign(), x, 1.55, 27.18, .9, .9, { ry: PI, k: .25 });
    const flash = [];
    flash.push(...truck(A, 3.6, 18.5, 1.86, { decal: avtfDecal() }));
    flash.push(...truck(A, -2.5, 33.5, half, { decal: avtfDecal() }));
    flash.push(...car(A, -3.5, 5.5, 2.1, { type: 'suv', col: '#121315', bar: true }));
    k.flash(flash);
    A.at(11.2, 0, 8.8, face(11.2, 8.8, -12, 18) + half, () => {   // light tower trailer on the SE corner
      A.box('#d8d2c2', 0, .8, 0, 2.6, .9, 1.4, M.paint); for (const t of sides) A.cyl('#111', -.5, .35, t * .75, .35, .2, M.rubber, half);
      A.cyl('#c9c2b0', 0, 4.8, 0, .09, 7.4, M.metal); A.box('#3a3a3a', 0, 8.3, 0, .3, .1, 2.2, M.metal);
      for (const s of [-.8, -.27, .27, .8]) { A.box('#2b2b2b', 0, 8.55, s, .22, .38, .45, M.metal, 0, 0, .5); A.box('#ffffff', -.12, 8.5, s, .02, .3, .38, M.lit, 0, 0, .5); }
    });
    { const sp = new T.SpotLight('#eef3ff', 4.2, 60, .3, 1, 1.4); sp.position.copy(w(10.9, 8.6, 9)); sp.target.position.copy(w(-15.4, 6.6, 11.6)); sp.castShadow = true; sp.shadow.mapSize.setScalar(1024); sp.shadow.bias = -.0004; S.add(sp, sp.target); k.glow('#eef3ff', 7, 10.7, 8.5, 9.1, .9); }
    A.at(2, 0, 37.2, PI, () => {   // generator trailer and screen, facing up the avenue
      A.box('#2a2c2f', 0, .9, 0, 3.4, 1.1, 1.8, M.paint); for (const t of sides) A.cyl('#111', 0, .38, t * .95, .38, .22, M.rubber, half);
      A.box('#1a1b1d', 0, 1.6, 0, .3, 1.0, .3, M.metal); A.box('#0d0e10', 0, 3.85, 0, 5.4, 3.3, .25, M.matte);
    });
    fiskScreen(S, k, A, 2, 3.85, 37.05, PI, 5.1, 2.87);
    A.at(2, 0, 37.04, PI, () => A.card(label('CURFEW 8 PM  •  ALL VIGILANTE ACTIVITY IS NOW ILLEGAL  •  MAYOR WILSON FISK', { W: 1024, H: 64, bg: '#c8102e', ink: '#fff', font: 'bold 34px Arial' }), 0, 2.08, 0, 5.1, .32, { lit: true }));
    k.light('#9fb8ff', 2.5, 14, 2, 3.5, 33);
    await SC._h.pause();
    // the mayor's posters on the avenue, a DD tag on a shutter
    for (const [x, z, ry] of [[-15.42, 9.5, half], [-15.42, 12.4, half], [-15.42, 25.5, half], [-15.42, 29, half], [14.12, 12, -half], [14.12, 18.5, -half], [14.12, 31, -half], [-15.42, -14, half]]) A.card(fiskPoster(), x, 2.1, z, .9, 1.35, { ry, k: .12 });
    A.card(ddTag(), -15.4, 1.5, 33.5, 2.2, 1.1, { ry: half });
    await SC._h.pause();
    // sidewalk dressing
    const lamps = [[-9.8, 5.0, half], [9.7, -5.4, -half], [-9.8, 31, half], [9.7, 30, -half]];
    for (const [x, z, ry] of lamps) { streetlamp(A, x, z, ry); const lx = x + (x < 0 ? 2.75 : -2.75); k.light('#ffab55', 2.6, 24, lx, 8.9, z); k.glow('#ffb366', 4, lx, 9.3, z, .5); }
    streetSign(A, -10.2, 5.4, 'W 47 St', '10 Av', 0);
    hydrant(A, -9.9, 23.5); hydrant(A, 9.6, -20);
    mailbox(A, -10, -7.8, half);
    trash(A, -14.3, 26, 8, R); trash(A, -14.3, 6.6, 5, R); trash(A, 13.6, 24, 6, R);
    steamStack(A, S, k, K.still ? -4.4 : -3, K.still ? 13.2 : 12, R);
    k.steam(S, w(3, 0, -3), 1.1);
    await SC._h.pause();
    // parked cars; the curfew has emptied the traffic lanes
    const pal = ['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7a7f85'];
    const pc = (x, z, ry) => car(A, x, z, ry, { col: pal[R() * pal.length | 0], type: R() < .3 ? 'suv' : 'sedan', lights: false });
    for (let x = 18; x < 110; x += 5.6 + R() * 1.5) pc(x, 3.1, PI);
    for (let x = 20; x < 110; x += 5.6 + R() * 1.5) pc(x, -3.6, PI);
    for (let x = -18; x > -110; x -= 5.6 + R() * 1.5) pc(x, 3.1, PI);
    for (let z = -14; z > -120; z -= 5.6 + R() * 1.5) pc(7.4, z, half);
    for (let z = -14; z > -120; z -= 5.6 + R() * 1.5) pc(-7.8, z, half);
    for (let z = 40; z < 120; z += 5.6 + R() * 1.5) pc(7.4, z, half);
    car(A, -7.8, 40, half, { type: 'taxi', col: '#f2c318', lights: false });
    A.finish();

    await SC._h.pause();
    // --- people. Officers in the avenue, guns up at the fire escape; one has a curfew-breaker on his knees.
    const DD = [-12.6, 5.6, 11.6];
    for (const [x, z, st, o] of [[-6.5, 9.5, 'aimUp'], [-4.2, 13.5, 'aimUp', { light: true }], [-6.3, 12.6, 'kneel'], [-3.2, 7.2, 'aimUp'], [-1.5, 11.2, 'point'], [3.2, 16.4, 'aim', { visor: true }], [-8.4, 5.8, 'aim'], [1.5, 28.6, 'ready'], [5.8, 28.8, 'ready']])
      officer(S, w(x, 0, z), F.ry(st === 'ready' ? PI : face(x, z, DD[0], DD[2])), st, o || {});
    officer(S, w(-0.6, 2.95, 33.6), F.ry(PI - .2), 'aim', { visor: true });   // in the second truck's roof hatch
    pose(S, 'civilian', w(-11.3, .17, 20.4), F.ry(half + .25), { set: r => { r.body.position.y = -.42; for (const i of [0, 1]) { r.legs[i].rotation.x = 0; r.knees[i].rotation.x = 1.55; r.feet[i].rotation.x = .7; } r.arms[0].reach(-.12, .78, -.08, -1, .2, -1); r.arms[1].reach(.12, .78, -.08, 1, .2, -1); r.head.rotation.x = .35; r.trunk.rotation.x = .1; } });
    officer(S, w(-12.1, .17, 19.7), F.ry(half + .4), 'grab');
    await SC._h.pause();
    // Daredevil in the season-two black suit, mid-leap off the landing, club raised, diving at them.
    const ddBlack = hex => hex === '#4b0f1c' ? '#141114' : hex === '#842638' ? '#c3121f' : hex === '#4d141b' ? '#1e1517' : null;
    const dd = pose(S, 'daredevil', w(...DD), F.ry(half + .15), {
      paint: ddBlack,
      set: r => {
        r.body.rotation.x = .55; r.trunk.rotation.x = .25;
        r.legs[0].rotation.x = -1.2; r.knees[0].rotation.x = 1.6; r.legs[1].rotation.x = .25; r.knees[1].rotation.x = 1.05; r.feet[1].rotation.x = .4;
        r.arms[1].reach(.38, .85, .18, 1, -.4, -1); r.arms[0].reach(-.42, .3, .5, -1, -1, 0);
        r.head.rotation.x = .5;
      },
      live: (r, t, f) => { const s = Math.sin(t * 1.3); f.position.y = DD[1] + s * .1; },
    });
    if (dd) { const Pp = parts(), chip = std('#8f1622', .6); for (const [x, y, z] of [[.1, .5, .16], [-.12, .3, .15], [.06, .15, .14], [-.05, .58, .13]]) attach(dd.rig.trunk, mk(Pp.ball, chip, [.03, .02, .008]), x, y, z); }
    k.light('#c8d8ff', 1.1, 10, -10.5, 8, 11);
    k.light('#ff6a4a', 1.2, 10, -13, 1.5, 8);
    k.mist([[-6, .6, 16], [-1, .5, 22], [4, .6, 10], [-10, .6, 28], [0, .6, -10], [-30, .6, 1], [20, .6, 1]], '#7d889a', 16, .16);
    await SC._h.pause();
    // the rain itself comes with the look's weather (sky.js)
    { const eye = w(14, 15, 0).toArray(); for (const [x, z, c, o] of [[-6.95, 5, '#ffa24a', .5], [6.85, -5.4, '#ffa24a', .5], [-6.95, 31, '#ffa24a', .4], [6.85, 30, '#ffa24a', .4], [3.6, 18.5, '#ff2a3a', .5], [-2.5, 33.5, '#3a6aff', .45], [2, 36.5, '#d8e4ff', .4]]) k.streak(c, x, z, .07, 12, 2.2, eye, o); }

    S.label('Daredevil', ...w(DD[0], 8.4, DD[2]).toArray());
    S.label('Anti-Vigilante Task Force checkpoint', ...w(0, 4.5, 27.5).toArray());
    S.label('Mayor Fisk on the curfew screen', ...w(2, 6.2, 37).toArray());
    S.label('Tenth Avenue at West 47th Street', ...w(0, 3, -30).toArray());

    await SC._h.pause();
    // --- planned camera
    const W = (x, y, z) => w(x, y, z).toArray();
    const keys = [
      { p: W(14, 15, 0), t: W(-8.5, 4.5, 17), fov: 46, hold: 11, move: 5 },          // wide: across Tenth Ave onto the checkpoint, over the street trees
      { p: W(-2, 5, 2.5), t: W(-12.6, 5.6, 11.6), fov: 42, hold: 8, move: 5 },  // push in: Daredevil dropping on them
      { p: W(-5.5, 1.5, 15.5), t: W(-11.3, 1.1, 20.4), fov: 46, hold: 7, move: 5 },     // street level: the curfew-breaker
      { p: W(1, 2.6, 23), t: W(2, 3.9, 36.8), fov: 42, hold: 7, move: 6 },           // the mayor on the screen
      { p: W(30, 32, -30), t: W(-6, 2, 12), fov: 46, hold: 8, move: 6, arc: 4 },      // over the rooftops
    ];
    S.cam = { p: keys[0].p, t: keys[0].t, fov: keys[0].fov };
    S.frameAt = W;
    if (K.still) {
      // One frame: from the crosswalk at 47th Street, knee height, looking down Tenth Avenue. Daredevil is in the
      // air off the fire escape under the light tower's beam, the Task Force has its guns up at him, the
      // curfew-breaker is on his knees at the kerb and the mayor is on the screen behind the barriers.
      S.camPlanned = true; S.maxPolar = PI * .72; S.still = 6;
      S.cam = { p: W(-6.3, 1.15, 4.2), t: W(-10.6, 4.7, 15), fov: 66 }; S.orbit = { az: [-.75, .45], dist: [.5, 2.4], polar: [.8, PI * .66] };
      if (window.STK) { await SC._h.pause(); stillDress(S, F, face); }
      return;
    }
    loop(S, keys);
  };
})();
