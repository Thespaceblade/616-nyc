// 616 NYC • Thor: Ragnarok (2017). Loki has dropped through a ring of sparks and left only a card:
// 177A Bleecker St. Thor, in a hoodie and jacket with Mjolnir passed off as an umbrella, comes up the
// stoop on a bright afternoon; the doors open on the lamplit foyer and Strange, in blue with the Cloak,
// is already waiting with a sling ring turning in his fingers.
(() => {
  'use strict';
  const { T, std } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI;

  P.thor17 = { ...P.day, sky: { ...P.day.sky, top: '#5584b8', mid: '#d0dce6', bot: '#a7afb5', sun: [-.3, .6, .74], sunCol: '#fff4e0', fog: '#c8d3db', near: 260, far: 2400 },
    li: { ...P.day.li, dir: [-.3, .7, .64], sun: 2.6, hemi: 1.15, sunCol: '#fff2dc' }, lit: .12, exp: 1 };

  SC.thor.data = 'sanctum';
  SC.thor.build = function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, su = (Sx.su0 + Sx.su1) / 2, SAN = SANCTUM.SAN;
    S.streetCut = [[...st(su, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6]];
    base(S, D, 'thor17', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 240, at: [Sx.x, 0, Sx.z] });
    // Bleecker Street is the city's own (districts/greenwich.js); the kerb across from the door is left clear for the camera.
    // The Sanctum comes from the MCU registry, here with its doors open.
    const kerb = st(su - 2.5, 0, Sx.frontS + 1.6);
    K.districts.use(S, D, 'greenwich', { without: ['crowd'], clear: [[kerb[0], kerb[2], 12]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .3, open: true, windowGlow: .03 }) || {}).windowDisc;

    const face = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
    if (window.CH) {
      // Thor on the top step, turned to the open door, the card in one hand and the umbrella in the other
      const tp = Sx.at(-.25, SAN.base, .48), door = Sx.at(0, SAN.base, -2);
      const thor = CH.figure(S, 'thor-street', tp[0], tp[2], { y: tp[1], ry: face(tp, door) + .25, pose: 'hold', scale: 1.06 });
      // umbrella: furled black canopy on a crook handle, ferrule on the step
      const um = new T.Group(); um.position.set(.3, 0, .12); um.rotation.set(.06, 0, -.16); thor.add(um);
      const blk = std('#141518', .55), wood = std('#4a2e1c', .5);
      const shaft = new T.Mesh(new T.CylinderGeometry(.009, .009, .92, 6), std('#2a2b2e', .3, .7)); shaft.position.y = .46; um.add(shaft);
      const can = new T.Mesh(new T.ConeGeometry(.045, .62, 8), blk); can.position.y = .43; can.rotation.x = PI; um.add(can);
      const hk = new T.Mesh(new T.TorusGeometry(.045, .012, 6, 12, PI), wood); hk.position.set(.045, .93, 0); um.add(hk);
      um.traverse(m => { if (m.isMesh) m.castShadow = true; });
      // the card
      const card = new T.Mesh(new T.BoxGeometry(.09, .055, .003), std('#f2ede2', .7)); card.position.set(-.05, 1.08, .3); card.rotation.set(-.9, 0, .1); thor.add(card);
      // Strange in the doorway, Cloak on, a sling ring opening at his raised hand
      const sp = Sx.at(.25, SAN.base, -.9);
      CH.figure(S, 'strange', sp[0], sp[2], { y: sp[1], ry: face(sp, tp) - .1, pose: 'gesture' });
      const rp = Sx.at(.75, SAN.base + 1.35, -.55);
      SANCTUM.sparkRing(S, rp[0], rp[1], rp[2], .32, { ry: Sx.ry });
      // passers-by on both pavements, nobody much interested
      const R = K.rng(17);
      const walkers = [[-14, 3.2], [-9, 2.4], [8, 2.9], [12, 2.1], [19, 3.4], [-20, -14.6], [-4, -15.2], [6, -14.8], [16, -15.4], [25, -14.9]];
      walkers.forEach(([du, dv], i) => {
        const v = dv > 0 ? Sx.frontN - dv : Sx.frontN + dv, [x, , z] = st(su + du, 0, v), dir = R() < .5 ? -1 : 1, [x2, , z2] = st(su + du + dir * 10, 0, v);
        CH.figure(S, 'civilian', x, z, { ry: Math.atan2(x2 - x, z2 - z), pose: i % 4 === 0 ? 'watch' : 'stand', phase: R() * 6, outfit: ['casual', 'tailored', 'student', ''][i % 4] });
      });
    }

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Thompson Street', ...st(151, 14, Sx.frontN - 9));

    // --- camera: down Bleecker from above the street, then across to the stoop, Thor's shoulder, the window
    const aim = Sx.at(0, 7, 3);
    S.cam = cam(st(su - 52, 19, Sx.frontN - 12), aim, 46); S.swing = .1;
    SANCTUM.loop(S, [
      { p: st(su - 2.5, 1.65, Sx.frontS + 1.6), t: Sx.at(0, 8, 0), fov: 64 },      // across the street: the whole front
      { p: Sx.at(-1.9, SAN.base + 1.9, 3.4), t: Sx.at(.2, SAN.base + 1.3, -.8), fov: 48 },  // over Thor's shoulder at the open door
      { p: Sx.at(2.6, 1.7, 7.5), t: Sx.at(0, SAN.win[1], 0), fov: 52 },             // up at the Window of the Worlds
    ]);
  };
})();
