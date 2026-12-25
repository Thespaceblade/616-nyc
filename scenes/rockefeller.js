// 616 NYC: Hawkeye (2021), "So This Is Christmas?": Christmas Eve at Rockefeller Center.
// Clint drops into the Rockefeller Center tree, Kate brings it down onto the rink with an acid arrow,
// and the two of them take the Tracksuit Mafia apart on the ice with every trick arrow they have left;
// then Kate pins Wilson Fisk in the doorway of the toy store with a net arrow.
// Plaza frame: x = east (towards Fifth Avenue), z = south, metres; the rink is at the scene origin.
// The plaza is sunk into the shared street level; the upper plaza, the flags, the tree and Rockefeller
// Plaza (the street) stay at street level, as on the real site.
(() => {
  if (!window.SC || !SC.rockefeller || !window.K) return;
  const H = SC._h, { T, std, emis, rng, C, GRID } = K;
  const Q = new URLSearchParams(location.search);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const tau = Math.PI * 2, sat = v => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const u = sat((v - a) / (b - a)); return u * u * (3 - 2 * u); };

  // ------------------------------------------------------------------ the real plan (measured footprints)
  // 30 Rockefeller Plaza's east face is at x = -12; Rockefeller Plaza (the street) runs between it and the tree.
  // The sunken plaza sits between the two low rink-side pavilions (x 9..39); the Channel Gardens run east from
  // x = 45 to Fifth Avenue between La Maison Francaise (south) and the British Empire Building (north).
  const AX = -2.5;                                   // Channel Gardens axis (z)
  const PD = 4.3;                                    // depth of the sunken plaza
  const PIT = { x0: 9, x1: 39, z0: -23, z1: 17.5 };
  const RINK = { x0: 15.6, x1: 33.6, z0: -20, z1: 15 }; // about 122 x 59 ft
  const TREE = [3.2, AX];                            // on the upper plaza, right behind Prometheus
  const TREE_H = 23;                                 // about 75 ft (ILM)
  const PROM = [12.2, AX];
  const LOOP = 48;

  P_preset();
  function P_preset() {
    // Christmas Eve, snowing: overcast city night, warm glow low in the sky, no stars.
    H.P.rockSnow = {
      sky: { top: '#0a0d16', mid: '#2a2b36', bot: '#14151b', stars: 0, sun: [.25, .45, -.85], sunCol: '#2a2a33', fog: '#262833', near: 160, far: 1500 },
      li: { sky: '#5a6688', ground: '#2b2624', hemi: .5, sunCol: '#b9c6ff', sun: .42, dir: [.25, .7, -.6] }, lit: 1.9, exp: 1.15, time: 'night', weather: 'snow',
    };
  }

  // ------------------------------------------------------------------ workshop: instanced by geometry + finish
  function workshop(parent, shadow = true) {
    const groups = new Map();
    const cube = new T.BoxGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 14), egg = new T.SphereGeometry(1, 16, 12),
      cone = new T.ConeGeometry(1, 1, 14), lo = new T.CylinderGeometry(1, 1, 1, 7);
    const E = new T.Euler(), Mx = new T.Matrix4();
    const matrix = (x, y, z, w, h, d, a = 0, b = 0, c = 0) => new T.Matrix4().makeRotationFromEuler(E.set(a, b, c, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    let frame = new T.Matrix4();
    function at(x, y, z, ry, fn, rx = 0, rz = 0) { const prev = frame; frame = prev.clone().multiply(matrix(x, y, z, 1, 1, 1, rx, ry, rz)); fn(); frame = prev; }
    function part(g, m, col, tr) {
      const k = g.uuid + '/' + m.uuid;
      if (!groups.has(k)) groups.set(k, { g, m, list: [] });
      groups.get(k).list.push([frame.clone().multiply(tr), C(col)]);
    }
    const box = (m, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => part(cube, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx = 0, rz = 0, g = drum) => part(g, m, col, matrix(x, y, z, r, h, r, rx, 0, rz));
    const oval = (m, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => part(egg, m, col, matrix(x, y, z, w, h, d, rx, ry, rz));
    const cone_ = (m, col, x, y, z, r, h, rx = 0, rz = 0) => part(cone, m, col, matrix(x, y, z, r, h, r, rx, 0, rz));
    function rod(m, col, a, b, r, g = drum) {
      const A = V(...a), B = V(...b), u = B.clone().sub(A);
      part(g, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.clone().normalize()), V(r, u.length(), r)));
    }
    function geo(g, m, col, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { part(g, m, col, matrix(x, y, z, s, s, s, rx, ry, rz)); }
    function finish() {
      const out = [];
      for (const { g, m, list } of groups.values()) {
        const mesh = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, b); });
        mesh.castShadow = shadow && !m.userData.noShadow; mesh.receiveShadow = shadow;
        parent.add(mesh); out.push(mesh);
      }
      groups.clear(); return out;
    }
    return { at, box, cyl, oval, cone: cone_, rod, geo, finish, lo };
  }

  // ------------------------------------------------------------------ canvas helpers
  const canvasTex = (w, h, draw, srgb = true) => { const t = K.tex(K.cv(w, h, draw), srgb); return t; };
  function noiseTex(base, spots, n, seed, w = 256) {
    return canvasTex(w, w, g => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; const s = 1 + R() * 3; g.globalAlpha = .12 + R() * .25; g.fillRect(R() * w, R() * w, s, s); } g.globalAlpha = 1; });
  }

  // Granite paving with a dusting of fresh snow gathered along the joints.
  function pavingMat(snow = .55, rep = 6) {
    const t = canvasTex(512, 512, g => {
      const R = rng(41); g.fillStyle = '#7d7a76'; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 128) { const v = 110 + R() * 30 | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 5})`; g.fillRect(x + ((y / 64) % 2) * 64 + 2, y + 2, 124, 60); }
      for (let i = 0; i < 9000; i++) { const v = 150 + R() * 100 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},${.15 + R() * .2})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
      // snow: soft drifts and footprints worn through
      for (let i = 0; i < 260 * snow; i++) { const x = R() * 512, y = R() * 512, r = 10 + R() * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(228,233,240,${.42 * snow})`); q.addColorStop(1, 'rgba(240,244,250,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.strokeStyle = `rgba(235,240,248,${.6 * snow})`; g.lineWidth = 3; for (let y = 0; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    });
    t.repeat.set(1 / rep, 1 / rep);
    return std('#ffffff', .82, 0, { map: t });
  }

  // ------------------------------------------------------------------ Rockefeller Center limestone
  // The shared walls carry UVs of one window bay per 0.25 u and one storey per 1/6 v. Paint each bay as the
  // complex has it: unbroken limestone piers, recessed windows with dark spandrels between them, so the
  // towers read as vertical ribbons; lit offices scattered by cell, Christmas Eve thin.
  let limeMat;
  function limestone() {
    if (limeMat) return limeMat;
    const W = 512, Hh = 768;
    const map = canvasTex(W, Hh, g => {
      const R = rng(77); g.fillStyle = '#c9c0b0'; g.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 20000; i++) { const v = 170 + R() * 50 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 16},.25)`; g.fillRect(R() * W, R() * Hh, 2, 2); }
      const bw = W / 4, fh = Hh / 6;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
        const x = i * bw, y = j * fh;
        g.fillStyle = '#5d5a55'; g.fillRect(x + bw * .3, y, bw * .4, fh);                // recessed ribbon
        g.fillStyle = '#4a4744'; g.fillRect(x + bw * .3, y + fh * .74, bw * .4, fh * .26); // spandrel
        g.fillStyle = '#1b2026'; g.fillRect(x + bw * .33, y + fh * .08, bw * .34, fh * .62); // glass
        g.fillStyle = '#6d6a64'; g.fillRect(x + bw * .495, y + fh * .08, bw * .01, fh * .62);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + bw * .3, y, bw * .02, fh);
      }
    });
    const em = canvasTex(W, Hh, g => { g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); const bw = W / 4, fh = Hh / 6; for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { g.fillStyle = '#ffffff'; g.fillRect(i * bw + bw * .33, j * fh + fh * .08, bw * .34, fh * .62); } });
    const m = std('#ffffff', .86, 0, { map, emissiveMap: em, emissive: '#ffd6a0', emissiveIntensity: 1 });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `
        vec2 rkCell = floor(vUv * vec2(4., 6.));
        float rkH = fract(sin(dot(rkCell, vec2(12.9898, 78.233))) * 43758.5453);
        float rkOn = step(.74, rkH) * (.55 + .45 * fract(rkH * 13.1));
        vec4 emissiveColor = texture2D( emissiveMap, vUv );
        totalEmissiveRadiance *= emissiveColor.rgb * rkOn;`);
    };
    m.customProgramCacheKey = () => 'rock-limestone';
    limeMat = m; return m;
  }

  // ------------------------------------------------------------------ the ground: sink the plaza into the shared street level
  // Ground surfaces from the shared city are cut over the sunken plaza with a world-space discard,
  // so nothing of the street plane covers the rink.
  function cutGround(S, toLocal) {
    const rect = new T.Vector4(PIT.x0 + .05, PIT.x1 - .05, PIT.z0 + .05, PIT.z1 - .05);
    const rot = new T.Vector2(Math.cos(GRID), Math.sin(GRID));
    S.scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.material || Array.isArray(o.material)) return;
      const ty = o.geometry.type; if (ty !== 'ShapeGeometry' && ty !== 'PlaneGeometry' && o.name !== 'Harbour') return;   // the ground sheets
      if (o.parent && o.parent.name === 'Rockefeller Plaza') return;
      const m = o.material; if (m.userData.rockCut) return; m.userData.rockCut = 1;
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = function (sh, r) {
        prev.call(this, sh, r);
        sh.uniforms.rkRect = { value: rect }; sh.uniforms.rkRot = { value: rot };
        sh.vertexShader = 'varying vec3 rkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rkW=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = 'varying vec3 rkW; uniform vec4 rkRect; uniform vec2 rkRot;\n' + sh.fragmentShader.replace('void main() {', `void main() {
          vec2 rkP=vec2(rkW.x*rkRot.x-rkW.z*rkRot.y, rkW.x*rkRot.y+rkW.z*rkRot.x);
          if(rkW.y<.8 && rkP.x>rkRect.x && rkP.x<rkRect.y && rkP.y>rkRect.z && rkP.y<rkRect.w) discard;`);
      };
      m.customProgramCacheKey = () => key + '-rockPit';
      m.needsUpdate = true;
    });
  }

  // ------------------------------------------------------------------ figures
  const has = k => window.CH && CH.kinds.includes(k);
  function fig(S, parent, kind, x, y, z, o = {}) {
    if (!window.CH) return null;
    const P = { add: g => parent.add(g), up: f => S.up(f), label: () => {} };
    try { return CH.figure(P, has(kind) ? kind : 'civilian', x, z, { y, ...o }); } catch (e) { console.warn('figure', kind, e); return null; }
  }
  // Repaint a figure: map from a material colour (hex) to a new material.
  function repaint(f, swap) {
    if (!f) return f;
    f.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return; const k = '#' + o.material.color.getHexString(); if (swap[k]) o.material = swap[k]; });
    return f;
  }
  function paintOf(f) { const s = new Set(); f?.traverse(o => { if (o.isMesh && o.material?.color) s.add('#' + o.material.color.getHexString()); }); return [...s]; }

  // Tracksuit Mafia: red track jackets and trousers with white side stripes.
  let trackMat;
  function tracksuit(S, parent, x, y, z, o = {}) {
    trackMat = trackMat || (() => {
      const map = canvasTex(256, 256, g => { g.fillStyle = '#b3141d'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4f1ea'; for (const u of [54, 70, 182, 198]) g.fillRect(u, 0, 8, 256); const R = rng(3); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${R() * .08})`; g.fillRect(R() * 256, R() * 256, 2, 2); } });
      return std('#ffffff', .62, 0, { map });
    })();
    const f = fig(S, parent, 'civilian', x, y, z, { outfit: 'crew', ...o });
    if (!f) return f;
    // the crew jacket and the black civilian trousers both become the red track suit
    repaint(f, { '#be6e1f': trackMat, '#161922': trackMat });
    return f;
  }

  // ------------------------------------------------------------------ the tree: a 75 ft Norway spruce, 50,000 multicoloured lights, the star
  function spruce(R) {
    const g = new T.Group();
    const pos = [], col = [], idx = [];
    const tiers = 17, segs = 40;
    for (let k = 0; k < tiers; k++) {
      const h0 = 1.6 + k * (TREE_H - 3.2) / tiers, u = (h0 - 1.6) / (TREE_H - 2.2);
      const r = 6.6 * Math.pow(1 - u, 1.02) + .35, drop = 2.5 + (1 - u) * 1.6, top = h0 + drop;
      const base = pos.length / 3, rings = 4;
      for (let j = 0; j <= rings; j++) {
        const f = j / rings;
        for (let i = 0; i <= segs; i++) {
          const a = i / segs * tau + k * .37, jag = (i % 2 ? .82 : 1.06) + (R() - .5) * .12;
          const rr = r * f * (j === rings ? jag : 1 - (1 - f) * .05) * (1 + .06 * Math.sin(a * 3 + k));
          const y = top - drop * Math.pow(f, .8) - (j === rings ? (i % 2 ? .1 : .42) * (1 - u * .5) : 0);
          pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
          const d = .55 + .45 * f + (R() - .5) * .12, sn = j === rings && R() < .14 ? 1 : 0;
          if (sn) col.push(.42, .45, .5); else col.push(.035 * d, .1 * d, .05 * d);
        }
      }
      for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) { const a = base + j * (segs + 1) + i, b = a + segs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const boughs = new T.Mesh(geo, std('#ffffff', .92, 0, { vertexColors: true, side: T.DoubleSide })); boughs.castShadow = true; boughs.receiveShadow = true; g.add(boughs);
    { // needle sprays over the boughs, so the silhouette breaks up like a real spruce
      const n = 3600, sg = new T.ConeGeometry(.24, .95, 5); sg.translate(0, .47, 0);
      const sp = new T.InstancedMesh(sg, std('#ffffff', .95), n), M4 = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
      for (let i = 0; i < n; i++) {
        const h = 1.8 + Math.pow(R(), .9) * (TREE_H - 3), u = (h - 1.6) / (TREE_H - 2.2), r = (6.6 * Math.pow(1 - u, 1.02) + .35) * (.82 + R() * .22), a = R() * tau;
        const dir = V(Math.cos(a), -.35 - R() * .3, Math.sin(a)).normalize(); q.setFromUnitVectors(up, dir);
        const k = .7 + R() * .6 + (1 - u) * .5; M4.compose(V(Math.cos(a) * r * .8, h - (r / 6.6) * 1.0, Math.sin(a) * r * .86), q, V(k, k, k)); sp.setMatrixAt(i, M4);
        const d = .6 + R() * .5; sp.setColorAt(i, C('#16301d').multiplyScalar(d));
      }
      sp.castShadow = true; g.add(sp);
    }
    const trunk = new T.Mesh(new T.CylinderGeometry(.22, .55, TREE_H - 1, 10), std('#3a2a1e', .95)); trunk.position.y = (TREE_H - 1) / 2; g.add(trunk);
    // lights: multicoloured LEDs strung round the boughs
    const lp = [], lc = [], cols = ['#ff3b2f', '#2bd35a', '#2f7bff', '#ffb12a', '#fff3d6', '#ff3b2f', '#2f7bff', '#ffd23a'].map(c => C(c));
    for (let i = 0; i < 16000; i++) {
      const h = 2 + Math.pow(R(), .85) * (TREE_H - 3), u = (h - 1.6) / (TREE_H - 2.2), r = (6.6 * Math.pow(1 - u, 1.02) + .3) * (.96 + R() * .16), a = R() * tau;
      lp.push(Math.cos(a) * r, h - (r / 6.6) * 1.2, Math.sin(a) * r); const c = cols[i % cols.length]; lc.push(c.r, c.g, c.b);
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
    const lm = new T.PointsMaterial({ map: K.dotTex, size: .55, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const lights = new T.Points(lg, lm); g.add(lights);
    // the star: a 3D starburst of crystal spikes, about 9 ft across
    const star = new T.Group(); star.position.y = TREE_H + .9;
    const crystal = new T.MeshStandardMaterial({ color: '#fff6dc', emissive: '#ffe2a0', emissiveIntensity: 2.6, roughness: .2, metalness: .3 });
    const spikeG = new T.ConeGeometry(.12, 1, 5); spikeG.translate(0, .5, 0);
    const spikes = new T.InstancedMesh(spikeG, crystal, 74), Mt = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < 74; i++) {
      const main = i < 5, a = main ? i / 5 * tau + Math.PI / 2 : R() * tau, z = main ? 0 : (R() - .5) * 1.1;
      const dir = V(Math.cos(a), Math.sin(a), z).normalize(), pts = main ? 1.45 : .35 + .9 * Math.pow(Math.abs(Math.cos((a - Math.PI / 2) * 2.5)), 3) * .8 + R() * .3;
      q.setFromUnitVectors(V(0, 1, 0), dir); Mt.compose(V(0, 0, 0), q, V(main ? 2.4 : 1.2, pts, main ? 2.4 : 1.2)); spikes.setMatrixAt(i, Mt);
    }
    star.add(spikes); g.add(star);
    return { g, lights, lm, star, boughs };
  }

  // ------------------------------------------------------------------ Prometheus (Paul Manship, 1934): gilded, 18 ft, inside the zodiac ring
  // The pedestal mountain and the ring go in the workshop; the figure is a diorama figure cast in gold,
  // tipped into the statue's diagonal plunge with the fire raised in his right hand.
  function prometheus(A, gold, parent, S) {
    const G = '#d9a63e';
    A.oval(gold, '#8f6a2c', 0, -PD + 1.1, 0, 1.5, 2.2, 1.3, 0, .4, 0);            // the mountain, rising from the pool
    A.oval(gold, '#8f6a2c', .3, -PD + .55, .8, 1.3, 1.1, 1.1);
    A.oval(gold, '#8f6a2c', -.2, -PD + .9, -.9, 1.1, 1.6, 1.0);
    A.geo(new T.TorusGeometry(3.7, .16, 10, 72), gold, G, 0, -.45, 0, 0, Math.PI / 2, 0);
    A.geo(new T.TorusGeometry(3.45, .05, 6, 72), gold, G, 0, -.45, 0, 0, Math.PI / 2, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * tau; A.box(gold, G, 0, -.45 + Math.sin(a) * 3.58, Math.cos(a) * 3.58, .18, .42, .42, a, 0, 0); }
    if (!window.CH || !parent) return;
    const holder = new T.Group(); holder.position.set(.15, -.9, 0); holder.rotation.set(0, Math.PI / 2, 0); parent.add(holder);
    const tilt = new T.Group(); tilt.rotation.z = -1.05; holder.add(tilt);
    let f; try { f = CH.figure({ add: g => tilt.add(g), up: () => {}, label: () => {} }, 'civilian', 0, 0, { pose: 'fall', y: -1.5, scale: 2.95, outfit: 'casual' }); } catch (e) { return; }
    const solid = new T.MeshStandardMaterial({ color: '#d9a640', metalness: 1, roughness: .28, emissive: '#6a420c', emissiveIntensity: .45, envMapIntensity: 1.6 });
    f.traverse(o => { if (o.isMesh) { o.material = solid; o.castShadow = true; } });
    // the flame
    const hand = f.rig?.hands?.[1];
    if (hand) { const fl = new T.Mesh(new T.ConeGeometry(.22, .7, 8), solid); fl.position.set(0, .35, 0); hand.add(fl); }
    void S;
  }

  // ------------------------------------------------------------------ a herald angel of the Channel Gardens (lit wire, trumpet raised)
  function angelGeo() {
    const segs = [];
    const L = (a, b) => segs.push(...a, ...b);
    for (let i = 0; i < 16; i++) { const a = i / 16 * tau, b = (i + 1) / 16 * tau; L([Math.cos(a) * .7, 0, Math.sin(a) * .5], [Math.cos(b) * .7, 0, Math.sin(b) * .5]); L([Math.cos(a) * .7, 0, Math.sin(a) * .5], [Math.cos(a) * .2, 1.7, Math.sin(a) * .16]); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * tau, b = (i + 1) / 12 * tau; L([Math.cos(a) * .2, 1.7, Math.sin(a) * .16], [Math.cos(b) * .2, 1.7, Math.sin(b) * .16]); L([Math.cos(a) * .17, 2.05 + Math.sin(a) * .17, 0], [Math.cos(b) * .17, 2.05 + Math.sin(b) * .17, 0]); }
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const t = k / 6; L([0, 1.55, -.1], [s * (.4 + t * .55), 2.6 - t * 1.3 + Math.sin(t * 3) * .2, -.35 - t * .2]); if (k) L([s * (.4 + (k - 1) / 6 * .55), 2.6 - (k - 1) / 6 * 1.3 + Math.sin((k - 1) / 6 * 3) * .2, -.35 - (k - 1) / 6 * .2], [s * (.4 + t * .55), 2.6 - t * 1.3 + Math.sin(t * 3) * .2, -.35 - t * .2]); }
    L([0, 1.9, .15], [0, 2.4, 1.25]); L([.05, 1.9, .15], [.05, 2.4, 1.25]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * tau; L([0, 2.4, 1.25], [Math.cos(a) * .16, 2.4 + Math.sin(a) * .16, 1.42]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(segs, 3)); return g;
  }

  // ------------------------------------------------------------------ vehicles: 2020s yellow cabs, cars and the Trust-A-Bro moving truck
  function vehicles(A, list, mats) {
    for (const v of list) A.at(v.x, 0, v.z, v.ry, () => {
      const L = v.kind === 'nv' ? 4.7 : 4.9, Wd = 1.85, col = v.col;
      if (v.kind === 'nv') {             // Nissan NV200 cab (a tall box van)
        A.box(mats.paint, col, 0, .78, 0, L, .9, Wd); A.box(mats.paint, col, -.2, 1.55, 0, L - 1.3, .75, Wd - .1);
        A.box(mats.glass, '#141a20', 1.05, 1.55, 0, .7, .62, Wd - .16, 0, 0, -.5); A.box(mats.glass, '#141a20', -.3, 1.6, 0, L - 2, .5, Wd - .05);
        A.box(mats.paint, col, 1.95, .62, 0, .9, .55, Wd - .02, 0, 0, .25);
      } else {                           // sedan (Camry-class)
        A.box(mats.paint, col, 0, .68, 0, L, .62, Wd); A.box(mats.paint, col, -.25, 1.22, 0, 2.5, .52, Wd - .2);
        A.box(mats.glass, '#141a20', -.25, 1.24, 0, 2.55, .44, Wd - .12); A.box(mats.paint, col, 1.65, .92, 0, 1.4, .16, Wd - .02, 0, 0, -.06);
      }
      if (v.taxi) { A.box(mats.lamp, '#ffe8b0', -.2, v.kind === 'nv' ? 2.02 : 1.56, 0, .55, .18, .28); A.box(mats.paint, '#151515', 0, .74, 0, L - .8, .06, Wd + .015); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(mats.tyre, '#141414', sx * (L / 2 - .9), .34, sz * (Wd / 2 - .05), .34, .24, Math.PI / 2);
      A.box(mats.lamp, '#fff4dc', L / 2 + .01, .78, .6, .04, .12, .3); A.box(mats.lamp, '#fff4dc', L / 2 + .01, .78, -.6, .04, .12, .3);
      A.box(mats.red, '#ff2a1a', -L / 2 - .01, .82, .62, .04, .14, .28); A.box(mats.red, '#ff2a1a', -L / 2 - .01, .82, -.62, .04, .14, .28);
      // snow on the roof
      A.box(mats.snow, '#f2f5fa', v.kind === 'nv' ? -.2 : -.25, v.kind === 'nv' ? 1.94 : 1.49, 0, v.kind === 'nv' ? L - 1.5 : 2.2, .04, Wd - .3);
    });
  }
  function truckSides() {
    return canvasTex(1024, 256, g => {
      g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 1024, 256);
      g.fillStyle = '#c3161f'; g.font = '900 104px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TRUST A BRO', 512, 112);
      g.fillStyle = '#1d4f2a'; g.font = '700 38px Arial, sans-serif'; g.fillText('MOVING & STORAGE', 512, 196);
      g.fillStyle = '#c3161f'; g.fillRect(0, 236, 1024, 20);
    });
  }
  function truck(parent, x, z, ry, s = 1) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    const side = std('#ffffff', .5, .05, { map: truckSides() }), white = std('#eeeae2', .5, .05), dark = std('#16191d', .3, .4), tyre = std('#141414', .9);
    const boxM = [side, side, white, white, white, white];
    const cargo = new T.Mesh(new T.BoxGeometry(6.6, 3.1, 2.45), [white, white, white, white, side, side]); cargo.position.set(-.9, 2.25, 0); g.add(cargo);
    const mx = cargo.material; mx[4] = side; mx[5] = side;
    const cab = new T.Mesh(new T.BoxGeometry(1.9, 2.1, 2.35), white); cab.position.set(3.4, 1.55, 0); g.add(cab);
    const ws = new T.Mesh(new T.BoxGeometry(.06, .9, 2.1), dark); ws.position.set(4.36, 2.05, 0); ws.rotation.z = -.15; g.add(ws);
    for (const sx of [-2.8, -1.6, 3.3]) for (const sz of [-1, 1]) { const w = new T.Mesh(new T.CylinderGeometry(.48, .48, .32, 14), tyre); w.rotation.x = Math.PI / 2; w.position.set(sx, .48, sz * 1.08); g.add(w); }
    const hl = emis('#fff3d2', 3); for (const sz of [-.85, .85]) { const h = new T.Mesh(new T.BoxGeometry(.05, .2, .35), hl); h.position.set(4.37, .95, sz); g.add(h); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    void boxM;
    return g;
  }

  // ------------------------------------------------------------------ BUILD
  SC.rockefeller.build = async function (S, D) {
    // Keep street furniture off the hand-built plaza.
    const toW = (x, z) => { const c = Math.cos(GRID), s = Math.sin(GRID); return [x * c + z * s, -x * s + z * c]; };
    const pc = toW((PIT.x0 + PIT.x1) / 2, (PIT.z0 + PIT.z1) / 2), tc = toW(TREE[0], TREE[1]);
    S.streetCut = [[pc[0], pc[1], 27], [tc[0], tc[1], 9], ...[0, 1, 2, 3].map(i => { const p = toW(50 + i * 16, AX); return [p[0], p[1], 10]; }), [...toW(-21, 31), 10]];
    await SC._h.pause();
    // Rockefeller Center's own buildings (1931-40, Indiana limestone) get their own facade.
    const hero = new Set();
    D.b.forEach(b => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); x /= r.length; z /= r.length; if (b[1] >= 1931 && b[1] <= 1940 && Math.hypot(x - pc[0], z - pc[1]) < 260) hero.add(x.toFixed(2) + ',' + z.toFixed(2)); });
    const B = await SC._h.baseA(S, D, 'rockSnow', { time: 'night', weather: 'snow', shadow: 260, at: [pc[0], 0, pc[1]], lit: 1.9, split: (x, z) => hero.has(x.toFixed(2) + ',' + z.toFixed(2)), filter: (x, z, h) => { const lx = x * Math.cos(GRID) - z * Math.sin(GRID), lz = x * Math.sin(GRID) + z * Math.cos(GRID); return !(h < 9 && lx > 7 && lx < 41 && lz > -36 && lz < 31); } });
    const lime = limestone();
    B.parts[0].group.traverse(o => { if (o.isMesh && o.name === 'Building walls') { o.material = lime; o.castShadow = o.receiveShadow = true; } });
    await SC._h.pause();
    // drop the generic sills and copings the shared city adds; the limestone has its own
    [...B.parts[0].group.children].forEach(o => { if (!/Building (walls|roofs)/.test(o.name)) B.parts[0].group.remove(o); });
    cutGround(S);

    const root = new T.Group(); root.rotation.y = GRID; root.name = 'Rockefeller Plaza'; S.add(root);
    const W = (x, y, z) => { const p = toW(x, z); return [p[0], y, p[1]]; };
    const R = rng(1225);
    const A = workshop(root), Afar = workshop(root, false);

    await SC._h.pause();
    // materials
    const granite = std('#ffffff', .78, 0, { map: noiseTex('#8a8580', ['#5d5955', '#b3aea7', '#6f6a64'], 9000, 7) });
    const graniteDark = std('#ffffff', .7, 0, { map: noiseTex('#4b4846', ['#2e2c2b', '#77726c'], 9000, 8) });
    const gold = new T.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: .26, emissive: '#7a4f10', emissiveIntensity: .35, envMapIntensity: 1.6 });
    const brass = std('#ffffff', .35, .85);
    const matte = std('#ffffff', .8), shiny = std('#ffffff', .3, .3);
    const lit = new T.MeshBasicMaterial({ color: '#ffffff' }); lit.userData.noShadow = true;
    const glass = std('#ffffff', .1, .6, { transparent: true, opacity: .42, envMapIntensity: 1.2 }); glass.userData.noShadow = true;
    const snow = std('#ffffff', .9, 0, { emissive: '#1a1e26', emissiveIntensity: .4 });
    const mats = { paint: std('#ffffff', .32, .35), glass: std('#ffffff', .08, .6), tyre: std('#ffffff', .9), lamp: lit, red: lit, snow };

    await SC._h.pause();
    // ---------------- the upper plaza deck around the rink (snowy granite), and Rockefeller Plaza
    const pave = pavingMat(.6, 5);
    const deck = (x0, x1, z0, z1, y = .21) => { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), pave); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 5, (z0 + uv.getY(i) * (z1 - z0)) / 5); root.add(m); };
    deck(-2, PIT.x0, -34, 29); deck(PIT.x1, 46, -34, 29); deck(PIT.x0, PIT.x1, -34, PIT.z0); deck(PIT.x0, PIT.x1, PIT.z1, 29);
    { // Rockefeller Plaza: the private street between 30 Rock and the tree, slush in the tyre tracks
      const t = canvasTex(256, 256, g => { const R2 = rng(5); g.fillStyle = '#2a2b2e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { const v = 30 + R2() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},.5)`; g.fillRect(R2() * 256, R2() * 256, 2, 2); } g.fillStyle = 'rgba(220,226,235,.55)'; for (let i = 0; i < 260; i++) { g.globalAlpha = R2() * .5; g.fillRect(0 + R2() * 256, R2() * 256, 3 + R2() * 8, 2 + R2() * 6); } g.globalAlpha = 1; g.fillStyle = 'rgba(230,235,240,.7)'; g.fillRect(0, 0, 28, 256); g.fillRect(228, 0, 28, 256); });
      t.repeat.set(1, 5); const m = new T.Mesh(new T.PlaneGeometry(10, 80), std('#ffffff', .35, .2, { map: t })); m.rotation.x = -Math.PI / 2; m.position.set(-7, .2, 0); m.receiveShadow = true; root.add(m);
      for (let z = -36; z <= 36; z += 2.4) A.cyl(matte, '#8f8b85', -1.7, .45, z, .2, .9);   // bollards
    }

    await SC._h.pause();
    // ---------------- the sunken plaza: floor, granite walls, rink-side restaurants, stairs, rail
    { const f = new T.Mesh(new T.PlaneGeometry(PIT.x1 - PIT.x0, PIT.z1 - PIT.z0), pavingMat(.12, 3)); f.rotation.x = -Math.PI / 2; f.position.set((PIT.x0 + PIT.x1) / 2, -PD, (PIT.z0 + PIT.z1) / 2); f.receiveShadow = true; root.add(f); }
    const wallT = .6;
    A.box(granite, '#cfc8be', PIT.x0 - wallT / 2, -PD / 2, (PIT.z0 + PIT.z1) / 2, wallT, PD + .4, PIT.z1 - PIT.z0 + 1.2);
    A.box(granite, '#cfc8be', PIT.x1 + wallT / 2, -PD / 2, (PIT.z0 + PIT.z1) / 2, wallT, PD + .4, PIT.z1 - PIT.z0 + 1.2);
    for (const [z, s] of [[PIT.z0, -1], [PIT.z1, 1]]) {
      A.box(granite, '#cfc8be', (PIT.x0 + PIT.x1) / 2, -.55, z + s * wallT / 2, PIT.x1 - PIT.x0, 1.3, wallT);          // parapet band
      A.box(graniteDark, '#9a948c', (PIT.x0 + PIT.x1) / 2, -PD + .15, z + s * wallT / 2, PIT.x1 - PIT.x0, .3, wallT);
      // the rink-side restaurants: glass fronts under the upper plaza, warm and full
      for (let x = PIT.x0 + 1.2; x < PIT.x1 - 1; x += 3.1) {
        A.box(lit, '#ffcf8f', x + 1.5, -PD + 1.6, z + s * (wallT + .3), 2.8, 2.6, .05);
        A.box(brass, '#4a3b28', x, -PD + 1.6, z + s * .1, .14, 2.9, .2);
        A.box(matte, '#3a2c24', x + 1.5, -PD + .45, z + s * (wallT - .25), 2.8, .9, .05);           // café chairs behind glass
      }
      A.box(brass, '#4a3b28', (PIT.x0 + PIT.x1) / 2, -PD + 3.1, z + s * .1, PIT.x1 - PIT.x0, .14, .2);
    }
    await SC._h.pause();
    // west wall behind Prometheus: the Aeschylus inscription
    {
      const t = canvasTex(1024, 96, g => { g.fillStyle = '#b8b1a6'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#4a3a1c'; g.font = '600 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PROMETHEUS, TEACHER IN EVERY ART, BROUGHT THE FIRE THAT HATH PROVED TO MORTALS A MEANS TO MIGHTY ENDS', 512, 50, 1000); });
      const m = new T.Mesh(new T.PlaneGeometry(18, 1.7), std('#ffffff', .7, 0, { map: t })); m.position.set(PIT.x0 + .02, -.9, AX); m.rotation.y = Math.PI / 2; root.add(m);
    }
    await SC._h.pause();
    // the fountain pool and Prometheus
    A.box(graniteDark, '#8d877f', PIT.x0 + 3.2, -PD + .35, AX, 6.2, .7, 13);
    { const w = new T.Mesh(new T.PlaneGeometry(5.6, 12.4), std('#0d1820', .08, .4)); w.rotation.x = -Math.PI / 2; w.position.set(PIT.x0 + 3.2, -PD + .62, AX); root.add(w); }
    A.at(PROM[0], 0, PROM[1], 0, () => prometheus(A, gold, null, S));
    { const pg = new T.Group(); pg.position.set(PROM[0], 0, PROM[1]); root.add(pg); prometheus({ oval() {}, geo() {}, box() {} }, gold, pg, S); }
    await SC._h.pause();
    // stairs down in the east corners, beside the Channel Gardens overlook
    for (const s of [-1, 1]) {
      const zc = s < 0 ? PIT.z0 + 1.4 : PIT.z1 - 1.4;
      for (let i = 0; i < 26; i++) A.box(granite, '#c9c2b8', PIT.x1 - .2 - i * .3, -PD + (PD / 26) * (26 - i) - .1, zc, .32, .2, 2.6);
      A.box(granite, '#bdb6ac', PIT.x1 - 4, -PD / 2 - .3, zc - s * 1.4, 8, PD - .4, .25);
    }
    await SC._h.pause();
    // bronze guard rail round the top of the pit, with gaps at the stairs
    for (const [a, b, z] of [[PIT.x0, PIT.x1 - 8.5, PIT.z0 - .1], [PIT.x0, PIT.x1 - 8.5, PIT.z1 + .1]]) { A.box(brass, '#6d5530', (a + b) / 2, 1.05, z, b - a, .08, .08); for (let x = a; x <= b; x += 1.2) A.box(brass, '#6d5530', x, .55, z, .05, 1, .05); }
    for (const [a, b] of [[PIT.z0 + 3, AX - 9.5], [AX + 9.5, PIT.z1 - 3]]) { A.box(brass, '#6d5530', PIT.x1 + .1, 1.05, (a + b) / 2, .08, .08, b - a); for (let z = a; z <= b; z += 1.2) A.box(brass, '#6d5530', PIT.x1 + .1, .55, z, .05, 1, .05); }
    A.box(brass, '#6d5530', PIT.x1 + .1, 1.05, AX, .08, .08, 19);
    for (let z = AX - 9.5; z <= AX + 9.5; z += 1.2) A.box(brass, '#6d5530', PIT.x1 + .1, .55, z, .05, 1, .05);
    A.box(brass, '#6d5530', PIT.x0 - .1, 1.05, (PIT.z0 + PIT.z1) / 2, .08, .08, PIT.z1 - PIT.z0);

    await SC._h.pause();
    // ---------------- the rink
    const ice = new T.Mesh(new T.PlaneGeometry(RINK.x1 - RINK.x0, RINK.z1 - RINK.z0), new T.MeshPhysicalMaterial({
      color: '#8797a8', roughness: .62, metalness: 0, clearcoat: .12, clearcoatRoughness: .6,
      map: canvasTex(512, 512, g => { const R2 = rng(9); g.fillStyle = '#eef3f8'; g.fillRect(0, 0, 512, 512); g.globalAlpha = .25; for (let i = 0; i < 700; i++) { g.strokeStyle = R2() < .5 ? '#b8c6d4' : '#ffffff'; g.lineWidth = .5 + R2() * 1.5; g.beginPath(); const x = R2() * 512, y = R2() * 512, a = R2() * tau, r = 30 + R2() * 160; g.arc(x, y, r, a, a + .4 + R2()); g.stroke(); } g.globalAlpha = 1; })
    }));
    ice.rotation.x = -Math.PI / 2; ice.position.set((RINK.x0 + RINK.x1) / 2, -PD + .06, (RINK.z0 + RINK.z1) / 2); ice.receiveShadow = true; root.add(ice);
    { // dasher boards: white with a gold cap rail
      const bx = [[RINK.x0, RINK.x1, RINK.z0 - .1, 'x'], [RINK.x0, RINK.x1, RINK.z1 + .1, 'x'], [RINK.z0, RINK.z1, RINK.x0 - .1, 'z'], [RINK.z0, RINK.z1, RINK.x1 + .1, 'z']];
      for (const [a, b, c, ax] of bx) {
        const L = b - a, m = (a + b) / 2;
        if (ax === 'x') { A.box(shiny, '#f2f0ea', m, -PD + .55, c, L + .2, 1.1, .12); A.box(brass, '#c49a3a', m, -PD + 1.12, c, L + .3, .07, .2); }
        else { A.box(shiny, '#f2f0ea', c, -PD + .55, m, .12, 1.1, L + .2); A.box(brass, '#c49a3a', c, -PD + 1.12, m, .2, .07, L + .3); }
      }
    }

    await SC._h.pause();
    // ---------------- flags round the rink: gold and silver for Christmas
    const flagPts = [];
    for (let x = PIT.x0 + .6; x <= PIT.x1 - .3; x += 1.9) { flagPts.push([x, PIT.z0 - .9, 1]); flagPts.push([x, PIT.z1 + .9, 1]); }
    for (let z = PIT.z0 + .6; z <= PIT.z1 - .4; z += 1.9) if (Math.abs(z - AX) > 9.8) flagPts.push([PIT.x1 + .9, z, 0]);
    for (const [x, z] of flagPts) { A.cyl(brass, '#cdd0d4', x, 3.8, z, .05, 7.6, 0, 0, A.lo); A.oval(gold, '#e0b450', x, 7.68, z, .09, .09, .09); A.cyl(granite, '#bbb4aa', x, .12, z, .16, .24, 0, 0, A.lo); }
    const flagG = new T.PlaneGeometry(1.8, 1.15, 6, 2); flagG.translate(.92, 0, 0);
    { const p = flagG.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.8; p.setZ(i, Math.sin(u * 6) * .14 * u); } flagG.computeVertexNormals(); }
    const flags = new T.InstancedMesh(flagG, std('#ffffff', .5, .35, { side: T.DoubleSide, emissive: '#262016', emissiveIntensity: .5 }), flagPts.length);
    const fM = new T.Matrix4(), fQ = new T.Quaternion(), fE = new T.Euler(), fP = V(0, 0, 0), fS = V(1, 1, 1);
    const flagAng = flagPts.map(([x, z, side]) => side ? (z < AX ? -1.2 : 1.2) : 0);
    flagPts.forEach(([x, z], i) => flags.setColorAt(i, C(Math.round((x + z) / 1.9) % 2 ? '#d5ab4a' : '#c9ced6')));
    const setFlags = t => { flagPts.forEach(([x, z], i) => { fE.set(0, flagAng[i] + Math.sin(t * 1.3 + i * .7) * .25, 0); fQ.setFromEuler(fE); fP.set(x, 6.95, z); fM.compose(fP, fQ, fS); flags.setMatrixAt(i, fM); }); flags.instanceMatrix.needsUpdate = true; };
    setFlags(0); flags.castShadow = true; root.add(flags);

    await SC._h.pause();
    // ---------------- the Channel Gardens: pools, winter beds and the twelve herald angels
    for (let i = 0; i < 6; i++) {
      const x = 50 + i * 9.4;
      A.box(granite, '#bdb6ab', x, .35, AX, 7.6, .5, 3.2); A.box(mats.glass, '#0c151c', x, .56, AX, 7, .06, 2.6);
      for (const s of [-1, 1]) {
        A.box(granite, '#b5aea3', x, .3, AX + s * 4.4, 8.4, .6, 3.2);
        A.box(snow, '#e9eef5', x, .63, AX + s * 4.4, 8.2, .06, 3);
        for (let k = 0; k < 4; k++) { const ex = x - 3.2 + k * 2.1 + (R() - .5) * .3; A.cone(matte, '#1f3b28', ex, 1.35, AX + s * 4.4, .55, 1.6); A.cone(snow, '#eef2f7', ex, 2.1, AX + s * 4.4, .3, .5); }
      }
    }
    const angelM = new T.LineBasicMaterial({ color: '#fff7e2', transparent: true, opacity: .95 });
    const aG = angelGeo();
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1, x = 49 + Math.floor(i / 2) * 9.4, z = AX + s * 4.4;
      const a = new T.LineSegments(aG, angelM); a.position.set(x, .66, z); a.rotation.y = -Math.PI / 2 + s * .18; a.scale.setScalar(1.25); root.add(a);
      const gl = K.glow({ add: o => root.add(o) }, '#fff1cf', 4.2, x, 2.3, z, .35);
      void gl;
    }
    await SC._h.pause();
    // the channel's building faces: limestone with lit shop windows and wreaths
    for (const [z0, s] of [[-12, -1], [7, 1]]) {
      for (let x = 46.5; x < 104; x += 4.2) {
        A.box(lit, '#ffd9a0', x, 2.2, z0 + s * .02, 3.2, 2.8, .04);
        A.box(brass, '#3e3225', x, 3.75, z0 + s * .05, 3.6, .25, .12);
        A.geo(new T.TorusGeometry(.42, .13, 6, 14), matte, '#1f3a26', x, 4.7, z0 - s * .1 + s * .05, 0, 0, 0);
        A.oval(matte, '#b3191f', x, 4.35, z0 + s * .2, .12, .12, .06);
      }
    }

    await SC._h.pause();
    // ---------------- 30 Rockefeller Plaza: the east entrance (Lee Lawrie's Wisdom, gilded) and the toy store
    {
      const x = -12.05;
      { // Lee Lawrie's Wisdom over the entrance: the bearded figure with the compass, between the clouds and rays
        const relief = canvasTex(1024, 420, g => {
          g.fillStyle = '#2c3a4a'; g.fillRect(0, 0, 1024, 420);
          g.strokeStyle = '#e3b85a'; g.lineWidth = 7;
          for (let i = 0; i < 22; i++) { const a = Math.PI * (.08 + .84 * i / 21); g.beginPath(); g.moveTo(512, 300); g.lineTo(512 - Math.cos(a) * 560, 300 - Math.sin(a) * 300); g.stroke(); }
          g.fillStyle = '#d7a948';
          for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(80 + i * 108, 360 + (i % 2) * 18, 80, 40, 0, 0, tau); g.fill(); }
          g.beginPath(); g.ellipse(512, 120, 70, 82, 0, 0, tau); g.fill();                         // head
          g.beginPath(); g.moveTo(450, 170); g.lineTo(574, 170); g.lineTo(612, 330); g.lineTo(412, 330); g.fill();   // beard and shoulders
          g.beginPath(); g.moveTo(560, 170); g.lineTo(860, 120); g.lineTo(870, 150); g.lineTo(575, 210); g.fill(); // arm
          g.strokeStyle = '#f2cf78'; g.lineWidth = 12; g.beginPath(); g.moveTo(860, 130); g.lineTo(760, 410); g.moveTo(860, 130); g.lineTo(950, 410); g.stroke(); // compass
          g.fillStyle = '#b2232a'; g.fillRect(0, 404, 1024, 16);
        });
        const m = new T.Mesh(new T.PlaneGeometry(12, 4.9), std('#ffffff', .4, .55, { map: relief, emissive: '#3a2a10', emissiveIntensity: .35 }));
        m.position.set(x + .35, 10.7, AX); m.rotation.y = Math.PI / 2; root.add(m);
        A.box(granite, '#c3bbae', x + .2, 10.7, AX, .3, 5.3, 12.5);
      }
      A.box(lit, '#ffe4b8', x + .1, 6.6, AX, .05, 4.2, 9.6);                              // glass-block screen
      A.box(brass, '#4a3b28', x + .3, 4.2, AX, .3, .25, 12);
      for (let i = -2; i <= 2; i++) A.box(glass, '#9bb3c4', x + .08, 1.8, AX + i * 2.2, .06, 3.4, 2);
      // Christmas: a lit garland along the plaza front
      A.box(matte, '#1d3a25', x + .25, 4.75, 0, .35, .35, 56);
      for (let z = -28; z <= 28; z += .7) A.oval(lit, ['#ffd27a', '#ff5a4a', '#7fd1ff', '#ffffff'][Math.round(z / .7) & 3], x + .45, 4.7 + Math.sin(z) * .12, z, .05, .05, .05);
    }
    await SC._h.pause();
    // FAO Schwarz: the 49th Street entrance of 30 Rock, flanked by its two toy soldiers, windows full of toys
    const fao = { x: -21, z: 28 };
    {
      const t = canvasTex(1024, 160, g => { g.clearRect(0, 0, 1024, 160); g.fillStyle = '#ffffff'; g.font = '700 120px "Arial Rounded MT Bold", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FAO SCHWARZ', 512, 84); });
      const sgn = new T.Mesh(new T.PlaneGeometry(7.5, 1.17), new T.MeshBasicMaterial({ map: t, transparent: true, color: '#ffffff' })); sgn.position.set(fao.x, 5.7, fao.z + .32); root.add(sgn);
      const shelves = canvasTex(1024, 256, g => {
        const R2 = rng(12); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#f6d7a2'); gr.addColorStop(1, '#c98a52'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
        for (let y = 60; y < 256; y += 64) { g.fillStyle = '#7a4a2a'; g.fillRect(0, y, 1024, 6); for (let x = 8; x < 1016; x += 18 + R2() * 16) { const c = ['#d0302a', '#2f62c8', '#f2c41c', '#8a5a32', '#3aa05a', '#f2f2f2', '#e86ab0'][(R2() * 7) | 0], k = R2(); g.fillStyle = c; if (k < .35) { g.beginPath(); g.arc(x + 8, y - 22, 13, 0, tau); g.arc(x + 8, y - 40, 9, 0, tau); g.fill(); g.beginPath(); g.arc(x + 1, y - 47, 4, 0, tau); g.arc(x + 15, y - 47, 4, 0, tau); g.fill(); } else if (k < .6) { g.beginPath(); g.arc(x + 9, y - 10, 10, 0, tau); g.fill(); } else { const w = 12 + R2() * 12, h = 16 + R2() * 26; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y - h + 4, w - 4, 4); } } }
        g.fillStyle = '#2b2b2b'; g.fillRect(470, 0, 84, 256); g.fillStyle = '#f2e6c8'; g.beginPath(); g.arc(512, 70, 30, 0, tau); g.fill();   // the clock tower inside
      });
      const back = new T.Mesh(new T.PlaneGeometry(14, 4.4), new T.MeshBasicMaterial({ map: shelves, color: '#d8c4a4' })); back.position.set(fao.x, 2.4, fao.z + .03); root.add(back);
      A.box(matte, '#1c1a19', fao.x, 4.75, fao.z + .25, 14.6, .5, .4);                      // fascia
      for (let i = -3; i <= 3; i++) A.box(brass, '#2a2622', fao.x + i * 2.33, 2.4, fao.z + .18, .14, 4.3, .14);
      A.box(glass, '#a7b9c6', fao.x, 2.4, fao.z + .12, 14, 4.3, .04);
      // the two toy soldiers flanking the doors
      for (const dx of [-2.7, 2.7]) A.at(fao.x + dx, .2, fao.z + 1.2, 0, () => {
        A.cyl(shiny, '#1d2b6b', 0, 1.1, 0, .3, 1.2); A.cyl(shiny, '#b41e25', 0, 2.2, 0, .36, 1.1); A.oval(matte, '#f0c9a4', 0, 3.0, 0, .28, .3, .28);
        A.cyl(shiny, '#111111', 0, 3.62, 0, .3, .78); A.box(brass, '#e2b54a', 0, 2.35, .35, .5, .06, .06); A.cyl(shiny, '#111111', 0, .25, 0, .34, .5);
        A.oval(matte, '#c0262c', 0, 3.0, .27, .04, .04, .03);
      });
    }

    await SC._h.pause();
    // ---------------- vehicles: cabs and cars on Fifth Avenue, 49th and 50th Streets; Trust-A-Bro trucks
    const veh = [];
    const cabCol = '#f7b500', carCols = ['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246'];
    for (let z = -80; z < 80; z += 7 + R() * 9) { const lane = 112 + Math.floor(R() * 4) * 3.2; if (Math.abs(z - AX) < 6 && R() < .5) continue; const taxi = R() < .55; veh.push({ x: lane, z, ry: Math.PI / 2, kind: taxi && R() < .35 ? 'nv' : 'sedan', taxi, col: taxi ? cabCol : carCols[(R() * 6) | 0] }); }
    for (const zs of [-40, 35]) for (let x = -150; x < 100; x += 8 + R() * 14) { if (x > -14 && x < 8) continue; if (zs > 0 && x > -40 && x < -2) continue; const taxi = R() < .5; veh.push({ x, z: zs + (R() < .5 ? -1.6 : 1.6), ry: R() < .5 ? 0 : Math.PI, kind: taxi && R() < .3 ? 'nv' : 'sedan', taxi, col: taxi ? cabCol : carCols[(R() * 6) | 0] }); }
    vehicles(A, veh, mats);
    const bigTruck = truck(root, -6.8, 16, -Math.PI / 2 - .12);
    const truck2 = truck(root, -7, -31, Math.PI / 2 + .15);
    void bigTruck; void truck2;

    await SC._h.pause();
    // ---------------- people: party guests, LARPers, shoppers in winter coats behind the flags
    const people = new T.Group(); root.add(people);
    const crowdAt = [];
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = PIT.x0 + 2 + R() * (PIT.x1 - PIT.x0 - 4), z = side < 0 ? PIT.z0 - 3.4 - R() * 4 : PIT.z1 + 3.4 + R() * 4; crowdAt.push([x, z, side < 0 ? 0 : Math.PI, i]); }
    for (let i = 0; i < 10; i++) { const x = 47 + R() * 55, z = AX + (R() < .5 ? -1 : 1) * (6.8 + R() * 2.5); crowdAt.push([x, z, -Math.PI / 2 + (R() - .5), i + 30]); }
    for (const [x, z, ry, i] of crowdAt) { if ((i & 7) === 7) await SC._h.pause(); const pose = i % 5 === 0 ? 'run' : i % 3 ? 'watch' : 'gesture'; fig(S, people, 'civilian', x, 0, z, { ry: pose === 'run' ? ry + Math.PI / 2 : ry + (R() - .5) * .6, pose, outfit: i % 4 === 0 ? 'tailored' : i % 4 === 1 ? 'casual' : '', phase: R() * 6 }); }
    await SC._h.pause();
    // party guests evacuated out of 30 Rock by the LARPers (one in fire-brigade gear)
    for (let i = 0; i < 7; i++) fig(S, people, 'civilian', -9 + R() * 3, 0, -10 - i * 2.1, { ry: Math.PI + .3, pose: 'run', outfit: 'tailored', phase: i });
    fig(S, people, 'civilian', -6.4, 0, -6.5, { ry: -Math.PI / 2, pose: 'gesture', outfit: 'uniform' });
    fig(S, people, 'civilian', -6.9, 0, -24, { ry: Math.PI, pose: 'gesture', outfit: 'crew' });

    await SC._h.pause();
    // ---------------- the tree, Clint in it with the owl, and the fall
    const treeRoot = new T.Group(); treeRoot.position.set(TREE[0], .2, TREE[1]); root.add(treeRoot);
    A.cyl(graniteDark, '#3b3734', TREE[0], .4, TREE[1], 2.2, .4);
    const pivot = new T.Group(); pivot.position.set(1.6, 0, 0); treeRoot.add(pivot);   // the acid-cut hinge on the rink side
    const tree = spruce(R); tree.g.position.set(-1.6, 0, 0); pivot.add(tree.g);
    const clintTree = fig(S, tree.g, 'hawkeye-2021', 4.4, 12.2, 1.6, { ry: Math.PI / 2 + .4, pose: 'cling', phase: .6 });
    const owlG = new T.Group();
    { const ow = std('#6d4a2e', .9), face = std('#e8dcc4', .9), eyeM = emis('#ffd23a', 1.2);
      const b = new T.Mesh(new T.SphereGeometry(.09, 10, 8), ow); b.scale.set(1, 1.25, .95); owlG.add(b);
      const h = new T.Mesh(new T.SphereGeometry(.07, 10, 8), ow); h.position.y = .13; owlG.add(h);
      const f2 = new T.Mesh(new T.CircleGeometry(.05, 12), face); f2.position.set(0, .13, .066); owlG.add(f2);
      for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.014, 6, 6), eyeM); e.position.set(s * .025, .14, .07); owlG.add(e); } }
    const owlTree = owlG.clone(); owlTree.position.set(4.9, 13.4, 2.2); owlTree.rotation.y = Math.PI / 2; tree.g.add(owlTree);
    await SC._h.pause();
    // acid arrow at the base: green fizz eating the trunk
    const acid = K.glow({ add: o => treeRoot.add(o) }, '#7dff6a', 2.4, 1.7, .8, 0, .0);
    const treeLight = new T.PointLight('#ffcf8a', .7, 40, 1.6); treeLight.position.set(0, 12, 0); tree.g.add(treeLight);
    const starGlow = K.glow({ add: o => tree.g.add(o) }, '#ffe7a8', 9, 0, TREE_H + .9, 0, .9);
    const fallDir = V(1, 0, -.42).normalize(), fallAxis = V(0, 1, 0).cross(fallDir).normalize();
    const FALL_ANGLE = 1.5 + .2;   // over the wall and down onto the ice

    await SC._h.pause();
    // ---------------- Kate (two places in the loop), Clint on the ice, the Tracksuits and the trick arrows
    const cast = new T.Group(); root.add(cast);
    const AIM = .33, aimAt = (x, z, tx, tz) => Math.atan2(tx - x, tz - z) + AIM;
    const kateTop = fig(S, cast, 'katebishop', 7.5, .2, -20.5, { ry: -.35 + Math.PI, pose: 'shoot-bow', phase: 1 });
    if (kateTop) kateTop.rotation.y = aimAt(7.5, -20.5, TREE[0], TREE[1]);
    const iy = -PD + .06;
    const heroes = new T.Group(); cast.add(heroes);
    // (the still stands them back to back across the rink's axis, so both read in profile with the tree behind)
    const HC = K.still ? [25.2, AX - .62, 28.6, -8.6] : [25.6, -1.6, 20, -6], HK = K.still ? [25.2, AX + .62, 28.8, 3.4] : [24.6, -.4, 30.5, 3.5];
    const clintIce = fig(S, heroes, 'hawkeye-2021', HC[0], iy, HC[1], { ry: aimAt(...HC), pose: 'shoot-bow', phase: .3 });
    const kateIce = fig(S, heroes, 'katebishop', HK[0], iy, HK[1], { ry: aimAt(...HK), pose: 'shoot-bow', phase: 1.4 });
    await SC._h.pause();
    // the Tracksuit Mafia on the ice and round the rink
    const thugs = [];
    const T_ = (x, z, ry, pose, o = {}) => { const f = tracksuit(S, cast, x, o.y ?? iy, z, { ry, pose, phase: R() * 5 }); if (f) thugs.push(f); return f; };
    T_(29.5, -5.5, -.7, 'run'); T_(21.5, 3.5, 2.4, 'punch'); T_(20, -6, .7, 'fight'); T_(30.5, 3.5, -2.2, 'fight');
    if (K.still) { T_(28.4, -8.4, aimAt(28.4, -8.4, 25.2, -3.1) - AIM, 'run'); T_(28.7, 3.5, aimAt(28.7, 3.5, 25.2, -1.9) - AIM, 'fight'); T_(22.6, -6.2, 1.2, 'fall'); }
    T_(27.5, 9.5, 3.1, 'run'); T_(18.5, -13, .2, 'run'); T_(31.5, -14, -.4, 'fight');
    await SC._h.pause();
    // pepper-spray arrow: an orange cloud and five of them doubled over in it
    const pepperAt = [19.5, 10.5];
    for (let i = 0; i < 5; i++) T_(pepperAt[0] - 2 + (i % 3) * 1.6, pepperAt[1] - 1.5 + Math.floor(i / 3) * 2.2, R() * tau, 'crouch');
    const pepper = []; for (let i = 0; i < 26; i++) pepper.push([pepperAt[0] + (R() - .5) * 6, iy + .6 + R() * 2.4, pepperAt[1] + (R() - .5) * 5]);
    const pepperG = new T.BufferGeometry(); pepperG.setAttribute('position', new T.Float32BufferAttribute(pepper.flat(), 3));
    const pepperM = new T.PointsMaterial({ map: K.smokeTex, color: '#ff8a2a', size: 4.2, transparent: true, opacity: .55, depthWrite: false }); root.add(new T.Points(pepperG, pepperM));
    await SC._h.pause();
    // cryo arrow: a leg frozen solid in a block of ice
    T_(23, -11.5, -.3, 'fight');
    A.box(new T.MeshPhysicalMaterial({ color: '#cfeaff', roughness: .1, transmission: .0, transparent: true, opacity: .62, clearcoat: 1 }), '#d6f0ff', 22.95, iy + .45, -11.4, .55, .9, .55, 0, .3, 0);
    await SC._h.pause();
    // airbag arrow: the bag fills and flings two of them across the ice
    const airbag = new T.Mesh(new T.SphereGeometry(1, 24, 16), std('#f4f1e8', .55, 0)); airbag.position.set(30, iy + 1.3, 10); airbag.scale.set(1.9, 1.3, 1.6); airbag.castShadow = true; root.add(airbag);
    const flung = [T_(31.2, 12.5, 2.6, 'fall', { y: iy + 2.4 }), T_(28.6, 12.8, -2.8, 'fall', { y: iy + 1.6 })];
    await SC._h.pause();
    // flare arrow on the ice
    const FL = K.still ? [21.5, -8.5] : [32.5, -17];
    const flare = K.glow({ add: o => root.add(o) }, '#ff4a6a', 7, FL[0], iy + .4, FL[1], .9);
    const flareL = new T.PointLight('#ff3550', 2.2, 18, 1.8); flareL.position.set(FL[0], iy + .6, FL[1]); root.add(flareL);
    await SC._h.pause();
    // electricity arrow: an electromagnet strung between two flagpoles; their guns stuck to the poles
    const poleX = i => PIT.x0 + .6 + i * 1.9, magA = [poleX(6), PIT.z0 - .9], magB = [poleX(8), PIT.z0 - .9];
    for (let i = 0; i < 7; i++) A.box(shiny, '#111214', (i < 4 ? magA[0] : magB[0]) + (i % 2 ? .08 : -.08), 2.4 + (i % 4) * .6, magA[1] + .07, .06, .18, .55, .3 * i, 0, 1.2);
    const arcG = new T.BufferGeometry(), arcN = 24; arcG.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(arcN * 2 * 3 * 3), 3));
    const arcs = new T.LineSegments(arcG, new T.LineBasicMaterial({ color: '#b7d8ff', transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false })); root.add(arcs);
    const arcGlow = K.glow({ add: o => root.add(o) }, '#8fc0ff', 6, (magA[0] + magB[0]) / 2, 3.6, magA[1], .7);
    T_(23.5, PIT.z0 - 3.2, Math.PI, 'fight', { y: .2 }); T_(24.8, PIT.z0 - 4, Math.PI + .4, 'punch', { y: .2 });
    await SC._h.pause();
    // drone arrow: a henchman hauled up off the ice by his ankle
    const drone = new T.Group(); root.add(drone);
    { const d = new T.Mesh(new T.CylinderGeometry(.08, .12, .5, 8), std('#2a2b30', .4, .6)); d.rotation.z = Math.PI / 2; drone.add(d); const fl = K.glow({ add: o => drone.add(o) }, '#ffb46a', .9, -.35, 0, 0, .9); void fl; }
    const hauled = tracksuit(S, root, 0, 0, 0, { pose: 'fall', phase: 2 });
    const tether = new T.Line(new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 1, 0)]), new T.LineBasicMaterial({ color: '#d9dde2' })); root.add(tether);
    await SC._h.pause();
    // the shrunk truck, carried off by the owl
    const owlFly = owlG.clone(); owlFly.scale.setScalar(1.2); root.add(owlFly);
    const tiny = truck(owlFly, 0, -.16, 0, .028); tiny.position.y = -.24;
    await SC._h.pause();
    // arrows stuck in the ice and the fallen tree
    for (let i = 0; i < 9; i++) { const x = 18 + R() * 14, z = -16 + R() * 28; A.rod(matte, '#2b2b2e', [x, iy, z], [x + (R() - .5) * .3, iy + .7, z + (R() - .5) * .3], .007); A.box(lit, i % 2 ? '#a15cc8' : '#ffffff', x, iy + .68, z, .02, .09, .05); }

    await SC._h.pause();
    // ---------------- light: blue rink washes, warm plaza, the tree and Prometheus
    const blue = [[24.6, 9, -27], [24.6, 9, 22]].map(([x, y, z]) => { const s = new T.SpotLight('#8fb6ff', 1.0, 70, .9, .8, 1.2); s.position.set(x, y, z); s.target.position.set(24.6, iy, AX); root.add(s, s.target); return s; });
    void blue;
    const pspot = new T.SpotLight('#ffd590', 4, 30, .5, .5, 1.2); pspot.position.set(30, 4, AX); pspot.target.position.set(PROM[0], -1, PROM[1]); root.add(pspot, pspot.target);
    const plazaFill = new T.PointLight('#ffc993', .8, 60, 1.4);   // the plaza lamps plazaFill.position.set(25, 6, AX); root.add(plazaFill);
    const chan = new T.PointLight('#fff0d0', 1.4, 70, 1.5); chan.position.set(75, 5, AX); root.add(chan);
    K.glow({ add: o => root.add(o) }, '#ffcf8a', 30, TREE[0], 12, TREE[1], .16);

    await SC._h.pause();
    // snow comes from the shared weather (look.js: rockefeller is 'snow')

    A.finish(); Afar.finish();

    await SC._h.pause();
    // ---------------- the loop: the tree comes down, the fight on the ice, Kate and Fisk at the toy store
    const frozen = Q.has('vt') ? +Q.get('vt') : null;
    const clock = t => frozen ?? (t % LOOP);
    const Tf0 = 9.2, Tf1 = 12.0;       // the fall
    const qd = new T.Quaternion(), arcPos = arcG.attributes.position.array;
    let bombed = false; const burst = [];
    { // a puff of snow and needles where the tree lands
      const n = 300, p = new Float32Array(n * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      const m = new T.PointsMaterial({ map: K.dotTex, color: '#f2f6fb', size: .35, transparent: true, opacity: 0, depthWrite: false }); const pts = new T.Points(g, m); root.add(pts);
      const v = []; for (let i = 0; i < n; i++) v.push([(R() - .5) * 8, R() * 5, (R() - .5) * 8]);
      burst.push({ g, m, p, v, n });
    }
    void bombed;
    const tipLanding = V(0, 0, 0);
    S.up(t => {
      const tl = K.still ? 22 : clock(t);
      // fall: a slow tip that speeds up like a felled trunk, then a small bounce
      const u = sat((tl - Tf0) / (Tf1 - Tf0)), ang = tl < Tf0 || K.still ? 0 : FALL_ANGLE * (u < 1 ? Math.pow(u, 2.4) : 1) - (u >= 1 ? .03 * Math.exp(-(tl - Tf1) * 4) * Math.sin((tl - Tf1) * 18) : 0);
      qd.setFromAxisAngle(fallAxis, ang); pivot.quaternion.copy(qd);
      acid.material.opacity = tl > 7.6 && tl < Tf0 + .6 ? .55 + .3 * Math.sin(tl * 30) : 0;
      if (clintTree) clintTree.visible = tl < Tf1 + .4;
      if (clintIce) clintIce.visible = tl >= Tf1 + .4;
      if (kateTop) kateTop.visible = tl < Tf1 + 1.5;
      if (kateIce) kateIce.visible = tl >= Tf1 + 1.5 && tl < 33.5;
      if (kateFao) kateFao.visible = tl >= 33.5 || tl < 1;
      owlTree.visible = tl < Tf0 + .8;
      // landing puff
      const b = burst[0], k2 = tl - Tf1;
      tipLanding.set(TREE[0] + 1.6, 0, TREE[1]).addScaledVector(fallDir, 15);
      if (k2 > 0 && k2 < 3) { b.m.opacity = .8 * (1 - k2 / 3); for (let i = 0; i < b.n; i++) { const [vx, vy, vz] = b.v[i]; b.p[i * 3] = tipLanding.x + vx * (.3 + k2 * .6); b.p[i * 3 + 1] = iy + .3 + vy * k2 * (1 - k2 * .25); b.p[i * 3 + 2] = tipLanding.z + vz * (.3 + k2 * .6); } b.g.attributes.position.needsUpdate = true; } else b.m.opacity = 0;
      // tree lights twinkle; the star glows
      tree.lm.size = .53 + Math.sin(t * 2.2) * .05; starGlow.material.opacity = .8 + Math.sin(t * 1.7) * .1;
      setFlags(t);
      // the electromagnet arc
      for (let s = 0; s < 3; s++) {
        const pts = []; for (let i = 0; i <= arcN; i++) { const u0 = i / arcN, h = 3.4 + s * .55, e = i && i < arcN ? 1 : 0; pts.push([magA[0] + (magB[0] - magA[0]) * u0, h - Math.sin(u0 * Math.PI) * .3 + e * (Math.random() - .5) * .3, magA[1] + e * (Math.random() - .5) * .3]); }
        for (let i = 0; i < arcN; i++) { const j = (s * arcN + i) * 6; arcPos.set(pts[i], j); arcPos.set(pts[i + 1], j + 3); }
      }
      arcG.attributes.position.needsUpdate = true; arcGlow.material.opacity = .45 + Math.random() * .4;
      // drone hauling its catch up and away over the south flags
      const du = ((tl - 14) % 14 + 14) % 14 / 14, dx = 27 - du * 10, dy = iy + 1.2 + du * 16, dz = -8 + du * 30;
      drone.position.set(dx, dy, dz); drone.rotation.z = .4;
      if (hauled) { hauled.position.set(dx, dy - 4.6, dz); hauled.rotation.set(Math.PI, 0, .2 * Math.sin(t * 2)); hauled.visible = tl > 14; }
      drone.visible = tl > 14;
      const tp = tether.geometry.attributes.position; tp.setXYZ(0, dx, dy, dz); tp.setXYZ(1, dx, dy - 2.75, dz); tp.needsUpdate = true; tether.visible = tl > 14;
      // the owl with the shrunk truck, flapping off over the rink
      const ou = ((tl - 13) % 20 + 20) % 20 / 20; owlFly.position.set(27 - ou * 30, iy + 3.2 + ou * 9 + Math.sin(t * 9) * .05, 6 - ou * 4); owlFly.rotation.y = -Math.PI / 2; owlFly.visible = tl > 13;
      // airbag swells and the two are thrown
      const ab = ss(16, 17, tl) * (1 - ss(40, 44, tl)); airbag.scale.set(.2 + 1.7 * ab, .2 + 1.1 * ab, .2 + 1.4 * ab); airbag.visible = ab > .02;
      flung.forEach((f, i) => { if (f) { const fu = ss(16.3, 18, tl); f.position.y = iy + (fu > 0 && fu < 1 ? Math.sin(fu * Math.PI) * (2.6 + i) : 0); f.position.x = (i ? 28.6 : 31.2) + fu * (i ? -3 : 3.5); } });
      flare.material.opacity = tl > 18 ? .7 + Math.random() * .3 : 0; flareL.intensity = tl > 18 ? 1.8 + Math.random() : 0;
      pepperM.opacity = .55 * ss(20, 21.5, tl);
    });

    await SC._h.pause();
    // ---------------- Kingpin at the toy store door, held by Kate's net arrow
    { const l = new T.PointLight('#ffd7a0', 1.6, 22, 1.4); l.position.set(fao.x, 3.2, fao.z + 4); root.add(l); }
    const kateFao = fig(S, cast, 'katebishop', fao.x + 1.6, .2, fao.z + 5.6, { ry: aimAt(fao.x + 1.6, fao.z + 5.6, fao.x - .4, fao.z + 1.1), pose: 'shoot-bow', phase: .8 });
    const fisk = fig(S, cast, 'kingpin', fao.x - .4, .2, fao.z + 1.1, { ry: .15, pose: 'fight' });
    if (fisk) {
      // the Hawaiian shirt under the white suit
      const shirt = std('#ffffff', .7, 0, { map: canvasTex(128, 128, g => { g.fillStyle = '#a8141d'; g.fillRect(0, 0, 128, 128); const R2 = rng(2); for (let i = 0; i < 40; i++) { g.fillStyle = ['#f1d24a', '#f4f1ea', '#1f6a3a'][i % 3]; g.beginPath(); g.arc(R2() * 128, R2() * 128, 3 + R2() * 6, 0, tau); g.fill(); } }) });
      fisk.traverse(o => { if (o.isMesh && o.material?.color?.getHex() === 0x161922 && o.geometry.type !== 'SphereGeometry') o.material = shirt; });
    }
    { // the net across the doorway
      const pts = [], z = fao.z + 1.9, x0 = fao.x - 2.2, x1 = fao.x + 2.2;
      for (let i = 0; i <= 10; i++) { const y = .2 + i * .32, sag = Math.sin(i / 10 * Math.PI) * .25; pts.push(x0, y, z, x1, y, z + sag); }
      for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12; pts.push(x, .2, z, x, 3.4, z + .2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); root.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#e4ddcc' })));
      A.rod(matte, '#2b2b2e', [x1 + .1, 1.6, z], [x1 + .9, 1.7, z + .6], .012);
    }

    await SC._h.pause();
    // ---------------- labels
    S.label('Rockefeller Center Christmas Tree', ...W(TREE[0], TREE_H + 4, TREE[1]));
    S.label('The Rink', ...W(24.6, 1, AX));
    S.label('Prometheus', ...W(PROM[0], 3.2, PROM[1]));
    S.label('Channel Gardens', ...W(76, 6, AX));
    S.label('30 Rockefeller Plaza', ...W(-60, 262, 0));
    S.label('FAO Schwarz', ...W(fao.x, 7.5, fao.z + 1));
    S.label('Trust-A-Bro trucks', ...W(-6.5, 5.5, 27));

    await SC._h.pause();
    // ---------------- camera: a planned 48 s loop with push-ins; any drag hands the camera to the viewer
    const KEYS = {
      wide: [[122, 30, AX + 6], [8, 12, AX], 40],
      wide2: [[96, 46, 48], [14, 6, AX], 40],
      tree: [[40, 15, AX + 4], [5, 13, AX], 38],
      clint: [[15.5, 15.2, AX + 6.5], [6.6, 13.2, AX + 2.4], 36],
      kate: [[-1, 3.2, -32], [5.5, 2.4, -9], 42],
      fall: [[32, 22, -54], [15, 1, -3], 46],
      fall2: [[38, 15, -50], [20, -2, -2], 46],
      ice: [[30.5, iy + 1.8, 9.5], [24.2, iy + 1.4, -2.5], 42],
      ice2: [[17.5, iy + 2.3, 9], [25, iy + 1.2, -2], 42],
      magnet: [[23.2, 1.6, -13], [23.7, 3.3, PIT.z0 - 1], 46],
      owl: [[22, iy + 6.5, 9.5], [21.5, iy + 5.4, 4.6], 44],
      fao: [[-8, 2.8, fao.z + 11], [fao.x, 1.7, fao.z + 2], 40],
      fao2: [[-28, 2.3, fao.z + 10.5], [fao.x + .5, 1.7, fao.z + 2.5], 40],
    };
    const PATH = [[0, 'wide'], [2.5, 'wide'], [5.5, 'tree'], [7, 'clint'], [8.4, 'kate'], [9.6, 'fall'], [12.5, 'fall2'], [15, 'ice'], [19, 'ice2'], [22.5, 'magnet'], [25.5, 'magnet'], [28, 'owl'], [31, 'owl'], [34.5, 'fao'], [39, 'fao2'], [43, 'wide2'], [LOOP, 'wide']];
    const toWv = a => V(...W(a[0], a[1], a[2]));
    const sm = u => u * u * u * (u * (u * 6 - 15) + 10);
    const tourAt = tl => {
      let i = 0; while (i < PATH.length - 2 && PATH[i + 1][0] <= tl) i++;
      const [t0, a] = PATH[i], [t1, b] = PATH[i + 1], u = sat((tl - t0) / (t1 - t0)), e = sm(u);
      const A1 = KEYS[a], B1 = KEYS[b];
      const qA = toWv(A1[1]), qB = toWv(B1[1]), oA = toWv(A1[0]).sub(qA), oB = toWv(B1[0]).sub(qB);
      const dA = oA.length(), dB = oB.length(), d = Math.exp(Math.log(dA) + (Math.log(dB) - Math.log(dA)) * e);
      const q = qA.clone().lerp(qB, e), dir = oA.normalize().lerp(oB.normalize(), e).normalize();
      return { p: q.clone().addScaledVector(dir, d), q, fov: A1[2] + (B1[2] - A1[2]) * e };
    };
    const vc = Q.get('vc');
    const k0 = frozen != null && !vc ? tourAt(frozen) : null;
    S.cam = k0 ? H.cam(k0.p.toArray(), k0.q.toArray(), k0.fov) : vc && KEYS[vc] ? H.cam(toWv(KEYS[vc][0]).toArray(), toWv(KEYS[vc][1]).toArray(), KEYS[vc][2]) : H.cam(toWv(KEYS.wide[0]).toArray(), toWv(KEYS.wide[1]).toArray(), KEYS.wide[2]);
    S.swing = .5; S.camPlanned = true; S.near = .1;
    S.frameAt = W;
    if (K.still) {
      // One frame from the fight on the ice. The tree is left standing behind them (in the show it is already down by now).
      S.still = 2; S.swing = 0; S.maxPolar = Math.PI * .7; S.camFloor = iy + .5; S.solid = () => iy;
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? H.cam(W(33.4, iy + 1.2, AX + .2), W(24, iy + 4.2, AX), 74) : H.cam(W(30.7, iy + 1.0, AX + .5), W(24, iy + 2.2, AX - .2), 66);
      S.orbit = { az: [-.5, .5], dist: [.6, 1.5], polar: [1.3, 2] };
      if (window.STK) {
        // the ice round them: blade marks, snow blown in along the boards, what the Tracksuits have dropped, spent arrows
        const k = STK.kit(S, { seed: 1224 }), rnd = k.rnd, o = W(0, 0, 0);
        k.push(o[0], iy, o[2], GRID);
        for (let i = 0; i < 46; i++) k.slab(k.pick(['#eef4fb', '#dfe9f5', '#f7fafd']), 24.5 + rnd(-8, 8.5), AX + rnd(-11, 11), rnd(1.2, 4.5), .018, rnd(3.2), .012 + i * .0002);
        for (let i = 0; i < 16; i++) { const a = rnd(6.3), x = 27 + rnd(-6, 5), z = AX + rnd(-8, 8); for (let j = 0; j < 7; j++) k.slab('#f2f6fb', x + Math.cos(a + j * .22) * 1.1, z + Math.sin(a + j * .22) * 1.1, .28, .016, -(a + j * .22), .013); }
        for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1; k.ball('matte', '#f4f7fb', RINK.x1 + rnd(-.3, .3), .02, AX + rnd(-16, 16), rnd(.3, .8), .22); k.ball('matte', '#f4f7fb', 24.6 + rnd(-9, 9), .02, side > 0 ? RINK.z1 + rnd(-.2, .3) : RINK.z0 - rnd(-.2, .3), rnd(.3, .8), .22); }
        for (const [x, z, r] of [[28.9, -1.2, .4], [27.4, -6.6, 1.9], [29.3, 1.4, 2.6], [26.6, 3.2, .9], [23.2, -4.4, 2.2]]) { k.push(x, .035, z, r); k.rod('matte', '#b08a5a', [-.42, 0, 0], [.42, .012, 0], .028, 8); k.rod('matte', '#2a2a2c', [-.42, 0, 0], [-.2, 0, 0], .03, 8); k.pop(); }
        for (const [x, z, r] of [[28.2, -3.6, .8], [26.9, 1.2, 2.2], [29.6, -5.2, 4], [23.8, 2.2, 1]]) { k.push(x, .03, z, r); k.box('metal', '#1b1c1f', 0, 0, 0, .19, .035, .035); k.box('metal', '#1b1c1f', -.07, 0, .05, .04, .035, .1); k.pop(); }
        for (let i = 0; i < 12; i++) { const x = 25.2 + rnd(-4.5, 5), z = AX + rnd(-6, 6), r = rnd(6.3); if (Math.hypot(x - 25.2, z - AX) < 1) continue; k.push(x, .02, z, r); k.rod('matte', '#2b2b2e', [-.38, 0, 0], [.38, 0, 0], .006, 5); k.box('paint', i % 2 ? '#a15cc8' : '#e8e8ea', -.33, 0, 0, .09, .012, .04); k.pop(); }
        k.box('paint', '#b3121c', 28.6, .03, -.2, .22, .09, .2, .6); k.box('matte', '#141416', 27.2, .02, 2.2, .3, .05, .12, 1.3);
        k.pop();
        k.finish('Rink, still');
      }
      return;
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
    void B; void thugs; void Afar;
  };
})();
