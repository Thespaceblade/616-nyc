// 616 NYC • The Stark Expo attack, Iron Man 2 (2010). Flushing Meadows–Corona Park, Queens, at night.
// Metres; +x east, +z south, origin at the scene centre. The Unisphere, its pool and fountains and the
// New York State Pavilion follow the real park; the Expo pavilions around them are a stylised rebuild.
(() => {
  'use strict';
  if (!window.SC || !window.K || !SC.expo) return;
  const { T, std, rng, cv, tex, C, OUT } = K;
  const { base, cam } = SC._h;
  const PI = Math.PI, TAU = PI * 2, sides = [-1, 1];
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const fract = v => v - Math.floor(v);
  const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

  // ------------------------------------------------------------------ geometry utilities
  const E = new T.Euler(), Q = new T.Quaternion(), P3 = new T.Vector3(), S3 = new T.Vector3();
  function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); P3.set(x, y, z); S3.set(sx, sy, sz);
    return new T.Matrix4().compose(P3, Q, S3);
  }
  // Merge {geo, m, c} parts into one non-indexed geometry with vertex colours.
  function merge(parts, colors = true) {
    let n = 0; const items = [];
    for (const p of parts) {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      g.applyMatrix4(p.m);
      if (p.m.determinant() < 0) for (const k of ['position', 'normal', 'uv']) {
        const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, arr = a.array;
        for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const t = arr[(i + 1) * s + j]; arr[(i + 1) * s + j] = arr[(i + 2) * s + j]; arr[(i + 2) * s + j] = t; }
      }
      items.push([g, p.c]); n += g.attributes.position.count;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = colors ? new Float32Array(n * 3) : null;
    let o = 0;
    for (const [g, c] of items) {
      const Pa = g.attributes.position, Na = g.attributes.normal, Ua = g.attributes.uv;
      pos.set(Pa.array, o * 3); if (Na) nor.set(Na.array, o * 3); if (Ua) uv.set(Ua.array, o * 2);
      if (col) for (let i = 0; i < Pa.count; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
      o += Pa.count; g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }
  const BOX = new T.BoxGeometry(1, 1, 1), SPH = new T.SphereGeometry(1, 14, 10), CONE4 = new T.ConeGeometry(1, 1, 4, 1);
  const cyls = new Map();
  const CYL = (seg = 16, top = 1, open = false) => { const k = seg + ':' + top + open; if (!cyls.has(k)) cyls.set(k, new T.CylinderGeometry(top, 1, 1, seg, 1, open)); return cyls.get(k); };
  const WHITE = new T.Color('#ffffff');

  // Static parts, merged into one draw per material. push/pop nest local frames.
  class Kit {
    constructor() { this.parts = new Map(); this.stack = [new T.Matrix4()]; }
    get top() { return this.stack[this.stack.length - 1]; }
    push(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { this.stack.push(this.top.clone().multiply(M(x, y, z, rx, ry, rz, s, s, s))); }
    pop() { this.stack.pop(); }
    add(geo, mat, m, col) { if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push({ geo, m: this.top.clone().multiply(m), c: col ? new T.Color(col) : WHITE }); }
    box(mat, x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { this.add(BOX, mat, M(x, y, z, rx, ry, rz, w, h, d), col); }
    cyl(mat, x, y, z, r, h, col, o = {}) { this.add(CYL(o.seg || 16, o.top ?? 1, o.open), mat, M(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, r * (o.sx || 1), h, r * (o.sz || 1)), col); }
    ball(mat, x, y, z, rx, ry, rz, col) { this.add(SPH, mat, M(x, y, z, 0, 0, 0, rx, ry, rz), col); }
    rod(mat, a, b, r, col, seg = 6) { const d = b.clone().sub(a), L = d.length(); Q.setFromUnitVectors(V(0, 1, 0), d.normalize()); const m = new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), Q, V(r, L, r)); this.add(CYL(seg), mat, m, col); }
    build(S) {
      const out = [];
      for (const [mat, list] of this.parts) {
        const mesh = new T.Mesh(merge(list), mat);
        mesh.castShadow = !mat.userData.noCast; mesh.receiveShadow = !mat.userData.noRecv;
        if (mat.userData.order) mesh.renderOrder = mat.userData.order;
        S.add(mesh); out.push(mesh);
      }
      this.parts.clear(); return out;
    }
  }
  const mat = (o, ud = {}) => { const m = new T.MeshStandardMaterial({ vertexColors: true, ...o }); Object.assign(m.userData, ud); return m; };
  const neonMat = (o = {}) => { const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o }); m.userData.noCast = m.userData.noRecv = true; return m; };

  // ------------------------------------------------------------------ billboard effects (2 draws in all)
  // Immediate mode: every frame the simulations push sprites (p) and velocity-aligned streaks (s).
  // Atlas cells: 0 soft glow, 1 fire puff, 2 smoke puff, 3 shock ring.
  let atlas;
  function fxAtlas() {
    if (atlas) return atlas;
    const R = rng(77);
    const c = cv(512, 512, g => {
      const cell = (i, f) => { g.save(); g.translate((i % 2) * 256, (i >> 1) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
      const blob = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); };
      cell(0, () => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.12, 'rgba(255,255,255,.75)'); q.addColorStop(.4, 'rgba(255,255,255,.18)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
      cell(1, () => { blob(128, 128, 110, .55); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = R() * 60; blob(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 26 + R() * 40, .45); } });
      cell(2, () => { for (let i = 0; i < 30; i++) { const a = R() * TAU, r = R() * 62; blob(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 30 + R() * 44, .3); } });
      cell(3, () => { const q = g.createRadialGradient(128, 128, 60, 128, 128, 124); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.7, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
    });
    atlas = tex(c, false); atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping;
    return atlas;
  }
  function FX(S, max, additive, order) {
    const quad = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry();
    g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    const A = new Float32Array(max * 4), B = new Float32Array(max * 4), D = new Float32Array(max * 4);
    const aA = new T.InstancedBufferAttribute(A, 4), aB = new T.InstancedBufferAttribute(B, 4), aD = new T.InstancedBufferAttribute(D, 4);
    for (const a of [aA, aB, aD]) a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('iP', aA); g.setAttribute('iC', aB); g.setAttribute('iD', aD); g.instanceCount = 0;
    const m = new T.ShaderMaterial({
      uniforms: { map: { value: fxAtlas() } }, transparent: true, depthWrite: false,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `attribute vec4 iP;attribute vec4 iC;attribute vec4 iD;varying vec2 vUv;varying vec4 vC;
        void main(){vec4 mv=modelViewMatrix*vec4(iP.xyz,1.);vec2 c=position.xy;float ti=floor(iD.w);
          if(ti>3.5){ti-=4.;vec3 d=(modelViewMatrix*vec4(iD.xyz,0.)).xyz;vec2 ax=length(d.xy)>1e-5?normalize(d.xy):vec2(1.,0.);
            mv.xyz+=d*c.x;mv.xy+=vec2(-ax.y,ax.x)*c.y*iP.w;}
          else{float r=fract(iD.w)*6.2832;mv.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*c*iP.w;}
          vUv=(uv+vec2(mod(ti,2.),1.-floor(ti/2.)))*.5;vC=iC;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform sampler2D map;varying vec2 vUv;varying vec4 vC;void main(){vec4 t=texture2D(map,vUv);gl_FragColor=vec4(vC.rgb*t.rgb,vC.a*t.a);${OUT}}`,
    });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; S.add(mesh);
    let n = 0;
    return {
      begin() { n = 0; },
      p(x, y, z, size, r, gg, b, a, ti = 0, rot = 0) { if (n >= max || a <= .003) return; const i = n * 4; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = size; B[i] = r; B[i + 1] = gg; B[i + 2] = b; B[i + 3] = a; D[i] = 0; D[i + 1] = 0; D[i + 2] = 0; D[i + 3] = ti + fract(rot) * .999; n++; },
      s(x, y, z, dx, dy, dz, w, r, gg, b, a, ti = 0) { if (n >= max || a <= .003) return; const i = n * 4; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = w; B[i] = r; B[i + 1] = gg; B[i + 2] = b; B[i + 3] = a; D[i] = dx; D[i + 1] = dy; D[i + 2] = dz; D[i + 3] = 4 + ti; n++; },
      end() { g.instanceCount = n; for (const a of [aA, aB, aD]) { a.updateRange.offset = 0; a.updateRange.count = n * 4; a.needsUpdate = true; } },
    };
  }

  // ------------------------------------------------------------------ suits: Mark VI, War Machine, Whiplash
  // Built on characters.js's Iron Man figure, then refinished and baked to a handful of draws.
  function bake(root, keep = new Set()) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), buckets = new Map(), kill = [];
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      for (let p = o; p && p !== root; p = p.parent) if (keep.has(p)) return;
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push({ geo: o.geometry, m: inv.clone().multiply(o.matrixWorld), c: WHITE }); kill.push(o);
    });
    kill.forEach(o => o.parent.remove(o));
    for (const [m, list] of buckets) { const mesh = new T.Mesh(merge(list, false), m); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); }
  }
  const hexOf = m => m && m.color ? m.color.getHexString() : '';
  function suitParts(root) {
    const g = root.children[0], trunk = g.children[0], legs = [g.children[1], g.children[2]];
    const groups = trunk.children.filter(c => c.isGroup);
    const head = groups.find(c => Math.abs(c.position.y - .792) < .02);
    const hands = groups.filter(c => c !== head && Math.abs(c.position.x) > .18 && c.position.y < .62).sort((a, b) => a.position.x - b.position.x).filter((c, i, l) => i === 0 || i === l.length - 1);
    return { g, trunk, legs, head, hands };
  }
  function marker(parent, x, y, z) { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; }
  function suit(baseFig, S, kind, x, z, o = {}) {
    const fly = o.pose === 'fly', pose = fly ? 'stand' : o.pose || 'stand';
    const root = baseFig(S, 'ironman', x, z, { ...o, pose });
    root.name = kind;
    const { g, trunk, legs, head, hands } = suitParts(root);
    const wm = kind === 'warmachine', whip = kind === 'whiplash';
    // refinish
    const gunmetal = std('#464b53', .42, .5), plate = std('#5b616a', .4, .55), alu = std('#b9bec4', .3, .7);
    const ironGrey = std('#62666c', .42, .75), darkSteel = std('#24272b', .45, .7);
    const tri = [];
    root.traverse(m => {
      if (!m.isMesh) return; const h = hexOf(m.material), p = m.parent;
      if (Math.abs(m.position.x) < .01 && Math.abs(m.position.y - .45) < .01 && p === trunk && m.position.z > .17) tri.push(m);
      if (wm) {
        if (h === 'c21c28') m.material = gunmetal;
        else if (h === 'e2aa48') m.material = p === head || (p === trunk && m.position.y > .3 && Math.abs(m.position.x) > .2) ? alu : plate;
      } else if (whip) {
        if (h === 'c21c28') m.material = ironGrey; else if (h === 'e2aa48') m.material = darkSteel;
      }
    });
    if (kind === 'ironman-mk6') {
      // Mark VI: the chest reactor becomes the rounded triangle, point down.
      tri.forEach(m => m.parent.remove(m));
      const sh = (r) => { const s = new T.Shape(); const pts = [[-1, .62], [1, .62], [0, -1]].map(([a, b]) => [a * r, b * r]); s.moveTo(...pts[0]); s.lineTo(...pts[1]); s.lineTo(...pts[2]); s.closePath(); return s; };
      const frame = new T.Mesh(new T.ExtrudeGeometry(sh(.085), { depth: .02, bevelSize: .012, bevelThickness: .01, bevelSegments: 2 }), std('#8f979e', .3, .9));
      frame.position.set(0, .45, .178); trunk.add(frame);
      const core = new T.Mesh(new T.ExtrudeGeometry(sh(.062), { depth: .01, bevelSize: .006, bevelThickness: .004, bevelSegments: 1 }), K.emis('#c9f6ff', 3.2));
      core.position.set(0, .45, .2); trunk.add(core);
      // silver detailing at the abdomen and collar
      for (const s of sides) { const b = new T.Mesh(BOX, std('#9aa2aa', .3, .9)); b.scale.set(.07, .025, .03); b.position.set(s * .07, .27, .135); trunk.add(b); }
    }
    let barrels = null;
    if (wm) {
      g.scale.x *= 1.12; g.scale.z *= 1.1; root.scale.multiplyScalar(1.03);
      // M134-style rotary gun on the right shoulder (figure's right is -x), missile pod on the left.
      const mount = new T.Group(); mount.position.set(-.21, .66, -.06); mount.scale.setScalar(1.6); trunk.add(mount);
      const add = (geo, m, x, y, z, sx, sy, sz, rx = 0) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.rotation.x = rx; mount.add(k); return k; };
      add(BOX, gunmetal, 0, .02, -.02, .12, .1, .26);
      add(BOX, plate, 0, .085, -.06, .1, .05, .16);
      add(CYL(12), darkSteel, 0, .07, .12, .05, .1, .05, PI / 2);
      barrels = new T.Group(); barrels.position.set(0, .07, .15); mount.add(barrels);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = new T.Mesh(CYL(6), darkSteel); b.scale.set(.011, .38, .011); b.rotation.x = PI / 2; b.position.set(Math.cos(a) * .03, Math.sin(a) * .03, .19); barrels.add(b); }
      for (const zz of [.12, .36]) { const r = new T.Mesh(CYL(12), gunmetal); r.scale.set(.046, .02, .046); r.rotation.x = PI / 2; r.position.z = zz; barrels.add(r); }
      const pod = new T.Group(); pod.position.set(.2, .66, -.06); trunk.add(pod);
      const pb = new T.Mesh(BOX, gunmetal); pb.scale.set(.13, .11, .24); pod.add(pb);
      for (let i = 0; i < 4; i++) { const t = new T.Mesh(CYL(8), std('#111316', .6, .3)); t.scale.set(.018, .01, .018); t.rotation.x = PI / 2; t.position.set((i % 2 - .5) * .055, ((i >> 1) - .5) * .05, .12); pod.add(t); }
      // wrist-mounted guns
      hands.forEach(h => { const w = new T.Mesh(BOX, darkSteel); w.scale.set(.035, .035, .2); w.position.set(0, -.07, -.02); h.add(w); });
    }
    // markers for thrusters, repulsors and the gun muzzle (world positions read each frame)
    const mk = {
      feet: legs.map((l, i) => marker(l, (i ? 1 : -1) * .145, -.9 + .002, .05)),
      hands: hands.map(h => marker(h, 0, 0, .07)),
      chest: marker(trunk, 0, .45, .22),
      muzzle: barrels ? marker(barrels, 0, 0, .4) : null,
    };
    if (fly) { g.rotation.x = PI / 2; g.position.z = -.93; g.position.y = .96; if (head) head.rotation.x = -.95; }
    bake(root, new Set(barrels ? [barrels] : []));
    if (barrels) bake(barrels);
    root.userData = { ...root.userData, mk, barrels, fly };
    return root;
  }
  if (window.CH && !CH.kinds.includes('warmachine')) {
    const baseFig = CH.figure;
    CH.figure = (S, kind, x, z, o = {}) => (kind === 'ironman-mk6' || kind === 'warmachine' || kind === 'whiplash') ? suit(baseFig, S, kind, x, z, o) : baseFig(S, kind, x, z, o);
    CH.kinds.push('ironman-mk6', 'warmachine', 'whiplash');
  }

  // ------------------------------------------------------------------ Hammer drones (four service variants)
  // Shared base build (most parts common), per-service paint and hardware, small robot head, chest light.
  const DRONE_T = {
    army: { a: '#5b603d', b: '#3a3e2a' },
    navy: { a: '#3f4c60', b: '#28313f' },
    air: { a: '#9ca6b0', b: '#5f6872' },
    marine: { a: '#6b6646', b: '#3d3b2c', camo: ['#6d6747', '#47452f', '#827a59', '#34332a', '#5a5b3f'] },
  };
  function droneGeo(type, pose) {
    const t = DRONE_T[type], body = [], lit = [], R = rng(type.length * 13 + (pose === 'fly' ? 7 : 1));
    const W = type === 'marine' ? 1.14 : type === 'air' ? .92 : 1, joint = '#26282c';
    const pc = c => t.camo && c !== joint ? t.camo[(R() * t.camo.length) | 0] : c;
    const B = (geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => body.push({ geo, m: M(x, y, z, rx, ry, rz, sx, sy, sz), c: new T.Color(pc(c)) });
    const Lt = (geo, x, y, z, sx, sy, sz, c, rx = 0) => lit.push({ geo, m: M(x, y, z, rx, 0, 0, sx, sy, sz), c: new T.Color(c) });
    const limb = (a, b, r, r2, c) => { const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A), L = d.length(); Q.setFromUnitVectors(V(0, 1, 0), d.normalize()); body.push({ geo: CYL(10, r2 / r), m: new T.Matrix4().compose(A.clone().add(Bv).multiplyScalar(.5), Q, V(r, L, r)), c: new T.Color(pc(c)) }); };
    // torso: barrel chest with plated front, tapered waist, armoured pelvis (a cruder Iron Man silhouette)
    B(SPH, 0, 1.72, 0, .43 * W, .33, .28, t.a);
    B(BOX, 0, 1.74, .17, .52 * W, .36, .14, t.a, -.1);
    B(BOX, 0, 1.97, -.02, .8 * W, .12, .4, t.b);
    limb([0, 1.24, 0], [0, 1.5, 0], .19 * W, .23 * W, joint);
    for (let k = 0; k < 3; k++) B(BOX, 0, 1.28 + k * .085, .14, .3 * W, .06, .08, t.b);
    B(BOX, 0, 1.13, 0, .4 * W, .2, .29, t.b);
    B(CYL(14), 0, 1.72, .27, .115, .07, .115, joint, PI / 2);
    Lt(CYL(14), 0, 1.72, .305, .085, .02, .085, '#ffffff', PI / 2);
    B(BOX, 0, 1.68, -.3, .5 * W, .52, .2, t.b);
    limb([0, 1.98, 0], [0, 2.1, .01], .08, .08, joint);
    // small, impersonal robot head: armoured dome, jaw guard, one visor slit
    B(SPH, 0, 2.22, .01, .15, .16, .165, t.a);
    B(BOX, 0, 2.13, .06, .2, .1, .2, t.b);
    B(BOX, 0, 2.31, 0, .07, .06, .3, t.b);
    Lt(BOX, 0, 2.23, .16, .2, .04, .02, '#ff3a1e');
    for (const s of sides) {
      const sh = [s * .47 * W, 1.88, 0], el = pose === 'hover' ? [s * .55 * W, 1.48, .06] : [s * .57 * W, 1.46, -.02];
      const wr = pose === 'hover' ? [s * .5 * W, 1.43, .5] : [s * .58 * W, 1.06, .06];
      B(SPH, ...sh, .2 * W, .18, .2, t.a);
      B(BOX, s * .5 * W, 2.02, 0, .34 * (type === 'marine' ? 1.25 : 1), .08, .38, t.a, 0, 0, s * .28);
      limb(sh, el, .1, .085, t.b);
      B(SPH, ...el, .1, .1, .1, joint);
      limb(el, wr, .12, .095, t.a);
      B(BOX, ...wr, .13, .14, .14, joint);
      // forearm gun pod
      const gx = (el[0] + wr[0]) / 2 + s * .07, gy = (el[1] + wr[1]) / 2 - .02, gz = (el[2] + wr[2]) / 2;
      if (pose === 'hover') { B(CYL(8), gx, gy - .06, gz + .08, .045, .5, .045, joint, PI / 2); Lt(SPH, gx, gy - .06, gz + .34, .03, .03, .03, '#ffb060'); }
      else B(BOX, gx, gy, gz, .07, .32, .09, joint);
      const hip = [s * .15 * W, 1.08, 0], kn = [s * .17 * W, .6, .05], an = [s * .17 * W, .15, 0];
      limb(hip, kn, .14 * W, .11 * W, t.a);
      B(SPH, ...kn, .12, .12, .13, joint);
      B(BOX, kn[0], kn[1] + .02, kn[2] + .1, .14, .16, .06, t.b);
      limb(kn, an, .12 * W, .09 * W, t.a);
      B(BOX, an[0], .08, .05, .2, .16, .36, t.b);
      Lt(CYL(10), an[0], -.005, .03, .08, .02, .08, '#ffffff');
      if (type === 'navy') {
        B(BOX, s * .5 * W, 2.22, -.06, .28, .26, .46, t.b);
        for (let i = 0; i < 4; i++) B(CYL(8), s * .5 * W + ((i % 2) - .5) * .12, 2.22 + ((i >> 1) - .5) * .12, .18, .045, .04, .045, '#121315', PI / 2);
      }
      if (type === 'air') {
        limb([s * .14, 1.92, -.44], [s * .14, 1.36, -.44], .1, .09, joint);
        Lt(CYL(10), s * .14, 1.34, -.44, .075, .02, .075, '#ffffff');
        B(BOX, s * .5, 1.92, -.44, .9, .035, .26, t.a, 0, s * .35, s * .12);
      }
      if (type === 'marine') { B(BOX, wr[0], wr[1], wr[2], .22, .22, .22, t.b); B(BOX, s * .26, 1.75, .2, .22, .3, .1, t.b, 0, s * .2); }
    }
    if (type === 'army') {
      B(BOX, -.18, 2.08, -.34, .3, .24, .36, t.b);
      for (const dx of [-.11, -.25]) B(CYL(8), dx, 2.32, -.08, .035, 1.0, .035, joint, PI / 2 - .55);
      limb([.04, 1.95, -.4], [.36, 1.95, -.4], .13, .13, t.b);
    }
    const fix = pose === 'fly' ? M(0, 0, 0, 1.38, 0, 0).multiply(M(0, -1.25, 0)) : M(0, 0, 0, .1, 0, 0).multiply(M(0, -1.25, 0));
    for (const p of body) p.m.premultiply(fix);
    for (const p of lit) p.m.premultiply(fix);
    return { body: merge(body), lit: merge(lit) };
  }

  // ------------------------------------------------------------------ Unisphere (40.74615, -73.84483)
  // 43 m tall, 37 m globe tilted 23.5°, three orbit rings, inverted tripod; 94 m pool, 48 pairs of jets.
  const LAND = {
    na: [[-166, 66], [-140, 70], [-110, 72], [-82, 72], [-62, 60], [-55, 50], [-66, 44], [-76, 36], [-81, 26], [-97, 26], [-97, 18], [-88, 15], [-83, 9], [-80, 8], [-92, 15], [-105, 20], [-112, 28], [-118, 34], [-124, 42], [-125, 49], [-135, 57], [-150, 60], [-160, 58]],
    gl: [[-55, 60], [-44, 60], [-22, 70], [-20, 78], [-35, 83], [-60, 81], [-70, 77], [-58, 70]],
    sa: [[-80, 9], [-72, 12], [-62, 10], [-50, 3], [-35, -6], [-39, -14], [-41, -23], [-48, -27], [-58, -36], [-63, -42], [-66, -51], [-70, -54], [-74, -50], [-73, -38], [-71, -25], [-70, -18], [-76, -14], [-81, -5]],
    eu: [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [3, 51], [8, 54], [10, 58], [5, 62], [12, 66], [22, 70], [30, 70], [42, 67], [60, 70], [80, 73], [105, 77], [130, 72], [150, 72], [170, 68], [178, 66], [162, 60], [155, 59], [142, 52], [140, 46], [131, 42], [129, 35], [121, 31], [122, 24], [110, 20], [108, 12], [104, 9], [100, 14], [98, 8], [94, 16], [90, 22], [80, 15], [77, 8], [73, 18], [67, 24], [57, 25], [50, 30], [48, 28], [56, 25], [58, 22], [52, 16], [44, 12], [43, 14], [36, 25], [34, 31], [36, 36], [28, 36], [27, 41], [22, 40], [16, 38], [12, 44], [8, 44], [3, 42], [-2, 37]],
    af: [[-17, 15], [-16, 22], [-13, 27], [-9, 32], [-5, 35], [10, 37], [11, 33], [20, 31], [32, 31], [34, 27], [43, 12], [51, 12], [48, 5], [41, -2], [40, -10], [36, -20], [33, -27], [27, -34], [19, -35], [15, -27], [12, -17], [13, -9], [9, -1], [9, 4], [-4, 5], [-8, 4], [-13, 8]],
    au: [[114, -22], [122, -18], [130, -12], [136, -12], [142, -11], [146, -19], [153, -26], [151, -34], [146, -39], [140, -37], [135, -35], [129, -32], [116, -35], [114, -28]],
    jp: [[130, 31], [134, 34], [140, 36], [142, 40], [141, 45], [139, 42], [135, 35]],
    uk: [[-5, 50], [1, 51], [0, 53], [-3, 56], [-5, 58], [-6, 55], [-4, 53]],
    md: [[44, -25], [47, -24], [50, -15], [49, -12], [44, -17]],
    nz: [[172, -35], [178, -38], [174, -42], [167, -46], [170, -42]],
  };
  function unisphere(S, x, z) {
    const kit = new Kit(), steel = mat({ roughness: .26, metalness: .9, envMapIntensity: 1.3 }), conc = mat({ roughness: .85 });
    const R = 18.3, cy = 24.6, tilt = 23.5 * PI / 180;
    kit.push(x, 0, z);
    // pedestal and inverted tripod
    kit.cyl(conc, 0, .7, 0, 9.5, 1.4, '#9c9890', { seg: 40 });
    kit.cyl(steel, 0, 2.3, 0, 1.6, 2, '#c3c9ce', { seg: 20, top: .8 });
    const hub = V(0, 3.2, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; kit.rod(steel, hub, V(Math.cos(a) * 6.2, cy - R * .93, Math.sin(a) * 6.2), .75, '#c3c9ce', 10); }
    kit.push(0, cy, 0, 0, 0, tilt);
    for (let i = 0; i < 24; i++) kit.add(new T.TorusGeometry(R, .13, 4, 96), steel, M(0, 0, 0, 0, i * PI / 24, 0), '#c9d0d6');
    for (let la = -75; la <= 75; la += 15) { const a = la * PI / 180; kit.add(new T.TorusGeometry(R * Math.cos(a), .13, 4, 96), steel, M(0, R * Math.sin(a), 0, PI / 2, 0, 0), '#c9d0d6'); }
    // three orbit rings (Gagarin, Glenn, Telstar), each with its satellite
    [[.55, .3, 1.26], [-.45, 1.9, 1.33], [1.15, -1.0, 1.21]].forEach(([rx, ry, k]) => {
      kit.push(0, 0, 0, ry, rx, 0);
      kit.add(new T.TorusGeometry(R * k, .26, 6, 128), steel, M(), '#d0d6db');
      kit.ball(steel, R * k, 0, 0, 1, 1, 1, '#d0d6db');
      kit.rod(steel, V(R * k * Math.cos(2.2), 0, R * k * Math.sin(2.2)), V(R * Math.cos(2.2), 0, R * Math.sin(2.2)), .14, '#c9d0d6', 5);
      kit.pop();
    });
    kit.pop(); kit.pop();
    kit.build(S);
    // continents: one alpha-cut shell
    const am = tex(cv(1024, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#fff'; for (const k in LAND) { g.beginPath(); LAND[k].forEach(([lo, la], i) => { const px = (lo + 180) / 360 * 1024, py = (90 - la) / 180 * 512; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); g.fill(); } }), false);
    const shell = new T.Mesh(new T.SphereGeometry(R * .995, 96, 48), new T.MeshStandardMaterial({ color: '#b4bcc3', metalness: .75, roughness: .3, alphaMap: am, alphaTest: .5, side: T.DoubleSide, envMapIntensity: 1.3 }));
    shell.position.set(x, cy, z); shell.rotation.z = tilt; shell.rotation.y = .9; shell.castShadow = shell.receiveShadow = true; S.add(shell);
    return { cy, R };
  }

  // Fountain arcs: jets on the pool's outer edge throwing in toward the globe.
  function fountains(S, x, z, sims, fxA) {
    const n = 96, r0 = 45, reach = 15, hgt = 11;
    const curve = new T.QuadraticBezierCurve3(V(0, .3, 0), V(0, hgt * 2, -reach / 2), V(0, .4, -reach));
    const geo = new T.TubeGeometry(curve, 24, .1, 5, false);
    { const q = geo.attributes.position, n0 = q.count; for (let i = 0; i < n0; i++) { const seg = Math.floor(i / 6) / 24, c = curve.getPoint(seg), k = .6 + seg * 1.8; q.setXYZ(i, c.x + (q.getX(i) - c.x) * k, c.y + (q.getY(i) - c.y) * k, c.z + (q.getZ(i) - c.z) * k); } geo.computeVertexNormals(); }
    const m = new T.MeshStandardMaterial({ color: '#d9ecff', emissive: '#9ccfff', emissiveIntensity: .7, transparent: true, opacity: .26, roughness: .1, depthWrite: false });
    const im = new T.InstancedMesh(geo, m, n); im.renderOrder = 3;
    const jets = [];
    for (let i = 0; i < n; i++) {
      const a = (Math.floor(i / 2) + (i % 2) * .22) / 48 * TAU, px = x + Math.cos(a) * r0, pz = z + Math.sin(a) * r0;
      const ry = Math.atan2(-(x - px), -(z - pz));
      im.setMatrixAt(i, M(px, 0, pz, 0, ry, 0, 1, .92 + (i % 2) * .16, 1)); jets.push([px, pz, ry]);
    }
    S.add(im);
    const P = V();
    sims.push(t => {
      for (let i = 0; i < n; i++) {
        const [px, pz, ry] = jets[i], s = Math.sin(ry), c = Math.cos(ry);
        for (let k = 0; k < 4; k++) {
          const u = fract(t * .55 + k / 4 + hash(i) * .3); curve.getPoint(u, P);
          fxA.p(px - s * P.z, P.y, pz - c * P.z, 1.4 + u * 1.6, .55, .7, .9, .22 * (1 - u * .5), 0);
        }
        if (i % 2 === 0) fxA.p(px - s * reach, .8, pz - c * reach, 4.5, .5, .7, 1, .18, 0);
      }
    });
  }

  // ------------------------------------------------------------------ the scene
  SC.expo.build = function (S, D) {
    const u = K.ll(D, 40.74615, -73.84483), ux = u[0], uz = u[1];
    const near = (x, z, r) => (x - ux) ** 2 + (z - uz) ** 2 < r * r;
    // ILM rebuilt the fairground digitally: drop the real park buildings inside the Expo and anything built after 2010.
    const B = base(S, D, 'night', { land: { park: '#1d2a1a' }, shadow: 300, at: [ux, 0, uz + 40], filter: (x, z, h, y) => !near(x, z, 330) && !(y > 2010) });
    S.exposure = 1.25;
    const moon = S.sunLight; moon.intensity = .75; moon.color.set('#a9bcff');
    S.swing = .8;
    const R = rng(2010);

    // camera frame: looking south-west across the Unisphere from the north-east
    const a0 = 2.36, f = [-Math.sin(a0), -Math.cos(a0)], rv = [-f[1], f[0]];
    const at = (al, ri) => [ux + f[0] * al + rv[0] * ri, uz + f[1] * al + rv[1] * ri];
    const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

    const sims = [];
    const fxS = FX(S, 1400, false, 5), fxA = FX(S, 7000, true, 6);
    S.up((t, dt) => { fxS.begin(); fxA.begin(); for (const s of sims) s(t, dt); fxS.end(); fxA.end(); });

    // shared materials
    const white = mat({ roughness: .45, metalness: .1 }), conc = mat({ roughness: .85 }), metal = mat({ roughness: .32, metalness: .85 });
    const dark = mat({ roughness: .6, metalness: .3 }), neon = neonMat();
    const glass = mat({ roughness: .05, metalness: .1, transparent: true, opacity: .28, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6 }, { noCast: 1, order: 2 });
    const kit = new Kit();
    const glows = []; // static light glows, pushed to the FX every frame: [x,y,z,size,r,g,b,a]
    const glowAt = (x, y, z, s, col, a = .8) => { const c = new T.Color(col); glows.push([x, y, z, s, c.r, c.g, c.b, a]); };
    sims.push(t => { for (const g of glows) fxA.p(g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7] * (.92 + .08 * Math.sin(t * 3 + g[0]))); });

    // ---------------------------------------------------------------- grounds
    const AV = [...Array(8)].map((_, k) => .07 + k * PI / 4);
    const HALL = at(78, 100), MAIN = at(215, 40), DOME = at(4, -106), HALL_FACE = at(-70, 20);
    const NYS = [22, 255];
    const GR = 300;
    {
      const N = 2048, px = (x, z) => [((x - ux) / GR + 1) / 2 * N, ((z - uz) / GR + 1) / 2 * N], sc = N / (2 * GR);
      const map = cv(N, N, g => {
        g.fillStyle = '#18231a'; g.fillRect(0, 0, N, N);
        const Rn = rng(5); for (let i = 0; i < 9000; i++) { g.fillStyle = Rn() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(80,110,70,.06)'; g.fillRect(Rn() * N, Rn() * N, 6, 6); }
        g.save(); g.translate(N / 2, N / 2); g.scale(sc, sc);
        const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
        // radial avenues (canvas y = +z)
        for (const a of AV) { g.save(); g.rotate(-a + PI / 2); g.fillStyle = '#8a867e'; g.fillRect(40, -9, 270, 18); g.fillStyle = '#a19c92'; g.fillRect(40, -9, 270, 1.2); g.fillRect(40, 7.8, 270, 1.2); for (let d = 50; d < 300; d += 6) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(d, -9, .4, 18); } g.restore(); }
        ring(150, 14, '#837f78'); ring(238, 12, '#7d7973');
        g.fillStyle = '#8f8a82'; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill();
        for (let r = 50; r < 92; r += 7) ring(r, 3, r % 14 ? '#a39e95' : '#7d7871');
        for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; g.strokeStyle = 'rgba(40,36,30,.25)'; g.lineWidth = .3; g.beginPath(); g.moveTo(Math.cos(a) * 48, Math.sin(a) * 48); g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92); g.stroke(); }
        // paved pads under the big pavilions
        for (const [p, r] of [[HALL, 52], [MAIN, 70], [DOME, 42], [NYS, 80]]) { g.fillStyle = '#7f7b74'; g.beginPath(); g.arc(p[0] - ux, p[1] - uz, r, 0, TAU); g.fill(); }
        g.restore();
      });
      const em = cv(1024, 1024, g => {
        g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.scale(.5, .5);
        const pool = (x, z, r, col) => { const [a, b] = px(x, z), q = g.createRadialGradient(a, b, 0, a, b, r * sc); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(a - r * sc, b - r * sc, 2 * r * sc, 2 * r * sc); };
        g.globalCompositeOperation = 'lighter';
        pool(ux, uz, 110, 'rgba(120,170,230,.55)');
        for (const a of AV) for (let d = 60; d < 290; d += 18) for (const s of sides) { const x = ux + Math.sin(a) * d + Math.cos(a) * s * 11, z = uz + Math.cos(a) * d - Math.sin(a) * s * 11; pool(x, z, 9, 'rgba(255,200,140,.5)'); }
        pool(HALL[0], HALL[1], 60, 'rgba(80,130,255,.45)'); pool(DOME[0], DOME[1], 50, 'rgba(255,180,120,.35)'); pool(MAIN[0], MAIN[1], 80, 'rgba(200,220,255,.35)'); pool(NYS[0], NYS[1], 70, 'rgba(110,140,255,.3)');
      });
      const ground = new T.Mesh(new T.CircleGeometry(GR, 128), new T.MeshStandardMaterial({ map: tex(map), emissiveMap: tex(em), emissive: '#ffffff', emissiveIntensity: .55, roughness: .72 }));
      ground.rotation.x = -PI / 2; ground.position.set(ux, .08, uz); ground.receiveShadow = true; S.add(ground);
    }

    // ---------------------------------------------------------------- Unisphere, pool, fountains
    const US = unisphere(S, ux, uz);
    {
      const water = new T.Mesh(new T.RingGeometry(9, 47, 96, 1), new T.MeshStandardMaterial({ color: '#06121c', roughness: .05, metalness: .35, envMapIntensity: 1.6 }));
      water.rotation.x = -PI / 2; water.position.set(ux, .25, uz); water.receiveShadow = true; S.add(water);
      kit.add(new T.TorusGeometry(47.4, .7, 6, 120), conc, M(ux, .35, uz, PI / 2), '#a8a397');
      kit.add(new T.TorusGeometry(46, .25, 4, 120), neon, M(ux, .3, uz, PI / 2), '#6fbcff');
      // underwater floods on the globe
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = ux + Math.cos(a) * 14, z = uz + Math.sin(a) * 14; kit.cyl(neon, x, .32, z, .45, .1, '#d6ecff', { seg: 8 }); glowAt(x, 1, z, 6, '#cfe6ff', .5); }
      for (let i = 0; i < 2; i++) {
        const a = a0 + (i ? -1.1 : 1.1), sp = new T.SpotLight('#dfe9ff', 5.5, 140, .55, .7, 1.2);
        sp.position.set(ux + Math.sin(a) * 34, 1.5, uz + Math.cos(a) * 34); sp.target.position.set(ux, US.cy, uz); S.add(sp, sp.target);
      }
      fountains(S, ux, uz, sims, fxA);
    }

    // ---------------------------------------------------------------- light pylons with Stark Expo banners, lamp posts, kiosks
    const banner = K.sign('STARK EXPO', { w: 128, h: 1024, vertical: true, col: '#ffffff', bg: '#b3121c', size: 104 });
    {
      const n = 12, bm = new T.MeshStandardMaterial({ map: banner, emissiveMap: banner, emissive: '#ffffff', emissiveIntensity: 1.1, side: T.DoubleSide, roughness: .6 });
      const bi = new T.InstancedMesh(new T.PlaneGeometry(2.4, 15), bm, n * 2);
      for (let i = 0; i < n; i++) {
        const a = (i + .5) / n * TAU, x = ux + Math.sin(a) * 64, z = uz + Math.cos(a) * 64;
        kit.cyl(white, x, 14, z, .55, 28, '#e9ecef', { seg: 10, top: .55 });
        kit.cyl(white, x, .6, z, 1.2, 1.2, '#cfd3d6', { seg: 10 });
        for (const h of [9, 18, 26.5]) { kit.cyl(neon, x, h, z, .62, .35, i % 2 ? '#ff4038' : '#ffffff', { seg: 10 }); }
        kit.ball(neon, x, 28.6, z, .7, .7, .7, '#ffffff'); glowAt(x, 28.6, z, 9, '#ffe6c8', .9);
        for (const s of sides) bi.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), M(x + Math.cos(a) * s * 1.6, 15, z - Math.sin(a) * s * 1.6, 0, a, 0));
      }
      S.add(bi);
      // lamp posts along every avenue
      const lp = [];
      for (const a of AV) for (let d = 60; d < 290; d += 18) for (const s of sides) lp.push([ux + Math.sin(a) * d + Math.cos(a) * s * 11, uz + Math.cos(a) * d - Math.sin(a) * s * 11]);
      const pole = new T.CylinderGeometry(.09, .13, 6, 6); pole.translate(0, 3, 0);
      const head = new T.SphereGeometry(.38, 10, 6); head.translate(0, 6.2, 0);
      const ip = new T.InstancedMesh(pole, std('#2c3036', .5, .6), lp.length), ih = new T.InstancedMesh(head, new T.MeshBasicMaterial({ color: '#ffe0b8', toneMapped: false }), lp.length);
      lp.forEach(([x, z], i) => { const m = M(x, 0, z); ip.setMatrixAt(i, m); ih.setMatrixAt(i, m); glowAt(x, 6.2, z, 4, '#ffcf9a', .55); });
      ip.castShadow = true; S.add(ip, ih);
      // small white exhibitor tents and kiosks along the avenues
      const tents = [];
      for (const a of AV) for (let d = 100; d < 230; d += 26) for (const s of sides) if (R() < .7) tents.push([ux + Math.sin(a) * d + Math.cos(a) * s * 19, uz + Math.cos(a) * d - Math.sin(a) * s * 19, a]);
      const tg = new T.ConeGeometry(3.4, 2.6, 6); tg.translate(0, 4.3, 0); const tb = new T.CylinderGeometry(3, 3, 3, 6); tb.translate(0, 1.5, 0);
      const it = new T.InstancedMesh(tg, std('#f2efe8', .6), tents.length), ib = new T.InstancedMesh(tb, std('#ffffff', .5), tents.length);
      const tc = ['#2a6fd6', '#d22d2d', '#e0a92a', '#22a37a', '#7a4cc9'];
      tents.forEach(([x, z, a], i) => { const m = M(x, 0, z, 0, a, 0); it.setMatrixAt(i, m); ib.setMatrixAt(i, m); ib.setColorAt(i, new T.Color(tc[i % tc.length])); glowAt(x, 3, z, 7, tc[i % tc.length], .35); });
      it.castShadow = ib.castShadow = true; it.receiveShadow = true; S.add(it, ib);
    }

    // ---------------------------------------------------------------- Expo pavilions (stylised): saucers, shells, cones, light boxes, arches
    const accents = ['#39c6ff', '#ff3bd2', '#ffb43a', '#ffffff', '#4d7bff', '#ff4646', '#3dffb0'];
    const pav = [];
    for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 16; k++) {
      const az = k / 16 * TAU + ring * .2 + .2, r = ring ? 232 : 162;
      let d = Math.abs(((az - a0 + PI) % TAU + TAU) % TAU - PI); if (d < 1.15) continue;
      const x = ux + Math.sin(az) * r, z = uz + Math.cos(az) * r;
      if ([[HALL, 75], [MAIN, 95], [DOME, 60], [NYS, 105]].some(([p, rr]) => Math.hypot(p[0] - x, p[1] - z) < rr)) continue;
      if (AV.some(a => Math.abs(((az - a + PI) % TAU + TAU) % TAU - PI) < .1)) continue;
      pav.push([x, z, az]);
    }
    const beams = [];
    pav.forEach(([x, z, az], i) => {
      const ac = accents[i % accents.length], ry = az + PI, type = i % 5;
      kit.push(x, 0, z, ry);
      if (type === 0) { // saucer on four raked legs
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; kit.rod(white, V(Math.cos(a) * 9, 0, Math.sin(a) * 9), V(Math.cos(a) * 5, 13, Math.sin(a) * 5), .5, '#e8ebee'); }
        kit.cyl(white, 0, 14, 0, 15, 2.4, '#eef0f2', { seg: 40, top: .8 });
        kit.cyl(white, 0, 16, 0, 6, 1.8, '#dfe3e6', { seg: 30, top: .5 });
        kit.add(new T.TorusGeometry(14.6, .3, 4, 64), neon, M(0, 13.2, 0, PI / 2), ac);
        kit.cyl(glass, 0, 5, 0, 7, 10, '#9fd2ff', { seg: 24 });
        glowAt(x, 13, z, 34, ac, .25);
      } else if (type === 1) { // vaulted shell
        for (let k = 0; k < 3; k++) kit.add(new T.TorusGeometry(13 - k * 3, 1.2, 8, 40, PI), white, M(0, 0, (k - 1) * 9, 0, 0, 0, 1, 1.15 - k * .1, 1), '#f1f2f3');
        kit.box(glass, 0, 6, -12, 24, 12, .3, '#a8d8ff');
        kit.add(new T.TorusGeometry(12.2, .25, 4, 40, PI), neon, M(0, 0, 9.8, 0, 0, 0, 1, 1.15, 1), ac);
        glowAt(x, 8, z, 30, ac, .25);
      } else if (type === 2) { // leaning cone tower with spiral light
        kit.cyl(white, 0, 13, 0, 7, 26, '#e6e9ec', { seg: 24, top: .15, rz: .08 });
        for (let k = 0; k < 7; k++) kit.cyl(neon, Math.sin(.08) * -(3 + k * 3.2), 3 + k * 3.2, 0, 6.6 - k * .82, .3, ac, { seg: 24, rz: .08 });
        kit.cyl(dark, 0, 2.5, 0, 12, 5, '#262a30', { seg: 24 });
        glowAt(x, 22, z, 26, ac, .3);
      } else if (type === 3) { // glass box with LED fins
        kit.box(glass, 0, 9, 0, 30, 18, 16, '#86b8e0');
        kit.box(dark, 0, 18.4, 0, 31, .8, 17, '#2c3138');
        for (let k = -7; k <= 7; k++) kit.box(neon, k * 2, 9, 8.2, .25, 17, .25, ac);
        kit.box(dark, 0, .5, 0, 31, 1, 17, '#2c3138');
        glowAt(x, 9, z, 36, ac, .22);
      } else { // ribbon arches
        for (let k = 0; k < 5; k++) kit.add(new T.TorusGeometry(10 + k * .6, .7, 6, 40, PI), white, M(0, 0, (k - 2) * 5, 0, k * .12, 0, 1, 1.5, 1), '#eceef0');
        kit.add(new T.TorusGeometry(10.6, .22, 4, 40, PI), neon, M(0, 0, -10.4, 0, 0, 0, 1, 1.5, 1), ac);
        kit.box(white, 0, 3, 14, 22, 6, 8, '#d9dde0');
        glowAt(x, 10, z, 28, ac, .25);
      }
      kit.pop();
      if (i % 3 === 0) beams.push([x, type === 2 ? 27 : 18, z, i]);
    });

    // ---------------------------------------------------------------- Stark Expo main pavilion
    {
      const [x, z] = MAIN, ry = yawTo(x, z, ux, uz);
      kit.push(x, 0, z, ry);
      kit.cyl(glass, 0, 12, 0, 46, 24, '#7fb4dc', { seg: 64, sz: .72 });
      for (let h = 3; h < 24; h += 4.2) kit.add(new T.TorusGeometry(46.3, .22, 4, 96), neon, M(0, h, 0, PI / 2, 0, 0, 1, .72, 1), '#e8f4ff');
      for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; kit.box(white, Math.sin(a) * 46.6, 12, Math.cos(a) * 46.6 * .72, .9, 24, .9, '#e4e7ea', a); }
      kit.add(new T.SphereGeometry(52, 64, 12, 0, TAU, 0, PI / 2), white, M(0, 23, 0, 0, 0, 0, 1, .2, .76), '#f3f4f5');
      kit.add(new T.TorusGeometry(52, .5, 4, 96), neon, M(0, 23.3, 0, PI / 2, 0, 0, 1, .76, 1), '#ff4a3a');
      // entrance canopy facing the Unisphere
      kit.add(new T.CylinderGeometry(30, 30, 1.2, 40, 1, false, -PI / 2.4, PI / 1.2), white, M(0, 12, 26, 0, 0, 0, 1, 1, .7), '#f0f1f2');
      kit.box(dark, 0, 4, 34, 40, 8, 1, '#1d2025');
      // the spire
      kit.cyl(white, -30, 34, 18, 2.2, 68, '#eef0f2', { seg: 12, top: .45 });
      kit.cyl(neon, -30, 69, 18, .9, 2, '#ff3b2f', { seg: 10 });
      kit.pop();
      const fx = (lx, ly, lz) => [x + Math.sin(ry) * lz + Math.cos(ry) * lx, ly, z + Math.cos(ry) * lz - Math.sin(ry) * lx];
      const sp = fx(-30, 69, 18); glowAt(sp[0], sp[1], sp[2], 14, '#ff4a3a', 1);
      const st = K.sign('STARK EXPO', { w: 1024, h: 160, col: '#ffffff', size: 128 });
      let p = fx(0, 30, 31); K.panel(S, st, 48, 7.5, p[0], p[1], p[2], ry, 2.2);
      const sc = K.sign('', { w: 1024, h: 512, draw: (g, w, h) => {
        const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0d1d33'); q.addColorStop(1, '#03070f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.strokeRect(40 + i * 54, 40, 40, h - 80); }
        g.fillStyle = '#ffffff'; g.font = '700 120px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STARK', w / 2, h * .42);
        g.font = '500 54px Roboto, sans-serif'; g.fillStyle = '#9fd6ff'; g.fillText('INDUSTRIES', w / 2, h * .68);
      } });
      p = fx(0, 16, 35.2); K.panel(S, sc, 30, 15, p[0], p[1], p[2], ry, 1.6);
      const vs = K.sign('STARK', { w: 128, h: 768, vertical: true, col: '#ffffff', size: 120 });
      p = fx(-30, 48, 20.4); K.panel(S, vs, 3, 26, p[0], p[1], p[2], ry, 2);
      glowAt(...fx(0, 16, 40), 46, '#6fb8ff', .25);
      S.label('Stark Expo main pavilion', ...fx(0, 38, 20));
    }

    // ---------------------------------------------------------------- Hammer Industries showcase hall (roof torn open)
    let hallDrones = [];
    {
      const [x, z] = HALL, ry = yawTo(x, z, HALL_FACE[0], HALL_FACE[1]), w = 66, d = 44, h = 21;
      const fx = (lx, ly, lz) => [x + Math.sin(ry) * lz + Math.cos(ry) * lx, ly, z + Math.cos(ry) * lz - Math.sin(ry) * lx];
      kit.push(x, 0, z, ry);
      kit.box(conc, 0, .6, 0, w, 1.2, d, '#4a4d52');
      kit.box(dark, 0, h / 2, -d / 2, w, h, 1.2, '#1b1e24');
      for (const s of sides) { kit.box(dark, s * w / 2, h / 2, 0, 1.2, h, d, '#22262d'); for (let k = -3; k <= 3; k++) kit.box(neon, s * (w / 2 + .7), h / 2, k * 6, .2, h - 4, .3, '#3d7bff'); }
      // roof in pieces around the breach, two slabs fallen in
      kit.box(dark, -w / 4 - 6, h + .5, 0, w / 2 - 12, 1.2, d, '#262a31');
      kit.box(dark, w / 4 + 10, h + .5, 0, w / 2 - 20, 1.2, d, '#262a31');
      kit.box(dark, 4, h + .5, -d / 2 + 6, 16, 1.2, 12, '#262a31');
      kit.box(dark, 2, h - 3, 10, 14, 1, 11, '#2b2f36', .3, .5, .3);
      kit.box(dark, 9, 4, 6, 9, .8, 7, '#2b2f36', -.5, .2, .9);
      for (let k = 0; k < 9; k++) kit.box(metal, 4 + (k - 4) * 1.9, h - 1.5, -4 + (k % 3) * 6, .3, .3, 9, '#7f858c', k * .4, .7 - k * .17, 0);
      // fascia over the open front
      kit.box(dark, 0, h - 2.5, d / 2, w, 5, 1.4, '#11151c');
      kit.box(neon, 0, h - 5.1, d / 2 + .75, w, .3, .2, '#5aa0ff');
      // stage with lifts
      kit.box(dark, 0, 2.2, -8, w - 6, 2, 24, '#151820');
      kit.box(neon, 0, 3.25, 4, w - 6, .12, .3, '#5aa0ff');
      const pads = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const px = (c - 3.5) * 7.2, pz = -16 + r * 7; pads.push([px, pz]); kit.cyl(metal, px, 3.35, pz, 2.2, .3, '#8a9099', { seg: 20 }); kit.add(new T.TorusGeometry(2.25, .1, 4, 28), neon, M(px, 3.5, pz, PI / 2), '#7fb2ff'); }
      // audience seating, tiered
      for (let r = 0; r < 5; r++) kit.box(dark, 0, 1.6 + r * .9, 8 + r * 2.6, w - 12, 1, 2.2, '#2a1e22');
      kit.pop();
      const screen = K.sign('', { w: 1024, h: 384, draw: (g, W, H) => {
        const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0b2a6b'); q.addColorStop(1, '#020818'); g.fillStyle = q; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff'; g.font = '700 150px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAMMER', W / 2, H * .44);
        g.font = '500 46px Roboto, sans-serif'; g.fillStyle = '#c9d8ff'; g.fillText('INDUSTRIES', W / 2, H * .78);
      } });
      let p = fx(0, 12, -d / 2 + .8); K.panel(S, screen, 40, 15, p[0], p[1], p[2], ry, 1.5);
      const fas = K.sign('HAMMER INDUSTRIES', { w: 1024, h: 96, col: '#ffffff', size: 70 });
      p = fx(0, h - 2.5, d / 2 + .8); K.panel(S, fas, 44, 4.1, p[0], p[1], p[2], ry, 2);
      const pl = new T.PointLight('#5f8cff', 6, 90, 1.4); pl.position.set(...fx(0, 14, -2)); S.add(pl);
      glowAt(...fx(0, 12, -18), 50, '#3d6dff', .35);
      // spot beams from the rig
      const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#6f9bff') } },
        vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c*pow(v,1.6)*.22,1.);${OUT}}` });
      const cg = new T.CylinderGeometry(.4, 4.5, 17, 16, 1, true); cg.translate(0, -8.5, 0);
      for (let k = 0; k < 6; k++) { const b = new T.Mesh(cg, bm); b.position.set(...fx((k - 2.5) * 9, h - 1, -10)); b.rotation.set(.25 * Math.sin(k), 0, .3 * Math.cos(k * 1.7)); b.renderOrder = 4; S.add(b); }
      // smoke and fire out of the breach
      const breach = fx(4, h, -2);
      sims.push(t => {
        for (let k = 0; k < 16; k++) { const u = fract(t * .07 + k / 16); fxS.p(breach[0] + Math.sin(k * 7) * 5 - u * 6, breach[1] + u * 80, breach[2] + Math.cos(k * 3) * 5 - u * 10, 12 + u * 34, .08, .08, .09, .62 * Math.sin(u * PI), 2, hash(k)); }
        for (let k = 0; k < 10; k++) { const u = fract(t * .9 + k / 10); fxA.p(breach[0] + Math.sin(k * 5 + t) * 4, breach[1] + u * 9, breach[2] + Math.cos(k * 4) * 3, 8 - u * 5, 1, .45, .12, .75 * (1 - u), 1, hash(k + 9)); }
        fxA.p(breach[0], breach[1] + 2, breach[2], 30, 1, .4, .1, .35 + .1 * Math.sin(t * 9), 0);
      });
      S.label("Hammer's drone showcase", ...fx(0, h + 6, d / 2));
      hallDrones = pads.filter((_, i) => i % 3 !== 1 && i !== 5 && i !== 18).map(([px, pz]) => { const q = fx(px, 3.5, pz); return [q[0], q[2], ry]; });
    }

    // ---------------------------------------------------------------- New York State Pavilion (real, 1964): tent, three towers, Theaterama
    {
      // fit the tent ellipse to its real footprint
      let ring = null;
      for (const b of D.b) { const r = K.toPts(b[2]); let cx = 0, cz = 0; r.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= r.length; cz /= r.length; if (Math.hypot(cx - 42, cz - 285) < 25 && b[0] > 200) { ring = r; break; } }
      let cx = 42, cz = 285, A = 53, Bb = 38, ang = 0;
      if (ring) {
        cx = 0; cz = 0; ring.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= ring.length; cz /= ring.length;
        let sxx = 0, szz = 0, sxz = 0; ring.forEach(([x, z]) => { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); });
        ang = .5 * Math.atan2(2 * sxz, sxx - szz);
        let mx = 0, mz = 0; ring.forEach(([x, z]) => { const a = (x - cx) * Math.cos(ang) + (z - cz) * Math.sin(ang), b = -(x - cx) * Math.sin(ang) + (z - cz) * Math.cos(ang); mx = Math.max(mx, Math.abs(a)); mz = Math.max(mz, Math.abs(b)); });
        A = mx; Bb = mz;
      }
      NYS[0] = cx; NYS[1] = cz;
      kit.push(cx, 0, cz, -ang);
      const roofC = ['#d8342c', '#2e62c9', '#f0c431', '#2c9b5a', '#e8742a', '#ffffff'];
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = Math.cos(a) * A, z = Math.sin(a) * Bb; kit.cyl(conc, x, 15, z, 1.5, 30, '#d9d4c8', { seg: 14 }); kit.cyl(neon, x * 1.025, 15, z * 1.025, .25, 26, '#5a86ff', { seg: 6 }); }
      kit.add(new T.TorusGeometry(1, .02, 6, 96), metal, M(0, 29.5, 0, PI / 2, 0, 0, A, Bb, 40), '#e6c24a');
      kit.add(new T.TorusGeometry(1, .015, 6, 96), metal, M(0, 28.2, 0, PI / 2, 0, 0, A * .9, Bb * .9, 40), '#e6c24a');
      // red and white wall panels round the main floor
      for (let k = 0; k < 48; k++) { const a = (k + .5) / 48 * TAU; kit.box(white, Math.cos(a) * A * .86, 3.2, Math.sin(a) * Bb * .86, 2 * PI * (A + Bb) / 2 * .86 / 48, 6.4, .4, k % 2 ? '#c8262a' : '#f2efe8', -a + PI / 2); }
      kit.pop();
      // translucent multicoloured roof (cable net), lit from inside
      {
        const segs = 32, rings = 5, pos = [], col = [];
        const pt = (i, j) => { const a = i / segs * TAU, s = j / rings; return [Math.cos(a) * A * s, 25.5 + 4 * s * s, Math.sin(a) * Bb * s]; };
        for (let i = 0; i < segs; i++) for (let j = 0; j < rings; j++) {
          const c = new T.Color(roofC[(i * 7 + j * 3) % roofC.length]), q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
          for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { pos.push(...v); col.push(c.r, c.g, c.b); }
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        const roof = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
        roof.position.set(cx, 0, cz); roof.rotation.y = -ang; roof.renderOrder = 2; S.add(roof);
        glowAt(cx, 24, cz, 60, '#ff9a6a', .2);
      }
      // observation towers, north-west of the tent: 18, 46 and 69 m; the tallest with a double deck
      const tb = [cx - Math.cos(ang) * (A + 18) - 6, cz - 34];
      kit.cyl(conc, tb[0], .8, tb[1], 17, 1.6, '#bdb8ad', { seg: 40 });
      [[-8, 0, 69, 2], [5, -9, 46, 1], [6, 9, 18, 1]].forEach(([dx, dz, hh, decks]) => {
        const x = tb[0] + dx, z = tb[1] + dz, rr = hh > 60 ? 10 : hh > 40 ? 9 : 8;
        for (const s of sides) kit.cyl(conc, x + s * .95, hh / 2, z, 1, hh, '#d6d1c5', { seg: 10 });
        for (let k = 6; k < hh - 4; k += 5) kit.box(conc, x, k, z, 2.8, .5, 1.2, '#c9c4b8');
        kit.box(metal, x, hh / 2, z - 1.4, .4, hh, .4, '#8d9399');
        kit.cyl(neon, x, hh / 2, z + 1.05, .12, hh - 4, '#4b7bff', { seg: 6 });
        for (let dk = 0; dk < decks; dk++) {
          const y = hh - 4 - dk * 4.5;
          kit.cyl(conc, x, y, z, rr, 2.4, '#e2ddd2', { seg: 36, top: .82 });
          kit.cyl(glass, x, y + 2.2, z, rr * .9, 2, '#9cc8ff', { seg: 36 });
          kit.add(new T.TorusGeometry(rr * .98, .14, 4, 48), neon, M(x, y - 1.2, z, PI / 2), '#5b8cff');
        }
        kit.cyl(conc, x, hh + .6, z, rr * 1.06, .8, '#efebe2', { seg: 36 });
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; kit.box(conc, x + Math.cos(a) * rr * .5, hh + 1.1, z + Math.sin(a) * rr * .5, rr, .45, .6, '#d9d4c8', -a); }
        kit.ball(neon, x, hh + 1.8, z, .5, .5, .5, '#6f9bff'); glowAt(x, hh + 1.8, z, 10, '#5d8bff', .9);
        glowAt(x, hh - 4, z, rr * 3.2, '#4f7dff', .22);
      });
      // Theaterama drum
      const th = [cx - 18, cz - 74];
      kit.cyl(conc, th[0], 8.8, th[1], 22, 17.6, '#cbc6ba', { seg: 40 });
      for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; kit.box(conc, th[0] + Math.cos(a) * 22.6, 8.8, th[1] + Math.sin(a) * 22.6, 1.4, 17.6, .8, '#ddd8cc', -a + PI / 2); }
      kit.cyl(neon, th[0], 17.7, th[1], 22.2, .3, '#ffb35c', { seg: 40 });
      S.label('New York State Pavilion', cx, 42, cz);
      S.label('Observation towers', tb[0] - 8, 80, tb[1]);
    }

    // ---------------------------------------------------------------- glass dome and Japanese garden
    {
      const [x, z] = DOME, r = 30, ico = new T.IcosahedronGeometry(r, 3), p = ico.attributes.position, edges = new Map(), faces = [];
      const key = v => v.toArray().map(n => n.toFixed(2)).join(',');
      const crashDir = V(rv[0] * -1, .55, rv[1] * -1).normalize(); // breach on the side facing the plaza
      for (let i = 0; i < p.count; i += 3) {
        const a = V().fromBufferAttribute(p, i), b = V().fromBufferAttribute(p, i + 1), c = V().fromBufferAttribute(p, i + 2);
        const cen = a.clone().add(b).add(c).divideScalar(3); if (cen.y < -.5) continue;
        for (const [m, n] of [[a, b], [b, c], [c, a]]) { if (m.y < -.6 || n.y < -.6) continue; const k = [key(m), key(n)].sort().join('|'); if (!edges.has(k)) edges.set(k, [m, n]); }
        if (cen.clone().normalize().dot(crashDir) < .9) faces.push(a, b, c);
      }
      for (const [m, n] of edges.values()) kit.rod(metal, m.clone().add(V(x, 0, z)), n.clone().add(V(x, 0, z)), .16, '#c9d1d8', 5);
      const gg = new T.BufferGeometry().setFromPoints(faces); gg.computeVertexNormals();
      const gm = new T.Mesh(gg, glass.clone()); gm.material.vertexColors = false; gm.material.color.set('#a9d4ef'); gm.material.opacity = .2; gm.position.set(x, 0, z); gm.renderOrder = 2; S.add(gm);
      kit.add(new T.TorusGeometry(r, .5, 6, 64), conc, M(x, .4, z, PI / 2), '#8a8780');
      // garden floor, pond, moon bridge, lanterns, tea house
      kit.cyl(mat({ roughness: .95 }), x, .15, z, r - .5, .2, '#25351f', { seg: 48 });
      const pond = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({ color: '#07141a', roughness: .05, metalness: .3, envMapIntensity: 1.4 }));
      pond.rotation.x = -PI / 2; pond.scale.set(15, 9, 1); pond.position.set(x + 2, .3, z + 3); S.add(pond);
      for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; kit.ball(conc, x + 2 + Math.cos(a) * 15.3, .3, z + 3 + Math.sin(a) * 9.3, .6 + hash(k) * .5, .5, .55, '#55534e'); }
      kit.push(x + 2, 0, z + 3, PI / 2 + .25);
      // vermilion moon bridge across the pond
      const lac = mat({ roughness: .45 }), arc = k => { const a = PI - k * PI; return [Math.cos(a) * 9, Math.sin(a) * 3.6 + .3]; };
      for (let k = 0; k < 16; k++) { const [x0, y0] = arc(k / 16), [x1, y1] = arc((k + 1) / 16); kit.box(lac, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.hypot(x1 - x0, y1 - y0) + .05, .35, 2.6, '#b8301c', 0, 0, Math.atan2(y1 - y0, x1 - x0)); }
      for (const s of sides) { for (let k = 0; k <= 8; k++) { const [px, py] = arc(k / 8); kit.cyl(lac, px, py + .6, s * 1.25, .09, 1.2, '#c63a22', { seg: 6 }); } for (let k = 0; k < 8; k++) { const [x0, y0] = arc(k / 8), [x1, y1] = arc((k + 1) / 8); kit.rod(lac, V(x0, y0 + 1.2, s * 1.25), V(x1, y1 + 1.2, s * 1.25), .08, '#c63a22', 6); } }
      kit.pop();
      const lan = [];
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + .3, rr = 20 + (k % 3) * 2.5; lan.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]); }
      lan.forEach(([lx, lz]) => { kit.cyl(conc, lx, .6, lz, .5, 1.2, '#8f8a80', { seg: 6 }); kit.box(neon, lx, 1.6, lz, .8, .7, .8, '#ffc27a'); kit.add(CONE4, conc, M(lx, 2.3, lz, 0, PI / 4, 0, .95, .7, .95), '#7d786f'); glowAt(lx, 1.6, lz, 5, '#ffb35a', .9); });
      kit.push(x - 12, 0, z - 10, .7);
      kit.box(mat({ roughness: .7 }), 0, 2, 0, 9, 3.4, 7, '#6b4a33'); kit.box(neon, 0, 2, 3.55, 7, 2.4, .1, '#ffd9a0');
      kit.add(CONE4, dark, M(0, 5, 0, 0, PI / 4, 0, 8.5, 3, 7.2), '#2c2a28');
      kit.pop();
      // trees: maples, flowering cherries, pines
      const tp = (n, seed, rad) => { const Rr = rng(seed), o = []; while (o.length < n) { const a = Rr() * TAU, d = 8 + Rr() * rad; const tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; if (((tx - x - 2) / 16) ** 2 + ((tz - z - 3) / 10) ** 2 < 1) continue; o.push([tx, tz, .55 + Rr() * .3]); } return o; };
      K.trees(S, tp(10, 3, 18), { cols: ['#ffb0b8', '#ffc4c8', '#f5a0ae'], seed: 4 });
      K.trees(S, tp(8, 5, 18), { cols: ['#c2361d', '#d9531f', '#a8261c'], seed: 6 });
      K.trees(S, tp(6, 7, 19), { cols: ['#1f3d24', '#29492b'], seed: 8 });
      // broken glass on the ground below the breach
      for (let k = 0; k < 40; k++) { const a = Math.atan2(crashDir.z, crashDir.x) + (hash(k) - .5) * 1.2, d = r + 2 + hash(k + 3) * 18; kit.box(glass, x + Math.cos(a) * d, .2, z + Math.sin(a) * d, 1 + hash(k + 5) * 2, .05, .8 + hash(k + 7), '#cfe8ff', hash(k) * 6); }
      glowAt(x, 10, z, 46, '#ffb070', .2);
      S.label('Glass dome, Japanese garden', x, r + 6, z);
    }

    // ---------------------------------------------------------------- searchlights
    {
      const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#cfdfff') } },
        vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c*pow(v,3.)*.16,1.);${OUT}}` });
      const g = new T.CylinderGeometry(1, 16, 520, 16, 1, true); g.translate(0, -260, 0); g.rotateX(PI);
      const list = beams.slice(0, 5).map(([x, y, z, i]) => { const b = new T.Mesh(g, bm); b.position.set(x, y, z); b.renderOrder = 4; S.add(b); glowAt(x, y, z, 8, '#eef4ff', 1); return [b, i]; });
      S.up(t => list.forEach(([b, i]) => { b.rotation.set(.35 + .25 * Math.sin(t * .23 + i), 0, .3 * Math.sin(t * .17 + i * 1.7)); b.rotation.y = t * .1 + i; }));
    }

    kit.build(S);

    // ---------------------------------------------------------------- crowd running from the plaza
    {
      const n = 1700, people = [];
      while (people.length < n) {
        let x, z;
        const k = R();
        if (k < .45) { const a = R() * TAU, d = 50 + R() * 42; x = ux + Math.sin(a) * d; z = uz + Math.cos(a) * d; }
        else if (k < .85) { const a = AV[(R() * 8) | 0], d = 95 + R() * 150, o = (R() - .5) * 15; x = ux + Math.sin(a) * d + Math.cos(a) * o; z = uz + Math.cos(a) * d - Math.sin(a) * o; }
        else { const a = R() * TAU, d = R() * 30; x = HALL[0] + Math.sin(a) * d * 1.2; z = HALL[1] + Math.cos(a) * d; }
        if (near(x, z, 48)) continue;
        if (Math.hypot(x - DOME[0], z - DOME[1]) < 32) continue;
        const away = Math.atan2(x - ux, z - uz) + (R() - .5) * .9;
        people.push({ x, z, a: away, sp: 2.5 + R() * 2.5, ph: R() * 30, L: 25 + R() * 30 });
      }
      const bodyParts = [];
      const add = (geo, x, y, z, sx, sy, sz, rx = 0) => bodyParts.push({ geo, m: M(x, y, z, rx, 0, 0, sx, sy, sz), c: WHITE });
      add(BOX, -.1, .45, .1, .13, .9, .15, -.5); add(BOX, .1, .45, -.1, .13, .9, .15, .5);
      add(BOX, 0, 1.2, 0, .4, .62, .24, .15); add(BOX, -.25, 1.15, -.12, .1, .55, .1, .7); add(BOX, .25, 1.15, .12, .1, .55, .1, -.7);
      const bg = merge(bodyParts, false), hg = new T.SphereGeometry(.13, 8, 6); hg.translate(0, 1.66, .04);
      const ib = new T.InstancedMesh(bg, std('#ffffff', .8), n), ih = new T.InstancedMesh(hg, std('#ffffff', .7), n);
      const pal = ['#1d1f24', '#3b3f47', '#6c5a48', '#8f2c2c', '#2e4a6b', '#c9c3b6', '#4c5a3a', '#d8d2c4', '#a83a2c', '#24304a'], skin = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#8d5a3c'];
      people.forEach((p, i) => { ib.setColorAt(i, new T.Color(pal[i % pal.length])); ih.setColorAt(i, new T.Color(skin[(i * 7) % skin.length])); });
      ib.castShadow = true; S.add(ib, ih);
      const m4 = new T.Matrix4();
      S.up(t => {
        for (let i = 0; i < n; i++) {
          const p = people[i], d = (p.ph + t * p.sp) % p.L, bob = Math.abs(Math.sin((t * p.sp * 1.6) + p.ph)) * .12;
          E.set(0, p.a, 0); Q.setFromEuler(E); P3.set(p.x + Math.sin(p.a) * d, bob, p.z + Math.cos(p.a) * d); S3.set(1, 1, 1);
          m4.compose(P3, Q, S3); ib.setMatrixAt(i, m4); ih.setMatrixAt(i, m4);
        }
        ib.instanceMatrix.needsUpdate = ih.instanceMatrix.needsUpdate = true;
      });
    }

    // ---------------------------------------------------------------- explosions (drones blowing up: fireball, sparks, debris, smoke, flash)
    const blasts = [], lights = [0, 1].map(() => { const l = new T.PointLight('#ff8a3a', 0, 140, 1.6); S.add(l); return l; });
    const debris = new T.InstancedMesh(new T.TetrahedronGeometry(.7, 0), std('#3a3d42', .45, .75), 12 * 14); debris.castShadow = true; S.add(debris);
    const boom = (t, x, y, z, k = 1) => { blasts.push({ t0: t, x, y, z, k, seed: (t * 977) % 1000 }); if (blasts.length > 12) blasts.shift(); };
    {
      const m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0), dirs = [];
      for (let i = 0; i < 48; i++) { const a = hash(i) * TAU, c = hash(i + 50) * 2 - 1, s = Math.sqrt(1 - c * c); dirs.push([Math.cos(a) * s, c, Math.sin(a) * s]); }
      sims.push(t => {
        let li = 0; const live = blasts.filter(b => t - b.t0 < 8).sort((a, b) => b.t0 - a.t0);
        lights.forEach(l => { l.intensity = 0; });
        for (let i = 0; i < 12 * 14; i++) debris.setMatrixAt(i, zero);
        live.forEach((b, bi) => {
          const a = t - b.t0, k = b.k, sd = b.seed;
          if (a < 0) return;
          if (a < 1.4 && li < lights.length) { const l = lights[li++]; l.position.set(b.x, b.y + 2, b.z); l.intensity = 14 * k * Math.pow(1 - a / 1.4, 2); }
          if (a < .14) fxA.p(b.x, b.y, b.z, (12 + a * 220) * k, 1, .9, .7, 1 - a / .14, 0);
          if (a < .45) fxA.p(b.x, b.y, b.z, (8 + a * 90) * k, 1, .5, .2, .3 * (1 - a / .45), 3);
          if (a < 1.6) for (let j = 0; j < 9; j++) {
            const d = dirs[(j * 5 + sd) % 48 | 0], e = Math.sqrt(a) * 7 * k, life = a / 1.6;
            const r = 1, g = clamp(.78 - life * .9, .16, 1), bl = clamp(.36 - life * 1.2, .02, 1);
            fxA.p(b.x + d[0] * e, b.y + d[1] * e * .7 + a * 4, b.z + d[2] * e, (5 + 18 * Math.sqrt(life)) * k, r, g, bl, Math.pow(1 - life, 1.4) * (j < 2 ? .9 : .55), 1, hash(j + sd));
            if (j < 6 && a > .08) fxS.p(b.x + d[0] * e * 1.1, b.y + d[1] * e * .7 + a * 4.5, b.z + d[2] * e * 1.1, (6 + 20 * Math.sqrt(life)) * k, .32 - life * .2, .1, .04, .55 * (1 - life), 1, hash(j + sd + 1));
          }
          if (a < 1.8) for (let j = 0; j < 26; j++) {
            const d = dirs[(j * 7 + sd + 3) % 48 | 0], sp = (22 + hash(j + sd) * 26) * k;
            const vx = d[0] * sp, vy = d[1] * sp + 8, vz = d[2] * sp, px = b.x + vx * a, py = b.y + vy * a - 9.8 * a * a, pz = b.z + vz * a;
            if (py < 0) continue;
            fxA.s(px, py, pz, vx * .05, (vy - 19.6 * a) * .05, vz * .05, .45, 1, .7, .3, 1 - a / 1.8, 0);
          }
          if (bi < 12 && a < 3.2) for (let j = 0; j < 8; j++) {
            const d = dirs[(j * 3 + sd + 11) % 48 | 0], sp = (12 + hash(j + sd + 2) * 14) * k;
            let px = b.x + d[0] * sp * a, py = b.y + (d[1] * sp + 6) * a - 4.9 * a * a, pz = b.z + d[2] * sp * a;
            if (py < .3) py = .3;
            E.set(a * 5 + j, a * 3, j); Q.setFromEuler(E); P3.set(px, py, pz); S3.setScalar(.6 + hash(j) * .9);
            m4.compose(P3, Q, S3); debris.setMatrixAt(bi * 14 + j, m4);
          }
          if (a > .12) for (let j = 0; j < 8; j++) {
            const d = dirs[(j * 11 + sd + 5) % 48 | 0], life = (a - .12) / 7.5;
            if (life > 1) continue;
            const glow = clamp(1 - a / 1.2, 0, 1), sz = (9 + 34 * Math.sqrt(life)) * k;
            fxS.p(b.x + d[0] * 6 * k * Math.sqrt(life * 4) + a * 2.5, b.y + d[1] * 3 + a * 4.5, b.z + d[2] * 6 * k * Math.sqrt(life * 4), sz,
              .1 + glow * .55, .09 + glow * .22, .09 + glow * .05, .78 * smooth(0, .05, life) * (1 - life), 2, hash(j + sd) + a * .02);
          }
        });
        debris.instanceMatrix.needsUpdate = true;
      });
    }

    // ---------------------------------------------------------------- drones
    const DS = 3.7, types = ['army', 'navy', 'air', 'marine'], dm = new T.MeshStandardMaterial({ vertexColors: true, metalness: .62, roughness: .42, envMapIntensity: 1.1 });
    const drones = [], banks = {};
    const want = { 'air:fly': 14, 'army:fly': 6, 'navy:fly': 6, 'marine:fly': 4, 'army:hover': 6, 'navy:hover': 6, 'marine:hover': 6, 'air:hover': 4 };
    for (const k in want) {
      const [ty, pose] = k.split(':'), geo = droneGeo(ty, pose), n = want[k] + (pose === 'hover' ? 0 : 0);
      banks[k] = { body: new T.InstancedMesh(geo.body, dm, n + (pose === 'hover' ? 8 : 0)), lit: new T.InstancedMesh(geo.lit, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), n + (pose === 'hover' ? 8 : 0)), n: 0 };
      banks[k].body.castShadow = true; banks[k].body.receiveShadow = true;
      banks[k].body.frustumCulled = banks[k].lit.frustumCulled = false;
      const z0 = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < banks[k].body.count; i++) { banks[k].body.setMatrixAt(i, z0); banks[k].lit.setMatrixAt(i, z0); banks[k].lit.setColorAt(i, WHITE); }
      S.add(banks[k].body, banks[k].lit);
    }
    const newDrone = (type, pose, o) => { const b = banks[type + ':' + pose], d = { b, i: b.n++, type, pose, pos: V(), prev: V(), vel: V(), alive: true, blink: 0, ...o }; drones.push(d); return d; };
    const zero = new T.Matrix4().makeScale(0, 0, 0), dm4 = new T.Matrix4(), lc = new T.Color();
    const writeDrone = (d, yaw, pitch, roll) => {
      if (!d.alive) { d.b.body.setMatrixAt(d.i, zero); d.b.lit.setMatrixAt(d.i, zero); return; }
      E.set(pitch, yaw, roll, 'YXZ'); Q.setFromEuler(E); S3.setScalar(DS); dm4.compose(d.pos, Q, S3);
      d.b.body.setMatrixAt(d.i, dm4); d.b.lit.setMatrixAt(d.i, dm4);
      const bl = d.blink > 0 && (Math.sin(d.blink * d.blink * 3) > 0);
      lc.set(bl ? '#ff1a0a' : '#ffd8b0'); if (bl) lc.multiplyScalar(1.6); d.b.lit.setColorAt(d.i, lc);
    };
    // drones still on Hammer's stage
    hallDrones.forEach(([x, z, ry], i) => newDrone(types[i % 4] === 'air' ? 'navy' : types[i % 4], 'hover', { fixed: [x, z, ry] }));

    // Iron Man's flight path: an orbit of the Unisphere that rises and dives through the Expo
    const L0 = V(ux, 0, uz);
    const imPath = (s, out) => {
      const al = 62 * Math.sin(s) - 18, ri = 74 * Math.cos(s) + 6 * Math.sin(3 * s);
      out.set(ux + f[0] * al + rv[0] * ri, 40 + 17 * Math.sin(2 * s + .6) + 8 * Math.sin(3 * s), uz + f[1] * al + rv[1] * ri); return out;
    };
    const wmPath = (s, out) => {
      const al = 24 * Math.sin(s) - 72, ri = 62 * Math.cos(s) + 10;
      out.set(ux + f[0] * al + rv[0] * ri, 42 + 8 * Math.sin(2 * s), uz + f[1] * al + rv[1] * ri); return out;
    };
    const IMW = TAU / 15, WMW = -TAU / 21;
    // chasers: Air Force drones (and a few others) on Iron Man's tail; each is brought down in turn and replaced
    const chasers = [];
    for (let k = 0; k < 10; k++) chasers.push(newDrone(k < 6 ? 'air' : types[k % 4] === 'air' ? 'army' : types[k % 4], 'fly', { role: 'chase', lag: .55 + k * .32, off: V((hash(k) - .5) * 14, (hash(k + 4) - .5) * 10, 0), P: 9 + (k % 5) * 1.3, ph: k * 2.3, killer: k % 2 ? 'im' : 'wm' }));
    // orbiters: wide circuits over the fairground
    for (let k = 0; k < 16; k++) newDrone(k < 8 ? 'air' : types[k % 4] === 'air' ? 'navy' : types[k % 4], 'fly', { role: 'orbit', r: 120 + hash(k) * 110, h: 50 + hash(k + 1) * 70, w: (k % 2 ? 1 : -1) * (.12 + hash(k + 2) * .1), ph: k * .9, P: 13 + hash(k + 3) * 9, off2: hash(k + 6) * 30 });
    // hoverers: low over the plaza firing, then self-destructing
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * TAU + .3, d = 60 + hash(k) * 120; const x = ux + Math.sin(a) * d, z = uz + Math.cos(a) * d;
      newDrone(types[k % 4], 'hover', { role: 'hover', hx: x, hz: z, hy: 6 + hash(k + 9) * 22, ph: k * 1.7, P: 11 + hash(k + 2) * 8 });
    }
    // display these with a label
    const droneTag = new T.Object3D(); S.add(droneTag); S.labelObj('Hammer drones', droneTag, 6);

    // ------------------------------------------------ heroes
    const HS = 4.6;
    const im = window.CH ? CH.figure(S, 'ironman-mk6', 0, 0, { pose: 'fly', scale: HS }) : null;
    const wm = window.CH ? CH.figure(S, 'warmachine', 0, 0, { pose: 'stand', scale: HS }) : null;
    const wh = window.CH ? CH.figure(S, 'whiplash', DOME[0] + 6, DOME[1] - 4, { pose: 'fight', scale: HS, ry: yawTo(DOME[0], DOME[1], ux, uz) }) : null;
    if (im) S.labelObj('Iron Man, Mark VI', im, 5);
    if (wm) S.labelObj('War Machine', wm, 9);
    if (wh) S.labelObj('Whiplash (Vanko)', wh, 9);
    const heroLight = new T.PointLight('#cfe6ff', 5, 60, 1.4), wmLight = new T.PointLight('#ffe2c0', 5, 60, 1.4); S.add(heroLight, wmLight);
    const camDir = V(-f[0], .55, -f[1]).normalize();
    const tmpA = V(), tmpB = V(), tmpC = V(), fwd = V(), up = V(0, 1, 0), wv = V();
    const orient = (obj, pos, prev, flyPose) => {
      fwd.copy(pos).sub(prev); const sp = fwd.length(); if (sp < 1e-4) return; fwd.divideScalar(sp);
      const yaw = Math.atan2(fwd.x, fwd.z), pitch = -Math.asin(clamp(fwd.y, -1, 1));
      obj.position.copy(pos); obj.userData.bank = (obj.userData.bank || 0) * .9 + .1 * clamp(((obj.userData.yaw0 ?? yaw) - yaw + PI * 3) % TAU - PI, -.2, .2) * 40;
      obj.userData.yaw0 = yaw;
      E.set(flyPose ? pitch : pitch * .25 + .18, yaw, flyPose ? obj.userData.bank : obj.userData.bank * .4, 'YXZ'); obj.quaternion.setFromEuler(E);
    };
    const thruster = (mkObj, dirX, dirY, dirZ, s) => {
      mkObj.getWorldPosition(tmpA);
      fxA.p(tmpA.x, tmpA.y, tmpA.z, 3.2 * s, 1, .95, .85, .95, 0);
      fxA.s(tmpA.x + dirX * 2.2 * s, tmpA.y + dirY * 2.2 * s, tmpA.z + dirZ * 2.2 * s, dirX * 4.4 * s, dirY * 4.4 * s, dirZ * 4.4 * s, 1.2 * s, .7, .85, 1, .8, 0);
      fxA.p(tmpA.x + dirX * 3 * s, tmpA.y + dirY * 3 * s, tmpA.z + dirZ * 3 * s, 6 * s, 1, .55, .25, .25, 0);
    };
    let wmTarget = null, imTarget = null;
    const imPos = V(), imPrev = V(), wmPos = V(), wmPrev = V();

    sims.push((t, dt) => {
      // ---- Iron Man
      imPath(t * IMW, imPos); imPath(t * IMW - .02, imPrev);
      if (im) {
        orient(im, imPos, imPrev, true);
        fwd.copy(imPos).sub(imPrev).normalize();
        im.userData.mk.feet.forEach(m => thruster(m, -fwd.x, -fwd.y, -fwd.z, 1));
        im.userData.mk.hands.forEach(m => { m.getWorldPosition(tmpA); fxA.p(tmpA.x, tmpA.y, tmpA.z, 3, .75, .9, 1, .9, 0); });
        im.userData.mk.chest.getWorldPosition(tmpA); fxA.p(tmpA.x, tmpA.y, tmpA.z, 4.5, .7, .92, 1, .9, 0);
        heroLight.position.copy(imPos).addScaledVector(camDir, 9);
        // trail
        for (let k = 1; k < 26; k++) { imPath(t * IMW - k * .012, tmpB); fxA.p(tmpB.x, tmpB.y, tmpB.z, 2.4 - k * .06, .75, .85, 1, .3 * (1 - k / 26), 0); }
      }
      // ---- War Machine (hovers upright, strafes with the shoulder gun)
      wmPath(t * WMW, wmPos); wmPath(t * WMW + .02, wmPrev);
      if (wm) {
        wm.position.copy(wmPos); wmLight.position.copy(wmPos).addScaledVector(camDir, 10).y += 5;
        wm.userData.mk.feet.forEach(m => thruster(m, 0, -1, 0, 1));
        wm.userData.mk.chest.getWorldPosition(tmpA); fxA.p(tmpA.x, tmpA.y, tmpA.z, 3.5, .8, .92, 1, .8, 0);
        // face the current target, else the direction of travel
        const tgt = wmTarget && wmTarget.alive ? wmTarget.pos : null;
        if (tgt) { const yaw = Math.atan2(tgt.x - wmPos.x, tgt.z - wmPos.z); wm.userData.yawS = wm.userData.yawS ?? yaw; let dy = ((yaw - wm.userData.yawS + PI * 3) % TAU) - PI; wm.userData.yawS += dy * Math.min(1, dt * 6); }
        else { const yaw = Math.atan2(wmPos.x - wmPrev.x, wmPos.z - wmPrev.z); wm.userData.yawS = wm.userData.yawS ?? yaw; let dy = ((yaw - wm.userData.yawS + PI * 3) % TAU) - PI; wm.userData.yawS += dy * Math.min(1, dt * 3); }
        E.set(.12, wm.userData.yawS, Math.sin(t * .8) * .06, 'YXZ'); wm.quaternion.setFromEuler(E);
        const firing = !!tgt;
        if (wm.userData.barrels) wm.userData.barrels.rotation.z += dt * (firing ? 40 : 2);
        if (firing && wm.userData.mk.muzzle) {
          wm.userData.mk.muzzle.getWorldPosition(tmpA);
          fxA.p(tmpA.x, tmpA.y, tmpA.z, 3 + 2 * hash(Math.floor(t * 40)), 1, .85, .45, .95, 0, hash(Math.floor(t * 40)));
          tmpC.copy(tgt).sub(tmpA); const dist = tmpC.length(); tmpC.divideScalar(dist);
          for (let k = 0; k < 9; k++) {
            const u = fract(t * 6 + k / 9), d = u * dist, jx = (hash(k + Math.floor(t * 6)) - .5) * .02 * d;
            fxA.s(tmpA.x + tmpC.x * d + jx, tmpA.y + tmpC.y * d, tmpA.z + tmpC.z * d - jx, tmpC.x * 7, tmpC.y * 7, tmpC.z * 7, .45, 1, .8, .35, .95, 0);
          }
          fxA.p(tgt.x + (hash(Math.floor(t * 30)) - .5) * 3, tgt.y + 1, tgt.z, 4, 1, .8, .4, .9 * hash(Math.floor(t * 23)), 0);
        }
      }
      // ---- Iron Man's repulsor shot at his assigned target
      if (im && imTarget && imTarget.alive) {
        im.userData.mk.hands[0].getWorldPosition(tmpA); tmpC.copy(imTarget.pos).sub(tmpA);
        const pulse = fract(t * 1.6) < .45;
        if (pulse) { fxA.s(tmpA.x + tmpC.x / 2, tmpA.y + tmpC.y / 2, tmpA.z + tmpC.z / 2, tmpC.x, tmpC.y, tmpC.z, 1.1, .7, .88, 1, .9, 0); fxA.p(imTarget.pos.x, imTarget.pos.y, imTarget.pos.z, 7, .8, .9, 1, .8, 0); }
      }

      // ---- drones
      wmTarget = null; imTarget = null; let wmBest = 1e9, imBest = 1e9, tagged = false;
      for (const d of drones) {
        d.prev.copy(d.pos);
        let yaw = 0, pitch = 0, roll = 0, cyc = 0, left = 1e9, alive = true;
        if (d.fixed) { d.pos.set(d.fixed[0], 3.5 + 1.25 * DS, d.fixed[1]); writeDrone(d, d.fixed[2], -.1, 0); continue; }
        if (d.P) { const q = (t + d.ph) / d.P; cyc = Math.floor(q); const ph = (q - cyc) * d.P; left = d.P - 2.6 - ph; alive = left > 0; }
        if (d.role === 'chase') {
          imPath((t - d.lag) * IMW, d.pos); imPath((t - d.lag) * IMW - .02, tmpB);
          fwd.copy(d.pos).sub(tmpB).normalize(); wv.crossVectors(fwd, up).normalize();
          d.pos.addScaledVector(wv, d.off.x + Math.sin(t * 1.3 + d.lag) * 3).addScaledVector(up, d.off.y + Math.cos(t * 1.1 + d.lag) * 2);
          yaw = Math.atan2(fwd.x, fwd.z); pitch = -Math.asin(clamp(fwd.y, -1, 1)) * .8; roll = Math.sin(t * 2 + d.lag) * .3;
          if (alive && left < 1.6) { if (d.killer === 'wm' && left < wmBest) { wmBest = left; wmTarget = d; } if (d.killer === 'im' && left < imBest) { imBest = left; imTarget = d; } }
          // drones fire at Iron Man
          if (alive && fract(t * .7 + d.lag) < .25) { tmpC.copy(imPos).sub(d.pos); const dist = tmpC.length(); tmpC.divideScalar(dist); for (let k = 0; k < 3; k++) { const u2 = fract(t * 5 + k / 3 + d.lag), dd = u2 * dist * .9; fxA.s(d.pos.x + tmpC.x * dd, d.pos.y + 2 + tmpC.y * dd, d.pos.z + tmpC.z * dd, tmpC.x * 5, tmpC.y * 5, tmpC.z * 5, .35, 1, .55, .25, .85, 0); } }
        } else if (d.role === 'orbit') {
          const a = t * d.w + d.ph, rr = d.r + Math.sin(t * .2 + d.ph) * 20;
          d.pos.set(ux + Math.sin(a) * rr, d.h + Math.sin(t * .5 + d.ph) * 10, uz + Math.cos(a) * rr);
          tmpB.set(ux + Math.sin(a - d.w * .1) * rr, d.pos.y, uz + Math.cos(a - d.w * .1) * rr); fwd.copy(d.pos).sub(tmpB).normalize();
          yaw = Math.atan2(fwd.x, fwd.z); roll = d.w > 0 ? -.45 : .45;
          if (!tagged && alive && d.i % 5 === 2) { droneTag.position.copy(d.pos); tagged = true; }
        } else {
          d.pos.set(d.hx + Math.sin(t * .3 + d.ph) * 6, d.hy + Math.sin(t * .9 + d.ph) * 1.5, d.hz + Math.cos(t * .25 + d.ph) * 6);
          yaw = Math.atan2(ux - d.pos.x, uz - d.pos.z) + Math.sin(t * .4 + d.ph) * 1.2;
          d.blink = alive && left < 2.2 ? 2.2 - left + .3 : 0;
          if (alive && left > 2.2 && fract(t * .45 + d.ph) < .3) {
            // gun arm tracers toward the plaza
            const gx = d.pos.x + Math.sin(yaw) * 3, gz = d.pos.z + Math.cos(yaw) * 3, gy = d.pos.y + .2;
            const tx = gx + Math.sin(yaw) * 40, tz = gz + Math.cos(yaw) * 40, ty = 0;
            for (let k = 0; k < 3; k++) { const u2 = fract(t * 4 + k / 3 + d.ph); fxA.s(gx + (tx - gx) * u2, gy + (ty - gy) * u2, gz + (tz - gz) * u2, (tx - gx) * .08, (ty - gy) * .08, (tz - gz) * .08, .35, 1, .6, .3, .9, 0); }
            fxA.p(tx + Math.sin(t * 13) * 2, .6, tz, 3.5, 1, .7, .3, .7, 0);
          }
        }
        if (d.alive && !alive && dt > 0) boom(t, d.pos.x, d.pos.y, d.pos.z, d.role === 'hover' ? 1.25 : 1);
        d.alive = alive;
        if (d.role !== 'hover') d.blink = 0;
        writeDrone(d, yaw, pitch, roll);
        if (alive) {
          // boot thrusters
          if (d.pose === 'hover') { fxA.p(d.pos.x, d.pos.y - 1.25 * DS, d.pos.z, 3.5, 1, .7, .4, .7, 0); fxA.s(d.pos.x, d.pos.y - 1.25 * DS - 2, d.pos.z, 0, -3, 0, 1.4, 1, .55, .25, .5, 0); }
          else { tmpB.copy(d.pos).sub(d.prev); const l = tmpB.length() || 1; tmpB.divideScalar(-l); fxA.p(d.pos.x + tmpB.x * 4, d.pos.y + tmpB.y * 4, d.pos.z + tmpB.z * 4, 3.4, 1, .65, .35, .8, 0); fxA.s(d.pos.x + tmpB.x * 6.5, d.pos.y + tmpB.y * 6.5, d.pos.z + tmpB.z * 6.5, tmpB.x * 5, tmpB.y * 5, tmpB.z * 5, 1.2, 1, .5, .2, .45, 0); }
        }
      }
      for (const k in banks) { banks[k].body.instanceMatrix.needsUpdate = banks[k].lit.instanceMatrix.needsUpdate = true; if (banks[k].lit.instanceColor) banks[k].lit.instanceColor.needsUpdate = true; }

      // ---- Whiplash's plasma whips in the garden
      if (wh) {
        wh.userData.mk.hands.forEach((m, hi) => {
          m.getWorldPosition(tmpA);
          for (let k = 0; k < 34; k++) {
            const u2 = k / 33, a = t * 3 + hi * 2.1;
            const x = tmpA.x + Math.sin(a + u2 * 3) * u2 * 16 * (hi ? 1 : -1), y = Math.max(.4, tmpA.y + Math.sin(u2 * PI) * 4 - u2 * tmpA.y * .9 + Math.sin(u2 * 9 + t * 7) * 1.2), z = tmpA.z + Math.cos(a * .8 + u2 * 2.5) * u2 * 14;
            fxA.p(x, y, z, 1.6 + (hash(k + Math.floor(t * 20)) * .8), .75, .9, 1, .85, 0);
            if (k % 4 === 0) fxA.p(x, y, z, 5, .4, .6, 1, .25, 0);
          }
        });
        wh.userData.mk.chest.getWorldPosition(tmpA); fxA.p(tmpA.x, tmpA.y, tmpA.z, 5, .7, .9, 1, .9, 0);
      }
    });

    // ---------------------------------------------------------------- fireworks overhead
    {
      const cols = [[1, .25, .2], [1, .8, .35], [1, 1, 1], [.4, .6, 1], [.4, 1, .5], [1, .45, .9]];
      const sites = [at(330, -120), at(360, 40), at(300, 170), at(420, -10), at(260, -250), at(250, 250)];
      const N = 7, per = 4.6;
      sims.push(t => {
        for (let k = 0; k < N; k++) {
          const q = t / per + k / N, cyc = Math.floor(q), a = (q - cyc) * per, sd = cyc * 31 + k * 7;
          const s = sites[(cyc + k) % sites.length], bx = s[0] + (hash(sd) - .5) * 80, bz = s[1] + (hash(sd + 1) - .5) * 80, by = 120 + hash(sd + 2) * 70;
          const col = cols[(sd >> 1) % cols.length], col2 = cols[(sd + 3) % cols.length];
          if (a < 1.3) { const y = by * Math.sin(a / 1.3 * PI / 2); fxA.s(bx, y, bz, 0, 6, 0, .6, 1, .75, .4, .8, 0); fxA.p(bx, y, bz, 2.5, 1, .85, .5, .9, 0); continue; }
          const b = a - 1.3; if (b > 3) continue;
          if (b < .15) fxA.p(bx, by, bz, 50, col[0], col[1], col[2], .6 * (1 - b / .15), 0);
          const n = 110, sp = 42 + hash(sd + 4) * 24, drag = 1.6, e = (1 - Math.exp(-drag * b)) / drag, fade = Math.pow(1 - b / 3, 1.3);
          for (let i = 0; i < n; i++) {
            const az = hash(i + sd) * TAU, cz = hash(i * 3 + sd) * 2 - 1, ss = Math.sqrt(1 - cz * cz), c = i % 3 ? col : col2;
            const vx = Math.cos(az) * ss * sp, vy = cz * sp, vz = Math.sin(az) * ss * sp;
            const x = bx + vx * e, y = by + vy * e - 4 * b * b, z = bz + vz * e, vel = Math.exp(-drag * b);
            const tw = .6 + .4 * Math.sin(t * 30 + i);
            fxA.s(x, y, z, vx * vel * .2, vy * vel * .2 - b * .8, vz * vel * .2, 2.2, c[0], c[1], c[2], fade * tw, 0);
            if (i % 4 === 0) fxA.p(x, y, z, 7, c[0], c[1], c[2], fade * .35, 0);
          }
        }
      });
    }

    // ---------------------------------------------------------------- haze over the battle
    {
      const pts = [];
      for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, d = 40 + hash(i + 1) * 220; pts.push([ux + Math.sin(a) * d, 12 + hash(i + 2) * 40, uz + Math.cos(a) * d]); }
      K.haze(S, pts, '#3a4766', 140, .16);
    }

    S.label('Unisphere', ux, US.cy + 24, uz);

    // ---------------------------------------------------------------- camera: from the north-east, across the fountains to the Unisphere and the pavilions
    // narrow screens step back and widen so the fliers stay in frame
    const narrow = window.innerWidth < 760, Rc = narrow ? 250 : 190, tgt = [ux + f[0] * 30, 30, uz + f[1] * 30];
    S.cam = cam([tgt[0] - f[0] * Rc, narrow ? 74 : 62, tgt[2] - f[1] * Rc], tgt, narrow ? 50 : 46);
  };
})();
