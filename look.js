// 616 NYC — the shared look. One place for what makes a view read as finished:
// film-accurate light presets, a sun shadow fitted to each view, contact shadows,
// and (on desktop) the screen passes: ambient occlusion, sun haze, bloom, grade.
// Load after three.js and before scenes.js.
window.LOOK = (() => {
  const T = THREE, q = new URLSearchParams(location.search), C = v => new T.Color(v);

  // ---------- tier: phones get the light path (small shadow map, no screen passes)
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const pinned = q.get('look');
  const L = {
    tier: pinned === 'lite' || pinned === 'full' ? pinned
      : (innerWidth < 760 || (coarse && Math.min(screen.width, screen.height) < 820)) ? 'lite' : 'full',
    cine: q.get('cine') !== '0', ao: q.get('ao') !== '0', bloom: q.get('bloom') !== '0', blobs: q.get('blobs') !== '0',
    stats: { ms: 0, fps: 0, level: 0 }, scale: 1,
  };

  // ---------- presets. sky/li/lit/exp/wet are what scenes.js base() consumes; the rest drives this module.
  //   soft: shadow penumbra growth per metre between caster and receiver    blob: contact shadow opacity
  //   ao: occlusion strength    bloom: [amount, threshold]    glow: sun haze    env: reflection strength
  //   grade: sat(uration), con(trast), gain and lift (shadow tint) in display space    vig: vignette
  const P = {
    dawn: { sky: { top: '#3b3f78', mid: '#f2a58c', bot: '#5a4a5e', sun: [.86, .07, .3], sunCol: '#ffb48a', fog: '#c49a98', near: 400, far: 3200 },
      li: { sky: '#e9b7b0', ground: '#3a3442', hemi: .85, sunCol: '#ffb58c', sun: 2.1, dir: [.86, .28, .3] }, lit: .8, exp: 1,
      soft: .05, blob: .34, ao: .8, bloom: [.5, 1.7], glow: .5, env: 1, grade: { sat: 1.04, con: 1.03, gain: [1.02, 1, 1.01], lift: [.012, .004, .02] }, vig: .26 },
    morning: { sky: { top: '#4a7db8', mid: '#d3dde6', bot: '#9aa5ad', sun: [.62, .42, .3], sunCol: '#fff0d2', fog: '#c8d2da', near: 500, far: 3600 },
      li: { sky: '#dbe6f2', ground: '#4b453b', hemi: 1.1, sunCol: '#ffeccc', sun: 2.6, dir: [.62, .52, .3] }, lit: .1, exp: 1,
      soft: .04, blob: .3, ao: .85, bloom: [.3, 2.6], glow: .3, env: 1, grade: { sat: 1.04, con: 1.04, gain: [1.01, 1, .99], lift: [0, .003, .01] }, vig: .2 },
    overcast: { sky: { top: '#7c858c', mid: '#b9bec1', bot: '#7e8488', fog: '#b0b5b8', near: 350, far: 2600 },
      li: { sky: '#cfd5d9', ground: '#46443f', hemi: 1.25, sunCol: '#f6f3ea', sun: 1.7, dir: [.38, .72, .4] }, lit: .2, exp: 1,
      soft: .14, blob: .5, ao: 1, bloom: [.25, 2.2], glow: 0, env: .9, grade: { sat: .94, con: 1.05, gain: [1, 1, 1.01], lift: [0, .002, .006] }, vig: .22 },
    midday: { sky: { top: '#4f7fb5', mid: '#cdd8e1', bot: '#9aa4ab', sun: [.5, .55, .35], sunCol: '#fff1d6', fog: '#c3ccd3', near: 500, far: 3600 },
      li: { sky: '#d9e4ef', ground: '#4b4439', hemi: 1.15, sunCol: '#fff0d8', sun: 2.7, dir: [.5, .7, .35] }, lit: .1, exp: 1,
      soft: .035, blob: .3, ao: .85, bloom: [.2, 3.2], glow: .08, env: 1, grade: { sat: 1.05, con: 1.04, gain: [1.01, 1, .99], lift: [0, .003, .01] }, vig: .2 },
    golden: { sky: { top: '#3d5f8a', mid: '#f3c48d', bot: '#7a6a5e', sun: [-.8, .12, .4], sunCol: '#ffcf8a', fog: '#d8b48e', near: 350, far: 2600 },
      li: { sky: '#f6d3a8', ground: '#4a3f33', hemi: .95, sunCol: '#ffc37d', sun: 2.6, dir: [-.8, .35, .45] }, lit: .4, exp: 1,
      soft: .05, blob: .32, ao: .85, bloom: [.42, 2.3], glow: .55, env: 1, grade: { sat: 1.05, con: 1.03, gain: [1.02, 1, .98], lift: [.006, .002, .012] }, vig: .24 },
    dusk: { sky: { top: '#24345c', mid: '#f19a6a', bot: '#5c4652', sun: [-.85, .08, .3], sunCol: '#ffb070', fog: '#b98a7c', near: 400, far: 3000 },
      li: { sky: '#f1b79a', ground: '#3e3640', hemi: .8, sunCol: '#ffb27c', sun: 2.4, dir: [-.85, .3, .3] }, lit: .9, exp: 1,
      soft: .05, blob: .34, ao: .8, bloom: [.5, 1.9], glow: .5, env: 1, grade: { sat: 1.04, con: 1.03, gain: [1.01, 1, 1], lift: [.008, .003, .016] }, vig: .26 },
    night: { sky: { top: '#03050b', mid: '#1a2333', bot: '#0b0f16', stars: 1, sun: [.3, .4, -.6], sunCol: '#1a2233', fog: '#121925', near: 300, far: 2600 },
      li: { sky: '#40507a', ground: '#141210', hemi: .4, sunCol: '#9fb4ff', sun: .55, dir: [.3, .6, -.5] }, lit: 1.7, exp: 1.15,
      soft: .06, blob: .5, ao: .9, bloom: [.85, .85], glow: 0, env: 1, grade: { sat: 1.06, con: 1.05, gain: [1, 1, 1.02], lift: [.002, .004, .012] }, vig: .34 },
    wetNight: { sky: { top: '#04060c', mid: '#1c2534', bot: '#0b0f16', sun: [.3, .4, -.6], sunCol: '#1a2233', fog: '#161d2a', near: 200, far: 2200 },
      li: { sky: '#43527a', ground: '#15130f', hemi: .42, sunCol: '#9fb4ff', sun: .5, dir: [.3, .6, -.5] }, lit: 1.8, exp: 1.2, wet: true,
      soft: .08, blob: .5, ao: .9, bloom: [1.05, .75], glow: 0, env: 1.5, grade: { sat: 1.08, con: 1.06, gain: [1, 1, 1.03], lift: [.002, .005, .014] }, vig: .36 },
    snow: { sky: { top: '#080c18', mid: '#2a3552', bot: '#141a28', sun: [.3, .4, -.6], sunCol: '#222c44', fog: '#27324a', near: 160, far: 1900 },
      li: { sky: '#7f97c9', ground: '#55607a', hemi: .62, sunCol: '#a9c0ff', sun: .6, dir: [.3, .6, -.5] }, lit: 1.6, exp: 1.2,
      soft: .08, blob: .42, ao: .9, bloom: [1, .8], glow: 0, env: 1.2, grade: { sat: 1.02, con: 1.04, gain: [.98, 1, 1.05], lift: [.004, .008, .02] }, vig: .32 },
    smoke: { sky: { top: '#6b7480', mid: '#c9b79c', bot: '#857a6c', sun: [.4, .5, .4], sunCol: '#ffd9a6', fog: '#b5a48c', near: 160, far: 1800 },
      li: { sky: '#dccfba', ground: '#4a4238', hemi: 1.05, sunCol: '#ffd7ac', sun: 1.9, dir: [.4, .6, .4] }, lit: .15, exp: 1,
      soft: .1, blob: .42, ao: .95, bloom: [.4, 2], glow: .7, env: .8, grade: { sat: .86, con: 1.04, gain: [1.03, 1, .96], lift: [.01, .006, 0] }, vig: .3 },
    void: { sky: { top: '#3d4442', mid: '#8e938c', bot: '#454845', fog: '#7d8279', near: 250, far: 2000 },
      li: { sky: '#b5bab0', ground: '#2c2c2a', hemi: 1.1, sunCol: '#e9ecdf', sun: 1, dir: [.3, .8, .3] }, lit: .1, exp: .95,
      soft: .2, blob: .55, ao: 1.1, bloom: [.2, 2.4], glow: 0, env: .6, grade: { sat: .88, con: 1.06, gain: [.99, 1, 1], lift: [0, 0, 0] }, vig: .32 },
    incursion: { sky: { top: '#04070f', mid: '#16263e', bot: '#0a1018', stars: 1, sun: [.3, .4, -.6], sunCol: '#1a2a44', fog: '#101c2c', near: 300, far: 2800 },
      li: { sky: '#3d5c8a', ground: '#10141a', hemi: .45, sunCol: '#a8c4ff', sun: .6, dir: [.3, .6, -.5] }, lit: 1.5, exp: 1.15,
      soft: .06, blob: .5, ao: .9, bloom: [.9, .85], glow: 0, env: 1, grade: { sat: .96, con: 1.07, gain: [.95, 1, 1.07], lift: [0, .006, .02] }, vig: .38 },
    // The Incursion scene shades and hazes itself; it takes the glow pass, a light grade and the vignette.
    incursionOwn: { screen: 1, soft: .06, blob: 0, ao: 0, bloom: [1.5, .22], glow: 0, env: 1, grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: .2 },
    // Kept for scene files that still ask for them by name.
    violet: { sky: { top: '#07040f', mid: '#2b1c3d', bot: '#0d0a14', stars: 1, fog: '#1e1530', near: 250, far: 2000 },
      li: { sky: '#5d4a86', ground: '#120e14', hemi: .45, sunCol: '#b9a6ff', sun: .5, dir: [-.3, .6, .5] }, lit: 1.6, exp: 1.2,
      soft: .06, blob: .5, ao: .9, bloom: [.95, .85], glow: 0, env: 1, grade: { sat: 1.06, con: 1.05, gain: [1.02, .99, 1.05], lift: [.008, 0, .02] }, vig: .36 },
    quantum: { sky: { top: '#123642', mid: '#9cc5c4', bot: '#4c6566', sun: [.4, .5, .4], sunCol: '#e9fff6', fog: '#8fb4b2', near: 400, far: 3000 },
      li: { sky: '#cdeee9', ground: '#36403c', hemi: 1.1, sunCol: '#f4fff6', sun: 2.1, dir: [.5, .7, .3] }, lit: .2, exp: 1,
      soft: .05, blob: .34, ao: .85, bloom: [.4, 2.2], glow: .3, env: 1, grade: { sat: 1, con: 1.04, gain: [.98, 1.01, 1], lift: [0, .008, .008] }, vig: .26 },
    // The whole-city map keeps the sky and sun engine.js gives it; only the passes are tuned here.
    map: { soft: .03, blob: 0, ao: .75, bloom: [.2, 2.6], glow: .3, env: 1, grade: { sat: 1.03, con: 1.03, gain: [1, 1, 1], lift: [0, .002, .008] }, vig: .18 },
  };
  // The names scenes.js used before this module.
  const LEGACY = { day: 'midday', haze: 'smoke', grey: 'overcast', dusk: 'dusk', gold: 'golden', night: 'night', violet: 'violet', quantum: 'quantum', void: 'void' };
  // Each event's film time of day and weather (research dossiers). A scene may override with S.lookAs = '<preset>'
  // before it calls base(), or by passing base() a preset it defined itself.
  const SCENES = {
    today: 'map',
    // Shades, tone-maps and hazes itself: drawn as for the screen, then bloom.
    incursion: 'incursionOwn',
  };
  // Called by scenes.js base(): the preset for this scene, in base()'s own shape.
  // Order: S.lookAs, then a preset the scene defined itself, then this file's default for the scene,
  // then the name the scene passed to base(). The table never changes a scene's time of day.
  function pick(S, pre, own) {
    if (own && own[pre] && !(pre in LEGACY)) {
      const p = own[pre];
      S._pre = p; S.lookName = S.lookAs || (p.look in P ? p.look : undefined);
      return p;
    }
    const name = S.lookAs || SCENES[S.key] || nameAt(S.key) || LEGACY[pre] || 'midday';
    S.lookName = name;
    return S._pre = P[name].sky ? P[name] : P[LEGACY[pre] || 'midday'];
  }
  // The picture each kind of light gets: how hard the key and how low the fill (multipliers on the scene's own
  // sun and sky light), air (distance fades to the sky colour), bloom [amount, threshold in scene light],
  // occlusion depth, grade and vignette.
  const NIGHT = { night: 1, wetNight: 1, snow: 1, incursion: 1, incursionOwn: 1, violet: 1 };
  const CINE = {
    day: { ao: 1.1, bloom: [.22, 4.2], grade: { sat: 1.1, con: 1.1, gain: [1.03, 1, .97], lift: [.012, .008, .004] }, vig: .26 },
    dark: { ao: 1.5, bloom: [.6, 2.4], grade: { sat: 1.12, con: 1.16, gain: [1.04, 1, .95], lift: [0, .012, .03] }, vig: .42 },
    overcast: { ao: 1.3, bloom: [.18, 4.2], grade: { sat: 1, con: 1.1, gain: [1.01, 1, 1], lift: [.006, .006, .008] }, vig: .28 },
    smoke: { air: .8, ao: 1.6, bloom: [.3, 3.4], grade: { sat: .9, con: 1.12, gain: [1.05, 1, .92], lift: [.012, .008, 0] }, vig: .36 },
    void: { ao: 1.7, bloom: [.15, 4.2], grade: { sat: .85, con: 1.14, gain: [.98, 1, 1.01], lift: [0, .004, .008] }, vig: .4 },
    dawn: { air: .3, ao: .8, bloom: [.4, 3], grade: { sat: 1.06, con: 1.04, gain: [1.02, 1, .99], lift: [.014, .006, .006] }, vig: .26 },
    golden: { air: .3, ao: .8, bloom: [.36, 3.2], grade: { sat: 1.06, con: 1.04, gain: [1.02, 1, .99], lift: [.014, .006, .006] }, vig: .26 },
    dusk: { air: .3, ao: .8, bloom: [.42, 2.8], grade: { sat: 1.06, con: 1.04, gain: [1.02, 1, .99], lift: [.014, .006, .006] }, vig: .26 },
    map: { air: .2, ao: 1., bloom: [.15, 4.2], grade: { sat: 1.08, con: 1.08, gain: [1.02, 1, .98], lift: [.008, .006, .006] }, vig: .22 },
    incursionOwn: { air: 0, ao: 0, bloom: [1.5, .22], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: .2 },
  };
  // A film's own cast, where it has one: laid over the preset's grade.
  const FILM = {
    steel: { sat: 1.04, con: 1.16, gain: [1, 1, 1.01], lift: [.004, .006, .014] },          // The Avengers, Age of Ultron: cool, hard daylight
    warm43: { sat: .94, con: 1.11, gain: [1.07, 1.01, .88], lift: [.022, .01, 0] },        // The First Avenger: amber period stock
    tealOrange: { sat: 1.15, con: 1.2, gain: [1.06, 1, .93], lift: [0, .008, .022] },     // street-level nights: sodium against teal
    doom: { sat: .97, con: 1.05, gain: [.97, 1.02, .98], lift: [0, .006, .004] },          // Doomsday: a green cast in the dark
  };
  const FILMS = { battle: 'steel', heist: 'steel', damage: 'steel', ultron: 'steel', rebirth: 'warm43', expo43: 'warm43',
    kitchen: 'tealOrange', josie: 'tealOrange', harlem: 'tealOrange', coney: 'tealOrange', incursion: 'doom' };
  // ---------- one world: a single sun, moon and sky for the whole city
  // Every scene and the whole-city map are the same place at some hour, in some weather. world(t, weather) gives
  // the sun (its real path over New York, 40.7 N), the moon, the sky and haze colours, the fill light and the
  // exposure for that hour; a scene's declared time of day only chooses the hour. t is local clock time in hours
  // and may be animated (LOOK.setTime), so the engine can run the clock while it zooms from the map into a scene.
  const LAT = 40.7 * Math.PI / 180, DECL = 12 * Math.PI / 180, NOON = 13;   // late spring; solar noon about 1 pm
  const MOON = new T.Vector3(.3, .6, -.5).normalize();
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  // x east, y up, z south
  function sunDir(t, out = new T.Vector3()) {
    const H = (t - NOON) * 15 * Math.PI / 180;
    return out.set(-Math.cos(DECL) * Math.sin(H), Math.sin(LAT) * Math.sin(DECL) + Math.cos(LAT) * Math.cos(DECL) * Math.cos(H),
      -(Math.cos(LAT) * Math.sin(DECL) - Math.sin(LAT) * Math.cos(DECL) * Math.cos(H))).normalize();
  }
  // Colour keys against the sun's elevation in degrees: night, dusk, golden hour, day.
  // The golden key is the front-page hero's light (the old 'dusk' rig, sun 18 degrees up): every day scene leans to it as its sun drops.
  const KEYS = [-8, 3, 18, 32], AIR = KEYS;
  const TABLE = {
    top: ['#03050b', '#1c2850', '#24345c', '#4f7fb5'], mid: ['#1a2333', '#e8825a', '#f19a6a', '#bdd0e4'], bot: ['#0b0f16', '#4c3a48', '#5c4652', '#9aa4ab'],
    fog: ['#121925', '#96746e', '#b98a7c', '#b9c8d8'], disc: ['#1a2233', '#ff9a5c', '#ffb070', '#fff1d6'],
    sun: ['#ff8f4d', '#ff9a5c', '#ffb27c', '#fff0dc'], sky: ['#3d4f82', '#d99c98', '#f1b79a', '#dde3ec'], ground: ['#17130f', '#3e3238', '#3e3640', '#5c4e40'],
  };
  const NUM = { hemi: [.3, .6, .8, .95], exp: [1.1, 1, 1, 1], key: [0, 1.7, 2.4, 2.9] };
  const GREY = { top: '#7c858c', mid: '#b9bec1', bot: '#7e8488', fog: '#b0b5b8', sky: '#c2cfde', ground: '#57534c', sun: '#f3f0e8' };
  // Colours are made on first use: lib.js switches three's colour management on after this file has loaded.
  const BROOD = { top: '#283140', mid: '#5c646d', bot: '#262b33', fog: '#70757a', sky: '#8796ad', ground: '#3a3531', sun: '#ffc581' };
  const tc = {}; let SMOKE, SNOWSKY, SNOWFOG, RAINFOG, BLACK;
  function colours() {
    for (const k in TABLE) tc[k] = TABLE[k].map(h => new T.Color(h)); for (const k in GREY) GREY[k] = new T.Color(GREY[k]);
    SMOKE = new T.Color('#bfb19b'); for (const k in BROOD) BROOD[k] = new T.Color(BROOD[k]); SNOWSKY = new T.Color('#7f97c9'); SNOWFOG = new T.Color('#27324a'); RAINFOG = new T.Color('#161d2a'); BLACK = new T.Color(0);
  }
  function keyAt(e, K = KEYS) { let i = 0; while (i < K.length - 2 && e > K[i + 1]) i++; return [i, ss(K[i], K[i + 1], e)]; }
  const SUNLIT = { sun: 1, disc: 1 };
  const WEATHER = { clear: {}, overcast: { overcast: 1 }, broken: { overcast: .5 },
    brooding: { overcast: .3, brood: 1 },   // a broken storm sky: slate to near black away from the sun, gold low toward it (the village's ship)
    rain: { rain: 1 }, snow: { snow: 1 }, smoke: { smoke: 1 } };
  function world(t, wx, out) {
    if (!BLACK) colours();
    const w = out || { sunDir: new T.Vector3(), keyDir: new T.Vector3(), sun: new T.Color(), sky: new T.Color(), ground: new T.Color(),
      top: new T.Color(), mid: new T.Color(), bot: new T.Color(), fog: new T.Color(), disc: new T.Color() };
    const x = typeof wx === 'string' ? WEATHER[wx] || {} : wx || {}, oc = x.overcast || 0, rain = x.rain || 0, snow = x.snow || 0, smoke = x.smoke || 0, brood = x.brood || 0;
    sunDir(t, w.sunDir);
    const e = Math.asin(w.sunDir.y) * 180 / Math.PI, [si, sk] = keyAt(e), [i, k] = keyAt(e, AIR), day = ss(-6, 6, e);
    for (const n in tc) { if (SUNLIT[n]) w[n].copy(tc[n][si]).lerp(tc[n][si + 1], sk); else w[n].copy(tc[n][i]).lerp(tc[n][i + 1], k); }
    w.t = t; w.weather = { overcast: oc, rain, snow, smoke }; if (brood) w.weather.brood = brood; w.elevation = e; w.day = day;
    w.hemi = NUM.hemi[i] + (NUM.hemi[i + 1] - NUM.hemi[i]) * k; w.exposure = NUM.exp[i] + (NUM.exp[i + 1] - NUM.exp[i]) * k;
    const sunI = (NUM.key[si] + (NUM.key[si + 1] - NUM.key[si]) * sk) * ss(-1.5, 3, e), moonI = .95 * ss(-2, -8, e);
    w.moon = moonI >= sunI; w.keyDir.copy(w.moon ? MOON : w.sunDir); w.key = Math.max(sunI, moonI);
    if (w.moon) { w.sun.set('#8fa9ff'); w.disc.set('#1a2233'); }
    w.stars = (1 - day) * (1 - oc) * (1 - rain) * (1 - snow);
    // Weather lies over the same sky.
    if (oc) { const g = oc * day; for (const n of ['top', 'mid', 'bot', 'fog', 'sky', 'ground', 'sun']) w[n].lerp(GREY[n], g * (n === 'sun' ? .8 : 1));
      w.key *= 1 - .42 * oc * day; w.hemi *= 1 + .3 * oc * day; w.disc.lerp(BLACK, oc); }
    if (brood) { const g = brood * day; for (const n in BROOD) w[n].lerp(BROOD[n], g * (n === 'sun' ? .7 : .85)); w.key *= 1 + .18 * g; w.hemi *= 1 - .2 * g; }
    if (smoke) { w.fog.lerp(SMOKE, .8 * smoke * day); w.mid.lerp(SMOKE, .6 * smoke * day); w.key *= 1 - .15 * smoke; }
    if (rain) { w.fog.lerp(RAINFOG, rain * (1 - day)); w.exposure *= 1 + .04 * rain; }
    if (snow) { w.sky.lerp(SNOWSKY, snow * (1 - day)); w.fog.lerp(SNOWFOG, snow * (1 - day)); w.hemi *= 1 + .75 * snow * (1 - day); }
    return w;
  }
  // The hour a declared preset stands for; a scene with a sun gets the hour whose sun sits where its own did.
  const HOUR = { midday: [10.6, 'clear'], morning: [9.4, 'clear'], dawn: [6.4, 'clear'], golden: [17.3, 'clear'], dusk: [18.1, 'clear'], night: [23, 'clear'],
    wetNight: [23, 'rain'], snow: [23, 'snow'], overcast: [13, 'overcast'], smoke: [14.5, 'smoke'], void: [13, 'overcast'], violet: [23, 'clear'],
    quantum: [10.6, 'clear'], incursion: [23, 'clear'], map: [17.2, 'clear'] };
  // Each event's hour and weather in its film (research dossiers; "night" is one hour for all, so every night matches).
  const N = 23;
  const TIMES = {
    today: [17.2, 'clear'], sanctumToday: [18.1, 'clear'],            // the site's own present: late golden light (owner's choice, sanctum.md)
    rebirth: [17.6, 'clear'], expo43: [N, 'clear'],                    // 1943: late afternoon; the Stark Expo at night
    expo: [N, 'clear'], harlem: [N, 'clear'], coney: [N, 'clear'], liberty: [N, 'clear'], rockefeller: [N, 'snow'], ultron: [N, 'clear'],
    kitchen: [N, 'rain'], josie: [N, 'rain'],                          // josie.md: night, wet street; both builders rain
    times: [14, 'overcast'],                                           // times.md: daytime, bright overcast, dry
    battle: [14.6, 'clear'], heist: [14.6, 'clear'], centralpark: [12.2, 'clear'], damage: [14.5, 'smoke'],
    sanctum: [13, 'overcast'],                                         // sanctum.md: daytime, grey overcast autumn light
    village: [11.5, 'overcast'],                                         // they arrive in the daytime: late morning, flat grey light and dust
    thor: [13, 'clear'], gargantos: [12, 'clear'], queens: [11, 'clear'],
    ferry: [N, 'clear'],                                               // the scene is built for night (scenes/ferry.js); ferry.md line 4 says daytime, sunny: to settle
    bridge: [15.2, 'clear'],                                           // bridge.md: daytime, clear and sunny, afternoon
    grc: [N, 'clear'],                                                 // grc.md and scenes/grc.js: night
    reveal: [18.5, 'clear'],
    dodc: [9.4, 'clear'], roosevelt: [18.6, 'clear'],                  // Brand New Day: the scenes' own declared morning and dusk (time not confirmed, brand-new-day.md)                                           // reveal.md: late afternoon into dusk, clear
  };
  // The preset name (window lights, bloom rules, grade) that goes with a scene's hour and weather.
  function nameAt(key) {
    const tw = TIMES[key]; if (!tw) return null;
    if (key === 'today') return 'map';
    const e = Math.asin(sunDir(tw[0]).y) * 180 / Math.PI, wx = tw[1];
    if (e < 0) return wx === 'rain' ? 'wetNight' : wx === 'snow' ? 'snow' : 'night';
    return wx === 'overcast' ? 'overcast' : wx === 'smoke' ? 'smoke' : e < 20 ? 'dusk' : e < 28 ? 'golden' : 'midday';
  }
  // A scene's own preset may say when it is: { tod: 'morning' | 'day' | 'afternoon' | 'golden' | 'dusk' | 'night' | 'dawn', weather }.
  const TOD = { dawn: 6.4, morning: 9.4, day: 12.6, midday: 12.6, noon: 12.6, afternoon: 15.5, golden: 17.3, dusk: 18.5, night: N };
  function declared(pre) { return pre && pre.tod in TOD ? [TOD[pre.tod], pre.weather in WEATHER ? pre.weather : 'clear'] : null; }
  function hourOf(S, look, sun) {
    const [t0, wx] = HOUR[look.name] || HOUR.midday;
    if (NIGHT[look.name] || look.name === 'map' || !sun || sun.intensity < 1) return [t0, wx];
    const d = new T.Vector3().copy(sun.position).sub(sun.target.position).normalize(), v = new T.Vector3();
    let best = t0, err = 1e9;
    for (let t = d.x > 0 ? 5.5 : NOON; t <= (d.x > 0 ? NOON : 20.5); t += .1) { const q = Math.abs(sunDir(t, v).y - d.y); if (q < err) { err = q; best = t; } }
    return [Math.max(6.2, Math.min(19.2, best)), wx];
  }
  let LOOK_world = null;
  const PRACTICAL = 9;                      // lamps, neon, fire, spells, headlights: no brighter than this
  const OWN = { incursion: 1, void: 1 };    // custom sky handling: lights and sky left alone (or set S.lookOwn); same post
  const rigged = new Set(), envs = new Map();
  let pmrem = null;
  function classify(S, sun) {
    if (!sun || sun.intensity < 1) return 'night';
    const pre = S._pre;
    if (pre && pre.sky && !pre.sky.sun) return 'overcast';
    const d = new T.Vector3().copy(sun.position).sub(sun.target.position).normalize();
    return d.y < .42 ? 'golden' : 'midday';
  }
  // Take over a built scene's global lighting; keep its practicals, in one range.
  function normalize(S, look, key) {
    if (S._rigged || !L.cine) return; S._rigged = true;
    const lights = []; S.scene.traverse(o => { if (o.isLight) lights.push(o); });
    for (const o of lights) if ((o.isPointLight || o.isSpotLight) && o.intensity > PRACTICAL) o.intensity = PRACTICAL;
    if (OWN[S.key || key] || S.lookOwn || look.screen) return;
    const sun = findSun(S);
    let hemi = S.hemiLight || lights.find(o => o.isHemisphereLight);
    if (!hemi) { hemi = new T.HemisphereLight('#ffffff', '#444444', 1); S.scene.add(hemi); }
    for (const o of lights) if (o !== sun && o !== hemi && (o.isDirectionalLight || o.isHemisphereLight || o.isAmbientLight)) o.intensity = 0;
    const [t, wx] = TIMES[S.key || key] || declared(S._pre) || hourOf(S, look, sun);
    S._w = { sun, hemi, t, wx: { ...(WEATHER[wx] || {}) }, state: world(t, wx), dist: sun ? sun.position.distanceTo(sun.target.position) : 0 };
    rigged.add(S);
    applyWorld(S, true);
  }
  function applyWorld(S, env) {
    const r = S._w, w = world(r.t, r.wx, r.state), sky = S.skyMesh && S.skyMesh.material.uniforms;
    if (r.sun) { r.sun.intensity = w.key; r.sun.color.copy(w.sun); r.sun.position.copy(r.sun.target.position).addScaledVector(w.keyDir, r.dist); }
    r.hemi.intensity = w.hemi; r.hemi.color.copy(w.sky); r.hemi.groundColor.copy(w.ground);
    S.exposure = w.exposure; if (S._fit) S._fit.dir.copy(w.keyDir);
    if (S.scene.fog) S.scene.fog.color.copy(w.fog);
    // sky.js draws the sky, clouds, haze and weather for this same hour (and gives the reflections); without it, the gradient below.
    if (window.K && K.sky && K.sky.fromWorld && !S.skyOwn) {
      const p = K.sky.fromWorld(w);
      if (S._sky) S._sky.set(p, env); else S._sky = K.sky.apply(S, p);
      if (env && renderer) S.scene.environment = S._sky.env(renderer);
    } else if (sky && sky.a) {
      sky.a.value.copy(w.top); sky.b.value.copy(w.mid); sky.c.value.copy(w.bot); sky.mist.value.copy(w.fog);
      sky.sd.value.copy(w.keyDir); sky.sc.value.copy(w.disc); if (sky.st) sky.st.value = w.stars;
      // Reflections come from the same sky.
      const id = Math.round(r.t * 4) + JSON.stringify(r.wx);
      if (env && renderer && r.env !== id) {
        r.env = id;
        if (!envs.has(id)) {
          pmrem = pmrem || new T.PMREMGenerator(renderer);
          const sc = new T.Scene(), sk = S.skyMesh.clone(); sk.material = sk.material.clone(); sk.material.defines = { ...(sk.material.defines || {}), ENV_SKY: 1 };
          for (const n in sky) sk.material.uniforms[n].value = sky[n].value;
          sc.add(sk);
          const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping;
          envs.set(id, pmrem.fromScene(sc, 0, .1, 5000).texture);
          renderer.toneMapping = tm; sk.material.dispose();
        }
        S.scene.environment = envs.get(id);
      }
    }
    LOOK_world = w;
  }
  // Run the clock: t in hours, weather a name ('clear', 'overcast', 'rain', 'snow', 'smoke') or weights, over dur seconds.
  // With no scene given, every scene on screen follows.
  function setTime(t, weather, dur = 0, S) {
    const wx = weather == null ? null : typeof weather === 'string' ? { ...(WEATHER[weather] || {}) } : weather;
    for (const s of S ? [S] : rigged) {
      const r = s._w; if (!r) continue;
      r.anim = { t0: r.t, t1: t == null ? r.t : t, w0: { ...r.wx }, w1: wx || { ...r.wx }, start: performance.now(), dur: Math.max(0, dur) * 1000 };
      if (!dur) stepWorld(s);
    }
  }
  function stepWorld(S) {
    const r = S._w, a = r && r.anim; if (!a) return;
    const k = a.dur ? Math.min(1, (performance.now() - a.start) / a.dur) : 1, e = k * k * (3 - 2 * k);
    r.t = a.t0 + (a.t1 - a.t0) * e;
    for (const n of ['overcast', 'rain', 'snow', 'smoke', 'brood']) if (n !== 'brood' || a.w0[n] || a.w1[n]) r.wx[n] = (a.w0[n] || 0) + ((a.w1[n] || 0) - (a.w0[n] || 0)) * e;
    if (k >= 1) r.anim = null;
    applyWorld(S, k >= 1);
  }
  function lookOf(S, key) {
    if (S._look) return S._look;
    const name = S.lookAs || SCENES[S.key || key] || nameAt(S.key || key) || S.lookName || classify(S, findSun(S));
    const day = !NIGHT[name];
    const look = { name, air: day ? .18 : .08, ...P[name], ...(CINE[name] || (day ? CINE.day : CINE.dark)) };
    const film = FILM[FILMS[S.key || key]];
    if (film) look.grade = film;
    return S._look = look;
  }
  function findSun(S) {
    if (S.sunLight) return S.sunLight;
    let best = null;
    S.scene.children.forEach(o => { if (o.isDirectionalLight && (!best || o.intensity > best.intensity)) best = o; });
    return best;
  }

  // ---------- shadows: a filter whose penumbra grows with the distance to the caster
  // (crisp where a thing meets the ground, soft at the far end of a long shadow).
  const TAPS = +q.get('taps') || (L.tier === 'full' ? 10 : 5), SEARCH = q.get('search') != null ? +q.get('search') : L.tier === 'full' ? 5 : 0;
  function patchShadowChunk() {
    const chunk = T.ShaderChunk.shadowmap_pars_fragment;
    const a = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
    const g = chunk.indexOf('float getShadow(');
    if (a < 0 || b < a || g < 0 || g > a) return false;
    const helper = `
	bool nycTurned = false;   // set by the light loop: this surface faces away from the light being worked out
	float nycCmp( sampler2D m, vec2 uv, float cmp ) { return step( cmp, unpackRGBAToDepth( textureLod( m, uv, 0. ) ) ); }
	float nycLerp( sampler2D m, vec2 size, vec2 uv, float cmp ) {
		vec2 t = uv * size - .5, f = fract( t ), e = 1. / size, o = ( floor( t ) + .5 ) * e;
		return mix( mix( nycCmp( m, o, cmp ), nycCmp( m, o + vec2( e.x, 0. ), cmp ), f.x ),
			mix( nycCmp( m, o + vec2( 0., e.y ), cmp ), nycCmp( m, o + e, cmp ), f.x ), f.y );
	}
	`;
    const body = `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			// How the receiver's own depth changes across the map, so a wide filter on a surface the sun
			// only grazes does not shade itself.
			vec3 nycDx = dFdx( shadowCoord.xyz ), nycDy = dFdy( shadowCoord.xyz );
			float nycDet = nycDx.x * nycDy.y - nycDx.y * nycDy.x;
			vec2 nycSlope2 = abs( nycDet ) > 1e-12 ? vec2( nycDy.y * nycDx.z - nycDx.y * nycDy.z, nycDx.x * nycDy.z - nycDy.x * nycDx.z ) / nycDet : vec2( 0. );
			float nycZ = shadowCoord.z - min( ( abs( nycSlope2.x ) + abs( nycSlope2.y ) ) * texelSize.x, .0012 );
			float nycN = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
			// shadowRadius carries two numbers: the widest penumbra in texels, and its growth per unit of depth.
			float nycMax = max( floor( shadowRadius / 4096. ), 1.25 ), nycGrow = ( shadowRadius - floor( shadowRadius / 4096. ) * 4096. ) * 16.;
			float nycRad = 1.25, nycHit = 1.;
			// Turned away from the light, the surface gets none of it: whatever the filter found would be multiplied by 0.
			if ( nycTurned ) return 0.;
			#if ${SEARCH} > 0
				float nycGap = 0.; nycHit = 0.;
				for ( int i = 0; i < ${SEARCH}; i ++ ) {
					float fi = float( i ), th = nycN + fi * 2.39996323;
					vec2 o = sqrt( ( fi + .5 ) / ${SEARCH}. ) * vec2( cos( th ), sin( th ) ) * nycMax * .8 * texelSize;
					float dz = nycZ + clamp( dot( nycSlope2, o ), -.002, .002 ) - unpackRGBAToDepth( textureLod( shadowMap, shadowCoord.xy + o, 0. ) );
					if ( dz > 0. ) { nycGap += dz; nycHit += 1.; }
				}
				if ( nycHit > 0. ) nycRad = clamp( nycGrow * nycGap / nycHit, 1.25, nycMax );
			#endif
			if ( nycHit > 0. ) {
				shadow = 0.;
				for ( int i = 0; i < ${TAPS}; i ++ ) {
					float fi = float( i ), th = nycN + fi * 2.39996323;
					vec2 o = sqrt( ( fi + .5 ) / ${TAPS}. ) * vec2( cos( th ), sin( th ) ) * nycRad * texelSize;
					shadow += nycLerp( shadowMap, shadowMapSize, shadowCoord.xy + o, nycZ + clamp( dot( nycSlope2, o ), -.002, .002 ) );
				}
				shadow /= ${TAPS}.;
			} else shadow = nycLerp( shadowMap, shadowMapSize, shadowCoord.xy, nycZ );
			// Ease out at the rim of the fitted volume instead of ending on a line.
			vec2 nycRim = min( shadowCoord.xy, 1. - shadowCoord.xy );
			shadow = mix( 1., shadow, smoothstep( 0., .06, min( nycRim.x, nycRim.y ) ) );
		`;
    T.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, g) + helper + chunk.slice(g, a) + body + chunk.slice(b);
    return true;
  }
  // Materials marked toneMapped: false (signs, glows, neon) were authored as the colour on screen. In the
  // linear scene target they are run through the tone curve backwards, so the last pass lands them where they were.
  // Helpers for colours that were authored for the screen (see patchDisplayChunk).
  const FXPARS = `
    #if defined( NYC_DISPLAY ) \&\& !defined( NYC_FX_PARS )
    #define NYC_FX_PARS
    // A colour meant for the screen, taken back through the tone curve: the exact inverse, kept in gamut,
    // then one step to land its brightest channel where it was asked for.
    vec3 nycFitF( vec3 v ) { return ( v * ( v + .0245786 ) - .000090537 ) / ( v * ( .983729 * v + .432951 ) + .238081 ); }
    vec3 nycUntone( vec3 c ) {
      const mat3 Oi = mat3( .64304, .05927, .00596, .31119, .93144, .06393, .04578, .00929, .93012 );
      const mat3 Ii = mat3( 1.76474, -.14703, -.03634, -.67578, 1.16025, -.16244, -.08896, -.01322, 1.19877 );
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      c = clamp( c, 0., .94 );
      vec3 y = clamp( Oi * c, 0., .97 );
      vec3 a = 1. - .983729 * y, b = .0245786 - .432951 * y, k = - ( .000090537 + .238081 * y );
      vec3 e = max( Ii * ( ( - b + sqrt( max( b * b - 4. * a * k, 0. ) ) ) / ( 2. * a ) ), 0. );
      vec3 r = O * nycFitF( I * e );
      e *= clamp( max( c.r, max( c.g, c.b ) ) / max( max( r.r, max( r.g, r.b ) ), 1e-4 ), .5, 2. );
      return e * ( .6 / NYC_DISPLAY );
    }
    vec3 nycTone( vec3 c ) {
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      return clamp( O * nycFitF( I * ( c * NYC_DISPLAY / .6 ) ), 0., 1. );
    }
    #endif`;
  function patchDisplayChunk() {
    // Fog was authored as a blend on the finished picture. Blending in linear light instead lets a bright haze
    // swamp dark buildings, so the blend is done on a screen-like curve and taken back to linear light.
    T.ShaderChunk.fog_pars_fragment += `
      #if defined( USE_FOG ) && !defined( TONE_MAPPING )
      vec3 nycFogD( vec3 c ) { c = max( c, 0. ) / .6;
        return pow( clamp( ( c * ( c + .0245786 ) - .000090537 ) / ( c * ( .983729 * c + .432951 ) + .238081 ), 0., 1. ), vec3( 1. / 2.2 ) ); }
      vec3 nycFogL( vec3 d ) { vec3 y = min( pow( d, vec3( 2.2 ) ), vec3( .985 ) );
        vec3 a = 1. - .983729 * y, b = .0245786 - .432951 * y, k = - ( .000090537 + .238081 * y );
        return ( - b + sqrt( max( b * b - 4. * a * k, 0. ) ) ) / ( 2. * a ) * .6; }
      #endif`;
    T.ShaderChunk.fog_fragment = T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `#ifdef TONE_MAPPING
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
    #else
      #if defined( NYC_ADD )
        gl_FragColor.rgb *= 1. - fogFactor;
      #elif defined( NYC_BLEND )
        if ( fogFactor > 0. ) gl_FragColor.rgb = nycFogL( mix( nycFogD( gl_FragColor.rgb ), nycFogD( fogColor * gl_FragColor.a ), fogFactor ) );
      #else
        if ( fogFactor > 0. ) gl_FragColor.rgb = nycFogL( mix( nycFogD( gl_FragColor.rgb ), nycFogD( fogColor ), fogFactor ) );
      #endif
    #endif`);
    T.ShaderChunk.common += FXPARS;
    // Effects were authored as blends on the finished picture: "add this much to the screen", "cover this much
    // of the screen". In linear light an add on bright ground is close to a multiply, and a dark veil over a bright
    // sky needs to hide more of it. So these draw premultiplied, with the colour taken back through the tone curve
    // and the destination factor carried in alpha (above one for adds: the target is floating point).
    T.ShaderChunk.tonemapping_fragment = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#elif defined( NYC_ADD ) || defined( NYC_BLEND )
	{ float nycAl = clamp( gl_FragColor.a, 0., 1. ); vec3 nycA = gl_FragColor.rgb;
	  #ifdef NYC_TM
	    nycA = nycTone( nycA );
	  #endif
	  // A dark veil hides more of a bright ground than its alpha says; a mid-grey one does not.
	  // The screen blends in gamma space, so in linear light a thin veil or glow would add far more than it did.
	  // NYC_REF is the brightness of the ground these were drawn over (dark at night, bright by day).
	  float nycD0 = pow( NYC_REF, 2.2 );
	  #ifdef NYC_BLEND
	    // A veil: the same colour, with the coverage that lands one layer over that ground where the screen had it.
	    nycA = clamp( nycA, 0., .94 );
	    float nycCm = max( nycA.r, max( nycA.g, nycA.b ) ), nycDen = nycD0 - nycCm;
	    float nycT = pow( pow( nycCm, 1. / 2.2 ) * nycAl + ( 1. - nycAl ) * NYC_REF, 2.2 );
	    float nycK = mix( nycAl, clamp( ( nycD0 - nycT ) / ( abs( nycDen ) < 1e-4 ? 1e-4 : nycDen ), 0., 1. ), smoothstep( .01, .06, abs( nycDen ) ) );
	    gl_FragColor = vec4( nycUntone( nycA ) * nycK, nycK );
	  #else
	    // A glow: what it added to that ground.
	    nycA = clamp( pow( NYC_REF + pow( clamp( nycA, 0., 1. ), vec3( 1. / 2.2 ) ) * nycAl, vec3( 2.2 ) ) - nycD0, 0., .94 );
	    float nycM = max( nycA.r, max( nycA.g, nycA.b ) );
	    vec3 nycU = max( nycUntone( nycA ) - .0015, 0. );
	    #ifdef NYC_GAIN
	      gl_FragColor = vec4( nycU, 1. + 1.4 * nycM * smoothstep( 0., .15, nycM ) / ( 1. - .8 * nycM ) );
	    #else
	      gl_FragColor = vec4( nycU, 1. );
	    #endif
	  #endif
	}
#elif defined( NYC_DISPLAY )
	gl_FragColor.rgb = nycUntone( gl_FragColor.rgb );
#endif`;
  }

  let renderer = null, soft = false, canPost = false, maxMap = 2048;
  // A point or spot light adds nothing to a fragment beyond its range (legacy falloff: pow(1 - d/range, decay)
  // is 0 there), when its colour is black (lights dimmed to 0, kept so the program does not change) or, for a
  // spot, outside its cone. The loop skips those lights instead of working out their zero: same picture, much
  // less shading in the scenes lit by dozens of small lights.
  function patchLightLoop() {
    let c = T.ShaderChunk.lights_fragment_begin;
    const loopEnd = '\t\tRE_Direct( directLight, geometry, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end';
    // Lights with a shadow (or a spot's light map) keep the full path: their lookups take screen derivatives,
    // which are undefined inside a branch that neighbouring pixels may not take.
    const plain = { point: '( UNROLLED_LOOP_INDEX >= NUM_POINT_LIGHT_SHADOWS )', spot: '( UNROLLED_LOOP_INDEX >= NUM_SPOT_LIGHT_SHADOWS ) && ( NUM_SPOT_LIGHT_MAPS == 0 )' };
    const closeEnd = k => `\t\tRE_Direct( directLight, geometry, material, reflectedLight );\n\t\t#if ${plain[k]}\n\t\t}\n\t\t#endif\n\t}\n\t#pragma unroll_loop_end`;
    const lit = (v, extra) => `\n\t\t#if ${plain[v === 'pointLight' ? 'point' : 'spot']}\n\t\tif ( any( notEqual( ${v}.color, vec3( 0.0 ) ) ) && ( ${v}.distance <= 0.0 || ${v}.decay <= 0.0 || length( ${v}.position - geometry.position ) < ${v}.distance )${extra} ) {\n\t\t#endif`;
    const P = 'pointLight = pointLights[ i ];', Sp = 'spotLight = spotLights[ i ];';
    const iP = c.indexOf(P), iS = c.indexOf(Sp), e1 = c.indexOf(loopEnd, iP), e2 = c.indexOf(loopEnd, iS);
    if (iP < 0 || iS < 0 || e1 < 0 || e2 < 0 || !(iP < e1 && e1 < iS && iS < e2) || physical()) return false;
    c = c.slice(0, e2) + closeEnd('spot') + c.slice(e2 + loopEnd.length);
    c = c.slice(0, iS + Sp.length) + lit('spotLight', ' && dot( normalize( spotLight.position - geometry.position ), spotLight.direction ) > spotLight.coneCos') + c.slice(iS + Sp.length);
    const e1b = c.indexOf(loopEnd, iP);
    c = c.slice(0, e1b) + closeEnd('point') + c.slice(e1b + loopEnd.length);
    c = c.slice(0, iP + P.length) + lit('pointLight', '') + c.slice(iP + P.length);
    T.ShaderChunk.lights_fragment_begin = c;
    return true;
  }
  // A clear coat has a normal of its own, and toon shading lights surfaces past the terminator: both keep the full filter.
  function patchTurned() {
    const at = 'getDirectionalLightInfo( directionalLight, geometry, directLight );', c = T.ShaderChunk.lights_fragment_begin;
    if (c.split(at).length !== 2) return;
    T.ShaderChunk.lights_fragment_begin = c.replace(at, at + `
		#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0 && ! defined( USE_CLEARCOAT ) && ! defined( TOON )
		nycTurned = dot( geometry.normal, directLight.direction ) <= 0.;
		#endif`);
  }
  const physical = () => !!(renderer && renderer.physicallyCorrectLights);
  function init(r) {
    renderer = r;
    const gl = r.getContext(), gl2 = r.capabilities.isWebGL2;
    soft = gl2 && patchShadowChunk();
    if (q.get('lightskip') !== '0') patchLightLoop();
    if (soft && q.get('turned') !== '0') patchTurned();
    r.shadowMap.type = soft ? T.PCFShadowMap : T.PCFSoftShadowMap;
    maxMap = L.tier === 'full' && r.capabilities.maxTextureSize >= 4096 ? 4096 : innerWidth < 760 ? 1024 : 2048;
    canPost = gl2 && !!gl.getExtension('EXT_color_buffer_float');
    if (!canPost) L.tier = 'lite';
    // In the full tier every material writes linear light; the last screen pass does the tone mapping.
    if (L.tier === 'full') { patchDisplayChunk(); r.toneMapping = T.NoToneMapping; }
    L.maxSamples = gl2 ? gl.getParameter(gl.MAX_SAMPLES) : 0;
  }

  // Fit the sun's shadow volume to what this view is looking at, every frame. The radius follows
  // the zoom in steps and the centre moves in whole texels, so the shadows do not swim.
  const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _c = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  function fitShadow(S, cam, target) {
    const d = S._sun; if (!d || !d.castShadow || !target) return;
    const look = S._look, fit = S._fit, sh = d.shadow;
    const dist = cam.position.distanceTo(target);
    let r = Math.max(fit.min, dist * .74);
    r = fit.min * Math.pow(2, Math.ceil(Math.log2(r / fit.min) * 3) / 3);
    r = Math.min(r, fit.max);
    _z.copy(fit.dir); _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
    const texel = 2 * r / sh.mapSize.x;
    _c.copy(target); if (fit.ground) _c.y = Math.min(_c.y, r * .5);
    const sx = Math.round(_c.dot(_x) / texel) * texel, sy = Math.round(_c.dot(_y) / texel) * texel, sz = _c.dot(_z);
    _c.set(0, 0, 0).addScaledVector(_x, sx).addScaledVector(_y, sy).addScaledVector(_z, sz);
    const reach = fit.reach + r;
    d.target.position.copy(_c); d.position.copy(_c).addScaledVector(_z, reach);
    d.target.updateMatrixWorld(); d.updateMatrixWorld();
    const cs = sh.camera;
    if (fit.r !== r) {
      fit.r = r;
      cs.left = -r; cs.right = r; cs.top = r; cs.bottom = -r; cs.near = 5; cs.far = 2 * reach + 100;
      cs.updateProjectionMatrix();
      sh.normalBias = 1.3 * r / sh.mapSize.x;
      sh.bias = -.00002 * 1700 / cs.far;
      // Penumbra, in texels per unit of shadow depth: a slope in metres over the texel size.
      sh.radius = soft ? Math.round(T.MathUtils.clamp(fit.pen / texel, 2.5, 22)) * 4096 + Math.min(4095, Math.round(look.soft * (cs.far - cs.near) / texel / 16)) : 1;
    }
    hold(S, d, texel);
  }
  // The city map's buildings do not move, and from high up a shadow texel is wider than anything that does. There the
  // finished shadow map is kept, and drawn again only when the light's volume or the set of casters changes.
  function hold(S, d, texel) {
    const sh = d.shadow;
    if (S.sunLight || texel < 2) { sh.autoUpdate = true; S._held = null; return; }
    let n = 0; const mix = v => { n = (Math.imul(n, 31) + v) | 0; };
    const note = o => mix((o.visible ? 1 : 0) + (o.castShadow ? 2 : 0) + (o.count || 0) * 4 + o.id * 8);
    for (const o of S.scene.children) { note(o); if (o.visible) for (const c of o.children) note(c); }
    const a = d.position, b = d.target.position, key = [n, a.x, a.y, a.z, b.x, b.y, b.z, S._fit.r].join();
    sh.autoUpdate = false;
    if (key !== S._held || !sh.map) { S._held = key; sh.needsUpdate = true; }
  }

  // ---------- contact shadows: a soft dark patch under every small thing that stands on the ground
  let blobTex = null;
  function blobTexture() {
    if (blobTex) return blobTex;
    const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = Math.abs((i + .5) / n * 2 - 1), y = Math.abs((j + .5) / n * 2 - 1);
      // A rounded box that is full under the body and gone at the rim.
      const d = Math.pow(Math.pow(x, 3) + Math.pow(y, 3), 1 / 3), a = Math.pow(Math.max(0, 1 - d), 1.35) * 1.55;
      const v = Math.min(255, a * 255) | 0, o = (j * n + i) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    blobTex = new T.CanvasTexture(c); blobTex.userData.shared = true;
    return blobTex;
  }
  function contacts(S, look) {
    if (!L.blobs || !look.blob) return;
    const scene = S.scene; scene.updateMatrixWorld(true);
    const boxes = new Map(), tmp = new T.Box3(), inv = new T.Matrix4(), rel = new T.Matrix4();
    // World bounds of the shadow-casting meshes under each node, bottom-up.
    const measure = o => {
      if (!o.visible || o.userData.noContact || o === S.skyMesh || o.isLight || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) return null;
      let b = null;
      if (o.isMesh && o.castShadow && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      }
      for (const c of o.children) { const cb = measure(c); if (cb) b = b ? b.union(cb) : cb.clone(); }
      if (b) boxes.set(o, b);
      return b;
    };
    const prop = (w, d, h, y0) => Math.max(w, d) <= 16 && Math.min(w, d) >= .12 && h >= .3 && h <= 15 && y0 > -.7 && y0 < .75;
    const items = [];
    // The footprint in the node's own frame, so a car parked at an angle gets a patch at that angle.
    const local = o => {
      const out = new T.Box3(); inv.copy(o.matrixWorld).invert();
      o.traverse(m => {
        if (!m.isMesh || m.isInstancedMesh || !m.castShadow || !m.geometry || !boxes.has(m)) return;
        tmp.copy(m.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)); out.union(tmp);
      });
      return out;
    };
    const walk = o => {
      const b = boxes.get(o); if (!b) return;
      const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
      if (o !== scene && prop(w, d, h, b.min.y)) { items.push({ o, box: local(o) }); return; }
      for (const c of o.children) walk(c);
    };
    measure(scene); walk(scene);
    const inst = [];
    scene.traverse(o => {
      if (!o.isInstancedMesh || !o.castShadow || !o.visible || o.userData.noContact || o.count > 5000 || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
      if (Math.max(w, d, h) > 40) return;
      inst.push(o);
    });
    const cap = Math.min(9000, items.length + inst.reduce((n, o) => n + o.count, 0));
    if (!cap) return;
    const geo = new T.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    const mat = new T.MeshBasicMaterial({ color: 0x000000, alphaMap: blobTexture(), transparent: true, opacity: Math.min(.82, look.blob * (L.tier === "full" ? 1.25 : 1)), depthWrite: false, toneMapped: false });
    // Sit just in front of the ground it lies on (the depth buffer is logarithmic, so polygon offset has no effect).
    mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n#ifdef USE_LOGDEPTHBUF_EXT\n vFragDepth = 1. + gl_Position.w * .988;\n#else\n { float nz = gl_Position.z / gl_Position.w; nz -= ( - projectionMatrix[2][2] - nz ) * .01215; gl_Position.z = nz * gl_Position.w; }\n#endif'); };
    mat.customProgramCacheKey = () => 'nyc-blob';
    const mesh = new T.InstancedMesh(geo, mat, cap);
    mesh.name = 'Contact shadows'; mesh.frustumCulled = false; mesh.renderOrder = -6; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.noContact = true;
    const m4 = new T.Matrix4(), m5 = new T.Matrix4(), full = new T.Matrix4(), p = new T.Vector3(), ax = new T.Vector3(), az = new T.Vector3(), ay = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0);
    // Place one patch from a box given in the frame whose world matrix is `m`.
    const put = (i, m, b) => {
      const e = m.elements;
      ax.set(e[0], e[1], e[2]); ay.set(e[4], e[5], e[6]); az.set(e[8], e[9], e[10]);
      const sx = ax.length(), sy = ay.length(), sz = az.length();
      let hx, hz, yaw, y0, tall;
      if (sy > 1e-6 && Math.abs(ay.y) / sy > .92) {
        p.set((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2).applyMatrix4(m);
        hx = (b.max.x - b.min.x) / 2 * sx; hz = (b.max.z - b.min.z) / 2 * sz; yaw = Math.atan2(-ax.z, ax.x); y0 = p.y; tall = (b.max.y - b.min.y) * sy;
      } else {
        tmp.copy(b).applyMatrix4(m); tmp.getCenter(p); y0 = tmp.min.y;
        hx = (tmp.max.x - tmp.min.x) / 2; hz = (tmp.max.z - tmp.min.z) / 2; yaw = 0; tall = tmp.max.y - tmp.min.y;
      }
      // Off the ground the patch thins out and goes.
      const lift = T.MathUtils.clamp(1 - (y0 - .75) / 1.6, 0, 1);
      if (!lift || !prop(hx * 2, hz * 2, tall, Math.min(y0, .7))) { mesh.setMatrixAt(i, zero); return; }
      const k = 1.32 * lift, pad = .14, cx = p.x, cz = p.z;
      m4.makeRotationY(yaw); m4.scale(p.set(hx * k + pad, 1, hz * k + pad));
      m4.setPosition(cx, Math.max(Math.min(y0, .75), 0) + .03, cz);
      mesh.setMatrixAt(i, m4);
    };
    let n = 0;
    for (const it of items) { if (n >= cap) break; it.i = n++; it.sig = sig(it.o.matrixWorld); put(it.i, it.o.matrixWorld, it.box); }
    const groups = [];
    for (const o of inst) {
      if (n + o.count > cap) break;
      const gI = { o, at: n, v: -1 }; groups.push(gI); n += o.count;
    }
    const sync = gI => {
      const o = gI.o; gI.v = o.instanceMatrix.version; gI.w = sig(o.matrixWorld);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m5); full.multiplyMatrices(o.matrixWorld, m5); put(gI.at + i, full, o.geometry.boundingBox); }
    };
    groups.forEach(sync);
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    S.add(mesh); S._blobs = mesh;
    // Follow anything that moves.
    S.up(() => {
      let dirty = false;
      for (const it of items) { if (it.i == null) continue; const s = sig(it.o.matrixWorld); if (s !== it.sig) { it.sig = s; put(it.i, it.o.matrixWorld, it.box); dirty = true; } }
      for (const gI of groups) if (gI.o.instanceMatrix.version !== gI.v || sig(gI.o.matrixWorld) !== gI.w) { sync(gI); dirty = true; }
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    });
  }
  const sig = m => { const e = m.elements; return e[12] * 3.1 + e[13] * 7.7 + e[14] * 13.3 + e[0] * 1.7 + e[8] * 2.9 + e[5]; };

  // ---------- materials
  // Wet asphalt: standing water in the low spots, damp tarmac between, both darker than dry.
  function wet(mat) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.roughness = .5; mat.metalness = 0; mat.envMapIntensity = 1.6; mat.userData.nycWet = 1;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.vertexShader = 'varying vec2 vNycWet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNycWet = ( modelMatrix * vec4( transformed, 1. ) ).xz;');
      sh.fragmentShader = `varying vec2 vNycWet;
        float nycH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float nycV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( nycH( i ), nycH( i + vec2( 1., 0. ) ), f.x ), mix( nycH( i + vec2( 0., 1. ) ), nycH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float nycPool = nycV( vNycWet * .11 ) * .6 + nycV( vNycWet * .37 + 9. ) * .3 + nycV( vNycWet * 1.3 ) * .1;
        nycPool = smoothstep( .5, .62, nycPool );
        roughnessFactor = mix( .3, .03, nycPool );
        diffuseColor.rgb *= mix( .5, .22, nycPool );`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix( .0, .3, nycPool );')
        // Standing water throws back the glow of the street: warm near lamps and shopfronts, cool elsewhere.
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 nycE = normalize( vViewPosition ); float nycG = pow( 1. - clamp( dot( nycE, normal ), 0., 1. ), 3. );
          totalEmissiveRadiance += mix( vec3( .012, .018, .03 ), vec3( .05, .032, .015 ), nycV( vNycWet * .045 + 3. ) ) * nycG * nycPool; }`);
    };
    Object.assign(mat.onBeforeCompile, { batchSafe: true, prev });   // world-space only: K.batch may merge (lib.js)
    mat.customProgramCacheKey = () => key + '-nycWet';
    return mat;
  }
  // Glass in the district facade shader: panes pick up the sky at a glancing angle.
  // `glass` is that shader's pane mask; this text goes in right after it is final.
  const GLASS = `
        #ifdef USE_ENVMAP
        {
          vec3 nycV = normalize( vViewPosition );
          float nycF = pow( 1. - clamp( dot( nycV, normal ), 0., 1. ), 5. );
          totalEmissiveRadiance += getIBLRadiance( nycV, normal, .05 ) * glass * ( .06 + .94 * nycF );
          #if NUM_DIR_LIGHTS > 0
            // The sun in the panes: a tight glint and a broad sheen.
            float nycS = max( dot( reflect( - nycV, normal ), directionalLights[ 0 ].direction ), 0. );
            totalEmissiveRadiance += directionalLights[ 0 ].color * glass * ( pow( nycS, 220. ) * 4. + pow( nycS, 20. ) * .4 );
          #endif
        }
        #endif`;
  function materials(S, look) {
    const seen = new Set();
    // Wet if the preset says so, or if the scene asked base() for wet streets.
    let rainy = !!look.wet;
    if (!rainy) S.scene.traverse(o => { if (o.material && !Array.isArray(o.material) && o.material.userData.nycWet) rainy = true; });
    S.scene.traverse(o => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        if (seen.has(m)) continue; seen.add(m);
        // Scenes that made their ground a dark mirror for rain get the same puddled surface as the roads.
        if (rainy && m.isMeshStandardMaterial && m.metalness >= .4 && m.roughness <= .3 && o.isMesh && !o.isInstancedMesh && o.receiveShadow && !o.castShadow && !m.userData.nycWet) wet(m);
        if (m.isMeshStandardMaterial && !m.userData.keepEnv && look.env !== 1 && m.envMapIntensity === 1) m.envMapIntensity = look.env;
        if (L.tier === 'full' && m !== S._blobMat && !m.userData.nycFx) {
          const own = m.isShaderMaterial, chunk = !own || /tonemapping_fragment/.test(m.fragmentShader || '');
          const fxq = q.get('fx') || 'add,veil,gain', add = m.blending === T.AdditiveBlending && fxq.includes('add'), veil = m.blending === T.NormalBlending && m.transparent && m.depthWrite === false && !m.premultipliedAlpha && fxq.includes('veil');
          const d = {};
          if (chunk && (add || veil)) {
            d[add ? 'NYC_ADD' : 'NYC_BLEND'] = 1; const dark = NIGHT[look.name]; if (add && m.isSpriteMaterial && !dark && fxq.includes('gain')) d.NYC_GAIN = 1; d.NYC_REF = add ? (dark ? (m.isPointsMaterial ? '.2' : '.05') : '.5') : (dark ? '.04' : '.8');   // gain on single large glows only: stacked particles would compound
            if (m.toneMapped !== false) d.NYC_TM = 1;
            m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = add ? T.SrcAlphaFactor : T.OneMinusSrcAlphaFactor;
            m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor;
          }
          if (q.get("dbg") && (add || veil || own)) (window.NYCFXLOG = window.NYCFXLOG || []).push([m.type, +own, +chunk, +add, +veil, m.blending, +m.transparent, +m.depthWrite, o.type, o.geometry && o.geometry.type, Object.keys(m.defines || {}).join("+"), o.renderOrder].join("/"));
          if (!own && m.toneMapped === false || d.NYC_ADD || d.NYC_BLEND) { m.userData.nycFx = 1; m.defines = { ...(m.defines || {}), NYC_DISPLAY: (S.exposure || 1).toFixed(3), ...d }; if (own) m.fragmentShader = FXPARS + "\n" + m.fragmentShader; m.needsUpdate = true; }
        }
      }
    });
  }

  // Once per built scene, before its first frame.
  function finish(S, key) {
    if (S._lookDone) return; S._lookDone = true;
    const look = lookOf(S, key), sun = findSun(S);
    S._sun = sun;
    // Sprites a scene drew to fake bloom: tagged userData.fakeBloom, or a Points cloud named 'Glow'.
    S._fake = []; S.scene.traverse(o => { if (o.userData.fakeBloom || (o.isPoints && o.name === 'Glow')) S._fake.push(o); });
    normalize(S, look, key);
    if (sun) {
      const big = !S.sunLight;   // the whole-city map builds its own sun and never asked for shadows
      if (big) {
        sun.castShadow = true; if (!sun.target.parent) S.scene.add(sun.target);
        // The city tiles are culled by S.cull; three's own test would use the unit box they are instanced from.
        S.scene.traverse(o => { if (o.isInstancedMesh && o.material && o.material.isMeshLambertMaterial) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
      }
      const size = S.sunSize || (big ? 1e9 : 520);
      if (sun.shadow.mapSize.x !== maxMap) { sun.shadow.mapSize.setScalar(maxMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      const dir = sun.position.clone().sub(sun.target.position).normalize();
      S._fit = { dir, min: big ? 60 : 38, max: big ? 16000 : Math.min(size, L.tier === 'full' ? 520 : 270), reach: big ? 2500 : Math.min(size, 520) + 500, ground: true, r: 0, pen: big ? 1e9 : .85 };
    }
    materials(S, look);
    try { contacts(S, look); } catch (e) { console.warn('contact shadows', e); }
  }

  // ---------- screen passes (desktop)
  const tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new T.Mesh(tri, null); quad.frustumCulled = false;
  const pScene = new T.Scene(); pScene.add(quad); pScene.matrixAutoUpdate = false;
  const pCam = new T.Camera();
  const VS = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }';
  const pass = (fragmentShader, uniforms, defines) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const U = v => ({ value: v }), v2 = () => new T.Vector2();
  const mBright = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; uniform float th; varying vec2 vUv;
    vec3 tap( vec2 o ) { vec3 c = texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb;
      #ifdef NYC_SCREEN
        c = clamp( c, 0., 1. ); c = mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) );
      #endif
      return c == c ? min( c, vec3( 60. ) ) : vec3( 0. ); }
    void main() {
      vec3 a = tap( vec2( -1., -1. ) ), b = tap( vec2( 1., -1. ) ), c = tap( vec2( -1., 1. ) ), d = tap( vec2( 1., 1. ) );
      vec4 w = 1. / ( 1. + vec4( max( a.r, max( a.g, a.b ) ), max( b.r, max( b.g, b.b ) ), max( c.r, max( c.g, c.b ) ), max( d.r, max( d.g, d.b ) ) ) );
      vec3 col = ( a * w.x + b * w.y + c * w.z + d * w.w ) / ( w.x + w.y + w.z + w.w );
      float l = max( col.r, max( col.g, col.b ) ), knee = th * .5;
      float s = clamp( l - th + knee, 0., 2. * knee ); s = s * s / ( 4. * knee + 1e-4 );
      gl_FragColor = vec4( col * max( s, l - th ) / max( l, 1e-4 ), 1. );
    }`, { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()), th: U(1) });
  const mDown = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; varying vec2 vUv;
    vec3 tap( vec2 o ) { return texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb; }
    void main() { gl_FragColor = vec4( ( tap( vec2( 0. ) ) * 4. + tap( vec2( -1., -1. ) ) + tap( vec2( 1., -1. ) ) + tap( vec2( -1., 1. ) ) + tap( vec2( 1., 1. ) ) ) / 8., 1. ); }`,
    { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()) });
  const mUp = pass(`uniform sampler2D tSrc, tAdd; uniform vec2 scale, texel, uvMax, scaleAdd, maxAdd; uniform float spread; varying vec2 vUv;
    vec3 tap( vec2 o ) { return texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb; }
    void main() {
      vec3 lo = ( tap( vec2( -2., 0. ) ) + tap( vec2( 2., 0. ) ) + tap( vec2( 0., -2. ) ) + tap( vec2( 0., 2. ) )
        + 2. * ( tap( vec2( -1., -1. ) ) + tap( vec2( 1., -1. ) ) + tap( vec2( -1., 1. ) ) + tap( vec2( 1., 1. ) ) ) ) / 12.;
      gl_FragColor = vec4( texture2D( tAdd, min( vUv * scaleAdd, maxAdd ) ).rgb + lo * spread, 1. );
    }`, { tSrc: U(null), tAdd: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()), scaleAdd: U(v2()), maxAdd: U(v2()), spread: U(.85) });
  const DEPTH = `uniform sampler2D tDepth; uniform vec2 sDepth, mDepth; uniform float logFar; uniform vec2 zLin; uniform vec4 proj;
    float rawDepth( vec2 uv ) { return textureLod( tDepth, min( uv * sDepth, mDepth ), 0. ).x; }
    // View distance from a depth sample: logarithmic depth buffer (logFar > 0), or the standard one.
    float zOf( float d ) { return logFar > 0. ? exp2( d * logFar ) - 1. : zLin.x / ( zLin.y - d ); }
    vec3 posAt( vec2 uv, float z ) { return vec3( ( ( uv * 2. - 1. ) + proj.zw ) * proj.xy * z, -z ); }`;
  const mAO = pass(`${DEPTH} uniform vec2 res; uniform float pxScale; varying vec2 vUv;
    void main() {
      float d = rawDepth( vUv );
      if ( d > .99999 ) { gl_FragColor = vec4( 1. ); return; }
      float z = zOf( d ); vec3 P = posAt( vUv, z );
      vec2 e = 1. / res;
      float zr = zOf( rawDepth( vUv + vec2( e.x, 0. ) ) ), zl = zOf( rawDepth( vUv - vec2( e.x, 0. ) ) );
      float zu = zOf( rawDepth( vUv + vec2( 0., e.y ) ) ), zd = zOf( rawDepth( vUv - vec2( 0., e.y ) ) );
      vec3 dx = abs( zr - z ) < abs( z - zl ) ? posAt( vUv + vec2( e.x, 0. ), zr ) - P : P - posAt( vUv - vec2( e.x, 0. ), zl );
      vec3 dy = abs( zu - z ) < abs( z - zd ) ? posAt( vUv + vec2( 0., e.y ), zu ) - P : P - posAt( vUv - vec2( 0., e.y ), zd );
      vec3 N = normalize( cross( dx, dy ) );
      // About 1.3 m of reach close up, a fixed share of the picture further out, so blocks shade each other from far away too.
      float rpx = clamp( 2.4 * pxScale / z, .03 * pxScale, .1 * pxScale );
      float rw = rpx * z / pxScale;
      float n = fract( 52.9829189 * fract( dot( floor( mod( gl_FragCoord.xy, 4. ) ), vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
      float sum = 0.;
      for ( int i = 0; i < AO_TAPS; i ++ ) {
        float fi = float( i ), th = n + fi * 2.39996323, r = sqrt( ( fi + .5 ) / float( AO_TAPS ) );
        vec2 uv = vUv + r * rpx * vec2( cos( th ), sin( th ) ) * e;
        vec3 v = ( posAt( uv, zOf( rawDepth( uv ) ) ) - P ) / rw;
        float vv = dot( v, v );
        sum += max( dot( v, N ) - .06, 0. ) / ( vv + .08 ) * max( 0., 1. - vv * .55 );
      }
      gl_FragColor = vec4( vec3( clamp( 1. - 1.25 * sum / float( AO_TAPS ), 0., 1. ) ), 1. );
    }`, { tDepth: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()), res: U(v2()), pxScale: U(1) }, { AO_TAPS: 12 });
  const mOut = pass(`${DEPTH}
    uniform sampler2D tColor, tAO, tBloom; uniform vec2 sAO, mAO, eAO, sBloom, mBloom;
    uniform float exposure, bloomK, aoK, sat, con, vig, glowK, fogNear, fogFar, aspect, air; uniform vec3 hazeCol, aoTint;
    uniform vec3 gain, lift, sunV, sunCol, upV;
    varying vec2 vUv;
    vec3 fit( vec3 v ) { vec3 a = v * ( v + .0245786 ) - .000090537, b = v * ( .983729 * v + .4329510 ) + .238081; return a / b; }
    vec3 aces( vec3 c ) {
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      return clamp( O * fit( I * ( c * exposure / .6 ) ), 0., 1. );
    }
    void main() {
      vec2 uvC = min( vUv * sDepth, mDepth );
      vec3 col = texture2D( tColor, uvC ).rgb;
      if ( !( col == col ) ) col = vec3( 0. );
      #ifdef NYC_SCREEN
      // The scene's own shaders finished this colour for the screen: only the glow and the grade are added.
      col = clamp( col, 0., 1. ); col = mix( col / 12.92, pow( ( col + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, col ) );
      #ifdef USE_BLOOM
        vec3 nycB = texture2D( tBloom, min( vUv * sBloom, mBloom ) ).rgb * bloomK;
        col = 1. - ( 1. - col ) * ( 1. - clamp( nycB, 0., 1. ) );
      #endif
      #else
      float d = texture2D( tDepth, uvC ).x, z = zOf( d ), sky = step( .99999, d );
      float far = max( sky, smoothstep( fogNear, fogFar, z ) );
      #ifdef USE_AO
        vec2 a = vUv * sAO;
        float ao = .25 * ( texture2D( tAO, min( a + eAO * vec2( -1., -1. ), mAO ) ).x + texture2D( tAO, min( a + eAO * vec2( 1., -1. ), mAO ) ).x
          + texture2D( tAO, min( a + eAO * vec2( -1., 1. ), mAO ) ).x + texture2D( tAO, min( a + eAO, mAO ) ).x );
        // Light sources are not shaded, and occlusion fades with the haze.
        float l = max( col.r, max( col.g, col.b ) );
        ao = mix( ao, 1., max( far, smoothstep( 1.1, 3., l * exposure ) ) );
        ao = pow( ao, 1.5 * aoK );
        col *= mix( vec3( 1. ), vec3( ao ), aoTint );   // by day the corners stay warm; at night they go cool
      #endif
      // Air: with distance the colour drains and leans to the sky's, well before the fog proper takes over.
      { float t = air * ( 1. - sky ) * smoothstep( fogNear, fogFar, z );
        float lum = dot( col, vec3( .2126, .7152, .0722 ) );
        col = mix( col, vec3( lum ), t * .4 ); col = mix( col, hazeCol * ( .35 + .65 * min( lum / max( dot( hazeCol, vec3( .2126, .7152, .0722 ) ), 1e-3 ), 1.6 ) ), t * .3 ); }
      // Haze toward the sun picks up its colour: on far geometry and in the band of sky at the horizon.
      vec3 ray = normalize( posAt( vUv, 1. ) );
      float s = max( dot( ray, sunV ), 0. ), band = 1. - smoothstep( 0., .12, dot( ray, upV ) );
      col += sunCol * ( pow( s, 5. ) * .16 + pow( s, 40. ) * .32 ) * glowK * mix( smoothstep( fogNear * .5, fogFar, z ), band, sky );
      #ifdef USE_BLOOM
        col += texture2D( tBloom, min( vUv * sBloom, mBloom ) ).rgb * bloomK;
      #endif
      col = aces( col );
      #endif
      col = mix( 12.92 * col, 1.055 * pow( col, vec3( .41666 ) ) - .055, step( .0031308, col ) );
      #ifndef NYC_RAW
      float g = dot( col, vec3( .2126, .7152, .0722 ) );
      col = mix( vec3( g ), col, sat );
      col = ( col - .42 ) * con + .42;
      col = col * gain + lift * ( 1. - col );
      vec2 q = ( vUv - .5 ) * vec2( min( aspect, 1.6 ) / 1.6, .8 );
      col *= 1. - vig * smoothstep( .5, 1.2, length( q ) * 1.6 );
      #endif
      // A grain of noise below one 8-bit step keeps the sky gradient from banding.
      col += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.;
      gl_FragColor = vec4( col, 1. );
    }`, {
    tDepth: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()),
    tColor: U(null), tAO: U(null), tBloom: U(null), sAO: U(v2()), mAO: U(v2()), eAO: U(v2()), sBloom: U(v2()), mBloom: U(v2()),
    air: U(0), hazeCol: U(new T.Color(0)), aoTint: U(new T.Vector3(1, 1, 1)), exposure: U(1), bloomK: U(0), aoK: U(0), sat: U(1), con: U(1), vig: U(0), glowK: U(0), fogNear: U(1), fogFar: U(2), aspect: U(1),
    gain: U(new T.Vector3(1, 1, 1)), lift: U(new T.Vector3()), sunV: U(new T.Vector3(0, 1, 0)), sunCol: U(new T.Color(0)), upV: U(new T.Vector3(0, 1, 0)),
  }, {});

  // Render targets cover the whole canvas; each view uses the corner it needs.
  const LEVELS = 5, R = { w: 0, h: 0 };
  const samplesFor = (W, H) => q.get('msaa') != null ? +q.get('msaa') : Math.min(L.maxSamples || 0, W * H > 2.8e6 ? 2 : 4);
  const sceneTarget = (W, H, samples) => {
    const depth = new T.DepthTexture(W, H, T.UnsignedIntType); depth.minFilter = depth.magFilter = T.NearestFilter;
    return new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples, depthTexture: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
  };
  // A small target of the very kind scenes are drawn into, for drawing them out of sight first (engine.js aside()):
  // the GPU prepares a program anew for each kind of target. The same one until the kind changes.
  let small = null;
  function proxy() {
    const b = renderer.getDrawingBufferSize(v2()), n = samplesFor(Math.max(R.w, b.x), Math.max(R.h, b.y));
    if (small && small.samples !== n) { small.depthTexture.dispose(); small.dispose(); small = null; }
    return small || (small = sceneTarget(16, 16, n));
  }
  function targets(w, h) {
    const buf = renderer.getDrawingBufferSize(v2());
    const W = Math.max(w, buf.x), H = Math.max(h, buf.y);
    if (R.scene && R.w === W && R.h === H) return;
    dispose();
    R.w = W; R.h = H;
    R.scene = sceneTarget(W, H, samplesFor(W, H));
    R.scene.scissorTest = true;
    const mk = (i, type) => { const t = new T.WebGLRenderTarget(Math.ceil(W / (1 << i)), Math.ceil(H / (1 << i)), { type, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); t.scissorTest = true; return t; };
    R.ao = mk(1, T.UnsignedByteType);
    R.down = []; R.up = [];
    for (let i = 1; i <= LEVELS; i++) { R.down.push(mk(i, T.HalfFloatType)); if (i < LEVELS) R.up.push(mk(i, T.HalfFloatType)); }
  }
  function dispose() {
    if (!R.scene) return;
    R.scene.depthTexture.dispose(); [R.scene, R.ao, ...R.down, ...R.up].forEach(t => t.dispose());
    R.scene = null;
  }
  // The used corner of a target at level i (0 = full size) for a view w x h.
  const used = (t, w, h, i) => ({ w: Math.max(1, Math.ceil(w / (1 << i))), h: Math.max(1, Math.ceil(h / (1 << i))), t });
  const setSrc = (u, s, sc, mx, tx) => {
    sc.value.set(s.w / s.t.width, s.h / s.t.height);
    mx.value.set((s.w - .5) / s.t.width, (s.h - .5) / s.t.height);
    if (tx) tx.value.set(1 / s.t.width, 1 / s.t.height);
  };
  function draw(mat, dst) {
    quad.material = mat;
    if (dst) { dst.t.viewport.set(0, 0, dst.w, dst.h); dst.t.scissor.set(0, 0, dst.w, dst.h); }
    renderer.setRenderTarget(dst ? dst.t : null);
    renderer.render(pScene, pCam);
  }

  // The fog and the horizon band are authored as the colour they should have on screen. The scene target is
  // linear light before tone mapping, so work out which linear value lands on that colour.
  const inverse = new Map();
  function sceneLinear(hex, exposure) {
    const key = hex + '|' + exposure; let v = inverse.get(key);
    if (v) return v;
    const c = new T.Color('#' + hex), legacy = T.ColorManagement && T.ColorManagement.legacyMode;
    // With colour management on, three has already taken the hex to linear.
    const lin = [c.r, c.g, c.b].map(x => Math.min(.985, !legacy ? x : x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)));
    const Oi = new T.Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602).invert();
    const Ii = new T.Matrix3().set(.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777).invert();
    const t = new T.Vector3(...lin).applyMatrix3(Oi);
    const un = y => { y = Math.min(Math.max(y, 0), .99); const a = 1 - .983729 * y, b = .0245786 - .432951 * y, cc = -(.000090537 + .238081 * y); return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * cc))) / (2 * a); };
    t.set(un(t.x), un(t.y), un(t.z)).applyMatrix3(Ii).multiplyScalar(.6 / exposure);
    v = new T.Color(Math.max(0, t.x), Math.max(0, t.y), Math.max(0, t.z));
    inverse.set(key, v); return v;
  }

  const keepFog = new T.Color(), keepMist = new T.Color(), m3 = new T.Matrix3(), v3 = new T.Vector3();
  let level = 0, ema = 16, slow = 0, lastT = 0;
  // Hold the frame rate: if a machine cannot keep up, drop the occlusion pass, then the screen passes.
  function govern() {
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (dt < 4 || dt > 250 || document.hidden) return;
    ema += (dt - ema) * .05; L.stats.ms = ema; L.stats.fps = 1000 / ema;
    if (pinned || q.get('bench') || level > 3 || L.tier !== 'full') return;
    slow = ema > 27 ? slow + 1 : Math.max(0, slow - 2);
    // 1: no occlusion pass. 2: no bloom. 3, 4: fewer pixels (engine.js reads state.scale).
    if (slow > 150) { level++; slow = 0; L.stats.level = level; if (level > 2) L.scale = level > 3 ? .6 : .8; }
  }

  // The screen passes' programs, started ahead (engine.js passes()): stand-ins with the same source and defines, kept,
  // so the real passes find their programs built. Without a scene: the passes nearly every scene uses.
  // compile(scene, cam, toCanvas) starts what is in the scene.
  const warmed = new Set();
  function warm(compile, S) {
    if (L.tier !== 'full') return;
    const look = S && (S._look || lookOf(S)), screen = !!(S && (look.screen || S.lookScreen));
    const useAO = L.ao && level < 1 && !screen && (!look || look.ao > 0), useBloom = L.bloom && level < 2 && (!look || look.bloom[0] > 0);
    const list = [[mOut, outDefines(useAO, useBloom, screen), true]];
    if (useAO) list.push([mAO, mAO.defines]);
    if (useBloom) list.push([mBright, screen ? { NYC_SCREEN: 1 } : {}], [mDown, mDown.defines], [mUp, mUp.defines]);
    for (const [m, defines, canvas] of list) {
      const key = m.uuid + JSON.stringify(defines); if (warmed.has(key)) continue; warmed.add(key);
      const twin = new T.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: m.uniforms, defines: { ...defines }, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new T.Mesh(tri, twin), sc = new T.Scene(); mesh.frustumCulled = false; sc.add(mesh);
      compile(sc, pCam, !!canvas);
    }
  }
  function outDefines(useAO, useBloom, screen) {
    const d = q.get('raw') ? { NYC_RAW: 1 } : {}; if (useAO) d.USE_AO = 1; if (useBloom) d.USE_BLOOM = 1; if (screen) d.NYC_SCREEN = 1; return d;
  }

  function render(rdr, S, cam, target, rect) {
    if (S._w && S._w.anim) stepWorld(S);
    const look = S._look || lookOf(S);
    if (!S._lookDone) finish(S);
    fitShadow(S, cam, target);
    if (L.tier !== 'full') { rdr.render(S.scene, cam); return; }
    const dpr = rdr.getPixelRatio(), w = Math.max(1, Math.floor(rect.width * dpr)), h = Math.max(1, Math.floor(rect.height * dpr));
    targets(w, h);
    const full = used(R.scene, w, h, 0), fog = S.scene.fog, sky = S.skyMesh && S.skyMesh.material.uniforms;
    // Scene, in linear light.
    // A scene whose own shaders finish their colour for the screen is drawn exactly as it would be to the canvas.
    const screen = !!(look.screen || S.lookScreen);
    R.scene.isXRRenderTarget = true;   // lets three honour the encoding below; it has no other effect on this target
    R.scene.texture.encoding = screen ? T.sRGBEncoding : T.LinearEncoding;
    if (screen) rdr.toneMapping = T.ACESFilmicToneMapping;
    else {
      if (fog) { keepFog.copy(fog.color); fog.color.copy(sceneLinear(keepFog.getHexString(), S.exposure)); }
      if (sky && sky.mist) { keepMist.copy(sky.mist.value); sky.mist.value.copy(sceneLinear(keepMist.getHexString(), S.exposure)); }
    }
    const useBloom = L.bloom && level < 2 && look.bloom[0] > 0;
    // Halo sprites a scene drew to stand in for bloom give way to the real thing.
    if (S._fake) for (const o of S._fake) o.visible = !useBloom;
    R.scene.viewport.set(0, 0, w, h); R.scene.scissor.set(0, 0, w, h);
    rdr.setRenderTarget(R.scene);
    rdr.render(S.scene, cam);
    if (screen) rdr.toneMapping = T.NoToneMapping;
    else { if (fog) fog.color.copy(keepFog); if (sky && sky.mist) sky.mist.value.copy(keepMist); }
    const auto = rdr.autoClear; rdr.autoClear = false;
    const pe = cam.projectionMatrix.elements, proj = mOut.uniforms.proj.value.set(1 / pe[0], 1 / pe[5], pe[8], pe[9]);
    const logFar = rdr.capabilities.logarithmicDepthBuffer ? Math.log2(cam.far + 1) : 0, zn = cam.near, zf = cam.far;
    const useAO = L.ao && level < 1 && look.ao > 0 && !screen;
    if (useAO) {
      const dst = used(R.ao, w, h, 1), u = mAO.uniforms;
      u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth);
      u.logFar.value = logFar; u.zLin.value.set(zn * zf / (zf - zn), zf / (zf - zn)); u.proj.value.copy(proj); u.res.value.set(dst.w, dst.h); u.pxScale.value = dst.h * .5 * pe[5];
      draw(mAO, dst);
    }
    if (useBloom) {
      let src = full, u = mBright.uniforms;
      u.tSrc.value = R.scene.texture; setSrc(u, src, u.scale, u.uvMax, u.texel); u.th.value = screen ? look.bloom[1] : look.bloom[1] / S.exposure;
      if ((mBright.defines.NYC_SCREEN != null) !== screen) { if (screen) mBright.defines.NYC_SCREEN = 1; else delete mBright.defines.NYC_SCREEN; mBright.needsUpdate = true; }
      const down = R.down.map((t, i) => used(t, w, h, i + 1)), up = R.up.map((t, i) => used(t, w, h, i + 1));
      draw(mBright, down[0]);
      u = mDown.uniforms;
      for (let i = 1; i < LEVELS; i++) { u.tSrc.value = down[i - 1].t.texture; setSrc(u, down[i - 1], u.scale, u.uvMax, u.texel); draw(mDown, down[i]); }
      u = mUp.uniforms; src = down[LEVELS - 1];
      for (let i = LEVELS - 2; i >= 0; i--) {
        u.tSrc.value = src.t.texture; setSrc(u, src, u.scale, u.uvMax, u.texel);
        u.tAdd.value = down[i].t.texture; setSrc(u, down[i], u.scaleAdd, u.maxAdd);
        draw(mUp, up[i]); src = up[i];
      }
    }
    // To the canvas: the engine has already set this view's viewport and scissor.
    const u = mOut.uniforms;
    if ((mOut.defines.USE_AO != null) !== useAO || (mOut.defines.USE_BLOOM != null) !== useBloom || (mOut.defines.NYC_SCREEN != null) !== screen || !mOut.userData.set) {
      mOut.userData.set = true;
      mOut.defines = outDefines(useAO, useBloom, screen); mOut.needsUpdate = true;
    }
    u.tColor.value = R.scene.texture; u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth);
    u.logFar.value = logFar; u.zLin.value.set(zn * zf / (zf - zn), zf / (zf - zn));
    const ao = used(R.ao, w, h, 1), bl = used(R.up[0], w, h, 1);
    u.tAO.value = R.ao.texture; setSrc(u, ao, u.sAO, u.mAO, u.eAO);
    u.tBloom.value = R.up[0].texture; setSrc(u, bl, u.sBloom, u.mBloom);
    u.exposure.value = S.exposure; u.bloomK.value = look.bloom[0] / LEVELS; u.aoK.value = look.ao; if (NIGHT[look.name]) u.aoTint.value.set(1, .97, .9); else u.aoTint.value.set(.88, .95, 1);
    const g = look.grade; u.sat.value = g.sat; u.con.value = g.con; u.gain.value.fromArray(g.gain); u.lift.value.fromArray(g.lift);
    u.vig.value = look.vig; u.aspect.value = w / h;
    u.air.value = fog && L.cine ? look.air : 0; if (fog) u.hazeCol.value.copy(sceneLinear(fog.color.getHexString(), S.exposure));
    u.fogNear.value = fog ? fog.near : 1e6; u.fogFar.value = fog ? fog.far : 2e6;
    m3.setFromMatrix4(cam.matrixWorldInverse);
    if (sky && sky.sd && look.glow) { u.sunV.value.copy(sky.sd.value).applyMatrix3(m3).normalize(); u.sunCol.value.copy(sky.sc.value); u.glowK.value = look.glow; }
    else u.glowK.value = 0;
    u.upV.value.set(0, 1, 0).applyMatrix3(m3).normalize();
    draw(mOut, null);
    rdr.autoClear = auto;
  }

  // Milliseconds for one full frame of a view with the GPU drained, for the performance report.
  function bench(S, cam, target, rect, n = 40) {
    const gl = renderer.getContext(), px = new Uint8Array(4);
    render(renderer, S, cam, target, rect); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { if (S.cull) S.cull(cam); render(renderer, S, cam, target, rect); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return (performance.now() - t0) / n;
  }

  return { P, SCENES, LEGACY, pick, lookOf, init, finish, render, warm, proxy, govern, wet, GLASS, bench, state: L, get level() { return level; },
    world: (t, weather) => world(t, weather), sunDir, setTime, get now() { return LOOK_world; },
    // engine.js, when it lets a scene go: the clock no longer holds it (it held every scene ever shown).
    forget: S => { rigged.delete(S); } };
})();
