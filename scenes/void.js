// 616 NYC: the Void over Midtown (Thunderbolts*, 2025), centred on the Watchtower at 200 Park Avenue.
// The Void (Bob's dark self: an all-black caped silhouette) floats upright above the tower; the darkness
// starts at him and spreads as an expanding front down the tower, over the facades and streets; people it
// reaches are left as shadow imprints. The strike helicopters around him fall first: one brings a tower crane
// down across E 45th Street onto the building beside the tower, and the Thunderbolts, who cannot fly, shield
// and evacuate the people on the street below.
(() => {
  if (!window.SC || !SC.void || !window.K) return;
  const { T, ll, mg, GRID, std, box, glow, rng } = K;
  const Q = new URLSearchParams(location.search);
  // One 40 s loop. The dark lies flat on the city floor: a ground radius around the point beneath the Void that
  // already covers the foot of the tower, sweeps out over the streets, holds, and draws back. Walls and roofs go
  // dark from the bottom up once the front has passed under them (CLIMB metres of front per metre of height).
  const LOOP = 40, R0 = 85, RMAX = 860, GROW = 28, HOLD = 34, CLIMB = .45, POW = 3;
  const ease = u => u * u * (3 - 2 * u), sat = u => Math.max(0, Math.min(1, u));
  let FIX = null;   // the still holds the front at one radius
  const radius = tl => FIX != null ? FIX : tl < GROW ? R0 + (RMAX - R0) * (tl / GROW) ** POW : tl < HOLD ? RMAX : RMAX - (RMAX - R0) * ease(sat((tl - HOLD) / (LOOP - HOLD)));
  // The front is not a circle: slow lobes by bearing from the Void, so it pushes further down some avenues.
  const lobe = a => .55 * Math.sin(a * 3 + 1.3) + .35 * Math.sin(a * 7 - .4) + .2 * Math.sin(a * 13 + 2.1);
  const front = (r, dx, dz) => r * (1 + .16 * lobe(Math.atan2(dz, dx)));

  // ---------------------------------------------------------------- darkness: patch scene materials
  // Every lit mesh material gets a world-space test against a sphere growing from the Void. Materials flagged
  // voidRim (the Watchtower) keep a faint cold edge and some of their own window light inside the dark.
  function darkener(uni) {
    const seen = new WeakSet();
    let late = false;
    const patch = m => {
      if (!m || seen.has(m)) return; seen.add(m); if (late) m.needsUpdate = true;
      if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial) || m.userData.noVoid) return;
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '', rim = !!m.userData.voidRim && m.isMeshStandardMaterial, rk = (+m.userData.voidRim || 1).toFixed(2);
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(m, sh, r);
        sh.uniforms.uVoid = uni;
        sh.vertexShader = 'varying vec3 vVoidW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 vw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nvw=instanceMatrix*vw;\n#endif\nvVoidW=(modelMatrix*vw).xyz;}');
        sh.fragmentShader = 'varying vec3 vVoidW;uniform vec4 uVoid;\n' + sh.fragmentShader.replace('#include <fog_fragment>',
          `#include <fog_fragment>
          {vec2 vq=vVoidW.xz-uVoid.xz;float vd=length(vq)+max(vVoidW.y,0.)*${CLIMB},va=atan(vq.y,vq.x);
            float vn=sin(vVoidW.x*.071+vVoidW.y*.05)*sin(vVoidW.z*.063-vVoidW.y*.04)+.5*sin(vVoidW.x*.23+vVoidW.z*.19+vVoidW.y*.31);
            float vr=uVoid.w*(1.+.16*(.55*sin(va*3.+1.3)+.35*sin(va*7.-.4)+.2*sin(va*13.+2.1)))+vn*min(9.,uVoid.w*.25);
            float vk=smoothstep(vr,vr-min(7.,uVoid.w*.5+.01),vd);
            float ve=smoothstep(vr+10.,vr-3.,vd)*(1.-vk);
            float vl=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
            vec3 vdk=vec3(vl*.035+.003,vl*.035+.003,vl*.04+.005);
            ${rim ? 'float vf=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.);vdk=(vec3(vl*.13+.008,vl*.135+.009,vl*.15+.012)+vec3(.09,.1,.12)*vf)*' + rk + '+min(totalEmissiveRadiance*.35,vec3(.6));' : ''}
            gl_FragColor.rgb=mix(gl_FragColor.rgb,vdk,vk*.98);
            gl_FragColor.rgb*=1.-ve*.55;}`);
      };
      Object.assign(m.onBeforeCompile, { batchSafe: true, prev });   // world-space only: K.batch may merge (lib.js)
      m.customProgramCacheKey = () => key + (rim ? '|voidrim' + rk : '|void');
    };
    return (root, isLate) => { late = !!isLate; root.traverse(o => { if (o.isMesh && !o.userData.noVoid) (Array.isArray(o.material) ? o.material : [o.material]).forEach(patch); }); };
  }

  // ---------------------------------------------------------------- instanced struts
  function Struts() {
    const M = [], o = new T.Object3D(), a = new T.Vector3(), b = new T.Vector3();
    return {
      bar(p, q, th = .14) { a.set(...p); b.set(...q); o.position.copy(a).add(b).multiplyScalar(.5); o.lookAt(b); o.scale.set(th, th, a.distanceTo(b)); o.updateMatrix(); M.push(o.matrix.clone()); },
      block(x, y, z, w, h, d) { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, d); o.updateMatrix(); M.push(o.matrix.clone()); },
      mesh(mat) { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, M.length); M.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = true; m.frustumCulled = false; return m; }
    };
  }
  // square lattice mast between y0 and y1 (s = half width)
  function mast(st, y0, y1, s = 1.05, bay = 3) {
    const c = [[-s, -s], [s, -s], [s, s], [-s, s]];
    c.forEach(([x, z]) => st.bar([x, y0, z], [x, y1, z], .2));
    for (let y = y0, k = 0; y < y1 - .01; y += bay, k++) {
      const y2 = Math.min(y1, y + bay);
      for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; st.bar([p[0], y2, p[1]], [q[0], y2, q[1]], .1); const f = (k + i) % 2; st.bar([(f ? p : q)[0], y, (f ? p : q)[1]], [(f ? q : p)[0], y2, (f ? q : p)[1]], .09); }
    }
  }
  // triangular lattice boom along +x from x0 to x1 at height y (apex up)
  function boom(st, x0, x1, y, w = .8, h = 1.5, bay = 2.5) {
    const dir = Math.sign(x1 - x0);
    st.bar([x0, y, -w], [x1, y, -w], .16); st.bar([x0, y, w], [x1, y, w], .16); st.bar([x0, y + h, 0], [x1, y + h * .55, 0], .18);
    for (let x = x0, k = 0; dir * (x1 - x) > .01; x += bay * dir, k++) {
      const x2 = dir > 0 ? Math.min(x1, x + bay) : Math.max(x1, x - bay), u = (x - x0) / (x1 - x0), u2 = (x2 - x0) / (x1 - x0), hy = y + h * (1 - .45 * u), hy2 = y + h * (1 - .45 * u2);
      st.bar([x, y, -w], [x, y, w], .08); st.bar([x, y, k % 2 ? -w : w], [x2, y, k % 2 ? w : -w], .07);
      st.bar([x, y, -w], [(x + x2) / 2, (hy + hy2) / 2, 0], .08); st.bar([x, y, w], [(x + x2) / 2, (hy + hy2) / 2, 0], .08);
      st.bar([(x + x2) / 2, (hy + hy2) / 2, 0], [x2, y, -w], .08); st.bar([(x + x2) / 2, (hy + hy2) / 2, 0], [x2, y, w], .08);
    }
  }

  // ---------------------------------------------------------------- costume kit over CH figures
  const SPH = new T.SphereGeometry(1, 16, 12), BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 28);
  const FACE = new T.SphereGeometry(1, 18, 12, 0, Math.PI, Math.PI * .2, Math.PI * .58);   // front half shell of a head
  const STAR = (() => { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .382 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } sh.closePath(); return new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); })();
  const part = (parent, geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const SKINS = new Set(['d6956e', '704634', 'bf805d', 'e7b990', 'dba27e']);
  // Recolour a figure by its CH palette (hex -> colour or material); skin tones collapse to one.
  function restyle(root, map, skin) {
    const cache = new Map();
    root.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      let hex = o.material.color.getHexString(); if (SKINS.has(hex)) hex = 'skin';
      const to = hex === 'skin' ? skin : map[hex];
      if (to == null) return;
      let m = cache.get(o.material);
      if (!m) { m = to.isMaterial ? to : o.material.clone(); if (!to.isMaterial) m.color.set(to); cache.set(o.material, m); }
      o.material = m;
    });
  }
  const lathe = (pts, n = 20) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n);
  // torso-hugging shells in trunk space (the torso is a lathe squashed to .70 in depth)
  const VEST = lathe([[.15, .02], [.178, .06], [.17, .16], [.205, .3], [.248, .43], [.252, .53], [.2, .59], [.11, .615]]);
  const BELT = lathe([[.184, .035], [.188, .06], [.186, .11], [.18, .12]], 22);
  const COLLAR = lathe([[.085, .58], [.098, .62], [.092, .66]], 16);
  function star(parent, mat, x, y, z, r, rx = 0) { return part(parent, STAR, mat, [x, y, z], [r, r, .012], [rx, 0, 0]); }
  function beard(head, col, full) {
    const m = std(col, .9);
    part(head, SPH, m, [0, -.104, .084], full ? [.104, .088, .072] : [.094, .062, .06]);
    part(head, SPH, m, [0, -.05, .124], [.052, .016, .02]);
    for (const s of [-1, 1]) part(head, SPH, m, [s * .088, -.06, .058], full ? [.04, .075, .06] : [.03, .06, .05]);
  }

  SC.void.build = async function (S, D) {
    const H = SC._h, R = rng(2025);
    FIX = K.still ? 7 : null;
    // Clear afternoon: the film's finale is in daylight, and the dark belongs to the Void alone.
    H.P.voidDay = H.P.voidDay || { sky: { top: '#52779d', mid: '#cfd6d8', bot: '#8d9596', sun: [-.45, .55, .5], sunCol: '#fff0d6', fog: '#bcc5c9', near: 420, far: 3200 }, li: { sky: '#d6e0ea', ground: '#4a453d', hemi: 1.1, sunCol: '#fff0d8', sun: 2.5, dir: [-.45, .7, .5] }, lit: .12, exp: 1 };
    const gct = ll(D, 40.75272, -73.97723), met = ll(D, 40.75352, -73.97653), chr = ll(D, 40.75162, -73.97546);
    const B = await H.baseA(S, D, 'voidDay', { cut: [[met[0], met[1], 48]], shadow: 600, at: [met[0], 0, met[1]] });
    const ix = B.ix;
    const tower = L.tower(S, met[0], met[1], { ry: GRID + Math.PI, sign: null, variant: 'watchtower', lit: B.lit + .6 });
    // The tower keeps its edge and some window light inside the dark, so it still reads as the Watchtower.
    if (tower) { const own = new Map(); tower.traverse(o => { if (!o.isMesh) return; const m0 = o.material; if (!m0 || !m0.isMeshStandardMaterial) return; let m = own.get(m0); if (!m) { m = m0.clone(); m.userData.voidRim = true; own.set(m0, m); } o.material = m; }); }
    // Grand Central, the viaduct and the Chrysler Building are the city's own (districts/gct.js); the stopped traffic and the crowd are this scene's
    await H.pause();
    K.districts.use(S, D, 'gct', { without: ['traffic', 'crowd'] });
    const P2 = (e, u) => mg(met, e, u), W3 = (e, y, u) => { const q = P2(e, u); return new T.Vector3(q[0], y, q[1]); };
    const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);

    // ------------------------------------------------------------ clock
    const frozen = Q.has('vt') ? +Q.get('vt') : null;
    const clock = t => frozen ?? (t % LOOP);

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ the Void, upright in the air above the tower
    // Standing on the air a few storeys above the tip of the dark-glass spire, so the dark spreads from the foot of the tower.
    // (the still brings him down over E 45th Street, a few metres above the roadway, turned to the people on it)
    const F = K.still ? W3(-195.2, 5.05, 60.3) : W3(8, 304, -6), facing = faceTo([F.x, F.z], K.still ? P2(-201, 62.7) : P2(-100, 70));
    const sub = { add: g => S.add(g), up: f => S.up(f), label() {} };
    let vfig = null;
    if (window.CH) { try { vfig = CH.figure(sub, 'civilian', F.x, F.z, { y: F.y - 1.02, ry: facing, outfit: 'casual', scale: 1.03 }); } catch (e) { console.warn('void figure', e); } }
    // Nothing but silhouette: one deep black, with controlled highlights so the shape holds against the dark.
    const ink = std('#040406', .4, .12); ink.envMapIntensity = .55; ink.userData.noVoid = true;
    const inkCape = std('#040406', .55, .05, { side: T.DoubleSide }); inkCape.userData.noVoid = true;
    const capeG = new T.PlaneGeometry(1, 1, 10, 16), cpos = capeG.attributes.position, cape0 = cpos.array.slice();
    const cape = new T.Mesh(capeG, inkCape); cape.castShadow = true; cape.userData.noVoid = true; cape.frustumCulled = false;
    const wave = t => {
      for (let i = 0; i < cpos.count; i++) {
        const u = cape0[i * 3] + .5, v = .5 - cape0[i * 3 + 1], w = .52 + v * .62, x = (u - .5) * w, s = v * v;
        cpos.setXYZ(i, x * (1 + .12 * s) + Math.sin(t * .9 + v * 3.5) * .05 * s,
          .6 - v * 1.32 + Math.sin(t * 1.4 + u * 5 + v * 3) * .015 * s,
          -.135 - Math.abs(x) * .1 * (1 - v) - s * .2 - Math.sin(t * 1.1 + v * 4.5 + u * 2.2) * .09 * s - Math.cos(t * .7 + u * 6) * .035 * v);
      }
      cpos.needsUpdate = true; capeG.computeVertexNormals();
    };
    wave(0);
    const eyes = [];
    if (vfig) {
      const rig = vfig.rig;
      vfig.traverse(o => { o.userData.noVoid = true; if (o.isMesh) o.material = ink; });
      rig.trunk.add(cape);
      part(rig.trunk, COLLAR, ink, [0, 0, -.012], [1.15, 1, .9]);              // the suit's high collar
      part(rig.head, SPH, ink, [0, .07, -.035], [.142, .105, .15]); part(rig.head, SPH, ink, [0, .02, -.1], [.12, .1, .07]);   // swept-back hair
      for (const s of [-1, 1]) {
        const e = glow({ add: o => rig.head.add(o) }, '#dfe9ff', .05, s * .046, .02, .15, .9); e.userData.noVoid = true; eyes.push(e);
      }
      // A deliberate float: legs together and hanging, toes down, arms held off the body, palms open, head bowed to the street.
      const pose = t => {
        const b = Math.sin(t * .55), c = Math.sin(t * .37 + 1);
        rig.trunk.rotation.set(.04 + .012 * b, .05 * c, 0);
        rig.head.rotation.set(.36 + .03 * Math.sin(t * .41), .12 * c, 0);
        rig.arms[0].reach(-.5 - .025 * b, .02 + .02 * c, .16, -1, -1, -.6);
        rig.arms[1].reach(.5 + .025 * b, .02 - .02 * c, .16, 1, -1, -.6);
        rig.hands.forEach((h, i) => h.rotation.set(-.25, 0, (i ? -1 : 1) * .35));
        rig.legs[0].rotation.set(-.04 + .02 * b, 0, -.015); rig.legs[1].rotation.set(.05 - .02 * b, 0, .015);
        rig.knees[0].rotation.x = .1; rig.knees[1].rotation.x = .2 + .03 * b;
        rig.feet[0].rotation.x = .62; rig.feet[1].rotation.x = .7;
        vfig.position.y = F.y - 1.02 + Math.sin(t * .7) * .12;
        wave(t);
      };
      pose(0); S.up(pose);
    }
    const vy = () => vfig ? vfig.position.y + 1.02 : F.y;

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ the darkness
    const uni = { value: new T.Vector4(F.x, F.y, F.z, R0) };
    const dark = darkener(uni);
    // wisps: dark smoke riding the front where it meets the ground, and peeling off the Void's cape
    const WY = K.still ? .1 : 1;   // in the still the front is a few metres from the camera: its smoke lies on the road
    const NW = 220, wp = new Float32Array(NW * 3), wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(wp, 3));
    const wseed = Array.from({ length: NW }, () => [R() * 6.283, R(), R(), R()]);
    const wisps = new T.Points(wg, new T.PointsMaterial({ map: K.smokeTex, color: '#050507', size: K.still ? 2.6 : 30, transparent: true, opacity: K.still ? .28 : .35, depthWrite: false })); wisps.frustumCulled = false; wisps.renderOrder = 6; S.add(wisps);
    const NA = 50, ap = new Float32Array(NA * 3), ag = new T.BufferGeometry(); ag.setAttribute('position', new T.BufferAttribute(ap, 3));
    const aura = new T.Points(ag, new T.PointsMaterial({ map: K.smokeTex, color: '#030304', size: 3.2, transparent: true, opacity: .4, depthWrite: false })); aura.frustumCulled = false; aura.renderOrder = 6; S.add(aura);
    const aseed = Array.from({ length: NA }, () => [R() * 6.283, R(), R(), R()]);
    S.up(t => {
      const tl = clock(t), r = radius(tl), y = vy(); uni.value.w = r; uni.value.y = y;
      for (let i = 0; i < NW; i++) { const s = wseed[i], a = s[0] + Math.sin(t * .2 + s[1] * 9) * .02, fr = front(r, Math.cos(a), Math.sin(a)); const rr = fr + (s[1] - .6) * 22; wp[i * 3] = F.x + Math.cos(a) * rr; wp[i * 3 + 1] = (2 + s[2] * 9 + Math.sin(t * .8 + s[3] * 20) * 1.5) * WY; wp[i * 3 + 2] = F.z + Math.sin(a) * rr; }
      wg.attributes.position.needsUpdate = true;
      // the cape's hem sheds a thin, slow smoke that sinks toward the city
      for (let i = 0; i < NA; i++) { const s = aseed[i], k = (t * (.05 + s[1] * .05) + s[2]) % 1, a = s[0] + k * 1.6, rr = .25 + k * (2 + s[3] * 6); ap[i * 3] = F.x + Math.cos(a) * rr; ap[i * 3 + 1] = y - .7 - k * (5 + s[1] * 22); ap[i * 3 + 2] = F.z + Math.sin(a) * rr; }
      ag.attributes.position.needsUpdate = true;
    });

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ the crane over E 45th Street
    // Hammerhead tower crane on the roof of the block north of E 45th St, west of Vanderbilt Avenue. Hit by a
    // falling strike helicopter, it folds at the base of its mast and comes down south across the street onto
    // the building beside the tower, which rains debris onto the pavement where the team has just come out.
    const cb = P2(-100, 80), roof = (ix.inside(cb[0], cb[1]) || { h: 75 }).h, HINGE = 9, LU = 41, CH_H = roof + HINGE + LU, JIB = 46, CJ = 14;
    const tgt = P2(-100, 20), phi = Math.atan2(tgt[0] - cb[0], tgt[1] - cb[1]), jibAz = phi + Math.PI * .5 + .45;
    const yellow = std('#d9a21b', .5, .35), grey = std('#8d9093', .7, .1), darkM = std('#23272b', .5, .5), glass = std('#1a2a33', .1, .8);
    const lower = Struts(); mast(lower, 0, HINGE); lower.block(0, .4, 0, 7, .8, 7); lower.bar([-3.4, .8, -3.4], [0, 6, 0], .22); lower.bar([3.4, .8, -3.4], [0, 6, 0], .22); lower.bar([3.4, .8, 3.4], [0, 6, 0], .22); lower.bar([-3.4, .8, 3.4], [0, 6, 0], .22);
    const lowG = new T.Group(); lowG.position.set(cb[0], roof, cb[1]); lowG.rotation.y = GRID; lowG.add(lower.mesh(yellow)); S.add(lowG);
    const pivot = new T.Group(); pivot.position.set(cb[0], roof + HINGE, cb[1]); pivot.rotation.y = phi; S.add(pivot);
    const tilt = new T.Group(); pivot.add(tilt);
    const top = new T.Group(); top.rotation.y = jibAz - phi; tilt.add(top);
    const up = Struts(), upGrey = Struts(), upDark = Struts();
    mast(up, 0, LU - 8); up.block(0, LU - 7.4, 0, 3, 1.2, 3);          // slewing ring
    mast(up, LU - 6.8, LU + 7, .7, 2.3);                                // cat head
    boom(up, 1.5, JIB, LU - 6.2); boom(up, -1.5, -CJ, LU - 6.2, .8, 1.1);
    up.bar([0, LU + 7, 0], [JIB * .42, LU - 5.2, 0], .07); up.bar([0, LU + 7, 0], [JIB * .8, LU - 5.5, 0], .07); up.bar([0, LU + 7, 0], [-CJ + 1, LU - 5.2, 0], .09);
    upGrey.block(-CJ + 2.2, LU - 7.6, 0, 3.6, 2.8, 2.2); upGrey.block(-CJ + 6.2, LU - 7.6, 0, 3.2, 2.4, 2.2);     // counterweights
    upDark.block(-CJ + 9.4, LU - 5.4, 0, 2.6, 1.6, 1.8);                                                        // winch house
    upDark.block(JIB * .55, LU - 6.7, 0, 1.6, .5, 1.9); upDark.bar([JIB * .55, LU - 6.9, 0], [JIB * .55, LU - 30, 0], .05); upDark.block(JIB * .55, LU - 30.6, 0, .7, 1.2, .5);
    top.add(up.mesh(yellow), upGrey.mesh(grey), upDark.mesh(darkM));
    const cab = box(1.5, 2, 1.9, std('#e6e2d6', .5, .2), 1.9, LU - 7.6, 1.6); top.add(cab); top.add(box(.1, 1.2, 1.7, glass, 2.68, LU - 7.3, 1.6));
    // how far the top can fall before it meets a roof or the street
    const samples = []; for (let y = 6; y <= LU + 7; y += 4) samples.push(new T.Vector3(0, y, 0)); for (let x = 4; x <= JIB; x += 4) samples.push(new T.Vector3(x, LU - 5.5, 0)); for (let x = -4; x >= -CJ; x -= 4) samples.push(new T.Vector3(x, LU - 6, 0));
    const V = new T.Vector3(); let THMAX = 1.5; const hit = new T.Vector3(tgt[0], 80, tgt[1]);
    for (let th = .05; th < 1.6 && THMAX === 1.5; th += .01) { tilt.rotation.x = th; pivot.updateMatrixWorld(true); for (const s of samples) { V.copy(s).applyMatrix4(top.matrixWorld); const l = ix.inside(V.x, V.z); if (V.y < 1 || (l && l.h > V.y && !(th < .5 && l.h <= roof + .5))) { THMAX = th; hit.copy(V); if (l) hit.y = Math.max(hit.y, l.h); break; } } }
    tilt.rotation.x = 0;
    const craneTop = new T.Vector3(cb[0], CH_H, cb[1]);

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ the strike helicopters around him
    // Val's helicopters hold station around the Void; their crews are his first victims (taken by him directly,
    // ahead of the spreading dark) and the aircraft drop.
    const T_F = 4.4;
    const heliMat = '#2b3230';
    const toCrane = craneTop.clone().sub(F).normalize();
    const hsA = F.clone().addScaledVector(toCrane, 101); hsA.y = Math.min(hsA.y, 236);
    const hc = craneTop.clone().add(new T.Vector3(Math.sin(jibAz + Math.PI / 2), -3, Math.cos(jibAz + Math.PI / 2)).multiplyScalar(-8)); hc.y = CH_H - 3;
    const heA = K.still ? W3(-172, 2.2, 64) : W3(-126, 2.2, 63);   // where the crane's helicopter ends up (the still: on the street beyond him, burning)
    const T_HA = .3, T_C = T_HA + 1.9, T_I = T_C + T_F;
    const helis = [{ hs: hsA, crane: true, th: T_HA }];
    for (const [az, d, y, th] of [[facing + 2.2, 112, 262, 1.2], [facing - 2.4, 122, 236, 2.1]]) { const hs = new T.Vector3(F.x + Math.sin(az) * d, y, F.z + Math.cos(az) * d); helis.push({ hs, th, az }); }
    const smokeM = new T.PointsMaterial({ map: K.smokeTex, color: '#1b1b1c', size: 9, transparent: true, opacity: .55, depthWrite: false });
    helis.forEach((h, k) => {
      h.g = K.heli({ col: heliMat }); S.add(h.g); h.look = Math.atan2(F.x - h.hs.x, F.z - h.hs.z) - Math.PI / 2;
      h.rotor = h.g.children.find(c => c.isGroup && c.children.length === 4);
      if (!h.crane) {
        // a free fall that drifts outward and ends on whatever roof or street is below
        const out = new T.Vector3(h.hs.x - F.x, 0, h.hs.z - F.z).normalize().multiplyScalar(5 + k * 2);
        h.v = out; h.land = 6; h.ly = 1.5;
        for (let s = .05; s < 12; s += .05) { const x = h.hs.x + out.x * s, z = h.hs.z + out.z * s, y = h.hs.y - 4.9 * s * s, l = ix.inside(x, z), gy = l ? l.h + 1.2 : 1.5; if (y <= gy) { h.land = s; h.ly = gy; break; } }
        h.end = new T.Vector3(h.hs.x + out.x * h.land, h.ly, h.hs.z + out.z * h.land);
      }
      const n = 40, p = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      h.trail = new T.Points(g, smokeM.clone()); h.trail.frustumCulled = false; S.add(h.trail); h.tp = p; h.tg = g;
      const ep = h.crane ? heA : h.end;
      h.burn = glow(S, '#ff9a3c', 14, ep.x, ep.y + 1, ep.z, 0); h.burnL = new T.PointLight('#ff8a30', 0, 45, 1.6); h.burnL.position.set(ep.x, ep.y + 2, ep.z); S.add(h.burnL);
    });
    const heliAt = (h, tl, out) => {
      if (tl < h.th) return out.copy(h.hs).add(V.set(Math.sin(tl * .6 + h.hs.x) * 3, Math.sin(tl * .9) * 1.2, Math.cos(tl * .5 + h.hs.z) * 3));
      if (h.crane) {
        if (tl < T_C) { const u = (tl - h.th) / (T_C - h.th); return out.lerpVectors(h.hs, hc, u * u).add(V.set(Math.sin(u * 9) * 4 * (1 - u), Math.sin(u * 3.14) * 4, Math.cos(u * 9) * 4 * (1 - u))); }
        const u = sat((tl - T_C) / 3.2); out.lerpVectors(hc, heA, u); out.y = hc.y + (heA.y - hc.y) * u * u; return out;
      }
      const s = Math.min(h.land, tl - h.th); return out.set(h.hs.x + h.v.x * s, Math.max(h.ly, h.hs.y - 4.9 * s * s), h.hs.z + h.v.z * s);
    };
    const HP = new T.Vector3(), HP2 = new T.Vector3();
    S.up(t => {
      const tl = clock(t);
      helis.forEach(h => {
        heliAt(h, tl, HP); h.g.position.copy(HP);
        const fall = tl - h.th, end = h.crane ? T_C + 3.2 : h.th + h.land, crashed = tl > end;
        const spin = fall < 0 ? 0 : fall * fall * .9;
        h.g.rotation.set(fall < 0 ? 0 : Math.sin(tl * 3) * .5, h.look + spin, fall < 0 ? -.08 : .35 + Math.sin(tl * 2.3) * .4);
        if (crashed) h.g.rotation.set(.18, h.look + 2.1, .55);
        if (h.rotor) h.rotor.rotation.y = t * (fall > 0 ? 6 : 30);
        h.g.visible = tl < 36.5;
        h.trail.material.opacity = fall > 0 && tl < 36.5 ? .55 : 0;
        for (let i = 0; i < 40; i++) { const back = i * .09, tt = Math.max(h.th, tl - back); heliAt(h, Math.min(tt, end), HP2); const rise = crashed ? ((t * .35 + i / 40) % 1) * 26 : back * 2.5; h.tp[i * 3] = HP2.x + Math.sin(i * 7.1) * (crashed ? 2 + rise * .15 : .6); h.tp[i * 3 + 1] = HP2.y + rise; h.tp[i * 3 + 2] = HP2.z + Math.cos(i * 5.3) * (crashed ? 2 + rise * .15 : .6); }
        h.tg.attributes.position.needsUpdate = true;
        const fl = crashed && tl < 36.5 ? .75 + Math.sin(t * 17) * .2 : 0; h.burn.material.opacity = fl; h.burnL.intensity = fl * 5;
      });
    });
    // debris from where the jib bites the building
    const ND = 170, deb = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), std('#8f8a80', .9), ND), deb2 = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), yellow, 40);
    deb.castShadow = deb2.castShadow = true; deb.frustumCulled = deb2.frustumCulled = false; S.add(deb, deb2);
    const fd = [Math.sin(phi), Math.cos(phi)];
    const mk = n => Array.from({ length: n }, () => { const a = R() * 6.283, sp2 = 2 + R() * 7, v = [Math.cos(a) * sp2 - fd[0] * (3 + R() * 7), 2 + R() * 8, Math.sin(a) * sp2 - fd[1] * (3 + R() * 7)], p0 = [hit.x + (R() - .5) * 10 - fd[0] * 2, hit.y + R() * 3, hit.z + (R() - .5) * 10 - fd[1] * 2];
      let land = 60, ly = .25; for (let s = .1; s < 9; s += .1) { const x = p0[0] + v[0] * s, z = p0[2] + v[2] * s, y = p0[1] + v[1] * s - 4.9 * s * s, l = ix.inside(x, z), gy = l ? l.h : .25; if (y <= gy + .2) { land = s; ly = l && y < gy - 3 ? null : gy; if (ly === null) { ly = Math.max(.25, y); v[0] = v[2] = 0; } break; } }
      return { p0, v, land, ly, sz: [.3 + R() * 1.5, .2 + R() * .7, .3 + R() * 1.1], rot: [R() * 6, R() * 6, R() * 6], w: [R() * 4 - 2, R() * 4 - 2, R() * 4 - 2], d: R() * .5 }; });
    const DB = mk(ND), DB2 = mk(40); DB2.forEach(d => { d.sz = [.12, .12, 1 + R() * 3]; });
    const O = new T.Object3D();
    const drop = (mesh, list, td) => { list.forEach((d, i) => { const s = Math.min(d.land, Math.max(0, td - d.d)); if (td <= d.d) { O.scale.setScalar(0); } else { O.position.set(d.p0[0] + d.v[0] * s, s >= d.land ? d.ly + d.sz[1] / 2 : d.p0[1] + d.v[1] * s - 4.9 * s * s, d.p0[2] + d.v[2] * s); O.rotation.set(d.rot[0] + d.w[0] * s, d.rot[1] + d.w[1] * s, d.rot[2] + d.w[2] * s); O.scale.set(...d.sz); } O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
    const dustN = 46, dp = new Float32Array(dustN * 3), dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    const dust = new T.Points(dg, new T.PointsMaterial({ map: K.smokeTex, color: '#b9b2a4', size: 20, transparent: true, opacity: 0, depthWrite: false })); dust.frustumCulled = false; S.add(dust);
    const dseed = Array.from({ length: dustN }, () => [R() * 6.283, R(), R(), R()]);
    S.up(t => {
      const tl = clock(t);
      const u = sat((tl - T_C) / T_F), shake = tl > T_C && tl < T_C + .5 ? Math.sin(t * 60) * .012 : 0;
      tilt.rotation.x = tl > 37.5 ? 0 : THMAX * Math.pow(u, 2.4) + shake - (u >= 1 ? Math.exp(-(tl - T_I) * 3) * Math.sin((tl - T_I) * 14) * .012 : 0);
      top.rotation.y = jibAz - phi + (tl > 37.5 ? 0 : u * .22);
      const td = tl > 37.5 ? 0 : tl - T_I; drop(deb, DB, td); drop(deb2, DB2, td);
      const du = sat(td / 7); dust.material.opacity = td > 0 ? .5 * (1 - du) * sat(td * 4) : 0; dust.material.size = 14 + du * 40;
      for (let i = 0; i < dustN; i++) { const s = dseed[i], rr = (4 + s[1] * 22) * Math.sqrt(du + .05); dp[i * 3] = hit.x + Math.cos(s[0]) * rr - fd[0] * du * 8; dp[i * 3 + 1] = Math.max(2, hit.y * (1 - du * (.3 + s[2] * .7)) + s[3] * 8); dp[i * 3 + 2] = hit.z + Math.sin(s[0]) * rr - fd[1] * du * 8; }
      dg.attributes.position.needsUpdate = true;
    });

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ the Thunderbolts on E 45th Street
    // They cannot fly, so they do not go after him: they shield and evacuate the people under the falling debris.
    const team = [], south = Math.atan2(-K.UP[0], -K.UP[1]), north = south + Math.PI, east = Math.atan2(K.EAST[0], K.EAST[1]), west = east + Math.PI;
    const MOVE = K.still ? { '-110,63': [-199, 60.4], '-111.4,63.4': [-198, 63.2], '-103,66': [-185, 65], '-93,58.5': [-184.5, 62.3], '-93.6,57.1': [-185.1, 60.9], '-92.3,57.3': [-183.8, 61.1], '-100,56.5': [-184, 57.2], '-99.5,57.15': [-183.5, 57.85], '-86,61': [-180, 61], '-86.6,61.9': [-180.6, 61.9], '-104.6,66.6': [-183, 66.3], '-105.2,65.3': [-181.5, 64] } : {};
    const fig = (kind, e, u, ry, o = {}) => { if (!window.CH) return null; const mv = MOVE[e + ',' + u]; if (mv) [e, u] = mv; const q = P2(e, u); try { return CH.figure(S, kind, q[0], q[1], { ry, ...o }); } catch (err) { console.warn('void cast', kind, err); return null; } };
    const steelM = std('#9aa3aa', .35, .8);
    // Yelena Belova: black tactical suit under a dark olive vest, blonde hair; pointing people west down the street.
    const yel = fig('blackwidow', -110, 63, north - .5, { pose: 'fight' });
    if (yel) {
      restyle(yel, { '863824': '#c9a66d', 'b51c30': '#2c2f33', 'acbdc9': '#4a4f55' }, '#e0b08f');
      const r = yel.rig, olive = std('#3c4134', .85);
      part(r.trunk, VEST, olive, [0, 0, 0], [1.03, 1, .74]);
      for (const s of [-1, 1]) { part(r.trunk, BOX, olive, [s * .085, .3, .16], [.07, .08, .04]); part(r.trunk, BOX, std('#24272a', .7), [s * .16, .08, .12], [.06, .07, .05]); }
      part(r.trunk, BELT, std('#1c1d20', .6), [0, 0, 0], [1, 1, .74]);
      team.push({ g: yel, name: 'Yelena', pose: t => {
        const b = Math.sin(t * 2.1);
        r.trunk.rotation.y = -.35; r.head.rotation.set(-.35 + .05 * b, .55, 0);
        r.arms[0].reach(-.72, .64 + .03 * b, .33, -1, 0, -1);           // arm out: "go, that way"
        r.arms[1].reach(.32, .26, .38, 1, -1, -.5);                      // hand on a shoulder, steering
      } });
    }
    // Bucky Barnes: dark leather jacket and trousers, the black-and-gold metal left arm thrown up over a woman.
    const buck = fig('civilian', -86, 61, south + .35, { pose: 'fight', outfit: 'casual' });
    if (buck) {
      restyle(buck, { 'e4e0d8': '#1d1c1e', '161922': '#22242a', '3d5577': '#22242a', 'af8049': '#3a2a20', '15171c': '#141416' }, '#dba27e');
      const r = buck.rig, metal = std('#16171a', .28, .85), goldM = std('#c99a4a', .3, .9);
      const armMesh = [r.arms[1].fore, r.hands[1]];
      armMesh.forEach(gp => gp.traverse(o => { if (o.isMesh) o.material = metal; }));
      const fl = r.arms[1].fore.children.find(o => o.isMesh && o.geometry.type === 'LatheGeometry');
      if (fl) for (const v of [.2, .55, .85]) part(fl, CYL, goldM, [0, v, 0], [.086, .02, .086]);
      part(r.hands[1], SPH, metal, [0, -.06, .01], [.052, .08, .03]);
      part(r.trunk, COLLAR, std('#1d1c1e', .8), [0, 0, -.01], [1.35, 1, 1.05]);
      team.push({ g: buck, name: 'Bucky', pose: t => {
        const b = Math.sin(t * 2.4);
        r.trunk.rotation.y = .2; r.trunk.rotation.x = .12;
        r.head.rotation.set(-.55 + .05 * b, .1, 0);
        r.arms[1].reach(.12, 1.02 + .02 * b, .3, 1, .2, -1);           // metal arm up, taking the hit
        r.arms[0].reach(-.42, .2, -.12, -1, -1, .3);                   // other arm back around her
      } });
    }
    // Red Guardian (Alexei): red suit with the white star, black belt, beard; holding a fallen slab off a man.
    const alexei = fig('civilian', -100, 56.5, north + .25, { pose: 'fight', outfit: 'casual', scale: 1.05 });
    if (alexei) {
      restyle(alexei, { 'e4e0d8': '#9c1d24', '161922': '#8a1a21', '3d5577': '#8a1a21', 'af8049': '#4a3527', '15171c': '#151517' }, '#d9a07d');
      const r = alexei.rig; r.body.scale.x *= 1.22; r.body.scale.z *= 1.18;
      const white = std('#e2ded4', .5, .1);
      star(r.trunk, white, 0, .42, .17, .115);
      part(r.trunk, BELT, std('#141416', .5, .2), [0, 0, 0], [1.02, 1.1, .76]);
      part(r.trunk, CYL, std('#b9a46a', .35, .8), [0, .095, .14], [.045, .02, .045], [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) part(r.trunk, SPH, white, [s * .2, .55, 0], [.07, .03, .09]);
      beard(r.head, '#5b4637', true);
      const slab = new T.Group(); slab.position.set(0, 2.2, .12); alexei.add(slab);
      part(slab, BOX, std('#77736b', .92), [0, 0, 0], [2.3, .3, 1.5], [0, 0, .05]);
      part(slab, BOX, std('#b5b0a5', .9), [.4, .16, .1], [1.2, .06, .9]);
      for (let i = 0; i < 5; i++) part(slab, CYL, std('#5d4636', .7, .4), [-1.15 - R() * .3, 0, -.6 + i * .3], [.012, .5 + R() * .4, .012], [0, 0, Math.PI / 2 + (R() - .5) * .5]);
      team.push({ g: alexei, name: 'Red Guardian', pose: t => {
        const s = Math.sin(t * 9) * .006, b = Math.sin(t * 1.3);
        r.trunk.rotation.x = .02; r.head.rotation.set(-.5, .05 * b, 0);
        r.arms[0].reach(-.3, 1.1 + s, .1, -1, -.2, -1);
        r.arms[1].reach(.3, 1.1 - s, .12, 1, -.2, -1);
        slab.position.y = 2.2 + s * 2; slab.rotation.z = .02 * b;
      } });
    }
    // John Walker (U.S. Agent): black suit with red and white stripes and a white star, his own shield held overhead.
    const walker = fig('civilian', -93, 58.5, south - .2, { pose: 'crouch', outfit: 'casual', scale: 1.02 });
    if (walker) {
      restyle(walker, { 'e4e0d8': '#1a1d25', '161922': '#1a1d25', '3d5577': '#1a1d25', 'af8049': '#8c6c43', '15171c': '#111214' }, '#e0ab88');
      const r = walker.rig, white = std('#ecebe6', .5), redM = std('#b31e2b', .5);
      star(r.trunk, white, 0, .45, .168, .065);
      for (let i = -3; i <= 3; i++) part(r.trunk, BOX, i % 2 ? white : redM, [i * .03, .25, .131 + .012 * (1 - Math.abs(i) / 3)], [.026, .22, .015]);
      part(r.trunk, BELT, std('#101114', .5, .3), [0, 0, 0], [1, 1, .74]);
      for (const s of [-1, 1]) part(r.trunk, BOX, redM, [s * .2, .56, .02], [.07, .025, .13], [0, 0, s * .4]);
      beard(r.head, '#7d6142', false);
      const sh = new T.Group(); r.hands[1].add(sh); sh.position.set(.02, .06, 0);
      const ring = (rad, col, y, mat) => part(sh, CYL, mat || std(col, .35, .6), [0, y, 0], [rad, .03, rad]);
      ring(.38, '#a5232c', 0); ring(.3, '#d9d8d2', .008); ring(.22, '#a5232c', .016); ring(.15, '#1e3156', .024);
      star(sh, std('#e8e7e2', .35, .6), 0, .04, 0, .12, -Math.PI / 2);
      team.push({ g: walker, name: 'John Walker', pose: t => {
        const b = Math.sin(t * 2.2);
        r.head.rotation.set(-.85 + .05 * b, .1, 0);
        r.arms[1].reach(.02, 1.06, .46, 1, .3, -1);                    // shield up over them, face to the fall
        sh.rotation.set(-.18 + .04 * b, 0, .06);
        r.arms[0].reach(-.22, .08, .5, -1, -1, -.5);                   // other arm around the boy
      } });
    }
    // Ghost (Ava Starr): black suit, white mask with lights at the temples, phasing as she shoves people clear.
    const ava = fig('bullseye', -103, 66, west - .3, { pose: 'fight' });
    if (ava) {
      ava.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHexString() === '3d454e') o.visible = false; });   // no target mark, no blades
      restyle(ava, { '0d0f12': '#121317', 'acbdc9': '#5b6166' }, '#c48a68');
      const r = ava.rig, mask = std('#e9e7e2', .35, .05), lamp = K.emis('#c9f2ff', 2.2);
      part(r.head, FACE, mask, [0, -.004, .012], [.134, .162, .138]);
      for (const s of [-1, 1]) { part(r.head, SPH, std('#0b0c0e', .3), [s * .047, .018, .136], [.032, .014, .01], [0, 0, s * .15]); part(r.head, SPH, lamp, [s * .128, .0, .02], [.012, .03, .03]); }
      part(r.head, SPH, std('#16171b', .8), [0, .03, -.035], [.142, .15, .15]);         // hood
      team.push({ g: ava, name: 'Ghost', pose: t => {
        const b = Math.sin(t * 2.6);
        r.trunk.rotation.x = .2; r.head.rotation.set(-.1, 0, 0);
        r.arms[0].reach(-.2, .5 + .02 * b, .6, -1, -1, 0);
        r.arms[1].reach(.2, .48 - .02 * b, .6, 1, -1, 0);
      } });
      // quantum phasing: two pale echoes of her, slipping in and out of step
      const echoM = new T.MeshBasicMaterial({ color: '#c9d3dc', transparent: true, opacity: .09, depthWrite: false }); echoM.userData.noVoid = true;
      team.find(m => m.g === ava).pose(0); ava.updateMatrixWorld(true);
      const echoes = [0, 1].map(() => { const c = ava.clone(); c.traverse(o => { o.userData.noVoid = true; if (o.isMesh) { o.material = echoM; o.castShadow = false; } }); S.add(c); return c; });
      S.up(t => echoes.forEach((c, i) => { const k = Math.sin(t * (3.1 + i * 1.7) + i * 2); c.position.set(ava.position.x + k * .25 * (i ? 1 : -1), ava.position.y, ava.position.z + Math.cos(t * 2.3 + i) * .15); c.visible = Math.abs(k) > .25; }));
    }
    team.forEach(m => { m.pose(0); S.up(m.pose); });
    // inside the dark they keep a faint edge, like the tower, so the team still reads when it reaches them
    team.forEach(m => { const own = new Map(); m.g.traverse(o => { if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return; let c = own.get(o.material); if (!c) { c = o.material.clone(); c.userData.voidRim = 2.4; own.set(o.material, c); } o.material = c; }); });
    // the people they cover: crouched under the shield and the slab, hands over their heads
    const cower = (e, u, ry, o = {}) => {
      const g = fig('civilian', e, u, ry, { pose: 'crouch', outfit: o.outfit, scale: o.scale || 1 }); if (!g) return;
      const r = g.rig, ph = R() * 6;
      const f = t => { const b = Math.sin(t * 3 + ph) * .01; r.head.rotation.set(.45, 0, 0); r.arms[0].reach(-.13, .8 + b, .22, -1, .2, -1); r.arms[1].reach(.13, .8 - b, .22, 1, .2, -1); };
      f(0); S.up(f);
    };
    cower(-99.5, 57.15, north + .25 + Math.PI - .5, { outfit: 'tailored' });          // under the slab
    cower(-93.6, 57.1, south - .2 + Math.PI, { outfit: 'casual' });           // under the shield
    cower(-92.3, 57.3, south - .2 + Math.PI - .6, { outfit: 'student', scale: .62 });
    // the woman Bucky covers, and people Ghost and Yelena move along
    { const g = fig('civilian', -86.6, 61.9, south + .35, { pose: 'crouch', outfit: 'mj' }); if (g) { const r = g.rig; const f = () => { r.arms[0].reach(-.13, .78, .2, -1, .2, -1); r.arms[1].reach(.13, .78, .2, 1, .2, -1); }; f(); S.up(f); } }
    const runner = (e, u, dir, outfit) => { const g = fig('civilian', e, u, dir, { pose: 'run', outfit, phase: R() * 6 }); if (g) { const r = g.rig, f = () => { r.head.rotation.set(-.15, .4, 0); r.arms[0].reach(-.16, .74, .24, -1, .2, -1); }; S.up(f); } };
    runner(-104.6, 66.6, west - .3, 'casual'); runner(-105.2, 65.3, west - .1, 'student'); runner(-111.4, 63.4, west, 'tailored');

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ people (real scale, same figures throughout)
    const people = [], busy = [[-110, 63], [-86, 61], [-100, 56.5], [-93, 58.5], [-103, 66]].map(([e, u]) => P2(e, u));
    const gdist = (x, z) => Math.hypot(x - F.x, z - F.z);
    const looks = [];
    function person(x, z, o = {}) {
      if (!window.CH || ix.inside(x, z, 1) || busy.some(b => Math.hypot(b[0] - x, b[1] - z) < 4)) return;
      let dir = o.dir; if (dir == null) { dir = Math.atan2(x - F.x, z - F.z); }
      const pose = o.pose || 'run', speed = pose === 'run' ? 3.2 + R() * 1.6 : 0;
      let reach = 0; if (speed) { for (let s = 1; s < 34; s++) { const d = s * speed; if (ix.inside(x + Math.sin(dir) * d, z + Math.cos(dir) * d, 1.2)) break; reach = d; } }
      const ry = pose === 'run' ? dir : Math.atan2(F.x - x, F.z - z) + (R() - .5) * .5;
      let g; try { g = CH.figure(S, 'civilian', x, z, { ry, pose: pose === 'run' ? 'run' : 'stand', phase: R() * 6, outfit: o.outfit || ['', '', 'casual', 'tailored', 'student', ''][(R() * 6) | 0] }); } catch (e) { return; }
      if (pose !== 'run') looks.push({ r: g.rig, k: (R() * 3) | 0, ph: R() * 6 });
      people.push({ g, x, z, dir, speed, reach, gone: false });
    }
    // E 45th Street: running from the fall, a few stopped dead looking up at him
    const along = (e, u) => P2(e, u), eastA = east;
    for (let i = 0; i < 22; i++) { const e = -150 + R() * 82, u = 53 + R() * 15, q = along(e, u); const w = e < -96; person(q[0], q[1], { dir: eastA + (w ? Math.PI : 0) + (R() - .5) * .25, pose: R() < .25 ? 'look' : 'run' }); }
    // Vanderbilt Avenue and the tower's forecourts
    for (let i = 0; i < 22; i++) { const q = along(-78 + R() * 16, -80 + R() * 130); person(q[0], q[1], { dir: Math.atan2(K.UP[0], K.UP[1]) + (R() < .5 ? Math.PI : 0), pose: R() < .3 ? 'look' : 'run' }); }
    H.spots(ix, 26, F.x, F.z, 210, R, 2).forEach(([x, z, a]) => { if (gdist(x, z) < 40) return; const away = Math.atan2(x - F.x, z - F.z), d1 = a + Math.PI / 2, pick = Math.cos(d1 - away) > 0 ? d1 : d1 + Math.PI; person(x, z, { dir: pick, pose: R() < .25 ? 'look' : 'run' }); });
    // those who stopped: looking up at him, pointing, shading their eyes, a hand over the mouth
    S.up(t => looks.forEach(({ r, k, ph }) => {
      const b = Math.sin(t * 1.7 + ph);
      r.head.rotation.set(-.62 + .04 * b, .1 * Math.sin(t * .6 + ph), 0);
      if (k === 0) { r.arms[1].reach(.3, 1.04, .32, 1, -.4, -1); r.arms[0].reach(-.3, .1, .1); }
      else if (k === 1) { r.arms[1].reach(.06, .84, .3, 1, .2, -1); r.arms[0].reach(-.28, .2, .2); }
      else { r.arms[0].reach(-.03, .72, .26, -1, -1, -.5); r.arms[1].reach(.04, .66, .24, 1, -1, -.5); }
    }));
    // traffic stopped where it stood, some of it slewed across the lanes
    { const Rc = rng(77); K.cars(S, H.spots(ix, 90, F.x, F.z, 330, Rc, 2.6).filter(c => !busy.some(b => Math.hypot(b[0] - c[0], b[1] - c[1]) < 9)).map(c => [c[0], c[1], c[2] + (Rc() < .5 ? Math.PI : 0) + (Rc() < .25 ? (Rc() - .5) * 1.2 : 0), 0])); }
    // shadow imprints: on the street where each person was taken, and on the walls they ran past
    const silM = new T.MeshBasicMaterial({ map: K.silhouette(), color: '#030303', transparent: true, alphaTest: .45, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); silM.userData.noVoid = true;
    const flatG = new T.PlaneGeometry(.82, 1.9); flatG.translate(0, .95, 0); flatG.rotateX(-Math.PI / 2);   // lies on the ground, feet at origin, head toward -z
    const wallG = new T.PlaneGeometry(.8, 1.82); wallG.translate(0, .91, 0);
    const walls = [];
    for (const l of B.lots) {
      if (gdist(l.x, l.z) > 330 || walls.length > 420 || l.h < 6) continue;
      const r = l.ring;
      for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz); if (Ln < 8) continue; let nx = -dz / Ln, nz = dx / Ln; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (ix.inside(mx + nx * 1.5, mz + nz * 1.5)) { nx = -nx; nz = -nz; } if (ix.inside(mx + nx * 4, mz + nz * 4)) continue; const k = Math.floor(Ln / 7); for (let j = 0; j < k; j++) { if (R() > .42) continue; const u = (j + .2 + R() * .6) / k; walls.push([a[0] + dx * u + nx * .22, a[1] + dz * u + nz * .22, Math.atan2(nx, nz), .92 + R() * .14]); } }
    }
    const NG = people.length + 150, gI = new T.InstancedMesh(flatG, silM, NG), wI = new T.InstancedMesh(wallG, silM, Math.max(1, walls.length));
    gI.frustumCulled = wI.frustumCulled = false; gI.userData.noVoid = wI.userData.noVoid = true; gI.renderOrder = wI.renderOrder = 2; S.add(gI, wI);
    const extra = H.spots(ix, 150, F.x, F.z, 300, R, 1.5).filter(([x, z]) => !busy.some(b => Math.hypot(b[0] - x, b[1] - z) < 6)).map(([x, z]) => ({ x, z, s: .92 + R() * .14 }));
    const setG = (i, x, z, s) => { O.position.set(x, .3, z); O.rotation.set(0, Math.atan2(F.x - x, F.z - z), 0); O.scale.set(s, s, s * (1.5 + Math.min(1.2, gdist(x, z) / 260))); O.updateMatrix(); gI.setMatrixAt(i, O.matrix); };
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    S.up(t => {
      const tl = clock(t), r = radius(tl), run = Math.max(0, Math.min(tl, HOLD) - 1.5), y = vy();
      people.forEach((p, i) => {
        const d = Math.min(p.reach, p.speed * run), x = p.x + Math.sin(p.dir) * d, z = p.z + Math.cos(p.dir) * d;
        const inside = Math.hypot(x - F.x, z - F.z) < front(r, x - F.x, z - F.z) - 2;
        p.g.visible = !inside; if (!inside) { p.g.position.x = x; p.g.position.z = z; }
        if (inside) setG(i, x, z, 1); else gI.setMatrixAt(i, zero);
      });
      extra.forEach((p, i) => { if (Math.hypot(p.x - F.x, p.z - F.z) < front(r, p.x - F.x, p.z - F.z) - 2) setG(people.length + i, p.x, p.z, p.s); else gI.setMatrixAt(people.length + i, zero); });
      gI.instanceMatrix.needsUpdate = true;
      walls.forEach((w, i) => { if (Math.hypot(w[0] - F.x, w[1] - F.z) + CLIMB < front(r, w[0] - F.x, w[1] - F.z) - 2) { O.position.set(w[0], .15, w[1]); O.rotation.set(0, w[2], 0); O.scale.setScalar(w[3]); O.updateMatrix(); wI.setMatrixAt(i, O.matrix); } else wI.setMatrixAt(i, zero); });
      wI.instanceMatrix.needsUpdate = true;
    });

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ darkness over everything built so far (and anything added later)
    dark(S.scene); let tick = 0; S.up(() => { if (tick++ % 20 === 2) dark(S.scene, true); });

    S.label('The Watchtower', met[0], 300, met[1]);
    S.label('The Void', F.x, F.y + (K.still ? 1.6 : 6), F.z);
    S.label('The crane comes down on E 45th Street', cb[0], CH_H + 8, cb[1]);
    const tq = K.still ? P2(-183, 60) : P2(-98, 61); S.label('The Thunderbolts', tq[0], K.still ? 3.6 : 9, tq[1]);
    const sl = P2(-70, -40); S.label('Shadows where people stood', sl[0], 6, sl[1]);

    await H.pause();   // a frame between sections (engine.js K.slice)
    // ------------------------------------------------------------ camera
    // Keyframes in step with the loop: the whole tower with the Void a speck above it and the crane on 45th St;
    // down to the crane as the helicopter hits; in to the team on the street as the debris comes down and the
    // front reaches them; up to the Void himself, a black figure against the sky; back out as the dark covers Midtown.
    const C3 = (e, y, u) => W3(e, y, u).toArray();
    const closeAt = (da, d, dy, fov) => [[F.x + Math.sin(facing + da) * d, F.y + dy, F.z + Math.cos(facing + da) * d], [F.x, F.y - .1, F.z], fov];
    const KEYS = {
      wide: [C3(-590, 704, 435), C3(-25, 165, 30), 30],
      wide2: [C3(-520, 678, 510), C3(-25, 165, 30), 30],
      crane: [C3(-225, 50, 63), C3(-100, 72, 60), 54],
      crane2: [C3(-212, 42, 61), C3(-100, 58, 58), 54],
      team: [C3(-116, 5.5, 67.5), C3(-96, 1.2, 60), 42],
      team2: [C3(-104.5, 2.4, 64.5), C3(-95.5, 1.2, 58.8), 42],
      rise: [C3(-112, 58, 62), C3(-90, 72, 60), 46],          // straight up the 45th St canyon, clear of the walls
      mid: [C3(-330, 330, 250), C3(-10, 220, 0), 38],
      close: closeAt(-.7, 8.5, .9, 34),
      close2: closeAt(-.25, 5.2, .35, 34)
    };
    const PATH = [[0, 'wide'], [1.5, 'wide'], [3.2, 'crane'], [5.6, 'crane2'], [7, 'team'], [11.5, 'team2'], [13, 'rise'], [15, 'mid'], [17, 'close'], [24, 'close2'], [27.5, 'mid'], [31, 'wide2'], [LOOP, 'wide']];
    const pA = new T.Vector3(), pB = new T.Vector3(), qA = new T.Vector3(), qB = new T.Vector3(), oA = new T.Vector3(), oB = new T.Vector3();
    const tourAt = tl => {
      let i = 0; while (i < PATH.length - 2 && PATH[i + 1][0] <= tl) i++;
      const [t0, a] = PATH[i], [t1, b] = PATH[i + 1], u = sat((tl - t0) / (t1 - t0)), e = u * u * u * (u * (u * 6 - 15) + 10), eq = ease(sat(u * 1.25));
      const A = KEYS[a], Bk = KEYS[b];
      qA.set(...A[1]); qB.set(...Bk[1]); oA.set(...A[0]).sub(qA); oB.set(...Bk[0]).sub(qB);
      const dA = oA.length(), dB = oB.length(), d = Math.exp(Math.log(dA) + (Math.log(dB) - Math.log(dA)) * e);
      const q = qA.clone().lerp(qB, eq), dir = oA.normalize().lerp(oB.normalize(), e).normalize();
      return { p: q.clone().addScaledVector(dir, d), q, fov: A[2] + (Bk[2] - A[2]) * e };
    };
    const vc = Q.get('vc'), vk = Q.has('vk') ? +Q.get('vk') : null;
    const k0 = vk != null ? tourAt(vk) : null;
    S.cam = k0 ? H.cam(k0.p.toArray(), k0.q.toArray(), k0.fov) : H.cam(...(KEYS[vc] || KEYS.wide)); S.swing = .5; S.camPlanned = true;
    // The planned move runs whenever the view is on its own; any drag hands it to the viewer, Home gives it back.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let view = null;
    S.up(t => {
      if (still || frozen != null) return;
      if (!view || view.S !== S) view = (window.NYC && NYC.views || []).find(v => v.S === S && v.controls) || null;
      if (!view || !view.swing || (view.opts.passive && !Q.has('tour'))) return;
      const k = tourAt(clock(t)), c = view.controls;
      c.minDistance = 1; c.maxDistance = 6000;
      c.target.copy(k.q); view.cam.position.copy(k.p); view.cam.fov = k.fov;
      view.azimuth = Math.atan2(k.p.x - k.q.x, k.p.z - k.q.z) - view.swing * Math.sin((S.t - (view.swingStart || 0)) * .055);
    });
    S.frameAt = (e, y, u) => W3(e, y, u).toArray();
    if (K.still) {
      // One frame, from the roadway of E 45th Street: he hangs a few metres over it with the dark lying flat on
      // the asphalt under him and the people it took left as shadows on the road and the wall; the crane is
      // coming down across the street behind him and the Watchtower stands over the block.
      S.still = 6.1; S.stillFrom = 5; S.maxPolar = Math.PI * .72; S.swing = 0;
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? H.cam(C3(-202.5, 1.7, 62.9), C3(-191.5, 5.6, 60.5), 80) : H.cam(C3(-201, 1.7, 62.7), C3(-190, 5.06, 60.8), 70);
      S.orbit = { az: [-.35, .35], dist: [.6, 1.25], polar: [1.25, 2.1] };
      if (window.STK) { await H.pause(); stillStreet(S, { P2, F, ix, silM, flatG, wallG }); dark(S.scene, true); }
    }
  };

  // E 45th Street at the frozen moment. Street frame: e east, u uptown (metres from the tower).
  function stillStreet(S, c) {
    const k = STK.kit(S, { seed: 2025 }), rnd = k.rnd, U0 = 60.3, E0 = -195.2;
    const side = sg => { let u = U0; while (Math.abs(u - U0) < 20 && !c.ix.inside(...c.P2(E0, u), .2)) u += sg * .2; return u; };
    const uS = side(-1), uN = side(1), kS = uS + 3.6, kN = uN - 3.6;   // building lines, kerbs
    const q0 = c.P2(E0, U0);
    k.push(q0[0], .25, q0[1], GRID);   // x east, z downtown
    const Z = u => -(u - U0), X = e => e - E0;
    // the roadway: patches, sealed cracks, covers, what people let go of when they ran
    for (let i = 0; i < 30; i++) k.slab(k.pick(['#3b3d41', '#4a4c50', '#414347', '#35373a']), rnd(-22, 22), rnd(Z(kN) + 1, Z(kS) - 1), rnd(1, 4.5), rnd(.8, 2.2), rnd(-.04, .04), .012);
    for (let i = 0; i < 18; i++) k.crack(rnd(-20, 20), rnd(Z(kN) + 1, Z(kS) - 1), rnd(2, 6), Math.PI / 2 + rnd(-.5, .5), '#232427');
    k.manhole(-6.2, -1.2, 1); k.manhole(3.5, 2.4); k.manhole(11, -2.2); k.grate(-4.4, Z(kS) - .5); k.grate(8, Z(kN) + .5);
    k.papers(-5, 0, 7, 30); k.papers(4, 1, 8, 22);
    for (let e = -24; e < 24; e += 6) for (const u of [-1.7, 1.7]) k.slab('#c9c7bd', e, u, 3, .13, 0, .014);   // lane lines
    for (let i = 0; i < 7; i++) k.slab('#c9c7bd', 13, Z(kN) + 1.2 + i * 1.25, 3.2, .6, 0, .014);              // the crossing at the west end
    // what the wreck beyond him has thrown up: pale dust low over the road, drifting this way
    k.dust(19, -2, 7, 30, { y: .8, h: 7, size: 4.5, shade: .82, alpha: .3 }); k.dust(11, 0, 5, 14, { y: .5, h: 3, size: 3.5, shade: .8, alpha: .2 });
    for (const [e, u, t] of [[-7.4, 1.6, 0], [-6.6, -1.9, 1], [-3.2, 2.6, 2], [-5.2, -.4, 3], [-8.1, -.3, 2], [1.5, 3.2, 0], [-2.4, -2.6, 1]]) {
      if (t === 0) { k.box('matte', '#2a2f3a', e, 0, Z(U0 + u), .42, .3, .2, rnd(3)); k.rod('matte', '#1c1f26', [e - .1, .3, Z(U0 + u)], [e + .25, .02, Z(U0 + u) + .35], .012, 4); }   // a bag
      else if (t === 1) { k.cyl('matte', '#e8e4da', e, .04, Z(U0 + u), .04, .12, 8, Math.PI / 2, rnd(3)); k.disc('#3a2a1c', e + .15, Z(U0 + u) + .1, .22, .02); }   // a coffee, spilt
      else if (t === 2) k.box('glass', '#15171a', e, 0, Z(U0 + u), .075, .012, .15, rnd(3));   // a phone
      else { k.box('matte', '#7a1f1f', e, 0, Z(U0 + u), .3, .1, .11, rnd(3)); k.box('matte', '#7a1f1f', e + .5, 0, Z(U0 + u) + .3, .3, .1, .11, rnd(3)); }   // shoes
    }
    // kerbs and pavements: lamps, signs, hydrant, bins, a food cart left standing, bikes, scaffolding on the north side
    for (const sg of [-1, 1]) { const zk = Z(sg < 0 ? kS : kN) - sg * -.7;
      for (let e = 12; e <= 24; e += 12) k.lamp(e + (sg < 0 ? 3 : -2), zk, sg < 0 ? Math.PI : 0, 7.5, '#2b3a33');   // none near the camera: seen from under, a lamp arm crosses the whole frame
      k.signpost(6.5, zk, sg * Math.PI / 2, '#b3261e'); k.bin(13.5, zk);
    }
    k.hydrant(-1.5, Z(kS) + .7); k.newsbox(2.2, Z(kS) + .8, Math.PI, '#24427c'); k.newsbox(2.9, Z(kS) + .8, Math.PI, '#b3261e'); k.bikeRack(9, Z(kS) + .9, Math.PI / 2, 3);
    k.bike(-12.5, Z(kS) + .9, .3, '#8a2f1c', 1.35); k.sandwich(-3.8, Z(kS) + 1.6, .4); k.planter(15.5, Z(kS) + 1.7); k.planter(-17.5, Z(kS) + 1.7);
    k.trafficCone(-3.4, Z(kN) + 1.2); k.trafficCone(-1.2, Z(kN) + 1.4, 1); k.barrier(1.5, Z(kN) + 1.3, .3, 'steel'); k.bags(12, Z(kN) - .8, 5);
    // traffic left where it stopped, doors open: a cab and a van this side of him, a car beyond
    k.car(-13.5, Z(kN) + 3.2, Math.PI / 2 + .12, { type: 'taxi' }); k.car(13, Z(kS) - 3, -Math.PI / 2 - .2, { type: 'van', col: '#e8e6e0' }); k.car(21, Z(kN) + 3.4, Math.PI / 2, { type: 'sedan' });
    k.pop();
    k.finish('E 45th Street, still').children.forEach(m => { if (m.material) { m.material = m.material.clone(); } });   // their own copies: the dark patches what it draws on
    // the people the dark has reached: shadows on the road under him and up the wall on the downtown side
    const O = new T.Object3D(), fl = [[-2.6, 1.2, 1], [1.8, -2.1, 1.05], [-.6, 3.4, .95], [3.4, 1.9, 1], [-3.9, -1.7, .9], [.9, .6, 1.1], [4.6, -.6, .62], [-1.5, -3.6, 1]], wl = [-7.5, -5.9, -2.2, 1.4, 2.3, 6.8, 9.5];
    const gI = new T.InstancedMesh(c.flatG, c.silM, fl.length), wI = new T.InstancedMesh(c.wallG, c.silM, wl.length);
    fl.forEach(([e, u, s2], i) => { const q = c.P2(E0 + e, U0 + u); O.position.set(q[0], .3, q[1]); O.rotation.set(0, Math.atan2(c.F.x - q[0], c.F.z - q[1]), 0); O.scale.set(s2, s2, s2 * 1.7); O.updateMatrix(); gI.setMatrixAt(i, O.matrix); });
    wl.forEach((e, i) => { const q = c.P2(E0 + e, uS + .06); O.position.set(q[0], .32, q[1]); O.rotation.set(0, GRID + Math.PI, 0); O.scale.setScalar(i === 4 ? .62 : 1 + (i % 3) * .04); O.updateMatrix(); wI.setMatrixAt(i, O.matrix); });
    for (const m of [gI, wI]) { m.frustumCulled = false; m.userData.noVoid = true; m.renderOrder = 2; S.add(m); }
    // those still on the street: running out of it at both ends, two stopped against the wall looking up
    const P = (e, u, ry, o) => { const q = c.P2(E0 + e, U0 + u); return k.person(q[0], q[1], ry, { y: .25, lod: 1, ...o }); };
    const west = Math.atan2(-K.EAST[0], -K.EAST[1]), east = west + Math.PI;
    for (const [e, u, d] of [[-10.5, -2.2, west + .2], [-12.5, 1.2, west - .1], [-15.5, -.6, west], [-9.2, 4.9, west - .3], [11.5, 1, east], [14, -2.5, east + .2], [17.5, 2.2, east - .2], [9.5, 4.6, east + .1]]) P(e, u, d, { pose: 'run' });
    const up = (e, u) => { const q = c.P2(E0 + e, U0 + u); return Math.atan2(c.F.x - q[0], c.F.z - q[1]); };
    P(-6.4, uS - U0 + 1.1, up(-6.4, uS - U0 + 1.1), { pose: 'watch' }); P(7.6, uS - U0 + 1.3, up(7.6, uS - U0 + 1.3), { pose: 'crouch' });
  }
})();
