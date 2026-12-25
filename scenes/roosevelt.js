// 616 NYC | Roosevelt Island, 2028. Spider-Man: Brand New Day, the Mindwave.
// Metres. World: x east, z south. The campus works in a local frame turned to the Manhattan grid
// (the island runs with it): local +x toward Queens, local -z up the island toward the lighthouse.
//
// Sourced: the Department of Damage Control holds Jean Grey in a facility on Roosevelt Island; the
// establishing shot puts the DODC campus where the derelict Coler hospital stands at the north end
// (MCU Location Scout). Its prison interiors are a Victorian jail (HM Prison Dorchester), its lab a
// set with Jean in a perspex cell and the "V-Max" label on the cell's air vent (Looper, JustWatch).
// Jean's outburst freezes everyone within about two miles except Peter; the people shake while the
// world holds still, with a chromatic fringe accented pink and purple, and the water round the island
// ripples with it (ILM, Art of VFX). Peter takes off his inhibitor and webs up the Hand, who serve as
// DODC security, while Jean drags Metzger toward her.
// Inferred: time of day (dusk), the campus layout and its modern blocks, the Hand's dress, Metzger's
// suit, the exact Queensboro and tram positions (from coordinates, about 30 m), where Peter and the Hand fight.
(() => {
  'use strict';
  const { T, std, emis, rng, cv, tex, C } = K;
  const { base, cam, P, pip } = SC._h;
  const PI = Math.PI, TAU = PI * 2;
  const V = (...p) => new T.Vector3(...p);
  const white = '#ffffff';
  const q = new URLSearchParams(location.search);

  // Late on a clear summer evening: the sun has just gone down behind Manhattan (WNW).
  P.bndDusk = { tod: 'dusk', weather: 'clear',
    sky: { top: '#13214a', mid: '#d4876a', bot: '#2c2a3a', sun: [-.86, .03, -.5], sunCol: '#ff9a60', fog: '#5f5d73', near: 1100, far: 8000 },
    li: { sky: '#8f8fb4', ground: '#2a2630', hemi: .62, sunCol: '#ff9f6e', sun: 1.05, dir: [-.86, .16, -.46] }, lit: 1.6, exp: 1.02,
  };

  // ------------------------------------------------------------------ workshop
  // One instanced draw per geometry and finish; colour per instance. Sizes in metres.
  function workshop(S, origin, shadow = true) {
    let M = origin.clone();
    const groups = new Map();
    const geo = {
      cube: new T.BoxGeometry(), drum: new T.CylinderGeometry(1, 1, 1, 14), oct: new T.CylinderGeometry(1, 1, 1, 8),
      ball: new T.SphereGeometry(1, 12, 9), cone: new T.CylinderGeometry(0, 1, 1, 8), pyr: new T.CylinderGeometry(0, 1, 1, 4),
      // Triangular prism: base 1 wide on y=0, apex at y=1, running z -0.5..0.5.
      prism: (() => { const s = new T.Shape([new T.Vector2(-.5, 0), new T.Vector2(.5, 0), new T.Vector2(0, 1)]); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })(),
    };
    const mat = {
      matte: std(white, .86), metal: std(white, .38, .62), glass: std(white, .1, .4, { envMapIntensity: 1.2 }),
      lit: new T.MeshBasicMaterial({ color: white }), cloth: std(white, .95),
      clear: new T.MeshStandardMaterial({ color: white, roughness: .05, metalness: .1, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }),
    };
    const mx = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn) { const prev = M; M = M.clone().multiply(mx(x, y, z, 1, 1, 1, 0, ry)); fn(); M = prev; }
    function put(g, m, col, tr) {
      const k = g.uuid + m.uuid;
      if (!groups.has(k)) groups.set(k, { g, m, list: [] });
      groups.get(k).list.push([M.clone().multiply(tr), C(col)]);
    }
    const box = (col, x, y, z, w, h, d, m = mat.matte, ry = 0, rx = 0, rz = 0) => put(geo.cube, m, col, mx(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (col, x, y, z, r, h, m = mat.matte, g = geo.drum, rx = 0, rz = 0) => put(g, m, col, mx(x, y, z, r, h, r, rx, 0, rz));
    const oval = (col, x, y, z, w, h, d, m = mat.matte) => put(geo.ball, m, col, mx(x, y, z, w, h, d));
    function rod(col, a, b, r, m = mat.matte, g = geo.drum) {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return;
      const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
      put(g, m, col, new T.Matrix4().compose(A.clone().lerp(B, .5), q, V(r, L, r)));
    }
    // A pitched roof between two eaves: ridge along local z.
    const gable = (col, x, y, z, w, h, d, m = mat.matte, ry = 0) => put(geo.prism, m, col, mx(x, y, z, w, h, d, 0, ry));
    function finish(parent = S.scene) {
      for (const { g, m, list } of groups.values()) {
        const mesh = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, c], i) => { mesh.setMatrixAt(i, a); mesh.setColorAt(i, c); });
        mesh.castShadow = shadow && m !== mat.lit && m !== mat.clear; mesh.receiveShadow = shadow && m !== mat.lit;
        mesh.frustumCulled = false;
        if (parent === S.scene) S.add(mesh); else parent.add(mesh);
      }
      groups.clear();
    }
    return { at, box, cyl, oval, rod, gable, put, geo, mat, finish, matrix: () => M };
  }

  // Tiling masonry / slate / paving maps, sized per box so courses keep their real size.
  const maps = {};
  function surface(kind) {
    if (maps[kind]) return maps[kind];
    const R = rng(kind.length * 977);
    const map = tex(cv(512, 512, g => {
      const fill = (c) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512); };
      if (kind === 'brick') {
        fill('#cdbba6');
        for (let i = 0; i < 32; i++) for (let j = -1; j < 8; j++) {
          const x = (j + .5 * (i % 2)) * 64, y = i * 16, l = 55 + R() * 30;
          g.fillStyle = `hsl(${10 + R() * 14},${30 + R() * 14}%,${l * .55}%)`; g.fillRect(x + 1, y + 1, 61, 13);
        }
      } else if (kind === 'ashlar') {
        fill('#a39a8b');
        for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) {
          const x = (j + .5 * (i % 2)) * 128, y = i * 64, l = 70 + R() * 12;
          g.fillStyle = `hsl(${38 + R() * 8},${10 + R() * 6}%,${l}%)`; g.fillRect(x + 3, y + 3, 122, 58);
        }
      } else if (kind === 'gneiss') {
        fill('#5a554f');
        for (let i = 0; i < 14; i++) for (let j = -1; j < 7; j++) {
          const x = (j + R() * .4) * 80, y = i * 37, l = 34 + R() * 22;
          g.fillStyle = `hsl(${25 + R() * 20},${6 + R() * 6}%,${l}%)`; g.fillRect(x + 3, y + 3, 72 + R() * 10, 31);
        }
      } else if (kind === 'slate') {
        fill('#2e3236');
        for (let i = 0; i < 32; i++) for (let j = -1; j < 16; j++) {
          const x = (j + .5 * (i % 2)) * 32, y = i * 16, l = 20 + R() * 10;
          g.fillStyle = `hsl(210,${6 + R() * 6}%,${l}%)`; g.fillRect(x + 1, y + 1, 30, 14);
        }
      } else if (kind === 'flags') {
        fill('#77736b');
        for (let i = 0; i < 8; i++) for (let j = -1; j < 8; j++) {
          const x = (j + .5 * (i % 2)) * 64, y = i * 64, l = 50 + R() * 16;
          g.fillStyle = `hsl(35,${5 + R() * 5}%,${l}%)`; g.fillRect(x + 2, y + 2, 60, 60);
        }
      } else if (kind === 'concrete') {
        fill('#b9b6ae');
        for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(60,60,60,.35)'; g.fillRect(0, i * 128, 512, 2); g.fillRect(i * 128, 0, 2, 512); }
      }
      for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(20,12,6,.07)' : 'rgba(255,250,235,.07)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); }
    }));
    const size = { brick: [2.6, 2.4], ashlar: [3.2, 3.2], gneiss: [4, 3.4], slate: [2.6, 2.6], flags: [4, 4], concrete: [6, 6] }[kind];
    return (maps[kind] = { map, size });
  }
  // A textured box (not instanced): UVs scale with the faces so courses stay true.
  const boxGeo = new Map();
  function tiled(parent, kind, col, x, y, z, w, h, d, ry = 0, rough = .9) {
    const s = surface(kind), key = [w, h, d, kind].join('/');
    if (!boxGeo.has(key)) {
      const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
      for (let j = 0; j < 24; j++) { const f = j >> 2, side = f < 2, top = f === 2 || f === 3; uv.setXY(j, uv.getX(j) * (side ? d : w) / s.size[0], uv.getY(j) * (top ? d : h) / s.size[1]); }
      boxGeo.set(key, g);
    }
    const mkey = kind + col + rough;
    const m = maps[mkey] || (maps[mkey] = std(col, rough, 0, { map: s.map, bumpMap: s.map, bumpScale: .02 }));
    const o = new T.Mesh(boxGeo.get(key), m); o.position.set(x, y + h / 2, z); o.rotation.y = ry;
    o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  }

  // ------------------------------------------------------------------ the campus
  // Local metres. WING: the Victorian cell block, sectioned on its west side (toward the camera) so the
  // galleries show. LAB: the modern annex holding the perspex cell. Walls and gate after Dorchester.
  const WING = { x0: -8.5, x1: 8.5, z0: -160, z1: -75, eave: 14.6, ridge: 20 };
  const LAB = { x0: -30, x1: 30, z0: -75, z1: -40, h: 10 };
  const CELL = [0, .02, -57.5];            // Jean's perspex cell, centre of the lab floor
  const TIER = [0, 3.6, 7.2, 10.8];
  const brickC = '#9b5a43', stoneC = '#d8cfbd', slateC = '#5d646b', ironC = '#3a4140', doorC = '#5d6b62';
  function campus(S, site, A) {
    const { box, cyl, rod, gable, mat } = A;
    const tb = (...a) => tiled(site, ...a);
    // Yard: asphalt inside the walls, a concrete apron round the buildings.
    tb('concrete', '#8c8a86', 10, 0, -97.5, 130, .12, 155, 0, .95);
    tb('concrete', '#a9a6a0', 12, .12, -10, 150, .06, 50, 0, .9);
    // Perimeter wall with stone coping and a modern razor-wire crown, broken at the gate.
    const wallRun = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      const o = tb('brick', brickC, (x0 + x1) / 2, 0, (z0 + z1) / 2, .8, 6, L, ry);
      box(stoneC, (x0 + x1) / 2, 6.1, (z0 + z1) / 2, 1.05, .22, L, mat.matte, ry);
      for (let u = 1; u < L; u += 1.1) { const t = u / L; A.put(A.geo.ball, mat.metal, '#9aa0a3', new T.Matrix4().compose(V(x0 + (x1 - x0) * t, 6.75, z0 + (z1 - z0) * t), new T.Quaternion(), V(.42, .42, .42))); }
      for (let u = 0; u <= L; u += 3) { const t = u / L; rod(ironC, [x0 + (x1 - x0) * t, 6.2, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, 7.3, z0 + (z1 - z0) * t], .04, mat.metal); }
      return o;
    };
    wallRun(-55, -175, 75, -175); wallRun(75, -175, 75, -20); wallRun(75, -20, -55, -20);
    wallRun(-55, -20, -55, -91.5); wallRun(-55, -108.5, -55, -175);
    // Floodlight masts, lit.
    for (const [x, z] of [[-52, -172], [72, -172], [72, -23], [-52, -23], [10, -172], [72, -98]]) {
      rod('#55595c', [x, 0, z], [x, 16, z], .22, mat.metal);
      box('#2c3033', x, 16.2, z, 2.2, .5, .7, mat.metal);
      box('#fff4dc', x, 15.95, z, 2, .08, .5, mat.lit);
    }

    // The gateway: rusticated pale ashlar, a single round arch, on the front of a brick gatehouse.
    tb('ashlar', stoneC, -55.9, 0, -100, 1.6, 10.5, 17, 0, .85);
    box('#1b1a19', -56.75, 3.1, -100, .2, 6.2, 4.4);                     // the opening (shadowed passage)
    cyl('#1b1a19', -56.75, 6.2, -100, 2.2, .2, mat.matte, A.geo.drum, 0, PI / 2);
    for (let i = 0; i < 9; i++) box('#c9bfac', -56.75, .6 + i * 1.12, -100, .12, .08, 17);   // rustication joints
    for (let k = -4; k <= 4; k++) { const a = PI / 2 + k * .3; box('#cfc6b3', -56.8, 6.2 + Math.sin(a) * 2.75, -100 + Math.cos(a) * 2.75, .3, .95, .55, mat.matte, 0, a - PI / 2); }  // voussoirs
    box('#e1d9c8', -56.9, 10.6, -100, .7, .5, 17.6); box('#d5ccba', -56.7, 11.3, -100, .5, 1, 15);
    box('#3c2f24', -56.8, 1.7, -100.9, .14, 3.4, 1.7); box('#3c2f24', -56.8, 1.7, -99.1, .14, 3.4, 1.7);   // the gates, part open
    tb('brick', brickC, -48.5, 0, -100, 12, 8.4, 16);
    gable(slateC, -48.5, 8.4, -100, 12.4, 3.4, 16.4);
    for (const z of [-105, -95]) for (const y of [2.2, 5.6]) { box('#25292b', -42.45, y, z, .1, 1.6, 1.1, mat.glass); }
    // Gate furniture: barrier arm, guard booth, card reader.
    box('#e8e3d8', -63, 0, -104.5, 2.4, 2.6, 2.4, mat.matte); box('#a8c0c9', -61.75, 1.7, -104.5, .06, 1, 1.9, mat.glass);
    rod('#d33a2c', [-62, 1.05, -102.8], [-62, 1.05, -97.2], .06);
    for (let z = -102.4; z < -97.4; z += .8) rod('#f0ece2', [-62, 1.05, z], [-62, 1.05, z + .4], .065);

    // ---- The wing. North gable and east wall intact, west wall and slope cut away.
    const { x0, x1, z0, z1, eave, ridge } = WING, L = z1 - z0, zc = (z0 + z1) / 2, half = (x1 - x0) / 2;
    tb('brick', brickC, x1 - .3, 0, zc, .6, eave, L);                                    // east wall
    tb('brick', brickC, (x0 + x1) / 2, 0, z0 + .3, x1 - x0, eave, .6);                 // north gable
    gable(brickC, (x0 + x1) / 2, eave, z0 + .3, x1 - x0, ridge - eave, .6);
    rod(stoneC, [x0 - .2, eave, z0 + .05], [0, ridge + .15, z0 + .05], .25, mat.matte, A.geo.cube);
    rod(stoneC, [x1 + .2, eave, z0 + .05], [0, ridge + .15, z0 + .05], .25, mat.matte, A.geo.cube);
    tb('brick', brickC, x0 + .3, 0, z0 + 4, .6, eave, 8);                                // west corner piers
    tb('brick', brickC, x0 + .3, 0, z1 - 4, .6, eave, 8);
    tb('brick', brickC, x0 + .3, 0, zc, .6, 1.1, L - 16);                                // section line
    box(stoneC, x0 + .3, 1.15, zc, .8, .14, L - 16);
    for (const s of [1]) {
      // Stone band courses and cornice on the intact east face.
      for (const y of [3.4, 7, 10.6]) box(stoneC, x1 + .05, y, zc, .2, .22, L);
      box(stoneC, x1 + .2, eave - .1, zc, .5, .45, L + .2);
      // Cell windows: small, round-headed, barred, one per cell per tier.
      for (let z = z0 + 2.5; z < z1 - 1.5; z += 2.5) for (const y of TIER) {
        box('#202629', x1 + .02, y + 2.1, z, .1, 1.1, .7, mat.glass);
        cyl('#202629', x1 + .02, y + 2.65, z, .35, .1, mat.glass, A.geo.drum, 0, PI / 2);
        for (const dz of [-.18, 0, .18]) box(ironC, x1 + .09, y + 2.2, z + dz, .04, 1.2, .04, mat.metal);
        box(stoneC, x1 + .1, y + 1.5, z, .2, .12, 1);
      }
    }
    // North gable: a tall arched window lighting the hall.
    box('#2a3236', 0, 9, z0 - .02, 3.2, 7, .1, mat.glass); cyl('#2a3236', 0, 12.5, z0 - .02, 1.6, .1, mat.glass, A.geo.drum, PI / 2);
    for (let i = -1; i <= 1; i++) box(ironC, i * .8, 9.5, z0 - .1, .07, 8, .07, mat.metal);
    // Roof: east slope (slate outside, boarded inside), ridge lantern, west slope removed over the section.
    const pitch = Math.atan2(ridge - eave, half + .6), slope = Math.hypot(ridge - eave, half + .6);
    const slopeAt = (side, za, zb) => { const c = (za + zb) / 2, l = zb - za; box(slateC, side * (half + .6) / 2, (eave + ridge) / 2, c, slope, .28, l, mat.matte, 0, 0, -side * pitch); box('#6e5a48', side * (half + .6) / 2 - side * .05, (eave + ridge) / 2 - .17, c, slope, .06, l, mat.matte, 0, 0, -side * pitch); };
    slopeAt(1, z0, z1);
    slopeAt(-1, z0, z0 + 8); slopeAt(-1, z1 - 8, z1);
    for (let z = z0 + 9; z < z1 - 9; z += 6) rod('#5d4a3b', [x0 + .6, eave, z], [0, ridge - .3, z], .12, mat.matte, A.geo.cube);   // exposed rafters at the cut
    box('#7e8a8e', 0, ridge + .6, zc, 2.2, 1.2, L - 6, mat.glass);                        // ridge lantern
    for (let z = z0 + 4; z < z1 - 3; z += 3) box(ironC, 0, ridge + .6, z, 2.3, 1.3, .1, mat.metal);
    for (const z of [z0 + 12, z0 + 40, z0 + 68]) { box(brickC, 3.5, ridge - 1, z, 1.2, 4, 1.2); box(stoneC, 3.5, ridge + 1.1, z, 1.5, .3, 1.5); }   // chimney stacks
    // The cross wing (intact) and its roof.
    const cx = (x1 + 55) / 2, cw = 55 - x1;
    tb('brick', brickC, cx, 0, -121, cw, 11.5, 14);
    gable(slateC, cx, 11.5, -121, 14.6, 4.2, cw + .6, mat.matte, PI / 2);
    for (let x = x1 + 2.5; x < 54; x += 2.5) for (const y of [0, 3.6, 7.2]) for (const s of [-1, 1]) {
      box('#202629', x, y + 2.1, -121 + s * 7.02, .7, 1.1, .1, mat.glass);
      for (const dx of [-.18, 0, .18]) box(ironC, x + dx, y + 2.2, -121 + s * 7.09, .04, 1.2, .04, mat.metal);
    }
    // ---- Inside the wing.
    tb('flags', '#8a857c', 0, .02, zc, x1 - x0 - 1.2, .06, L - 1);
    const cellsZ = [];
    for (let z = z0 + 3; z < z1 - 3; z += 2.5) cellsZ.push(z);
    for (const s of [-1, 1]) {
      const front = s * 3, back = s * 7.9;
      for (const [ti, y] of TIER.entries()) {
        // Tier floor (west side shows as a cut slab), cell front wall with doors.
        if (ti) box('#9a958c', s * 5.45, y - .15, zc, 4.9, .3, L - 4);
        box('#d9d2c4', front + s * .175, y + 1.6, zc, .35, 3.3, L - 4);
        for (const z of cellsZ) {
          box(doorC, front - s * .02, y + 1.05, z, .1, 2.05, .85, mat.metal);
          box('#1d2021', front - s * .07, y + 1.55, z, .04, .16, .26, mat.metal);
          box(stoneC, front - s * .05, y + 2.18, z, .2, .18, 1.1);
          if (s < 0) {   // the sectioned side: partition walls, bunk and table in each cell
            box('#cfc7b8', s * 5.45, y + 1.6, z + 1.25, 4.9, 3.2, .2);
            box('#55605e', s * 6.6, y + .5, z - .55, 2, .08, .8, mat.metal); box('#c9c4b8', s * 6.6, y + .58, z - .55, 1.9, .1, .7, mat.cloth);
            box('#6d5a47', s * 7.4, y + .75, z + .6, .5, .05, .6);
            box('#dcd5c6', s * 7.6, y + 2.3, z, .1, .9, .5, mat.lit);   // the barred window glowing with evening light
          }
        }
        if (!ti) continue;
        // Gallery walkway with iron balustrade.
        box('#4b5352', s * 2.45, y - .05, zc, 1.1, .1, L - 4, mat.metal);
        box(ironC, s * 1.92, y + 1, zc, .05, .05, L - 4, mat.metal);
        box(ironC, s * 1.92, y + .5, zc, .03, .03, L - 4, mat.metal);
        for (let z = z0 + 2; z <= z1 - 2; z += 1.25) rod(ironC, [s * 1.92, y, z], [s * 1.92, y + 1, z], .018, mat.metal, A.geo.oct);
        for (let z = z0 + 4; z <= z1 - 4; z += 4) rod(ironC, [s * 1.95, y - .1, z], [s * 2.9, y - .9, z], .05, mat.metal, A.geo.cube);   // brackets
      }
    }
    // Cross bridges and stairs.
    for (const z of [-140, -118, -96]) for (const y of TIER.slice(1)) {
      box('#4b5352', 0, y - .05, z, 3.9, .1, 1.3, mat.metal);
      for (const dz of [-.65, .65]) { box(ironC, 0, y + 1, z + dz, 3.9, .05, .05, mat.metal); for (let x = -1.8; x <= 1.8; x += .6) rod(ironC, [x, y, z + dz], [x, y + 1, z + dz], .018, mat.metal, A.geo.oct); }
    }
    for (const [ti, y] of TIER.slice(0, 3).entries()) {
      const zA = -150 + ti * 2, n = 18;
      for (let i = 0; i < n; i++) box('#3f4645', -1.2, y + (i + .5) * 3.6 / n, zA + i * .25, 1.1, .06, .3, mat.metal);
      rod(ironC, [-.62, y + 1, zA], [-.62, y + 4.6, zA + 4.5], .03, mat.metal);
    }
    // Safety netting over the well at the first gallery, and the evening light from the lantern.
    const net = new T.Mesh(new T.PlaneGeometry(3.8, L - 6), new T.MeshStandardMaterial({ color: '#7d8a7f', roughness: .9, transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false, map: tex(cv(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } })) }));
    net.material.map.wrapS = net.material.map.wrapT = T.RepeatWrapping; net.material.map.repeat.set(10, 160); net.material.alphaMap = net.material.map;
    net.rotation.x = -PI / 2; net.position.set(0, 3.5, zc); site.add(net);
    for (let z = z0 + 6; z < z1 - 4; z += 7) { rod('#222', [0, ridge - 1, z], [0, 12.6, z], .015); box('#fff1d4', 0, 12.5, z, .9, .12, .9, mat.lit); }

    // ---- The lab annex: modern, its roof off over Jean's cell.
    const lx = (LAB.x0 + LAB.x1) / 2, lz = (LAB.z0 + LAB.z1) / 2, lw = LAB.x1 - LAB.x0, ld = LAB.z1 - LAB.z0;
    tb('concrete', '#c5c2ba', LAB.x1 - .3, 0, lz, .6, LAB.h, ld);
    tb('concrete', '#c5c2ba', lx, 0, LAB.z1 - .3, lw, LAB.h, .6);
    tb('concrete', '#c5c2ba', LAB.x0 + .3, 0, lz, .6, 2.6, ld);           // west wall cut low: the section
    tb('concrete', '#c5c2ba', LAB.x0 + .3, 0, LAB.z1 - 3, .6, LAB.h, 6);
    tb('concrete', '#c5c2ba', LAB.x0 + .3, 0, LAB.z0 + 3, .6, LAB.h, 6);
    tb('concrete', '#c5c2ba', LAB.x0 + 13, 0, LAB.z0 + .3, 26 - 8.5, LAB.h, .6);   // north wall either side of the wing
    tb('concrete', '#c5c2ba', LAB.x1 - 10.75, 0, LAB.z0 + .3, 21.5 - 8.5, LAB.h, .6);
    box('#9ea3a6', lx, LAB.h + .15, lz, lw + .4, .3, .5, mat.metal);       // parapet edges
    for (let x = LAB.x0 + 5; x < LAB.x1; x += 10) box('#3b4044', x, LAB.h - .5, lz, .35, .9, ld - 1, mat.metal);   // bare roof trusses
    box('#e6e6e2', lx, .04, lz, lw - 1.2, .05, ld - 1.2, mat.matte);       // epoxy floor
    for (let x = LAB.x0 + 2; x < LAB.x1 - 1; x += 4) box('#d0d2d0', x, .07, lz, .05, .01, ld - 1.4);
    // The perspex cell: clear walls on a steel frame, a solid ceiling with the vent.
    const [cxc, , czc] = CELL, cs = 8, chh = 4.2;
    box('#f0f0ee', cxc, .1, czc, cs, .18, cs, mat.matte);
    // The west panel is gone: blown out toward Metzger (scene's moment); a jagged strip stays in the frame.
    for (const [dx, dz, w, d] of [[0, -cs / 2, cs, .06], [0, cs / 2, cs, .06], [cs / 2, 0, .06, cs]]) box('#dff3ff', cxc + dx, chh / 2 + .1, czc + dz, w, chh, d, mat.clear);
    for (let i = 0; i < 9; i++) { const h = .25 + ((i * 37) % 7) / 10; box('#dff3ff', cxc - cs / 2, .2 + h / 2, czc - cs / 2 + .45 + i * .9, .06, h, .8, mat.clear); }
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) box('#9aa3a8', cxc + dx * cs / 2, chh / 2 + .1, czc + dz * cs / 2, .18, chh, .18, mat.metal);
    for (const [dx, dz, w, d] of [[0, -cs / 2, cs, .2], [0, cs / 2, cs, .2], [-cs / 2, 0, .2, cs], [cs / 2, 0, .2, cs]]) box('#9aa3a8', cxc + dx, chh + .2, czc + dz, w, .2, d, mat.metal);
    box('#e9eaea', cxc, chh + .32, czc, cs, .12, cs, mat.matte);
    box('#7d8488', cxc + 1.6, chh + .2, czc - 1.6, 1.4, .08, 1.4, mat.metal);            // the air vent
    for (let i = -3; i <= 3; i++) box('#3a3f42', cxc + 1.6 + i * .18, chh + .17, czc - 1.6, .05, .04, 1.3, mat.metal);
    // Raised wall panels hanging above, monitoring stations, racks, lights on stands.
    for (const [dx, dz, w, d] of [[0, -6.5, 12, .25], [0, 6.5, 12, .25], [-6.5, 0, .25, 12], [6.5, 0, .25, 12]]) { box('#d9dbdc', cxc + dx, 8.4, czc + dz, w, .9, d, mat.matte); rod('#333', [cxc + dx, 8.85, czc + dz], [cxc + dx, LAB.h - .9, czc + dz], .02); }
    for (const [x, z, ry] of [[-12, -64, .4], [-12, -51, -.4], [12, -64, -.4], [12, -51, .4], [0, -70, 0]]) A.at(x, 0, z, ry, () => {
      box('#cfd2d3', 0, .9, 0, 2.6, .06, 1, mat.metal); box('#53585b', 0, .45, 0, 2.4, .9, .8, mat.metal);
      for (const dx of [-.8, 0, .8]) { box('#1a1d20', dx, 1.35, -.25, .7, .45, .04, mat.metal); box('#6fb6ff', dx, 1.35, -.22, .62, .38, .01, mat.lit); }
    });
    for (let z = LAB.z0 + 3; z < LAB.z1 - 2; z += 2.2) { box('#2d3236', LAB.x1 - 1.2, 1.1, z, 1, 2.2, 1.8, mat.metal); box('#5cff9a', LAB.x1 - 1.75, 1.7, z, .02, .05, 1.4, mat.lit); }
    for (const [x, z] of [[-6, -63], [6, -63], [-6, -52], [6, -52]]) { rod('#2f3336', [x, 0, z], [x, 3.2, z], .04, mat.metal); box('#fffaf0', x, 3.3, z, .7, .4, .4, mat.lit); }

    // ---- DODC administration (modern, outside the old walls).
    tb('concrete', '#3e4448', 12, 0, 7, 95, 1, 30);
    for (let f = 0; f < 5; f++) {
      const y = 1 + f * 4;
      box('#273036', 12, y + 2, 7, 95, 4, 30, mat.glass);
      box('#4a5257', 12, y + .1, 7, 95.4, .3, 30.4, mat.metal);
      for (let x = -34; x <= 58; x += 2.4) { box('#59636a', x, y + 2, -8.05, .12, 4, .12, mat.metal); box('#59636a', x, y + 2, 22.05, .12, 4, .12, mat.metal); }
      for (let x = -33; x <= 57; x += 4.8) if ((x * 7 + f * 3) % 5 > 1.2) { box('#ffe6c0', x, y + 2.1, -7.98, 3.6, 2.4, .02, mat.lit); box('#ffe6c0', x, y + 2.1, 21.98, 3.6, 2.4, .02, mat.lit); }
    }
    box('#4a5257', 12, 21.2, 7, 95.4, .5, 30.4, mat.metal);
    for (const [x, z] of [[-10, 2], [20, 10], [42, 3]]) { box('#7b8186', x, 22.6, z, 8, 2.6, 6, mat.metal); cyl('#6a7075', x + 6, 22.8, z, 1.4, 2.8, mat.metal); }
    // Helipad inside the walls.
    cyl('#545b60', 58, .15, -45, 9, .2, mat.matte); cyl('#e9e4d0', 58, .27, -45, 7.6, .05, mat.matte); cyl('#545b60', 58, .3, -45, 7.2, .05, mat.matte);
    box('#e9e4d0', 55.6, .33, -45, .7, .02, 5); box('#e9e4d0', 60.4, .33, -45, .7, .02, 5); box('#e9e4d0', 58, .33, -45, 4.2, .02, .7);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box('#ffd27a', 58 + Math.cos(a) * 8.6, .35, -45 + Math.sin(a) * 8.6, .25, .12, .25, mat.lit); }
  }

  // ------------------------------------------------------------------ the island and the river
  // Blackwell Island Light (1872): an octagonal Gothic tower of grey gneiss at the north tip, 15 m.
  function lighthouse(S, A, x, z) {
    const { cyl, box, rod, mat, geo } = A;
    cyl('#6f685f', x, 0, z, 3.4, .8, mat.matte, geo.oct);
    const shaft = new T.Mesh(new T.CylinderGeometry(2.05, 2.75, 12, 8, 1), std('#857c70', .92, 0, { map: surface('gneiss').map, bumpMap: surface('gneiss').map, bumpScale: .03 }));
    shaft.geometry.translate(0, 6.8, 0); shaft.position.set(x, 0, z); shaft.rotation.y = PI / 8; shaft.castShadow = shaft.receiveShadow = true; S.add(shaft);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8 + PI / 8; rod('#7a7166', [x + Math.cos(a) * 2.95, .8, z + Math.sin(a) * 2.95], [x + Math.cos(a) * 2.2, 12.8, z + Math.sin(a) * 2.2], .28, mat.matte, geo.cube); }
    for (const [y, a] of [[4, 0], [8, PI]]) box('#2b2c2e', x + Math.cos(a) * 2.5, y, z + Math.sin(a) * 2.5, .35, 1.4, .7, mat.glass, -a);
    box('#2b2c2e', x - 2.75, 1.6, z, .3, 2.6, 1.1, mat.matte);
    cyl('#6f685f', x, 12.8, z, 2.7, .55, mat.matte, geo.oct);             // gallery
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; rod('#2a2c2c', [x + Math.cos(a) * 2.6, 13.35, z + Math.sin(a) * 2.6], [x + Math.cos(a) * 2.6, 14.3, z + Math.sin(a) * 2.6], .03, mat.metal); }
    cyl('#2f3234', x, 13.35, z, 1.5, .5, mat.metal, geo.oct);
    cyl('#fff1c6', x, 13.85, z, 1.25, 1.7, mat.lit, geo.oct);             // lantern, lit
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; rod('#2f3234', [x + Math.cos(a) * 1.3, 13.85, z + Math.sin(a) * 1.3], [x + Math.cos(a) * 1.3, 15.55, z + Math.sin(a) * 1.3], .05, mat.metal); }
    A.put(geo.cone, mat.metal, '#3a3e40', new T.Matrix4().compose(V(x, 16.3, z), new T.Quaternion(), V(1.6, 1.5, 1.6)));
    rod('#3a3e40', [x, 17, z], [x, 18, z], .06, mat.metal);
    K.glow(S, '#ffe6a8', 18, x, 14.7, z, .8);
  }

  // The Queensboro Bridge, a 1909 cantilever: anchor arm 143 m, west channel 360, island 192, east channel 300,
  // anchor arm 140. Upper deck about 41 m above the water, towers to about 107 m. It runs with the street grid.
  function queensboro(S, D, A) {
    const { rod, box, cyl, mat, geo } = A, u = K.EAST, n = [-u[1], u[0]];
    // Centre the island span on the island where the bridge line crosses it.
    const p0 = K.ll(D, 40.75700, -73.95450);
    const onLand = (x, z) => D.land.some(p => pip(x, z, K.toPts(p[0])));
    let a = -400, b = 400;
    for (let s = 0; s > -400; s -= 2) if (!onLand(p0[0] + u[0] * s, p0[1] + u[1] * s)) { a = s; break; }
    for (let s = 0; s < 400; s += 2) if (!onLand(p0[0] + u[0] * s, p0[1] + u[1] * s)) { b = s; break; }
    const c = (a + b) / 2, P = s => [p0[0] + u[0] * (c + s), p0[1] + u[1] * (c + s)];
    const piers = [-456, -96, 96, 396], ends = [-599, 536], deck = 41, top = 107;
    const hTop = s => {
      if (s <= piers[0]) return deck + 6 + (top - deck - 6) * Math.pow((s - ends[0]) / (piers[0] - ends[0]), 1.6);
      if (s >= piers[3]) return deck + 6 + (top - deck - 6) * Math.pow((ends[1] - s) / (ends[1] - piers[3]), 1.6);
      for (let i = 0; i < 3; i++) if (s >= piers[i] && s <= piers[i + 1]) { const m = (piers[i] + piers[i + 1]) / 2, hw = (piers[i + 1] - piers[i]) / 2; return deck + 9 + (top - deck - 9) * Math.pow(Math.abs(s - m) / hw, 2.2); }
      return deck;
    };
    const steel = '#7d7f78', W = 9.5;
    const at = (s, side, y) => { const [x, z] = P(s); return [x + n[0] * side * W, y, z + n[1] * side * W]; };
    const step = 14;
    for (const side of [-1, 1]) {
      for (let s = ends[0]; s < ends[1]; s += step) {
        const s2 = Math.min(ends[1], s + step);
        rod(steel, at(s, side, deck), at(s2, side, deck), 1.6, mat.metal, geo.cube);              // bottom chord
        rod(steel, at(s, side, hTop(s)), at(s2, side, hTop(s2)), 1.4, mat.metal, geo.cube);       // top chord
        rod(steel, at(s, side, deck), at(s, side, hTop(s)), .8, mat.metal, geo.cube);              // post
        const k = Math.round((s - ends[0]) / step) % 2;
        rod(steel, at(k ? s : s2, side, deck), at(k ? s2 : s, side, hTop(k ? s2 : s)), .6, mat.metal, geo.cube);   // diagonal
      }
      rod(steel, at(ends[1], side, deck), at(ends[1], side, hTop(ends[1])), .45, mat.metal, geo.cube);
    }
    for (let s = ends[0]; s <= ends[1]; s += step * 2) { const h = hTop(s); if (h > deck + 14) rod(steel, at(s, -1, h - 1), at(s, 1, h - 1), .3, mat.metal, geo.cube); }
    // Decks and approaches.
    for (const [y, w] of [[deck, 27], [deck - 8, 22]]) {
      const [x0, z0] = P(ends[0] - 260), [x1, z1] = P(ends[1] + 260);
      box(y === deck ? '#55575a' : '#4a4c4e', (x0 + x1) / 2, y - .4, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 1.2, w, mat.matte, -Math.atan2(z1 - z0, x1 - x0));
    }
    // Granite piers under each truss, steel towers and finials above.
    for (const s of piers) for (const side of [-1, 1]) {
      const [x, , z] = at(s, side, 0), ry = -Math.atan2(u[1], u[0]);
      A.put(geo.cube, mat.matte, '#a19887', new T.Matrix4().compose(V(x, (deck - 1.5) / 2 - 1.2, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(14, deck - 1.5, 9)));
      for (const ds of [-5, 5]) {
        rod(steel, at(s + ds, side, deck), at(s + ds * .4, side, top), .9, mat.metal, geo.cube);
        const t = at(s + ds * .4, side, top);
        A.put(geo.cone, mat.metal, '#6c6e68', new T.Matrix4().compose(V(t[0], top + 4, t[2]), new T.Quaternion(), V(.9, 8, .9)));
      }
      for (let y = deck + 12; y < top - 4; y += 12) rod(steel, at(s - 4.5, side, y), at(s + 4.5, side, y + 10), .25, mat.metal, geo.cube);
    }
    for (const s of piers) for (let y = deck + 20; y < top; y += 22) rod(steel, at(s, -1, y), at(s, 1, y), .45, mat.metal, geo.cube);
    // Lamps along the upper roadway and cars stopped on it.
    const lamps = [];
    for (let s = ends[0] - 200; s < ends[1] + 200; s += 30) for (const side of [-1, 1]) lamps.push(at(s, side * 1.25, deck + 6.5));
    S.queensboro = { P, at, deck, lamps, u, n };
    return lamps;
  }

  // Roosevelt Island Tramway: 2nd Avenue at 60th Street to Tramway Plaza on the island, along the north side
  // of the bridge. The tallest tower stands by the river at York Avenue (about 76 m).
  function tramway(S, D, A) {
    const { rod, box, cyl, mat, geo } = A;
    const m0 = K.ll(D, 40.76122, -73.96440), i0 = K.ll(D, 40.75735, -73.95315);
    const lerp = t => [m0[0] + (i0[0] - m0[0]) * t, m0[1] + (i0[1] - m0[1]) * t];
    const dir = [i0[0] - m0[0], i0[1] - m0[1]], len = Math.hypot(...dir), un = [dir[0] / len, dir[1] / len], nn = [-un[1], un[0]];
    const ry = -Math.atan2(un[1], un[0]);
    const towers = [[0, 17], [.3, 50], [.53, 76], [1, 15]];
    const H = t => { for (let i = 0; i < towers.length - 1; i++) { const [ta, ha] = towers[i], [tb, hb] = towers[i + 1]; if (t >= ta && t <= tb) { const k = (t - ta) / (tb - ta); return ha + (hb - ha) * k - Math.sin(k * PI) * (tb - ta) * len * .035; } } return 15; };
    for (const [t, h] of towers.slice(1, 3)) {
      const [x, z] = lerp(t);
      for (const s of [-1, 1]) for (const e of [-1, 1]) rod('#8c9196', [x + nn[0] * s * 7 + un[0] * e * 4, 0, z + nn[1] * s * 7 + un[1] * e * 4], [x + nn[0] * s * 6 + un[0] * e * 1, h, z + nn[1] * s * 6 + un[1] * e * 1], .5, mat.metal, geo.cube);
      for (let y = 8; y < h; y += 9) rod('#8c9196', [x + nn[0] * -6.5, y, z + nn[1] * -6.5], [x + nn[0] * 6.5, y, z + nn[1] * 6.5], .3, mat.metal, geo.cube);
      A.put(geo.cube, mat.metal, '#8c9196', new T.Matrix4().compose(V(x, h + .5, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(4, 1.2, 17)));
    }
    for (const [t, h] of [towers[0], towers[3]]) { const [x, z] = lerp(t); A.put(geo.cube, mat.matte, '#c9c6bd', new T.Matrix4().compose(V(x, h / 2, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(26, h, 22))); }
    const N = 80, cables = [];
    for (const s of [-5.5, -4.5, 4.5, 5.5]) for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N, [xa, za] = lerp(t0), [xb, zb] = lerp(t1);
      rod('#2a2c2e', [xa + nn[0] * s, H(t0), za + nn[1] * s], [xb + nn[0] * s, H(t1), zb + nn[1] * s], .05, mat.metal, geo.cube);
    }
    // Two red cabins, stopped where the Mindwave caught them, one each way over the west channel.
    const cabins = [];
    for (const [t, s] of [[.66, -5], [.78, 5]]) {
      const [x, z] = lerp(t), y = H(t) - 6.2;
      A.at(x, y, z, ry, () => {
        box('#b4282c', 0, 0, 0, 6, 2.9, 3.2, mat.metal); box('#22303a', 0, .3, 0, 6.05, 1.2, 3.25, mat.glass);
        box('#e8e8e2', 0, 1.6, 0, 5.6, .3, 3, mat.matte); rod('#3a3c3e', [0, 1.7, 0], [0, 6.1, 0], .14, mat.metal);
        box('#3a3c3e', 0, 6.2, 0, 2.4, .5, .6, mat.metal); box('#fff0cc', 0, .3, 1.63, 5.6, 1, .02, mat.lit); box('#fff0cc', 0, .3, -1.63, 5.6, 1, .02, mat.lit);
      });
      cabins.push([x, y, z]);
    }
    return cabins;
  }

  // ------------------------------------------------------------------ people
  // Built on characters.js figures, refinished. Sources: TheWrap and Wikipedia (suit), Costume Guides and
  // Yahoo/BTS (Jean: olive hooded field jacket, yellow hoodie, camouflage trousers, black boots, fingerless gloves).
  const knit = (() => { let t; return () => t || (t = tex(cv(128, 128, g => { g.fillStyle = '#555'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#bbb'; for (let y = 0; y <= 128; y += 6) for (let x = -8; x <= 128; x += 12) { const u = x + (y % 12 ? 6 : 0); g.beginPath(); g.moveTo(u - 6, y - 2); g.lineTo(u, y + 2); g.lineTo(u + 6, y - 2); g.stroke(); } }), false)); })();
  const fin = new Map();
  function cloth(col, bump = .0025, rough = .82) { const k = col + bump + rough; if (!fin.has(k)) { const b = knit(); b.wrapS = b.wrapT = T.RepeatWrapping; b.repeat.set(7, 4); fin.set(k, std(col, rough, .03, { bumpMap: b, bumpScale: bump })); } return fin.get(k); }
  // Brand New Day suit: bold primary red with raised black webbing, deeper textured blue, black chest spider.
  let webMat = null;
  function suitWeb() {
    if (webMat) return webMat;
    const draw = (g, h) => { g.fillStyle = h ? '#111' : '#c9141f'; g.fillRect(0, 0, 512, 512); g.strokeStyle = h ? '#fff' : '#0b0b10'; g.lineWidth = 4.2;
      for (let i = 0; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); for (let j = -64; j <= 512; j += 64) { g.moveTo(i, j); g.quadraticCurveTo(i + 32, j + 26, i + 64, j); } g.stroke(); } };
    return (webMat = std(white, .62, .03, { map: tex(cv(512, 512, g => draw(g, false))), bumpMap: tex(cv(512, 512, g => draw(g, true)), false), bumpScale: .009 }));
  }
  const camoMat = (() => { let m; return () => m || (m = std(white, .9, 0, { map: tex(cv(256, 256, g => { const R = rng(88); g.fillStyle = '#6b6a4a'; g.fillRect(0, 0, 256, 256); for (const c of ['#3e3f2b', '#8b7d55', '#2b2a22', '#56603a']) for (let i = 0; i < 26; i++) { g.fillStyle = c; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 22, 5 + R() * 12, R() * 3, 0, TAU); g.fill(); } })) })); })();
  function refinish(root, map) {
    root.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const h = o.material.color.getHexString(), r = map(h, o);
      if (r) o.material = r;
    });
  }
  const SKINS = ['d6956e', '704634', 'bf805d', 'e7b990', 'dba27e'];
  function fig(S, kind, x, z, o = {}) {
    const base = { spidey: 'spiderman-raimi', jean: 'civilian', hand: 'civilian', metzger: 'civilian', guard: 'civilian', tech: 'civilian' }[kind] || kind;
    const outfit = { jean: 'mj', hand: 'uniform', metzger: 'tailored', guard: 'uniform', tech: 'casual' }[kind] || o.outfit || '';
    const f = CH.figure(S, base, x, z, { ...o, outfit });
    if (kind === 'spidey') {
      const red = cloth('#c9141f', .002, .74), blue = cloth('#1b3a7d', .0045, .86), seam = std('#0b0b0f', .5, .1), eye = std('#f2f4f3', .25, .05);
      refinish(f, (h, m) => h === '93182a' || h === 'b51c30' ? red : h === '152855' ? blue : h === 'fefefe' && m.material.map ? suitWeb() : h === 'acbdc9' ? (m.geometry.type === 'TubeGeometry' ? seam : eye) : null);
    } else if (kind === 'jean') {
      const jacket = cloth('#5a6140', .003, .9), hair = std('#a2401f', .7);
      refinish(f, h => h === '282b39' ? jacket : h === '161922' ? camoMat() : h === '301c19' ? hair : null);
      const hd = f.rig.head, yellow = cloth('#d8a51f', .003, .9);
      const hood = new T.Mesh(new T.SphereGeometry(1, 18, 12, PI * .62, PI * 1.76, 0, PI * .72), yellow);
      hood.scale.set(.152, .185, .162); hood.position.set(0, .012, -.01); hood.castShadow = true; hd.add(hood);
      const rim = new T.Mesh(new T.TorusGeometry(1, .09, 6, 20, PI * 1.25), yellow); rim.scale.set(.15, .17, .15); rim.rotation.set(-.15, 0, -PI * .125 + PI / 2 - PI * .5); rim.position.set(0, .01, .07); hd.add(rim);
      const front = new T.Mesh(new T.BoxGeometry(.11, .34, .03), yellow); front.position.set(0, .42, .135); f.rig.trunk.add(front);
      const drape = new T.Mesh(new T.BoxGeometry(.2, .16, .06), yellow); drape.position.set(0, .64, -.14); drape.rotation.x = .3; f.rig.trunk.add(drape);
      for (const hnd of f.rig.hands) { const g = new T.Mesh(new T.SphereGeometry(.045, 8, 6), std('#151517', .8)); g.scale.set(1.05, .8, 1.1); hnd.add(g); }
    } else if (kind === 'hand') {
      // The Hand as DODC security: black, masked, swords. Dress not described in sources.
      const blk = cloth('#141418', .003, .9), wrap = cloth('#2a2a30', .003, .9), skin = std('#141418', .9);
      refinish(f, h => h === '645e48' ? blk : h === '161922' || h === '15171c' ? wrap : SKINS.includes(h) || h === '513227' || h === '704834' ? skin : null);
      const mask = new T.Mesh(new T.SphereGeometry(1, 14, 10), blk); mask.scale.set(.135, .168, .146); mask.position.set(0, .005, -.008); f.rig.head.add(mask);
      const band = new T.Mesh(new T.BoxGeometry(.2, .028, .02), std('#c8a07c', .7)); band.position.set(0, .035, .135); f.rig.head.add(band);
      if (o.sword !== false) { const hnd = f.rig.hands[1], blade = new T.Group(); blade.position.set(0, -.02, .04); blade.rotation.x = o.swordUp ? -1.2 : -.2; hnd.add(blade);
        const b = new T.Mesh(new T.BoxGeometry(.012, .78, .03), std('#d7dde0', .18, .9)); b.position.y = -.47; blade.add(b);
        const hilt = new T.Mesh(new T.CylinderGeometry(.017, .017, .25, 6), std('#1e1a17', .7)); hilt.position.y = .03; blade.add(hilt);
        const tsuba = new T.Mesh(new T.CylinderGeometry(.04, .04, .01, 10), std('#6b5a3a', .4, .6)); tsuba.position.y = -.09; blade.add(tsuba); blade.scale.y = -1; }
    } else if (kind === 'metzger') {
      const suit = cloth('#24272c', .002, .8), skin = std('#6a4430', .62);
      refinish(f, h => h === '323541' ? suit : SKINS.includes(h) || h === '513227' ? skin : null);
    } else if (kind === 'guard') {
      const kit = cloth('#23272d', .003, .9);
      refinish(f, h => h === '645e48' ? kit : null);
      const helm = new T.Mesh(new T.SphereGeometry(1, 12, 8, 0, TAU, 0, PI * .55), std('#1c1f23', .6, .2)); helm.scale.set(.15, .15, .16); helm.position.y = .03; f.rig.head.add(helm);
      const vest = new T.Mesh(new T.BoxGeometry(.4, .34, .3), std('#2c3138', .85)); vest.position.set(0, .42, .01); f.rig.trunk.add(vest);
      const gun = new T.Mesh(new T.BoxGeometry(.05, .09, .62), std('#1b1d1f', .5, .4)); gun.position.set(-.05, -.02, .2); f.rig.hands[1].add(gun);
    } else if (kind === 'tech') {
      const coat = cloth('#e9ebe7', .002, .85);
      refinish(f, h => h === 'e4e0d8' ? coat : null);
    }
    return f;
  }

  // ------------------------------------------------------------------ the moment
  // Inside the wing: Peter, inhibitor off, drops head-first from the lantern and webs the Hand off the
  // galleries in their wing formation (Peng Zhang's Phoenix-wing choreography). In the lab: Jean, lifted off
  // the floor of her cell, drags Metzger toward her through its broken front.
  function moment(S, site, A, frozen) {
    const { box, rod, oval, mat } = A, R = rng(2028);
    const S0 = { add: o => site.add(o), up: S.up, label: () => {} };
    const still = { add: o => site.add(o), up: () => {}, label: () => {} };   // posed once, then held (frozen)
    const mark = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); site.add(g); return g; };
    // Organic web: lumpy strands and splats, off-white silk.
    const silk = std('#eef0ea', .55, 0, { emissive: '#7d7f7a', emissiveIntensity: .25 });
    const strand = (a, b, r = .025, sag = .15) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(V(a[0] + (b[0] - a[0]) * t + (R() - .5) * .04, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t + (R() - .5) * .04)); }
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, r, 5), silk); m.castShadow = true; site.add(m); };
    const splat = (x, y, z, s = .5, axis = 'x') => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(), c = Math.cos(a) * s, d = Math.sin(a) * s; strand([x, y, z], axis === 'x' ? [x, y + c, z + d] : axis === 'y' ? [x + c, y, z + d] : [x + c, y + d, z], .012, .02); } oval('#eef0ea', x, y, z, s * .3, s * .3, s * .3, silk); };

    // ---- Peter, upside down, both wrists firing.
    const tA = mark(-2.35, 3.6 + 1.25, -121.5), tB = mark(2.35, 3.6 + 1.25, -114.8);
    const sp = fig(S0, 'spidey', 0, -118.2, { y: 0, pose: 'web-pull', targets: [], phase: .4 });
    sp.rotation.set(0, PI / 2 + .25, PI); sp.position.set(0, 10.6, -118.2);
    // Tethers in his own frame, so they track the hands while he hangs.
    const tl = (hand, target) => { const line = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), silk); site.add(line); const a = V(), b = V(), d = V(); S.up(() => { hand.getWorldPosition(a); target.getWorldPosition(b); site.worldToLocal(a); site.worldToLocal(b); d.subVectors(b, a); const L = d.length(); line.position.lerpVectors(a, b, .5); line.scale.set(.018, L, .018); line.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }); };
    tl(sp.rig.hands[0], tA); tl(sp.rig.hands[1], tB);
    strand([0, 10.8, -118.2], [0, 19.2, -118.2], .02, 0);                     // the line he dropped on, from the lantern

    // ---- The Hand. A V of fighters rising up both galleries toward him, the leader on the floor.
    const hand = (x, y, z, ry, pose, o = {}) => fig(o.live ? S0 : still, 'hand', x, z, { y, ry, pose, phase: R() * 2, ...o });
    hand(0, 0, -105.5, PI, 'fight', { live: true, swordUp: true });           // Snow, the leader, below
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const y = TIER[i + 1], z = -110 - i * 3.2;
      if (i === 0 && s > 0) continue;
      hand(s * 2.45, y, z, PI + s * .35, i === 2 ? 'run' : 'fight', { live: i !== 2, swordUp: i === 1 });
    }
    // Two caught on his lines, yanked off their feet against the rails.
    const c1 = hand(-2.4, 3.6, -121.5, PI / 2, 'fall', { live: true, sword: false }); c1.rotation.z = -.5;
    const c2 = hand(2.4, 3.6, -114.8, -PI / 2, 'fall', { live: true, sword: false }); c2.rotation.z = .5;
    // Already done: one in the safety net, one stuck to a cell door, one hanging by the ankle.
    const n1 = hand(.6, 3.62, -128, 0, 'stand', { sword: false }); n1.rotation.set(-PI / 2, .3, 0); n1.position.y = 3.75;
    strand([-.4, 3.8, -128.6], [1.4, 3.8, -127], .03, 0); strand([.2, 3.8, -126.8], [1.2, 3.8, -129.3], .03, 0); splat(.6, 3.85, -128, .5, 'y');
    const d1 = hand(2.85, 7.2, -127, -PI / 2, 'stand', { sword: false }); d1.position.x = 2.75;
    splat(2.95, 8.4, -127, .45); splat(2.95, 7.6, -127.3, .35);
    const h1 = hand(-1.6, 6.2, -133, 0, 'fall', { sword: false }); h1.rotation.z = PI; h1.position.y = 8.9;
    strand([-1.6, 9.05, -133], [-1.92, 10.85, -133], .025, 0);
    // Dropped swords on the flags, and webbing across the well.
    for (let i = 0; i < 4; i++) { const x = (R() - .5) * 3, z = -112 - R() * 16; box('#d7dde0', x, .03, z, .03, .02, .8, mat.metal, R() * PI); box('#1e1a17', x, .04, z, .05, .04, .25, mat.matte, R() * PI); }
    strand([-1.92, 7.6, -124], [1.92, 7.4, -120], .02, .3); strand([-1.92, 11.3, -116], [1.92, 11.1, -122], .02, .4);
    splat(-2.95, 1.2, -110.5, .4);

    // ---- The lab. Jean in the cell, the front panel blown out, Metzger hauled toward her.
    const [cx, , cz] = CELL;
    const jean = fig(still, 'jean', cx + .8, cz - .2, { y: 1.15, ry: -PI / 2 - .15, pose: 'stand' });
    const ja = jean.rig.arms; ja[1].reach(.27, .66, .52, 1, -1, -.48); ja[0].reach(-.2, .6, .5, -1, -1, -.48); jean.rig.head.rotation.x = .12;
    const mz = fig(S0, 'metzger', cx - 4.6, cz + .3, { y: 1.5, ry: PI / 2, pose: 'fall', phase: .3 }); mz.rotation.z = -.3;
    // Shattered perspex from the west panel, hanging in the air.
    const shard = new T.MeshStandardMaterial({ color: '#e6f6ff', roughness: .05, transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false });
    for (let i = 0; i < 60; i++) { const t = new T.Mesh(new T.PlaneGeometry(.2 + R() * .45, .2 + R() * .5), shard); t.position.set(cx - 4.2 - R() * 3.5, .3 + R() * 3.8, cz + (R() - .5) * 7); t.rotation.set(R() * 3, R() * 3, R() * 3); site.add(t); }
    // Psychic light round her, a pink-violet pulse lighting the lab.
    const halo = K.glow({ add: o => site.add(o) }, '#ff6fd8', 2.6, cx + .8, 1.6, cz - .2, .4);
    const pl = new T.PointLight('#ff7ae0', 6, 26, 1.6); pl.position.set(cx, 2.8, cz); site.add(pl);
    const pl2 = new T.PointLight('#a985ff', 1.2, 30, 1.6); pl2.position.set(0, 9, -118); site.add(pl2);
    S.up(t => { const k = .75 + .25 * Math.sin(t * 5.3) * Math.sin(t * 1.7); halo.material.opacity = .25 * k + .12; pl.intensity = 2 + 1.5 * k; });
    // Frozen staff and guards in the lab, and the guard detail round the cell block.
    const keep = (f) => { frozen.push(f); return f; };
    for (const [k, x, z, ry, pose, ph] of [['tech', -11, -63.2, .2, 'stand', 0], ['tech', 11.6, -50.8, PI + .4, 'run', .7], ['tech', -12.6, -50, -.6, 'stand', 0], ['guard', -8, -46, PI * .8, 'run', 1.3], ['guard', 9, -69, -.3, 'stand', 0], ['tech', 4.5, -70.8, PI, 'stand', 0]])
      keep(fig(still, k, x, z, { ry, pose, phase: ph }));
    return { spidey: sp, jean };
  }

  // People outside: guards at the gate and in the yard, walkers on the island and along the Manhattan
  // esplanade, each caught mid-step. They tremble in place (ILM's "the people shake").
  function bystanders(S, D, site, B, frozen) {
    const R = rng(616), still = { add: o => site.add(o), up: () => {}, label: () => {} }, world = { add: o => S.add(o), up: () => {}, label: () => {} };
    const poses = ['run', 'stand', 'run', 'stand', 'watch'];
    for (const [x, z, ry, pose] of [[-63.5, -101.8, -PI / 2, 'stand'], [-61, -97.5, -PI / 2 + .4, 'run'], [-58.4, -95.2, PI, 'stand'], [-66, -106, PI * .6, 'run'], [-30, -60, .4, 'run'], [-40, -140, 1.2, 'stand'], [40, -100, -1, 'run'], [20, -30, 2.5, 'stand'], [-44, -28, PI, 'run']])
      frozen.push(fig(still, 'guard', x, z, { ry, pose, phase: R() * 3 }));
    // Black DODC SUVs and an armoured truck in the yard, stopped dead.
    // (vehicles are added by the caller's workshop)
    const walkers = [];
    // Island promenade and Lighthouse Park: sample the walks near the campus.
    const near = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) < r;
    const walkPts = [];
    for (const p of D.walk) { const r = K.toPts(p[0]); for (let i = 0; i < r.length; i += 3) walkPts.push(r[i]); }
    const c0 = site.position;
    const pick = (cx, cz, rmin, rmax, n) => { const out = []; let tries = 0; while (out.length < n && tries++ < 4000) { const p = walkPts[(R() * walkPts.length) | 0]; const d = Math.hypot(p[0] - cx, p[1] - cz); if (d > rmin && d < rmax && !B.ix.inside(p[0], p[1], 1)) out.push(p); } return out; };
    for (const [x, z] of pick(c0.x, c0.z, 60, 420, 45)) frozen.push(fig(world, 'civilian', x + (R() - .5) * 2, z + (R() - .5) * 2, { ry: R() * TAU, pose: poses[(R() * poses.length) | 0], phase: R() * 3 }));
  }

  // Frozen traffic: cars stopped nose to tail on the roads (the FDR along the Manhattan shore backs up, as in
  // ILM's "World War Z-style backed-up traffic"), brake lights on.
  function traffic(S, D, B, cx, cz) {
    const R = rng(77), list = [], tails = [], step = 7.5, reach = 1250;
    const lane = (ring, inside, off) => {
      for (let j = 0; j < ring.length; j++) {
        const [ax, az] = ring[j], [bx, bz] = ring[(j + 1) % ring.length], L = Math.hypot(bx - ax, bz - az);
        if (L < 14 || Math.hypot((ax + bx) / 2 - cx, (az + bz) / 2 - cz) > reach) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L;
        let nx = -uz, nz = ux; const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (inside(mx + nx * off, mz + nz * off) === false) { nx = -nx; nz = -nz; }
        const ang = Math.atan2(uz, ux), dir = R() < .5 ? 0 : PI;
        for (let s = 5; s < L - 5; s += step * (1 + R() * .4)) {
          if (R() < .35) continue;
          const x = ax + ux * s + nx * off, z = az + uz * s + nz * off;
          if (B.ix.inside(x, z, 1)) continue;
          const ry = -ang + dir;
          list.push([x, z, ry, 0]);
          tails.push([x - Math.cos(ry) * 2.35, .85, z + Math.sin(ry) * 2.35]);
        }
      }
    };
    for (const p of D.road) {
      const outer = K.toPts(p[0]);
      lane(outer, (x, z) => pip(x, z, outer), 3.4);
      for (const h of p.slice(1)) { const r = K.toPts(h); lane(r, (x, z) => !pip(x, z, r), 3.4); }
    }
    K.cars(S, list, { pal: ['#1d1f23', '#c9ccd1', '#f2c318', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7a8087'] });
    blooms(S, tails, '#ff3a2a', 2.2, .9);
    return list.length;
  }

  // The Mindwave: shells of psychic force rolling out from the cell across the river and the city with a
  // pink-violet chromatic fringe, and rings racing over the water round the island. It grows to about two miles.
  function mindwave(S, origin) {
    const [ox, , oz] = origin, R2 = 3300, period = 14;
    const shellMat = col => new T.ShaderMaterial({
      uniforms: { col: { value: C(col) }, op: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform vec3 col; uniform float op; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.-abs(dot(normalize(vN),normalize(vV))); float a = op*(.07+pow(f,2.5)*1.4); gl_FragColor = vec4(col*a, a); }',
    });
    const geo = new T.SphereGeometry(1, 64, 24, 0, TAU, 0, PI / 2);
    const shells = [['#ff4fd0', 0], ['#a66bff', .012], ['#57e9ff', .024]].map(([c, d]) => { const m = new T.Mesh(geo, shellMat(c)); m.position.set(ox, -1, oz); m.frustumCulled = false; m.renderOrder = 5; S.add(m); return [m, d]; });
    // Rings on the water: a disc just above the river, hidden under land by depth.
    const rings = new T.Mesh(new T.CircleGeometry(2600, 96), new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, c: { value: V(ox, 0, oz) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform float t; uniform vec3 c; varying vec3 vW; void main(){ float d = length(vW.xz-c.xz); float ph = d/26.-t*1.6; float r = pow(.5+.5*sin(ph), 18.); float fade = exp(-d/900.)*smoothstep(40.,120.,d); vec3 col = mix(vec3(1.,.35,.85), vec3(.55,.45,1.), .5+.5*sin(ph*.5)); float a = r*fade*.55; gl_FragColor = vec4(col*a, a); }',
    }));
    rings.rotation.x = -PI / 2; rings.position.set(0, -1.05, 0); rings.material.uniforms.c.value.set(ox, 0, oz); rings.renderOrder = 4; S.add(rings);
    rings.geometry.translate(ox, -oz, 0);
    S.up(t => {
      rings.material.uniforms.t.value = t;
      const u = (t % period) / period, r = 30 + R2 * Math.pow(u, 1.6);
      for (const [m, d] of shells) { m.scale.setScalar(r * (1 + d)); m.material.uniforms.op.value = Math.pow(1 - u, 1.3) * Math.min(1, u * 12) * 1.3; }
    });
  }

  function blooms(S, pts, color, size, opacity) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
    const o = new T.Points(g, new T.PointsMaterial({ map: K.glowTex, color, size, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    o.frustumCulled = false; S.add(o); return o;
  }

  // Planned loop: keys [time s, [pos, target, fov]]. Holds drift gently; moves ease and arc up a little.
  // Any pointer input hands the camera back to the viewer. ?beat=<seconds> pins the clock for review renders.
  function beats(S, keys) {
    S.swing = 1e-6;
    const pin = q.get('beat') == null ? null : +q.get('beat'), total = keys[keys.length - 1][0];
    let live = !matchMedia('(prefers-reduced-motion: reduce)').matches || pin != null, held = false, cam = null;
    addEventListener('pointerdown', () => { if (pin == null) live = false; }, { passive: true });
    const saved = { p: V(), q: new T.Quaternion(), fov: 40 }, mine = V(), P = V(), Q = V(), ss = x => x * x * (3 - 2 * x);
    let now = 0;
    S.up(t => { if (cam && held && cam.position.equals(mine)) { cam.position.copy(saved.p); cam.quaternion.copy(saved.q); cam.fov = saved.fov; cam.updateProjectionMatrix(); } held = false; now = pin ?? t; });
    const prev = S.cull;
    S.cull = c => {
      cam = c;
      if (live) {
        saved.p.copy(c.position); saved.q.copy(c.quaternion); saved.fov = c.fov; held = true;
        const u = now % total; let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= u) i++;
        const [ta, A] = keys[i], [tb, B] = keys[i + 1], k = ss(Math.min(1, (u - ta) / Math.max(1e-3, tb - ta)));
        const same = A === B, a0 = V(...A[0]), b0 = V(...B[0]);
        P.lerpVectors(a0, b0, k); Q.lerpVectors(V(...A[1]), V(...B[1]), k);
        if (same) { const d = P.clone().sub(Q), ang = .05 * Math.sin(u * .35); P.copy(Q).add(d.applyAxisAngle(V(0, 1, 0), ang)); }
        else P.y += Math.sin(k * PI) * a0.distanceTo(b0) * .08;
        c.position.copy(P); c.lookAt(Q); c.fov = A[2] + (B[2] - A[2]) * k; c.updateProjectionMatrix(); c.updateMatrixWorld(); mine.copy(c.position);
      }
      prev?.(c);
    };
  }

  SC.roosevelt = { data: 'roosevelt', fig, beats, async build(S, D) {
    S.year = 2028; S.key = 'roosevelt'; S.season = 'summer';
    await SC._h.pause();
    // The view looks down the river to Midtown: hold the edge mist back to the skyline ring.
    D.r = 1700;
    const coler = K.ll(D, 40.77050, -73.94203), light = K.ll(D, 40.77252, -73.94031);
    await SC._h.pause();
    // The campus replaces Coler's grounds: drop the hospital's paths inside it.
    const inSite = (x, z) => { const dx = x - coler[0], dz = z - coler[1], lx = dx * K.EAST[0] + dz * K.EAST[1], lz = -(dx * K.UP[0] + dz * K.UP[1]); return lx > -60 && lx < 80 && lz > -180 && lz < 30; };
    if (!D._bnd) { D._bnd = 1; D.walk = D.walk.filter(p => { const r = K.toPts(p[0]); let x = 0, z = 0; r.forEach(([a, b]) => { x += a; z += b; }); return !inSite(x / r.length, z / r.length); }); }
    const B = await SC._h.baseA(S, D, 'bndDusk', { cut: [[coler[0], coler[1], 150], [light[0], light[1], 8]], shadow: 330, at: [coler[0], 0, coler[1]], land: { water: '#1b2a3a', rep: 260 } });
    await SC._h.pause();
    // Campus frame
    const site = new T.Group(); site.position.set(coler[0], 0, coler[1]); site.rotation.y = K.GRID; S.add(site); site.updateMatrixWorld();
    const toW = (x, y, z) => V(x, y, z).applyMatrix4(site.matrixWorld).toArray();
    const A = workshop(S, site.matrixWorld);
    campus(S, site, A);
    lighthouse(S, A, light[0], light[1]);
    const lamps = queensboro(S, D, A);
    const cabins = tramway(S, D, A);
    await SC._h.pause();
    // DODC vehicles in the yard and at the gate: black SUVs and an armoured truck.
    A.at(-36, 0, -62, .3, () => { A.box('#1a1c1f', 0, 1.5, 0, 2.6, 2.4, 7.4, A.mat.metal); A.box('#141618', 0, 2.2, 3.1, 2.5, 1.2, 1.4, A.mat.glass); for (const z of [-2.4, 2.4]) for (const x of [-1.35, 1.35]) A.cyl('#111', x, .55, z, .55, .4, A.mat.matte, A.geo.drum, 0, PI / 2); });
    A.finish();
    await SC._h.pause();
    const suv = [[-42, -96, PI / 2], [-42, -104, PI / 2 + .1], [-24, -42, 1.2], [26, -34, -.4], [-70, -112, 0], [-48, -12, PI / 2], [-40, -12, PI / 2], [-32, -12, PI / 2]].map(([x, z, r]) => { const w = toW(x, 0, z); return [w[0], w[2], r + K.GRID, 0]; });
    K.cars(S, suv, { color: '#16181b' });
    blooms(S, lamps, '#ffd9a0', 9, .9);
    const frozen = [];
    await SC._h.pause();
    const cast = moment(S, site, A, frozen);
    await SC._h.pause();
    bystanders(S, D, site, B, frozen);
    const cellW = toW(...CELL);
    await SC._h.pause();
    const nCars = traffic(S, D, B, cellW[0], cellW[2]);
    await SC._h.pause();
    mindwave(S, cellW);
    await SC._h.pause();
    // Everyone caught in the field trembles in place.
    const base0 = frozen.map(f => f.position.clone());
    S.up((t) => { frozen.forEach((f, i) => { const k = t * 37 + i * 1.7; f.position.set(base0[i].x + Math.sin(k) * .012, base0[i].y + Math.abs(Math.sin(k * 1.31)) * .006, base0[i].z + Math.cos(k * .87) * .012); }); });

    await SC._h.pause();
    // Labels.
    const lab = (t, x, y, z) => S.label(t, ...toW(x, y, z));
    lab('Department of Damage Control', -55, 18, -100);
    lab('Jean Grey', CELL[0] + .8, 4.6, CELL[2]);
    lab('Spider-Man and the Hand', 0, 23, -118);
    S.label('Blackwell Island Light', light[0], 24, light[1]);
    const qb = S.queensboro; if (qb) { const p = qb.P(0); S.label('Queensboro Bridge', p[0], 125, p[1]); }
    if (cabins[0]) S.label('Roosevelt Island Tramway', cabins[0][0], cabins[0][1] + 16, cabins[0][2]);
    const ues = K.ll(D, 40.7720, -73.9530); S.label('Upper East Side', ues[0], 90, ues[1]);
    const ast = K.ll(D, 40.7700, -73.9280); S.label('Astoria, Queens', ast[0], 60, ast[1]);

    await SC._h.pause();
    // Camera: the wide from over the Upper East Side as the wave rolls across Manhattan (the trailer's shot),
    // down through the open roof onto the fight on the galleries, across to Jean's cell, and back out.
    const WIDE = [toW(-150, 95, -430), toW(10, 10, 150), 45];
    const WING_B = [toW(-1, 12, -137), toW(0, 9.2, -118), 50];
    const LAB_B = [toW(-14, 2.9, -52.5), toW(-1.5, 2.1, -57.6), 42];
    S.cam = cam(WIDE[0], WIDE[1], WIDE[2]);
    const UES = [toW(-760, 230, -20), toW(10, 0, -90), 40];
    S.hero = cam(...UES);
    if (q.get('cam')) { const c = q.get('cam').split('_').map(Number); S.cam = cam(toW(c[0], c[1], c[2]), toW(c[3], c[4], c[5]), c[6] || 42); }
    if (q.get('top')) { const [x, z, h] = q.get('top').split('_').map(Number); S.cam = cam([x, h, z + 1], [x, 0, z], 40); }
    S.camPlanned = true; S.near = .3;
    if (q.get('beat') === 'off' || q.get('cam') || q.get('top')) { S.swing = .5; return; }
    if (K.still) {
      // One frame: outside, on the grass by the west seawall level with the lab, eye height. She has walked out of
      // the broken cell and stands over the river; the campus is behind her, the wave runs out across the west
      // channel, everyone on the walk is held between two steps, and down the river are the Queensboro Bridge and
      // the Midtown skyline.
      S.still = 5; S.swing = 0; S.maxPolar = PI * .6;
      const land = (x, z) => { const w = toW(x, 0, z); return SC._h.inLand(D, w[0], w[2]) && !B.ix.inside(w[0], w[2], 1.5); };
      let xs = -40; while (xs > -160 && land(xs - 2, -60)) xs -= 2;          // the west shore at this latitude
      const jx = Math.min(xs + 12, LAB.x0 - 5), jz = -58, cp = [jx + 3.27, 1.5, jz - 1.51];
      const j = cast.jean; j.position.set(jx, 0, jz); j.rotation.y = Math.atan2(cp[0] + 1.2 - jx, cp[2] - jz);
      const tg = [cp[0] - 3.9, 1.62, cp[2] + 2.25];   // the orbit turns about a point beside her, not the far shore
      S.cam = cam(toW(...cp), toW(...tg), 50); S.orbit = { az: [-.5, .5], dist: [.75, 1.7], polar: [1.25, PI * .53] };
      // the wave where it is at this moment: a low wall of light running out from her over the lawns and the river
      { const g = new T.CylinderGeometry(1, 1, 1, 160, 1, true);
        for (const [r, h, c, o] of [[34, 3.2, '#ff5fd6', .95], [36.5, 7, '#a66bff', .6], [92, 8, '#c66bff', .8], [205, 11, '#8f7bff', .6]]) {
          const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { col: { value: C(c) }, op: { value: o } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
            vertexShader: 'varying float vY; void main(){ vY = position.y+.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform vec3 col; uniform float op; varying float vY; void main(){ float a = pow(1.-vY, 2.2)*op; gl_FragColor = vec4(col*a, a); }' }));
          m.scale.set(r, h, r); m.position.set(jx, h / 2 - .8, jz); m.renderOrder = 6; site.add(m);
        } }
      if (window.STK) {
        await SC._h.pause();
        const into = { add: o => site.add(o), up: () => {}, scene: S.scene }, kk = STK.kit(into, { seed: 5757 }), Rk = kk.R, rn = kk.rnd;
        const far = (x, z, r) => Math.hypot(x - cp[0], z - cp[2]) > r && Math.hypot(x - jx, z - jz) > 2.2 && Math.hypot(x - tg[0], z - tg[2]) > r + 4.5;
        // people on the grass and the seawall walk, each stopped between two steps
        let n = 0; for (let i = 0; i < 140 && n < 22; i++) { const x = xs + rn(1.5, 26), z = rn(-80, -8); if (!land(x, z) || !far(x, z, 4)) continue; kk.person(x, z, rn(6.3), { into, pose: Rk() < .65 ? 'run' : Rk() < .5 ? 'watch' : 'stand', phase: rn(3) }); n++; }
        // the walk: benches, lamps, a bin, a dropped bicycle, a pushchair's worth of bags
        for (const z of [-74, -50, -34, -18]) { if (land(xs + 2.6, z)) { kk.bench(xs + 2.6, z, PI / 2); kk.lamp(xs + 1.6, z + 4, PI / 2, 5.5, '#2b3a33', 1); } }
        if (land(xs + 3, -44)) { kk.bin(xs + 3, -44); kk.bike(xs + 4.5, -46.5, 1.2, '#2f5d8a', 1.35); kk.bags(xs + 5.5, -52, 3); }
        // paper off the lab's desks, leaves and a flock of gulls, all held in the air
        kk.small();
        for (let i = 0; i < 140; i++) { const x = xs + rn(0, 24), z = rn(-72, -30), y = .3 + Rk() * 9; if (far(x, z, 2.5)) kk.add('paint', 'quad', kk.pick(['#f2efe6', '#e8e4d8', '#dfe6ee']), x, y, z, .21, 1, .3, rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
        for (let i = 0; i < 90; i++) { const x = xs + rn(0, 20), z = rn(-70, -30), s2 = rn(.08, .14); if (far(x, z, 2.5)) kk.add('paint', 'tri', kk.pick(['#5a6a3a', '#7a7a44', '#8a6a3a']), x, .2 + Rk() * 6, z, s2, 1, s2, rn(-1.5, 1.5), rn(6.3), rn(-1.5, 1.5)); }
        for (let i = 0; i < 26; i++) { const x = xs + rn(-30, 14), z = rn(-50, 10), y = rn(5, 22), ry = rn(6.3), fl = rn(.2, .7); kk.push(x, y, z, ry); for (const sd of [-1, 1]) kk.add('matte', 'tri', i % 4 ? '#e9ebee' : '#6f7479', sd * .28, 0, 0, .62, 1, .3, 0, sd * PI / 2, sd * fl); kk.add('matte', 'ball', '#e9ebee', 0, -.05, 0, .12, .1, .34); kk.pop(); }
        kk.big();
        kk.leaves(jx, jz, 9, 120, ['#5a6a3a', '#7a7a44', '#8a6a3a', '#4a5a34']); kk.papers(jx + 3, jz - 2, 7, 26);
        kk.finish('roosevelt still', site);
        STK.hold(S);
      }
      return;
    }
    await SC._h.pause();
    // Way in and out of the wing through the gap left by the cut west roof slope; into the lab from above its open trusses.
    const ENTRY = [toW(-14, 30, -125), toW(0, 8, -118), 48], LAB_UP = [toW(-12, 24, -50), toW(-1.5, 2, -57.6), 46];
    beats(S, [[0, WIDE], [11, WIDE], [17, ENTRY], [21, WING_B], [32, WING_B], [36, ENTRY], [40, LAB_UP], [44, LAB_B], [54, LAB_B], [58, LAB_UP], [65, UES], [75, UES], [84, WIDE]]);
  } };
  // Static parts drawn merged once built (scenes.js batchScene); this entry replaces the shared wrapper.
  { const d = SC.roosevelt, f = d.build; d.build = async function (S, D) { await f.call(this, S, D); await SC._h?.pause?.(true); SC._h?.batchScene?.(S); }; }
})();
