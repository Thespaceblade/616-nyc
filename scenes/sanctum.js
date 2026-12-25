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
    S.camPlanned = true; S.season = 'fall';
    const Sx = SANCTUM.site(D), st = Sx.st; S.frameAt = Sx.at; S.maxPolar = Math.PI * .72;
    const su = (Sx.su0 + Sx.su1) / 2, SAN = SANCTUM.SAN;
    S.streetCut = [[...st(su, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6]];
    await SC._h.baseA(S, D, 'sanctum16', { filter: (x, z) => Sx.keepStreet(x, z), shadow: K.still ? 130 : 220, at: [Sx.x, 0, Sx.z] });
    await SC._h.pause();
    // Bleecker Street is the city's own (districts/greenwich.js); the Sanctum comes from the MCU registry, doors open.
    await SC._h.pause();
    const GV = K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd', 'parked'], season: 'autumn' });
    await SC._h.pause();
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .45, open: true, windowGlow: .06 }) || {}).windowDisc;

    await SC._h.pause();
    // --- the Mirror Dimension: a strip of the Village either side of Bleecker, copied five times round
    // an axis high over the street, so the city closes overhead into a hexagonal tunnel. Each copy is
    // cut along the street into blocks that turn a little out of step, like gears.
    const HC = 118, HW = HC * Math.tan(PI / 6) * 1.04, axisY = HC;
    const chunks = [], ry0 = Math.atan2(-Sx.t[1], Sx.t[0]);
    // (the still looks east along Bleecker: the folded stretch behind the camera is left out)
    const cuts = K.still ? [-150, -40, 80, 230, 480] : [-420, -170, -40, 80, 230, 480];
    for (let c = 0; c < cuts.length - 1; c++) {
      const { group } = await K.steps(K.realCityParts(S, D, { seed: 7 + c, lit: .3, detail: false, filter: (x, z, h) => { const [u, v] = Sx.uv(x, z); return h < 62 && Math.abs(v - Sx.frontN + 9) < HW && u >= cuts[c] && u < cuts[c + 1]; } }));
      group.parent.remove(group);
      // the district's street wall for the same stretch, so the folded copies carry Bleecker's own fronts
      if (GV && GV.anchors.streetWall) { const wall = GV.anchors.streetWall((x, z) => { const p = GV.at([x, 0, z]), [u, v] = Sx.uv(p[0], p[2]); return Math.abs(v - Sx.frontN + 9) < HW && u >= cuts[c] && u < cuts[c + 1]; }); wall.position.copy(GV.group.position); wall.scale.copy(GV.group.scale); group.add(wall); }
      // the roofs face the street once the city is folded over it: water tanks, bulkheads and plant on them
      if (window.STK) {
        const k = STK.kit(S, { seed: 40 + c }), R = k.R;
        for (const l of Sx.lots) {
          const u = (l.u0 + l.u1) / 2, v = (l.v0 + l.v1) / 2, w = l.u1 - l.u0, d = l.v1 - l.v0;
          if (!(l.h > 7 && l.h < 62 && Math.abs(v - Sx.frontN + 9) < HW - 4 && u >= cuts[c] && u < cuts[c + 1]) || w < 7 || d < 7 || Math.abs(u - su) < 16) continue;
          const at = (a, b) => { for (let i = 0; i < 6; i++) { const q = Sx.xz(u + (a - .5) * (w - 5), v + (b - .5) * (d - 5)); if (SANCTUM.pip(q[0], q[1], l.ring)) return q; a = R(); b = R(); } return [l.x, l.z]; };
          if (R() < .34) { const q = at(R(), R()); k.watertank(q[0], l.h, q[1], .8 + R() * .35, 1); }
          const q = at(R(), R()); k.box('matte', k.pick(['#7a6a5c', '#8a8780', '#6d5348', '#9a958c']), q[0], l.h, q[1], 2.6 + R() * 2, 2.4 + R(), 2.6 + R() * 2, ry0 + (R() < .5 ? 0 : Math.PI / 2));
          for (let i = 0, n = 1 + Math.floor(R() * 2); i < n; i++) { const a = at(R(), R()); k.ac(a[0], l.h, a[1], ry0, .9 + R() * .5, 1); }
          if (R() < .5) { const a = at(R(), R()); k.box('glass', '#9fb4c2', a[0], l.h, a[1], 2.2, .35, 3.2, ry0, 0, 0, [.5, 1]); }
        }
        k.finish('roofs', group);
      }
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

    await SC._h.pause();
    // --- the still: Bleecker Street on a grey autumn afternoon, dressed where the hero camera stands.
    // Local frame: x along the street (0 = the Sanctum's door), z out from its front wall; the far building line is at 18.
    if (window.STK) {
      const k = STK.kit(S, { seed: 177 }), R = k.R, rnd = k.rnd, o = Sx.at(0, 0, 0), ryS = Math.atan2(Sx.t[0], Sx.t[1]) - PI / 2;
      const cN = Sx.frontN - Sx.curbN, cS = Sx.frontN - Sx.curbS, SW = .19;   // the two curbs, the sidewalk's height
      k.push(o[0], 0, o[2], Math.atan2(Sx.at(1, 0, 0)[0] - o[0], Sx.at(1, 0, 0)[2] - o[2]) - PI / 2);
      S.stillFrame = { cN, cS };
      // fallen leaves: drifts along both curbs, thinner across the road and the sidewalks
      for (let x = -46; x < 60; x += 4) { k.leaves(x + rnd(-1, 1), cN + .35, 1.5, 34); k.leaves(x + rnd(-1, 1), cS - .35, 1.5, 34); }
      k.leaves(0, 9, 26, 520); k.leaves(-14, 15.6, 6, 220, undefined, SW + .03); k.leaves(4, 2.6, 7, 160, undefined, SW + .03);
      // the road: patched asphalt, covers, a wet gutter, and the surface cracked outward from where Kaecilius stands
      k.manhole(-11.5, 8.2, 1); k.manhole(13, 10.4); k.manhole(31, 7.6, 1); k.grate(-6.2, cN + .45, 0); k.grate(9.5, cS - .45, 0);
      for (const [x, z, w, d] of [[-19, 7, 5, 2.2], [6, 11.5, 3.4, 1.8], [22, 6.6, 6, 2.4], [-3, 6.4, 2.2, 3]]) k.slab('#3a3c3f', x, z, w, d, rnd(-.1, .1), .024);
      for (const [x, z, w, d] of [[-9, cS - 1.1, 2.6, .8], [3.5, cN + 1, 3.2, .9], [-17, cN + 1.2, 2.2, .7], [16, cS - 1, 3, .8], [-12.5, 11.6, 1.6, .6]]) k.puddle(x, z, w, d);
      for (let i = 0; i < 9; i++) k.crack(-4.5 + Math.sin(i * .7) * .3, 10.5 + Math.cos(i * .7) * .3, 2.5 + rnd(3.5), i * .7 + rnd(-.2, .2));
      k.shards(-4.5, 10.5, 3.2, 160); k.shards(2.5, 7.5, 2.6, 90); k.rubble(-4.5, 10.5, 1.5, 26, ['#4a4c4f', '#3d3f42', '#57595c'], { heap: .1, dust: false });
      // parked along both curbs, clear of the sight line from the far sidewalk to the stoop
      const cars = [[-25, cN + 1.05, 'sedan', '#2d3f5e'], [-19.6, cN + 1.05, 'suv', '#1d1f23'], [9.6, cN + 1.05, 'sedan', '#7a1a1c'], [15, cN + 1.1, 'van', '#e4e2da'], [21.4, cN + 1.05, 'taxi'], [27, cN + 1.05, 'sedan', '#c9ccd1'], [33, cN + 1.05, 'suv', '#3d4246'], [39.5, cN + 1.05, 'sedan', '#22344f'],
        [-26, cS - 1.05, 'sedan', '#c9ccd1'], [-1.6, cS - 1.05, 'taxi'], [4.2, cS - 1.05, 'sedan', '#2f4a3a'], [10.2, cS - 1.1, 'suv', '#6b0f14'], [17, cS - 1.05, 'sedan', '#1d1f23'], [23, cS - 1.1, 'truck', '#b8442c'], [31, cS - 1.05, 'sedan', '#e8e6e0'], [37, cS - 1.05, 'sedan', '#7a8087'], [44, cS - 1.05, 'taxi']];
      for (const [x, z, type, col] of cars) k.car(x, z, (z < 9 ? PI / 2 : -PI / 2) + rnd(-.03, .03), { type, col, lit: 0 });
      // the far sidewalk, round the camera: a cafe's tables, a bike rack, news boxes, a bin and the day's rubbish
      k.push(0, SW, 0);
      k.cafe(-9.2, 16.9, .2); k.cafe(-6.6, 17, 1.2, 1); k.cafe(-4.2, 16.9, -.4); k.sandwich(-11.2, 15.4, .5); k.planter(-12.2, 17.3, .9); k.planter(-2.6, 17.3, .9, '#6f6a62', '#8a5a2a');
      k.awning('#7a2a26', -6.8, 3.4, 18, 8.6, 1.5, PI, '#e6dfcf'); k.awning('#22443a', 6, 3.3, 18, 5.4, 1.3, PI); k.awning('#2a3350', 15.5, 3.3, 18, 6, 1.3, PI);
      k.bikeRack(1.5, 14.6, PI / 2, 3); k.bike(1.1, 14.6, .1, '#8a2f1c'); k.bike(2.7, 14.7, -.1, '#2f5d8a', -.1); k.bike(-14.8, 17.5, 1.5, '#3a3d40', .3);
      k.newsbox(5.2, cS + .5, PI, '#b3261e'); k.newsbox(5.75, cS + .5, PI, '#2a5a9a'); k.newsbox(6.3, cS + .5, PI, '#d6b21e'); k.bin(8.2, cS + .6); k.hydrant(-13.6, cS + .5); k.meter(-3.2, cS + .35); k.meter(12.5, cS + .35); k.meter(19, cS + .35);
      k.bags(11.4, cS + .7, 5); k.bags(-21, 17.4, 4); k.signpost(-17.5, cS + .4, PI / 2); k.signpost(14, cS + .4, PI / 2, '#b3261e'); k.crate(-13, 17.5, .2, .45); k.crate(-13.1, 17.5, .5, .4, '#7a5c3a', .45);
      k.scaffold(27, 17.9, PI, 13, 3.3, 2.1); k.papers(-8, 15.6, 3, 9); k.papers(3, 15, 4, 8);
      // the Sanctum's side: bins and bags at the areaway rails, a hydrant, bikes on the signposts
      k.hydrant(6.9, cN - .5); k.bin(-8.4, cN - .6); k.bags(8.6, 1.1, 4); k.bags(-13, 1, 3); k.signpost(-10.5, cN - .4, -PI / 2); k.signpost(11.8, cN - .4, -PI / 2, '#b3261e'); k.bike(-10.9, cN - .7, 1.4, '#2f4a3a', .25); k.meter(15, cN - .35); k.meter(21, cN - .35); k.meter(-22, cN - .35);
      k.newsbox(-15.2, cN - .5, 0, '#2f6a3a'); k.planter(12.6, 1.2, .8, '#5f5a52', '#a8522a'); k.planter(-11.6, 1.2, .8, '#5f5a52', '#b8742e'); k.papers(-6, 2.5, 3, 6); k.sandwich(17.6, 2, -.4, '#3a2420');
      k.pop();
      // ordinary New Yorkers, a few steps from a fight they cannot see
      const walk = [[-8.8, 17.45, 1.7, 'gesture', 'casual'], [-9.6, 16.5, -1.4, 'stand', 'mj'], [-3.7, 16.3, 1.9, 'hold', 'tailored'], [9.5, 15.4, -1.5, 'hold', 'student'], [12.8, 16.1, 1.6, 'stand', 'crew'], [20.5, 15.2, -1.6, 'stand', ''], [-20.5, 2.6, 1.5, 'hold', 'casual'], [14.5, 2.4, -1.6, 'stand', 'tailored'], [24, 2.9, 1.5, 'gesture', 'mj'], [30, 15.8, 1.6, 'stand', 'casual'], [36, 2.6, -1.5, 'hold', 'student']];
      const wl = p => Sx.at(p[0], 0, p[1]), base = ryS;
      for (const [x, z, r, pose, outfit] of walk) { const q = wl([x, z]); k.person(q[0], q[2], base + r, { y: SW, pose, outfit, lod: Math.hypot(x + 13.5, z - 12.4) > 16 ? 1 : 0 }); }
      // grey air down the street, and under the folded city
      k.pop();
      for (let i = 0; i < 16; i++) { const q = Sx.at(60 + i * 22 + rnd(-8, 8), 6 + rnd(30), 9 + rnd(-14, 14)); k.smoke([[q[0], q[1], q[2], 30 + rnd(30), .78, .1]]); }
      k.finish('Bleecker Street, still');
    }

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Mirror Dimension', ...st(su + 60, axisY + 10, Sx.frontN - 9));

    await SC._h.pause();
    // --- camera: down Bleecker into the folded city, then onto the stoop
    const aim = st(su + 18, 34, Sx.frontN - 7);
    S.cam = cam(st(su - 66, 14, Sx.frontN - 9.5), aim, 62); S.swing = .1;
    // The still: from the far sidewalk, low, looking up past Kaecilius and his zealots at Strange on the stoop, the
    // Sanctum's whole front and the Village folded over the street. (The loop below is the animated version's.)
    if (window.STK) STK.hold(S);
    if (K.still) { S.cam = cam(Sx.at(-16, 1.7, 13.2), Sx.at(.5, 8, 1), 70); S.orbit = { az: [-.55, .12], dist: [.3, 1.12], polar: [.75, PI * .66] }; S.still = 7.5; return; }
    SANCTUM.loop(S, [
      { p: Sx.at(-8.5, 1.75, 12.2), t: Sx.at(0, 3.2, 0), fov: 50 },                  // behind Kaecilius at the stoop
      { p: st(75, 1.6, Sx.frontN - 9), t: st(205, 125, Sx.frontN - 9), fov: 72 }, // up at the city folded overhead
      { p: Sx.at(3.2, SAN.base + 1.4, 5.2), t: Sx.at(-.5, SAN.base + 1.2, .8), fov: 46 },  // Strange behind his shield
    ]);
  };
})();
