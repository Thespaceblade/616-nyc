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
  // True scale: Mark VI 1.98 m, War Machine (Mark I, the rebuilt Mark II) 2.05 m, Whiplash Mark II 2.1 m.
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
    const hands = root.rig ? root.rig.hands.slice() : groups.filter(c => c !== head && Math.abs(c.position.x) > .18 && c.position.y < .62).sort((a, b) => a.position.x - b.position.x).filter((c, i, l) => i === 0 || i === l.length - 1);
    return { g, trunk, legs, head, hands };
  }
  function marker(parent, x, y, z) { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; }
  const SM = {};
  function suitMats() {
    if (SM.gunmetal) return SM;
    // War Machine: mostly dark, near-black gunmetal; brushed aluminium face plate and biceps (CGW, May 2010).
    SM.gunmetal = std('#2f3237', .4, .6); SM.plate = std('#3b3f45', .38, .65); SM.alu = std('#a9aeb3', .34, .8);
    SM.ironGrey = std('#5d6166', .42, .75); SM.darkSteel = std('#202326', .45, .7);
    SM.mk6Red = std('#a3121c', .3, .62); SM.mk6Gold = std('#d39a3d', .28, .85); SM.silver = std('#9aa2aa', .3, .9);
    return SM;
  }
  function suit(baseFig, S, kind, x, z, o = {}) {
    const fly = o.pose === 'fly', blast = o.pose === 'blast', pose = fly ? 'stand' : blast ? 'fight' : o.pose || 'stand';
    const root = baseFig(S, 'ironman', x, z, { ...o, pose });
    if (blast && root.rig) {
      // repulsor stance: braced legs, left arm locked straight out with the palm flat to the target
      // (fingers up, palm forward), right fist drawn back by the hip
      const r = root.rig; r.trunk.rotation.y = -.32;
      r.arms[1].reach(.37, .54, .57, 1, -1, -.48); r.hands[1].rotation.set(-.1, .32, 0);   // straight ahead of the hips despite the twist
      r.arms[0].reach(-.3, .3, -.12); r.hands[0].rotation.set(.4, 0, 0);
      r.head.rotation.y = .3;
    }
    root.name = kind;
    const { g, trunk, legs, head, hands } = suitParts(root);
    const wm = kind === 'warmachine', whip = kind === 'whiplash', mk6 = kind === 'ironman-mk6', M_ = suitMats();
    const tri = [];
    root.traverse(m => {
      if (!m.isMesh) return; const h = hexOf(m.material), p = m.parent;
      if (Math.abs(m.position.x) < .01 && Math.abs(m.position.y - .45) < .01 && p === trunk && m.position.z > .17) tri.push(m);
      if (wm) {
        if (h === 'c21c28') m.material = M_.gunmetal;
        else if (h === 'e2aa48') m.material = p === head || (p === trunk && m.position.y > .3 && Math.abs(m.position.x) > .2) ? M_.alu : M_.plate;
      } else if (whip) {
        if (h === 'c21c28') m.material = M_.ironGrey; else if (h === 'e2aa48') m.material = M_.darkSteel;
      } else if (mk6) {
        // Mark VI: deeper candy red, more gold than the Mark III (CGW: "tweaked with more gold paint").
        if (h === 'c21c28') m.material = M_.mk6Red; else if (h === 'e2aa48') m.material = M_.mk6Gold;
      }
    });
    if (mk6) {
      // the chest reactor becomes the Mark VI's rounded triangle, point down
      tri.forEach(m => m.parent.remove(m));
      const sh = (r) => { const s = new T.Shape(); const pts = [[-1, .62], [1, .62], [0, -1]].map(([a, b]) => [a * r, b * r]); s.moveTo(...pts[0]); s.lineTo(...pts[1]); s.lineTo(...pts[2]); s.closePath(); return s; };
      const frame = new T.Mesh(new T.ExtrudeGeometry(sh(.085), { depth: .02, bevelSize: .012, bevelThickness: .01, bevelSegments: 2 }), M_.silver);
      frame.position.set(0, .45, .178); trunk.add(frame);
      const core = new T.Mesh(new T.ExtrudeGeometry(sh(.062), { depth: .01, bevelSize: .006, bevelThickness: .004, bevelSegments: 1 }), K.emis('#c9f6ff', 3.2));
      core.position.set(0, .45, .2); trunk.add(core);
      for (const s of sides) { const b = new T.Mesh(BOX, M_.silver); b.scale.set(.07, .025, .03); b.position.set(s * .07, .27, .135); trunk.add(b); }
    }
    if (whip) {
      // Whiplash Mark II: heavy, bulkier shell, a big reactor on the chest and armoured cables to the hands
      g.scale.x *= 1.18; g.scale.z *= 1.15;
      const rc = new T.Mesh(CYL(18), K.emis('#bfe9ff', 3)); rc.scale.set(.09, .03, .09); rc.rotation.x = PI / 2; rc.position.set(0, .45, .2); trunk.add(rc);
      const ring = new T.Mesh(new T.TorusGeometry(.1, .022, 6, 18), M_.darkSteel); ring.position.set(0, .45, .2); trunk.add(ring);
      const hood = new T.Mesh(SPH, M_.ironGrey); hood.scale.set(.2, .12, .16); hood.position.set(0, .62, -.05); trunk.add(hood);
    }
    let barrels = null;
    if (wm) {
      g.scale.x *= 1.12; g.scale.z *= 1.1; root.scale.multiplyScalar(1.03);
      // M134-style rotary gun on the right shoulder (figure's right is -x), missile pod on the left.
      const mount = new T.Group(); mount.position.set(-.21, .66, -.06); mount.scale.setScalar(1.6); trunk.add(mount);
      if (fly) mount.rotation.x = -PI / 2;   // in flight the gun swings up to fire along the line of travel
      const add = (geo, m, x, y, z, sx, sy, sz, rx = 0) => { const k = new T.Mesh(geo, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.rotation.x = rx; mount.add(k); return k; };
      add(BOX, M_.gunmetal, 0, .02, -.02, .12, .1, .26);
      add(BOX, M_.plate, 0, .085, -.06, .1, .05, .16);
      add(CYL(12), M_.darkSteel, 0, .07, .12, .05, .1, .05, PI / 2);
      barrels = new T.Group(); barrels.position.set(0, .07, .15); mount.add(barrels);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = new T.Mesh(CYL(6), M_.darkSteel); b.scale.set(.011, .38, .011); b.rotation.x = PI / 2; b.position.set(Math.cos(a) * .03, Math.sin(a) * .03, .19); barrels.add(b); }
      for (const zz of [.12, .36]) { const r = new T.Mesh(CYL(12), M_.gunmetal); r.scale.set(.046, .02, .046); r.rotation.x = PI / 2; r.position.z = zz; barrels.add(r); }
      const pod = new T.Group(); pod.position.set(.2, .66, -.06); trunk.add(pod); if (fly) pod.rotation.x = -PI / 2;
      const pb = new T.Mesh(BOX, M_.gunmetal); pb.scale.set(.13, .11, .24); pod.add(pb);
      for (let i = 0; i < 4; i++) { const t = new T.Mesh(CYL(8), std('#111316', .6, .3)); t.scale.set(.018, .01, .018); t.rotation.x = PI / 2; t.position.set((i % 2 - .5) * .055, ((i >> 1) - .5) * .05, .12); pod.add(t); }
      // forearm guns and the backpack
      hands.forEach(h => { const w = new T.Mesh(BOX, M_.darkSteel); w.scale.set(.035, .035, .2); w.position.set(0, -.07, -.02); h.add(w); });
      const bp = new T.Mesh(BOX, M_.plate); bp.scale.set(.3, .3, .12); bp.position.set(0, .42, -.2); trunk.add(bp);
    }
    // markers for thrusters, repulsors and the gun muzzle (world positions read each frame)
    const mk = {
      feet: legs.map((l, i) => marker(l, (i ? 1 : -1) * .145, -.9 + .002, .05)),
      hands: hands.map(h => marker(h, 0, 0, .075)),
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
  // A hero as a set of baked pose variants in one group; set(name) shows one of them.
  function hero(S, kind, scale, poses) {
    const g = new T.Group(); S.add(g);
    const Sg = { add: o => g.add(o), up() {}, label() {}, labelObj() {} }, vars = {};
    for (const p of poses) { const r = CH.figure(Sg, kind, 0, 0, { pose: p, scale }); r.visible = false; vars[p] = r; }
    let cur = null;
    return { g, vars, get cur() { return cur; }, set(p) { if (cur === vars[p]) return; if (cur) cur.visible = false; cur = vars[p]; cur.visible = true; } };
  }

  // ------------------------------------------------------------------ crowd: characters.js civilians, baked
  // Each civilian outfit is baked from CH.figure (same body, proportions and finish as the heroes) at six
  // phases of its run cycle, then thinned by vertex clustering for the far level of detail.
  function bakeFig(kind, x, z, o, t, remap = {}) {
    const ups = [], Sx = { add() {}, up(f) { ups.push(f); }, label() {}, labelObj() {} };
    const root = CH.figure(Sx, kind, x, z, o); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
    ups.forEach(f => f(t, 0)); root.updateMatrixWorld(true);
    const parts = [];
    root.traverse(m => { if (m.isMesh && m.visible && !m.isInstancedMesh) { const c = m.material.color ? m.material.color.clone() : WHITE.clone(); const rm = remap[c.getHexString()]; if (rm) c.set(rm); if (m.material.emissive && m.material.emissive.getHex() && m.material.emissiveIntensity > .5) c.lerp(m.material.emissive, .5); parts.push({ geo: m.geometry, m: m.matrixWorld.clone(), c }); } });
    return merge(parts);
  }
  // Vertex clustering: snap to a grid of `cell` metres, drop collapsed triangles, keep the original normals.
  function thin(geo, cell) {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, Cc = geo.attributes.color.array, n = P.length / 3;
    const key = new Map(), rep = [], idx = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.round(P[i * 3] / cell) + ',' + Math.round(P[i * 3 + 1] / cell) + ',' + Math.round(P[i * 3 + 2] / cell);
      let r = key.get(k); if (r === undefined) { r = rep.length; key.set(k, r); rep.push([0, 0, 0, 0]); }
      const q = rep[r]; q[0] += P[i * 3]; q[1] += P[i * 3 + 1]; q[2] += P[i * 3 + 2]; q[3]++; idx[i] = r;
    }
    const pos = [], nor = [], col = [], seen = new Set();
    for (let i = 0; i < n; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (a === b || b === c || a === c) continue;
      const tk = a < b ? (b < c ? a + ',' + b + ',' + c : a < c ? a + ',' + c + ',' + b : c + ',' + a + ',' + b) : (a < c ? b + ',' + a + ',' + c : b < c ? b + ',' + c + ',' + a : c + ',' + b + ',' + a);
      if (seen.has(tk)) continue; seen.add(tk);
      for (const j of [i, i + 1, i + 2]) { const q = rep[idx[j]]; pos.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); nor.push(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]); col.push(Cc[j * 3], Cc[j * 3 + 1], Cc[j * 3 + 2]); }
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    out.computeBoundingSphere(); return out;
  }

  // ------------------------------------------------------------------ Hammer drones (four service variants)
  // One shared base (ILM reported 70-80% common parts) with per-service hardware: Army, an anti-aircraft gun
  // on its back; Navy, surface-to-air rockets on the shoulders; Air Force, a jet pack for speed; Marines, the
  // only camouflage scheme, heavier arms. About 2.3 m tall; a single glowing eye slit and a chest light.
  // Hammer drones (Iron Man 2): Vanko's rebuild of Hammer's failed suits as unmanned soldiers, about 2.3 m.
  // Sleek armoured humanoids with a barrel chest and a lit chest unit, a rounded helmet with one glowing eye
  // slit, layered pauldrons, segmented abdomen, gauntlets with forearm guns, armoured boots. Four branches
  // share most parts (CGW): Army olive drab with the anti-aircraft gun on the back, Navy dark blue-grey with
  // shoulder missile pods, Air Force light grey built for speed (wings and a jet pack), Marines in camouflage
  // with heavier double plating.
  const DRONE_T = {
    army: { a: '#5c6243', b: '#3f4431', c: '#7a7f62' },
    navy: { a: '#45526a', b: '#2b3443', c: '#66748c' },
    air: { a: '#a3abb4', b: '#5e6670', c: '#c3c9cf' },
    marine: { a: '#6b6646', b: '#3d3b2c', c: '#8a8462', camo: ['#6d6747', '#47452f', '#827a59', '#34332a', '#5a5b3f'] },
  };
  const SPH8 = new T.SphereGeometry(1, 10, 7), CUT = 1.52;
  // rounded (bevelled) box, unit size, corner radius r; UVs per face so the panel texture outlines each plate
  const rbCache = new Map();
  function RBOX(r = .2, seg = 2) {
    const k = r + ':' + seg; if (rbCache.has(k)) return rbCache.get(k);
    const g = new T.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, h = .5 - r, v = V(), c = V();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); }
    g.computeVertexNormals(); rbCache.set(k, g); return g;
  }
  // lathe from a [radius, y] profile, 14 sides
  const lcache = new Map();
  function LATHE(key, prof, seg = 11) { if (!lcache.has(key)) { const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), seg); g.computeVertexNormals(); lcache.set(key, g); } return lcache.get(key); }
  const CHEST = LATHE('chest', [[0, -.5], [.62, -.5], [.8, -.32], [.97, -.05], [1, .14], [.9, .36], [.66, .5], [0, .52]]);
  const LIMB = LATHE('limb', [[0, -.5], [.72, -.5], [.95, -.38], [1, -.1], [.93, .25], [.78, .45], [0, .5]]);
  const HELM = LATHE('helm', [[0, -.48], [.78, -.46], [.97, -.2], [1, .05], [.9, .3], [.62, .47], [0, .52]], 16);
  const SHELL = new T.SphereGeometry(1, 10, 4, 0, TAU, 0, PI / 2);   // pauldron cap
  const TORUS = new T.TorusGeometry(1, .18, 6, 16);
  // ragged laser cut: a torn, jagged disc with bent-up shards; the rim is the hottest
  const RAGGED = (() => {
    const Rr = rng(77), n = 18, pos = [], col = [], rim = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, r = .72 + Rr() * .38; rim.push([Math.cos(a) * r, (Rr() - .5) * .9, Math.sin(a) * r]); }
    for (let i = 0; i < n; i++) { const A = rim[i], B = rim[(i + 1) % n]; pos.push(0, 0, 0, ...B, ...A); col.push(.55, .5, .45, 1, 1, 1, 1, 1, 1); }
    for (let i = 0; i < n; i += 3) { const A = rim[i], B = rim[(i + 1) % n], tip = [A[0] * 1.15 + B[0] * .1, 1.6 + Rr() * 1.4, A[2] * 1.15 + B[2] * .1]; pos.push(...A, ...B, ...tip, ...B, ...A, ...tip); col.push(1, 1, 1, 1, 1, 1, .8, .7, .6, 1, 1, 1, 1, 1, 1, .8, .7, .6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  })();
  // panel lines, rivets and grime, multiplied over the vertex colours; also used as a bump map
  const PANEL = (() => {
    const draw = (g, line, base) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256); const Rn = rng(5);
      for (let i = 0; i < 90; i++) { g.fillStyle = Rn() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.03)'; g.fillRect(Rn() * 256, Rn() * 256, 10 + Rn() * 40, 4 + Rn() * 12); }
      g.strokeStyle = line; g.lineWidth = 2.5; g.strokeRect(1.5, 1.5, 253, 253);
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 92); g.moveTo(0, 170); g.lineTo(256, 170); g.moveTo(64, 170); g.lineTo(64, 256); g.moveTo(192, 92); g.lineTo(256, 92); g.moveTo(0, 60); g.lineTo(60, 60); g.stroke();
      g.fillStyle = line; for (const [x, y] of [[10, 10], [246, 10], [10, 246], [246, 246], [118, 160], [138, 160]]) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); }
    };
    const map = tex(cv(256, 256, g => draw(g, 'rgba(20,20,22,.5)', '#ffffff'))), bump = tex(cv(256, 256, g => draw(g, '#3a3a3a', '#bdbdbd')), false);
    return { map, bump };
  })();
  function droneGeo(type, pose, part) {
    const t = DRONE_T[type], body = [], lit = [], R = rng(type.length * 13 + (pose === 'fly' ? 7 : 1));
    const W = type === 'marine' ? 1.1 : type === 'air' ? .95 : 1, H = type === 'marine' ? 1.1 : 1, joint = '#26282b', dark = '#1b1c1e';
    const pc = c => t.camo && c !== joint && c !== dark ? t.camo[(R() * t.camo.length) | 0] : c;
    let arm = false;
    const keep = y => !part || ((arm || y >= CUT) ? part === 'hi' : part === 'lo');
    const P = (geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => { if (keep(y)) body.push({ geo, m: M(x, y, z, rx, ry, rz, sx, sy, sz), c: new T.Color(pc(c)) }); };
    const B = (x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0, r = .22) => P(RBOX(r), x, y, z, sx, sy, sz, c, rx, ry, rz);
    const Lt = (geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => { if (keep(y)) lit.push({ geo, m: M(x, y, z, rx, ry, rz, sx, sy, sz), c: new T.Color(c) }); };
    const limb = (a, b, r, c, geo = LIMB) => { const A = V(...a), Bv = V(...b), d = Bv.clone().sub(A), L = d.length(); Q.setFromUnitVectors(V(0, 1, 0), d.normalize()); const mid = A.clone().add(Bv).multiplyScalar(.5); if (keep(mid.y)) body.push({ geo, m: new T.Matrix4().compose(mid, Q, V(r, L, r * .92)), c: new T.Color(pc(c)) }); return Q.clone(); };
    const along = (a, b, q, f, sx, sy, sz, c, r = .3, off = [0, 0, 0]) => { const A = V(...a), Bv = V(...b), m = A.clone().lerp(Bv, f).add(V(...off).applyQuaternion(q)); if (keep(m.y)) body.push({ geo: RBOX(r), m: new T.Matrix4().compose(m, q, V(sx, sy, sz)), c: new T.Color(pc(c)) }); };
    // pelvis and segmented abdomen
    B(0, 1.12, 0, .44 * W, .2, .32, t.a, 0, 0, 0, .3);
    B(0, 1.06, .15, .16, .2, .08, t.b, -.15, 0, 0, .3);
    for (const s of sides) B(s * .23 * W, 1.03, .02, .12, .22, .26, t.a, 0, 0, s * .12, .3);
    for (let k = 0; k < 3; k++) { P(CYL(14), 0, 1.25 + k * .085, 0, .2 * W - k * .005, .07, .15, joint); B(0, 1.25 + k * .085, .13, .26 * W, .07, .08, k % 2 ? t.a : t.c, 0, 0, 0, .35); }
    // barrel chest, pectoral plates, chest unit, collar, back unit
    P(CHEST, 0, 1.74, -.01, .42 * W, .52, .3, t.a);
    for (const s of sides) B(s * .17 * W, 1.8, .2, .26 * W, .25, .1, t.c, -.12, s * .25, s * .05, .4);
    B(0, 1.6, .22, .3 * W, .1, .08, t.b, .25, 0, 0, .4);
    P(TORUS, 0, 1.76, .3, .1, .1, .12, joint); P(CYL(16), 0, 1.76, .29, .085, .03, .085, dark, PI / 2);
    Lt(CYL(16), 0, 1.76, .31, .065, .02, .065, '#eaf6ff', PI / 2);
    P(TORUS, 0, 2.0, -.01, .2, .2, .7, joint, PI / 2);
    B(0, 1.72, -.3, .46 * W, .5, .2, t.b, .05, 0, 0, .3);
    for (const s of sides) Lt(CYL(8), s * .14, 1.5, -.4, .05, .02, .05, '#ffcf9a', PI / 2);
    // helmet: rounded dome, jaw guard, brow, one glowing eye slit
    P(CYL(10), 0, 2.08, 0, .085, .12, .085, joint);
    P(HELM, 0, 2.24, -.01, .16, .2, .175, t.a);
    B(0, 2.15, .08, .2, .1, .14, t.b, .2, 0, 0, .4);
    B(0, 2.28, .1, .25, .055, .1, t.c, -.25, 0, 0, .45);
    B(0, 2.235, .15, .21, .045, .05, dark, 0, 0, 0, .45);
    Lt(RBOX(.45), 0, 2.235, .172, .17, .022, .02, '#ff3a1e');
    for (const s of sides) P(CYL(10), s * .16, 2.22, 0, .04, .05, .04, t.b, 0, 0, PI / 2);
    for (const s of sides) {
      const sh = [s * .46 * W, 1.9, 0], el = pose === 'hover' ? [s * .55 * W, 1.48, .06] : [s * .57 * W, 1.46, -.02];
      const wr = pose === 'hover' ? [s * .48 * W, 1.43, .5] : [s * .58 * W, 1.06, .06];
      arm = true;
      // layered pauldron: two caps and a trim plate
      P(SPH8, ...sh, .17 * W, .16, .17, joint);
      P(SHELL, s * .49 * W, 1.97, 0, .22 * W * H, .17, .23 * H, t.a, 0, 0, s * .45);
      P(SHELL, s * .54 * W, 1.89, 0, .2 * W * H, .13, .21 * H, t.c, 0, 0, s * .8);
      // upper arm, elbow, gauntlet
      const qu = limb(sh, el, .11, t.b); along(sh, el, qu, .55, .16, .2, .17, t.a, .35);
      P(SPH8, ...el, .1, .1, .1, joint);
      const qf = limb(el, wr, .1, joint); along(el, wr, qf, .5, .2 * H, .38, .2 * H, t.a, .3); along(el, wr, qf, .5, .21 * H, .1, .21 * H, t.c, .35, [0, -.08, 0]);
      B(wr[0], wr[1] + (pose === 'hover' ? 0 : -.08), wr[2] + (pose === 'hover' ? .08 : 0), .13, .15, .15, joint, 0, 0, 0, .35);
      // forearm gun: a short rotary cluster on the outside of the gauntlet
      const gx = (el[0] + wr[0]) / 2 + s * .11, gy = (el[1] + wr[1]) / 2, gz = (el[2] + wr[2]) / 2;
      if (pose === 'hover') { P(CYL(10), gx, gy - .05, gz + .05, .06, .44, .06, dark, PI / 2); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; P(CYL(6), gx + Math.cos(a) * .03, gy - .05 + Math.sin(a) * .03, gz + .3, .014, .2, .014, dark, PI / 2); } Lt(SPH8, gx, gy - .05, gz + .41, .03, .03, .03, '#ffb060'); }
      else { P(CYL(10), gx, gy, gz, .06, .38, .06, dark, .05); }
      arm = false;
      // legs: thigh with plate, knee cap, greave, boot
      const hip = [s * .15 * W, 1.06, 0], kn = [s * .17 * W, .6, .05], an = [s * .17 * W, .15, 0];
      const qt = limb(hip, kn, .14 * W, t.b); along(hip, kn, qt, .5, .22 * W, .36, .14, t.a, .35, [0, 0, .07]);
      P(SPH8, ...kn, .12, .12, .12, joint); B(kn[0], kn[1] + .02, kn[2] + .11, .16, .18, .08, t.c, -.1, 0, 0, .4);
      const qs = limb(kn, an, .12 * W, joint); along(kn, an, qs, .45, .2 * W, .4, .22, t.a, .32, [0, 0, .03]);
      B(an[0], .1, .06, .2 * W, .18, .38, t.b, 0, 0, 0, .3); B(an[0], .19, .14, .17 * W, .07, .2, t.a, -.2, 0, 0, .4);
      Lt(CYL(8), an[0], -.005, .03, .07, .02, .07, '#ffffff');
      if (type === 'navy') {   // shoulder missile pods, four tubes each
        B(s * .5 * W, 2.2, -.06, .26, .26, .44, t.b, 0, 0, 0, .25);
        for (let i = 0; i < 4; i++) { P(CYL(8), s * .5 * W + ((i % 2) - .5) * .11, 2.2 + ((i >> 1) - .5) * .11, .17, .04, .03, .04, '#121315', PI / 2); Lt(CYL(8), s * .5 * W + ((i % 2) - .5) * .11, 2.2 + ((i >> 1) - .5) * .11, .18, .025, .01, .025, '#ff9a5a', PI / 2); }
      }
      if (type === 'air') {    // swept wings off the back unit and twin jets
        limb([s * .14, 1.9, -.44], [s * .14, 1.42, -.44], .1, joint);
        Lt(CYL(8), s * .14, 1.4, -.44, .075, .02, .075, '#ffffff');
        B(s * .52, 1.9, -.44, .86, .04, .3, t.c, 0, s * .4, s * .14, .45); B(s * .9, 1.96, -.6, .2, .035, .14, t.b, 0, s * .4, s * .14, .45);
      }
      if (type === 'marine') { B(s * .27, 1.72, .22, .2, .3, .1, t.b, 0, s * .2, 0, .35); B(s * .3 * W, 1.12, .05, .12, .2, .3, t.b, 0, 0, s * .2, .3); }
    }
    if (type === 'army') {   // anti-aircraft gun on the back, twin barrels over the right shoulder
      B(-.18, 2.1, -.36, .32, .26, .38, t.b, 0, 0, 0, .25);
      for (const dx of [-.11, -.25]) { P(CYL(8), dx, 2.32, -.08, .035, 1.0, .035, dark, PI / 2 - .55); P(CYL(8), dx, 2.6, .34, .045, .1, .045, dark, PI / 2 - .55); }
      limb([.04, 1.97, -.42], [.36, 1.97, -.42], .13, t.b);
    }
    const fix = pose === 'fly' ? M(0, 0, 0, 1.38, 0, 0).multiply(M(0, -1.25, 0)) : M(0, 0, 0, .06, 0, 0).multiply(M(0, -1.25, 0));
    for (const p of body) p.m.premultiply(fix);
    for (const p of lit) p.m.premultiply(fix);
    return { body: merge(body), lit: lit.length ? merge(lit) : null };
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
    sims.push((T, t) => {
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
  const FMD_UNI = (d => d ? [d.unisphere[0] / 10, d.unisphere[1] / 10] : [0, 0])((K.districtData || {}).flushing);
  // One 72-second loop of the attack, every motion a pure function of the loop clock T (so ?beat=<s> pins it):
  //   0-9    Iron Man streaks over the Expo with Air Force drones and the hijacked War Machine on his tail
  //   9-14   an Army drone corners a boy in a toy Iron Man mask; Iron Man drops in behind him and blasts it
  //   14-26  the chase: a tight lap round the Unisphere over the fountains, drones and War Machine firing
  //   26-44  into the glass-roofed Japanese garden; back to back, Iron Man and War Machine are surrounded
  //   44-46  "Duck": the one-shot wrist lasers spin and slice the ring of drones in half
  //   47-58  Whiplash drops in; the whips; crossed repulsors and the blast
  //   58-66  the drones' chest lights blink red and they self-destruct across the Expo; Iron Man lifts out
  const PER = 72;
  SC.expo.build = async function (S, D) {
    // The site is the city's own: Flushing Meadows as surveyed (districts/flushing.js). The Expo stands round its Unisphere.
    const FMD = K.districts.get('flushing'), u = K.ll(D, ...(FMD ? FMD.toLL(FMD_UNI[0], FMD_UNI[1]) : [40.7464, -73.8451])), ux = u[0], uz = u[1];
    const near = (x, z, r) => (x - ux) ** 2 + (z - uz) ** 2 < r * r;
    await SC._h.pause();
    // ILM rebuilt the fairground digitally: drop the real park buildings inside the Expo and anything built after 2010.
    // street trees more than a mile off are lost in the night: leave them out
    if (D.tr) { const tr = []; for (let i = 0; i < D.tr.length; i += 4) if (near(D.tr[i], D.tr[i + 1], 1600)) tr.push(D.tr[i], D.tr[i + 1], D.tr[i + 2], D.tr[i + 3]); D.tr = tr; }
    await SC._h.baseA(S, D, 'night', { land: { park: '#1b2719' }, shadow: 260, at: [ux, 0, uz + 30], filter: (x, z, h, y) => !near(x, z, 330) && !(y > 2010) });
    await SC._h.pause();
    // The scene brings its own Unisphere (lit for the show), fountains, crowd and lamps; ILM's fairground covers the museum's ground.
    const FM = K.districts.use(S, D, 'flushing', { without: ['crowd', 'unisphere', 'fountain', 'museum', 'train'], clear: [[ux, uz, 300]] }), GY = FM.ctx.groundY;
    const R = rng(2010);
    const pinQ = new URLSearchParams(location.search).get('beat'), PIN = pinQ == null || pinQ === '' ? null : +pinQ;
    const clock = t => PIN != null ? PIN : ((t % PER) + PER) % PER;
    const sm = smooth, win = (T, a, b) => T >= a && T < b;

    await SC._h.pause();
    // frame: the home camera looks south-west across the Unisphere from the north-east
    const a0 = 2.36, f = [-Math.sin(a0), -Math.cos(a0)], rv = [-f[1], f[0]];
    const at = (al, ri) => [ux + f[0] * al + rv[0] * ri, uz + f[1] * al + rv[1] * ri];
    const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
    const PO = (az, r, y = 0) => V(ux + Math.sin(az) * r, y, uz + Math.cos(az) * r);   // polar about the Unisphere

    const sims = [], camPos = V(ux, 60, uz + 200), vis = p => Math.max(1, Math.sqrt(p.distanceToSquared(camPos)) / 40);
    const fxS = FX(S, 1600, false, 5), fxA = FX(S, 9000, true, 6);
    S.up((t, dt) => { const T = clock(t); fxS.begin(); fxA.begin(); for (const s of sims) s(T, t, dt); fxS.end(); fxA.end(); });

    await SC._h.pause();
    // shared materials
    const white = mat({ roughness: .45, metalness: .1 }), conc = mat({ roughness: .85 }), metal = mat({ roughness: .32, metalness: .85 });
    const dark = mat({ roughness: .6, metalness: .3 }), neon = neonMat();
    const glass = mat({ roughness: .05, metalness: .1, transparent: true, opacity: .28, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6 }, { noCast: 1, order: 2 });
    const kit = new Kit();
    const glows = [];
    const glowAt = (x, y, z, s, col, a = .8) => { const c = new T.Color(col); glows.push([x, y, z, s, c.r, c.g, c.b, a]); };
    sims.push((T, t) => { for (const g of glows) fxA.p(g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7] * (.92 + .08 * Math.sin(t * 3 + g[0]))); });

    await SC._h.pause();
    // key places
    const AV = [...Array(8)].map((_, k) => .07 + k * PI / 4);
    const HALL = at(78, 100), MAIN = at(215, 40), DOME = at(4, -106), HALL_FACE = at(-70, 20);
    const NYS = (p => [p[0], p[2]])(FM.at(FM.anchors.tent.c)), GR = 300;
    const toU = V(ux - DOME[0], 0, uz - DOME[1]).normalize(), side = V(-toU.z, 0, toU.x);
    const GC = V(DOME[0] + toU.x * 8, 0, DOME[1] + toU.z * 8);                    // the court where they make their stand
    const POND = [DOME[0] - toU.x * 13, DOME[1] - toU.z * 13];
    // the boy, his drone, Iron Man (the still turns the three round, so Iron Man and the boy face the plaza and the Unisphere stands behind them)
    const KAZ = 2.61, KID = K.still ? PO(KAZ + .012, 81.5) : PO(KAZ, 77), KD = K.still ? PO(KAZ + .022, 83.8) : PO(KAZ, 71.2), IMK = K.still ? PO(KAZ - .01, 79.3) : PO(KAZ, 80.4);
    const KCAM = PO(KAZ + .042, 88.5, 1.55), KAIM = PO(KAZ - .006, 75.5, 1.3);

    await SC._h.pause();
    // ---------------------------------------------------------------- grounds
    {
      const N = 2048, px = (x, z) => [((x - ux) / GR + 1) / 2 * N, ((z - uz) / GR + 1) / 2 * N], sc = N / (2 * GR);
      const em = cv(1024, 1024, g => {
        g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.scale(.5, .5);
        const pool = (x, z, r, col) => { const [a, b] = px(x, z), q = g.createRadialGradient(a, b, 0, a, b, r * sc); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(a - r * sc, b - r * sc, 2 * r * sc, 2 * r * sc); };
        g.globalCompositeOperation = 'lighter';
        pool(ux, uz, 100, 'rgba(90,130,190,.35)');
        for (const a of AV) for (let d = 60; d < 290; d += 18) for (const s of sides) { const x = ux + Math.sin(a) * d + Math.cos(a) * s * 11, z = uz + Math.cos(a) * d - Math.sin(a) * s * 11; pool(x, z, 7, 'rgba(255,200,140,.28)'); }
        for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; pool(ux + Math.sin(a) * 64, uz + Math.cos(a) * 64, 14, 'rgba(230,235,255,.25)'); }
        pool(HALL[0], HALL[1], 55, 'rgba(70,110,230,.3)'); pool(MAIN[0], MAIN[1], 75, 'rgba(170,200,255,.22)'); pool(NYS[0], NYS[1], 70, 'rgba(110,140,255,.2)');
      });
      // the Expo's light on the real ground: pools under the masts and pavilions, laid over the park's own paving and lawns
      const ground = new T.Mesh(new T.CircleGeometry(GR, 64), new T.MeshBasicMaterial({ map: tex(em), transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      ground.rotation.x = -PI / 2; ground.position.set(ux, GY + .12, uz); ground.renderOrder = 1; S.add(ground);
      // close-up paving on the plaza: 1 x 2 m granite slabs in running bond
      const pv = tex(cv(256, 256, g => {
        const Rn = rng(12); g.fillStyle = '#2a2826'; g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const v = 92 + Rn() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 7})`; g.fillRect(c * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60); for (let k = 0; k < 40; k++) { g.fillStyle = Rn() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(c * 128 + (r % 2) * 64 + Rn() * 124, r * 64 + Rn() * 60, 3, 3); } }
      }), true);
      pv.wrapS = pv.wrapT = T.RepeatWrapping; pv.repeat.set(93 * 2 / 4, 93 * 2 / 4);
      const plz = new T.Mesh(new T.RingGeometry(47.8, 93, 160, 1), new T.MeshStandardMaterial({ map: pv, roughness: .82, transparent: true, opacity: .62, depthWrite: false }));
      plz.rotation.x = -PI / 2; plz.position.set(ux, GY + .09, uz); plz.receiveShadow = true; plz.renderOrder = 1; S.add(plz);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- Unisphere, pool, fountains
    const US = unisphere(S, ux, uz);
    {
      kit.add(new T.TorusGeometry(46, .12, 4, 120), neon, M(ux, .3, uz, PI / 2), '#6fbcff');
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = ux + Math.cos(a) * 14, z = uz + Math.sin(a) * 14; kit.cyl(neon, x, .32, z, .45, .1, '#d6ecff', { seg: 8 }); glowAt(x, 1, z, 5, '#cfe6ff', .4); }
      for (let i = 0; i < 2; i++) {
        const a = a0 + (i ? -1.1 : 1.1), sp = new T.SpotLight('#dfe9ff', 5, 140, .55, .7, 1.2);
        sp.position.set(ux + Math.sin(a) * 34, 1.5, uz + Math.cos(a) * 34); sp.target.position.set(ux, US.cy, uz); S.add(sp, sp.target);
      }
      fountains(S, ux, uz, sims, fxA);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- light masts with Stark Expo banners, lamp posts, kiosks, barriers
    const banner = K.sign('STARK EXPO', { w: 128, h: 1024, vertical: true, col: '#ffffff', bg: '#b3121c', size: 104 });
    const people = [];
    {
      const n = 12, bm = new T.MeshStandardMaterial({ map: banner, emissiveMap: banner, emissive: '#ffffff', emissiveIntensity: .7, roughness: .6 });
      const bi = new T.InstancedMesh(new T.PlaneGeometry(2.4, 15), bm, n * 4);
      for (let i = 0; i < n; i++) {
        const a = (i + .5) / n * TAU, x = ux + Math.sin(a) * 64, z = uz + Math.cos(a) * 64;
        kit.cyl(white, x, 14, z, .55, 28, '#e9ecef', { seg: 10, top: .55 });
        kit.cyl(white, x, .6, z, 1.2, 1.2, '#cfd3d6', { seg: 10 });
        for (const h of [9, 18, 26.5]) kit.cyl(neon, x, h, z, .62, .35, i % 2 ? '#ff4038' : '#ffffff', { seg: 10 });
        kit.ball(neon, x, 28.6, z, .7, .7, .7, '#ffffff'); glowAt(x, 28.6, z, 8, '#ffe6c8', .8);
        for (const s of sides) for (const b of [0, 1]) bi.setMatrixAt(i * 4 + (s > 0 ? 2 : 0) + b, M(x + Math.cos(a) * s * 1.6 + Math.sin(a) * (b - .5) * .02, 15, z - Math.sin(a) * s * 1.6 + Math.cos(a) * (b - .5) * .02, 0, a + b * PI, 0));
      }
      S.add(bi);
      // lamp posts along every avenue (6 m, twin globes)
      const lp = [];
      for (const a of AV) for (let d = 60; d < 290; d += 18) for (const s of sides) { const x = ux + Math.sin(a) * d + Math.cos(a) * s * 11, z = uz + Math.cos(a) * d - Math.sin(a) * s * 11; if (Math.hypot(x - DOME[0], z - DOME[1]) > 33) lp.push([x, z]); }
      const pole = new T.CylinderGeometry(.07, .11, 5.6, 6); pole.translate(0, 2.8, 0);
      const head = new T.SphereGeometry(.28, 10, 6); head.translate(0, 5.8, 0);
      const ip = new T.InstancedMesh(pole, std('#2c3036', .5, .6), lp.length), ih = new T.InstancedMesh(head, new T.MeshBasicMaterial({ color: '#ffe0b8', toneMapped: false }), lp.length);
      lp.forEach(([x, z], i) => { const m = M(x, 0, z); ip.setMatrixAt(i, m); ih.setMatrixAt(i, m); glowAt(x, 5.8, z, 3, '#ffcf9a', .5); });
      ip.castShadow = true; S.add(ip, ih);
      // exhibitor kiosks along the avenues: 4 m booths with lit fascias (some knocked over and burning)
      const tents = [];
      for (const a of AV) for (let d = 100; d < 230; d += 26) for (const s of sides) if (R() < .7 && Math.hypot(ux + Math.sin(a) * d + Math.cos(a) * s * 19 - DOME[0], uz + Math.cos(a) * d - Math.sin(a) * s * 19 - DOME[1]) > 36) tents.push([ux + Math.sin(a) * d + Math.cos(a) * s * 19, uz + Math.cos(a) * d - Math.sin(a) * s * 19, a]);
      const tg = new T.ConeGeometry(2.6, 1.6, 6); tg.translate(0, 3.6, 0); const tb = new T.CylinderGeometry(2.3, 2.3, 2.8, 6); tb.translate(0, 1.4, 0);
      const it = new T.InstancedMesh(tg, std('#f2efe8', .6), tents.length), ib = new T.InstancedMesh(tb, std('#ffffff', .5), tents.length);
      const tc = ['#2a6fd6', '#d22d2d', '#e0a92a', '#22a37a', '#7a4cc9'];
      tents.forEach(([x, z, a], i) => { const m = M(x, 0, z, 0, a, 0); it.setMatrixAt(i, m); ib.setMatrixAt(i, m); ib.setColorAt(i, new T.Color(tc[i % tc.length])); glowAt(x, 2.6, z, 5, tc[i % tc.length], .3); });
      it.castShadow = ib.castShadow = true; it.receiveShadow = true; S.add(it, ib);
      // crowd barriers (1.1 m steel bike racks) round the pool, some knocked flat
      const bg = new T.BoxGeometry(2.4, 1.1, .06); bg.translate(0, .55, 0);
      const nb = 90, br = new T.InstancedMesh(bg, std('#9aa0a6', .4, .7), nb);
      for (let i = 0; i < nb; i++) { const a = i / nb * TAU, x = ux + Math.sin(a) * 50, z = uz + Math.cos(a) * 50, down = hash(i) < .22; br.setMatrixAt(i, down ? M(x + Math.sin(a) * .7, .03, z + Math.cos(a) * .7, PI / 2 - .05, a + PI / 2 + hash(i + 3) * .6, 0, 1, 1, 1) : M(x, 0, z, 0, a + PI / 2 + (hash(i + 5) - .5) * .25, 0)); }
      br.castShadow = true; S.add(br);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- Expo pavilions (the 1964 fair updated: saucers, shells, cones, light boxes, arches)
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
    const beams = [], fires = [];
    pav.forEach(([x, z, az], i) => {
      const ac = accents[i % accents.length], ry = az + PI, type = i % 5;
      kit.push(x, 0, z, ry);
      if (type === 0) { // saucer on four raked legs
        for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; kit.rod(white, V(Math.cos(a) * 9, 0, Math.sin(a) * 9), V(Math.cos(a) * 5, 13, Math.sin(a) * 5), .5, '#e8ebee'); }
        kit.cyl(white, 0, 14, 0, 15, 2.4, '#eef0f2', { seg: 40, top: .8 });
        kit.cyl(white, 0, 16, 0, 6, 1.8, '#dfe3e6', { seg: 30, top: .5 });
        kit.add(new T.TorusGeometry(14.6, .3, 4, 64), neon, M(0, 13.2, 0, PI / 2), ac);
        kit.cyl(glass, 0, 5, 0, 7, 10, '#9fd2ff', { seg: 24 });
        glowAt(x, 13, z, 26, ac, .2);
      } else if (type === 1) { // vaulted shell
        for (let k = 0; k < 3; k++) kit.add(new T.TorusGeometry(13 - k * 3, 1.2, 8, 40, PI), white, M(0, 0, (k - 1) * 9, 0, 0, 0, 1, 1.15 - k * .1, 1), '#f1f2f3');
        kit.box(glass, 0, 6, -12, 24, 12, .3, '#a8d8ff');
        kit.add(new T.TorusGeometry(12.2, .25, 4, 40, PI), neon, M(0, 0, 9.8, 0, 0, 0, 1, 1.15, 1), ac);
        glowAt(x, 8, z, 24, ac, .2);
      } else if (type === 2) { // leaning cone tower with spiral light
        kit.cyl(white, 0, 13, 0, 7, 26, '#e6e9ec', { seg: 24, top: .15, rz: .08 });
        for (let k = 0; k < 7; k++) kit.cyl(neon, Math.sin(.08) * -(3 + k * 3.2), 3 + k * 3.2, 0, 6.6 - k * .82, .3, ac, { seg: 24, rz: .08 });
        kit.cyl(dark, 0, 2.5, 0, 12, 5, '#262a30', { seg: 24 });
        glowAt(x, 22, z, 20, ac, .25);
      } else if (type === 3) { // glass box with LED fins
        kit.box(glass, 0, 9, 0, 30, 18, 16, '#86b8e0');
        kit.box(dark, 0, 18.4, 0, 31, .8, 17, '#2c3138');
        for (let k = -7; k <= 7; k++) kit.box(neon, k * 2, 9, 8.2, .25, 17, .25, ac);
        kit.box(dark, 0, .5, 0, 31, 1, 17, '#2c3138');
        glowAt(x, 9, z, 28, ac, .18);
      } else { // ribbon arches
        for (let k = 0; k < 5; k++) kit.add(new T.TorusGeometry(10 + k * .6, .7, 6, 40, PI), white, M(0, 0, (k - 2) * 5, 0, k * .12, 0, 1, 1.5, 1), '#eceef0');
        kit.add(new T.TorusGeometry(10.6, .22, 4, 40, PI), neon, M(0, 0, -10.4, 0, 0, 0, 1, 1.5, 1), ac);
        kit.box(white, 0, 3, 14, 22, 6, 8, '#d9dde0');
        glowAt(x, 10, z, 22, ac, .2);
      }
      kit.pop();
      if (i % 3 === 0) beams.push([x, type === 2 ? 27 : 18, z, i]);
      if (i % 4 === 1) fires.push([x + Math.cos(az) * 6, type === 0 ? 14 : 2, z - Math.sin(az) * 6, 1 + (i % 3) * .3]);
    });

    await SC._h.pause();
    // ---------------------------------------------------------------- Stark Expo main pavilion
    {
      const [x, z] = MAIN, ry = yawTo(x, z, ux, uz);
      kit.push(x, 0, z, ry);
      kit.cyl(glass, 0, 12, 0, 46, 24, '#7fb4dc', { seg: 64, sz: .72 });
      for (let h = 3; h < 24; h += 4.2) kit.add(new T.TorusGeometry(46.3, .22, 4, 96), neon, M(0, h, 0, PI / 2, 0, 0, 1, .72, 1), '#e8f4ff');
      for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; kit.box(white, Math.sin(a) * 46.6, 12, Math.cos(a) * 46.6 * .72, .9, 24, .9, '#e4e7ea', a); }
      kit.add(new T.SphereGeometry(52, 64, 12, 0, TAU, 0, PI / 2), white, M(0, 23, 0, 0, 0, 0, 1, .2, .76), '#f3f4f5');
      kit.add(new T.TorusGeometry(52, .5, 4, 96), neon, M(0, 23.3, 0, PI / 2, 0, 0, 1, .76, 1), '#ff4a3a');
      kit.add(new T.CylinderGeometry(30, 30, 1.2, 40, 1, false, -PI / 2.4, PI / 1.2), white, M(0, 12, 26, 0, 0, 0, 1, 1, .7), '#f0f1f2');
      kit.box(dark, 0, 4, 34, 40, 8, 1, '#1d2025');
      kit.cyl(white, -30, 34, 18, 2.2, 68, '#eef0f2', { seg: 12, top: .45 });
      kit.cyl(neon, -30, 69, 18, .9, 2, '#ff3b2f', { seg: 10 });
      kit.pop();
      const fx = (lx, ly, lz) => [x + Math.sin(ry) * lz + Math.cos(ry) * lx, ly, z + Math.cos(ry) * lz - Math.sin(ry) * lx];
      const sp = fx(-30, 69, 18); glowAt(sp[0], sp[1], sp[2], 12, '#ff4a3a', 1);
      const st = K.sign('STARK EXPO', { w: 1024, h: 160, col: '#ffffff', size: 128 });
      let p = fx(0, 30, 31); K.panel(S, st, 48, 7.5, p[0], p[1], p[2], ry, 2.2);
      const sc = K.sign('', { w: 1024, h: 512, draw: (g, w, h) => {
        const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#0d1d33'); q.addColorStop(1, '#03070f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) g.strokeRect(40 + i * 54, 40, 40, h - 80);
        g.fillStyle = '#ffffff'; g.font = '700 120px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STARK', w / 2, h * .42);
        g.font = '500 54px Roboto, sans-serif'; g.fillStyle = '#9fd6ff'; g.fillText('INDUSTRIES', w / 2, h * .68);
      } });
      p = fx(0, 16, 35.2); K.panel(S, sc, 30, 15, p[0], p[1], p[2], ry, 1.4);
      const vs = K.sign('STARK', { w: 128, h: 768, vertical: true, col: '#ffffff', size: 120 });
      p = fx(-30, 48, 20.4); K.panel(S, vs, 3, 26, p[0], p[1], p[2], ry, 2);
      glowAt(...fx(0, 16, 40), 36, '#6fb8ff', .2);
      S.label('Stark Expo main pavilion', ...fx(0, 38, 20));
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- Hammer Industries presentation hall (roof torn open where Iron Man broke out)
    let stagePads = [], hallFx;
    {
      const [x, z] = HALL, ry = yawTo(x, z, HALL_FACE[0], HALL_FACE[1]), w = 66, d = 44, h = 21;
      const fx = (lx, ly, lz) => [x + Math.sin(ry) * lz + Math.cos(ry) * lx, ly, z + Math.cos(ry) * lz - Math.sin(ry) * lx];
      hallFx = { fx, ry, w, d };
      kit.push(x, 0, z, ry);
      kit.box(conc, 0, .6, 0, w, 1.2, d, '#4a4d52');
      kit.box(dark, 0, h / 2, -d / 2, w, h, 1.2, '#1b1e24');
      for (const s of sides) { kit.box(dark, s * w / 2, h / 2, 0, 1.2, h, d, '#22262d'); for (let k = -3; k <= 3; k++) kit.box(neon, s * (w / 2 + .7), h / 2, k * 6, .2, h - 4, .3, '#3d7bff'); }
      kit.box(dark, -w / 4 - 6, h + .5, 0, w / 2 - 12, 1.2, d, '#262a31');
      kit.box(dark, w / 4 + 10, h + .5, 0, w / 2 - 20, 1.2, d, '#262a31');
      kit.box(dark, 4, h + .5, -d / 2 + 6, 16, 1.2, 12, '#262a31');
      kit.box(dark, 2, h - 3, 10, 14, 1, 11, '#2b2f36', .3, .5, .3);
      kit.box(dark, 9, 4, 6, 9, .8, 7, '#2b2f36', -.5, .2, .9);
      for (let k = 0; k < 9; k++) kit.box(metal, 4 + (k - 4) * 1.9, h - 1.5, -4 + (k % 3) * 6, .3, .3, 9, '#7f858c', k * .4, .7 - k * .17, 0);
      kit.box(dark, 0, h - 2.5, d / 2, w, 5, 1.4, '#11151c');
      kit.box(neon, 0, h - 5.1, d / 2 + .75, w, .3, .2, '#5aa0ff');
      // stage (1.2 m deck) with the drone lifts, four squads in rows as Hammer presented them
      kit.box(dark, 0, 1.8, -8, w - 6, 1.2, 24, '#151820');
      kit.box(neon, 0, 2.43, 4, w - 6, .08, .2, '#5aa0ff');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const px = (c - 3.5) * 7.2, pz = -16 + r * 7; stagePads.push(fx(px, 2.5, pz)); kit.cyl(metal, px, 2.45, pz, 1.4, .12, '#8a9099', { seg: 20 }); kit.add(new T.TorusGeometry(1.45, .06, 4, 28), neon, M(px, 2.52, pz, PI / 2), '#7fb2ff'); }
      const seatM = mat({ roughness: .8 });
      // audience: tiered rows of seats (0.45 m seats on 0.4 m risers), aisles
      for (let r = 0; r < 12; r++) for (const s of sides) {
        kit.box(dark, s * 14.5, 1.4 + r * .4, 8 + r * .95, 25, .4, .95, '#20181b');
        for (let c = 0; c < 46; c++) kit.box(seatM, s * (2.5 + c * .52 + .26), 1.85 + r * .4, 8 + r * .95, .46, .45, .45, '#5a1c22');
      }
      kit.pop();
      const screen = K.sign('', { w: 1024, h: 384, draw: (g, W, H) => {
        const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0b2a6b'); q.addColorStop(1, '#020818'); g.fillStyle = q; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffffff'; g.font = '700 150px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HAMMER', W / 2, H * .44);
        g.font = '500 46px Roboto, sans-serif'; g.fillStyle = '#c9d8ff'; g.fillText('INDUSTRIES', W / 2, H * .78);
      } });
      let p = fx(0, 12, -d / 2 + .8); K.panel(S, screen, 40, 15, p[0], p[1], p[2], ry, 1.3);
      const fas = K.sign('HAMMER INDUSTRIES', { w: 1024, h: 96, col: '#ffffff', size: 70 });
      p = fx(0, h - 2.5, d / 2 + .8); K.panel(S, fas, 44, 4.1, p[0], p[1], p[2], ry, 1.8);
      const pl = new T.PointLight('#5f8cff', 5, 90, 1.4); pl.position.set(...fx(0, 14, -2)); S.add(pl);
      glowAt(...fx(0, 12, -18), 40, '#3d6dff', .3);
      const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#6f9bff') } },
        vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c*pow(v,1.6)*.2,1.);${OUT}}` });
      const cg = new T.CylinderGeometry(.4, 4.5, 17, 16, 1, true); cg.translate(0, -8.5, 0);
      for (let k = 0; k < 6; k++) { const b = new T.Mesh(cg, bm); b.position.set(...fx((k - 2.5) * 9, h - 1, -10)); b.rotation.set(.25 * Math.sin(k), 0, .3 * Math.cos(k * 1.7)); b.renderOrder = 4; S.add(b); }
      const breach = fx(4, h, -2);
      fires.push([breach[0], breach[1], breach[2], 1.6]);
      S.label("Hammer's drone presentation", ...fx(0, h + 6, d / 2));
      // people fleeing the seats and out of the open front
      for (let i = 0; i < 150; i++) { const zone = i % 3, lx = zone === 1 ? (R() - .5) * 3.4 : (R() - .5) * (w - 10), lz = zone === 0 ? 4.6 + R() * 2.8 : zone === 1 ? 8 + R() * 12 : 23 + R() * 24; const q = fx(lx, 0, lz), out = fx(lx * .7, 0, d / 2 + 40); people.push({ x: q[0], z: q[2], a: Math.atan2(out[0] - q[0], out[2] - q[2]) + (R() - .5) * .5, sp: 3 + R() * 2, L: zone === 2 ? 14 + R() * 20 : 10 + R() * 8, ph: R() * 40 }); }
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- New York State Pavilion: the real one is the district's (tent, towers, Theaterama);
    // the Expo relit it and gave the tent its coloured roof back
    {
      const tn = FM.anchors.tent, c3 = FM.at(tn.c), ax = FM.at([tn.c[0] + Math.cos(tn.ang) * 10, 0, tn.c[2] + Math.sin(tn.ang) * 10]);
      const cx = c3[0], cz = c3[2], ang = Math.atan2(ax[2] - cz, ax[0] - cx), A = tn.a, Bb = tn.b;
      const roofC = ['#d8342c', '#2e62c9', '#f0c431', '#2c9b5a', '#e8742a', '#ffffff'];
      kit.push(cx, 0, cz, -ang);
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = Math.cos(a) * A, z = Math.sin(a) * Bb; kit.cyl(neon, x * 1.03, 15, z * 1.03, .25, 26, '#5a86ff', { seg: 6 }); }
      kit.pop();
      {
        const segs = 32, rings = 5, pos = [], col = [];
        const pt = (i, j) => { const a = i / segs * TAU, s = j / rings; return [Math.cos(a) * A * s, 25.5 + 4 * s * s, Math.sin(a) * Bb * s]; };
        for (let i = 0; i < segs; i++) for (let j = 0; j < rings; j++) {
          const c = new T.Color(roofC[(i * 7 + j * 3) % roofC.length]), q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
          for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) { pos.push(...v); col.push(c.r, c.g, c.b); }
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        const roof = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
        roof.position.set(cx, 0, cz); roof.rotation.y = -ang; roof.renderOrder = 2; S.add(roof);
        glowAt(cx, 24, cz, 50, '#ff9a6a', .15);
      }
      for (const tw of FM.anchors.towers) {
        const p = FM.at(tw.p), x = p[0], z = p[2], hh = tw.h, rr = tw.r;
        kit.cyl(neon, x, hh / 2, z + 1.95, .12, hh - 4, '#4b7bff', { seg: 6 });
        for (let dk = 0; dk < (hh > 60 ? 2 : 1); dk++) kit.add(new T.TorusGeometry(rr * .98, .14, 4, 48), neon, M(x, hh - 5.3 - dk * 4.6, z, PI / 2), '#5b8cff');
        kit.ball(neon, x, hh + 1.8, z, .5, .5, .5, '#6f9bff'); glowAt(x, hh + 1.8, z, 8, '#5d8bff', .8);
        glowAt(x, hh - 4, z, rr * 2.6, '#4f7dff', .18);
      }
      const th = FM.at(FM.anchors.theater);
      kit.cyl(neon, th[0], 16.7, th[2], 23, .3, '#ffb35c', { seg: 40 });
      S.label('New York State Pavilion', cx, 42, cz);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- the Japanese garden under a glass dome
    // A real set for the first 20 feet, the rest digital (CGW): raked gravel court, koi pond, vermilion
    // moon bridge, stone lanterns, a tea house, Japanese maples, flowering cherries and cloud-pruned pines.
    const DR = 30;
    {
      const [x, z] = DOME, ico = new T.IcosahedronGeometry(DR, 3), p = ico.attributes.position, edges = new Map(), faces = [];
      const key = v => v.toArray().map(n => n.toFixed(2)).join(',');
      const crashDir = V(toU.x, 1.4, toU.z).normalize();   // Iron Man, then Whiplash, come in through the top on the plaza side
      for (let i = 0; i < p.count; i += 3) {
        const a = V().fromBufferAttribute(p, i), b = V().fromBufferAttribute(p, i + 1), c = V().fromBufferAttribute(p, i + 2);
        const cen = a.clone().add(b).add(c).divideScalar(3); if (cen.y < -.5) continue;
        for (const [m, n] of [[a, b], [b, c], [c, a]]) { if (m.y < -.6 || n.y < -.6) continue; const k = [key(m), key(n)].sort().join('|'); if (!edges.has(k)) edges.set(k, [m, n]); }
        if (cen.clone().normalize().dot(crashDir) < .93) faces.push(a, b, c);
      }
      for (const [m, n] of edges.values()) kit.rod(metal, m.clone().add(V(x, 0, z)), n.clone().add(V(x, 0, z)), .12, '#c9d1d8', 5);
      const gg = new T.BufferGeometry().setFromPoints(faces); gg.computeVertexNormals();
      const gm = new T.Mesh(gg, glass.clone()); gm.material.vertexColors = false; gm.material.color.set('#a9d4ef'); gm.material.opacity = .16; gm.position.set(x, 0, z); gm.renderOrder = 2; S.add(gm);
      kit.add(new T.TorusGeometry(DR, .5, 6, 64), conc, M(x, .4, z, PI / 2), '#8a8780');
      await SC._h.pause();
      // ground: moss and lawn, then the raked gravel court
      kit.cyl(mat({ roughness: .95 }), x, .14, z, DR - .5, .2, '#24341e', { seg: 48 });
      await SC._h.pause();
      // raked gravel (white granite chips, about 15 cm between furrows): concentric round the court, ripples
      // round the set stones; drawn as ridge/furrow pairs plus grain so it reads as texture, with a bump map
      const stones = [[3, 9.5, 1.1], [-5, 9, .8], [9.6, -3, .9], [-9, -5, 1.3]];
      const rake = (g, hi, lo, grain) => {
        const N = 1024, c = N / 2, px = N / 25;   // 25 m across
        g.fillStyle = hi; g.fillRect(0, 0, N, N);
        const furrow = (cx, cy, r0, r1) => { for (let r = r0; r < r1; r += 6) { g.strokeStyle = lo; g.lineWidth = 2.2; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); } };
        g.save(); g.beginPath(); g.rect(0, 0, N, N); stones.forEach(([dx, dz, sz]) => { g.moveTo(c + dx * px + sz * px * 3.2, c + dz * px); g.arc(c + dx * px, c + dz * px, sz * px * 3.2, 0, TAU, true); }); g.clip('evenodd'); furrow(c, c, 8, c * 1.05); g.restore();
        stones.forEach(([dx, dz, sz]) => furrow(c + dx * px, c + dz * px, sz * px * 1.5, sz * px * 3.2));
        const Rn = rng(9); for (let i = 0; i < 26000; i++) { g.fillStyle = Rn() < .5 ? grain[0] : grain[1]; g.fillRect(Rn() * N, Rn() * N, 1 + Rn() * 2, 1 + Rn() * 2); }
      };
      const gravel = tex(cv(1024, 1024, g => rake(g, '#68665f', 'rgba(30,28,25,.16)', ['rgba(255,255,255,.06)', 'rgba(0,0,0,.09)'])));
      const gbump = tex(cv(1024, 1024, g => rake(g, '#9a9a9a', 'rgba(0,0,0,.4)', ['rgba(255,255,255,.2)', 'rgba(0,0,0,.2)'])), false);
      gravel.wrapS = gravel.wrapT = gbump.wrapS = gbump.wrapT = T.ClampToEdgeWrapping;
      const cgeo = new T.CircleGeometry(12.5, 64), cu = cgeo.attributes.uv, cp = cgeo.attributes.position;
      for (let i = 0; i < cu.count; i++) cu.setXY(i, .5 + cp.getX(i) / 25, .5 + cp.getY(i) / 25);
      const court = new T.Mesh(cgeo, new T.MeshStandardMaterial({ map: gravel, bumpMap: gbump, bumpScale: .07, roughness: .95 })); court.rotation.x = -PI / 2; court.position.set(GC.x, .26, GC.z); court.receiveShadow = true; S.add(court);
      for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; kit.box(conc, GC.x + Math.cos(a) * 12.7, .3, GC.z + Math.sin(a) * 12.7, 2, .22, .5, '#6f6c64', -a + PI / 2); }
      await SC._h.pause();
      // set stones on the court
      stones.forEach(([dx, dz, s], k) => kit.ball(conc, GC.x + dx, .35, GC.z + dz, s * 1.3, s * .7, s, '#5c5a54'));
      await SC._h.pause();
      // pond and bridge
      const pond = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshStandardMaterial({ color: '#061217', roughness: .04, metalness: .4, envMapIntensity: 1.5 }));
      pond.rotation.x = -PI / 2; pond.scale.set(10, 6.5, 1); pond.rotation.z = Math.atan2(toU.z, toU.x); pond.position.set(POND[0], .3, POND[1]); S.add(pond);
      const pa = Math.atan2(toU.z, toU.x);
      for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, ex = Math.cos(a) * 10.3, ez = Math.sin(a) * 6.8; kit.ball(conc, POND[0] + ex * Math.cos(pa) - ez * Math.sin(pa), .32, POND[1] + ex * Math.sin(pa) + ez * Math.cos(pa), .5 + hash(k) * .4, .38, .45, '#55534e'); }
      await SC._h.pause();
      // koi
      for (let k = 0; k < 9; k++) kit.ball(neon, POND[0] + (hash(k) - .5) * 10, .28, POND[1] + (hash(k + 4) - .5) * 6, .32, .05, .12, k % 3 ? '#ff7a2a' : '#ffffff');
      kit.push(POND[0], 0, POND[1], -pa + PI / 2);
      const lac = mat({ roughness: .45 }), arc = k => { const a = PI - k * PI; return [Math.cos(a) * 7.6, Math.sin(a) * 2.2 + .3]; };
      for (let k = 0; k < 16; k++) { const [x0, y0] = arc(k / 16), [x1, y1] = arc((k + 1) / 16); kit.box(lac, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.hypot(x1 - x0, y1 - y0) + .05, .22, 1.8, '#b8301c', 0, 0, Math.atan2(y1 - y0, x1 - x0)); }
      for (const s of sides) { for (let k = 0; k <= 8; k++) { const [px, py] = arc(k / 8); kit.cyl(lac, px, py + .5, s * .85, .05, 1, '#c63a22', { seg: 6 }); } for (let k = 0; k < 8; k++) { const [x0, y0] = arc(k / 8), [x1, y1] = arc((k + 1) / 8); kit.rod(lac, V(x0, y0 + 1, s * .85), V(x1, y1 + 1, s * .85), .05, '#c63a22', 6); } }
      kit.pop();
      await SC._h.pause();
      // stone lanterns (tōrō, 1.8 m) round the court and pond
      const lan = [];
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; lan.push([GC.x + Math.cos(a) * 14.2, GC.z + Math.sin(a) * 14.2]); }
      lan.push([POND[0] + side.x * 8, POND[1] + side.z * 8], [POND[0] - side.x * 8, POND[1] - side.z * 8]);
      lan.forEach(([lx, lz]) => {
        kit.cyl(conc, lx, .15, lz, .45, .3, '#8f8a80', { seg: 6 }); kit.cyl(conc, lx, .75, lz, .14, 1, '#8f8a80', { seg: 8 });
        kit.box(conc, lx, 1.28, lz, .62, .1, .62, '#878278'); kit.box(neon, lx, 1.5, lz, .36, .34, .36, '#ffc27a');
        kit.add(CONE4, conc, M(lx, 1.85, lz, 0, PI / 4, 0, .62, .4, .62), '#7d786f'); kit.ball(conc, lx, 2.08, lz, .09, .12, .09, '#7d786f');
        glowAt(lx, 1.5, lz, 3, '#ffb35a', .85);
      });
      await SC._h.pause();
      // night garden light: warm lantern pool low round the court, and the dome's floods on the frame
      // shining in from the rim, so the drones' outward faces are not black against the court
      const gl = new T.PointLight('#ffb36e', 1.1, 26, 1.6); gl.position.set(GC.x, 4.2, GC.z); S.add(gl);
      [0, 1, 2].forEach(k => { const a = Math.atan2(toU.x, toU.z) + .9 + k * TAU / 3, l = new T.PointLight(k ? '#b9c8ff' : '#d6dcff', 1.25, 34, 1.4); l.position.set(GC.x + Math.sin(a) * 19, 9, GC.z + Math.cos(a) * 19); S.add(l); glowAt(l.position.x, l.position.y, l.position.z, 2.2, '#e6ecff', .8); });
      await SC._h.pause();
      // tea house (4.5 m), engawa porch, hip roof
      kit.push(DOME[0] + side.x * 18 - toU.x * 4, 0, DOME[1] + side.z * 18 - toU.z * 4, Math.atan2(-side.x, -side.z));
      const wood = mat({ roughness: .7 });
      kit.box(wood, 0, .4, 0, 8, .3, 6.5, '#5b4330');
      for (const sx of [-3.8, 3.8]) for (const sz of [-3.1, 3.1]) kit.box(wood, sx, 1.7, sz, .18, 2.6, .18, '#4a3526');
      kit.box(neon, 0, 1.7, 3.05, 7, 2.2, .05, '#ffe0b0'); kit.box(neon, 0, 1.7, -3.05, 7, 2.2, .05, '#ffd9a0');
      for (let k = -3; k <= 3; k++) kit.box(wood, k * 1.1, 1.7, 3.1, .06, 2.2, .06, '#3a2a1e');
      kit.add(CONE4, dark, M(0, 4, 0, 0, PI / 4, 0, 7.2, 1.9, 6), '#2c2a28');
      kit.pop();
      await SC._h.pause();
      // trees: Japanese maples, flowering cherries and cloud-pruned black pines; kept off the court and pond.
      // Each is a branching skeleton of tapered limbs; foliage is clustered at the branch tips, never one blob.
      const tk = new Kit(), bark = mat({ roughness: .9 }), leaf = mat({ roughness: .78 });
      const okTree = (tx, tz) => Math.hypot(tx - GC.x, tz - GC.z) > 14.5 && Math.hypot(tx - x, tz - z) < DR - 2.5 && (((tx - POND[0]) * Math.cos(pa) + (tz - POND[1]) * Math.sin(pa)) / 11.5) ** 2 + ((-(tx - POND[0]) * Math.sin(pa) + (tz - POND[1]) * Math.cos(pa)) / 8) ** 2 > 1;
      await SC._h.pause();
      // lumpy low-poly leaf clumps (displacement is a function of position, so shared vertices stay welded)
      const clumps = [0, 1, 2].map(v => { const g = new T.IcosahedronGeometry(1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const px = q.getX(i), py = q.getY(i), pz = q.getZ(i), d = 1 + .2 * Math.sin(px * 5.1 + v * 2 + py * 3.3) * Math.cos(pz * 4.7 - px * 2.1 + v) - (py < -.3 ? .25 * (-py - .3) : 0); q.setXYZ(i, px * d, py * d, pz * d); } g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < q.count; i++) { const v3 = V(q.getX(i), q.getY(i) * 1.4, q.getZ(i)).normalize(); const fn = V(nn.getX(i), nn.getY(i), nn.getZ(i)); v3.lerp(fn, .3).normalize(); nn.setXYZ(i, v3.x, v3.y, v3.z); } return g; });
      const Rt = rng(31);
      const limb = (A, B, r0, r1, col) => { const d = B.clone().sub(A), L = d.length(); Q.setFromUnitVectors(V(0, 1, 0), d.normalize()); tk.add(CYL(6, Math.max(.2, Math.round(r1 / r0 * 10) / 10)), bark, new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), Q, V(r0, L + r1, r0)), col); };
      const clump = (cx, cy, cz, rx, ry, rz, col) => tk.add(clumps[(Rt() * 3) | 0], leaf, M(cx, cy, cz, 0, Rt() * TAU, 0, rx, ry, rz), col);
      const dirAt = (az, el) => V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      const MAPLE = ['#9e2118', '#b52a1a', '#c9401c', '#d9581f', '#8a1c16', '#e06b26'], CHERRY = ['#f2b3c0', '#f7c6d0', '#e9a0b2', '#fbd8df', '#f0bccb'], PINE = ['#18301c', '#1e3a22', '#24442a'], PINE_TOP = ['#2d5232', '#335a36'];
      await SC._h.pause();
      // Japanese maple (Acer palmatum, 4-5 m): short trunk splitting into 3-4 leaders that fan out and fork
      // into near-horizontal sprays; foliage in layered tiers of small clumps
      function maple(tx, tz, hgt) {
        const base = V(tx, 0, tz), fork = V(tx + (Rt() - .5) * .3, .9 + Rt() * .4, tz + (Rt() - .5) * .3), nl = 3 + (Rt() * 2 | 0), az0 = Rt() * TAU;
        limb(base, fork, .19, .15, '#3e2e26');
        for (let i = 0; i < nl; i++) {
          const az = az0 + i / nl * TAU + (Rt() - .5) * .5, el = .75 + Rt() * .35, L = hgt * (.35 + Rt() * .1), p1 = fork.clone().addScaledVector(dirAt(az, el), L);
          limb(fork, p1, .12, .07, '#46352b');
          for (let j = 0; j < 3; j++) {
            const az2 = az + (j - 1) * .7 + (Rt() - .5) * .3, el2 = .1 + Rt() * .35, L2 = hgt * (.22 + Rt() * .12), p2 = p1.clone().addScaledVector(dirAt(az2, el2), L2);
            limb(p1, p2, .06, .03, '#4d3a2e');
            // a tier: a flattened spray of 4-6 clumps round the twig end, slightly drooping at the rim
            const n = 7 + (Rt() * 4 | 0);
            for (let k = 0; k < n; k++) { const b = Rt() * TAU, rr = Rt() * 1.0; clump(p2.x + Math.cos(b) * rr, p2.y + .1 - rr * .2 + Rt() * .15, p2.z + Math.sin(b) * rr, .34 + Rt() * .16, .2 + Rt() * .07, .34 + Rt() * .16, MAPLE[(Rt() * MAPLE.length) | 0]); }
          }
          clump(p1.x, p1.y + .35, p1.z, .55, .34, .55, MAPLE[(Rt() * MAPLE.length) | 0]);
        }
      }
      await SC._h.pause();
      // flowering cherry (Prunus serrulata, 5 m, wider than tall): stout trunk, a few big limbs arching out,
      // blossom in heavy clusters along the outer branches
      function cherry(tx, tz, hgt) {
        const base = V(tx, 0, tz), crown = V(tx + (Rt() - .5) * .4, 1.4 + Rt() * .4, tz + (Rt() - .5) * .4), nl = 4 + (Rt() * 2 | 0), az0 = Rt() * TAU;
        limb(base, crown, .22, .17, '#3a2a26');
        for (let i = 0; i < nl; i++) {
          const az = az0 + i / nl * TAU + (Rt() - .5) * .4, p1 = crown.clone().addScaledVector(dirAt(az, .55 + Rt() * .25), hgt * .38);
          limb(crown, p1, .13, .08, '#43312c');
          for (let j = 0; j < 2; j++) {
            const az2 = az + (j ? .45 : -.45), p2 = p1.clone().addScaledVector(dirAt(az2, .05 + Rt() * .3), hgt * (.3 + Rt() * .1));
            limb(p1, p2, .07, .035, '#4a3631');
            const mid = p1.clone().lerp(p2, .5);
            for (let k = 0; k < 11; k++) { const q = k < 6 ? p2 : mid, b = Rt() * TAU, rr = .15 + Rt() * .9; clump(q.x + Math.cos(b) * rr, q.y + Rt() * .5 - .15, q.z + Math.sin(b) * rr, .3 + Rt() * .2, .24 + Rt() * .1, .3 + Rt() * .2, CHERRY[(Rt() * CHERRY.length) | 0]); }
          }
        }
      }
      await SC._h.pause();
      // Japanese black pine (Pinus thunbergii) in niwaki style, 5-6.5 m: a leaning, twisting trunk; tiers of
      // near-horizontal branches, each ending in a flat cloud pad (flat underside, domed top), apex pad on top
      function pine(tx, tz, hgt) {
        const lean = Rt() * TAU, pts = [V(tx, 0, tz)];
        for (let k = 1; k <= 4; k++) { const f = k / 4; pts.push(V(tx + Math.cos(lean) * (1.1 * Math.sin(f * 2.4)) + Math.sin(f * 5 + lean) * .25, hgt * .82 * f, tz + Math.sin(lean) * (1.1 * Math.sin(f * 2.4)) + Math.cos(f * 5 + lean) * .25)); }
        for (let k = 0; k < 4; k++) limb(pts[k], pts[k + 1], .2 - k * .035, .2 - (k + 1) * .035, '#3a2c22');
        const pad = (c, r) => {   // a cloud pad: ring of clumps on one level, a smaller ring above, flat bottom
          const n = 6 + (Rt() * 3 | 0);
          for (let k = 0; k < n; k++) { const b = k / n * TAU + Rt() * .4, rr = r * (.45 + Rt() * .3); clump(c.x + Math.cos(b) * rr, c.y, c.z + Math.sin(b) * rr, r * .42, r * .26, r * .42, PINE[(Rt() * 3) | 0]); }
          for (let k = 0; k < 3; k++) { const b = Rt() * TAU, rr = r * Rt() * .35; clump(c.x + Math.cos(b) * rr, c.y + r * .2, c.z + Math.sin(b) * rr, r * .45, r * .27, r * .45, PINE_TOP[(Rt() * 2) | 0]); }
        };
        const tiers = 5 + (Rt() * 2 | 0), az0 = Rt() * TAU;
        for (let k = 0; k < tiers; k++) {
          const f = k / tiers, y = hgt * (.28 + f * .55), seg = Math.min(3, Math.floor(y / (hgt * .82) * 4)), q = (y / (hgt * .82) * 4) - seg;
          const at = pts[seg].clone().lerp(pts[seg + 1], q), az = az0 + k * 2.4, L = hgt * (.36 - f * .2) + Rt() * .3;
          const elbow = at.clone().addScaledVector(dirAt(az, -.12), L * .55), tip = elbow.clone().addScaledVector(dirAt(az + (Rt() - .5) * .6, .22), L * .5);
          limb(at, elbow, .085 - f * .03, .06 - f * .02, '#3a2c22'); limb(elbow, tip, .06 - f * .02, .035, '#3a2c22');
          pad(tip.clone().setY(tip.y + .12), 1.05 - f * .35 + Rt() * .15);
          if (Rt() < .5) { const sub = elbow.clone().addScaledVector(dirAt(az + 1.2, .3), L * .35); limb(elbow, sub, .04, .025, '#3a2c22'); pad(sub.clone().setY(sub.y + .1), .6); }
        }
        pad(pts[4].clone().setY(pts[4].y + .15), .75);
      }
      let nt = 0;
      for (let tries = 0; tries < 400 && nt < 26; tries++) {
        const a = Rt() * TAU, d = 6 + Rt() * 22, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; if (!okTree(tx, tz)) continue;
        const kind = nt % 3; nt++;
        if (kind === 0) maple(tx, tz, 4 + Rt() * 1.2); else if (kind === 1) cherry(tx, tz, 4.4 + Rt() * 1.2); else pine(tx, tz, 5 + Rt() * 1.5);
      }
      tk.build(S);
      await SC._h.pause();
      // azalea and box hedges round the edge
      for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, d = DR - 1.6 - hash(k) * 1.5, tx = x + Math.cos(a) * d, tz = z + Math.sin(a) * d; if (Math.hypot(tx - GC.x, tz - GC.z) < 14) continue; kit.ball(leaf, tx, .5, tz, .9 + hash(k + 1) * .6, .55, .8, k % 4 ? '#2a4a28' : '#b8304c'); }
      await SC._h.pause();
      // glass on the ground below the breach
      for (let k = 0; k < 40; k++) { const a = Math.atan2(toU.z, toU.x) + (hash(k) - .5) * 1.4, d = hash(k + 3) * 16; kit.box(glass, GC.x + Math.cos(a) * d, .32, GC.z + Math.sin(a) * d, .3 + hash(k + 5) * .8, .03, .2 + hash(k + 7) * .5, '#cfe8ff', hash(k) * 6); }
      glowAt(x, 10, z, 36, '#ffb070', .15);
      S.label('Japanese garden', x, DR + 6, z);
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- searchlights
    {
      const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#cfdfff') } },
        vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c*pow(v,3.)*.13,1.);${OUT}}` });
      const g = new T.CylinderGeometry(1, 14, 520, 16, 1, true); g.translate(0, -260, 0); g.rotateX(PI);
      const list = beams.slice(0, 5).map(([x, y, z, i]) => { const b = new T.Mesh(g, bm); b.position.set(x, y, z); b.renderOrder = 4; S.add(b); glowAt(x, y, z, 6, '#eef4ff', 1); return [b, i]; });
      S.up(t => list.forEach(([b, i]) => { b.rotation.set(.35 + .25 * Math.sin(t * .23 + i), 0, .3 * Math.sin(t * .17 + i * 1.7)); b.rotation.y = t * .1 + i; }));
    }

    kit.build(S);

    await SC._h.pause();
    // ---------------------------------------------------------------- heroes (true scale)
    const IM = hero(S, 'ironman-mk6', 1.061, ['fly', 'hover', 'blast']);
    const WM = hero(S, 'warmachine', 1.035, ['fly', 'hover', 'fight', 'crouch']);
    const WH = hero(S, 'whiplash', 1.12, ['fight']); WH.set('fight');
    for (const H of [IM, WM]) for (const k in H.vars) {   // the forward hand fires
      const v = H.vars[k], mk = v.userData.mk; while (mk.hands.length < 2) mk.hands.push(marker(v, (mk.hands.length ? 1 : -1) * .24, 1.32, .5));
      v.updateMatrixWorld(true); const hs = mk.hands.map(h => h.getWorldPosition(V()));
      v.userData.fire = v.userData.mk.hands[hs[0].z > hs[1].z ? 0 : 1];
    }
    S.labelObj('Iron Man, Mark VI', IM.g, 2.6); S.labelObj('War Machine', WM.g, 2.8); S.labelObj('Whiplash', WH.g, 2.9);
    const imL = new T.PointLight('#cfe6ff', 2.2, 18, 1.6), wmL = new T.PointLight('#ffe2c0', 1.6, 16, 1.6); S.add(imL, wmL);

    await SC._h.pause();
    // Paths: timed Hermite splines through key positions (holds have zero tangent), closed over the loop.
    function track(keys) {
      keys.sort((a, b) => a[0] - b[0]); const n = keys.length;
      const at_ = i => { const j = ((i % n) + n) % n, w = Math.floor(i / n); return [keys[j][0] + w * PER, keys[j][1], keys[j][2]]; };
      const tans = keys.map((_, i) => { const k = at_(i); if (k[2]) return V(); const a = at_(i - 1), b = at_(i + 1); return b[1].clone().sub(a[1]).divideScalar(b[0] - a[0]); });
      return (T, out = V()) => {
        T = ((T % PER) + PER) % PER;
        let i = -1; for (let j = 0; j < n; j++) if (keys[j][0] <= T) i = j;
        let a, b, ma, mb; if (i < 0) { a = at_(-1); b = at_(0); ma = tans[n - 1]; mb = tans[0]; } else { a = at_(i); b = at_(i + 1); ma = tans[i]; mb = tans[(i + 1) % n]; }
        const h = b[0] - a[0], s = (T - a[0]) / h, s2 = s * s, s3 = s2 * s;
        return out.copy(a[1]).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(ma, (s3 - 2 * s2 + s) * h).addScaledVector(b[1], -2 * s3 + 3 * s2).addScaledVector(mb, (s3 - s2) * h);
      };
    }
    const GCU = V(GC.x, 0, GC.z), IMH = GCU.clone().addScaledVector(side, -.6), WMH = GCU.clone().addScaledVector(side, .6);
    const imAt = track([
      [0, PO(1.3, 150, 50)], [2.5, PO(1.9, 118, 44)], [5, PO(2.45, 96, 34)], [7, PO(3.15, 92, 26)], [8.7, PO(2.95, 88, 11)],
      [10.3, IMK, 1], [13.2, IMK, 1], [14.6, PO(-3.75, 68, 12)],
      [16.2, PO(-4.6, 54, 16)], [17.8, PO(-5.6, 52, 20)], [19.4, PO(-6.6, 50, 14)], [21, PO(-7.6, 53, 18)], [22.6, PO(-8.6, 56, 24)], [24.2, PO(-9.6, 64, 28)], [26, PO(-10.6, 82, 30)],
      [28.5, GCU.clone().addScaledVector(toU, 22).setY(24)], [30.2, GCU.clone().addScaledVector(toU, 4).setY(4)], [31.2, IMH, 1], [60, IMH, 1],
      [61.8, GCU.clone().setY(14)], [63.6, PO(.9, 118, 40)], [67, PO(1.1, 140, 50)],
    ]);
    const wk = [];
    const wing = (t, back, sideOff, upOff) => { const a = imAt(t), b = imAt(t - .1), sd = V(a.x - b.x, 0, a.z - b.z).normalize(), o = V(a.x - ux, 0, a.z - uz).normalize(), w = V(-sd.z, 0, sd.x); if (w.dot(o) > 0) w.negate(); return a.addScaledVector(sd, -back).addScaledVector(w, sideOff).add(V(0, upOff, 0)); };
    for (const t of [0, 1.5, 3, 4.5, 6, 7.1]) wk.push([t, wing(t, 4.2, -1.4, 1.6)]);
    wk.push([8.4, imAt(7.4).add(V(0, 7, 0))]);
    // (the still stands War Machine on the plaza a few strides from Iron Man, gun on a second drone)
    const WMS = PO(KAZ - .029, 79.1), WD = PO(KAZ - .09, 87.5, 4.5), stillShots = [];
    if (K.still) wk.push([9.6, WMS, 1], [12.2, WMS, 1]); else wk.push([9.6, PO(-3.05, 108, 42)], [12.2, PO(-3.5, 98, 38)]);
    for (const t of [15.6, 17.1, 18.6, 20.1, 21.6]) wk.push([t, imAt(t - 1.5).add(V(0, 4, 0))]);
    await SC._h.pause();
    // wingman for the tracking shot: War Machine closes up on Iron Man's outside shoulder
    // (Iron Man is doing about 40 m/s here, so the offsets are taken from his position at the same instant)
    for (const t of [23.6, 24.6, 25.6, 26.6, 27.6]) wk.push([t, wing(t, 3.6, 1.6, 2)]);
    wk.push([29, GCU.clone().addScaledVector(toU, 16).addScaledVector(side, 6).setY(14)], [31.8, WMH, 1], [60, WMH, 1], [62.6, GCU.clone().setY(18)], [66, GCU.clone().setY(28).addScaledVector(toU, 10)]);
    const wmAt = track(wk);
    const WL0 = GCU.clone().addScaledVector(side, -4.6).addScaledVector(toU, -2.4);

    await SC._h.pause();
    // ---------------------------------------------------------------- drones (true scale: ~2.3 m)
    const DS = .96, DY = 1.25 * DS, types = ['army', 'navy', 'air', 'marine'];
    const dmat = new T.MeshStandardMaterial({ vertexColors: true, map: PANEL.map, bumpMap: PANEL.bump, bumpScale: .12, metalness: .34, roughness: .4, envMapIntensity: 1.3 }), lmat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const banks = {};
    const bank = (k, cap) => {
      const [ty, pose, part] = k.split(':'), g = droneGeo(ty, pose, part);
      const b = { body: new T.InstancedMesh(g.body, dmat, cap), lit: g.lit ? new T.InstancedMesh(g.lit, lmat, cap) : null, n: 0 };
      b.body.castShadow = true; b.body.receiveShadow = true; b.body.frustumCulled = false; b.body.count = 0; S.add(b.body);
      if (b.lit) { b.lit.frustumCulled = false; b.lit.count = 0; for (let i = 0; i < cap; i++) b.lit.setColorAt(i, WHITE); S.add(b.lit); }
      banks[k] = b; return b;
    };
    for (const ty of types) { bank(ty + ':fly', 16); bank(ty + ':hover', 24); bank(ty + ':hover:lo', 8); bank(ty + ':hover:hi', 8); }
    await SC._h.pause();
    // the laser's cut faces: white-hot slabs on both halves that cool to a dull red over a few seconds
    const capIM = new T.InstancedMesh(RAGGED, new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false, side: T.DoubleSide }), 32), qCap = new T.Quaternion(), YA = V(0, 1, 0);
    capIM.frustumCulled = false; capIM.count = 0; for (let i = 0; i < 32; i++) capIM.setColorAt(i, WHITE); S.add(capIM);
    const capM = new T.Matrix4(), capL = new T.Matrix4(), capC = new T.Color(), DW = { marine: 1.12, air: .94, army: 1, navy: 1 };
    const HEAT = [[0, 1, .96, .85], [.35, 1, .62, .22], [1.6, 1, .32, .06], [4, .7, .12, .03], [7, .28, .06, .03]];
    const heat = (c, t) => { let i = 0; while (i < HEAT.length - 2 && t > HEAT[i + 1][0]) i++; const [a, ...p] = HEAT[i], [b, ...q] = HEAT[i + 1], w = clamp((t - a) / (b - a), 0, 1); return c.setRGB(p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, p[2] + (q[2] - p[2]) * w); };
    const drones = [];
    const ring = [...Array(12)].map((_, k) => { const a = k / 12 * TAU + .2; return { a, p: GCU.clone().add(V(Math.sin(a) * 7.2, DY, Math.cos(a) * 7.2)), yaw: a + PI }; });
    await SC._h.pause();
    // the laser: two beams from the wrists sweep a full turn in 0.7 s; each ring drone is cut as a beam passes it
    const LZ = 44.7, LSPAN = .7, laserA0 = ring[0].a - .3;
    const sliceT = a => LZ + (((a - laserA0) % PI + PI) % PI) / PI * LSPAN;
    const st = { pos: V(), yaw: 0, pitch: 0, roll: 0, pose: 'hover', alive: false, blink: 0, half: null, fire: null };
    await SC._h.pause();
    // chasers: Air Force drones on Iron Man's tail, then in the ring
    const wv = V(), up = V(0, 1, 0), tA = V(), tB = V(), tC = V(), tD = V();
    for (let k = 0; k < 7; k++) {
      const slot = ring[[0, 2, 4, 5, 7, 9, 11][k]], lag = .75 + k * .42, offs = V((hash(k) - .5) * 9, (hash(k + 4) - .5) * 6 + 1, 0), cut = sliceT(slot.a);
      drones.push({ type: k === 6 ? 'navy' : 'air', slot, cut, die: 61.2 + k * .55, at(T, out) {
        imAt(T - lag, tA); imAt(T - lag - .05, tB); const fv = tA.clone().sub(tB).normalize(); wv.crossVectors(fv, up).normalize();
        tA.addScaledVector(wv, offs.x + Math.sin(T * 1.3 + lag) * 2).addScaledVector(up, offs.y + Math.cos(T * 1.1 + lag) * 1.5);
        const wl = sm(8.6, 10.6, T) * (1 - sm(13.6, 15.6, T)), la = T * .5 + k * .9;
        tC.set(KID.x + Math.sin(la) * (22 + k * 2), 34 + k * 2 + Math.sin(T + k) * 2, KID.z + Math.cos(la) * (22 + k * 2));
        tA.lerp(tC, wl); return out.copy(tA).lerp(slot.p, sm(27, 33.5, T));
      }, f(T, o) {
        const wl = sm(8.6, 10.6, T) * (1 - sm(13.6, 15.6, T));
        if (T > this.die) return o.alive = false;
        o.alive = true; o.blink = T > 58 ? T - 58 : 0; o.half = T > this.cut ? T - this.cut : null;
        const wr = sm(27, 33.5, T);
        this.at(T, o.pos); this.at(T - .05, tD); tD.subVectors(o.pos, tD);
        if (wr > .65) { o.pose = 'hover'; o.yaw = slot.yaw; o.pitch = 0; o.roll = 0; }
        else { o.pose = 'fly'; if (tD.lengthSq() > 1e-8) { o.yaw = Math.atan2(tD.x, tD.z); o.pitch = -Math.asin(clamp(tD.normalize().y, -1, 1)) * .8; } o.roll = Math.sin(T * 2 + lag) * .3; }
        o.fire = null;
        if (wr < .2 && wl < .2 && T > 1 && fract(T * .7 + lag) < .25) o.fire = imAt(T, tD);
        if (wr > .9 && T > 34 && T < this.cut - .3 && fract(T * .55 + k * .37) < .3) o.fire = (k % 2 ? WMH : IMH).clone().setY(1.3);
      } });
    }
    await SC._h.pause();
    // walkers: Army, Navy and Marine drones that drop outside the garden and close in on foot
    [1, 3, 6, 8, 10].forEach((si, k) => {
      const slot = ring[si], start = GCU.clone().add(V(Math.sin(slot.a) * 26, DY, Math.cos(slot.a) * 26)), sky = start.clone().setY(40), cut = sliceT(slot.a);
      drones.push({ type: ['marine', 'army', 'navy', 'marine', 'army'][k], slot, cut, die: 61.5 + k * .6, f(T, o) {
        if (T < 19 + k * .4 || T > this.die) return o.alive = false;
        o.alive = true; o.pose = 'hover'; o.blink = T > 58 ? T - 58 : 0; o.half = T > this.cut ? T - this.cut : null; o.pitch = o.roll = 0;
        const d = sm(19 + k * .4, 23 + k * .4, T), w = sm(26, 35, T);
        o.pos.copy(sky).lerp(start, d).lerp(slot.p, w); o.yaw = slot.yaw; o.pos.y += w > 0 && w < 1 ? Math.abs(Math.sin(T * 5)) * .08 : 0;
        o.fire = T > 36 && T < this.cut - .3 && fract(T * .5 + k * .31) < .3 ? (k % 2 ? IMH : WMH).clone().setY(1.3) : null;
      } });
    });
    await SC._h.pause();
    // plaza drones: dropped onto the plaza and avenues at the start, firing at the Expo until they self-destruct
    const plaza = [], hits = [];
    for (let k = 0; k < 10; k++) {
      const az = a0 + .55 + k * .5 + hash(k) * .2, r = 60 + hash(k + 2) * 60, dk = ((az - KAZ) % TAU + TAU) % TAU;
      const p = PO(az, r, DY); if (dk < .3 || dk > TAU - .3 || Math.hypot(p.x - DOME[0], p.z - DOME[1]) < 38 || Math.hypot(p.x - HALL[0], p.z - HALL[1]) < 42) continue;
      const sky = p.clone().setY(45), aim = PO(az + (hash(k + 7) - .5) * .6, r + 30 + hash(k + 8) * 40, .2);
      plaza.push(p); hits.push([p, aim, k]);
      drones.push({ type: types[k % 4] === 'air' ? 'army' : types[k % 4], die: 61 + hash(k + 11) * 4.5, f(T, o) {
        if (T > this.die) return o.alive = false;
        o.alive = true; o.pose = 'hover'; o.blink = T > 58 ? T - 58 : 0; o.half = null; o.pitch = o.roll = 0;
        o.pos.copy(sky).lerp(p, sm(0, 3.2 + hash(k) * 1.5, T)); o.yaw = Math.atan2(aim.x - p.x, aim.z - p.z) + Math.sin(T * .4 + k) * .5;
        o.fire = T > 4 && fract(T * .45 + k * .23) < .3 ? tD.set(p.x + Math.sin(o.yaw) * 40, .2, p.z + Math.cos(o.yaw) * 40).clone() : null;
      } });
    }
    await SC._h.pause();
    // three more on Iron Man's tail in the chase, each shot down as he fires back over his shoulder
    const victims = [];
    [[0, 4.3], [0, 7.3], [14.4, 18.6], [14.4, 21.1], [14.4, 23.6]].forEach(([t0, die], k) => {
      const lag = .9 + (k % 3) * .35, offs = (k % 3 - 1) * 3, from = t0 ? PO(-3.4 + k * .4, 120, 60) : PO(.9 + k * .3, 170, 70);
      const d = { type: 'air', die, f(T, o) {
        if (T < t0 || T > die) return o.alive = false;
        o.k = .85;
        o.alive = true; o.pose = 'fly'; o.blink = 0; o.half = null; o.fire = null;
        const at_ = (TT, out) => { imAt(TT - lag, out); imAt(TT - lag - .05, tB); const fv = out.clone().sub(tB).normalize(); wv.crossVectors(fv, up).normalize(); out.addScaledVector(wv, offs).y += 1.5 + k % 3; return out.lerp(from, 1 - sm(t0, t0 + 2.6, TT)); };
        at_(T, o.pos); at_(T - .05, tD); tD.subVectors(o.pos, tD);
        if (tD.lengthSq() > 1e-8) { o.yaw = Math.atan2(tD.x, tD.z); o.pitch = -Math.asin(clamp(tD.normalize().y, -1, 1)) * .8; } o.roll = Math.sin(T * 3 + k) * .4;
        if (fract(T * .9 + k * .3) < .3) o.fire = imAt(T, tD);
      } };
      drones.push(d); victims.push(d);
    });
    await SC._h.pause();
    // the drone that corners the boy
    const kSky = PO(KAZ - .3, 60, 30);
    drones.push({ type: 'army', die: 11.75, f(T, o) {
      if (T < 3.5 || T > this.die) return o.alive = false;
      o.alive = true; o.pose = 'hover'; o.blink = 0; o.half = null; o.pitch = o.roll = 0;
      o.pos.copy(kSky).lerp(V(KD.x, DY, KD.z), sm(3.5, 7, T)); o.yaw = Math.atan2(KID.x - KD.x, KID.z - KD.z); o.fire = null;
    } });
    // the still: more of them over this side of the plaza, firing into the crowd as it runs
    if (K.still) [[-.09, 87.5, 3.3, 'navy', null], [.06, 62, 3.8, 'marine', [-.05, 84]], [.12, 58, 6.5, 'army', [.2, 84]], [-.03, 56, 8, 'air', [-.2, 80]], [.24, 70, 2.6, 'navy', [.12, 90]], [-.14, 64, 5, 'army', [-.12, 90]]].forEach(([da, r, y, type, tg], k) => {
      const p = PO(KAZ + da, r, DY + y), aim = tg ? PO(KAZ + tg[0], tg[1], .2) : WMS.clone().setY(1.4);
      stillShots.push([p, aim]);
      drones.push({ type, die: 99 + k, f(T, o) { o.alive = true; o.pose = 'hover'; o.blink = 0; o.half = null; o.pitch = .12; o.roll = (k % 2 ? 1 : -1) * .08; o.pos.copy(p); o.yaw = Math.atan2(aim.x - p.x, aim.z - p.z); o.fire = aim; } });
    });
    await SC._h.pause();
    // drones still on Hammer's stage, firing into the seats
    stagePads.filter((_, i) => i % 7 === 3).forEach((p, k) => drones.push({ type: types[k % 4] === 'air' ? 'navy' : types[k % 4], die: 62 + k * .7, f(T, o) {
      if (T > this.die) return o.alive = false;
      o.alive = true; o.pose = 'hover'; o.blink = T > 58 ? T - 58 : 0; o.half = null; o.pitch = o.roll = 0;
      o.pos.set(p[0], p[1] + DY, p[2]); o.yaw = hallFx.ry + Math.sin(T * .6 + k) * .6;
      o.fire = fract(T * .4 + k * .3) < .3 ? V(p[0] + Math.sin(o.yaw) * 20, 2.5, p[2] + Math.cos(o.yaw) * 20) : null;
    } }));
    await SC._h.pause();
    // Air Force drones circling high over the fairground
    for (let k = 0; k < 6; k++) drones.push({ type: k % 3 ? 'air' : 'navy', die: 63 + k * .5, f(T, o) {
      if (T > this.die) return o.alive = false;
      o.alive = true; o.pose = 'fly'; o.blink = T > 59 ? T - 59 : 0; o.half = null;
      const w = (k % 2 ? 1 : -1) * (.16 + hash(k + 2) * .06), a = T * w + k * 1.1, r = 110 + hash(k) * 90, y = 55 + hash(k + 1) * 40 + Math.sin(T * .5 + k) * 6;
      o.pos.set(ux + Math.sin(a) * r, y, uz + Math.cos(a) * r); o.yaw = a + (w > 0 ? PI / 2 : -PI / 2); o.pitch = 0; o.roll = w > 0 ? -.45 : .45; o.fire = null;
    } });
    await SC._h.pause();
    // explosions are fixed in the loop too: each drone's self-destruct (or kill) where it stands at that moment
    const booms = [];
    for (const d of drones) { const o = { pos: V() }; d.f(d.die - .02, o); booms.push({ te: d.die, x: o.pos.x, y: o.pos.y, z: o.pos.z, k: o.k || .6, seed: (booms.length * 37) % 1000 }); }
    booms.push({ te: 57.3, x: WL0.x, y: 1.4, z: WL0.z, k: 1.1, seed: 501 });   // the crossed repulsors
    // drone fire landing on the Expo: kiosks, lamp posts and paving going up all through the attack
    for (const [p, aim, k] of hits) { const dir = V(aim.x - p.x, 0, aim.z - p.z).normalize(); for (let te = 5 + k * 3.7; te < 57; te += 13 + hash(k) * 6) { const r = 25 + hash(te) * 25; booms.push({ te, x: p.x + dir.x * r + (hash(te + 1) - .5) * 8, y: .8, z: p.z + dir.z * r + (hash(te + 2) - .5) * 8, k: .5, seed: (te * 97 | 0) % 1000 }); } }
    const droneTag = new T.Object3D(); S.add(droneTag); S.labelObj('Hammer drones', droneTag, 3);
    const qTip = new T.Quaternion(), XA = V(1, 0, 0), dm4 = new T.Matrix4(), lc = new T.Color(), half = new T.Matrix4();
    const put = (b, m, blink) => {
      const i = b.n++; b.body.setMatrixAt(i, m);
      if (b.lit) { b.lit.setMatrixAt(i, m); const on = blink > 0 && Math.sin(blink * blink * 4) > 0; lc.set(on ? '#ff1a0a' : '#ffd8b0'); if (on) lc.multiplyScalar(1.8); b.lit.setColorAt(i, lc); }
    };
    function drawDrones(T) {
      for (const k in banks) banks[k].n = 0;
      capIM.count = 0;
      let tagged = false;
      for (const d of drones) {
        d.f(T, st);
        if (!st.alive) continue;
        E.set(st.pitch, st.yaw, st.roll, 'YXZ'); Q.setFromEuler(E); S3.setScalar(DS); dm4.compose(st.pos, Q, S3);
        if (st.half != null) {
          // cut through the chest: the lower half (legs, pelvis, waist) stands a beat, then buckles and falls
          // inward; the upper half (chest, arms, head) slides off backwards and lands on its back
          const h = st.half, a = d.slot.a, g0 = .27, hs = hash(d.cut * 7), W = DW[d.type], cy = (CUT - 1.25) * DS;
          const dl = .45 + hs * .5, fl = clamp((h - dl) / .8, 0, 1), th = PI / 2 * fl * fl - (fl === 1 ? Math.max(0, .12 * Math.sin((h - dl - .8) * 14) * Math.exp(-(h - dl - .8) * 5)) : 0);
          E.set(0, st.yaw, 0, 'YXZ'); Q.setFromEuler(E); qTip.setFromAxisAngle(XA, -th); Q.multiply(qTip);
          tA.set(st.pos.x, Math.max(g0, st.pos.y - DY - 4.9 * h * h) + .16 * Math.sin(th), st.pos.z);
          half.compose(tA, Q, S3); half.multiply(capL.makeTranslation(0, 1.25, 0));
          put(banks[d.type + ':hover:lo'], half, st.blink);
          const ci = capIM.count; if (ci < 31) { capM.copy(half).multiply(capL.compose(V(0, CUT - 1.25 - .02, 0), qCap.setFromAxisAngle(YA, hs * 9), V(.23 * W, .06, .2))); capIM.setMatrixAt(ci, capM); capIM.setColorAt(ci, heat(capC, h)); capIM.count++; }
          tC.setFromMatrixPosition(capM);
          // upper half: pivot at the cut, drops under gravity, tips back and comes to rest lying on the gravel
          const fu = clamp(h / .85, 0, 1), ez = 1 - (1 - fu) * (1 - fu), sg = hs < .5 ? -1 : 1, lie = g0 + .5 * DS;
          tB.set(st.pos.x - Math.sin(a) * (1.3 * ez + .3 * hs), Math.max(lie, st.pos.y + cy - .7 * h - 4.9 * h * h), st.pos.z - Math.cos(a) * (1.3 * ez + .3 * hs));
          E.set(.35 * ez, st.yaw + sg * .4 * ez, sg * 1.45 * ez, 'YXZ'); Q.setFromEuler(E);
          half.compose(tB, Q, S3); half.multiply(capL.makeTranslation(0, -(CUT - 1.25), 0));
          put(banks[d.type + ':hover:hi'], half, st.blink);
          const cj = capIM.count; if (cj < 31) { capM.copy(half).multiply(capL.compose(V(0, CUT - 1.25 - .04, -.02), qCap.setFromAxisAngle(YA, hs * 5 + 1), V(.27 * W, -.06, .19))); capIM.setMatrixAt(cj, capM); capIM.setColorAt(cj, heat(capC, h)); capIM.count++; }
          // sparks off the cut, then the glow of the hot faces
          if (h < .5) for (let j = 0; j < 6; j++) { const aa = hash(j + d.cut * 13) * TAU, sp = 2 + hash(j) * 3; fxA.s(st.pos.x + Math.cos(aa) * sp * h, st.pos.y + cy + 2 * h - 4.9 * h * h, st.pos.z + Math.sin(aa) * sp * h, Math.cos(aa) * .2, .1, Math.sin(aa) * .2, .05, 1, .7, .4, 1 - h * 2, 0); }
          if (h < 3.5) for (let j = 0; j < 4; j++) { const q = fract(h * 1.7 + j * .25 + hs), src = j % 2 ? tB : tC, aa = j * 1.9 + hs * 6; if (q < .5) fxA.p(src.x + Math.cos(aa) * .2, src.y - q * q * 6, src.z + Math.sin(aa) * .2, .07, 1, .65, .3, (1 - q * 2) * (1 - h / 3.5), 0); }
          if (h < 6) { const k = 1 - h / 6; fxA.p(tB.x, tB.y, tB.z, .9 * k + .3, 1, .5, .2, .55 * k, 0); fxA.p(tC.x, tC.y, tC.z, .8 * k + .25, 1, .5, .2, .5 * k, 0); }
          continue;
        }
        put(banks[d.type + ':' + st.pose], dm4, st.blink);
        // thrusters: boots (and the jet pack on Air Force drones)
        const dv = Math.min(4, vis(st.pos));
        if (st.pose === 'fly') { tB.set(-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch)); fxA.p(st.pos.x + tB.x * 1.4, st.pos.y + tB.y * 1.4, st.pos.z + tB.z * 1.4, 1.3 * dv, 1, .65, .35, .8, 0); fxA.s(st.pos.x + tB.x * 2.2 * dv, st.pos.y + tB.y * 2.2 * dv, st.pos.z + tB.z * 2.2 * dv, tB.x * 1.8 * dv, tB.y * 1.8 * dv, tB.z * 1.8 * dv, .4 * dv, 1, .5, .2, .45, 0); }
        else if (st.pos.y > DY + .4) { fxA.p(st.pos.x, st.pos.y - DY, st.pos.z, 1.2, 1, .7, .4, .7, 0); fxA.s(st.pos.x, st.pos.y - DY - .8, st.pos.z, 0, -1.2, 0, .45, 1, .55, .25, .5, 0); }
        if (st.fire) {
          const gx = st.pos.x + Math.sin(st.yaw) * .55, gz = st.pos.z + Math.cos(st.yaw) * .55, gy = st.pos.y + .15;
          tC.copy(st.fire).sub(tA.set(gx, gy, gz)); const L = tC.length(); tC.divideScalar(L);
          for (let k = 0; k < 3; k++) { const q = fract(T * 4 + k / 3 + d.die), dd = q * L; fxA.s(gx + tC.x * dd, gy + tC.y * dd, gz + tC.z * dd, tC.x * 2.2 * dv, tC.y * 2.2 * dv, tC.z * 2.2 * dv, .12 * dv, 1, .6, .3, .9, 0); }
          fxA.p(gx, gy, gz, .6, 1, .8, .4, .9 * hash(Math.floor(T * 30) + d.die), 0);
          if (st.fire.y < .5) fxA.p(st.fire.x + Math.sin(T * 13 + d.die) * 1.2, .4, st.fire.z, 1.6, 1, .7, .3, .6, 0);
        }
        if (!tagged && st.pose === 'fly' && T < 26) { droneTag.position.copy(st.pos); tagged = true; }
      }
      capIM.instanceMatrix.needsUpdate = true; capIM.instanceColor.needsUpdate = true;
      for (const k in banks) { const b = banks[k]; b.body.count = b.n; b.body.instanceMatrix.needsUpdate = true; if (b.lit) { b.lit.count = b.n; b.lit.instanceMatrix.needsUpdate = true; b.lit.instanceColor.needsUpdate = true; } }
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- explosions: fireball, sparks, debris, smoke, flash
    const lights = [0, 1, 2].map(() => { const l = new T.PointLight('#ff8a3a', 0, 70, 1.6); S.add(l); return l; });
    const nDeb = 10 * 10, debris = new T.InstancedMesh(new T.TetrahedronGeometry(.22, 0), std('#3a3d42', .45, .75), nDeb); debris.castShadow = true; debris.frustumCulled = false; S.add(debris);
    const dirs = [];
    for (let i = 0; i < 48; i++) { const a = hash(i) * TAU, c = hash(i + 50) * 2 - 1, s = Math.sqrt(1 - c * c); dirs.push([Math.cos(a) * s, c, Math.sin(a) * s]); }
    const m4 = new T.Matrix4();
    function drawBooms(T) {
      let li = 0, di = 0;
      lights.forEach(l => { l.intensity = 0; });
      const live = booms.map(b => [b, ((T - b.te) % PER + PER) % PER]).filter(([, a]) => a < 8).sort((p, q) => p[1] - q[1]);
      for (const [b, a] of live) {
        const k = b.k, sd = b.seed;
        if (a < 1.3 && li < lights.length) { const l = lights[li++]; l.position.set(b.x, b.y + 2, b.z); l.intensity = 9 * k * Math.pow(1 - a / 1.3, 2); }
        if (a < .14) fxA.p(b.x, b.y, b.z, (5 + a * 60) * Math.sqrt(k), 1, .9, .7, (1 - a / .14) * .8, 0);
        if (a < .45) fxA.p(b.x, b.y, b.z, (4 + a * 40) * k, 1, .5, .2, .3 * (1 - a / .45), 3);
        if (a < 1.6) for (let j = 0; j < 9; j++) {
          const d = dirs[(j * 5 + sd) % 48 | 0], e = Math.sqrt(a) * 4.5 * k, life = a / 1.6;
          fxA.p(b.x + d[0] * e, b.y + d[1] * e * .7 + a * 3, b.z + d[2] * e, (2.5 + 9 * Math.sqrt(life)) * k, 1, clamp(.78 - life * .9, .16, 1), clamp(.36 - life * 1.2, .02, 1), Math.pow(1 - life, 1.4) * (j < 2 ? .9 : .55), 1, hash(j + sd));
          if (j < 6 && a > .08) fxS.p(b.x + d[0] * e * 1.1, b.y + d[1] * e * .7 + a * 3.4, b.z + d[2] * e * 1.1, (3 + 10 * Math.sqrt(life)) * k, .32 - life * .2, .1, .04, .55 * (1 - life), 1, hash(j + sd + 1));
        }
        if (a < 1.8) for (let j = 0; j < 22; j++) {
          const d = dirs[(j * 7 + sd + 3) % 48 | 0], sp = (12 + hash(j + sd) * 14) * k, vx = d[0] * sp, vy = d[1] * sp + 5, vz = d[2] * sp;
          const py = b.y + vy * a - 4.9 * a * a; if (py < 0) continue;
          fxA.s(b.x + vx * a, py, b.z + vz * a, vx * .03, (vy - 9.8 * a) * .03, vz * .03, .14, 1, .7, .3, 1 - a / 1.8, 0);
        }
        if (a < 3.2 && di < nDeb - 10) for (let j = 0; j < 10; j++) {
          const d = dirs[(j * 3 + sd + 11) % 48 | 0], sp = (6 + hash(j + sd + 2) * 8) * k;
          let py = b.y + (d[1] * sp + 4) * a - 4.9 * a * a; if (py < .15) py = .15;
          E.set(a * 5 + j, a * 3, j); Q.setFromEuler(E); P3.set(b.x + d[0] * sp * a, py, b.z + d[2] * sp * a); S3.setScalar(.6 + hash(j) * 1.2);
          m4.compose(P3, Q, S3); debris.setMatrixAt(di++, m4);
        }
        if (a > .12) for (let j = 0; j < 7; j++) {
          const d = dirs[(j * 11 + sd + 5) % 48 | 0], life = (a - .12) / 7.5; if (life > 1) continue;
          const glow = clamp(1 - a / 1.2, 0, 1);
          fxS.p(b.x + d[0] * 3 * k * Math.sqrt(life * 4) + a * 1.5, b.y + d[1] * 2 + a * 3, b.z + d[2] * 3 * k * Math.sqrt(life * 4), (5 + 18 * Math.sqrt(life)) * k,
            .1 + glow * .55, .09 + glow * .22, .09 + glow * .05, .75 * sm(0, .05, life) * (1 - life), 2, hash(j + sd) + a * .02);
        }
      }
      debris.count = di; debris.instanceMatrix.needsUpdate = true;
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- burning wreckage, pavilion fires and smoke
    function drawFires(t) {
      for (const [x, y, z, s] of fires) {
        for (let k = 0; k < 10; k++) { const q = fract(t * .9 + k / 10); fxA.p(x + Math.sin(k * 5 + t) * 1.4 * s, y + q * 4 * s, z + Math.cos(k * 4) * 1.2 * s, (3.2 - q * 2.2) * s, 1, .45, .12, .75 * (1 - q), 1, hash(k + 9)); }
        fxA.p(x, y + 1, z, 10 * s, 1, .4, .1, .28 + .08 * Math.sin(t * 9 + x), 0);
        for (let k = 0; k < 8; k++) { const q = fract(t * .06 + k / 8); fxS.p(x + Math.sin(k * 7) * 2 - q * 6, y + 3 + q * 50 * s, z + Math.cos(k * 3) * 2 - q * 8, (5 + q * 22) * s, .08, .08, .09, .55 * Math.sin(q * PI), 2, hash(k)); }
      }
    }
    await SC._h.pause();
    // burning kiosks on the plaza where drones have hit
    plaza.slice(0, 4).forEach((p, k) => fires.push([p.x + Math.sin(k * 2) * 14, .4, p.z + Math.cos(k * 2) * 14, .55]));
    const fireLights = fires.slice(0, 4).map(([x, y, z, s]) => { const l = new T.PointLight('#ff7a2a', 2.5 * s, 30 * s, 1.6); l.position.set(x, y + 2, z); S.add(l); return l; });

    await SC._h.pause();
    // ---------------------------------------------------------------- the boy in the toy Iron Man mask
    let kid = null;
    if (window.CH) {
      kid = CH.figure(S, 'civilian', KID.x, KID.z, { pose: 'gesture', scale: .69, outfit: 'casual', ry: Math.atan2(KD.x - KID.x, KD.z - KID.z) });
      kid.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(kid), hy = bb.max.y - .1;
      const mask = new T.Group(); mask.position.set(KID.x, hy, KID.z); mask.rotation.y = kid.rotation.y; S.add(mask);
      const red = std('#b3121c', .35, .3), gold = std('#d8a447', .3, .5);
      const hm = new T.Mesh(SPH, red); hm.scale.set(.11, .125, .12); mask.add(hm);
      const fp = new T.Mesh(SPH, gold); fp.scale.set(.085, .1, .05); fp.position.set(0, -.01, .09); mask.add(fp);
      for (const s of sides) { const e = new T.Mesh(BOX, K.emis('#dff6ff', 2)); e.scale.set(.03, .008, .01); e.position.set(s * .032, .025, .135); mask.add(e); }
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- crowd (characters.js civilians, baked; same figure as the heroes)
    {
      // where people are: round the pool and on the plaza, down the avenues, out of the hall; all running from the drones
      const avoid = (x, z) => near(x, z, 49) || Math.hypot(x - DOME[0], z - DOME[1]) < DR + 1.5 || Math.hypot(x - KID.x, z - KID.z) < 6 || Math.hypot(x - KCAM.x, z - KCAM.z) < 9;
      const nearest = (x, z) => { let b = null, bd = 1e9; for (const p of plaza) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return [b, bd]; };
      while (people.length < 680) {
        let x, z; const k = R();
        if (k < .5) { const a = R() * TAU, d = 50 + R() * 44; x = ux + Math.sin(a) * d; z = uz + Math.cos(a) * d; }
        else { const a = AV[(R() * 8) | 0], d = 95 + R() * 150, o = (R() - .5) * 16; x = ux + Math.sin(a) * d + Math.cos(a) * o; z = uz + Math.cos(a) * d - Math.sin(a) * o; }
        if (avoid(x, z)) continue;
        const [p, pd] = nearest(x, z);
        const a = (pd < 45 ? Math.atan2(x - p.x, z - p.z) : Math.atan2(x - ux, z - uz)) + (R() - .5) * .9, L = 16 + R() * 26;
        if ([.33, .66, 1].some(q => near(x + Math.sin(a) * L * q, z + Math.cos(a) * L * q, 49) || Math.hypot(x + Math.sin(a) * L * q - DOME[0], z + Math.cos(a) * L * q - DOME[1]) < DR + 1.5)) continue;
        people.push({ x, z, a, sp: 3 + R() * 2.4, L, ph: R() * 40, still: R() < .1 ? 1 + (R() * 3 | 0) : 0 });
      }
      // a few near the boy, frozen or running past (as in the film, the crowd scatters round him)
      for (let i = 0; i < 14; i++) { const a = KAZ + (R() - .5) * .5, d = 76 + R() * 14, p = PO(a, d); if (Math.hypot(p.x - KID.x, p.z - KID.z) < 3.5 || Math.hypot(p.x - KCAM.x, p.z - KCAM.z) < 6) continue; people.push({ x: p.x, z: p.z, a: a + (R() < .5 ? 1.4 : -1.4), sp: 3.5 + R() * 2, L: 22, ph: R() * 20, still: i < 4 ? 1 + (i % 3) : 0 }); }
      // one baked body per outfit: shirt, trousers and hair recoloured, skin tone varied by the figure's own seed
      const OUTFITS = [['#2e4a6b', '#24314c', '#1a1410', 11, 3], ['#8f2c2c', '#1c1d21', '#3b2a1e', 23, 7], ['#d9d4c8', '#6b6150', '#704834', 41, 13], ['#3b3f47', '#3a4a66', '#1a1410', 67, 29], ['#55603f', '#2a2c30', '#b08a50', 83, 31], ['#6a4c7a', '#24314c', '#2a201a', 5, 47]], NV = OUTFITS.length, NF = 6;
      const STILL = ['crouch', 'watch', 'stand'];
      const LOD = [[.036, 26], [.085, 80], [.15, 1e9]], NL = LOD.length;
      const mat0 = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
      const banksC = [];   // [lod][variant*NF+frame | NV*NF+still]
      for (let l = 0; l < NL; l++) banksC.push([]);
      const cap = new Array(NV * NF + STILL.length).fill(0);
      people.forEach((p, i) => { p.v = i % NV; p.k = p.still ? NV * NF + p.still - 1 : -1; p.tint = .78 + hash(i * 3.1) * .4; });
      for (const p of people) { if (p.k >= 0) cap[p.k]++; else for (let f2 = 0; f2 < NF; f2++) cap[p.v * NF + f2]++; }
      const mk = (geo, n, l) => { const m = new T.InstancedMesh(geo, mat0, Math.max(1, n)); m.count = 0; m.frustumCulled = false; m.castShadow = l === 0; m.receiveShadow = true; m.setColorAt(0, WHITE); S.add(m); return m; };
      for (let v = 0; v < NV; v++) for (let f2 = 0; f2 < NF; f2++) {
        await SC._h.pause();
        const [sh, lg, hr, sx, sz] = OUTFITS[v], map = { e4e0d8: sh, '161922': lg, '3d5577': lg, '704834': hr }, ph = f2 / NF * TAU / 7;
        // Near level from the full figure, far levels from its light build.
        const g = bakeFig('civilian', sx, sz, { pose: 'run', outfit: 'casual', lod: 0 }, ph, map), gl = bakeFig('civilian', sx, sz, { pose: 'run', outfit: 'casual', lod: 1 }, ph, map);
        LOD.forEach(([c], l) => { banksC[l][v * NF + f2] = mk(thin(l ? gl : g, c), cap[v * NF + f2], l); });
        g.dispose(); gl.dispose();
      }
      await SC._h.pause();
      STILL.forEach((pose, s) => { const lg = ['#24314c', '#1c1d21', '#6b6150'][s], map = { e4e0d8: ['#a8323a', '#e0dcd2', '#2b3f5c'][s], '161922': lg, '3d5577': lg }, at = [7 + s * 13, 5 + s * 3];
        const g = bakeFig('civilian', ...at, { pose, outfit: 'casual', lod: 0 }, .4, map), gl = bakeFig('civilian', ...at, { pose, outfit: 'casual', lod: 1 }, .4, map);
        LOD.forEach(([c], l) => { banksC[l][NV * NF + s] = mk(thin(l ? gl : g, c), cap[NV * NF + s], l); }); g.dispose(); gl.dispose(); });
      const all = banksC.flat(), cm = new T.Matrix4(), cc = new T.Color();
      let camP = V(ux, 60, uz + 200);
      const segD = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, q = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a.x - dx * q, z - a.z - dz * q); };
      const crowd = (t, cam) => {
        if (cam) camP = cam.position;
        for (const m of all) m.count = 0;
        const fr = Math.floor(t * 7 / TAU * NF);
        for (let i = 0; i < people.length; i++) {
          const p = people[i];
          let x = p.x, z = p.z, k = p.k;
          if (k < 0) { const d = (p.ph + t * p.sp) % p.L; x += Math.sin(p.a) * d; z += Math.cos(p.a) * d; k = p.v * NF + ((fr + (i * 7)) % NF); }
          if (S.stillEye && (segD(x, z, S.stillEye, IMK) < 1.8 || segD(x, z, S.stillEye, KD) < 1.8 || segD(x, z, S.stillEye, WMS) < 2 || segD(x, z, IMK, WMS) < 2.2)) continue;   // nobody across the still's sight line
          const dd = Math.sqrt((x - camP.x) ** 2 + (z - camP.z) ** 2 + camP.y * camP.y), l = dd < LOD[0][1] ? 0 : dd < LOD[1][1] ? 1 : 2, m = banksC[l][k];
          E.set(0, p.a, 0); Q.setFromEuler(E); P3.set(x, 0, z); S3.set(1, 1, 1); cm.compose(P3, Q, S3);
          const j = m.count++; m.setMatrixAt(j, cm); m.setColorAt(j, cc.setScalar(p.tint));
        }
        for (const m of all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      };
      S._expoCrowd = crowd;
    }

    await SC._h.pause();
    // ---------------------------------------------------------------- per frame: heroes, fights, drones, explosions
    const imP = V(), imQ = V(), wmP = V(), wmQ = V(), fw = V();
    const thrust = (H, dir, s) => { s *= vis(H.g.position); for (const m of H.cur.userData.mk.feet) { m.getWorldPosition(tA); fxA.p(tA.x, tA.y, tA.z, .7 * s, 1, .95, .85, .95, 0); fxA.s(tA.x + dir.x * .6 * s, tA.y + dir.y * .6 * s, tA.z + dir.z * .6 * s, dir.x * 1.2 * s, dir.y * 1.2 * s, dir.z * 1.2 * s, .32 * s, .7, .85, 1, .8, 0); fxA.p(tA.x + dir.x * .9 * s, tA.y + dir.y * .9 * s, tA.z + dir.z * .9 * s, 1.6 * s, 1, .55, .25, .22, 0); } };
    const beam = (from, to, w, r, g, b, a = .95) => { tC.copy(to).sub(from); fxA.s(from.x + tC.x / 2, from.y + tC.y / 2, from.z + tC.z / 2, tC.x, tC.y, tC.z, w, r, g, b, a, 0); fxA.p(to.x, to.y, to.z, w * 6, r, g, b, a * .8, 0); fxA.p(from.x, from.y, from.z, w * 4, r, g, b, a, 0); };
    await SC._h.pause();
    // pose a hero: flying (horizontal, along its velocity) when fast, else upright facing `face`
    function place(H, p, q, T, face, upright, lean = 0) {
      fw.copy(p).sub(q); const spd = fw.length() / .05;
      if (spd > 7 && !upright) {
        H.set('fly'); fw.normalize(); const yaw = Math.atan2(fw.x, fw.z), pitch = -Math.asin(clamp(fw.y, -1, 1));
        const ud = H.g.userData, bank = clamp(((((ud.yaw0 ?? yaw) - yaw) + PI * 3) % TAU - PI) * 12, -.7, .7); ud.bank = (ud.bank || 0) * .85 + bank * .15; ud.yaw0 = yaw;
        H.g.position.copy(p); E.set(pitch, yaw, ud.bank, 'YXZ'); H.g.quaternion.setFromEuler(E);
        thrust(H, fw.clone().negate(), 1);
      } else {
        H.set(upright || 'hover'); H.g.position.copy(p);
        const yaw = face ? Math.atan2(face.x - p.x, face.z - p.z) : (H.g.userData.yawU ?? 0); H.g.userData.yawU = yaw;
        E.set(lean, yaw, 0, 'YXZ'); H.g.quaternion.setFromEuler(E);
        if (p.y > .3) thrust(H, V(0, -1, 0), .9);
      }
      return spd;
    }
    const fireFrom = H => (H.cur.userData.fire || H.cur.userData.mk.hands[0]).getWorldPosition(V());
    let lastT = -1;
    sims.push((T, t) => {
      imAt(T, imP); imAt(T - .05, imQ); wmAt(T, wmP); wmAt(T - .05, wmQ);
      drawDrones(T);
      // ---- Iron Man
      let imFace = null, imPose = null;
      if (win(T, 9.9, 13.4)) { imFace = KD; imPose = T > 10.6 && T < 12.2 ? 'blast' : null; }
      const inGarden = win(T, 31.1, 60.2);
      const rt = Math.floor((T - 33) / 1.6), ti = ((rt % 6) + 6) % 6;
      if (inGarden) {
        imPose = 'blast';
        if (T < 44.2) imFace = ring[ti * 2].p; else if (T < 45.6) { imPose = 'hover'; const a = laserA0 + clamp((T - LZ) / LSPAN, 0, 1) * PI; imFace = GCU.clone().add(V(Math.sin(a), 0, Math.cos(a))); }
        else if (T < 57.4) imFace = WL0; else imFace = GCU.clone().addScaledVector(side, -6);
      }
      place(IM, imP, imQ, T, imFace, imPose);
      // ---- War Machine
      let wmFace = null, wmPose = null;
      if (win(T, 9.4, 14.6)) wmFace = imP;
      if (K.still) { wmFace = WD; wmPose = 'fight'; }
      if (win(T, 31.7, 60.2)) {
        wmPose = T > 44.2 && T < 45.9 ? 'crouch' : 'fight';
        wmFace = T < 44.2 ? ring[ti * 2 + 1].p : T < 57.4 && T > 47 ? WL0 : GCU.clone().addScaledVector(side, 6);
      }
      place(WM, wmP, wmQ, T, wmFace, wmPose, wmPose ? 0 : .12);
      if (WM.cur.userData.barrels) WM.cur.userData.barrels.rotation.z += .7;
      imL.position.copy(imP).add(V(0, 2.5, 0)); wmL.position.copy(wmP).add(V(0, 2.5, 0));
      const vi = vis(imP), vw = vis(wmP);
      IM.cur.userData.mk.chest.getWorldPosition(tA); fxA.p(tA.x, tA.y, tA.z, .5 * vi, .7, .92, 1, .9, 0);
      for (const m of IM.cur.userData.mk.hands) { m.getWorldPosition(tA); fxA.p(tA.x, tA.y, tA.z, .35, .75, .9, 1, .8, 0); }
      WM.cur.userData.mk.chest.getWorldPosition(tA); fxA.p(tA.x, tA.y, tA.z, .4 * vw, .8, .92, 1, .8, 0);
      // trail behind Iron Man when he is moving fast (reads in the wide shots)
      if (IM.cur === IM.vars.fly) for (let k = 1; k < 22; k++) { imAt(T - k * .025, tB); fxA.p(tB.x, tB.y, tB.z, (.9 - k * .03) * vi, .75, .85, 1, .3 * (1 - k / 22), 0); }
      if (WM.cur === WM.vars.fly) for (let k = 1; k < 14; k++) { wmAt(T - k * .025, tB); fxA.p(tB.x, tB.y, tB.z, (.8 - k * .04) * vw, 1, .8, .6, .22 * (1 - k / 14), 0); }
      // ---- War Machine's minigun: at Iron Man while hijacked, at the ring and Whiplash once freed
      const mg = WM.cur.userData.mk.muzzle;
      let wmTgt = null;
      if ((win(T, 2, 8) || win(T, 16, 25.5)) && fract(T * .5) < .55) wmTgt = imP.clone().add(V((hash(Math.floor(T * 3)) - .5) * 6, (hash(Math.floor(T * 3) + 1) - .5) * 4, 0));
      if (win(T, 34, 44.2) && fract(T * .6) < .6) wmTgt = ring[ti * 2 + 1].p.clone().setY(1.6);
      if (win(T, 50, 56) && fract(T * .9) < .4) wmTgt = WL0.clone().setY(1.4);
      if (K.still) wmTgt = WD;
      if (mg && wmTgt) {
        WM.cur.userData.barrels.rotation.z += 1.6; mg.getWorldPosition(tA);
        fxA.p(tA.x, tA.y, tA.z, .8 + .6 * hash(Math.floor(t * 40)), 1, .85, .45, .95, 0, hash(Math.floor(t * 40)));
        tC.copy(wmTgt).sub(tA); const L = tC.length(); tC.divideScalar(L);
        for (let k = 0; k < 9; k++) { const q = fract(t * 6 + k / 9), d = q * L, j = (hash(k + Math.floor(t * 6)) - .5) * .02 * d; fxA.s(tA.x + tC.x * d + j, tA.y + tC.y * d, tA.z + tC.z * d - j, tC.x * 2.5, tC.y * 2.5, tC.z * 2.5, .1, 1, .8, .35, .95, 0); }
        fxA.p(wmTgt.x + (hash(Math.floor(t * 30)) - .5) * 1.2, wmTgt.y, wmTgt.z, 1.2, 1, .8, .4, .9 * hash(Math.floor(t * 23)), 0);
      }
      // ---- Iron Man's repulsors
      const rep = to => { const fr = fireFrom(IM); beam(fr, to, .22, .8, .93, 1); beam(fr, to, .07, 1, 1, 1); };
      if (win(T, 11.1, 11.7)) rep(V(KD.x, 1.7, KD.z));
      for (const d of victims) if (win(T, d.die - .45, d.die)) { d.f(T, st); if (st.alive) rep(st.pos.clone()); }
      if (win(T, 34, 44.2) && fract(T * .8) < .3) rep(ring[ti * 2].p.clone().setY(1.7));
      if (win(T, 50, 56) && fract(T * .7) < .25) rep(WL0.clone().setY(1.5));
      if (win(T, 56.2, 57.35)) { const to = WL0.clone().setY(1.4); beam(fireFrom(IM), to, .3, .75, .9, 1); WM.cur.userData.mk.hands.forEach(h => beam(h.getWorldPosition(V()), to, .25, .75, .9, 1)); }
      // ---- the laser
      if (win(T, LZ, LZ + LSPAN)) {
        const a = laserA0 + (T - LZ) / LSPAN * PI;
        for (const s of [0, PI]) { IM.cur.userData.mk.hands[s ? 1 : 0].getWorldPosition(tA); const to = V(GCU.x + Math.sin(a + s) * 11, 1.2 * DS + .25, GCU.z + Math.cos(a + s) * 11); beam(tA, to, .09, 1, .35, .45, 1); }
      }
      // ---- Whiplash: drops in through the dome, whips, is blasted
      const wDrop = sm(47.4, 49, T);
      WH.g.visible = T > 47.4 && T < 66;
      if (WH.g.visible) {
        WH.g.position.copy(WL0).setY((1 - wDrop) * 34);
        const yaw = Math.atan2(GCU.x - WL0.x, GCU.z - WL0.z), down = sm(57.3, 58.4, T);
        E.set(-.5 * down, yaw, .2 * down, 'YXZ'); WH.g.quaternion.setFromEuler(E); WH.g.position.y -= .5 * down;
        WH.cur.userData.mk.chest.getWorldPosition(tA); fxA.p(tA.x, tA.y, tA.z, .8 * (1 - down * .8), .7, .9, 1, .9, 0);
        if (wDrop < 1) { fxA.p(WH.g.position.x, WH.g.position.y, WH.g.position.z, 1.2, 1, .7, .4, .6, 0); }
        if (win(T, 49.2, 57.3)) WH.cur.userData.mk.hands.forEach((m, hi) => {
          m.getWorldPosition(tA);
          const target = (Math.floor((T - 49.2) / 1.6) + hi) % 2 ? imP : wmP, ph = fract((T - 49.2) / 1.6 + hi * .5);
          const reach = Math.sin(ph * PI), tipX = tA.x + (target.x - tA.x) * reach * .95, tipZ = tA.z + (target.z - tA.z) * reach * .95;
          let px = tA.x, py = tA.y, pz = tA.z;
          for (let k = 1; k < 34; k++) {
            const q = k / 33, sway = Math.sin(q * 7 - t * 12 + hi * 2) * (1 - reach * .7) * 1.8 * q, jit = (hash(k + Math.floor(t * 24)) - .5) * .12;
            const x = tA.x + (tipX - tA.x) * q + side.x * sway + jit, z = tA.z + (tipZ - tA.z) * q + side.z * sway - jit;
            const y = Math.max(.12, tA.y + (1.1 - tA.y) * q + Math.sin(q * PI) * 1.6 * (1 - reach * .6) + jit);
            fxA.s((x + px) / 2, (y + py) / 2, (z + pz) / 2, x - px, y - py, z - pz, .07, 1, .97, .9, 1, 0);
            fxA.s((x + px) / 2, (y + py) / 2, (z + pz) / 2, x - px, y - py, z - pz, .3, .45, .65, 1, .55, 0);
            if (k % 4 === 0) fxA.p(x, y, z, 1.2, .4, .6, 1, .3, 0);
            px = x; py = y; pz = z;
          }
          if (reach > .85) fxA.p(tipX, 1.2, tipZ, 2.5, .6, .8, 1, .7, 0);
        });
      }
      drawBooms(T);
      drawFires(t);
      fireLights.forEach((l, i) => { l.intensity = 2.2 * (.85 + .15 * Math.sin(t * 11 + i * 2)); });
      lastT = T;
    });

    await SC._h.pause();
    // ---------------------------------------------------------------- fireworks over the Expo (the show was on when the attack began)
    {
      const cols = [[1, .25, .2], [1, .8, .35], [1, 1, 1], [.4, .6, 1], [.4, 1, .5], [1, .45, .9]];
      const sites = [at(330, -120), at(360, 40), at(300, 170), at(420, -10), at(260, -250), at(250, 250)];
      const N = 6, per = 4.6;
      sims.push((T, t) => {
        for (let k = 0; k < N; k++) {
          const q = t / per + k / N, cyc = Math.floor(q), a = (q - cyc) * per, sd = cyc * 31 + k * 7;
          const s = sites[(cyc + k) % sites.length], bx = s[0] + (hash(sd) - .5) * 80, bz = s[1] + (hash(sd + 1) - .5) * 80, by = 120 + hash(sd + 2) * 70;
          const col = cols[(sd >> 1) % cols.length], col2 = cols[(sd + 3) % cols.length];
          if (a < 1.3) { const y = by * Math.sin(a / 1.3 * PI / 2); fxA.s(bx, y, bz, 0, 6, 0, .6, 1, .75, .4, .8, 0); fxA.p(bx, y, bz, 2.5, 1, .85, .5, .9, 0); continue; }
          const b = a - 1.3; if (b > 3) continue;
          if (b < .15) fxA.p(bx, by, bz, 50, col[0], col[1], col[2], .5 * (1 - b / .15), 0);
          const n = 100, sp = 42 + hash(sd + 4) * 24, drag = 1.6, e = (1 - Math.exp(-drag * b)) / drag, fade = Math.pow(1 - b / 3, 1.3);
          for (let i = 0; i < n; i++) {
            const az = hash(i + sd) * TAU, cz = hash(i * 3 + sd) * 2 - 1, ss = Math.sqrt(1 - cz * cz), c = i % 3 ? col : col2;
            const vx = Math.cos(az) * ss * sp, vy = cz * sp, vz = Math.sin(az) * ss * sp;
            const x = bx + vx * e, y = by + vy * e - 4 * b * b, z = bz + vz * e, vel = Math.exp(-drag * b);
            fxA.s(x, y, z, vx * vel * .2, vy * vel * .2 - b * .8, vz * vel * .2, 2.2, c[0], c[1], c[2], fade * (.6 + .4 * Math.sin(t * 30 + i)), 0);
            if (i % 4 === 0) fxA.p(x, y, z, 7, c[0], c[1], c[2], fade * .3, 0);
          }
        }
      });
    }
    {
      const pts = [];
      for (let i = 0; i < 22; i++) { const a = hash(i) * TAU, d = 50 + hash(i + 1) * 220; pts.push([ux + Math.sin(a) * d, 14 + hash(i + 2) * 40, uz + Math.cos(a) * d]); }
      K.haze(S, pts, '#3a4766', 130, .12);
    }
    S.label('Unisphere', ux, US.cy + 24, uz);

    await SC._h.pause();
    // ---------------------------------------------------------------- camera: planned loop, in step with the action
    const narrow = window.innerWidth < 760, Rc = narrow ? 240 : 175, WT = V(ux + f[0] * 25, 26, uz + f[1] * 25);
    const WP = V(WT.x - f[0] * Rc, narrow ? 70 : 58, WT.z - f[1] * Rc), WF = narrow ? 52 : 46;
    S.cam = cam(WP.toArray(), WT.toArray(), WF);
    S.camPlanned = true; S.swing = 1e-6;
    const C = { p: V(), q: V(), fov: 46 }, A = { p: V(), q: V(), fov: 0 }, Bc = { p: V(), q: V(), fov: 0 };
    const wide = (T, o) => { const a = Math.sin(T / PER * TAU) * .22, dx = WP.x - WT.x, dz = WP.z - WT.z; o.p.set(WT.x + dx * Math.cos(a) + dz * Math.sin(a), WP.y, WT.z - dx * Math.sin(a) + dz * Math.cos(a)); o.q.copy(WT); o.fov = WF; return o; };
    const kidCam = (T, o) => { o.p.copy(KCAM); o.q.copy(KAIM); o.fov = 40; return o; };
    const chaseCam = (T, o) => {
      imAt(T, tA); imAt(T - .3, tB); const v = tA.clone().sub(tB).normalize(), out = V(tA.x - ux, 0, tA.z - uz).normalize();
      o.p.copy(tA).addScaledVector(v, -7).addScaledVector(out, 6.5).add(V(0, 2.2, 0)); if (o.p.y < 1.5) o.p.y = 1.5;
      o.q.copy(tA).addScaledVector(v, 3).addScaledVector(out, -1.5); o.fov = 50; return o;
    };
    await SC._h.pause();
    // wide-to-medium tracking shot: Iron Man and War Machine side by side over the plaza, Expo behind them
    const pairCam = (T, o) => {
      imAt(T, tA); wmAt(T, tB); const mid = tA.clone().lerp(tB, .45); imAt(T - .3, tC); wmAt(T - .3, tD); const v = mid.clone().sub(tC.lerp(tD, .45)).setY(0).normalize();
      const out = V(mid.x - ux, 0, mid.z - uz).normalize(); out.addScaledVector(v, -out.dot(v)).normalize();
      const sep = tA.distanceTo(tB), back = 12.5 + Math.min(10, Math.max(0, sep - 5) * .8);
      o.p.copy(mid).addScaledVector(out, back).addScaledVector(v, -2).add(V(0, 1.5, 0)); if (o.p.y < 2) o.p.y = 2;
      o.q.copy(mid).addScaledVector(v, 1); o.fov = 36; return o;
    };
    const openCam = (T, o) => {
      imAt(T, tA); wmAt(T, tB); const mid = tA.clone().lerp(tB, .5); imAt(T - .3, tC); wmAt(T - .3, tD); const v = mid.clone().sub(tC.lerp(tD, .5)).setY(0).normalize();
      const out = V(mid.x - ux, 0, mid.z - uz).normalize(); out.addScaledVector(v, -out.dot(v)).normalize();
      o.p.copy(mid).addScaledVector(v, -6).addScaledVector(out, 11).add(V(0, 2, 0));
      o.q.copy(mid).addScaledVector(v, 1.5).add(V(0, -.8, 0)); o.fov = 40; return o;
    };
    const gardenCam = (T, o) => {
      const a = Math.atan2(toU.x, toU.z) + .9 + (T - 31) * .085;
      o.p.set(GCU.x + Math.sin(a) * 12.5, 5.6, GCU.z + Math.cos(a) * 12.5); o.q.copy(GCU).setY(.9);
      if (T > 47 && T < 49.5) o.q.y += (1 - sm(47.5, 49.2, T)) * 6;
      o.fov = 48; return o;
    };
    const mix = (a, b, w) => { C.p.copy(a.p).lerp(b.p, w); C.q.copy(a.q).lerp(b.q, w); C.fov = a.fov + (b.fov - a.fov) * w; return C; };
    const SEQ = [[0, wide], [1.8, openCam], [7.6, kidCam], [13.5, chaseCam], [23.4, pairCam], [29.4, gardenCam], [58.6, wide]], BL = [2, 2.2, 1.8, 1.8, 1.6, 2.6, 7.4];
    function camAt(T) {
      let i = SEQ.length - 1; for (let j = 0; j < SEQ.length; j++) if (SEQ[j][0] <= T) i = j;
      const [t0, fn] = SEQ[i], prev = SEQ[(i + SEQ.length - 1) % SEQ.length][1], w = sm(0, 1, (T - t0) / BL[i]);
      return w >= 1 ? (fn(T, A), C.p.copy(A.p), C.q.copy(A.q), C.fov = A.fov, C) : mix(prev(T, Bc), fn(T, A), w);
    }
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prevCull = S.cull;
    S.cull = camera => {
      const v = window.NYC && NYC.views && NYC.views.find(v => v.cam === camera && v.S === S);
      if (v && v.controls && (PIN != null || (v.swing && !reduce))) {
        if (!v._expoOn) { v._expoOn = true; v.controls.minDistance = 2; }
        const o = camAt(clock(S.t));
        v.controls.target.copy(o.q); camera.position.copy(o.p); camera.lookAt(o.q); if (camera.fov !== o.fov) { camera.fov = o.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
      } else if (v) v._expoOn = false;
      camPos.copy(camera.position);
      S._expoCrowd && S._expoCrowd(S.t, camera);
      prevCull && prevCull(camera);
    };
    // the still's frame: turn round the Unisphere from the boy (radians), height, distance from the Unisphere
    S.frameAt = (da, y, r) => PO(KAZ + da, r, y).toArray();
    if (K.still) {
      // One frame: the boy in the toy mask with his hand up at the drone that has landed in front of him, Iron Man
      // down behind him with the repulsor already through it, War Machine's gun on the next one, the crowd
      // running out past the camera and the Unisphere lit over all of it.
      S.still = 11.45; S.stillFrom = 9; S.maxPolar = PI * .68;
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? cam(S.frameAt(.002, 1.45, 91.5), S.frameAt(.003, 3.6, 78), 62) : cam(S.frameAt(0, 1.5, 88.8), S.frameAt(.02, 2.8, 78.1), 46);
      S.stillEye = PO(KAZ, 89.4);
      // their fire, drawn large enough to read from the plaza
      sims.push(T => { for (const [p, aim] of stillShots) { tC.copy(aim).sub(p); const L = tC.length(); tC.divideScalar(L);
        for (let j = 0; j < 7; j++) { const d = (j + .5) / 7 * L; fxA.s(p.x + tC.x * d, p.y + tC.y * d, p.z + tC.z * d, tC.x * 2.4, tC.y * 2.4, tC.z * 2.4, .26, 1, .66, .3, .95, 0); }
        fxA.p(p.x + tC.x * .6, p.y + tC.y * .6, p.z + tC.z * .6, 1.1, 1, .8, .45, .9, 0); if (aim.y < .5) fxA.p(aim.x, .35, aim.z, 1.8, 1, .7, .3, .7, 0); } });
      S.orbit = { az: [-.5, .5], dist: [.5, 1.6], polar: [1.2, PI * .62] };
      if (window.STK) { await SC._h.pause(); stillPlaza(S, PO, KAZ, GY + .13); }
    }
  };

  // The plaza on this side of the Unisphere at the frozen moment. Polar frame: da radians round from the boy, r metres out.
  function stillPlaza(S, PO, KAZ, y0) {
    const k = STK.kit(S, { seed: 2010 }), rnd = k.rnd, c = PO(KAZ, 80);
    k.push(c.x, y0, c.z, KAZ);   // local +z points out from the Unisphere (toward the camera), +x round to the right
    // what a fairground crowd drops when it runs: programmes, cups, bags, a pushchair on its side, balloons let go
    k.papers(0, 2, 12, 70); k.papers(6, -6, 9, 30);
    for (let i = 0; i < 26; i++) { const x = rnd(-11, 12), z = rnd(-9, 9), t = i % 4;
      if (t === 0) { k.cyl('matte', k.pick(['#e8e4da', '#c8281e', '#2a5fa8']), x, .04, z, .04, .13, 8, PI / 2, rnd(3)); k.disc('#2a2520', x + .14, z + .1, rnd(.12, .3), .012); }
      else if (t === 1) k.box('matte', k.pick(['#b3121c', '#e8e4da', '#1f3f7a']), x, 0, z, .32, rnd(.04, .3), .12, rnd(3));
      else if (t === 2) k.box('paint', k.pick(['#d8a447', '#b3121c']), x, 0, z, .2, .06, .2, rnd(3));
      else k.box('matte', '#d9d2c2', x, 0, z, .3, .012, .21, rnd(3)); }
    k.push(-3.6, 0, 3.4, .7, 1, 0, PI / 2 - .15); k.box('matte', '#27313f', 0, .3, 0, .5, .5, .8); k.rod('metal', '#9aa0a6', [-.22, .8, -.4], [-.22, 1.05, -.75], .012, 5); k.rod('metal', '#9aa0a6', [.22, .8, -.4], [.22, 1.05, -.75], .012, 5); for (const [wx, wz] of [[-.28, .3], [.28, .3], [-.28, -.3], [.28, -.3]]) k.cyl('matte', '#151516', wx, .0, wz, .09, .04, 10, 0, PI / 2); k.pop();
    for (const [x, y, z, col] of [[2.8, 5.2, -3, '#c8281e'], [3.3, 6.4, -2.4, '#e8e4da'], [2.5, 7.1, -3.6, '#2a5fa8'], [-6.5, 4.4, -5, '#c8281e'], [8.5, 8.5, -8, '#d8a447'], [-1.5, 10, -10, '#c8281e']]) { k.ball('paint', col, x, y, z, .17, 1.2); k.rod('matte', '#d9d9d9', [x, y, z], [x + rnd(-.15, .15), y - .9, z + rnd(-.15, .15)], .004, 3); }
    // where their fire has come down: scorched, broken paving, a planter and a bench hit, glass from a kiosk
    for (const [x, z, r] of [[5.2, -1.8, 1.5], [-5.5, -3.5, 1.9], [9, 4, 1.4], [-9.5, 3.2, 1.2], [1.2, -13, 2.2]]) { k.disc('#2c2d31', x, z, r * .55, .016); for (let i = 0; i < 7; i++) k.crack(x, z, rnd(1.5, 3.5), rnd(6.3), '#111112'); k.rubble(x, z, r * 1.2, 18, ['#5a5d63', '#74777c', '#3c3e42', '#8a8d92'], { dust: false, heap: 0, big: .45 }); }
    k.bench(-7.5, 1.2, .5); k.push(7.2, 0, 1.6, 1.1, 1, 0, 1.45); k.bench(0, 0, 0); k.pop(); k.planter(-10.5, -1.5, 1.4); k.planter(11.5, -3, 1.4); k.bin(-8.6, 2.6); k.bin(6, 5.5);
    k.barrier(10, 1.2, .6, 'steel'); k.push(8.2, .28, 2.6, 2.2, 1, PI / 2, 0); k.barrier(0, 0, 0, 'steel'); k.pop(); k.barrier(-11.5, 4.5, -.4, 'steel');
    k.shards(5.2, -1.8, 2.4, 70); k.shards(-5.5, -3.5, 2.6, 60);
    // War Machine's brass on the paving round his feet
    for (let i = 0; i < 40; i++) k.cyl('metal', '#c9a24a', -2.3 + rnd(-1.1, 1.1), .012, -1.4 + rnd(-1.1, 1.1), .012, .06, 5, PI / 2, rnd(3));
    k.dust(5.2, -1.8, 2.5, 8, { y: .4, h: 1.6, size: 2.2, shade: .5, alpha: .16 }); k.dust(-5.5, -3.5, 3, 8, { y: .4, h: 2, size: 2.6, shade: .5, alpha: .16 });
    k.pop();
    // the people nearest: running out from the Unisphere past the camera, two down behind the bench, one turned to look
    const P = (da, r, turn, o) => { const q = PO(KAZ + da, r); return k.person(q.x, q.z, KAZ + da + turn, { y: y0 - .03, ...o }); };
    for (const [da, r, turn] of [[-.07, 84, -.2], [-.12, 81.5, -.45], [-.16, 85.5, -.1], [.13, 84.5, .35], [.17, 81, .5], [-.1, 76.5, -.7], [.21, 86, .2], [-.21, 79, -.5], [.1, 74, .8], [-.11, 73, -.9], [.25, 78, .6], [-.26, 84, -.3]]) P(da, r, turn, { pose: 'run' });
    P(-.098, 80.9, PI + .3, { pose: 'crouch' }); P(-.088, 81.6, PI, { pose: 'crouch', scale: .7 }); P(.2, 83.2, PI - .3, { pose: 'watch' });
    k.finish('Expo plaza, still');
    STK.hold(S);
  }
})();
