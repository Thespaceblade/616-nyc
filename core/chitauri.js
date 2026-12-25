// The Chitauri invasion of The Avengers (2012), built in code at real scale (metres) in the site's stylised look:
// Leviathans (armoured sky-serpents that carry the troops), Chitauri foot soldiers in worn bronze armour, and
// the jet-ski-like chariots. Fan-made procedural models; no film assets are used.
// window.CHI: soldier / troops (instanced), chariot / swarm (instanced), leviathan (segment chain), invasion (whole battle).
window.CHI = (function () {
  const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
  const rng = K.rng, clamp = T.MathUtils.clamp, PI = Math.PI, d2r = PI / 180;
  // (colours are given in the site's legacy colour mode: they render a little lighter than the hex values)
  const COL = {
    // foot soldiers: grey hide under worn bronze plate, dark undersuit, gunmetal weapons
    skin: C('#5d6163'), skinD: C('#3f4345'), suit: C('#25282b'), bronze: C('#5e4b31'), bronzeH: C('#7a6443'), bronzeD: C('#3e3223'),
    gun: C('#4e535a'), gunD: C('#24282d'), dark: C('#15171a'), chain: C('#36383a'), eye: C('#0b0a09'),
    // chariots
    hull: C('#5a5f66'), hullD: C('#33373c'), trim: C('#6a5536'),
    // leviathan: weathered gunmetal plate with bronze-gold edges over grey-mauve hide, red maw, ivory teeth
    plate: C('#363b41'), plateH: C('#4a5057'), plateD: C('#1e2226'), gold: C('#8a6c38'), goldD: C('#4a3a20'),
    flesh: C('#3d3538'), fleshD: C('#221d20'), belly: C('#4a4646'), maw: C('#4a1418'), mawD: C('#1e0a0c'), tooth: C('#cbc0a6')
  };
  const GLOW = '#7fd8ff';

  // ---------- geometry kit: merges coloured parts into one buffer (one draw call per model)
  function Kit() { this.P = []; this.N = []; this.Cl = []; }
  Kit.prototype.add = function (geo, col, m) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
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
  // a ball stretched along a segment (armour shells over limbs)
  function shell(k, a, b, r, col, f = .5, ws = 6, hs = 4, sx = 1) { const d = b.clone().sub(a); ball(k, a.clone().lerp(b, f), V3(r * sx, d.length() * .5, r), col, along(d), ws, hs); }
  // loft: rings of [x, y, z, colour]; smooth normals
  function loft(rings, closeRing) {
    const n = rings[0].length, pos = [], col = [], idx = [];
    rings.forEach(r => r.forEach(v => { pos.push(v[0], v[1], v[2]); col.push(v[3].r, v[3].g, v[3].b); }));
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n - (closeRing ? 0 : 1); j++) { const j2 = (j + 1) % n, a = i * n + j, b = i * n + j2, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // one ring of an arc: half-width w, height h, angles in degrees from +x through the top; keel raises the crown
  const arc = (z, w, h, a0, a1, n, colf, y0 = 0, keel = 0) => Array.from({ length: n + 1 }, (_, j) => { const a = (a0 + (a1 - a0) * j / n) * d2r, s = Math.sin(a), kk = 1 + keel * Math.pow(Math.max(0, s), 12); return [w * Math.cos(a), y0 + h * s * kk, z, colf(a, s, j / n)]; });
  const tab = (t, z) => { let i = 0; while (i < t.length - 2 && z > t[i + 1][0]) i++; const a = t[i], b = t[i + 1], f = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, j) => v + (b[j] - v) * f); };
  const mix = (a, b, f) => a.clone().lerp(b, clamp(f, 0, 1));

  let _mats;
  function mats() {
    return _mats || (_mats = {
      body: new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .42 }),
      hide: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35, envMapIntensity: .3, side: T.DoubleSide }),   // gunmetal: keeps the bright sky out of the plates
      glow: new T.MeshStandardMaterial({ color: '#000', emissive: GLOW, emissiveIntensity: 2.6 }),
      bolt: new T.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false }),
      cable: new T.MeshStandardMaterial({ color: '#2a2b2d', roughness: .6, metalness: .4 })
    });
  }
  const tag = (m, t) => { m.userData.tag = t; return m; };

  // =============================================================== Chitauri foot soldier (about 1.9 m standing)
  // Hunched grey biomechanical humanoid in worn bronze armour: helmet with a swept crest and a jaw mask, mail
  // hanging at the cheeks, bronze breastplate and back plate over a ribbed waist, layered pauldrons, bicep and
  // forearm shells, bronze greaves; a long gunmetal staff-rifle with a bayonet blade and a blue emitter.
  // legs: [thigh angle from straight down (+ forward), knee bend]; arms: [upper-arm angle, out, elbow bend, forearm inward]
  const POSES = {
    aim: { lean: .42, legs: [[.55, .85], [.05, .55]], arms: [[.35, .2, 1.25, .8], [1.0, .12, .45, .45]], head: -.1 },
    run: { lean: .7, legs: [[1.0, 1.2], [-.5, .7]], arms: [[-.1, .2, 1.3, .75], [.8, .12, .6, .45]], head: -.35 },
    crouch: { lean: .75, legs: [[1.3, 2.0], [.9, 1.9]], arms: [[.35, .2, 1.2, .8], [1.05, .12, .5, .45]], head: -.4 },
    climb: { lean: .1, legs: [[1.2, 1.6], [.4, 1.0]], arms: [[2.7, .3, .3, .1], [2.0, .35, .8, .1]], head: -.55, gun: false },
    ride: { lean: .5, legs: [[.35, .6], [.1, .45]], arms: [[1.05, .2, .35, .15], [1.05, .2, .35, .15]], head: -.3, gun: false },
    gunner: { lean: .3, legs: [[.4, .6], [-.1, .35]], arms: [[.45, .2, 1.3, .8], [1.15, .12, .35, .45]], head: 0 },
    hang: { lean: .05, legs: [[.25, .35], [-.15, .2]], arms: [[3.0, .08, .05, 0], [.35, .55, .5, .1]], head: .15, gun: false }
  };
  const _sk = {};
  function soldierKit(pose = 'aim', lod = 0) {
    const key = pose + lod; if (_sk[key]) return _sk[key];
    const P = Object.assign({}, POSES[pose] || POSES.aim), k = new Kit(), g = new Kit();
    const ws = lod ? 5 : 7, hs = lod ? 3 : 5, ts = lod > 1 ? 4 : lod ? 5 : 6, L0 = lod === 0, L2 = lod > 1;
    const B = (p, s, c, e) => ball(k, p, s, c, e, ws, hs), Tb = (a, b, r1, r2, c) => tube(k, a, b, r1, r2, c, ts), Sh = (a, b, r, c, f, sx) => shell(k, a, b, r, c, f, ws, hs, sx);
    const dir = a => V3(0, -Math.cos(a), Math.sin(a)), E = new T.Euler(P.lean, 0, 0);
    const up = V3(0, Math.cos(P.lean), Math.sin(P.lean)), fw = V3(0, -Math.sin(P.lean), Math.cos(P.lean));
    const at = (u, f = 0, x = 0) => V3(x, 0, 0).addScaledVector(up, u).addScaledVector(fw, f);
    // ---- legs: dark undersuit, bronze thigh plates, pointed knee cops, bronze greaves, armoured boots
    let minY = 0;
    [-1, 1].forEach((s, i) => {
      const [a1, kb] = P.legs[i], hip = V3(s * .12, -.04, 0), knee = hip.clone().addScaledVector(dir(a1), .47), ank = knee.clone().addScaledVector(dir(a1 - kb), .46);
      Tb(hip, knee, .08, .06, COL.suit); Tb(knee, ank, .058, .045, COL.suit);
      if (!L2) { Sh(hip, knee, .075, COL.bronze, .5, 1.05); }
      B(knee, V3(.07, .07, .075), COL.bronzeD); if (!L2) cone(k, knee, knee.clone().add(V3(0, .05, .14)), .05, COL.bronzeH, 4, .6);
      if (L2) Tb(knee, ank, .07, .055, COL.bronze); else { Sh(knee, ank, .068, COL.bronze, .45, 1); if (L0) slab(k, knee.clone().lerp(ank, .4).add(V3(0, 0, .06)), V3(.025, .3, .02), COL.bronzeH, new T.Euler(a1 - kb, 0, 0)); }
      slab(k, ank.clone().add(V3(0, -.03, .07)), V3(.1, .08, .27), COL.dark); if (!L2) slab(k, ank.clone().add(V3(0, .01, .17)), V3(.085, .05, .1), COL.bronzeD);
      minY = Math.min(minY, ank.y - .07);
    });
    const lift = -minY;
    // ---- pelvis and waist: belt, tassets, ribbed abdomen
    B(V3(0, 0, 0), V3(.15, .1, .11), COL.suit); Tb(at(-.03), at(.05), .15, .16, COL.bronzeD);
    if (!L2) { slab(k, at(-.11, .12), V3(.17, .17, .025), COL.bronze, new T.Euler(P.lean - .25, 0, 0)); for (const s of [-1, 1]) slab(k, at(-.1, 0, s * .16), V3(.025, .16, .14), COL.bronzeD, new T.Euler(P.lean, 0, s * .2)); }
    Tb(at(.04), at(.3), .11, .13, COL.skinD); if (!L2) for (const u of [.11, .18, .25]) B(at(u, .005), V3(.12, .025, .105), COL.suit, E);
    // ---- chest: keeled bronze breastplate, back plate, spine ridge and power pack
    B(at(.44, .02), V3(.17, .16, .135), COL.bronze, E);
    if (!L2) { slab(k, at(.42, .135), V3(.03, .22, .05), COL.bronzeH, new T.Euler(P.lean + .1, 0, 0)); for (const s of [-1, 1]) slab(k, at(.47, .115, s * .075), V3(.12, .13, .03), COL.bronzeH, new T.Euler(P.lean + .05, s * .45, 0)); for (const s of [-1, 1]) slab(k, at(.3, .1, s * .07), V3(.1, .07, .025), COL.bronzeD, new T.Euler(P.lean + .3, s * .3, 0)); }
    B(at(.46, -.06), V3(.16, .16, .12), COL.bronzeD, E);
    if (!L2) { slab(k, at(.44, -.17), V3(.17, .22, .08), COL.dark, E); for (let i = 0; i < (L0 ? 5 : 3); i++) cone(k, at(.14 + i * .11, -.12), at(.2 + i * .11, -.2), .035, COL.bronzeH, 4, .5); }
    if (L0) for (const s of [-1, 1]) tube(k, at(.55, -.15, s * .06), at(.67, -.02, s * .04), .016, .016, COL.gunD, 4);
    // ---- head: grey skull under a bronze helmet with a swept crest, jaw mask, mail hanging at the cheeks
    const th = P.lean * .5 + P.head, hf = V3(0, -Math.sin(th), Math.cos(th)), hu = V3(0, Math.cos(th), Math.sin(th)), Eh = new T.Euler(th, 0, 0);
    const neck = at(.6, .06), hc = at(.73, .16).addScaledVector(hf, .03), hat = (u, f, x = 0) => hc.clone().add(V3(x, 0, 0)).addScaledVector(hu, u).addScaledVector(hf, f);
    Tb(neck, hc, .055, .05, COL.skinD);
    // long skull and a jutting grey face; the helmet is a ridged cap over the crown and the back of the head,
    // drawn out into a swept point, with angled cheek guards, a brow plate over deep-set eyes and a jaw guard
    const Eh2 = (x, y, z) => new T.Euler(th + x, y, z), HB = (p, sz, c, e) => ball(k, p, sz, c, e, L0 ? 9 : ws, L0 ? 6 : hs);
    HB(hat(-.01, .045), V3(.066, .085, .11), COL.skin, Eh); HB(hat(-.05, .1), V3(.042, .04, .055), COL.skinD, Eh);   // long grey face, jutting muzzle
    HB(hat(.03, -.035), V3(.082, .078, .125), COL.bronze, Eh);                            // rounded helmet cap
    cone(k, hat(.03, -.08), hat(.065, -.28), .056, COL.bronze, L0 ? 7 : (L2 ? 4 : 5), .65);   // swept back point
    if (!L2) {
      HB(hat(.088, -.04), V3(.014, .03, .15), COL.bronzeH, Eh2(-.12, 0, 0));             // crest ridge
      for (const s of [-1, 1]) {
        HB(hat(.06, -.03, s * .052), V3(.01, .02, .13), COL.bronzeH, Eh2(-.12, 0, s * .5));   // side ridges
        HB(hat(-.015, .035, s * .064), V3(.016, .075, .08), COL.bronzeD, Eh2(.15, -s * .35, 0));   // curved cheek guards
        HB(hat(-.095, -.025, s * .056), V3(.014, .075, .055), COL.chain, Eh2(.1, 0, 0));          // hanging mail
      }
      HB(hat(.05, .085), V3(.075, .02, .04), COL.bronzeD, Eh2(.35, 0, 0));                // brow ridge
    }
    HB(hat(-.07, .1), V3(.045, .035, .05), COL.bronzeD, Eh2(-.25, 0, 0));                 // jaw guard
    if (L0) { for (const x of [-.02, 0, .02]) slab(k, hat(-.075, .142, x), V3(.008, .04, .01), COL.dark, Eh2(-.25, 0, 0)); for (const s of [-1, 1]) ball(k, hat(.022, .112, s * .03), V3(.017, .009, .012), COL.eye, Eh2(0, 0, s * .25), 6, 4); }
    // ---- arms: layered pauldrons, bronze bicep and forearm shells, dark hands
    const hands = [-1, 1].map((s, i) => {
      const [a, out, eb, inn] = P.arms[i], S = at(.56, -.01, s * .21), el = S.clone().add(V3(s * Math.sin(out), -Math.cos(a) * Math.cos(out), Math.sin(a) * Math.cos(out)).multiplyScalar(.34));
      const hand = el.clone().add(V3(-s * Math.sin(inn), -Math.cos(a + eb) * Math.cos(inn), Math.sin(a + eb) * Math.cos(inn)).multiplyScalar(.34));
      B(S.clone().add(V3(s * .02, .045, 0)), V3(.095, .045, .11), COL.bronze, new T.Euler(0, 0, s * -.3));
      if (!L2) { B(S.clone().add(V3(s * .065, .0, 0)), V3(.08, .035, .1), COL.bronzeD, new T.Euler(0, 0, s * -.65)); B(S.clone().add(V3(s * .095, -.05, 0)), V3(.065, .03, .085), COL.bronze, new T.Euler(0, 0, s * -1.0)); }
      Tb(S, el, .045, .04, COL.skinD); if (!L2) Sh(S, el, .055, COL.bronze, .55, 1);
      if (L2) Tb(el, hand, .05, .04, COL.bronze); else { Tb(el, hand, .04, .034, COL.suit); Sh(el, hand, .052, COL.bronze, .45, 1); }
      B(hand, V3(.04, .05, .055), COL.dark);
      if (L0) cone(k, hand, hand.clone().add(hand.clone().sub(el).normalize().multiplyScalar(.1)), .03, COL.dark, 4, .5);
      return hand;
    });
    // ---- Chitauri staff-rifle: gunmetal shaft, bronze-banded receiver with a blue cell, bayonet blade and emitter
    let a, ax;
    if (P.gun !== false) { ax = hands[1].clone().sub(hands[0]).normalize(); a = hands[0].clone().addScaledVector(ax, -.42); }
    else { ax = at(1, -.12, .12).sub(at(0, -.1, -.12)).normalize(); a = at(-.2, -.24, -.12); }
    const pt = u => a.clone().addScaledVector(ax, u), qa = new T.Quaternion().setFromUnitVectors(Z, ax);
    tube(k, pt(0), pt(1.62), .018, .016, COL.gunD, L2 ? 4 : 5);
    tube(k, pt(.5), pt(1.02), .04, .034, COL.gun, L2 ? 4 : 6);
    if (!L2) { for (const u of [.52, .98]) tube(k, pt(u), pt(u + .04), .045, .045, COL.bronzeH, 6); tube(k, pt(1.18), pt(1.5), .028, .022, COL.gun, 5); ball(k, pt(0), V3(.035, .035, .06), COL.bronzeD, qa, 5, 3); }
    slab(k, pt(1.45).add(V3(0, -.035, 0)), V3(.012, .05, .38), COL.bronzeH, qa);
    ball(g, pt(.76).addScaledVector(Y, .035), V3(.022, .022, .07), COL.dark, qa, 5, 3); ball(g, pt(1.64), V3(.028, .028, .05), COL.dark, qa, 5, 3);
    const SC = 1.06, m = new T.Matrix4().makeScale(SC, SC, SC).multiply(new T.Matrix4().makeTranslation(0, lift, 0)), K1 = new Kit().merge(k, m), G1 = new Kit().merge(g, m);   // about 1.95 m standing
    return (_sk[key] = { k: K1, g: G1, hands: hands.map(h => h.clone().applyMatrix4(m)), muzzle: pt(1.64).applyMatrix4(m), geo: K1.geo(), glow: G1.geo() });
  }
  // list: [x, y, z, ry, pose, scale] in world space, or { m: Matrix4, pose }
  function troops(S, list, o = {}) {
    const by = {}, M = mats(), out = [], d = new T.Object3D();
    list.forEach(it => { const p = Array.isArray(it) ? it[4] || 'aim' : it.pose || 'aim'; (by[p] = by[p] || []).push(it); });
    for (const p in by) {
      const sk = soldierKit(p, o.lod || 0), n = by[p].length, a = tag(new T.InstancedMesh(sk.geo, M.body, n), 'troops'), b = tag(new T.InstancedMesh(sk.glow, M.glow, n), 'troops');
      by[p].forEach((it, i) => {
        if (Array.isArray(it)) { d.position.set(it[0], it[1], it[2]); d.rotation.set(0, it[3] || 0, 0); d.scale.setScalar(it[5] || 1); d.updateMatrix(); a.setMatrixAt(i, d.matrix); b.setMatrixAt(i, d.matrix); }
        else { a.setMatrixAt(i, it.m); b.setMatrixAt(i, it.m); }
      });
      a.castShadow = o.shadow !== false; a.frustumCulled = b.frustumCulled = false; (o.parent || S).add(a); (o.parent || S).add(b); out.push(a, b);
    }
    return out;
  }
  function soldier(S, x, y, z, o = {}) { return troops(S, [[x, y, z, o.ry || 0, o.pose || 'aim', o.scale || 1]], o); }

  // =============================================================== Chitauri chariot: one-hull flying sled, about 5 m
  // A narrow armoured hull like a jet ski with a pointed, slightly raised nose, a bronze-trimmed fairing and
  // handlebars for the standing pilot, an open deck behind for a gunner, swept side fins, a blue rear thruster
  // and anti-gravity strip under the keel, and an energy cannon slung under the nose.
  const _skf = {};
  function chariotKit(riders = 1, lod = 0) {
    const key = riders + '_' + lod; if (_skf[key]) return _skf[key];
    const k = new Kit(), g = new Kit(), L1 = lod > 0, n = L1 ? 8 : 14;
    const HULL = [[-2.35, .46, .34, .02], [-2.0, .6, .36, -.16], [-1.1, .66, .34, -.27], [0, .64, .32, -.3], [1.0, .55, .36, -.25], [1.75, .38, .44, -.14], [2.3, .2, .56, .02], [2.7, .05, .7, .2]];
    const ring = ([z, w, top, bot]) => Array.from({ length: n + 1 }, (_, j) => {
      const a = j / n * 2 * PI, s = Math.sin(a), c = Math.cos(a), y = s >= 0 ? top + .07 * s : top - (top - bot) * Math.pow(-s, .75), x = w * c * (s < 0 ? 1 - .45 * Math.pow(-s, 1.5) : 1);
      return [x, y, z, s > .3 ? COL.hull : Math.abs(s) < .3 ? (Math.abs(s) < .12 ? COL.trim : COL.hull) : mix(COL.hull, COL.hullD, -s * 1.4)];
    });
    k.add(loft(HULL.map(ring), true), null);
    slab(k, V3(0, .41, -.6), V3(.9, .04, 2.6), COL.hullD);
    if (!L1) for (let i = 0; i < 5; i++) slab(k, V3(0, .44, -1.7 + i * .5), V3(.8, .02, .06), COL.trim);
    // fairing in front of the pilot
    const FA = [[2.3, .18, .58], [1.8, .38, .74], [1.3, .48, .9], [1.12, .46, .92]];
    k.add(loft(FA.map(([z, w, t]) => arc(z, w, t - .36, 0, 180, L1 ? 6 : 10, (a, s) => s > .9 ? COL.hullD : COL.hull, .36))), null);
    if (!L1) { slab(k, V3(0, .91, 1.12), V3(.88, .05, .05), COL.trim); ball(g, V3(0, .8, 1.72), V3(.12, .05, .2), COL.dark, new T.Euler(-.5, 0, 0), 6, 3); }
    // swept side fins, rear thruster, keel glow, nose cannon, tail fin
    for (const s of [-1, 1]) {
      const fin = new T.Shape(); fin.moveTo(0, .45); fin.lineTo(.62, -.25); fin.lineTo(.66, -.7); fin.lineTo(0, -.5); fin.lineTo(0, .45);
      k.add(new T.ExtrudeGeometry(fin, { depth: .05, bevelEnabled: false }).rotateX(PI / 2), COL.hullD, new T.Matrix4().compose(V3(s * .6, .2, -1.45), new T.Quaternion().setFromEuler(new T.Euler(0, 0, s > 0 ? -.9 : PI + .9)), V3(1, 1, 1)));
      tube(k, V3(s * .58, -.1, 1.3), V3(s * .62, -.12, -1.7), .1, .13, COL.hullD, L1 ? 5 : 7); if (!L1) for (const z of [.8, -.2, -1.2]) tube(k, V3(s * .6, -.11, z), V3(s * .6, -.11, z - .1), .15, .15, COL.trim, 7);
      slab(g, V3(s * .62, -.25, -.2), V3(.06, .02, 2.4), COL.dark);
      tube(k, V3(s * .42, .12, -1.9), V3(s * .42, .12, -2.5), .14, .11, COL.hullD, 6); ball(g, V3(s * .42, .12, -2.5), V3(.1, .1, .03), COL.dark, null, 6, 3);
    }
    tube(k, V3(0, .2, -2.2), V3(0, .2, -2.62), .26, .22, COL.gunD, L1 ? 6 : 10); ball(g, V3(0, .2, -2.62), V3(.2, .2, .04), COL.dark, null, 8, 3);
    
    tube(k, V3(0, -.12, 1.0), V3(0, -.12, 2.9), .075, .055, COL.gunD, 6); if (!L1) tube(k, V3(0, -.12, 2.1), V3(0, -.12, 2.5), .1, .1, COL.trim, 6); ball(g, V3(0, -.12, 2.92), V3(.06, .06, .08), COL.dark, null, 5, 3);
    const tf = new T.Shape(); tf.moveTo(0, 0); tf.lineTo(-.7, .75); tf.lineTo(-.95, .78); tf.lineTo(-.6, 0); tf.lineTo(0, 0);
    k.add(new T.ExtrudeGeometry(tf, { depth: .05, bevelEnabled: false }).translate(0, 0, -.025).rotateY(-PI / 2), COL.hullD, new T.Matrix4().makeTranslation(0, .4, -1.7));
    // pilot standing at the bars; gunner braced on the deck, firing over the side
    const rl = L1 ? 2 : 1, pilot = soldierKit('ride', rl), hz = (pilot.hands[0].z + pilot.hands[1].z) / 2, hy = (pilot.hands[0].y + pilot.hands[1].y) / 2;
    const pm = new T.Matrix4().makeTranslation(0, .43 + Math.min(.1, Math.max(-.15, 1.12 - .43 - hy)), .98 - hz);
    // handlebars on a raked steering column, up at the pilot's grip
    const by = .43 + Math.min(.1, Math.max(-.15, 1.12 - .43 - hy)) + hy, hw = Math.max(.3, Math.abs(pilot.hands[0].x - pilot.hands[1].x) / 2 + .08);
    tube(k, V3(0, .9, 1.3), V3(0, by - .06, 1.04), .05, .04, COL.gunD, 5);
    tube(k, V3(-hw, by, .98), V3(hw, by, .98), .028, .028, COL.gunD, 5); for (const s of [-1, 1]) tube(k, V3(s * .12, by - .06, 1.04), V3(s * hw, by, .98), .025, .025, COL.gunD, 4);
    if (!L1) for (const s of [-1, 1]) tube(k, V3(s * (hw - .12), by, .98), V3(s * (hw + .02), by, .98), .04, .04, COL.dark, 5);   // grips
    k.merge(pilot.k, pm); g.merge(pilot.g, pm);
    let muzzle = V3(0, -.05, 3.07);
    if (riders > 1) {
      const gun = soldierKit('gunner', rl), gm = new T.Matrix4().compose(V3(.1, .43, -1.55), new T.Quaternion().setFromEuler(new T.Euler(0, 1.15, 0)), V3(1, 1, 1));
      k.merge(gun.k, gm); g.merge(gun.g, gm);
    }
    return (_skf[key] = { geo: k.geo(), glow: g.geo(), muzzle });
  }
  const skiffKit = chariotKit;
  function chariot(S, x, y, z, o = {}) {
    const sk = chariotKit(o.riders || 1, o.lod || 0), M = mats(), gp = new T.Group(); gp.position.set(x, y, z); gp.rotation.y = o.ry || 0;
    const a = tag(new T.Mesh(sk.geo, M.body), 'chariots'), b = tag(new T.Mesh(sk.glow, M.glow), 'chariots'); a.castShadow = true; gp.add(a, b); S.add(gp); return gp;
  }
  const skiff = chariot;
  // fliers: [{ pos(t, out), riders, lod }], animated with banking; every third one fires bolts ahead
  function swarm(S, fliers, o = {}) {
    const M = mats(), groups = {}, n = fliers.length;
    fliers.forEach((f, i) => { const key = (f.riders || (i % 3 === 2 ? 2 : 1)) + '_' + (f.lod || 0); (groups[key] = groups[key] || []).push(i); f._g = key; f._j = groups[key].length - 1; });
    const sets = {};
    for (const key in groups) {
      const [r, l] = key.split('_').map(Number), sk = chariotKit(r, l), c = groups[key].length;
      const a = tag(new T.InstancedMesh(sk.geo, M.body, c), 'chariots'), b = tag(new T.InstancedMesh(sk.glow, M.glow, c), 'chariots');
      a.castShadow = !!o.shadow && !l; a.frustumCulled = b.frustumCulled = false; S.add(a); S.add(b); sets[key] = [a, b];
    }
    const nb = Math.ceil(n / 3), bolts = tag(new T.InstancedMesh(new T.BoxGeometry(.16, .16, 5), M.bolt, nb), 'chariots'); bolts.frustumCulled = false; S.add(bolts);
    const p0 = V3(), p1 = V3(), p2 = V3(), x = V3(), y = V3(), z = V3(), z2 = V3(), m = new T.Matrix4(), r = new T.Matrix4(), sc = V3();
    S.up(t => {
      for (let i = 0; i < n; i++) {
        const f = fliers[i]; f.pos(t, p0); f.pos(t + .12, p1); f.pos(t + .24, p2);
        z.subVectors(p1, p0); z2.subVectors(p2, p1); const turn = Math.atan2(z.z * z2.x - z.x * z2.z, z.x * z2.x + z.z * z2.z);
        if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize(); x.crossVectors(Y, z); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); y.crossVectors(z, x);
        const k = f.scale ? f.scale(t) : 1; m.makeBasis(x, y, z).multiply(r.makeRotationZ(clamp(-turn * 9, -1.1, 1.1))).scale(sc.set(k, k, k)).setPosition(p0);
        const set = sets[f._g]; set[0].setMatrixAt(f._j, m); set[1].setMatrixAt(f._j, m);
        if (i % 3 === 0) { const u = (t * 1.1 + i * .37) % 1; m.makeBasis(x, y, z).scale(sc.set(k, k, k)).setPosition(p0.addScaledVector(z, 6 + u * 90).addScaledVector(y, -.05)); bolts.setMatrixAt(i / 3, m); }
      }
      for (const key in sets) sets[key].forEach(q => { q.instanceMatrix.needsUpdate = true; }); bolts.instanceMatrix.needsUpdate = true;
    });
    return sets;
  }

  // =============================================================== Leviathan: armoured sky-serpent, about 210 m, segment chain
  // A living troop carrier clad almost completely in plate: a broad blunt armoured head with a heavy underslung
  // jaw full of uneven fangs, small deep-set eyes under brow plates and a crown of rearward horns; a long body of
  // overlapping dorsal shingles with bronze-gold trailing edges over grey-mauve hide, paler ventral plates, flank
  // seams lined with grapple hooks where Chitauri cling and rappel off, paired dorsal blades, long swept fin-blades
  // along the flanks, and a tapering tail ending in blade fins.
  let _lev;
  function levKit() {
    if (_lev) return _lev;
    // ---- body segment: unit radius, z in [-.5, .5], +z towards the head
    const seg = new Kit(), sg = new Kit();
    const hideC = (a, s) => s > .2 ? COL.fleshD : mix(COL.flesh, COL.belly, -s * 1.2);
    seg.add(loft([.5, 0, -.5].map(z => arc(z, .9, .9, 0, 360, 18, hideC))), null);
    // dorsal armour: five separate plates across each segment (a raised spine plate, two rows of flank plates),
    // dark hide showing in the gaps between them. Each plate rises from under the one in front, swells to an
    // overhanging trailing edge with a bronze rim, and tucks back under it, so the rows read as overlapping scales.
    const panel = (a0, a1, keel, base, n, lift, dz, rim) => {
      const pc = (a, s, f) => Math.min(f, 1 - f) < .06 ? COL.plateD : mix(base, COL.plateH, s * .7 - .25);
      const R = (z, r, c) => arc(z + dz, r + lift, r + lift, a0, a1, n, c || pc, 0, keel);
      seg.add(loft([R(.5, .93), R(.3, .99), R(-.05, 1.05), R(-.36, 1.12), R(-.4, 1.14, () => rim), R(-.45, 1.11, () => COL.goldD), R(-.5, .96, () => COL.plateD)]), null);
    };
    // the rows are staggered along the body so the rims never line up into rings
    const pb = mix(COL.plate, COL.plateD, .2);
    panel(64, 116, .1, COL.plate, 6, .05, 0, COL.gold);
    for (const [a0, a1] of [[14, 58], [122, 166]]) panel(a0, a1, 0, pb, 5, 0, .16, mix(COL.gold, COL.goldD, .4));
    for (const [a0, a1] of [[-36, 8], [172, 216]]) panel(a0, a1, 0, mix(pb, COL.plateD, .2), 5, -.03, .3, COL.plateD);
    // ventral plates: two overlapping rows, with a dark keel strip between them
    const bc = (a, s, f) => Math.min(f, 1 - f) < .08 ? COL.plateD : mix(COL.belly, COL.plate, .35 + f * .2);
    for (const [a0, a1] of [[228, 272], [268, 312]]) seg.add(loft([arc(.55, .95, .95, a0, a1, 5, bc), arc(0, .98, .98, a0, a1, 5, bc), arc(-.46, 1.0, 1.0, a0, a1, 5, bc), arc(-.5, 1.0, 1.0, a0, a1, 5, () => COL.goldD), arc(-.52, .95, .95, a0, a1, 5, () => COL.plateD)]), null);
    slab(seg, V3(0, -.99, 0), V3(.08, .04, 1.05), COL.plateD);
    for (const s of [-1, 1]) {
      const sa = (s > 0 ? -46 : 226) * d2r, p = V3(Math.cos(sa) * .95, Math.sin(sa) * .95, 0), out = V3(Math.cos(sa), Math.sin(sa), 0);
      tube(seg, p.clone().add(V3(0, 0, .42)), p.clone().add(V3(0, 0, -.42)), .035, .035, COL.plateD, 4);   // flank rail
      cone(seg, p.clone().addScaledVector(out, .02).add(V3(0, 0, .1)), p.clone().addScaledVector(out, .16).add(V3(0, -.08, -.08)), .04, COL.gold, 4);   // grapple hook
      for (const z of [.3, -.25]) cone(seg, V3(s * .55, .86, z), V3(s * .6, 1.0, z - .28), .06, COL.plateH, 4, .5);   // small spurs
    }
    // ---- dorsal blade (height 1, swept back), flank fin-blade (span 1 along +x, swept back)
    const dbl = new Kit(), ds = new T.Shape(); ds.moveTo(.55, 0); ds.quadraticCurveTo(.1, .45, -.55, 1.05); ds.lineTo(-.62, .95); ds.quadraticCurveTo(-.45, .4, -.6, 0); ds.lineTo(.55, 0);
    dbl.add(new T.ExtrudeGeometry(ds, { depth: .06, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.03).rotateY(-PI / 2), COL.plate);
    tube(dbl, V3(0, 0, .45), V3(0, 1.0, -.56), .045, .012, COL.gold, 4);
    const fbl = new Kit(), fs = new T.Shape(); fs.moveTo(0, .16); fs.quadraticCurveTo(.5, .12, 1.0, -.38); fs.lineTo(.97, -.45); fs.quadraticCurveTo(.5, -.2, 0, -.18); fs.lineTo(0, .16);
    fbl.add(new T.ExtrudeGeometry(fs, { depth: .035, bevelEnabled: false, curveSegments: 5 }).rotateX(PI / 2).translate(0, .017, 0), COL.plate);
    tube(fbl, V3(0, 0, .12), V3(.99, 0, -.41), .04, .01, COL.gold, 4); tube(fbl, V3(0, 0, -.1), V3(.8, 0, -.33), .02, .008, COL.plateD, 4);
    ball(fbl, V3(0, 0, 0), V3(.08, .07, .2), COL.plateD, null, 6, 4);

    // ---- head (metres, body junction at z = 0, facing +z). Upper skull: [z, half-width, height above mouth line]
    const MY = -1.2, UP = [[-2, 7.4, 7.0], [3, 7.8, 7.4], [9, 7.6, 6.7], [15, 6.9, 5.6], [20, 6.0, 4.5], [24, 4.9, 3.6], [27, 3.6, 2.6], [28.6, 2.3, 1.7], [29.4, .7, .5]];
    const head = new Kit(), hg = new Kit(), jaw = new Kit();
    head.add(loft(UP.map(([z, w, h]) => arc(z, w, h, -14, 194, 26, (a, s) => mix(COL.plateD, COL.plate, s * 2 + .2), MY, .05))), null);
    // helmet plates, each flaring over the next, bronze-gold trailing edges; armoured upper lips
    [[29.6, 22], [24.2, 15.5], [17.8, 9], [11, 2]].forEach(([z1, z0], i) => {
      const r = f => { const z = z1 + (z0 - z1) * f, [, w, h] = tab(UP, z), q = 1.035 + f * .09; return arc(z, w * q, h * q, 6, 174, 20, (a, s) => f === 1 ? COL.gold : mix(COL.plate, COL.plateH, s * 1.2 - .5 - (i % 2) * .25), MY, .12); };
      head.add(loft([r(0), r(.5), r(.9), r(1), arc(z0 + .4, tab(UP, z0)[1] * 1.09, tab(UP, z0)[2] * 1.09, 6, 174, 20, () => COL.goldD, MY, .12)]), null);
    });
    for (const s of [-1, 1]) {
      const a0 = s > 0 ? -12 : 168, a1 = s > 0 ? 14 : 192;
      head.add(loft([27.5, 20, 12, 4].map((z, i) => { const [, w, h] = tab(UP, z), q = 1.05 + i * .02; return arc(z, w * q, h * q, a0, a1, 4, () => i === 3 ? COL.goldD : COL.plate, MY); })), null);
      // eye: small, dark, glossy, set deep under a brow plate
      const ez = 18.5, [, ew, eh] = tab(UP, ez), ea = 24 * d2r, ep = V3(s * ew * Math.cos(ea) * 1.01, MY + eh * Math.sin(ea), ez);
      ball(head, ep, V3(.85, .65, 1.0), COL.plateD, null, 8, 6); ball(hg, ep.clone().add(V3(s * .3, .05, .15)), V3(.5, .4, .6), COL.eye, null, 8, 5);
      cone(head, ep.clone().add(V3(-s * .3, 1.1, 3)), ep.clone().add(V3(s * .5, .9, -4.5)), 1.0, COL.gold, 5, .35);   // brow plate
      // crown of rearward horns
      [[30, 8.5], [62, 10], [100, 7.5], [140, 5.5]].forEach(([deg, L], j) => {
        const a = deg * d2r, z = 2.5 + j * 1.2, [, w, h] = tab(UP, z), p = V3(s * w * Math.cos(a) * .98, MY + h * Math.sin(a) * .98, z), o = V3(s * Math.cos(a), Math.sin(a), 0);
        if (s < 0 && deg > 90) return;
        cone(head, p, p.clone().addScaledVector(o, L * .35).add(V3(0, 0, -L)), 1.15 - j * .12, j % 2 ? COL.plateH : COL.gold, 5, .55);
      });
      // upper fangs along the lip, longest at the front
      for (let z = 5.5; z < 28.4; z += 1.15) { const [, w] = tab(UP, z), L = (z > 25.5 ? 2.6 : 1.1 + ((z * 7.3) % 1) * .9) * (z < 8 ? .7 : 1); cone(head, V3(s * w * .93, MY - .1, z), V3(s * w * .9, MY - .1 - L, z + .35), .32 + L * .06, COL.tooth, 5); }
      cone(head, V3(s * 1.1, MY - .1, 29), V3(s * .9, MY - 2.9, 29.6), .5, COL.tooth, 5);
    }
    // swept blades flaring back from the cheeks and the back of the skull
    for (const s of [-1, 1]) [[6, -2, 11, .5, -.3], [2, 3.5, 13, .9, -.05], [-1, 1.2, 9, .2, -.5]].forEach(([z, y, L, up, dn]) => {
      const p0 = V3(s * tab(UP, z)[1] * .95, MY + y, z), m = new T.Matrix4().makeTranslation(p0.x, p0.y, p0.z).multiply(new T.Matrix4().makeRotationY(s * .45)).multiply(new T.Matrix4().makeRotationZ(s > 0 ? up : PI - up)).multiply(new T.Matrix4().makeScale(L, L * .9, L * 1.1));
      head.merge(fbl, m);
    });
    for (let i = 0; i < 5; i++) cone(head, V3(0, MY + 7.2 - i * .4, 4 + i * 4.5), V3(0, MY + 8.6 - i * .6, -1.5 + i * 4.5), .9 - i * .1, i % 2 ? COL.plateH : COL.gold, 4, .3);
    head.add(loft([0, -2.5, -5].map((z, i) => arc(z, 8.0 + i * .5, 7.3 + i * .45, -30, 210, 22, () => i === 2 ? COL.gold : COL.plate, 0, .05))), null);
    // palate and throat
    head.add(loft([[4, 7.2, .8], [12, 7.0, .7], [20, 5.6, .55], [27, 3.2, .4], [29, .6, .1]].map(([z, w, h]) => arc(z, w * .92, h, 180, 360, 10, () => COL.maw, MY - .05))), null);
    ball(head, V3(0, MY - 1.5, 4.5), V3(5.5, 4.2, 1.2), COL.mawD, null, 10, 6);
    head.add(loft([[-3, 7.1, 6.3], [2, 7.4, 6.6], [5, 7.0, 6.0]].map(([z, w, h]) => arc(z, w, h, 186, 354, 14, (a, s) => mix(COL.flesh, COL.belly, -s), MY))), null);
    // lower jaw (origin at the hinge): heavy, slightly undershot, armoured chin plates, fangs, forward tusks
    const LO = [[-1.5, 7.0, 6.2], [5, 7.3, 6.0], [11, 6.8, 5.1], [17, 5.8, 4.1], [21.5, 4.7, 3.3], [24.5, 3.6, 2.5], [26.2, 2.4, 1.8], [27.0, .8, .6]];
    jaw.add(loft(LO.map(([z, w, h]) => arc(z, w, h, 175, 365, 22, (a, s) => mix(COL.plateD, COL.belly, -s * 1.2)))), null);
    [[27.2, 19.5], [21, 12.5], [14.5, 6], [8, -1]].forEach(([z1, z0], i) => {
      const r = f => { const z = z1 + (z0 - z1) * f, [, w, h] = tab(LO, z), q = 1.04 + f * .08; return arc(z, w * q, h * q, 192, 348, 14, (a, s) => f === 1 ? COL.gold : mix(COL.plate, COL.plateH, -s - .4 - (i % 2) * .2)); };
      jaw.add(loft([r(0), r(.5), r(.9), r(1)]), null);
    });
    jaw.add(loft([[0, 6.6, .9], [12, 6.2, .8], [22, 4.2, .6], [26.5, 1.5, .3]].map(([z, w, h]) => arc(z, w, h, 0, 180, 10, () => COL.maw, -.6))), null);
    ball(jaw, V3(0, -.35, 13), V3(3.6, .9, 9), COL.mawD, null, 8, 5);   // tongue
    for (const s of [-1, 1]) {
      for (let z = 2.5; z < 26.5; z += 1.2) { const [, w] = tab(LO, z), L = z > 23.5 ? 2.3 : 1.0 + ((z * 5.1) % 1) * .8; cone(jaw, V3(s * w * .9, -.15, z), V3(s * w * .88, -.15 + L, z + .3), .3 + L * .06, COL.tooth, 5); }
      cone(jaw, V3(s * 3.0, -.6, 24), V3(s * 4.2, 3.0, 27.6), .75, COL.tooth, 6);   // tusks
      cone(jaw, V3(s * 6.6, -3.5, 6), V3(s * 8.6, -5.8, -2.5), .8, COL.gold, 5, .5);   // jaw spur
    }
    cone(jaw, V3(0, -5.4, 10), V3(0, -7.6, 2), 1.2, COL.gold, 5, .35);
    return (_lev = { seg: seg.geo(), segGlow: sg.geo(), head: head.geo(), headGlow: hg.geo(), jaw: jaw.geo(), dblade: dbl.geo(), fblade: fbl.geo(), MY });
  }
  const LEV = { len: 210, head: 28.5, n: 32 };
  // body radius (half-width) along the chain, f = 0 behind the head .. 1 at the tail tip
  const levR = f => f < .12 ? 6.3 + f * 5 : 6.9 * Math.pow(1 - (f - .12) / .88, 1.05) + .7 * (f - .12) / .88 + (f > .97 ? -.25 : 0);   // narrower neck than the head, tapering to the tail
  // pts: [[x, y, z], ...] flight path. o: speed (m/s), loop (default true), phase (0..1 along the path), len, riders, still, amp, drops
  function leviathan(S, pts, o = {}) {
    const G = levKit(), M = mats(), closed = o.loop !== false, path = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), closed, 'centripetal'); path.arcLengthDivisions = 600;
    const Lp = path.getLength(), LEN = o.len || LEV.len, k = LEN / LEV.len, HEAD = LEV.head * k, N = LEV.n, segL = (LEN - HEAD) / N;
    const wOf = i => levR((i + .5) / N) * k, hOf = i => wOf(i) * .88;
    const head = new T.Group(), hm = tag(new T.Mesh(G.head, M.hide), 'lev'), hgl = tag(new T.Mesh(G.headGlow, M.body), 'lev'), jaw = tag(new T.Mesh(G.jaw, M.hide), 'lev');
    jaw.position.set(0, G.MY - .5, 3.5); hm.castShadow = jaw.castShadow = true; head.add(hm, hgl, jaw); head.matrixAutoUpdate = false; S.add(head);
    const body = tag(new T.InstancedMesh(G.seg, M.hide, N), 'lev'), Rt = rng(41 + (o.seed || 0));
    for (let i = 0; i < N; i++) { const v = .88 + Rt() * .2; body.setColorAt(i, new T.Color(v, v * (.98 + Rt() * .03), v * (.96 + Rt() * .04))); }
    const finAt = [[1, 1.15, 1], [3, 1.1, 1], [5, 1.0, 1], [9, .8, 1], [13, .75, 1], [17, .75, 1], [21, .8, 1], [25, .9, 1], [28, 1.1, 1], [N - 1, 1.9, 2]];
    const fins = tag(new T.InstancedMesh(G.fblade, M.hide, finAt.length * 2), 'lev');
    const dAt = []; for (let i = 1; i < N - 2; i++) dAt.push([i, wOf(i) * (i < 10 ? .6 : .5) * (i % 2 ? 1 : .7)]);
    const dbl = tag(new T.InstancedMesh(G.dblade, M.hide, dAt.length * 2), 'lev');
    [body, fins, dbl].forEach(m => { m.castShadow = true; m.frustumCulled = false; S.add(m); });
    // Chitauri clinging to the flank seams, and some rappelling down on cables and dropping off
    const R = rng(o.seed || 5), cl = soldierKit('climb', 2), hg = soldierKit('hang', 2), riders = [], drops = [];
    const seamPt = (i, s, a) => { const w = wOf(i), h = hOf(i); return [V3(s * (w * Math.cos(a) + .35), h * Math.sin(a), 0), V3(s * Math.cos(a) * h, Math.sin(a) * w, 0).normalize()]; };
    if (o.riders !== false) for (let i = 2; i < 25; i++) for (const s of [-1, 1]) for (let j = 0; j < 2; j++) {
      if (R() < .45) continue; const a = (-46 + (R() - .5) * 30) * d2r, [p, nrm] = seamPt(i, s, a); p.z = (R() - .5) * segL * .7;
      const zx = nrm.clone().negate(), yx = V3(0, 0, 1), xx = V3().crossVectors(yx, zx);   // facing the hull, climbing towards the head
      riders.push({ i, m: new T.Matrix4().makeBasis(xx, yx, zx).setPosition(p) });
    }
    const nd = o.drops ?? (o.riders === false ? 0 : 8);
    for (let j = 0; j < nd; j++) { const s = j % 2 ? 1 : -1, i = 5 + Math.floor(R() * 22); drops.push({ i, s, hook: seamPt(i, s, -46 * d2r)[0].add(V3(s * .2, 0, (R() - .5) * segL * .5)), ph: R(), per: 7 + R() * 5, len: 18 + R() * 22, ry: R() * 6.283 }); }
    const rm = riders.length ? [tag(new T.InstancedMesh(cl.geo, M.body, riders.length), 'lev'), tag(new T.InstancedMesh(cl.glow, M.glow, riders.length), 'lev')] : [];
    const dm = nd ? [tag(new T.InstancedMesh(hg.geo, M.body, nd), 'lev'), tag(new T.InstancedMesh(hg.glow, M.glow, nd), 'lev'), tag(new T.InstancedMesh(new T.CylinderGeometry(.03, .03, 1, 4, 1, true).translate(0, -.5, 0), M.cable, nd), 'lev')] : [];
    rm.concat(dm).forEach(m => { m.frustumCulled = false; S.add(m); });
    const handY = hg.hands[0].y;
    const Q = Array.from({ length: N + 2 }, () => V3()), hid = new Array(N + 2).fill(false), F = Array.from({ length: N }, () => new T.Matrix4()), px = Array.from({ length: N + 1 }, () => V3(1, 0, 0));
    const tv = V3(), rv = V3(), x = V3(), y = V3(), z = V3(), sc = V3(), m = new T.Matrix4(), m2 = new T.Matrix4(), side = V3(1, 0, 0), hp = V3(), q0 = new T.Quaternion();
    { const a = path.getPointAt(0), b = path.getPointAt(closed ? .25 : 1); side.set(b.z - a.z, 0, a.x - b.x); if (side.lengthSq() < 1) side.set(1, 0, 0); side.normalize(); px.forEach(p => p.copy(side)); }
    const sp = o.speed ?? 22, amp = o.still ? 0 : (o.amp ?? 1), total = closed ? 1 : 1 + (LEN + 400) / Lp;
    if (o.at) {   // phase so the head passes closest to o.at[0] at time o.at[1]
      const q = V3(...o.at[0]), w = V3(); let bu = 0, bd = 1e18; for (let i = 0; i < 2000; i++) { path.getPointAt(i / 2000, w); const d = w.distanceToSquared(q); if (d < bd) { bd = d; bu = i / 2000; } }
      o.phase = (((bu - o.at[1] * sp / Lp) % 1) + 1) % 1;
    }
    let u0 = 0, tt = 0;
    function sample(d, out, j) {
      let u = u0 - d / Lp, ex = 0; hid[j] = false;
      if (closed) u = ((u % 1) + 1) % 1; else { if (u < 0) { hid[j] = true; u = 0; } if (u > 1) { ex = (u - 1) * Lp; u = 1; } }
      path.getPointAt(u, out); path.getTangentAt(u, tv); if (ex) out.addScaledVector(tv, ex);
      rv.crossVectors(tv, Y); if (rv.lengthSq() < .05) rv.copy(side); else rv.normalize();
      const s = clamp(d / LEN, 0, 1), A = (.4 + 4.2 * s * s + 1.2 * s) * amp * k, ph = tt * .9 - d * .034;
      out.addScaledVector(rv, Math.sin(ph) * A); out.y += Math.cos(ph * .6 + 1) * A * .3;
    }
    function frame(a, b, i) {   // basis looking from b towards a
      z.subVectors(a, b); const l = z.length() || 1; z.divideScalar(l); x.crossVectors(Y, z);
      if (x.lengthSq() < .03) x.copy(px[i]).addScaledVector(z, -px[i].dot(z)); x.normalize(); px[i].copy(x); y.crossVectors(z, x); return l;
    }
    function update(t) {
      tt = t; u0 = ((o.phase || 0) + t * sp / Lp) % total;
      sample(0, Q[0], 0); for (let j = 0; j <= N; j++) sample(HEAD + j * segL, Q[j + 1], j + 1);
      frame(Q[0], Q[1], N); head.matrix.makeBasis(x, y, z).scale(sc.setScalar(hid[1] ? 0 : k)).setPosition(Q[1]); head.position.copy(Q[1]); head.matrixWorldNeedsUpdate = true;
      jaw.rotation.x = o.still ? .24 : .12 + .2 * Math.pow(.5 + .5 * Math.sin(t * .6 + (o.seed || 0)), 3);
      for (let i = 0; i < N; i++) {
        const l = frame(Q[i + 1], Q[i + 2], i); F[i].makeBasis(x, y, z).setPosition(sc.addVectors(Q[i + 1], Q[i + 2]).multiplyScalar(.5));
        m.copy(F[i]).scale(hid[i + 2] ? sc.set(0, 0, 0) : sc.set(wOf(i), hOf(i), l * 1.02)); body.setMatrixAt(i, m);
        if (hid[i + 2]) F[i].scale(sc.set(0, 0, 0));
      }
      finAt.forEach(([i, s, kind], n) => { for (const sd of [1, -1]) {
        const tail = kind === 2, flap = tail ? .12 : Math.sin(t * .8 - i * .25) * .15 * amp - .08;
        m.copy(F[i]).multiply(m2.makeTranslation(sd * wOf(i) * (tail ? .35 : .9), -hOf(i) * (tail ? 0 : .22), 0)).multiply(m2.makeRotationY(sd * .3)).multiply(m2.makeRotationZ(sd > 0 ? flap : PI - flap));
        m.scale(sc.set(s * wOf(i) * (tail ? 3.2 : 1) , s * wOf(i), s * wOf(i) * (tail ? 2.2 : 1))); fins.setMatrixAt(n * 2 + (sd > 0 ? 0 : 1), m);
      } });
      dAt.forEach(([i, s], n) => { for (const sd of [1, -1]) { m.copy(F[i]).multiply(m2.makeTranslation(sd * wOf(i) * .32, hOf(i) * .97, 0)).multiply(m2.makeRotationZ(-sd * .38)).scale(sc.setScalar(s)); dbl.setMatrixAt(n * 2 + (sd > 0 ? 0 : 1), m); } });
      riders.forEach((r, n) => { m.multiplyMatrices(F[r.i], r.m); rm[0].setMatrixAt(n, m); rm[1].setMatrixAt(n, m); });
      drops.forEach((d, n) => {
        const u = ((t / d.per + d.ph) % 1), hook = hp.copy(d.hook).applyMatrix4(F[d.i]), L = u < .75 ? d.len * u / .75 : d.len, fall = u < .75 ? 0 : (u - .75) * d.per, sw = Math.sin(t * 1.3 + n) * .06;
        m.compose(hook, q0.setFromAxisAngle(Z, sw), sc.set(1, Math.max(.01, L), 1)); dm[2].setMatrixAt(n, m);
        m.makeRotationY(d.ry + t * .3).setPosition(hook.x + Math.sin(sw) * L, hook.y - L - handY - 4.9 * fall * fall, hook.z);
        if (hid[d.i + 2] || hook.y - L - 4.9 * fall * fall < 2) m.scale(sc.set(0, 0, 0));
        dm[0].setMatrixAt(n, m); dm[1].setMatrixAt(n, m);
      });
      [body, fins, dbl, ...rm, ...dm].forEach(q => { q.instanceMatrix.needsUpdate = true; });
    }
    update(o.t0 || 0); if (o.still) update(o.t0 || 0); else S.up(update);
    head.userData = { path, wOf, hOf, N, segs: Q, len: LEN };
    return head;
  }

  // =============================================================== the whole invasion for the Midtown battle
  // Building tops near a point: the tallest roof within `pad` (metres) of (x, z), sampled on a small disc.
  function roofNear(ix, x, z, pad) {
    let h = 0; const l0 = ix.inside(x, z); if (l0) h = l0.h;
    for (let r = pad / 2; r <= pad + .01; r += pad / 2) for (let a = 0; a < 8; a++) { const l = ix.inside(x + Math.cos(a * PI / 4) * r, z + Math.sin(a * PI / 4) * r); if (l && l.h > h) h = l.h; }
    return h;
  }
  // Raise (never lower) a flight path until a body of radius rad passes every building with `clear` metres to spare:
  // a roof only matters if it reaches the body's underside, so the path may run below the roofline inside a street canyon.
  function clearPath(pts, closed, top, rad, clear) {
    for (let it = 0; it < 20; it++) {
      const c = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2])), closed, 'centripetal'), n = Math.ceil(c.getLength() / 5), segs = closed ? pts.length : pts.length - 1, p = V3(), need = pts.map(() => 0);
      for (let i = 0; i <= n; i++) {
        c.getPoint(i / n, p); const h = top(p.x, p.z, rad + clear), d = h ? h + clear + rad * .88 - p.y : 0; if (d <= 0) continue;
        const j = Math.round(i / n * segs) % pts.length; need[j] = Math.max(need[j], d + 1);
      }
      if (!need.some(d => d)) break;
      need.forEach((d, j) => { pts[j][1] += d; });
    }
    return pts;
  }
  // o: { met, gct, chr: [x, z] landmarks, pc: [x, y, z] portal centre, heist, spots: [[x, z, ang]] street positions,
  //      ix: building index (ix.inside(x, z) -> { h }) used to keep flight paths clear of buildings, hero: [x, y, z] where the Avengers stand }
  function invasion(S, o) {
    const { met, gct, chr, pc, heist, ix } = o, mg = K.mg, R = rng(612), E = K.EAST, U = K.UP, v = V3();
    const obs = [[met[0], met[1], 60, 280], [gct[0], gct[1], 58, 52]]; if (chr) obs.push([chr[0], chr[1], 30, 325]);
    const top = (x, z, pad) => { let h = ix ? roofNear(ix, x, z, pad) : 0; for (const b of obs) if (Math.hypot(x - b[0], z - b[1]) < b[2] + pad) h = Math.max(h, b[3]); return h; };
    const P3 = (c, e, u, y) => { const q = mg(c, e, u); return [q[0], y, q[1]]; };
    // street centre lines (measured from the city footprints: 42nd St runs 75 m south of the terminal's centre, 31 m
    // between building faces; Park Avenue south of the viaduct is 43 m wide)
    const c42 = mg(gct, 0, -75), cPs = mg(gct, 1, 0), RAD = 7.8, cl = 2.5, hero0 = o.hero ? [o.hero[0], o.hero.length > 2 ? o.hero[2] : o.hero[1]] : mg(gct, 0, -50);
    // 1. Down Park Avenue: out of the portal, past the west face of Stark Tower, low over the terminal and the
    //    viaduct, along the Park Avenue canyon at about 50 m, then up and round over Murray Hill back to the portal.
    const park = [[40, 150, 505], [-90, 200, 400], [-100, 120, 300], [-85, 50, 178], [-35, 0, 118], [1, -45, 66], [1, -92, 40], [1, -170, 28], [1, -330, 32], [1, -520, 55],
      [140, -790, 220], [360, -480, 330], [340, 80, 430], [200, 260, 500]].map(([e, u, y]) => P3(gct, e, u, y));
    // 2. Along East 42nd Street in the canyon, at about 38 m: in from the east past the Chrysler Building, over
    //    Pershing Square in front of the terminal, out over Bryant Park and round over Murray Hill to the east again.
    const st42 = [[880, 0, 150], [660, 0, 80], [430, 0, 46], [220, 0, 39], [0, 0, 37], [-220, 0, 38], [-420, 0, 42], [-545, -40, 55], [-565, -150, 110],
      [-470, -330, 210], [-150, -470, 250], [300, -460, 250], [700, -320, 230], [950, -120, 200]].map(([e, u, y]) => P3(c42, e, u, y));
    // timed so that both pass the viaduct while the camera circles the Avengers (beats in scenes.js)
    const hp = [hero0[0], 30, hero0[1]];
    const levs = [leviathan(S, clearPath(park, true, top, RAD, cl), { speed: 19, seed: 1, at: heist ? [[met[0], 140, met[1]], 2.5] : [hp, 24] }), leviathan(S, clearPath(st42, true, top, RAD, cl), { speed: 17, seed: 2, at: [[c42[0], 37, c42[1]], 33] })];
    if (!heist) {   // 3. Nose-down out of the portal, swinging away north-east over Turtle Bay
      const dive = [[60, 40, pc[1] + 40], [60, 45, pc[1] - 80], [80, 90, 420], [150, 200, 340], [260, 420, 290], [300, 760, 280], [120, 1150, 320], [-300, 1700, 420], [-800, 2500, 600]].map(([e, u, y]) => P3(met, e, u, y));
      levs.push(leviathan(S, clearPath(dive, false, top, RAD, cl), { speed: 20, loop: false, phase: .07, seed: 3, amp: .7, drops: 0 }));
    }
    // Chariots: a stream spiralling out of the portal, circuits round the tower thinning with distance, and low runs
    // along the street canyons past the viaduct (the near ones in full detail)
    const fl = [], f = heist ? .45 : 1;
    if (!heist) for (let i = 0; i < 60; i++) {
      const p = [R() * 6.283, Math.sqrt(R()) * 125, R(), .6 + R() * .8, R() < .5 ? -1 : 1], spd = .016 * p[3], kOf = t => (t * spd + p[2]) % 1;
      fl.push({ lod: 1, period: 1 / spd, w: kOf, pos(t, q) { const k = kOf(t), a = p[0] + p[4] * k * 3.4, rad = p[1] * (1 - k * .3) + k * (110 + p[2] * 300); q.set(pc[0] + Math.cos(a) * rad, pc[1] - 6 - k * (pc[1] - 70 - p[2] * 150) + (this.lift || 0) * k, pc[2] + Math.sin(a) * rad); }, scale: t => Math.min(1, kOf(t) / .03) });
    }
    const loop = (c, ax, a, b, y, dy, sp, ph, dirn, lod) => fl.push({ lod, period: 6.283 * Math.max(a, b) / sp, pos(t, q) { const g = ph + dirn * t * sp / Math.max(a, b), cs = Math.cos(g), sn = Math.sin(g); q.set(c[0] + ax[0] * a * cs - ax[1] * b * sn, y + Math.sin(g * 2 + ph) * dy + (this.lift || 0), c[1] + ax[1] * a * cs + ax[0] * b * sn); } });
    for (let i = 0; i < 40 * f; i++) { const r = 95 + R() * R() * 600, e = .7 + R() * .6; loop(met, [Math.cos(i), Math.sin(i)], r, r * e, 170 + R() * 260 - Math.min(90, r * .1), 8 + R() * 22, 38 + R() * 26, R() * 6.283, R() < .5 ? -1 : 1, 1); }
    for (let i = 0; i < 22 * f; i++) loop(c42, E, 160 + R() * 330, 2 + R() * 5, 16 + R() * 40, 3 + R() * 4, 36 + R() * 20, R() * 6.283, i % 2 ? 1 : -1, i < 12 ? 0 : 1);
    for (let i = 0; i < 18 * f; i++) loop(cPs, U, 140 + R() * 260, 2 + R() * 7, 18 + R() * 50, 3 + R() * 6, 36 + R() * 20, R() * 6.283, i % 2 ? 1 : -1, i < 10 ? 0 : 1);
    for (let i = 0; i < 8 * f; i++) loop(mg(gct, 0, -73), E, 40 + R() * 70, 4 + R() * 6, 18 + R() * 22, 3 + R() * 4, 30 + R() * 14, R() * 6.283, i % 2 ? 1 : -1, 0);   // low over Pershing Square
    // lift any chariot whose circuit would touch a roof
    fl.forEach(q => { let need = 0; for (let i = 0; i < 64; i++) { const t = i / 64 * q.period; q.pos(t, v); const h = top(v.x, v.z, 3); if (h && v.y < h + 6) need = Math.max(need, (h + 6 - v.y) / (q.w ? Math.max(.25, q.w(t)) : 1)); } q.lift = need; });
    swarm(S, fl);
    // Foot soldiers at real size: on the viaduct around the Avengers, climbing the terminal's front, squads on the streets
    const tr = [], mid = [], far = [], face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), hero = o.hero || [...mg(gct, 0, -50)], hx = hero[0], hz = hero.length > 2 ? hero[2] : hero[1], poses = ['aim', 'aim', 'crouch', 'run'];
    const put = (e, u, y, lst = tr) => { const q = mg(gct, e, u), d = Math.hypot(q[0] - hx, q[1] - hz); if (d < 9 && y > 8) return; lst.push([q[0], y, q[1], face(q[0], q[1], hx, hz) + (R() - .5) * .5, poses[Math.floor(R() * 4)]]); };
    const nv = heist ? 10 : 24;
    // o.gc is the terminal as the city has it (districts/gct.js), in metres uptown of its middle: { front: the plane of its
    // 42nd Street facade, cols: the face of its columns, edge: the parapet of the roadway before it, bridge: { x0, x1, flat } the
    // viaduct from Pershing Square }. Without it, the measures of the old stand-in model.
    const gc = o.gc, hu = (hx - gct[0]) * U[0] + (hz - gct[1]) * U[1];
    const onDeck = gc ? (e, u) => (u < gc.cols - .6 && u > gc.edge + .5) || (e > gc.bridge.x0 + 1 && e < gc.bridge.x1 - 1 && u <= gc.edge + .5 && u > -gc.bridge.flat) : (e, u) => u <= -37.5 && u >= -62;
    for (let i = 0; i < nv * 1.5; i++) { const a = R() * 6.283, r = 9.5 + R() * 13, e = Math.cos(a) * r * 1.4, u = hu + Math.sin(a) * r * .7; if (!onDeck(e, u)) continue; put(e, u, 9.47); }   // closing in on the Avengers (clear of the camera's circle)
    for (let i = 0; i < nv; i++) { const e = (R() < .5 ? -1 : 1) * (10 + R() * 50); put(e, gc ? gc.cols - .8 - R() * (gc.cols - gc.edge - 1.6) : -34.5 - R() * 11, 9.42, Math.abs(e) < 28 ? tr : mid); }   // cross deck
    for (let i = 0; i < nv * .7; i++) { const u = (gc ? gc.edge - 3 : -64) - R() * 50; if (gc) put((gc.bridge.x0 + gc.bridge.x1) / 2 + (R() - .5) * (gc.bridge.x1 - gc.bridge.x0 - 3), u, 9.47, mid); else put((R() - .5) * 13, u, 5.2 - (-u - 90) * .149, mid); }     // ramp
    for (let i = 0; i < (heist ? 8 : 22); i++) {                                                                    // facade climbers
      const hi = R() < .4, lx = gc ? (hi ? (R() - .5) * 64 : [-30.2, -10.6, 10.6, 30.2][Math.floor(R() * 4)] + (R() < .5 ? -1.9 : 1.9)) : hi ? (R() - .5) * 90 : [-41, -13, 13, 41][Math.floor(R() * 4)] + (R() - .5) * 6, q = mg(gct, lx, gc ? (hi ? gc.front : gc.cols) - .3 : -38.35);
      mid.push([q[0], gc ? (hi ? 33.4 + R() * 2 : 12 + R() * 15) : hi ? 36 + R() * 6 : 11 + R() * 24, q[1], K.GRID + PI + (R() - .5) * .3, 'climb']);
    }
    (o.spots || []).forEach(([x, z], i) => { if (heist && i % 3) return; const n = 2 + Math.floor(R() * 3), a0 = R() * 6.283, d = Math.hypot(x - hx, z - hz); for (let j = 0; j < n; j++) { const a = a0 + j * 2.2, px = x + Math.cos(a) * 1.3, pz = z + Math.sin(a) * 1.3; (d < 110 ? mid : far).push([px, 0, pz, face(px, pz, hx, hz) + (R() - .5) * 1.2, poses[Math.floor(R() * 4)]]); } });
    troops(S, tr); troops(S, mid, { lod: 1 }); troops(S, far, { lod: 2, shadow: false });
    return { lev: levs[0], levs, paths: { park, st42 } };
  }

  return { soldier, troops, chariot, skiff, swarm, leviathan, invasion, soldierKit, chariotKit, skiffKit, POSES, levR, LEV, COL };
})();
