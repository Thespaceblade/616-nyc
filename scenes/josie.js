// 616 NYC • Daredevil: Born Again, season 1, episode 1 (2025): last call at Josie's.
// The show gives Josie's address as the corner of Eleventh Avenue and 48th Street (episode 8). The bar
// is hand-built on the north-east corner: a four-storey brick walk-up with the bar on the ground floor,
// seen through its windows, and two walk-ups beside it on the lot it replaces. The moment: Foggy has
// been shot on the sidewalk from the roof across 48th Street; Karen holds him; Daredevil, at the end of
// the fight up the stairwell, has just thrown Bullseye off the roof; Cherry comes out of the roof door.
// Uses the Hell's Kitchen kit (window.HK) from scenes/kitchen.js. Local frame: +x east along 48th St,
// +z south along Eleventh Avenue, origin at the intersection (OSM node), y up.
(() => {
  'use strict';
  const { T, std, rng, C } = K;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const I_JOSIE = [-254.8, -289.5];   // Eleventh Avenue x West 48th Street in data 'kitchen' metres
  // Josie's footprint and the hand-built block around it (the real lot here is a low 1984 building)
  const X0 = 12.8, X1 = 28.8, Z0 = -30.2, Z1 = -10.2, GH = 4.4, ST = 3.1, NF = 4, H = GH + ST * (NF - 1), TOP = H + .9;
  const BLOCK = [12.8, 42.6, -49.5, -10.2];

  SC._h.P.hkJosie = {
    sky: { top: '#020307', mid: '#1c2230', bot: '#0d0f15', stars: .25, sun: [.4, .35, .55], sunCol: '#121a28', fog: '#1d2230', near: 90, far: 1300 },
    li: { sky: '#33405e', ground: '#140f0b', hemi: .22, sunCol: '#8aa0d6', sun: .32, dir: [.4, .7, .5] }, lit: 1.5, exp: 1.2, wet: true,
  };

  function neonScript(str, col, W = 1024, H = 320, font) {
    return HK.label(str, { W, H, draw: (g) => {
      g.font = font || `italic bold ${Math.floor(H * .62)}px "Brush Script MT", "Snell Roundhand", cursive`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 10; g.strokeText(str, W / 2, H * .55);
      g.shadowBlur = 8; g.lineWidth = 4; g.strokeStyle = '#fff3f0'; g.strokeText(str, W / 2, H * .55);
    } });
  }

  function josie(A, k, R) {
    const M = A.M, brick = '#7a3527', paint = '#141a17', wood = '#3a2416', trimC = '#cfc4b0';
    const W = X1 - X0, Dp = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    // upper storeys: solid walk-up from the ground-floor ceiling up, windows on both street faces
    HK.walkup(A, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: NF, ground: GH, storey: ST, solidFrom: GH, brick, trim: trimC, seed: 48, lit: .34,
      bulk: [24.5, -17], bulkOpen: true, ac: 2,
      faces: [{ side: 's', shop: false, bays: 6, escape: { at: 1.0, span: 2 } }, { side: 'w', shop: false, bays: 7 }] });
    // ground floor shell: back and side walls, ceiling slab
    A.box(brick, X1 - .2, GH / 2, cz, .4, GH, Dp, M.brick);
    A.box(brick, cx, GH / 2, Z0 + .2, W, GH, .4, M.brick);
    A.box('#2a2622', cx, GH - .12, cz, W, .24, Dp, M.matte);
    A.box('#b7ad9a', cx, GH - .26, cz, W - .8, .04, Dp - .8, M.tin);
    A.box('#d9d2c4', cx, .12, cz, W - .4, .1, Dp - .4, M.tile);
    // storefront faces. seg: [from, to, type] along the face from the corner.
    function front(face, segs) {
      const at = (u, out) => face === 's' ? [X0 + u, Z1 + out] : [X0 - out, Z1 - u];
      const ry = face === 's' ? 0 : -half;
      for (const [u0, u1, type] of segs) {
        const u = (u0 + u1) / 2, len = u1 - u0, [x, z] = at(u, 0);
        A.at(x, 0, z, ry, () => {
          if (type === 'pier') { A.box(paint, 0, GH / 2, -.05, len, GH, .5, M.paint); A.box('#0d0f0e', 0, .3, .2, len + .04, .6, .12, M.stone); return; }
          if (type === 'wall') { A.box(brick, 0, GH / 2, -.2, len, GH, .4, M.brick); return; }
          // fascia band over every bay
          A.box(paint, 0, 4.0, .02, len, .8, .3, M.paint); A.box('#0a0b0a', 0, 3.58, .16, len, .06, .06, M.metal);
          if (type === 'door' || type === 'stair') {
            A.box(wood, 0, 1.3, -.12, len - .16, 2.6, .08, M.wood);
            A.box('#ffcf8a', 0, 1.75, -.07, len * .5, .9, .02, type === 'door' ? M.lit : M.glass);
            A.box('#c79a4a', len * .32, 1.2, -.05, .06, .06, .1, M.metal);
            A.box('#1a1512', 0, 2.95, -.1, len - .16, .55, .06, M.glass);
            A.box(paint, 0, 3.3, -.05, len, .12, .3, M.paint);
            if (type === 'door') { A.box('#0f0f0f', 0, .1, .35, len + .4, .2, .7, M.stone); }
            return;
          }
          // display window: bulkhead, glass (or none: shot out), mullion, transom
          A.box(wood, 0, .45, -.05, len, .7, .2, M.wood); A.box('#5a3a22', 0, .82, .05, len, .06, .12, M.wood);
          if (type !== 'broken') A.box('#ffffff', 0, 2.0, -.02, len - .1, 2.3, .02, M.see);
          else for (let i = 0; i < 7; i++) { const a = R() * 6.28, r = .25 + R() * .4, s = (R() * 2 - 1); A.box('#cfe3ea', s * (len / 2 - r) * .9, i % 2 ? 3.0 - R() * .2 : .95 + R() * .2, -.02, r, .18 + R() * .25, .01, M.see, 0, 0, a); }
          A.box(paint, 0, 2.0, 0, .08, 2.3, .1, M.paint);
          A.box(paint, 0, 3.17, 0, len, .08, .14, M.paint);
          for (let i = 0; i < 4; i++) A.box('#ffe2b0', -len / 2 + len / 8 + i * len / 4, 3.38, -.03, len / 4 - .08, .3, .02, M.lit);
          A.box(paint, 0, .86, 0, len, .06, .14, M.paint); A.box(paint, 0, 3.12, 0, len, .06, .12, M.paint);
        });
      }
    }
    front('w', [[0, .8, 'pier'], [.8, 5.4, 'win'], [5.4, 6.2, 'pier'], [6.2, 10.8, 'win'], [10.8, 11.6, 'pier'], [11.6, 16.2, 'win'], [16.2, 17, 'pier'], [17, 20, 'wall']]);
    front('s', [[0, .8, 'pier'], [.8, 2.1, 'door'], [2.1, 2.7, 'pier'], [2.7, 7.1, 'win'], [7.1, 7.9, 'pier'], [7.9, 12.3, 'broken'], [12.3, 13.1, 'pier'], [13.1, 14.4, 'stair'], [14.4, 16, 'pier']]);
    // signs: red neon script on the fascia over both faces, a "BAR" blade with bulbs at the corner
    const josieNeon = neonScript("Josie's", '#ff2a2a');
    A.at(X0 + 7, 0, Z1, 0, () => A.card(josieNeon, 0, 4.0, .2, 4.4, 1.38, { lit: true, add: true }));
    A.at(X0, 0, Z1 - 9, -half, () => A.card(josieNeon, 0, 4.0, .2, 4.4, 1.38, { lit: true, add: true }));
    A.at(X0 - .1, 0, Z1 + .1, PI / 4, () => {
      A.box('#121212', 0, 6.3, .6, .12, 2.6, 1.0, M.paint);
      A.rod('#2a2a2a', [0, 7.5, 0], [0, 7.3, 1.1], .02, M.iron); A.rod('#2a2a2a', [0, 5.1, 0], [0, 5.3, 1.1], .02, M.iron);
      for (const s of sides) {
        A.card(HK.label('BAR', { W: 128, H: 384, draw: (g, W, H) => { g.font = 'bold 110px Arial'; g.textAlign = 'center'; g.shadowColor = '#ff3030'; g.shadowBlur = 20; g.fillStyle = '#ff5a4a'; ['B', 'A', 'R'].forEach((c, i) => g.fillText(c, W / 2, 110 + i * 120)); } }), s * .07, 6.3, .6, .8, 2.2, { lit: true, add: true, ry: s * half });
        for (let i = 0; i < 9; i++) A.box('#ffd27a', s * .07, 5.15 + i * .29, .12, .02, .06, .06, M.lit), A.box('#ffd27a', s * .07, 5.15 + i * .29, 1.08, .02, .06, .06, M.lit);
      }
    });
    // window neon: beer signs and OPEN (generic, no brands)
    const bn = (t, col, x, y, z, w, h, ry) => A.at(x, 0, z, ry, () => A.card(HK.label(t, { W: 512, H: 192, ink: col, glow: col, blur: 22, font: 'bold 96px Arial' }), 0, y, 0, w, h, { lit: true, add: true }));
    bn('COLD BEER', '#3fd2ff', X0 + 4.9, 2.6, Z1 - .12, 1.4, .5, 0);
    bn('OPEN', '#ff4060', X0 + 6.2, 1.6, Z1 - .12, .8, .3, 0);
    bn('ON TAP', '#ffd23a', X0 - .12, 2.5, Z1 - 3.2, 1.1, .4, -half);
    bn('LIVE SPORTS', '#62ff8a', X0 - .12, 2.5, Z1 - 13.9, 1.4, .45, -half);
    k.glow('#ff2a2a', 6, X0 + 7, 4.0, Z1 + .5, .55); k.glow('#ff2a2a', 6, X0 - .5, 4.0, Z1 - 9, .55); k.glow('#ff4a3a', 4, X0 + .5, 6.3, Z1 + .5, .5);
    k.light('#ff3a2a', 2.4, 12, X0 + 6, 3.6, Z1 + 2.5);

    // ---------------- the bar inside
    const ix0 = X0 + .4, ix1 = X1 - .4, iz0 = Z0 + .4, iz1 = Z1 - .5;
    A.box('#2b1810', ix1 - .02, .6, cz, .04, 1.1, Dp - 1, M.wood); A.box('#5a1414', ix1 - .02, 2.6, cz, .04, 2.9, Dp - 1, M.matte);
    A.box('#2b1810', cx, .6, iz0 + .02, W - 1, 1.1, .04, M.wood); A.box('#5a1414', cx, 2.6, iz0 + .02, W - 1, 2.9, .04, M.matte);
    // the bar: along the east wall, front panelled, brass rail, top
    const bx = 24.2, bz0 = -27.4, bz1 = -13.2, bl = bz1 - bz0, bzc = (bz0 + bz1) / 2;
    A.box('#3b2213', bx, .58, bzc, .7, 1.0, bl, M.wood);
    for (let z = bz0 + .5; z < bz1; z += 1) A.box('#2a170c', bx - .36, .58, z, .02, .8, .8, M.wood);
    A.box('#6a3d22', bx - .05, 1.12, bzc, .95, .07, bl + .2, M.enamel);
    A.box('#c79a4a', bx - .55, .3, bzc, .04, .04, bl, M.metal);
    A.box('#3b2213', bx, .58, bz0 - .35, .7, 1.0, .7, M.wood);
    for (let i = 0; i < 6; i++) A.cyl('#c9c9c2', bx - .1, 1.32, bz0 + 2 + i * .35, .025, .32, M.metal);
    // back bar: cabinet, mirror, shelves of bottles, register
    A.box('#2b1810', ix1 - .35, .55, bzc, .55, 1.0, bl, M.wood);
    A.box('#3a4a4f', ix1 - .05, 2.2, bzc, .03, 1.6, bl - 1, M.glass);
    for (const y of [1.55, 2.1, 2.65]) {
      A.box('#5a3a22', ix1 - .25, y, bzc, .3, .04, bl - 1, M.wood);
      for (let z = bz0 + .6; z < bz1 - .5; z += .13 + R() * .06) {
        const c = ['#3a6b2a', '#6b3a12', '#d9c27a', '#2a2a2a', '#8a1a1a', '#cfd8dc', '#c08a2a'][R() * 7 | 0], hgt = .22 + R() * .12;
        A.cyl(c, ix1 - .25 + (R() - .5) * .1, y + .02 + hgt / 2, z, .035, hgt, M.glass);
      }
    }
    A.card(neonScript("Josie's", '#ff3030', 1024, 320), ix1 - .08, 3.35, bzc, 2.2, .7, { lit: true, add: true, ry: -half });
    A.box('#1b1b1b', ix1 - .4, 1.25, bz0 + 1.6, .4, .3, .45, M.metal);
    // stools: most still standing, a few knocked flat in the fight
    for (let i = 0; i < 12; i++) {
      const z = bz0 + .6 + i * 1.15, down = i === 3 || i === 7 || i === 8;
      if (!down) { A.cyl('#1a1a1a', bx - .95, .4, z, .03, .8, M.metal); A.cyl('#1a1a1a', bx - .95, .1, z, .2, .03, M.metal); A.cyl('#6a1a14', bx - .95, .82, z, .2, .08, M.matte); }
      else A.at(bx - 1.6, .25, z + .3, R() * 3, () => { A.cyl('#1a1a1a', 0, 0, 0, .03, .8, M.metal, 0, half); A.cyl('#6a1a14', .42, 0, 0, .2, .08, M.matte, 0, half); });
    }
    // booths under the avenue windows
    for (let i = 0; i < 3; i++) {
      const z = -12.8 - i * 5.4 - 1.4;
      A.box('#3a1a12', ix0 + .7, .4, z, .9, .06, 2.2, M.wood); A.box('#2b1810', ix0 + .7, .2, z, .1, .4, .1, M.wood);
      for (const s of sides) { A.box('#5a1810', ix0 + .7, .25, z + s * 1.45, 1.2, .5, .55, M.matte); A.box('#5a1810', ix0 + .7, .8, z + s * 1.7, 1.2, .9, .12, M.matte); }
      A.cyl('#c9a14a', ix0 + .6, .5, z, .04, .14, M.glass); A.cyl('#e8d9a8', ix0 + .85, .48, z + .4, .04, .1, M.glass);
    }
    // pool table with a lamp over it
    A.at(19.2, 0, -24.2, 0, () => {
      A.box('#2a6a3a', 0, .8, 0, 1.3, .05, 2.5, M.matte); A.box('#3b2213', 0, .7, 0, 1.55, .18, 2.75, M.wood);
      for (const s of sides) for (const t of sides) A.box('#2b1810', s * .6, .32, t * 1.2, .14, .64, .14, M.wood);
      for (let i = 0; i < 9; i++) A.oval(['#f2e6c8', '#e0c020', '#2040a0', '#c02020', '#5a1a8a', '#e06a20', '#1a7a3a', '#7a1a1a', '#111'][i], (R() - .5) * 1.0, .855, (R() - .5) * 2.2, .028, .028, .028, M.enamel);
      A.rod('#c9a06a', [.4, .9, -.8], [-.2, .84, 1.2], .012, M.wood);
      A.cyl('#1a4a2a', 0, 2.35, 0, .45, .3, M.matte, 0, 0, A.G.cone); A.box('#fff2c8', 0, 2.2, 0, .5, .02, 1.6, M.lit); A.rod('#111', [0, 2.5, 0], [0, 4.1, 0], .01, M.metal);
    });
    // high-tops near the windows, one on its side; the retirement party's cake and balloons
    for (const [x, z, down] of [[17.5, -12.6, 0], [20.5, -12.4, 1], [17.6, -17.8, 0]]) {
      if (!down) { A.cyl('#2b1810', x, 1.05, z, .38, .05, M.wood); A.cyl('#1a1a1a', x, .55, z, .04, 1.0, M.metal); A.cyl('#1a1a1a', x, .08, z, .25, .04, M.metal); }
      else A.at(x, .38, z, .7, () => { A.cyl('#2b1810', 0, 0, 0, .38, .05, M.wood, half); A.cyl('#1a1a1a', 0, 0, .5, .04, 1.0, M.metal, half); });
    }
    A.cyl('#f2eadc', 17.6, 1.16, -17.8, .18, .14, M.matte); A.cyl('#c8102e', 17.6, 1.24, -17.8, .19, .02, M.matte);
    for (let i = 0; i < 7; i++) { const x = 21.6 + (R() - .5) * .8, y = 3.2 + R() * .6, z = -26.8 + (R() - .5) * .8; A.oval(['#2a5aa8', '#f2f0ea', '#c8102e', '#e0b020'][i % 4], x, y, z, .16, .2, .16, M.enamel); A.rod('#ddd', [x, y - .2, z], [22.6, 1.15, -26.6], .003, M.matte); }
    A.at(cx, 0, iz0 + .05, 0, () => A.card(HK.label('HAPPY RETIREMENT', { W: 1024, H: 128, bg: '#1f3a8a', ink: '#ffffff', font: 'bold 84px Arial' }), 0, 3.45, 0, 4.2, .52));
    // jukebox, framed photos, a door to the back hall and the stairs, open, with light beyond
    A.box('#3a1a12', ix0 + .45, .85, iz0 + .5, .6, 1.7, .9, M.enamel); A.box('#ff9a3a', ix0 + .77, 1.1, iz0 + .5, .02, .8, .6, M.lit); A.box('#40c8ff', ix0 + .77, 1.65, iz0 + .5, .02, .15, .7, M.lit);
    for (let i = 0; i < 8; i++) A.box(['#1a1a1a', '#5a4a3a', '#2a2a2a'][i % 3], ix1 - .03, 3.0 + (i % 2) * .5, -28.5 + i * .25 + (i > 3 ? 13 : 0), .02, .35, .28, M.paint);
    A.box('#120d0a', 19.2, 1.25, iz0 - .02, 1.1, 2.4, .06, M.matte); A.box('#ffd9a0', 19.2, 1.25, iz0 - .3, 1.0, 2.3, .02, M.lit);
    A.at(19.75, 0, iz0 + .4, -1.2, () => A.box(wood, .5, 1.2, 0, 1.0, 2.3, .06, M.wood));
    // pendants and ceiling fans
    for (const [x, z] of [[17, -13.5], [17, -19], [21.5, -16.5], [21.5, -20.5], [17, -27]]) { A.rod('#111', [x, 3.6, z], [x, 4.1, z], .008, M.metal); A.oval('#ffe3b0', x, 3.45, z, .17, .19, .17, M.lit); }
    for (const z of [-15, -22]) { A.cyl('#2a1a12', 20, 3.85, z, .12, .12, M.wood); for (let i = 0; i < 4; i++) A.at(20, 3.8, z, i * half + .3, () => A.box('#3a2416', .45, 0, 0, .7, .02, .16, M.wood)); }
    // glass on the floor inside the shot-out window and out on the sidewalk
    for (let i = 0; i < 40; i++) A.box('#d8eef5', 21 + (R() - .5) * 4.6, .18, -10.2 + (R() - .5) * 2.8, .05 + R() * .12, .006, .04 + R() * .1, M.see, 0, R() * 3);
    k.light('#ffc27a', 2.4, 13, 17, 3.2, -15); k.light('#ffb36a', 2.0, 12, 21.5, 3.2, -23);
  }

  // The walk-ups beside Josie's on the hand-built part of the block.
  function neighbours(A, R) {
    HK.walkup(A, { x0: X1, x1: 42.6, z0: -28.2, z1: Z1, floors: 5, brick: '#f2ede4', brickStyle: 2, trim: '#e4dccb', corniceC: '#3d3a36', seed: 31, lit: .3, ac: 1,
      faces: [{ side: 's', bays: 6, shop: { kind: 'laundry', sign: HK.label('LAUNDROMAT', { W: 512, H: 80, bg: '#1e3f73', ink: '#fff', font: 'bold 52px Arial' }), fascia: '#1e3f73' }, escape: { at: 3, span: 2 } }] });
    HK.walkup(A, { x0: X0, x1: 30, z0: -49.5, z1: Z0, floors: 5, brick: '#9a6a52', brickStyle: 1, trim: '#d4c8b3', seed: 57, lit: .3, tank: [22, -40], ac: 2,
      faces: [{ side: 'w', bays: 8, shop: { kind: 'deli', sign: HK.label('DELI  GROCERY', { W: 768, H: 96, bg: '#c8102e', ink: '#fff', font: 'bold 60px Arial' }), fascia: '#c8102e', awning: '#b8141c' }, escape: { at: 4.5, span: 2 } }] });
    HK.walkup(A, { x0: 30, x1: 42.6, z0: -49.5, z1: -28.2, floors: 3, brick: '#7a5446', brickStyle: 1, seed: 77, faces: [], noBulkhead: true, cornice: false });
  }

  // ---------------- Karen and Foggy: built on the civilian figure, then given their own hair, clothes
  // and build. Faces stay neutral. Pieces are added in the rig's head and trunk frames.
  const CIV_SKIN = ['#d6956e', '#704634', '#bf805d', '#e7b990'];
  const dressGeo = {};
  function dressKit() {
    if (!dressGeo.ball) { dressGeo.ball = K.shared(new T.SphereGeometry(1, 16, 12)); dressGeo.box = K.shared(new T.BoxGeometry()); }
    const mats = {};
    const mat = (col, r = .8, m = 0) => mats[col + r] || (mats[col + r] = std(col, r, m));
    const add = (par, geo, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, r) => {
      const o = new T.Mesh(dressGeo[geo], mat(col, r)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; par.add(o); return o;
    };
    return { add, mat };
  }
  // Karen Page: shoulder-length wavy blonde hair, a knee-length camel wool coat over a dark top.
  function dressKaren(f) {
    const r = f.rig, { add, mat } = dressKit(), hairA = '#cfa86a', hairB = '#b08850', coat = '#7d5c3f', coatD = '#5f4430';
    HK.repaint(f, hex => CIV_SKIN.includes(hex) ? '#edc6a6' : hex === '#301c19' ? hairA : hex === '#282b39' ? coat : null);
    const h = r.head;
    add(h, 'ball', hairA, 0, .088, -.02, .148, .1, .152);
    add(h, 'ball', hairB, .035, .112, .07, .1, .04, .07, 0, 0, .35);
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) add(h, 'ball', i % 2 ? hairB : hairA, sd * (.112 + .012 * i), -.02 - i * .062, -.03 - .012 * i, .046, .078, .082, 0, 0, sd * (i % 2 ? .25 : -.1));
    for (let i = -2; i <= 2; i++) add(h, 'ball', i % 2 ? hairB : hairA, i * .045, -.13 - Math.abs(i) * .01, -.105, .056, .165, .062, 0, 0, i * .08);
    const t = r.trunk;
    const prof = [[.2, -.42], [.192, -.15], [.18, .02], [.176, .15], [.233, .43], [.234, .54], [.146, .615], [.09, .642]].map(([a, b]) => new T.Vector2(a, b));
    const body = new T.Mesh(new T.LatheGeometry(prof, 22), mat(coat, .9)); body.scale.z = .75; body.castShadow = true; t.add(body);
    add(t, 'box', '#24242a', 0, .5, .16, .075, .17, .01);
    for (const sd of [-1, 1]) add(t, 'box', coatD, sd * .07, .5, .158, .055, .22, .014, -.15, 0, sd * .32);
    for (let i = 0; i < 3; i++) add(t, 'ball', '#2a1d14', .045, .3 - i * .14, .148, .012, .012, .008);
    add(t, 'box', coatD, 0, .14, .132, .36, .03, .02);
  }
  // Foggy Nelson: a bigger build, light-brown hair and short beard, charcoal suit, shirt and tie,
  // shot in the chest.
  function dressFoggy(f) {
    const r = f.rig, { add } = dressKit(), hair = '#7b5634', suit = '#3a3a42';
    HK.repaint(f, hex => CIV_SKIN.includes(hex) ? '#e6b896' : hex === '#513227' ? hair : hex === '#323541' ? suit : null);
    r.body.scale.x *= 1.12; r.body.scale.z *= 1.1;
    const h = r.head;
    add(h, 'ball', hair, 0, .092, -.012, .15, .1, .156);
    for (const sd of [-1, 1]) add(h, 'ball', hair, sd * .112, .03, -.03, .045, .08, .09);
    add(h, 'ball', '#6b4a2e', 0, -.085, .05, .112, .075, .1);
    add(h, 'ball', '#6b4a2e', 0, -.032, .112, .058, .018, .024);
    const t = r.trunk;
    add(t, 'ball', suit, 0, .15, .07, .19, .19, .155);
    add(t, 'box', '#e9e7e1', 0, .44, .166, .1, .3, .02);
    add(t, 'box', '#6a1a26', 0, .42, .178, .034, .27, .012);
    for (const sd of [-1, 1]) add(t, 'box', '#2c2c33', sd * .075, .47, .17, .055, .22, .015, -.1, 0, sd * .35);
    add(t, 'ball', '#5c0a10', .03, .27, .2, .085, .1, .03, 0, 0, 0, .3);
    add(t, 'ball', '#4a070c', -.02, .18, .215, .06, .07, .03, 0, 0, 0, .3);
  }

  SC.josie.data = 'kitchen';
  SC.josie.build = async function (S, D) {
    const { base } = SC._h;
    const k = HK.kit(S, D, I_JOSIE), F = k.F, w = F.w;
    await SC._h.pause();
    // Footprints whose centre falls on the hand-built block are left out of the real neighbourhood.
    const inv = new T.Matrix4().copy(F.O).invert(), tmp = new T.Vector3();
    const onBlock = (x, z) => { tmp.set(x, 0, z).applyMatrix4(inv); return tmp.x > BLOCK[0] - .5 && tmp.x < BLOCK[1] + .5 && tmp.z > BLOCK[2] - .5 && tmp.z < BLOCK[3] + .5; };
    const hero = w(20, 0, -10);
    await SC._h.baseA(S, D, 'hkJosie', { shadow: 120, at: hero.toArray(), wet: true, lit: 1.5, filter: (x, z) => !onBlock(x, z), land: { rough: .25, metal: .5, land: '#25272b' } });
    S.near = .2;
    const R = rng(48);
    const A = HK.workshop(S, F.O), M = A.M;
    josie(A, k, R);
    neighbours(A, R);

    await SC._h.pause();
    // ---------------- the street
    const lamps = [[9.3, -17, -half], [31, -5.5, 0], [9.3, 6.2, -half], [-12.6, -14, half]];
    for (const [x, z, ry] of lamps) { HK.streetlamp(A, x, z, ry); const p = new T.Vector3(0, 9.2, 2.75).applyAxisAngle(new T.Vector3(0, 1, 0), ry).add(new T.Vector3(x, 0, z)); k.light('#ffa24a', 2.8, 26, p.x, p.y - .3, p.z); k.glow('#ffad5a', 4.2, p.x, p.y, p.z, .5); }
    HK.streetSign(A, 9.7, -6.1, 'W 48 St', '11 Av', 0);
    HK.hydrant(A, 9.5, -14.5); HK.mailbox(A, 9.6, -24, -half);
    HK.trash(A, 33, -9.6, 8, R); HK.trash(A, 12.3, -31.5, 6, R);
    HK.steamStack(A, S, k, 2.5, -2, R);
    k.steam(S, w(26, 0, -1.5), .9);
    await SC._h.pause();
    // newspaper boxes and a bike rack by the corner
    for (const [i, c] of [[0, '#c8102e'], [1, '#1d4f91'], [2, '#f2f0ea']]) A.box(c, 10.2, .55, -12.4 - i * .6, .45, 1.1, .5, M.paint);
    for (let i = 0; i < 3; i++) A.rod('#888', [10, 0, -34 - i * 1.1], [10, .85, -34.2 - i * 1.1], .03, M.metal);
    await SC._h.pause();
    // parked cars; a cruiser rolling up the avenue, lights going
    const pal = ['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7a7f85'];
    const pc = (x, z, ry) => HK.car(A, x, z, ry, { col: pal[R() * pal.length | 0], type: R() < .3 ? 'suv' : 'sedan', lights: false });
    for (let x = 31; x < 120; x += 5.6 + R() * 1.4) pc(x, -3.9, 0);
    for (let x = 14; x < 120; x += 5.6 + R() * 1.4) if (x < 24 || x > 30) pc(x, 4.0, 0);
    for (let z = -16; z > -120; z -= 5.6 + R() * 1.4) pc(7.4, z, half);
    for (let z = 14; z < 80; z += 5.6 + R() * 1.4) pc(7.4, z, half);
    const flash = [];
    flash.push(...HK.car(A, -2.5, 22, half - .12, { type: 'nypd', col: '#f2f2ee' }));
    flash.push(...HK.car(A, 4.2, -2.6, half + 1.1, { type: 'nypd', col: '#f2f2ee' }));
    k.flash(flash);
    HK.car(A, -6.5, -30, half, { type: 'taxi', col: '#f2c318' });

    await SC._h.pause();
    // ---------------- across 48th Street: Bullseye's nest on the roof of the low building
    const RY = 10.5;
    A.at(21.5, RY, 8.95, 0, () => {
      A.box('#1a1b1d', 0, .32, -.2, .06, .1, 1.05, M.metal); A.box('#1a1b1d', 0, .3, .55, .05, .12, .5, M.metal);
      A.cyl('#141516', 0, .34, -.95, .012, .8, M.metal, half); A.cyl('#141516', 0, .41, -.1, .03, .35, M.metal, half);
      A.rod('#1a1b1d', [0, .3, -.55], [-.15, .0, -.7], .008, M.metal); A.rod('#1a1b1d', [0, .3, -.55], [.15, .0, -.7], .008, M.metal);
      
      for (let i = 0; i < 6; i++) A.cyl('#c9a14a', (R() - .5) * .5, .01, .3 + R() * .4, .006, .05, M.metal, half, R() * 3);
    });
    A.finish();

    await SC._h.pause();
    // ---------------- people
    const P = (x, y, z) => w(x, y, z);
    await SC._h.pause();
    // Foggy, down on the sidewalk outside the door, head in Karen's lap
    HK.pose(S, 'civilian', P(16.1, .3, -7.5), F.ry(-half), { outfit: 'tailored',
      set: (r, f) => { dressFoggy(f); f.rotation.set(-half + .12, F.ry(-half), 0, 'YXZ'); r.arms[0].reach(-.3, .2, .12); r.arms[1].reach(.18, .32, .22); r.legs[1].rotation.x = -.3; r.knees[1].rotation.x = .5; r.head.rotation.x = -.35; r.head.rotation.y = .5; } });
    HK.pose(S, 'civilian', P(18.55, .16, -7.5), F.ry(-half - .1), { outfit: 'mj',
      set: (r, f) => { dressKaren(f); r.body.position.y = -.5; for (const i of [0, 1]) { r.legs[i].rotation.x = .25; r.knees[i].rotation.x = 1.75; r.feet[i].rotation.x = .9; } r.trunk.rotation.x = .78; r.head.rotation.x = .2; r.arms[0].reach(-.16, .02, .5, -1, -1, 0); r.arms[1].reach(.14, -.05, .55, 1, -1, 0); } });
    await SC._h.pause();
    // Bullseye, thrown off the roof, falling past the second floor toward the street behind Karen
    // He goes out over the sidewalk, well clear of the fire escape (x 12.8-18.1), toward the spot behind Karen.
    const by = 5.0;
    const bull = HK.pose(S, 'bullseye', P(21.4, by, -6.5), F.ry(-.3), { pose: 'fall' });
    if (bull) { bull.rotation.set(-1.15, F.ry(-.3), .35, 'YXZ'); S.up(t => { bull.position.y = by + Math.sin(t * 1.1) * .06; }); }
    { const pool = new T.Mesh(new T.CircleGeometry(.5, 20), std('#2a0306', .15, .1)); pool.rotation.x = -half; pool.scale.set(1.3, .8, 1); pool.position.copy(w(17.1, .186, -7.6)); S.add(pool); }
    await SC._h.pause();
    // Daredevil up on the parapet coping, the throw just finished, arms still out over the street
    HK.pose(S, 'daredevil', P(21.4, TOP + .12, -10.4), F.ry(.08), {
      set: r => {
        r.trunk.rotation.x = .62; r.head.rotation.x = .1;
        r.legs[0].rotation.x = .45; r.knees[0].rotation.x = .3; r.feet[0].rotation.x = -.5; r.legs[1].rotation.x = -.55; r.knees[1].rotation.x = .75;
        r.body.position.y = -.1; r.body.position.z = -.05;
        r.arms[0].reach(-.2, .36, .56, -1, -1, 0); r.arms[1].reach(.24, .28, .55, 1, -1, 0);
      } });
    await SC._h.pause();
    // Cherry out of the roof door; a regular in the bar door; the bartender up from behind the bar
    HK.pose(S, 'civilian', P(23.2, H + .06, -15.6), F.ry(-.25), { outfit: 'casual', set: r => { r.arms[1].reach(.26, .4, .35, 1, -1, -.3); r.legs[0].rotation.x = -.3; r.knees[0].rotation.x = .2; } });
    HK.pose(S, 'civilian', P(14.25, .2, -10.6), F.ry(.3), { set: r => { r.arms[0].reach(-.3, .45, .2); r.trunk.rotation.x = .12; } });
    HK.pose(S, 'civilian', P(25.4, .2, -20), F.ry(-half), { outfit: 'tailored', set: r => { r.body.position.y = -.25; r.legs[0].rotation.x = -.7; r.knees[0].rotation.x = 1; r.legs[1].rotation.x = -.7; r.knees[1].rotation.x = 1; r.arms[0].reach(-.2, .3, .4); r.arms[1].reach(.2, .3, .4); } });
    HK.pose(S, 'civilian', P(18.3, .2, -14.8), F.ry(2.4), { pose: 'crouch' });
    await SC._h.pause();
    // roof-door light on Daredevil and Cherry; cold moon fill
    k.light('#ffd8a0', 2.2, 9, 23.5, H + 2, -16.2); k.glow('#ffd8a0', 2, 23.2, H + 1.4, -15.3, .5);
    k.light('#9ab0ff', 2.2, 14, 21, H + 2.5, -6.5);
    k.light('#ffc89a', 1.4, 7, 20.5, 6.8, -4.6);   // street glow catching Bullseye as he falls
    // the street is wet: a glossy sheen over the paving, and the lights streak in it
    // the pavements only: the rain look already wets the roads (look.js)
    k.wet([[8.7, 60, -10.2, -5.2, .175], [8.7, 12.8, -60, -10.2, .175], [8.7, 60, 5.2, 8.1, .175], [-17.5, -12, -60, 40, .175]]);
    const eye = w(-16, 17, 25).toArray();
    k.streak('#ff2a2a', X0 + 7, Z1 + 1.4, .19, 7, 2.6, eye, .8); k.streak('#ff2a2a', X0 - 1.4, Z1 - 9, .19, 6, 2.4, eye, .7);
    k.streak('#ff5a3a', X0 - .6, Z1 + .9, .19, 6, 1.2, eye, .6);
    for (const [x, z] of [[6.55, -17], [31, -2.75], [6.55, 6.2]]) k.streak('#ffa24a', x, z, .07, 11, 2.0, eye, .6);
    k.streak('#ffd9a0', X0 + 4.9, Z1 + 1, .19, 4, 3.2, eye, .25); k.streak('#ffd9a0', X0 - 1, Z1 - 3.1, .19, 4, 3.2, eye, .22);
    k.mist([[18, .6, -6], [26, .5, -3], [6, .6, -8], [3, .6, 4], [12, .6, 14], [30, .6, 2], [-4, .7, -12], [40, .7, -4], [-6, .8, 10], [20, 1.2, 0], [0, 1.4, -20]], '#87909f', 16, .32);

    S.label("Josie's", ...w(X0 + 1, 7.6, Z1 + .5).toArray());
    S.label('Daredevil', ...w(21.4, H + 2.4, -11).toArray());
    S.label('Bullseye, thrown off the roof', ...w(21.4, by + 1.4, -6.5).toArray());
    S.label('Karen with Foggy', ...w(17.5, 1.9, -7.5).toArray());
    S.label("Bullseye's nest across 48th Street", ...w(21.5, RY + 1.2, 9.4).toArray());
    S.label('Eleventh Avenue at West 48th Street', ...w(-4, 3, 26).toArray());

    const Wp = (x, y, z) => w(x, y, z).toArray();
    const keys = [
      { p: Wp(-16, 17, 25), t: Wp(21, 6.5, -9), fov: 42, hold: 11, move: 5 },             // wide: the corner, the roof, the nest
      { p: Wp(20.5, 25, -0.5), t: Wp(21, 7, -9.5), fov: 46, hold: 8, move: 5 },      // the throw: Daredevil at the parapet, Bullseye falling
      { p: Wp(13.4, 1.5, -2.8), t: Wp(19.2, 1.0, -8), fov: 44, hold: 8, move: 5 },        // the sidewalk: Karen and Foggy
      { p: Wp(9.6, 1.75, -19.5), t: Wp(24, 1.5, -19.5), fov: 52, hold: 7, move: 6 },      // through the window into the bar
      { p: Wp(22.15, 11.95, 10.35), t: Wp(19.3, 1.0, -8), fov: 42, hold: 7, move: 6, arc: 2 }, // from the nest across the street
    ];
    S.cam = { p: keys[0].p, t: keys[0].t, fov: keys[0].fov };
    if (K.still) {
      // One frame (the scene is already held on its moment): from the wet roadway of 48th Street at knee height,
      // looking across at the pavement under the bar's neon where she holds him, and up the brick front to the
      // parapet. The street has stopped: people back against the cars, two officers coming over from the cruiser.
      S.camPlanned = true; S.maxPolar = PI * .72; S.still = 4;
      S.cam = { p: Wp(14, .55, -3.1), t: Wp(18.1, 1.05, -8.7), fov: 52 }; S.orbit = { az: [-.35, .35], dist: [.75, 1.7], polar: [1.25, PI * .6] };
      if (innerWidth < 760) S.cam = { p: Wp(12.6, .6, -1.6), t: Wp(17.6, 1.1, -7.6), fov: 52 };   // a phone's upright frame: a step further back so both of them fit across it
      if (window.STK) {
        await SC._h.pause();
        const kk = STK.kit(S, { seed: 4811 }), Rk = kk.R, rn = kk.rnd, at = (x, z) => { const q = w(x, 0, z); return [q.x, q.z]; }, eye = [14, -3.1];
        const toward = (x, z, tx, tz) => F.ry(Math.atan2(tx - x, tz - z));
        // bystanders: kept well back from the two on the pavement, none between them and the camera
        const spots = [[12.2, -9.2, 'watch'], [20.6, -9.3, 'watch'], [22.6, -5.7, 'watch'], [24.2, -6.6, 'stand'], [25.6, -8.4, 'watch'], [23.4, -9.2, 'crouch'], [27.5, -5.9, 'watch'],
          [10.4, -9.4, 'watch'], [9.6, -7.3, 'stand'], [29.5, -7.6, 'run'], [15.6, 5.9, 'watch'], [18.2, 6.3, 'stand'], [26.5, 5.8, 'watch'], [6.2, -5.6, 'watch'], [20.9, 2.6, 'crouch']];
        for (const [x, z, pose] of spots) { const q = at(x, z); kk.person(q[0], q[1], pose === 'run' ? toward(x, z, 40, z) : toward(x, z, 17.4, -7.5) + rn(-.15, .15), { y: z < -5.2 || z > 5.2 ? .18 : 0, pose }); }
        // two officers from the cruiser at the corner, one on the radio by its door
        for (const [x, z, pose] of [[9.2, -3.9, 'run'], [7.3, -1.4, 'gesture']]) { const q = at(x, z); kk.person(q[0], q[1], toward(x, z, 17.4, -7.5), { role: 'cop', pose }); }
        // umbrellas dropped in the road and on the pavement, a spilled bag, a phone lit face-up
        const brolly = (x, z, c, tip) => { const q = at(x, z); kk.push(q[0], 0, q[1], rn(6.3), 1, tip, 0); kk.small(); kk.cone('paint', c, 0, .55, 0, .55, .3, 10); kk.cyl('metal', '#2a2c2e', 0, 0, 0, .012, .86, 5); kk.big(); kk.pop(); };
        brolly(12.6, -6.4, '#16181c', 1.9); brolly(22.2, -4.4, '#7a1f2a', 2.3); brolly(19.6, 1.4, '#1f3a5a', 1.7);
        { const q = at(11.2, -8.9); kk.bags(q[0], q[1], 2, '#5a3a2a'); const q2 = at(19.9, -5.9); kk.glow('#cfe2ff', q2[0], .2, q2[1], .08, .012, .15, 2.2, F.ry(.6)); }
        // the kerb in rain: puddles in the gutter and the road's hollows, litter stuck down wet, a storm grate
        for (const [x, z, a, b] of [[14, -4.6, 2.6, .7], [20.5, -4.4, 3.2, .8], [26, -4.7, 2, .6], [16.5, -1.2, 2.2, 1.4], [12.8, 2.2, 1.8, 1.2], [22, .6, 2.6, 1.5], [9.2, -1.2, 1.6, 1.1], [18.4, 3.4, 2, .9]]) { const q = at(x, z); kk.puddle(q[0], q[1], a, b, F.ry(0)); }
        { const q = at(17, -3); kk.papers(q[0], q[1], 5, 16); const q2 = at(24.5, -4.9); kk.grate(q2[0], q2[1], F.ry(half)); const q3 = at(13.5, -.6); kk.manhole(q3[0], q3[1], 1); const q4 = at(21, -2.2); kk.crack(q4[0], q4[1], 5, F.ry(half + .3)); const q5 = at(11.5, -5); kk.leaves(q5[0], q5[1], 4, 40, ['#3a3426', '#4a3a24', '#2e2a20']); }
        // a sawhorse and cones the officers have dragged out, a bin, a cafe chair knocked over by the door
        { const q = at(28.5, -3.6); kk.barrier(q[0], q[1], F.ry(.2), 'saw'); const c1 = at(26.6, -3.2), c2 = at(30.2, -2.9); kk.trafficCone(c1[0], c1[1]); kk.trafficCone(c2[0], c2[1], 1); const b = at(11.6, -5.8); kk.bin(b[0], b[1]); const cf = at(20.6, -9.4); kk.cafe(cf[0], cf[1], F.ry(1), 1); }
        // rain: fine streaks through the lamps' light between the camera and the bar
        kk.small();
        for (let i = 0; i < 420; i++) { const x = rn(4, 32), z = rn(-10, 6), y = rn(.2, 13); if (Math.hypot(x - eye[0], z - eye[1]) < 1.2) continue; const q = w(x, y, z); kk.add('lit', 'box', '#8fa0b8', q.x, q.y, q.z, .006, rn(.25, .5), .006, .05, 0, .12, .55); }
        for (let i = 0; i < 160; i++) { const x = rn(6, 30), z = rn(-9.5, 5), q = at(x, z); kk.disc('#aab6c8', q[0], q[1], rn(.03, .07), (z < -5.2 ? .2 : .03), 'lit'); }
        kk.big();
        kk.finish('josie still');
        STK.hold(S);
      }
      return;
    }
    HK.loop(S, keys);
  };
})();
