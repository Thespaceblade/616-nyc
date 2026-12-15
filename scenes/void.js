// 616 NYC: the Void over Midtown (Thunderbolts*, 2025), centred on the Watchtower at 200 Park Avenue.
// A caped figure hangs upright in the air off the tower's west face; the darkness starts at him and
// spreads as an expanding front over facades and streets; people along it are left as shadow imprints;
// a falling helicopter brings a tower crane down across E 45th Street.
(() => {
  if (!window.SC || !SC.void || !window.K) return;
  const { T, ll, mg, GRID, std, box, glow, rng } = K;
  const Q = new URLSearchParams(location.search);
  const LOOP = 40, RMAX = 640;

  // ---------------------------------------------------------------- darkness: patch scene materials
  // Every lit mesh material gets a world-space test against a sphere growing from the figure.
  function darkener(uni) {
    const seen = new WeakSet();
    let late = false;
    const patch = m => {
      if (!m || seen.has(m)) return; seen.add(m); if (late) m.needsUpdate = true;
      if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial) || m.userData.noVoid) return;
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(m, sh, r);
        sh.uniforms.uVoid = uni;
        sh.vertexShader = 'varying vec3 vVoidW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 vw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nvw=instanceMatrix*vw;\n#endif\nvVoidW=(modelMatrix*vw).xyz;}');
        sh.fragmentShader = 'varying vec3 vVoidW;uniform vec4 uVoid;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>',
          `{float vd=distance(vVoidW,uVoid.xyz);
            float vn=sin(vVoidW.x*.071+vVoidW.y*.05)*sin(vVoidW.z*.063-vVoidW.y*.04)+.5*sin(vVoidW.x*.23+vVoidW.z*.19+vVoidW.y*.31);
            float vr=uVoid.w+vn*min(9.,uVoid.w*.25);
            float vk=smoothstep(vr,vr-min(7.,uVoid.w*.5+.01),vd);
            float ve=smoothstep(vr+10.,vr-3.,vd)*(1.-vk);
            float vl=dot(gl_FragColor.rgb,vec3(.3,.59,.11));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(vl*.045+.004,vl*.045+.004,vl*.05+.006),vk*.96);
            gl_FragColor.rgb*=1.-ve*.55;}
          #include <tonemapping_fragment>`);
      };
      m.customProgramCacheKey = () => key + '|void';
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

  SC.void.build = function (S, D) {
    const H = SC._h, R = rng(2025);
    // Clear afternoon turning sour: the film's finale is in daylight, the dark is the Void's alone.
    H.P.voidDay = H.P.voidDay || { sky: { top: '#52779d', mid: '#cfd6d8', bot: '#8d9596', sun: [-.45, .55, .5], sunCol: '#fff0d6', fog: '#bcc5c9', near: 420, far: 3200 }, li: { sky: '#d6e0ea', ground: '#4a453d', hemi: 1.1, sunCol: '#fff0d8', sun: 2.5, dir: [-.45, .7, .5] }, lit: .12, exp: 1 };
    const gct = ll(D, 40.75272, -73.97723), met = ll(D, 40.75352, -73.97653), chr = ll(D, 40.75162, -73.97546);
    const B = H.base(S, D, 'voidDay', { cut: [[gct[0], gct[1], 62], [met[0], met[1], 48], [chr[0], chr[1], 30]], shadow: 600, at: [met[0], 0, met[1]] });
    const ix = B.ix;
    L.tower(S, met[0], met[1], { ry: GRID + Math.PI, sign: null, variant: 'watchtower', lit: B.lit + .6 });
    const gc = L.grandCentral(S, gct[0], gct[1]); if (gc) gc.rotation.y = GRID;
    const ch = L.chrysler(S, chr[0], chr[1], B.lit + .3); if (ch) ch.rotation.y = GRID;
    const P2 = (e, u) => mg(met, e, u);

    // ------------------------------------------------------------ clock
    const frozen = Q.has('vt') ? +Q.get('vt') : null;
    const clock = t => frozen ?? (t % LOOP);
    const ease = u => u * u * (3 - 2 * u), sat = u => Math.max(0, Math.min(1, u));
    const radius = tl => tl < 1 ? 0 : tl < 27 ? RMAX * Math.pow((tl - 1) / 26, 1.6) : tl < 34 ? RMAX : RMAX * (1 - ease((tl - 34) / 6));

    // ------------------------------------------------------------ the figure, upright in the air
    const fp = P2(-88, -12), FY = 212, F = new T.Vector3(fp[0], FY, fp[1]);
    const cp = P2(-88 - 12, -12 - 25), camP = [cp[0], FY + 17, cp[1]];
    const fig = new T.Group(); fig.position.copy(F); fig.rotation.y = Math.atan2(camP[0] - F.x, camP[2] - F.z) + .25; S.add(fig);
    if (window.CH) { try { CH.figure({ add: g => fig.add(g), up: f => S.up(f), label() {} }, 'civilian', 0, 0, { y: -.92, outfit: 'casual', pose: 'stand' }); } catch (e) { console.warn('void figure', e); } }
    // cape: a long cloth from the shoulders, hanging and stirring
    const capeG = new T.PlaneGeometry(1, 1, 8, 14), cpos = capeG.attributes.position, cape0 = cpos.array.slice();
    const cape = new T.Mesh(capeG, new T.MeshStandardMaterial({ color: '#232a44', roughness: .72, metalness: .05, side: T.DoubleSide }));
    cape.castShadow = true; fig.add(cape);
    const wave = t => { for (let i = 0; i < cpos.count; i++) { const u = cape0[i * 3] + .5, v = .5 - cape0[i * 3 + 1]; const w = .44 + v * .62, x = (u - .5) * w, s = v * v; cpos.setXYZ(i, x + Math.sin(t * 1.3 + v * 4) * .05 * s, .55 - v * 1.55 + Math.sin(t * 2.1 + u * 5 + v * 3) * .02 * s, -.13 - Math.abs(x) * .12 * (1 - v) - s * .34 - Math.sin(t * 1.7 + v * 5 + u * 2.2) * .13 * s - Math.cos(t * .9 + u * 6) * .05 * v); } cpos.needsUpdate = true; capeG.computeVertexNormals(); };
    wave(0);
    fig.traverse(o => { o.userData.noVoid = true; if (o.isMesh && o !== cape && o.material && o.material.isMeshStandardMaterial) { o.material = o.material.clone(); const hsl = {}; o.material.color.getHSL(hsl); if (hsl.l < .16) o.material.color.set('#8d9199'); o.material.emissive.copy(o.material.color); o.material.emissiveIntensity = .22; } });
    const halo = glow(S, '#ffe9b0', 5, F.x, F.y + .2, F.z, .3), halo2 = glow(S, '#fff6dc', 2, F.x, F.y + .3, F.z, .3);
    const lamp = new T.PointLight('#ffe2a8', .9, 40, 1.6); lamp.position.set(F.x, F.y + 1.5, F.z); S.add(lamp);
    S.up(t => { const tl = clock(t), bob = Math.sin(t * .7) * .18; fig.position.y = FY + bob; wave(t); const k = .75 + sat(radius(tl) / 60) * .5; halo.material.opacity = .3 * k; halo2.material.opacity = .3 * k; lamp.intensity = .9 * k; halo.position.y = halo2.position.y = FY + bob + .2; });

    // ------------------------------------------------------------ the darkness
    const uni = { value: new T.Vector4(F.x, F.y, F.z, 0) };
    const dark = darkener(uni);
    // soft shell: the wall of dark seen from outside / the gloom from inside
    const shellM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec3 n;varying vec3 vp;varying vec3 wp;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vp=-mv.xyz;wp=position;gl_Position=projectionMatrix*mv;}', fragmentShader: `uniform float t;uniform float a;varying vec3 n;varying vec3 vp;varying vec3 wp;void main(){float f=pow(1.-abs(dot(normalize(vp),normalize(n))),3.);float w=.5+.5*sin(wp.x*9.+t*.6)*sin(wp.y*11.-t*.4)*sin(wp.z*8.+t*.5);gl_FragColor=vec4(vec3(.012,.012,.016),(.05+f*.5*(.6+.4*w))*a);${K.OUT}}` });
    const shell = new T.Mesh(new T.SphereGeometry(1, 64, 40), shellM); shell.position.copy(F); shell.renderOrder = 5; shell.frustumCulled = false; S.add(shell);
    // wisps: dark smoke riding the front where it meets the ground, and curling off the figure
    const NW = 220, wp = new Float32Array(NW * 3), wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(wp, 3));
    const wseed = Array.from({ length: NW }, () => [R() * 6.283, R(), R(), R()]);
    const wisps = new T.Points(wg, new T.PointsMaterial({ map: K.smokeTex, color: '#050507', size: 30, transparent: true, opacity: .35, depthWrite: false })); wisps.frustumCulled = false; wisps.renderOrder = 6; S.add(wisps);
    const NA = 60, ap = new Float32Array(NA * 3), ag = new T.BufferGeometry(); ag.setAttribute('position', new T.BufferAttribute(ap, 3));
    const aura = new T.Points(ag, new T.PointsMaterial({ map: K.smokeTex, color: '#030304', size: 5, transparent: true, opacity: .0, depthWrite: false })); aura.frustumCulled = false; aura.visible = false; aura.renderOrder = 6; S.add(aura);
    const aseed = Array.from({ length: NA }, () => [R() * 6.283, R(), R(), R()]);
    S.up(t => {
      const tl = clock(t), r = radius(tl); uni.value.w = r; uni.value.y = fig.position.y;
      shell.scale.setScalar(Math.max(.001, r)); shellM.uniforms.t.value = t; shellM.uniforms.a.value = sat(r / 6);
      const rg = r > F.y ? Math.sqrt(r * r - F.y * F.y) : -1;
      for (let i = 0; i < NW; i++) { const s = wseed[i]; if (rg < 0) { wp[i * 3 + 1] = -999; continue; } const a = s[0] + Math.sin(t * .2 + s[1] * 9) * .02, rr = rg + (s[1] - .6) * 26; wp[i * 3] = F.x + Math.cos(a) * rr; wp[i * 3 + 1] = 4 + s[2] * 34 + Math.sin(t * .8 + s[3] * 20) * 3; wp[i * 3 + 2] = F.z + Math.sin(a) * rr; }
      wg.attributes.position.needsUpdate = true;
      const on = sat((tl - .6) / 2) * (1 - sat((tl - 35) / 4));
      aura.material.opacity = .55 * on;
      for (let i = 0; i < NA; i++) { const s = aseed[i], k = (t * (.06 + s[1] * .06) + s[2]) % 1, a = s[0] + k * 2.4, rr = .5 + k * (5 + s[3] * 9); ap[i * 3] = F.x + Math.cos(a) * rr; ap[i * 3 + 1] = fig.position.y - .4 - k * (6 + s[1] * 30) + s[3] * 1.5; ap[i * 3 + 2] = F.z + Math.sin(a) * rr; }
      ag.attributes.position.needsUpdate = true;
    });

    // ------------------------------------------------------------ the crane on E 45th Street
    // Hammerhead tower crane on the north kerb at Vanderbilt Avenue, serving the block to its north.
    const cb = P2(-93, 41), roof = (ix.inside(cb[0], cb[1]) || { h: 88 }).h, HINGE = 9, LU = 41, CH_H = roof + HINGE + LU, JIB = 46, CJ = 14;
    const tgt = P2(-93, 76), phi = Math.atan2(tgt[0] - cb[0], tgt[1] - cb[1]), jibAz = GRID + Math.PI * .5 + .5;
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
    // site hoarding and a steel stack at its foot
    const sb = P2(-96, 51.5), site = new T.Group(); site.position.set(sb[0], 0, sb[1]); site.rotation.y = GRID; S.add(site);
    const ply = std('#2d5a3c', .85); site.add(box(14, 2.4, .12, ply, 0, 1.2, -3.2), box(.12, 2.4, 6.4, ply, -7, 1.2, 0), box(.12, 2.4, 6.4, ply, 7, 1.2, 0));
    for (let i = 0; i < 5; i++) site.add(box(6, .25, .25, std('#7b4a35', .6, .5), -3.5, .3 + i * .27, 1.6 - (i % 2) * .3));
    // how far the top can fall before it meets a roof or the street
    const samples = []; for (let y = 6; y <= LU + 7; y += 4) samples.push(new T.Vector3(0, y, 0)); for (let x = 4; x <= JIB; x += 4) samples.push(new T.Vector3(x, LU - 5.5, 0)); for (let x = -4; x >= -CJ; x -= 4) samples.push(new T.Vector3(-x * 0 + x, LU - 6, 0));
    const V = new T.Vector3(); let THMAX = 1.5, hit = new T.Vector3(tgt[0], 80, tgt[1]);
    for (let th = .05; th < 1.6 && THMAX === 1.5; th += .01) { tilt.rotation.x = th; pivot.updateMatrixWorld(true); for (const s of samples) { V.copy(s).applyMatrix4(top.matrixWorld); const l = ix.inside(V.x, V.z); if (V.y < 1 || (l && l.h > V.y && !(th < .5 && l.h <= roof + .5))) { THMAX = th; hit.copy(V); if (l) hit.y = Math.max(hit.y, l.h); break; } } }
    tilt.rotation.x = 0;
    // the helicopter whose pilot is taken first
    const heli = K.heli({ col: '#27405e' }); heli.scale.setScalar(.82); S.add(heli);
    const rotor = heli.children.find(c => c.isGroup && c.children.length === 4);
    const h0 = P2(-104, 2), hs = new T.Vector3(h0[0], 218, h0[1]), hc = new T.Vector3(cb[0], CH_H - 3, cb[1]).add(new T.Vector3(Math.sin(jibAz + Math.PI / 2), 0, Math.cos(jibAz + Math.PI / 2)).multiplyScalar(-9)), hg = P2(-76, 60), he = new T.Vector3(hg[0], 2.2, hg[1]);
    const smokeN = 40, sp = new Float32Array(smokeN * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    const trail = new T.Points(sg, new T.PointsMaterial({ map: K.smokeTex, color: '#1b1b1c', size: 9, transparent: true, opacity: .0, depthWrite: false })); trail.frustumCulled = false; S.add(trail);
    const burn = glow(S, '#ff9a3c', 14, he.x, 3, he.z, 0), burnL = new T.PointLight('#ff8a30', 0, 45, 1.6); burnL.position.set(he.x, 4, he.z); S.add(burnL);
    const heliAt = (tl, out) => { if (tl < T_H) return out.copy(hs).add(V.set(Math.sin(tl * .6) * 3, Math.sin(tl * .9) * 1.2, Math.cos(tl * .5) * 3)); if (tl < T_C) { const u = (tl - T_H) / (T_C - T_H); return out.lerpVectors(hs, hc, u).add(V.set(Math.sin(u * 9) * 5 * (1 - u), -u * u * 0 + Math.sin(u * 3.14) * 6, Math.cos(u * 9) * 5 * (1 - u))); } const u = sat((tl - T_C) / 3.2); out.lerpVectors(hc, he, u); out.y = hc.y + (he.y - hc.y) * u * u; return out; };
    const T_H = 4.2, T_C = 7, T_F = 4.4, T_I = T_C + T_F;
    // debris from where the jib bites the roof
    const ND = 170, deb = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), std('#8f8a80', .9), ND), deb2 = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), yellow, 40);
    deb.castShadow = deb2.castShadow = true; deb.frustumCulled = deb2.frustumCulled = false; S.add(deb, deb2);
    const fd = [Math.sin(phi), Math.cos(phi)];
    const mk = n => Array.from({ length: n }, (_, i) => { const a = R() * 6.283, sp2 = 2 + R() * 9, v = [Math.cos(a) * sp2 - fd[0] * (3 + R() * 6), 2 + R() * 9, Math.sin(a) * sp2 - fd[1] * (3 + R() * 6)], p0 = [hit.x + (R() - .5) * 10 - fd[0] * 2, hit.y + R() * 3, hit.z + (R() - .5) * 10 - fd[1] * 2];
      let land = 60, ly = .25; for (let s = .1; s < 9; s += .1) { const x = p0[0] + v[0] * s, z = p0[2] + v[2] * s, y = p0[1] + v[1] * s - 4.9 * s * s, l = ix.inside(x, z), gy = l ? l.h : .25; if (y <= gy + .2) { land = s; ly = l && y < gy - 3 ? null : gy; if (ly === null) { ly = Math.max(.25, y); v[0] = v[2] = 0; } break; } }
      return { p0, v, land, ly, sz: [.3 + R() * 1.5, .2 + R() * .7, .3 + R() * 1.1], rot: [R() * 6, R() * 6, R() * 6], w: [R() * 4 - 2, R() * 4 - 2, R() * 4 - 2], d: R() * .5 }; });
    const DB = mk(ND), DB2 = mk(40); DB2.forEach(d => { d.sz = [.12, .12, 1 + R() * 3]; });
    const O = new T.Object3D();
    const drop = (mesh, list, td) => { list.forEach((d, i) => { const s = Math.min(d.land, Math.max(0, td - d.d)); if (td <= d.d) { O.scale.setScalar(0); } else { O.position.set(d.p0[0] + d.v[0] * s, s >= d.land ? d.ly + d.sz[1] / 2 : d.p0[1] + d.v[1] * s - 4.9 * s * s, d.p0[2] + d.v[2] * s); O.rotation.set(d.rot[0] + d.w[0] * s, d.rot[1] + d.w[1] * s, d.rot[2] + d.w[2] * s); O.scale.set(...d.sz); } O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
    const dustN = 46, dp = new Float32Array(dustN * 3), dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    const dust = new T.Points(dg, new T.PointsMaterial({ map: K.smokeTex, color: '#b9b2a4', size: 20, transparent: true, opacity: 0, depthWrite: false })); dust.frustumCulled = false; S.add(dust);
    const dseed = Array.from({ length: dustN }, () => [R() * 6.283, R(), R(), R()]);
    const HP = new T.Vector3(), HP2 = new T.Vector3();
    S.up(t => {
      const tl = clock(t);
      // helicopter
      heliAt(tl, HP); heli.position.copy(HP); const spin = tl < T_H ? 0 : (tl - T_H) * (tl - T_H) * .9;
      heli.rotation.set(tl < T_H ? 0 : Math.sin(tl * 3) * .5, 1.2 + spin, tl < T_H ? 0 : .35 + Math.sin(tl * 2.3) * .4); if (rotor) rotor.rotation.y = t * (tl > T_C ? 6 : 30);
      const crashed = tl > T_C + 3.2; heli.visible = tl < 36; if (crashed) heli.rotation.set(.18, 2.1, .55);
      trail.material.opacity = tl > T_H && tl < 36 ? .55 : 0;
      for (let i = 0; i < smokeN; i++) { const back = i * .09, tt = Math.max(T_H, tl - back); heliAt(Math.min(tt, T_C + 3.2), HP2); const rise = crashed ? ((t * .35 + i / smokeN) % 1) * 26 : back * 2.5; sp[i * 3] = HP2.x + Math.sin(i * 7.1) * (crashed ? 2 + rise * .15 : .6); sp[i * 3 + 1] = HP2.y + rise; sp[i * 3 + 2] = HP2.z + Math.cos(i * 5.3) * (crashed ? 2 + rise * .15 : .6); }
      sg.attributes.position.needsUpdate = true;
      const fl = crashed && tl < 36 ? .75 + Math.sin(t * 17) * .2 : 0; burn.material.opacity = fl; burnL.intensity = fl * 5;
      // crane
      const u = sat((tl - T_C) / T_F), shake = tl > T_C && tl < T_C + .5 ? Math.sin(t * 60) * .012 : 0;
      tilt.rotation.x = tl > 37.5 ? 0 : THMAX * Math.pow(u, 2.4) + shake - (u >= 1 ? Math.exp(-(tl - T_I) * 3) * Math.sin((tl - T_I) * 14) * .012 : 0);
      top.rotation.y = jibAz - phi + (tl > 37.5 ? 0 : u * .22);
      const td = tl > 37.5 ? 0 : tl - T_I; drop(deb, DB, td); drop(deb2, DB2, td);
      const du = sat(td / 7); dust.material.opacity = td > 0 ? .5 * (1 - du) * sat(td * 4) : 0; dust.material.size = 14 + du * 40;
      for (let i = 0; i < dustN; i++) { const s = dseed[i], rr = (4 + s[1] * 22) * Math.sqrt(du + .05); dp[i * 3] = hit.x + Math.cos(s[0]) * rr - fd[0] * du * 8; dp[i * 3 + 1] = Math.max(2, hit.y * (1 - du * (.3 + s[2] * .7)) + s[3] * 8); dp[i * 3 + 2] = hit.z + Math.sin(s[0]) * rr - fd[1] * du * 8; }
      dg.attributes.position.needsUpdate = true;
    });

    // ------------------------------------------------------------ people (real scale, same figures throughout)
    const people = [];
    const gdist = (x, z) => Math.hypot(x - F.x, z - F.z);
    function person(x, z, o = {}) {
      if (!window.CH || ix.inside(x, z, 1)) return;
      let dir = o.dir; if (dir == null) { dir = Math.atan2(x - F.x, z - F.z); }
      const pose = o.pose || 'run', speed = pose === 'run' ? 3.2 + R() * 1.6 : 0;
      let reach = 0; if (speed) { for (let s = 1; s < 34; s++) { const d = s * speed; if (ix.inside(x + Math.sin(dir) * d, z + Math.cos(dir) * d, 1.2)) break; reach = d; } }
      let g; try { g = CH.figure(S, 'civilian', x, z, { ry: pose === 'run' ? dir : dir + Math.PI + (R() - .5) * .6, pose, phase: R() * 6, outfit: o.outfit || ['', '', 'casual', 'tailored', 'student', ''][(R() * 6) | 0] }); } catch (e) { return; }
      people.push({ g, x, z, dir, speed, reach, gone: false });
    }
    // E 45th Street under the crane: running from the fall, a few frozen looking up, site crew
    const along = (e, u) => { const q = P2(e, u); return q; }, eastA = Math.atan2(K.EAST[0], K.EAST[1]);
    for (let i = 0; i < 30; i++) { const e = -150 + R() * 82, u = 53 + R() * 14, q = along(e, u); const west = e < -92; person(q[0], q[1], { dir: eastA + (west ? Math.PI : 0) + (R() - .5) * .25, pose: R() < .2 ? 'watch' : 'run' }); }
    for (let i = 0; i < 4; i++) { const q = along(-80 + i * 2.2, 66 + (i % 2) * 1.5); person(q[0], q[1], { pose: i % 2 ? 'watch' : 'run', outfit: 'crew', dir: eastA + Math.PI }); }
    // Vanderbilt Avenue below the figure and the tower's forecourts
    for (let i = 0; i < 26; i++) { const q = along(-78 + R() * 16, -80 + R() * 130); person(q[0], q[1], { dir: Math.atan2(K.UP[0], K.UP[1]) + (q && R() < .5 ? Math.PI : 0), pose: R() < .25 ? 'watch' : 'run' }); }
    H.spots(ix, 30, F.x, F.z, 210, R, 2).forEach(([x, z, a]) => { if (gdist(x, z) < 40) return; const away = Math.atan2(x - F.x, z - F.z), d1 = a + Math.PI / 2, pick = Math.cos(d1 - away) > 0 ? d1 : d1 + Math.PI; person(x, z, { dir: pick, pose: R() < .2 ? 'watch' : 'run' }); });
    // traffic stopped where it stood, some of it slewed across the lanes
    { const Rc = rng(77); K.cars(S, H.spots(ix, 90, F.x, F.z, 330, Rc, 2.6).map(c => [c[0], c[1], c[2] + (Rc() < .5 ? Math.PI : 0) + (Rc() < .25 ? (Rc() - .5) * 1.2 : 0), 0])); }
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
    const extra = H.spots(ix, 150, F.x, F.z, 300, R, 1.5).map(([x, z]) => ({ x, z, s: .92 + R() * .14 }));
    const setG = (i, x, z, s) => { O.position.set(x, .3, z); O.rotation.set(0, Math.atan2(F.x - x, F.z - z), 0); O.scale.set(s, s, s * (1.5 + Math.min(1.2, gdist(x, z) / 260))); O.updateMatrix(); gI.setMatrixAt(i, O.matrix); };
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    S.up(t => {
      const tl = clock(t), r = radius(tl), run = Math.max(0, Math.min(tl, 34) - 2.5);
      people.forEach((p, i) => {
        const d = Math.min(p.reach, p.speed * run), x = p.x + Math.sin(p.dir) * d, z = p.z + Math.cos(p.dir) * d;
        const inside = Math.hypot(x - F.x, F.y, z - F.z) < r - 3;
        p.g.visible = !inside; if (!inside) { p.g.position.x = x; p.g.position.z = z; }
        if (inside) setG(i, x, z, 1); else gI.setMatrixAt(i, zero);
      });
      extra.forEach((p, i) => { if (Math.hypot(p.x - F.x, F.y, p.z - F.z) < r - 3) setG(people.length + i, p.x, p.z, p.s); else gI.setMatrixAt(people.length + i, zero); });
      gI.instanceMatrix.needsUpdate = true;
      walls.forEach((w, i) => { if (Math.hypot(w[0] - F.x, F.y, w[1] - F.z) < r - 3) { O.position.set(w[0], .15, w[1]); O.rotation.set(0, w[2], 0); O.scale.setScalar(w[3]); O.updateMatrix(); wI.setMatrixAt(i, O.matrix); } else wI.setMatrixAt(i, zero); });
      wI.instanceMatrix.needsUpdate = true;
    });

    // ------------------------------------------------------------ darkness over everything built so far (and anything added later)
    dark(S.scene); let tick = 0; S.up(() => { if (tick++ % 20 === 2) dark(S.scene, true); });

    S.label('The Watchtower', met[0], 300, met[1]);
    S.label('The Void', F.x, F.y + 5, F.z);
    S.label('The crane comes down on E 45th Street', cb[0], CH_H + 8, cb[1]);
    const sl = P2(-76, -40); S.label('Shadows where people stood', sl[0], 6, sl[1]);

    // ------------------------------------------------------------ camera: south-west of the figure, looking up Vanderbilt
    // to E 45th Street with the tower's west face on the right. The swing stays in open air over Vanderbilt Avenue.
    S.cam = H.cam(camP, [F.x, F.y - 1.5, F.z], 48); S.swing = .5; S.camPlanned = true;
    const vc = Q.get('vc');
    if (vc === 'crane') { const p = P2(-140, 84), q = P2(-93, 52); S.cam = H.cam([p[0], 142, p[1]], [q[0], 104, q[1]], 55); }
    if (vc === 'street') { const p = P2(-126, 57), q = P2(-100, 60); S.cam = H.cam([p[0], 6.5, p[1]], [q[0], 1.5, q[1]], 55); }
    if (vc === 'close') { const p = [F.x + (camP[0] - F.x) * .14, F.y + 1.2, F.z + (camP[2] - F.z) * .14]; S.cam = H.cam(p, [F.x, F.y + .1, F.z], 30); }
    if (vc === 'wide') { const p = P2(-420, 330); S.cam = H.cam([p[0], 520, p[1]], [met[0], 60, met[1]], 42); }
    if (vc === 'crane2') { const p = P2(-150, 20), q = P2(-93, 58); S.cam = H.cam([p[0], 150, p[1]], [q[0], 96, q[1]], 50); }
  };
})();
