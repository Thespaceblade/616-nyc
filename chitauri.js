// Invasion kit for the 2012 battle: sky-serpent troop carriers, lanky armoured foot soldiers and hover skiffs.
// Everything is generated in code, at real scale (metres), in the site's stylised look. The designs are this
// site's own interpretation of an armoured alien army, not copies of any film asset.
// window.CHI: soldier / troops (instanced), skiff / swarm (instanced), leviathan (segment chain), invasion (whole battle).
window.CHI = (function () {
  const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
  const rng = K.rng, clamp = T.MathUtils.clamp, PI = Math.PI;
  const COL = { skin: C('#4a5359'), arm: C('#7c8389'), dark: C('#262b30'), brass: C('#8f7f5f'), bone: C('#d2cab4'), hull: C('#3b444d'), hull2: C('#58626b'), belly: C('#b0a288'), belly2: C('#8c8170'), maw: C('#3a1d22') };
  const GLOW = '#7fe0ff';

  // ---------- geometry kit: merges coloured parts into one buffer (one draw call per model)
  function Kit() { this.P = []; this.N = []; this.Cl = []; }
  Kit.prototype.add = function (geo, col, m) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, gc = g.attributes.color && g.attributes.color.array;
    const ord = m && m.determinant() < 0 ? [0, 6, 3] : [0, 3, 6];
    for (let i = 0; i < p.length; i += 9) for (const o of ord) {
      this.P.push(p[i + o], p[i + o + 1], p[i + o + 2]); this.N.push(n[i + o], n[i + o + 1], n[i + o + 2]);
      if (gc) this.Cl.push(gc[i + o], gc[i + o + 1], gc[i + o + 2]); else this.Cl.push(col.r, col.g, col.b);
    }
    return this;
  };
  Kit.prototype.merge = function (k, m) {
    const v = V3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < k.P.length; i += 3) {
      v.set(k.P[i], k.P[i + 1], k.P[i + 2]).applyMatrix4(m); this.P.push(v.x, v.y, v.z);
      v.set(k.N[i], k.N[i + 1], k.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z);
      this.Cl.push(k.Cl[i], k.Cl[i + 1], k.Cl[i + 2]);
    }
    return this;
  };
  Kit.prototype.geo = function () {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.Cl, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  };
  const quat = e => !e ? new T.Quaternion() : e.isQuaternion ? e : new T.Quaternion().setFromEuler(e);
  const along = d => new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  function tube(k, a, b, r1, r2, col, seg = 6) { const d = b.clone().sub(a); k.add(new T.CylinderGeometry(r2, r1, d.length(), seg, 1, true), col, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), along(d), V3(1, 1, 1))); }
  function cone(k, a, b, r, col, seg = 5, flat = 1) { const d = b.clone().sub(a); k.add(new T.ConeGeometry(r, d.length(), seg), col, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), along(d), V3(1, 1, flat))); }
  function ball(k, p, s, col, e, ws = 6, hs = 4) { k.add(new T.SphereGeometry(1, ws, hs), col, new T.Matrix4().compose(p, quat(e), s)); }
  function slab(k, p, s, col, e) { k.add(new T.BoxGeometry(1, 1, 1), col, new T.Matrix4().compose(p, quat(e), s)); }
  // loft: rings of [x, y, z, colour]; smooth normals
  function loft(rings) {
    const n = rings[0].length, pos = [], col = [], idx = [];
    rings.forEach(r => r.forEach(v => { pos.push(v[0], v[1], v[2]); col.push(v[3].r, v[3].g, v[3].b); }));
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const tab = (t, z) => { let i = 0; while (i < t.length - 2 && z > t[i + 1][0]) i++; const a = t[i], b = t[i + 1], f = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, j) => v + (b[j] - v) * f); };

  let _mats;
  function mats() {
    return _mats || (_mats = {
      body: new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .45 }),
      hide: new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .3, side: T.DoubleSide }),
      glow: new T.MeshStandardMaterial({ color: '#000', emissive: GLOW, emissiveIntensity: 2.4 }),
      bolt: new T.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })
    });
  }

  // =============================================================== foot soldier (about 2 m, hunched, digitigrade)
  // legs: [thigh angle from straight down (+ forward), knee bend]; arms: [upper-arm angle, out, elbow bend, forearm inward]
  const POSES = {
    aim: { lean: .38, legs: [[.6, 1.15], [.12, .9]], arms: [[.2, .15, 1.2, .75], [.9, .1, .55, .45]], head: -.05 },
    run: { lean: .72, legs: [[1.05, 1.25], [-.45, .75]], arms: [[-.1, .15, 1.25, .7], [.75, .1, .6, .45]], head: -.3 },
    crouch: { lean: .8, legs: [[1.25, 1.95], [.95, 1.9]], arms: [[.3, .15, 1.2, .75], [1.0, .1, .5, .45]], head: -.35 },
    climb: { lean: .12, legs: [[1.3, 1.7], [.45, 1.1]], arms: [[2.7, .25, .3, .1], [2.0, .3, .8, .1]], head: -.5, gun: false },
    ride: { lean: .34, legs: [[.5, .95], [.25, .8]], arms: [[.8, .12, .65, .1], [.8, .12, .65, .1]], head: -.1, gun: false },
    gunner: { lean: .55, legs: [[.75, 1.2], [.2, .85]], arms: [[1.0, .1, .5, .3], [1.0, .1, .5, .3]], head: -.25, gun: false }
  };
  const _sk = {};
  function soldierKit(pose = 'aim', lod = 0) {
    const key = pose + lod; if (_sk[key]) return _sk[key];
    const P = POSES[pose] || POSES.aim, k = new Kit(), g = new Kit(), ws = lod ? 5 : 6, hs = lod ? 3 : 4, ts = lod ? 4 : 5;
    const B = (p, s, c, e) => ball(k, p, s, c, e, ws, hs), Tb = (a, b, r1, r2, c) => tube(k, a, b, r1, r2, c, ts);
    const dir = a => V3(0, -Math.cos(a), Math.sin(a)), E = new T.Euler(P.lean, 0, 0);
    const up = V3(0, Math.cos(P.lean), Math.sin(P.lean)), fw = V3(0, -Math.sin(P.lean), Math.cos(P.lean));
    const at = (u, f = 0, x = 0) => V3(x, 0, 0).addScaledVector(up, u).addScaledVector(fw, f);
    // legs
    [-1, 1].forEach((s, i) => {
      const [a1, kb] = P.legs[i], hip = V3(s * .14, -.02, 0), knee = hip.clone().addScaledVector(dir(a1), .5), hock = knee.clone().addScaledVector(dir(a1 - kb), .46), toe = hock.clone().addScaledVector(dir(a1 - kb + .95), .28);
      Tb(hip, knee, .095, .065, COL.skin); B(hip.clone().lerp(knee, .45).add(V3(s * .03, 0, .03)), V3(.075, .17, .07), COL.arm, new T.Euler(-a1, 0, 0));
      B(knee, V3(.07, .075, .075), COL.brass); Tb(knee, hock, .062, .04, COL.arm);
      cone(k, hock, hock.clone().addScaledVector(dir(a1 - kb), -.05).add(V3(0, .04, -.14)), .035, COL.brass, 4);
      Tb(hock, toe, .042, .036, COL.skin); slab(k, toe.clone().add(V3(0, -.01, .06)), V3(.1, .05, .22), COL.dark);
      if (!lod) for (const c of [-1, 1]) cone(k, toe.clone().add(V3(c * .035, -.01, .15)), toe.clone().add(V3(c * .045, -.03, .27)), .022, COL.bone, 4);
      P['foot' + i] = toe.y;
    });
    const lift = -Math.min(P.foot0, P.foot1) + .04;
    // torso: narrow ribbed waist, keeled chest plate, armoured hump with dorsal blades
    B(V3(0, 0, 0), V3(.17, .12, .13), COL.dark); for (const s of [-1, 1]) B(V3(s * .16, .01, 0), V3(.06, .1, .09), COL.brass);
    Tb(at(0), at(.36), .115, .1, COL.skin); for (const u of [.17, .27]) B(at(u, .01), V3(.125, .035, .115), COL.arm, E);
    B(at(.47, .02), V3(.24, .2, .185), COL.arm, E); B(at(.45, .15), V3(.13, .17, .06), COL.brass, E); B(at(.56, -.14), V3(.2, .2, .14), COL.arm, E);
    for (let i = 0; i < 3; i++) cone(k, at(.36 + i * .13, -.2), at(.46 + i * .14, -.4 + i * .03), .055, COL.brass, 4, .45);
    ball(g, at(.47, .2), V3(.04, .055, .025), COL.dark, E, 5, 3);
    // head: long skull on a forward neck, swept crest, faceplate, mandibles, visor slit
    const th = P.lean * .45 + P.head, hf = V3(0, -Math.sin(th), Math.cos(th)), hu = V3(0, Math.cos(th), Math.sin(th)), sh = at(.6), hc = at(.7, .13).addScaledVector(hf, .05), Eh = new T.Euler(th, 0, 0);
    const hat = (u, f, x = 0) => hc.clone().add(V3(x, 0, 0)).addScaledVector(hu, u).addScaledVector(hf, f);
    Tb(sh, hc, .065, .055, COL.skin); B(hc, V3(.1, .11, .165), COL.skin, Eh); cone(k, hat(.05, -.06), hat(.2, -.44), .075, COL.arm, 5, .6);
    B(hat(-.015, .09), V3(.088, .078, .09), COL.brass, Eh); for (const s of [-1, 1]) cone(k, hat(-.06, .12, s * .05), hat(-.16, .2, s * .035), .026, COL.bone, 4);
    slab(g, hat(.02, .168), V3(.13, .022, .03), COL.dark, Eh);
    // arms
    const hands = [-1, 1].map((s, i) => {
      const [a, out, eb, inn] = P.arms[i], S = at(.56, 0, s * .27), el = S.clone().add(V3(s * Math.sin(out), -Math.cos(a) * Math.cos(out), Math.sin(a) * Math.cos(out)).multiplyScalar(.42));
      const hand = el.clone().add(V3(-s * Math.sin(inn), -Math.cos(a + eb) * Math.cos(inn), Math.sin(a + eb) * Math.cos(inn)).multiplyScalar(.44));
      B(S, V3(.12, .09, .12), COL.arm); cone(k, S.clone().add(V3(0, .04, 0)), S.clone().add(V3(s * .17, .2, -.09)), .055, COL.brass, 4, .5);
      Tb(S, el, .056, .045, COL.skin); Tb(el, hand, .052, .04, COL.arm); cone(k, el, el.clone().add(el.clone().sub(hand).multiplyScalar(.3)), .035, COL.brass, 4); B(hand, V3(.05, .05, .05), COL.dark);
      return hand;
    });
    // staff-rifle: long pike with a bladed emitter
    let a, ax;
    if (P.gun !== false) { ax = hands[1].clone().sub(hands[0]).normalize(); a = hands[0].clone().addScaledVector(ax, -.45); }
    else { ax = at(1, -.15, .1).sub(at(0, -.1, -.1)).normalize(); a = at(-.25, -.3, -.12); }
    const b = a.clone().addScaledVector(ax, 2.0), qa = new T.Quaternion().setFromUnitVectors(Z, ax);
    tube(k, a, b, .024, .022, COL.dark, 5); tube(k, a.clone().addScaledVector(ax, 1.15), a.clone().addScaledVector(ax, 1.8), .055, .035, COL.arm, 5);
    slab(k, a.clone().addScaledVector(ax, 1.62).add(V3(0, -.07, 0)), V3(.022, .13, .55), COL.brass, qa); B(a, V3(.05, .05, .07), COL.brass, qa);
    ball(g, b, V3(.04, .04, .07), COL.dark, qa, 5, 3);
    const m = new T.Matrix4().makeTranslation(0, lift, 0), K1 = new Kit().merge(k, m), G1 = new Kit().merge(g, m);
    return (_sk[key] = { k: K1, g: G1, hands: hands.map(h => h.clone().add(V3(0, lift, 0))), geo: K1.geo(), glow: G1.geo() });
  }
  // list: [x, y, z, ry, pose] in world space, or { m: Matrix4, pose }
  function troops(S, list, o = {}) {
    const by = {}, M = mats(), out = [], d = new T.Object3D();
    list.forEach(it => { const p = Array.isArray(it) ? it[4] || 'aim' : it.pose || 'aim'; (by[p] = by[p] || []).push(it); });
    for (const p in by) {
      const sk = soldierKit(p, o.lod || 0), n = by[p].length, a = new T.InstancedMesh(sk.geo, M.body, n), b = new T.InstancedMesh(sk.glow, M.glow, n);
      by[p].forEach((it, i) => {
        if (Array.isArray(it)) { d.position.set(it[0], it[1], it[2]); d.rotation.set(0, it[3] || 0, 0); d.scale.setScalar(it[5] || 1); d.updateMatrix(); a.setMatrixAt(i, d.matrix); b.setMatrixAt(i, d.matrix); }
        else { a.setMatrixAt(i, it.m); b.setMatrixAt(i, it.m); }
      });
      a.castShadow = o.shadow !== false; a.frustumCulled = b.frustumCulled = false; (o.parent || S).add(a); (o.parent || S).add(b); out.push(a, b);
    }
    return out;
  }
  function soldier(S, x, y, z, o = {}) { return troops(S, [[x, y, z, o.ry || 0, o.pose || 'aim', o.scale || 1]], o); }

  // =============================================================== hover skiff: twin-pontoon sled, pilot at the rail, optional gunner
  const _skf = {};
  function skiffKit(riders = 1) {
    if (_skf[riders]) return _skf[riders];
    const k = new Kit(), g = new Kit();
    for (const s of [-1, 1]) {
      ball(k, V3(s * .95, 0, -.2), V3(.34, .3, 3.1), COL.hull, null, 8, 5); cone(k, V3(s * .95, .02, 2.5), V3(s * .8, .35, 4.9), .2, COL.arm, 5, .5);
      slab(k, V3(s * .95, .3, -.6), V3(.1, .1, 3.6), COL.brass);
      // swept stabiliser
      const fin = new T.Shape(); fin.moveTo(0, .9); fin.lineTo(1.9, -.5); fin.lineTo(2.1, -1.3); fin.lineTo(0, -.7); fin.lineTo(0, .9);
      const fg = new T.ExtrudeGeometry(fin, { depth: .07, bevelEnabled: false }).rotateX(PI / 2);
      k.add(fg, COL.hull2, new T.Matrix4().compose(V3(s * 1.2, .12, -1.7), new T.Quaternion().setFromEuler(new T.Euler(0, 0, s > 0 ? .32 : PI - .32)), V3(1, 1, 1)));
      tube(k, V3(s * .95, .02, -3.0), V3(s * .95, .02, -3.9), .3, .22, COL.dark, 8); ball(g, V3(s * .95, .02, -3.88), V3(.2, .2, .06), COL.dark, null, 6, 3);
      tube(k, V3(s * .5, .32, 1.15), V3(s * .5, 1.22, 1.3), .04, .035, COL.dark, 4);
    }
    slab(k, V3(0, .22, -.5), V3(1.7, .12, 3.0), COL.dark); slab(k, V3(0, .3, -.5), V3(1.2, .05, 2.6), COL.hull2);
    for (let i = 0; i < 4; i++) slab(k, V3(0, .12, -1.6 + i * .8), V3(2.0, .1, .14), COL.brass);
    ball(k, V3(0, .42, 1.9), V3(.78, .46, 1.1), COL.hull2, null, 8, 5); ball(k, V3(0, .62, 1.75), V3(.5, .3, .8), COL.brass, null, 6, 4);
    cone(k, V3(0, .75, 1.5), V3(0, 1.25, .7), .3, COL.arm, 4, .25);
    tube(k, V3(0, .2, 2.4), V3(0, .12, 4.3), .11, .07, COL.dark, 6); tube(k, V3(0, .2, 3.3), V3(0, .15, 3.8), .13, .13, COL.brass, 6); ball(g, V3(0, .12, 4.32), V3(.07, .07, .1), COL.dark, null, 5, 3);
    slab(k, V3(0, 1.24, 1.3), V3(1.1, .06, .08), COL.brass); slab(g, V3(0, 1.1, 1.36), V3(.5, .12, .03), COL.dark);
    slab(g, V3(0, .1, -.5), V3(.5, .04, 2.2), COL.dark);
    const pilot = soldierKit('ride', 1), pm = new T.Matrix4().makeTranslation(0, .33, .78 - pilot.hands[0].z + .5);
    k.merge(pilot.k, pm); g.merge(pilot.g, pm);
    if (riders > 1) {
      const gun = soldierKit('gunner', 1), gm = new T.Matrix4().compose(V3(0, .33, -1.75), new T.Quaternion().setFromEuler(new T.Euler(0, PI * .72, 0)), V3(1, 1, 1));
      k.merge(gun.k, gm); g.merge(gun.g, gm);
      const h = gun.hands[0].clone().lerp(gun.hands[1], .5).applyMatrix4(gm), d = h.clone().sub(V3(0, 1.2, -1.75)).setY(0).normalize();
      tube(k, V3(h.x, .33, h.z).addScaledVector(d, .1), h.clone().add(V3(0, -.05, 0)), .05, .04, COL.dark, 4);
      tube(k, h.clone().addScaledVector(d, -.3), h.clone().addScaledVector(d, 1.5), .08, .05, COL.arm, 5); ball(g, h.clone().addScaledVector(d, 1.52), V3(.06, .06, .06), COL.dark, null, 5, 3);
    }
    return (_skf[riders] = { geo: k.geo(), glow: g.geo() });
  }
  function skiff(S, x, y, z, o = {}) {
    const sk = skiffKit(o.riders || 1), M = mats(), gp = new T.Group(); gp.position.set(x, y, z); gp.rotation.y = o.ry || 0;
    const a = new T.Mesh(sk.geo, M.body), b = new T.Mesh(sk.glow, M.glow); a.castShadow = true; gp.add(a, b); S.add(gp); return gp;
  }
  // fliers: [{ pos(t, out) }], animated with banking; every third one fires bolts ahead
  function swarm(S, fliers, o = {}) {
    const M = mats(), n = fliers.length, n2 = Math.ceil(n / 3), n1 = n - n2, sets = [[skiffKit(1), n1], [skiffKit(2), n2]].map(([sk, c]) => {
      const a = new T.InstancedMesh(sk.geo, M.body, Math.max(1, c)), b = new T.InstancedMesh(sk.glow, M.glow, Math.max(1, c)); a.count = b.count = c;
      a.castShadow = !!o.shadow; a.frustumCulled = b.frustumCulled = false; S.add(a); S.add(b); return [a, b];
    });
    const nb = Math.ceil(n / 3), bolts = new T.InstancedMesh(new T.BoxGeometry(.16, .16, 5), M.bolt, nb); bolts.frustumCulled = false; S.add(bolts);
    const p0 = V3(), p1 = V3(), p2 = V3(), x = V3(), y = V3(), z = V3(), z2 = V3(), m = new T.Matrix4(), r = new T.Matrix4(), sc = V3();
    S.up(t => {
      for (let i = 0; i < n; i++) {
        const f = fliers[i]; f.pos(t, p0); f.pos(t + .12, p1); f.pos(t + .24, p2);
        z.subVectors(p1, p0); z2.subVectors(p2, p1); const turn = Math.atan2(z.z * z2.x - z.x * z2.z, z.x * z2.x + z.z * z2.z);
        if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize(); x.crossVectors(Y, z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(z, x);
        const k = f.scale ? f.scale(t) : 1; m.makeBasis(x, y, z).multiply(r.makeRotationZ(clamp(-turn * 9, -1.1, 1.1))).scale(sc.set(k, k, k)).setPosition(p0);
        const set = sets[i % 3 === 2 ? 1 : 0], j = i % 3 === 2 ? (i - 2) / 3 : i - Math.floor((i + 1) / 3);
        set[0].setMatrixAt(j, m); set[1].setMatrixAt(j, m);
        if (i % 3 === 0) { const u = (t * 1.1 + i * .37) % 1; m.makeBasis(x, y, z).scale(sc.set(k, k, k)).setPosition(p0.addScaledVector(z, 6 + u * 90).addScaledVector(y, .15)); bolts.setMatrixAt(i / 3, m); }
      }
      sets.forEach(s => s.forEach(q => { q.instanceMatrix.needsUpdate = true; })); bolts.instanceMatrix.needsUpdate = true;
    });
    return sets;
  }

  // =============================================================== leviathan: armoured sky-serpent, about 210 m, segment chain
  let _lev;
  function levKit() {
    if (_lev) return _lev;
    const mix = (a, b, f) => a.clone().lerp(b, clamp(f, 0, 1)), d2r = PI / 180;
    // one ring of an arc: w/h radii, angles in degrees from +x through the top
    const arc = (z, w, h, a0, a1, n, colf, y0 = 0, keel = 0) => Array.from({ length: n + 1 }, (_, j) => { const a = (a0 + (a1 - a0) * j / n) * d2r, s = Math.sin(a), kk = 1 + keel * Math.pow(Math.max(0, s), 10); return [w * Math.cos(a), y0 + h * s * kk, z, colf(a, s)]; });
    const top = (a, s) => mix(COL.hull2, COL.hull, s * 1.3), bel = (a, s) => mix(COL.belly2, COL.belly, -s * 1.4);
    // ---- body segment (unit radius, unit length): shingled carapace over a ribbed pale belly
    const seg = new Kit(), sg = new Kit();
    seg.add(loft([arc(.5, .9, .92, -24, 204, 20, top, 0, .1), arc(.1, 1, 1, -24, 204, 20, top, 0, .12), arc(-.5, 1.07, 1.05, -24, 204, 20, top, 0, .16), arc(-.8, 1.1, 1.08, -24, 204, 20, (a, s) => mix(COL.brass, COL.hull, s * 2), 0, .2)]));
    seg.add(loft([arc(.5, .86, .6, 196, 344, 12, bel), arc(.25, .93, .68, 196, 344, 12, bel), arc(0, .87, .61, 196, 344, 12, (a, s) => COL.belly2), arc(-.25, .93, .68, 196, 344, 12, bel), arc(-.5, .86, .6, 196, 344, 12, bel)]));
    for (const s of [-1, 1]) {
      cone(seg, V3(s * .98, -.12, -.2), V3(s * 1.3, -.2, -1.0), .16, COL.brass, 5, .5); cone(seg, V3(s * .8, .58, -.3), V3(s * 1.0, .82, -1.05), .12, COL.hull2, 5, .5);
      slab(sg, V3(s * 1.0, -.33, -.05), V3(.03, .045, .34), COL.dark, new T.Euler(0, 0, s * .3));
    }
    // ---- head: long, narrow armoured wedge (the body tapers into it), shingled skull plates, hinged lower jaw, rows of teeth
    const UP = [[-3, 5.5, 4.5, 0], [5, 6.2, 5.0, .1], [14, 5.4, 4.0, -.1], [24, 4.0, 2.8, -.6], [32, 2.7, 1.8, -1.2], [37, 1.5, 1.0, -1.7], [39, .4, .3, -2.0]];
    const head = new Kit(), hg = new Kit(), jaw = new Kit();
    head.add(loft(UP.map(([z, w, h, y]) => arc(z, w, h, -14, 194, 22, (a, s) => mix(COL.brass, mix(COL.hull2, COL.hull, s * 1.2), s * 4 + .25), y, .1))));
    for (let i = 0; i < 5; i++) {   // overlapping skull plates, each flaring over the next
      const z1 = 31 - i * 7, z0 = z1 - 8.5, rings = [0, .5, 1].map(f => { const z = z1 + (z0 - z1) * f, [, w, h, y] = tab(UP, z), k = 1.03 + f * .11; return arc(z, w * k, h * k, 8, 172, 16, (a, s) => f === 1 ? COL.brass : mix(COL.hull2, COL.hull, s * 1.4 - i % 2 * .5), y, .14); });
      head.add(loft(rings));
    }
    head.add(loft([[-3, 5.3, 3.4], [3, 5.6, 3.4], [9, 5.0, 2.2]].map(([z, w, h]) => arc(z, w, h, 190, 350, 14, bel))));   // throat
    head.add(loft([[9, 5.3, .5, 0], [14, 5.3, .4, -.1], [24, 3.9, .3, -.6], [32, 2.6, .3, -1.2], [37, 1.4, .2, -1.7], [39, .3, .1, -2]].map(([z, w, h, y]) => arc(z, w, h, 180, 360, 8, () => COL.maw, y - 1.0))));   // palate
    for (let z = 10; z < 38.6; z += 1.3) { const [, w, , y] = tab(UP, z), L = z > 34 ? 2.4 : 1.2 + (z * 7 % 3) * .25; for (const s of [-1, 1]) cone(head, V3(s * w * .95, y - 1.1, z), V3(s * w * .93, y - 1.1 - L, z + .25), .34, COL.bone, 5); }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) cone(head, V3(s * (5.6 - i * .6), 2 + i * 1.4, 4 - i), V3(s * (7.4 - i * 1.2), 3.2 + i * 2, -9 - i * 2), 1.1 - i * .15, i % 2 ? COL.hull2 : COL.brass, 5, .4);   // swept horns
      cone(head, V3(s * 4.3, 2.6, 24), V3(s * 5.6, 4.3, 13), .8, COL.brass, 5, .5);   // brow ridge
      for (let i = 0; i < 3; i++) slab(hg, V3(s * (5.2 - i * .45), 1.2 - i * .3, 17 + i * 2.4), V3(.25, .4, 1.3), COL.dark, new T.Euler(0, s * .14, s * .5));   // eye slits
      cone(head, V3(s * 5.3, -1, 9.5), V3(s * 6.5, -3.4, 22), .7, COL.bone, 5, .6);   // cheek tusk
    }
    for (let i = 0; i < 5; i++) cone(head, V3(0, 5.0 - i * .5, 6 + i * 5), V3(0, 7.8 - i * .9, -1 + i * 5), 1.0 - i * .1, COL.brass, 5, .25);   // skull crest
    ball(hg, V3(0, -1.2, 9.5), V3(2.8, 1.5, 2.5), COL.dark, null, 8, 5);   // throat glow
    const LO = [[-1, 5.2, 3.3, 0], [7, 4.8, 3.0, 0], [16, 3.6, 2.2, .1], [24, 2.3, 1.4, .3], [28.5, .5, .4, .6]];   // jaw, origin at the hinge
    jaw.add(loft(LO.map(([z, w, h, y]) => arc(z, w, h, 180, 360, 16, (a, s) => mix(COL.brass, mix(COL.belly2, COL.belly, -s * 1.3), -s * 5), y))));
    jaw.add(loft(LO.map(([z, w, h, y]) => arc(z, w * .98, .3, 0, 180, 8, () => COL.maw, y - .2))));
    for (let z = 2; z < 28; z += 1.35) { const [, w, , y] = tab(LO, z), L = z > 24.5 ? 2.2 : 1.1 + (z * 5 % 3) * .25; for (const s of [-1, 1]) cone(jaw, V3(s * w * .9, y, z), V3(s * w * .88, y + L, z + .2), .32, COL.bone, 5); }
    cone(jaw, V3(0, -2.8, 9), V3(0, -4.8, 0), 1.1, COL.brass, 5, .3);
    // ---- pectoral fin (span 24 along +x), dorsal sail
    const fin = new Kit(), fs = new T.Shape(); fs.moveTo(0, 5); fs.quadraticCurveTo(14, 4, 24, -7); fs.quadraticCurveTo(23, -10.5, 20, -11); fs.quadraticCurveTo(10, -3, 0, -5); fs.lineTo(0, 5);
    fin.add(new T.ExtrudeGeometry(fs, { depth: .5, bevelEnabled: false, curveSegments: 6 }).rotateX(PI / 2).translate(0, .25, 0), COL.hull);
    for (let i = 0; i < 5; i++) { const f = i / 4, e = V3(23.5 - f * 12, 0, -8.5 + f * 3.5); tube(fin, V3(0, 0, 3.5 - i * 1.8), e, .55, .2, i % 2 ? COL.hull2 : COL.brass, 5); }
    ball(fin, V3(0, 0, 0), V3(2.4, 1.5, 5.5), COL.hull2, null, 7, 4);
    const sail = new Kit(), ss = new T.Shape(); ss.moveTo(2.6, 0); ss.lineTo(-.5, 5.2); ss.lineTo(-3.4, 6.4); ss.lineTo(-2.6, 0); ss.lineTo(2.6, 0);
    sail.add(new T.ExtrudeGeometry(ss, { depth: .5, bevelEnabled: false }).translate(0, 0, -.25).rotateY(-PI / 2), COL.hull2);
    tube(sail, V3(0, 0, 1.6), V3(0, 6.1, -3.1), .5, .18, COL.brass, 5);
    return (_lev = { seg: seg.geo(), segGlow: sg.geo(), head: head.geo(), headGlow: hg.geo(), jaw: jaw.geo(), fin: fin.geo(), sail: sail.geo() });
  }
  // pts: [[x, y, z], ...] flight path. o: speed (m/s), loop (default true), phase (0..1 along the path), len, riders, still
  function leviathan(S, pts, o = {}) {
    const G = levKit(), M = mats(), closed = o.loop !== false, path = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), closed, 'centripetal'); path.arcLengthDivisions = 400;
    const Lp = path.getLength(), LEN = o.len || 210, k = LEN / 210, HEAD = 36 * k, N = 46, segL = (LEN - HEAD) / N;
    const wOf = i => { const f = (i + .5) / N, n = Math.min(1, f / .2); return (1.1 + 7.6 * Math.pow(1 - f, .9)) * (.62 + .38 * n * n * (3 - 2 * n)) * k; }, hOf = i => wOf(i) * .8;
    const head = new T.Group(), hm = new T.Mesh(G.head, M.hide), hgl = new T.Mesh(G.headGlow, M.glow), jaw = new T.Mesh(G.jaw, M.hide);
    jaw.position.set(0, -1.3, 9); hm.castShadow = jaw.castShadow = true; head.add(hm, hgl, jaw); head.scale.setScalar(k); head.matrixAutoUpdate = false; S.add(head);
    const body = new T.InstancedMesh(G.seg, M.hide, N), bglow = new T.InstancedMesh(G.segGlow, M.glow, N);
    const finAt = [[7, .9], [15, .6], [22, .46], [31, .3], [N - 1, .34]], fins = new T.InstancedMesh(G.fin, M.hide, finAt.length * 2);
    const sailAt = []; for (let i = 1; i < N - 2; i += 2) sailAt.push([i, (i < 16 ? 1.25 : 1) * wOf(i) / 8.7 * (i % 4 === 1 ? 1 : .7)]);
    const sails = new T.InstancedMesh(G.sail, M.hide, sailAt.length);
    [body, fins, sails].forEach(m => { m.castShadow = true; }); [body, bglow, fins, sails].forEach(m => { m.frustumCulled = false; S.add(m); });
    // soldiers clinging to the flanks, ready to drop
    const R = rng(o.seed || 5), cl = soldierKit('climb', 1), riders = [];
    if (o.riders !== false) for (let i = 2; i < 34; i++) for (const s of [-1, 1]) for (let j = 0; j < 2; j++) {
      if (R() < .45) continue; const a = -.1 + R() * .7, w = wOf(i) * 1.03, h = hOf(i) * 1.03, p = V3(s * (w * Math.cos(a) + .3), h * Math.sin(a), (R() - .5) * segL * .7);
      const zx = V3(-s * Math.cos(a) * h, -Math.sin(a) * w, 0).normalize(), yx = V3(0, 0, 1), xx = new T.Vector3().crossVectors(yx, zx);
      riders.push({ i, m: new T.Matrix4().makeBasis(xx, yx, zx).setPosition(p) });
    }
    const rm = riders.length ? [new T.InstancedMesh(cl.geo, M.body, riders.length), new T.InstancedMesh(cl.glow, M.glow, riders.length)] : [];
    rm.forEach(m => { m.frustumCulled = false; S.add(m); });
    const Q = Array.from({ length: N + 2 }, () => V3()), hid = new Array(N + 2).fill(false), F = Array.from({ length: N }, () => new T.Matrix4()), px = Array.from({ length: N + 1 }, () => V3(1, 0, 0));
    const tv = V3(), rv = V3(), x = V3(), y = V3(), z = V3(), sc = V3(), m = new T.Matrix4(), m2 = new T.Matrix4(), side = V3(1, 0, 0);
    { const a = path.getPointAt(0), b = path.getPointAt(closed ? .25 : 1); side.set(b.z - a.z, 0, a.x - b.x); if (side.lengthSq() < 1) side.set(1, 0, 0); side.normalize(); px.forEach(p => p.copy(side)); }
    const sp = o.speed ?? 22, amp = o.still ? 0 : (o.amp ?? 1), total = closed ? 1 : 1 + (LEN + 400) / Lp;
    let u0 = 0, tt = 0;
    function sample(d, out, j) {
      let u = u0 - d / Lp, ex = 0; hid[j] = false;
      if (closed) u = ((u % 1) + 1) % 1; else { if (u < 0) { hid[j] = true; u = 0; } if (u > 1) { ex = (u - 1) * Lp; u = 1; } }
      path.getPointAt(u, out); path.getTangentAt(u, tv); if (ex) out.addScaledVector(tv, ex);
      rv.crossVectors(tv, Y); if (rv.lengthSq() < .05) rv.copy(side); else rv.normalize();
      const s = clamp(d / LEN, 0, 1), A = (.6 + 6.5 * s * s + 2.5 * s) * amp, ph = tt * .9 - d * .034;
      out.addScaledVector(rv, Math.sin(ph) * A); out.y += Math.cos(ph * .6 + 1) * A * .35;
    }
    function frame(a, b, i) {   // basis looking from b towards a
      z.subVectors(a, b); const l = z.length() || 1; z.divideScalar(l); x.crossVectors(Y, z);
      if (x.lengthSq() < .03) x.copy(px[i]).addScaledVector(z, -px[i].dot(z)); x.normalize(); px[i].copy(x); y.crossVectors(z, x); return l;
    }
    function update(t) {
      tt = t; u0 = ((o.phase || 0) + t * sp / Lp) % total;
      sample(0, Q[0], 0); for (let j = 0; j <= N; j++) sample(HEAD + j * segL, Q[j + 1], j + 1);
      frame(Q[0], Q[1], N); head.matrix.makeBasis(x, y, z).scale(sc.setScalar(hid[1] ? 0 : k)).setPosition(Q[1]); head.position.copy(Q[1]); head.matrixWorldNeedsUpdate = true;
      jaw.rotation.x = o.still ? .2 : .16 + .12 * Math.sin(t * .7 + (o.seed || 0));
      for (let i = 0; i < N; i++) {
        const l = frame(Q[i + 1], Q[i + 2], i); F[i].makeBasis(x, y, z).setPosition(sc.addVectors(Q[i + 1], Q[i + 2]).multiplyScalar(.5));
        m.copy(F[i]).scale(hid[i + 2] ? sc.set(0, 0, 0) : sc.set(wOf(i), hOf(i), l)); body.setMatrixAt(i, m); bglow.setMatrixAt(i, m);
        if (hid[i + 2]) F[i].scale(sc.set(0, 0, 0));
      }
      finAt.forEach(([i, s], n) => { const tail = i === N - 1; for (const sd of [1, -1]) {
        const flap = tail ? 0 : Math.sin(t * .9 - i * .2) * .22 * amp - .12;
        m.copy(F[i]).multiply(m2.makeTranslation(sd * wOf(i) * (tail ? .3 : .93), -hOf(i) * (tail ? 0 : .25), 0)).multiply(m2.makeRotationZ(sd > 0 ? flap : PI - flap));
        if (tail) m.multiply(m2.makeRotationY(sd * -.55 * (sd > 0 ? 1 : -1))); m.scale(sc.setScalar(s * k)); fins.setMatrixAt(n * 2 + (sd > 0 ? 0 : 1), m);
      } });
      sailAt.forEach(([i, s], n) => { m.copy(F[i]).multiply(m2.makeTranslation(0, hOf(i) * 1.02, 0)).scale(sc.setScalar(s * k)); sails.setMatrixAt(n, m); });
      riders.forEach((r, n) => { m.multiplyMatrices(F[r.i], r.m); rm[0].setMatrixAt(n, m); rm[1].setMatrixAt(n, m); });
      [body, bglow, fins, sails, ...rm].forEach(q => { q.instanceMatrix.needsUpdate = true; });
    }
    update(0); if (o.still) update(0); else S.up(update);
    return head;
  }

  // =============================================================== the whole invasion for the Midtown battle
  // Raise (never lower) a flight path until a body of half-width halfW clears every roof under it by `clear` metres.
  function clearPath(pts, closed, hAt, halfW, clear) {
    for (let it = 0; it < 10; it++) {
      const c = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), closed, 'centripetal'), n = Math.ceil(c.getLength() / 6), segs = closed ? pts.length : pts.length - 1, p = V3(); let bad = 0;
      for (let i = 0; i <= n; i++) {
        c.getPoint(i / n, p); const need = hAt(p.x, p.z, halfW); if (!need || p.y >= need + clear) continue; bad++;
        const f = i / n * segs; for (const j of [Math.floor(f) % pts.length, Math.ceil(f) % pts.length]) pts[j][1] = Math.max(pts[j][1], need + clear + 3);
      }
      if (!bad) break;
    }
    return pts;
  }
  // o: { met, gct, chr: [x, z] landmarks, pc: [x, y, z] portal centre, heist, spots: [[x, z, ang]] street positions,
  //      ix: building index (ix.inside(x, z, pad) -> { h }) used to keep every flight path clear of roofs, hero: [x, y, z] where the Avengers stand }
  function invasion(S, o) {
    const { met, gct, chr, pc, heist, ix } = o, mg = K.mg, R = rng(612), E = K.EAST, U = K.UP, v = V3();
    const obs = [[met[0], met[1], 75, 300], [gct[0], gct[1], 60, 50]]; if (chr) obs.push([chr[0], chr[1], 36, 325]);
    const hAt = (x, z, pad) => { let h = 0; if (ix) { const l = ix.inside(x, z, pad) || ix.inside(x, z, pad * .5); if (l) h = l.h; } for (const b of obs) if (Math.hypot(x - b[0], z - b[1]) < b[2] + pad) h = Math.max(h, b[3]); return h; };
    // centre line of the open street nearest a guessed line through c along ax
    const street = (c, ax, half) => { let best = c, bs = 1e9; for (let k = 0; k <= 16; k++) { const d = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3, q = [c[0] - ax[1] * d, c[1] + ax[0] * d]; let n = 0; for (let t = -half; t <= half; t += 15) if (hAt(q[0] + ax[0] * t, q[1] + ax[1] * t, 9)) n++; if (n < bs) { bs = n; best = q; } } return best; };
    const c42 = street(mg(gct, 0, -78), E, 300), cPn = street(mg(met, 0, 560), U, 300), cPs = street(mg(gct, 0, -420), U, 250);
    const P3 = (c, e, u, y) => { const q = mg(c, e, u); return [q[0], y, q[1]]; };
    // Leviathans: one down Park Avenue and round the tower, one along 42nd St past Grand Central, one nose-down out of the portal
    const park = [P3(cPn, 0, 200, 175), P3(cPn, 0, -40, 150), P3(met, -6, 330, 190), P3(met, -85, 200, 215), P3(met, -125, 60, 190), P3(met, -112, -60, 150), P3(met, -55, -180, 110), P3(cPs, 0, 230, 90), P3(cPs, 0, -50, 95), P3(met, 110, -660, 140), P3(met, 340, -600, 215), P3(met, 450, -250, 250), P3(met, 400, 250, 245), P3(met, 220, 640, 215)];
    const st42 = [P3(c42, 560, 0, 100), P3(c42, 300, 0, 74), P3(c42, 60, 0, 66), P3(c42, -200, 0, 72), P3(c42, -440, 0, 100), P3(gct, -560, -260, 170), P3(gct, -260, -420, 215), P3(gct, 240, -430, 205), P3(gct, 620, -280, 150)];
    const levs = [leviathan(S, clearPath(park, true, hAt, 11, 13), { speed: 20, phase: .19, seed: 1 }), leviathan(S, clearPath(st42, true, hAt, 11, 13), { speed: 18, phase: .12, seed: 2 })];
    if (!heist) {
      const dive = [[92, 60, pc[1] + 30], [94, 66, pc[1] - 90], [104, 96, 395], [140, 190, 320], [165, 400, 260], [120, 720, 230], [-40, 1150, 270], [-420, 1700, 380], [-900, 2500, 560]].map(([e, u, y]) => P3(met, e, u, y));
      levs.push(leviathan(S, clearPath(dive, false, hAt, 11, 13), { speed: 20, loop: false, phase: .075, seed: 3, amp: .7 }));
    }
    // Skiffs: a stream spiralling out of the portal, orbits round the tower thinning with distance, and low runs along the street canyons
    const fl = [], f = heist ? .4 : 1;
    if (!heist) for (let i = 0; i < 96; i++) {
      const p = [R() * 6.283, Math.sqrt(R()) * 125, R(), .6 + R() * .8, R() < .5 ? -1 : 1], spd = .016 * p[3], kOf = t => (t * spd + p[2]) % 1;
      fl.push({ period: 1 / spd, w: kOf, pos(t, q) { const k = kOf(t), a = p[0] + p[4] * k * 3.4, rad = p[1] * (1 - k * .3) + k * (110 + p[2] * 300); q.set(pc[0] + Math.cos(a) * rad, pc[1] - 6 - k * (pc[1] - 70 - p[2] * 150) + (this.lift || 0) * k, pc[2] + Math.sin(a) * rad); }, scale: t => Math.min(1, kOf(t) / .03) });
    }
    const loop = (c, ax, a, b, y, dy, sp, ph, dirn) => fl.push({ period: 6.283 * Math.max(a, b) / sp, pos(t, q) { const g = ph + dirn * t * sp / Math.max(a, b), cs = Math.cos(g), sn = Math.sin(g); q.set(c[0] + ax[0] * a * cs - ax[1] * b * sn, y + Math.sin(g * 2 + ph) * dy + (this.lift || 0), c[1] + ax[1] * a * cs + ax[0] * b * sn); } });
    for (let i = 0; i < 64 * f; i++) { const r = 95 + R() * R() * 600, e = .7 + R() * .6; loop(met, [Math.cos(i), Math.sin(i)], r, r * e, 170 + R() * 260 - Math.min(90, r * .1), 8 + R() * 22, 38 + R() * 26, R() * 6.283, R() < .5 ? -1 : 1); }
    for (let i = 0; i < 24 * f; i++) loop(c42, E, 180 + R() * 330, 2 + R() * 4, 22 + R() * 55, 3 + R() * 5, 40 + R() * 22, R() * 6.283, i % 2 ? 1 : -1);
    for (let i = 0; i < 20 * f; i++) loop(cPn, U, 150 + R() * 240, 2 + R() * 6, 30 + R() * 90, 4 + R() * 8, 40 + R() * 22, R() * 6.283, i % 2 ? 1 : -1);
    for (let i = 0; i < 14 * f; i++) loop(cPs, U, 120 + R() * 200, 2 + R() * 5, 24 + R() * 60, 3 + R() * 6, 40 + R() * 22, R() * 6.283, i % 2 ? 1 : -1);
    // lift any skiff whose circuit would touch a roof
    fl.forEach(q => { let need = 0; for (let i = 0; i < 64; i++) { const t = i / 64 * q.period; q.pos(t, v); const h = hAt(v.x, v.z, 5); if (h && v.y < h + 8) need = Math.max(need, (h + 8 - v.y) / (q.w ? Math.max(.25, q.w(t)) : 1)); } q.lift = need; });
    swarm(S, fl);
    // Foot soldiers at real size: on the viaduct around the Avengers, climbing Grand Central's front, in squads on the streets
    const tr = [], far = [], face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), hero = o.hero || [...mg(gct, 0, -50)], hx = hero[0], hz = hero.length > 2 ? hero[2] : hero[1], poses = ['aim', 'aim', 'crouch', 'run'];
    const put = (e, u, y) => { const q = mg(gct, e, u); if (Math.hypot(q[0] - hx, q[1] - hz) < 4.5) return; tr.push([q[0], y, q[1], face(q[0], q[1], hx, hz) + (R() - .5) * .5, poses[Math.floor(R() * 4)]]); };
    const nv = heist ? 10 : 30;
    for (let i = 0; i < nv; i++) put((R() - .5) * 13, -36.5 - R() * 23, 9.47);                                 // centre deck, around the fight
    for (let i = 0; i < nv; i++) { const e = (R() < .5 ? -1 : 1) * (10 + R() * 50); put(e, -34.5 - R() * 11, 9.42); }   // cross deck
    for (let i = 0; i < nv * .7; i++) { const u = -64 - R() * 50; put((R() - .5) * 13, u, 5.2 - (-u - 90) * .149); }     // ramp
    for (let i = 0; i < (heist ? 8 : 26); i++) {                                                             // facade climbers
      const hi = R() < .4, lx = hi ? (R() - .5) * 90 : [-41, -13, 13, 41][Math.floor(R() * 4)] + (R() - .5) * 6, q = mg(gct, lx, -38.35);
      tr.push([q[0], hi ? 36 + R() * 6 : 11 + R() * 24, q[1], K.GRID + PI + (R() - .5) * .3, 'climb']);
    }
    (o.spots || []).forEach(([x, z], i) => { if (heist && i % 3) return; const n = 2 + Math.floor(R() * 3), a0 = R() * 6.283; for (let j = 0; j < n; j++) { const a = a0 + j * 2.2, px = x + Math.cos(a) * 1.3, pz = z + Math.sin(a) * 1.3; (Math.hypot(x - hx, z - hz) < 90 ? tr : far).push([px, 0, pz, face(px, pz, hx, hz) + (R() - .5) * 1.2, poses[Math.floor(R() * 4)]]); } });
    troops(S, tr); troops(S, far, { lod: 1, shadow: false });
    return { lev: levs[0], levs, paths: { park, st42 } };
  }

  return { soldier, troops, skiff, swarm, leviathan, invasion, soldierKit, skiffKit, POSES };
})();
