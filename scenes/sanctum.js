// 616 NYC • Doctor Strange (2016). Kaecilius and his zealots come for the New York Sanctum on a grey
// autumn day. Strange, newly chosen by the Cloak, holds the stoop of 177A Bleecker Street with a
// shield of orange sparks, and Kaecilius drags the fight into the Mirror Dimension: the Village folds
// up and over the street into a turning hexagonal tunnel of streets, roofs and water tanks.
(() => {
  'use strict';
  const { T, std } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2;

  P.sanctum16 = { ...P.grey, sky: { ...P.grey.sky, top: '#7d8790', mid: '#bcc2c5', bot: '#8a8f92', fog: '#b4b9bc', near: 300, far: 2300 },
    li: { ...P.grey.li, sun: 1.45, hemi: 1.4, dir: [.25, .85, .35] }, lit: .22, exp: 1.02 };

  // recolour a shared figure by material colour
  function recolor(root, map) {
    root.traverse(o => {
      if (!o.isMesh || !o.material?.color) return;
      const to = map[o.material.color.getHexString()];
      if (to) { const m = o.material.clone(); m.color.set(to); o.material = m; }
    });
  }
  // the highest skin-coloured part of a figure: its head
  function headOf(root, skin = 'bd805f') {
    root.updateMatrixWorld(true); let best = null, by = -1e9; const v = new T.Vector3();
    const y0 = root.position.y;
    root.traverse(o => { if (o.isMesh && o.material?.color?.getHexString() === skin) { o.getWorldPosition(v); if (v.y - y0 < 1.3) return;
      if (o.geometry.type !== 'SphereGeometry') return; o.geometry.computeBoundingSphere(); const r = Math.max(o.scale.x, o.scale.y, o.scale.z); if (r > by) { by = r; best = o; } } });
    return best;
  }
  function hand(root, i) { let h = null; root.traverse(o => { if (o.name === (i ? 'hand-positive-x' : 'hand-negative-x')) h = o; }); return h; }
  // the zealots' weapons: long clear shards, faintly lit from inside
  const shardMat = () => new T.MeshPhysicalMaterial({ color: '#d9ecff', roughness: .05, metalness: 0, transparent: true, opacity: .42, depthWrite: false, emissive: '#7fb6ff', emissiveIntensity: .25 });   // no transmission: it makes three draw the whole scene a second time
  function shard(parent, len) {
    const g = new T.Mesh(new T.OctahedronGeometry(1, 0), shardMat()); g.scale.set(.025, len / 2, .06); g.position.y = -len / 2 + .05; g.rotation.x = .2;
    const p = new T.Group(); p.add(g); p.rotation.set(half, 0, 0); parent.add(p); return p;
  }
  function robed(S, x, z, o) {
    const f = CH.figure(S, 'wong', x, z, { ry: o.ry, y: o.y || 0, pose: o.pose, phase: o.phase || 0 });
    recolor(f, o.map);
    const h = headOf(f);
    if (h && o.hair) { // dark hair swept back into a tail, built in the head's own frame
      const hair = std(o.hair, .6), bs = h.geometry.boundingSphere, r = bs.radius, c = bs.center;
      const cap = new T.Mesh(new T.SphereGeometry(r * 1.07, 14, 10, 0, PI * 2, 0, PI * .55), hair);
      cap.position.set(c.x, c.y + r * .06, c.z - r * .1); cap.rotation.x = -.45; h.add(cap);
      const tail = new T.Mesh(new T.CylinderGeometry(r * .16, r * .08, r * 1.5, 6), hair); tail.position.set(c.x, c.y - r * .55, c.z - r * 1.0); tail.rotation.x = .25; h.add(tail);
      if (o.eyes) for (const sx of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(r * .2, 8, 6), std('#3a1f3c', .4, 0, { emissive: '#2a0f30', emissiveIntensity: .6 })); e.scale.set(1.3, .9, .4); e.position.set(c.x + sx * r * .36, c.y + r * .1, c.z + r * .88); h.add(e); }
    }
    for (const i of o.blades || []) { const hd = hand(f, i); if (hd) shard(hd, i ? 1.05 : .8); }
    return f;
  }

  SC.sanctum.data = 'sanctum';
  SC.sanctum.build = async function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, su = (Sx.su0 + Sx.su1) / 2, SAN = SANCTUM.SAN;
    S.streetCut = [[...st(su, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6]];
    await SC._h.baseA(S, D, 'sanctum16', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 220, at: [Sx.x, 0, Sx.z] });
    await SC._h.pause();
    // Bleecker Street is the city's own (districts/greenwich.js); the Sanctum comes from the MCU registry, doors open.
    await SC._h.pause();
    const GV = K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'] });
    await SC._h.pause();
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .45, open: true, windowGlow: .06 }) || {}).windowDisc;

    await SC._h.pause();
    // --- the Mirror Dimension: a strip of the Village either side of Bleecker, copied five times round
    // an axis high over the street, so the city closes overhead into a hexagonal tunnel. Each copy is
    // cut along the street into blocks that turn a little out of step, like gears.
    const HC = 118, HW = HC * Math.tan(PI / 6) * 1.04, axisY = HC;
    const chunks = [];
    const cuts = [-420, -170, -40, 80, 230, 480];
    for (let c = 0; c < cuts.length - 1; c++) {
      const { group } = await K.steps(K.realCityParts(S, D, { seed: 7 + c, lit: .3, detail: false, filter: (x, z, h) => { const [u, v] = Sx.uv(x, z); return h < 62 && Math.abs(v - Sx.frontN + 9) < HW && u >= cuts[c] && u < cuts[c + 1]; } }));
      group.parent.remove(group);
      // the district's street wall for the same stretch, so the folded copies carry Bleecker's own fronts
      if (GV && GV.anchors.streetWall) { const wall = GV.anchors.streetWall((x, z) => { const p = GV.at([x, 0, z]), [u, v] = Sx.uv(p[0], p[2]); return Math.abs(v - Sx.frontN + 9) < HW && u >= cuts[c] && u < cuts[c + 1]; }); wall.position.copy(GV.group.position); wall.scale.copy(GV.group.scale); group.add(wall); }
      chunks.push(group);
    }
    await SC._h.pause();
    // pivot frame: origin on the axis over the middle of the street, x along Bleecker
    const mid = st(su, 0, Sx.frontN - 9), ry = Math.atan2(-Sx.t[1], Sx.t[0]);
    const fold = new T.Group(); fold.name = 'Mirror Dimension'; S.add(fold);
    await SC._h.pause();
    // the folded ground: pavement with Bleecker and its cross streets painted through it
    const groundGeo = L => { const g = new T.BoxGeometry(L, .6, HW * 2 + 6); return g; };
    const gmats = new Map();
    const groundMat = (u0, L) => {
      const key = u0; if (gmats.has(key)) return gmats.get(key);
      const W = 1024, H = 256, sx = W / L, sz = H / (HW * 2 + 6), c = K.cv(W, H, g => {
        g.fillStyle = '#8d8b86'; g.fillRect(0, 0, W, H);
        const road = (v0, v1) => { g.fillStyle = '#47494b'; g.fillRect(0, (HW + 3 - v1) * sz, W, (v1 - v0) * sz); };
        road(-9, 9); g.fillStyle = '#d8c25a'; g.fillRect(0, (HW + 3) * sz - 1, W, 2);
        for (const [a, b] of [[-8.4, 6.7], [67.4, 83], [143.7, 158.8], [205, 219], [-95, -82], [-180, -166], [290, 304], [370, 384]]) {
          if (b < u0 || a > u0 + L) continue; g.fillStyle = '#47494b'; g.fillRect((a - u0) * sx, 0, (b - a) * sx, H);
          g.fillStyle = '#e6e2d6'; for (let i = 0; i < 8; i++) g.fillRect((a - u0 - 3 + i * .1) * sx, (HW - 6) * sz + i * 4, 2, 3);
        }
        g.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 0; x < W; x += 22) g.fillRect(x, (HW + 3) * sz - 9, 10, 2);
      });
      const m = std('#ffffff', .95, 0, { map: K.tex(c) }); gmats.set(key, m); return m;
    };
    const turning = [];
    for (let k = 1; k < 6; k++) chunks.forEach((g, c) => {
      const piv = new T.Group(); piv.position.set(mid[0], axisY, mid[2]); piv.rotation.y = ry;
      const spin = new T.Group(); piv.add(spin);
      const inner = new T.Group(); inner.rotation.y = -ry; inner.position.set(-mid[0], -axisY, -mid[2]); spin.add(inner);
      const copy = g.clone(true); copy.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); inner.add(copy);
      const L = cuts[c + 1] - cuts[c], gp = st((cuts[c] + cuts[c + 1]) / 2, 0, Sx.frontN - 9);
      const gm = new T.Mesh(groundGeo(L), groundMat(cuts[c], L)); gm.position.set(gp[0], -.3, gp[2]); gm.rotation.y = ry; inner.add(gm);
      fold.add(piv); turning.push([spin, k * PI / 3, c, k]);
    });
    await SC._h.pause();
    S.up(t => { for (const [spin, a, c, k] of turning) spin.rotation.x = a + Math.sin(t * .12 + c * 1.7 + k) * .09 * (c % 2 ? 1 : -1); });
    await SC._h.pause();
    // a faint geometric shimmer where the planes meet
    const seams = [];
    for (let k = 0; k < 6; k++) { const a = (k + .5) * PI / 3, r = HC / Math.cos(PI / 6); seams.push([-900, Math.sin(a) * r, Math.cos(a) * r, 900, Math.sin(a) * r, Math.cos(a) * r]); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(seams.flat(), 3));
    const seamLines = new T.LineSegments(sg, new T.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false }));
    const sp = new T.Group(); sp.position.set(mid[0], axisY, mid[2]); sp.rotation.y = ry; sp.add(seamLines); S.add(sp);

    await SC._h.pause();
    // --- the fight on the stoop
    const face = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
    if (window.CH) {
      const sP = Sx.at(.2, SAN.base, .55), kP = Sx.at(-4.5, 0, 10.5);
      CH.figure(S, 'strange', sP[0], sP[2], { y: sP[1], ry: face(sP, kP), pose: 'cast' });
      const shP = Sx.at(-.5, SAN.base + 1.3, 1.6);
      K.spell(S, shP[0], shP[1], shP[2], 1.25, { ry: face(sP, kP), col: '#ff9a30', spin: .8 });
      const tan = { '622d31': '#7a6c58', '382226': '#3d362e', 'e2aa48': '#8d7f69', '613b2b': '#4a3f33' };
      robed(S, kP[0], kP[2], { ry: face(kP, sP), pose: 'cast', map: tan, hair: '#1d1714', eyes: true });
      const zl = { '622d31': '#4b4038', '382226': '#2b2622', 'e2aa48': '#6d6252', '613b2b': '#3a3129' };
      for (const [lx, lz, pose, ph] of [[3.4, 6.2, 'fight', 0], [-7.8, 7.6, 'run', 2], [1.8, 9.4, 'fight', 4]]) {
        const p = Sx.at(lx, 0, lz);
        robed(S, p[0], p[2], { ry: face(p, sP), pose, phase: ph, map: zl, hair: '#2a2420', blades: [0, 1] });
      }
      // sparks spilling off the shield
      SANCTUM.sparkRing(S, shP[0], shP[1], shP[2], .08, { size: .05 });
    }

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Mirror Dimension', ...st(su + 60, axisY + 10, Sx.frontN - 9));

    await SC._h.pause();
    // --- camera: down Bleecker into the folded city, then onto the stoop
    const aim = st(su + 18, 34, Sx.frontN - 7);
    S.cam = cam(st(su - 66, 14, Sx.frontN - 9.5), aim, 62); S.swing = .1;
    SANCTUM.loop(S, [
      { p: Sx.at(-8.5, 1.75, 12.2), t: Sx.at(0, 3.2, 0), fov: 50 },                  // behind Kaecilius at the stoop
      { p: st(75, 1.6, Sx.frontN - 9), t: st(205, 125, Sx.frontN - 9), fov: 72 }, // up at the city folded overhead
      { p: Sx.at(3.2, SAN.base + 1.4, 5.2), t: Sx.at(-.5, SAN.base + 1.2, .8), fov: 46 },  // Strange behind his shield
    ]);
  };
})();
