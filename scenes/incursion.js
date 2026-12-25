// 616 NYC — The Incursion (Avengers: Doomsday, final trailer): one shot, reproduced.
// Night over Lower Manhattan from the top of Midtown, a long lens looking south-south-west past
// One World Trade Center to the harbour, and two other Earths hanging low in a black sky.
//
// Everything is lit from inside this file: there is no sun and no moon, so the picture is made of
// emitted light (windows, streets, shore lights, the lit limbs of the two planets) and haze.
// Data: data/s/incursion.json (tools/scan/seed.py + tools/scan/scan.py + tools/incursion_far.py).
(() => {
  const T = THREE;

  // ---------- the shot, solved from the still (689 x 290 px)
  // One WTC's roof and spire tip give the scale, the Statue of Liberty the bearing; 3 WTC, 4 WTC and
  // 200 West Street then fall within a few pixels. The camera sits at the top of the Empire State Building.
  const SHOT = { p: [2257.5, 406.3, -4052.8], yaw: 206.838 * Math.PI / 180, pitch: .969 * Math.PI / 180, f: 1870.2, w: 689, h: 290, reach: 4600 };
  const PLANETS = [
    { px: [152, 118], r: 27.5, sun: [-.74, .1, -.66], seed: 3.1, spin: .004, ember: 0 },
    { px: [503, 85], r: 28.5, sun: [-.56, .16, -.81], seed: 8.7, spin: -.003, ember: 1 },
  ];
  const basis = () => {
    const { yaw, pitch } = SHOT, cp = Math.cos(pitch);
    const f = new T.Vector3(Math.sin(yaw) * cp, -Math.sin(pitch), -Math.cos(yaw) * cp);
    const r = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    return { f, r, u: new T.Vector3().crossVectors(r, f) };
  };
  // Field of view for a stage of any shape: the still's full width where there is room for it,
  // closing in on the two planets and the tower on narrow screens.
  function tanV(aspect) {
    const ref = SHOT.w / SHOT.h, full = SHOT.w / 2 / SHOT.f;
    if (aspect >= ref) return SHOT.h / 2 / SHOT.f;
    const k = T.MathUtils.smoothstep(aspect, .8, 1.6);
    return T.MathUtils.lerp(.132, full, k) / aspect;
  }

  // ---------- small helpers
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  function decodeLines(s) {
    const out = []; let c = 0, x = 0, z = 0;
    const read = () => { let v = 0, sh = 0, d; do { d = s.charCodeAt(c++) - 63; v |= (d & 31) << sh; sh += 5; } while (d >= 32); return (v >>> 1) ^ -(v & 1); };
    while (c < s.length) { const w = read(), n = read(), pts = []; for (let i = 0; i < n; i++) { x += read(); z += read(); pts.push(x, z); } out.push({ w: w > 32 ? w - 32 : w, main: w > 32, pts }); }
    return out;
  }

  // ---------- shaders
  // Haze is laid over the finished colour, toward the exact tone of the sky at the horizon, so the far
  // harbour, the far shores and the sky run into one another with no horizon line.
  const HAZE = `
    uniform vec3 mistOut; uniform vec3 glowCol; uniform float hazeD;
    float hazeF(vec3 w){
      float d = distance(w, cameraPosition);
      return max(1. - exp(-d / hazeD), smoothstep(12500., 21000., d));
    }
    // the sodium glow that hangs over the streets, thickest near the ground
    vec3 streetGlow(vec3 w){
      float d = distance(w, cameraPosition);
      return glowCol * exp(-max(w.y, 0.) / 38.) * (1. - exp(-d / 2600.));
    }`;
  const OUT = `
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mistOut, hazeF(vW));`;
  const NOISE = `
    float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
  // Office windows. Every wall is divided into bays and floors from its world position, so the same
  // material lights measured buildings, the distant boxes and One WTC. Far away, bays merge into
  // larger cells whose brightness tends to the building's average, so the picture never crawls.
  const WALL_V = `
    attribute vec4 aB;
    varying vec3 vW; varying vec3 vN; varying vec4 vB;
    void main(){
      #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
        vN = normalize(mat3(instanceMatrix) * normal);
        vB = vec4(fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453), instanceMatrix[1].y, 0., 0.);
      #else
        vec4 w = modelMatrix * vec4(position, 1.);
        vN = normal; vB = aB;
      #endif
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const WALL_F = `
    varying vec3 vW; varying vec3 vN; varying vec4 vB;
    ${NOISE}${HAZE}
    #ifdef WTC
    // One WTC as the trailer shows it: bright cool bands at the crown, warm office floors below, dark gaps between.
    vec2 wtc(float y){
      if (y > 400.) return vec2(.5, 1.);
      if (y > 383.) return vec2(.03, .5);
      if (y > 362.) return vec2(.7, .85);
      if (y > 340.) return vec2(.26, .6);
      if (y > 320.) return vec2(.14, .3);
      if (y > 303.) return vec2(.86, 0.);
      if (y > 283.) return vec2(.12, .2);
      if (y > 228.) return vec2(.4, .7);
      if (y > 180.) return vec2(.8, 0.);
      if (y > 120.) return vec2(.62, .05);
      if (y > 58.) return vec2(.5, .05);
      return vec2(.05, .9);
    }
    #endif
    void main(){
      vec3 n = normalize(vN);
      float seed = vB.x, H = vB.y, top = H - vW.y;
      float code = floor(vB.w + .001), span = fract(vB.w + .001);
      vec3 col;
      float r7 = h1(seed * 7.31 + 2.);
      if (code < .5 && H > 105. && r7 < .13) { code = 1. + floor(r7 * 30.); span = .035; }
      vec3 crown = code < 1.5 ? vec3(.95, 1., 1.05) : code < 2.5 ? vec3(1.2, .62, .22) : code < 3.5 ? vec3(1.1, .07, .03) : vec3(.5, .8, 1.3);
      float crowned = code > .5 ? step(top, max(3., H * span)) : 0.;
      if (abs(n.y) > .5) {
        col = vec3(.0035, .004, .0045) + crown * crowned * step(.2, span) * .55;
      } else {
        vec2 t = normalize(vec2(-n.z, n.x));
        float r1 = h1(seed * 3.17), r2 = h1(seed * 5.71 + 1.), r3 = h1(seed * 9.13 + 3.), r4 = h1(seed * 11.9 + 4.);
        float bay = mix(2.6, 4.6, r1), flr = mix(3.6, 4.3, r2);
        // the share of the building that is awake: most are nearly dark, towers hold more light
        float f0 = mix(.008, .3, pow(r3, 2.6)) * mix(.35, 1.5, smoothstep(45., 210., H));
        float cool = step(.93, r4), gain = 1.25;
        #ifdef WTC
          bay = 3.05; flr = 4.02; vec2 band = wtc(vW.y); f0 = band.x; cool = band.y; gain = mix(2., .42, cool);
          // the crown floors are tall and widely mullioned: a faint grid, not a slab
          if (vW.y > 362.) { bay = 6.1; flr = 6.7; }
        #else
          if (vB.z > 0.) { f0 = vB.z * .85; cool = 0.; gain = 1.75; }
        #endif
        vec2 cell = vec2(dot(vW.xz, t) / bay + seed * 40., vW.y / flr);
        vec2 dc = fwidth(cell), q = fract(cell), id = floor(cell);
        // Light goes by tenant: a block of bays over a few floors is on, half on, or dark. Whole floors are
        // left on edge to edge, others are dark right through. No per-window dice at this distance.
        vec2 tb = floor(cell / vec2(mix(5., 14., r1), mix(2., 7., r2)));
        float tn = h2(tb + seed * 3.3), tk = h2(tb * 1.9 + seed * 7.1);
        float p = tn < f0 ? .92 : tn < f0 + .08 ? .3 : .01;
        float rows = 1. - clamp((dc.y - .6) * 2.5, 0., 1.);
        float fl = h2(vec2(id.y, seed * 91.7)), fd = h2(vec2(id.y * 1.3, seed * 17.));
        p = mix(p, max(p, .92), step(fl, .02 + f0 * .14) * rows);
        p *= mix(1., step(.16, fd), rows * .85);
        float soft = clamp((max(dc.x, dc.y) - .35) * 2.2, 0., 1.);
        float wb = h2(id * 1.7 + seed + 9.);
        float lit = mix(step(h2(id + seed * 57.3), p), p, soft);
        float gx = step(.12, q.x) * step(q.x, .88), gy = step(.2, q.y) * step(q.y, .8), pane = gx * gy;
        gx = mix(gx, .76, clamp((dc.x - .3) * 2.5, 0., 1.)); gy = mix(gy, .6, clamp((dc.y - .3) * 2.5, 0., 1.));
        // warm white offices, a tenant here and there under cold tubes
        vec3 warm = mix(vec3(1., .47, .13), vec3(1., .64, .27), tk);
        vec3 cold = mix(vec3(.7, .95, .85), vec3(.8, .93, 1.05), tk);
        #ifdef WTC
          vec3 wc = mix(warm, cold, cool);
        #else
          vec3 wc = mix(warm, cold, max(cool * .8, step(.93, tk) * step(vB.z, 0.)));
        #endif
        float bri = mix(mix(.5, 1.25, wb), 1., soft);
        float facing = mix(.5, 1., abs(dot(n, normalize(cameraPosition - vW))));
        col = wc * lit * gx * gy * bri * facing * gain;
        // close to, dark panes still catch a little sky
        col += vec3(.02, .028, .037) * pane * (1. - clamp(max(dc.x, dc.y) * 7., 0., 1.)) * (1. - lit) * (.35 + .65 * wb);
        // dark masonry and glass, lifted at the foot by the street
        col += vec3(.005, .007, .01) * (.6 + .8 * r1) + vec3(1., .36, .08) * .11 * exp(-vW.y / 24.) * (.4 + r2);
        col += crown * crowned * (span > .2 ? .4 : .85) * (.55 + .45 * step(.35, fract(dot(vW.xz, t) / 5.)));
      }
      gl_FragColor = vec4(col + streetGlow(vW), 1.);${OUT}
    }`;
  const GROUND_V = `
    varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const GROUND_F = `
    varying vec3 vW; uniform sampler2D nearMap, farMap; uniform vec4 nearBox, farBox; uniform float water;
    ${NOISE}${HAZE}
    void main(){
      vec3 col;
      if (water > .5) {
        // black water: a little sky, and the faintest warmth off the shore
        float ripple = h2(floor(vW.xz / 28.));
        col = vec3(.0016, .0026, .0032) * (.85 + .3 * ripple);
      } else {
        vec2 a = (vW.xz - nearBox.xy) / nearBox.zw, b = (vW.xz - farBox.xy) / farBox.zw;
        float inA = step(0., a.x) * step(a.x, 1.) * step(0., a.y) * step(a.y, 1.);
        float g = mix(texture2D(farMap, b).r, texture2D(nearMap, a).r, inA);
        col = vec3(.0028, .0028, .0027) + vec3(1., .4, .09) * g * .5;
      }
      gl_FragColor = vec4(col + streetGlow(vW) * (1. - water), 1.);${OUT}
    }`;
  // Every small light in the picture: street lamps, shore lights, boats, beacons.
  const POINT_V = `
    attribute vec3 aCol; attribute vec2 aSize;
    #ifdef CARS
      attribute vec4 aRun;
    #endif
    uniform float uScale, uMin, uT, lightD;
    varying vec3 vCol;
    void main(){
      vec3 p = position; vec3 c = aCol;
      #ifdef CARS
        p.xz += aRun.xy * fract(aSize.y + uT * aRun.z);
        // tail lights going away, headlights coming on
        float away = step(0., dot(normalize(aRun.xy), normalize(p.xz - cameraPosition.xz)));
        c = mix(vec3(1., .93, .8), vec3(1.2, .07, .03), away) * aRun.w;
      #endif
      vec4 mv = viewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      float d = max(-mv.z, 1.), px = aSize.x * uScale / d, s = max(px, uMin);
      #ifdef GLOW
        gl_PointSize = min(s, 420.);
      #else
        gl_PointSize = min(s, uMin * 9.);
      #endif
      float twinkle = 1.;
      #ifndef CARS
        twinkle = 1. - .28 * smoothstep(3000., 9000., d) * (.5 + .5 * sin(uT * (2. + 5. * fract(aSize.y * 7.3)) + aSize.y * 40.));
      #endif
      vCol = c * min(1., px * px / (s * s)) * exp(-d / lightD) * (1. - smoothstep(14000., 19500., d)) * twinkle;
    }`;
  const POINT_F = `
    varying vec3 vCol;
    void main(){
      float r = length(gl_PointCoord - .5) * 2.;
      #ifdef GLOW
        float a = exp(-r * r * 3.2) * (1. - r) * (1. - r);
      #else
        float a = exp(-r * r * 4.5) * smoothstep(1., .7, r);
      #endif
      gl_FragColor = vec4(vCol * a, 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  // Another Earth, almost wholly in its own night: a thin sunlit limb, clouds and coasts barely readable
  // in the dark, an atmosphere that only shows where the sun grazes it. Drawn on a card that faces the lens.
  const PLANET_V = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const PLANET_F = `
    varying vec2 vP; uniform vec3 sun; uniform float seed, turn, ember, uT, rim, gain;
    float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vn(vec3 p){
      vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
    void main(){
      vec2 p = vP * rim; float r = length(p);
      vec3 L = normalize(sun), col = vec3(0.);
      if (r < 1.) {
        vec3 n = vec3(p, sqrt(1. - r * r));
        float c = cos(turn), s = sin(turn);
        vec3 q = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s);
        q = vec3(q.x, q.y * .94 + q.z * .34, q.z * .94 - q.y * .34) + seed;
        float land = smoothstep(.47, .6, fbm(q * 1.7));
        float warp = fbm(q * 3.1 + 4.);
        float cloud = smoothstep(.44, .8, fbm(q * 3.6 + vec3(warp * 1.8, uT * .002, 7.)));
        float swirl = smoothstep(.55, .9, fbm(q * 8. + warp * 3.));
        cloud = clamp(cloud + swirl * .3, 0., 1.);
        float ndl = dot(n, L), day = smoothstep(-.02, .5, ndl);
        // an Earth a long way off and through our own haze: slate ocean, land a shade warmer and darker, pale cloud
        vec3 ground = mix(vec3(.2, .29, .36), vec3(.23, .25, .22), land);
        vec3 surf = mix(ground, vec3(.56, .62, .65), cloud);
        col = surf * day * .5;
        // the night side is only a shade lighter than the sky, with the weather and the coasts just visible
        col += vec3(.017, .027, .032) * (.72 + .45 * cloud - .22 * land * (1. - cloud)) * (1. - day);
        // air lit edge-on along the sunward limb
        float edge = pow(1. - n.z, 3.5);
        col += vec3(.2, .34, .44) * edge * smoothstep(-.1, .4, ndl) * .3;
        if (ember > .5) {
          // the second world: something burning through the cloud at its lower right limb
          vec2 e = p - vec2(.6, -.56);
          float curl = fbm(vec3(p * 5.5, seed) + warp * 2.);
          float m = smoothstep(.5, .0, length(e * vec2(1., 1.25)) + (curl - .5) * .55);
          float core = smoothstep(.45, .95, m * (.6 + curl));
          col += mix(vec3(.55, .1, .02), vec3(.95, .78, .62), core) * m * (.2 + .2 * core) * (.9 + .1 * sin(uT * .6 + curl * 20.));
        }
        col *= smoothstep(1., .93, r);
      }
      // a breath of atmosphere outside the disc, on the lit side only
      float out_ = exp(-max(r - 1., 0.) * 26.) * step(.93, r);
      vec2 dir = p / max(r, 1e-4);
      col += vec3(.1, .17, .22) * out_ * smoothstep(.2, .9, dot(dir, normalize(L.xy))) * .22;
      if (ember > .5) col += vec3(.5, .14, .04) * exp(-max(r - 1., 0.) * 16.) * step(.9, r) * smoothstep(.72, 1., dot(dir, normalize(vec2(.6, -.56)))) * .3;
      col *= mix(.55, 1., smoothstep(-1.1, .5, p.y));   // the lower limb sits deeper in the haze
      // written straight in display values: these are a few shades above black and must not be crushed
      gl_FragColor = vec4(col * gain, 1.);
    }`;

  async function build(S, D) {
    S.year = 2027; S.key = 'incursion'; S.anchors = S.anchors || {};
    const small = innerWidth < 760;
    const MIST = [14 / 255, 23 / 255, 28 / 255], lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    const hazeU = { mistOut: { value: new T.Vector3(...MIST) }, glowCol: { value: new T.Color(.05, .02, .005) }, hazeD: { value: 16000 } };

    await SC._h.pause();
    // ---------- sky: near-black teal, a shade lighter at the horizon; no moon, no stars to speak of
    K.sky(S, { top: new T.Color(.0006, .0022, .0032), mid: new T.Color(.0018, .0046, .006), bot: new T.Color(.002, .004, .005), fog: new T.Color(...MIST.map(lin)), near: 2500, far: 52000 });
    S.exposure = 1; S.near = 4; S.far = 90000;
    S.add(new T.HemisphereLight('#2b3a44', '#1a120c', .35));

    const cam0 = new T.Vector3(...SHOT.p), B = basis();
    const target = cam0.clone().addScaledVector(B.f, SHOT.reach);

    await SC._h.pause();
    // ---------- ground: land, water, and the glow of the street grid
    const lines = decodeLines(D.st || '');
    const mapSize = small ? 1024 : 2048;
    const nearBox = [-1900, -2700, 4400, 4400], farBox = [-7300, -9200, 16400, 16400];
    const glowMap = (box, wide) => {
      const c = document.createElement('canvas'); c.width = c.height = mapSize;
      const g = c.getContext('2d'), k = mapSize / box[2];
      g.fillStyle = '#000'; g.fillRect(0, 0, mapSize, mapSize); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
      for (const [grow, a] of wide ? [[30, .1], [0, .5]] : [[46, .05], [16, .16], [0, .62]]) {
        for (const l of lines) {
          const v = Math.round(255 * a * (l.main ? 1 : .62) * (.7 + .5 * hash(l.pts[0], l.pts[1])));
          g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = Math.max(wide ? 1.1 : 1.3, (l.w + grow) * k);
          g.beginPath();
          for (let i = 0; i < l.pts.length; i += 2) { const x = (l.pts[i] - box[0]) * k, y = (l.pts[i + 1] - box[1]) * k; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        }
      }
      const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
      return t;
    };
    const groundU = { ...hazeU, nearMap: { value: glowMap(nearBox, false) }, farMap: { value: glowMap(farBox, true) }, nearBox: { value: new T.Vector4(...nearBox) }, farBox: { value: new T.Vector4(...farBox) } };
    const groundMat = water => new T.ShaderMaterial({ uniforms: { ...groundU, water: { value: water } }, vertexShader: GROUND_V, fragmentShader: GROUND_F });
    const sea = new T.Mesh(new T.PlaneGeometry(160000, 160000).rotateX(-Math.PI / 2), groundMat(1)); sea.position.y = -.8; S.add(sea);
    const flat = (polys, scale, y) => {
      const P = [], I = [];
      for (const poly of polys) {
        const rings = poly.map(r => { const v = []; for (let i = 0; i < r.length; i += 2) v.push(new T.Vector2(r[i] * scale, r[i + 1] * scale)); return v; }).filter(r => r.length > 2);
        if (!rings.length) continue;
        if (T.ShapeUtils.isClockWise(rings[0])) rings[0].reverse();
        rings.slice(1).forEach(h => { if (!T.ShapeUtils.isClockWise(h)) h.reverse(); });
        let tris; try { tris = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1)); } catch (e) { continue; }
        const o = P.length / 3; rings.flat().forEach(v => P.push(v.x, y, v.y));
        for (const [a, b, c] of tris) I.push(o + a, o + c, o + b);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
      const m = new T.Mesh(g, landMat); return m;
    };
    const landMat = groundMat(0); landMat.side = T.DoubleSide;
    S.add(flat(D.land2 || [], 1, 0), flat(D.land || [], .1, .12));

    await SC._h.pause();
    // ---------- the measured city round the Trade Center
    // Buildings the still singles out. [x, z, radius, share of windows lit, crown: 1 white 2 warm 3 red 4 blue, crown depth as a share of height]
    const wtcLot = D.b.map((b, i) => ({ i, h: b[0] / 10, r: K.toPts(b[2]) })).filter(l => l.h > 400).sort((a, b) => b.h - a.h)[0];
    const cen = r => { let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); return [x / r.length, z / r.length]; };
    const W = wtcLot ? cen(wtcLot.r) : [31, 8];
    const MARK = [
      [144, 162, 40, .7, 0, 0],        // 3 World Trade Center
      [76, 275, 40, .62, 1, .012],     // 4 World Trade Center, white line along the parapet
      [-54, -248, 45, .9, 0, 0],       // 200 West Street, its floors lit end to end
      [385, -25, 40, .16, 3, .03],     // 30 Park Place, red at the crown
      [391, 30, 40, .2, 2, .3],        // Woolworth Building, the floodlit pyramid
      [345, 621, 40, .3, 1, .09],      // 70 Pine Street, the white lantern
      [437, 681, 40, .25, 2, .16],     // 40 Wall Street
      [128, -36, 40, .55, 0, 0],       // 7 World Trade Center
      [38, -299, 35, .5, 1, .015],     // 111 Murray Street
      [-133, -151, 45, .45, 2, .12],   // 200 Vesey Street
    ];
    const P = [], N = [], A = [], I = [];
    let cur = [0, 0, 0, 0];
    const vert = (p, n) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); A.push(cur[0], cur[1], cur[2], cur[3]); };
    const walls = {
      quad(a, b, c, d, n) { const o = P.length / 3; vert(a, n); vert(b, n); vert(c, n); vert(d, n); I.push(o, o + 1, o + 2, o, o + 2, o + 3); },
      triUV(a, b, c, n) { const o = P.length / 3; vert(a, n); vert(b, n); vert(c, n); I.push(o, o + 1, o + 2); },
    };
    const roof = { tri(a, b, c, n) { const o = P.length / 3; vert(a, n); vert(b, n); vert(c, n); I.push(o, o + 1, o + 2); } };
    const beacons = [];
    D.b.forEach((b, idx) => {
      const h = b[0] / 10, y = b[1], rings = b.slice(2).map(K.toPts), out = rings[0];
      if (!out || out.length < 3 || y === -1 || y > S.year + .5 || (wtcLot && idx === wtcLot.i)) return;
      const [cx, cz] = cen(out), mk = MARK.find(m => Math.hypot(cx - m[0], cz - m[1]) < m[2] && h > 150);
      cur = [hash(b[2][0] * .013, b[2][1] * .017), h, mk ? mk[3] : 0, mk ? mk[4] + Math.min(.9, mk[5]) : 0];
      const m = D.m && D.m[idx];
      try {
        if (m && K.lod2(walls, roof, m, 0, 1)) { /* surveyed */ }
        else if (h > 120 && Math.abs(K.area(out)) > 1800) {
          // towers finished after the survey: a podium on the lot and a slimmer shaft above it
          const pod = Math.min(28, h * .12);
          K.extrude(walls, roof, rings, 0, pod);
          K.extrude(walls, roof, [out.map(([x, z]) => [cx + .66 * (x - cx), cz + .66 * (z - cz)])], pod, h - pod);
        } else K.extrude(walls, roof, rings, 0, h);
      } catch (e) { /* a bad ring loses one building, not the scene */ }
      if (h > 170) beacons.push([cx, h + 3, cz]);
    });
    const wallU = { ...hazeU };
    const wallMat = new T.ShaderMaterial({ uniforms: wallU, vertexShader: WALL_V, fragmentShader: WALL_F, side: T.DoubleSide });
    {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(A, 4));
      g.setIndex(I); g.computeBoundingSphere();
      const mesh = new T.Mesh(g, wallMat); mesh.name = 'Lower Manhattan'; S.add(mesh);
    }

    await SC._h.pause();
    // ---------- everything else, as lit boxes: Midtown behind the lens, Brooklyn, the far shores
    {
      const raw = atob(D.far || ''), n = raw.length / 12 | 0, u16 = o => raw.charCodeAt(o) | raw.charCodeAt(o + 1) << 8;
      const box = new T.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
      box.setIndex(Array.from(box.index.array).filter((_, i) => i < 18 || i >= 24));
      const tiles = new Map(), span = 2500;
      for (let i = 0; i < n; i++) {
        const o = i * 12, x = u16(o) - 32000, z = u16(o + 2) - 32000, w = u16(o + 4) / 4, d = u16(o + 6) / 4; let h = u16(o + 8) / 4;
        const a = raw.charCodeAt(o + 10) / 255 * Math.PI, c = Math.cos(a), s = Math.sin(a);
        if (small && h < 9 && Math.hypot(x, z) > 2500) continue;
        // the lens stands on the Empire State Building: keep its roof under the camera
        const lx = (cam0.x - x) * c + (cam0.z - z) * s, lz = -(cam0.x - x) * s + (cam0.z - z) * c;
        if (Math.abs(lx) < w / 2 + 40 && Math.abs(lz) < d / 2 + 40) h = Math.min(h, cam0.y - 45);
        const k = Math.floor(x / span) * 64 + Math.floor(z / span);
        if (!tiles.has(k)) tiles.set(k, []);
        tiles.get(k).push([x, z, w, d, h, c, s]);
        if (h > 200) beacons.push([x, h + 3, z]);
      }
      const mat = new T.Matrix4(), instMat = new T.ShaderMaterial({ uniforms: wallU, vertexShader: WALL_V, fragmentShader: WALL_F });
      for (const list of tiles.values()) {
        const g = new T.BufferGeometry(); g.setIndex(box.index); g.setAttribute('position', box.attributes.position); g.setAttribute('normal', box.attributes.normal);
        const im = new T.InstancedMesh(g, instMat, list.length), bb = new T.Box3();
        list.forEach(([x, z, w, d, h, c, s], i) => {
          mat.set(c * w, 0, -s * d, x, 0, h, 0, 0, s * w, 0, c * d, z, 0, 0, 0, 1); im.setMatrixAt(i, mat);
          const r = (w + d) / 2; bb.expandByPoint(new T.Vector3(x - r, 0, z - r)); bb.expandByPoint(new T.Vector3(x + r, h, z + r));
        });
        g.boundingSphere = bb.getBoundingSphere(new T.Sphere()); im.name = 'City'; S.add(im);
      }
    }

    await SC._h.pause();
    // ---------- One World Trade Center
    const pts = [];   // x, y, z, r, g, b, size (m), phase
    const light = (x, y, z, c, size, k = 1) => pts.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, size, hash(x * .37 + y, z * .91));
    {
      let ang = 0, half = 30.5;
      if (wtcLot) {
        const r = wtcLot.r; let bl = 0;
        r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); } });
        half = T.MathUtils.clamp(bl / 2, 28, 33);
      }
      const p = [], nn = [], ab = [], ii = [], c = Math.cos(ang), s = Math.sin(ang);
      const at = (lx, lz, y) => [W[0] + lx * c - lz * s, y, W[1] + lx * s + lz * c];
      const tri = (a, b, d) => {
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
        const mx = (a[0] + b[0] + d[0]) / 3 - W[0], mz = (a[2] + b[2] + d[2]) / 3 - W[1], flip = n[0] * mx + n[2] * mz < 0 && Math.abs(n[1]) < .9;
        if (flip) n = n.map(v => -v);
        const o = p.length / 3; (flip ? [a, d, b] : [a, b, d]).forEach(v => { p.push(...v); nn.push(...n); ab.push(.616, 417, 0, 0); }); ii.push(o, o + 1, o + 2);
      };
      const POD = 57, TOP = 417, sq = (hh, y, rot) => [0, 1, 2, 3].map(k => { const a = rot + Math.PI / 4 + k * Math.PI / 2, r = hh * Math.SQRT2; return at(Math.cos(a) * r, Math.sin(a) * r, y); });
      const g0 = sq(half, 0, 0), b0 = sq(half, POD, 0), t0 = sq(half / Math.SQRT2, TOP, Math.PI / 4);
      for (let k = 0; k < 4; k++) {
        const k1 = (k + 1) % 4;
        tri(g0[k], g0[k1], b0[k1]); tri(g0[k], b0[k1], b0[k]);          // the podium
        tri(b0[k], b0[k1], t0[k]);                                       // eight tall triangles: the square turns 45 degrees on the way up
        tri(b0[k1], t0[k1], t0[k]);
      }
      tri(t0[0], t0[1], t0[2]); tri(t0[0], t0[2], t0[3]);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(ab, 4));
      g.setIndex(ii); g.computeBoundingSphere();
      const wtcMat = new T.ShaderMaterial({ uniforms: wallU, vertexShader: WALL_V, fragmentShader: WALL_F, defines: { WTC: 1 }, side: T.DoubleSide });
      const tower = new T.Mesh(g, wtcMat); tower.name = 'One World Trade Center'; S.add(tower);
      // the spire: mast, the ring at its foot, a ladder of white lights and the red beacon
      const dark = new T.MeshBasicMaterial({ color: new T.Color(.004, .005, .006) });
      const mast = new T.Mesh(new T.CylinderGeometry(.5, 2.2, 124, 8), dark); mast.position.set(W[0], TOP + 62, W[1]);
      const ring = new T.Mesh(new T.CylinderGeometry(19, 19, 4.5, 28, 1, true), dark); ring.material.side = T.DoubleSide; ring.position.set(W[0], TOP + 5, W[1]);
      S.add(mast, ring);
      for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
        for (let k = 0; k < 7; k++) light(W[0] + ox, TOP + 22 + k * 13.2, W[1] + oz, [1, 1, 1.05], 4.2, 2.2);
        light(W[0] + ox, TOP + 116, W[1] + oz, [1, .1, .05], 4.5, 2.6);
      }
      for (let k = 0; k < 12; k++) light(W[0] + Math.cos(k / 12 * 6.283) * 19, TOP + 6, W[1] + Math.sin(k / 12 * 6.283) * 19, [1, .95, .9], 2.2, .8);
      S.label('One World Trade Center', W[0], 560, W[1]);
      S.anchors.wtc = [W[0], TOP, W[1]];
    }

    await SC._h.pause();
    // ---------- lights
    const AMBER = [1, .5, .16], SODIUM = [1, .62, .26], WHITE = [1, .92, .78], COOL = [.8, .93, 1.1], RED = [1, .08, .04];
    for (const [x, y, z] of beacons) light(x, y, z, RED, 3.2, 1.6);
    await SC._h.pause();
    // street lamps along the real centrelines
    const cars = [];
    for (const l of lines) {
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const ax = l.pts[i], az = l.pts[i + 1], bx = l.pts[i + 2], bz = l.pts[i + 3], len = Math.hypot(bx - ax, bz - az);
        if (len < 1) continue;
        const mid = Math.hypot((ax + bx) / 2, (az + bz) / 2);
        if (mid < 5600) {
          const step = l.main ? 26 : 38, n = Math.floor(len / step + hash(ax, bz));
          for (let k = 0; k < n; k++) {
            const u = (k + hash(ax + k, az)) / Math.max(n, 1), side = (hash(k, ax) < .5 ? -1 : 1) * l.w * .42, r = hash(ax * .7 + k, bz * .3);
            if (small && r > .6) continue;
            light(ax + (bx - ax) * u - (bz - az) / len * side, 9, az + (bz - az) * u + (bx - ax) / len * side, r < .6 ? SODIUM : r < .86 ? AMBER : r < .97 ? WHITE : COOL, l.main ? 5.6 : 4.4, .9 + .8 * hash(k, az));
          }
        }
        if (l.main && mid < 6500 && len > 40) {
          const n = Math.round(len / 34 * (.4 + 1.2 * hash(az, ax)));
          for (let k = 0; k < n; k++) { const dir = hash(k + ax, k + bz) < .5 ? 1 : -1, sp = (9 + 6 * hash(k, len)) / len; cars.push(dir > 0 ? ax : bx, 1.2, dir > 0 ? az : bz, (bx - ax) * dir, (bz - az) * dir, sp, .5 + .5 * hash(k * 3.1, ax), hash(k * 7.7 + ax, bz)); }
        }
      }
    }
    await SC._h.pause();
    // far shores: lights scattered over the land that lies beyond the modelled streets. New York is drawn as land;
    // the New Jersey side is not, and shows only as a dimmer field of lights across the Hudson.
    {
      const n = 1024, span = 34000, c = document.createElement('canvas'); c.width = c.height = n;
      const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
      const fill = (polys, col) => { g.fillStyle = col; for (const poly of polys) { g.beginPath(); for (const r of poly) { for (let i = 0; i < r.length; i += 2) { const x = (r[i] + span / 2) / span * n, y = (r[i + 1] + span / 2) / span * n; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); } g.fill('evenodd'); } };
      fill(D.shore || [], '#00ff00'); fill(D.land2 || [], '#ff0000');
      const px = g.getImageData(0, 0, n, n).data, R = K.rng(616);
      const kind = (x, z) => { const i = (Math.floor((z + span / 2) / span * n) * n + Math.floor((x + span / 2) / span * n)) * 4; return px[i] > 128 ? 1 : px[i + 1] > 128 ? 2 : 0; };
      S.onLand = (x, z) => Math.abs(x) < span / 2 && Math.abs(z) < span / 2 ? kind(x, z) : 0;
      const tries = small ? 150000 : 330000;
      await SC._h.pause();
      for (let i = 0; i < tries; i++) {
        if ((i & 16383) === 16383) await SC._h.pause();
        const x = (R() - .5) * span, z = (R() - .5) * span, k = kind(x, z); if (!k) continue;
        const d = Math.hypot(x, z); if (k === 1 && d < 5200) continue;
        const hood = vnoise(x / 900, z / 900) * .6 + vnoise(x / 260 + 9, z / 260) * .4, dens = T.MathUtils.smoothstep(hood, .3, .72);
        const dc = Math.hypot(x - cam0.x, z - cam0.z);
        // waterfronts are the brightest thing on a far shore: piers, terminals, the shore roads
        const coast = !kind(x + 420, z) || !kind(x - 420, z) || !kind(x, z + 420) || !kind(x, z - 420);
        if (!coast && R() > (.16 + .84 * dens) * (1 - .8 * T.MathUtils.smoothstep(dc, 8000, 15000))) continue;
        const port = (coast ? R() < .1 : vnoise(x / 420 + 31, z / 420 + 7) > .8 && R() < .5), r = R(), jersey = k === 2 && !coast ? .55 : 1;
        if (port) light(x, 14 + R() * 16, z, r < .7 ? [1, .97, .9] : COOL, 9, (1.5 + R() * 1.5) * jersey);
        else light(x, 5 + R() * 14, z, r < .55 ? SODIUM : r < .8 ? AMBER : r < .95 ? WHITE : r < .985 ? COOL : RED, 5 + R() * 3, (.5 + R() * .7) * jersey);
      }
    }
    await SC._h.pause();
    // the East River bridges, as their night-time necklaces
    const E = (lat, lon) => K.ll(D, lat, lon);
    const bridge = (a, b, t1, t2, towerH, deckH, col) => {
      const A0 = E(...a), B0 = E(...b), T1 = E(...t1), T2 = E(...t2);
      const seg = (p, q, n, f) => { for (let i = 0; i <= n; i++) { const u = i / n; f(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, u); } };
      seg(A0, B0, 70, (x, z, u) => light(x, deckH * Math.min(1, Math.min(u, 1 - u) * 7 + .25), z, SODIUM, 4, .8));
      seg(T1, T2, 36, (x, z, u) => light(x, deckH + 4 + (towerH - deckH - 4) * (2 * u - 1) ** 2, z, col, 3.6, 1.5));
      seg(A0, T1, 14, (x, z, u) => light(x, deckH * .4 + (towerH - deckH * .4) * u * u, z, col, 3.6, 1.5));
      seg(T2, B0, 14, (x, z, u) => light(x, towerH + (deckH * .4 - towerH) * (1 - (1 - u) ** 2), z, col, 3.6, 1.5));
      const stone = new T.MeshBasicMaterial({ color: new T.Color(.006, .006, .006) });
      for (const p of [T1, T2]) { const m = new T.Mesh(new T.BoxGeometry(26, towerH, 12), stone); m.position.set(p[0], towerH / 2, p[1]); m.rotation.y = -Math.atan2(T2[1] - T1[1], T2[0] - T1[0]); S.add(m); light(p[0], towerH + 3, p[1], RED, 3.2, 1.6); }
      const len = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]), deck = new T.Mesh(new T.BoxGeometry(len, 3, 26), stone);
      deck.position.set((A0[0] + B0[0]) / 2, deckH - 2, (A0[1] + B0[1]) / 2); deck.rotation.y = -Math.atan2(B0[1] - A0[1], B0[0] - A0[0]); S.add(deck);
    };
    bridge([40.7108, -74.0030], [40.7012, -73.9905], [40.7079, -73.9993], [40.7044, -73.9947], 84, 41, WHITE);    // Brooklyn Bridge
    bridge([40.7140, -73.9945], [40.7005, -73.9858], [40.7098, -73.9920], [40.7049, -73.9888], 102, 45, COOL);    // Manhattan Bridge
    bridge([40.7172, -73.9860], [40.7104, -73.9620], [40.7153, -73.9768], [40.7118, -73.9680], 102, 43, WHITE);   // Williamsburg Bridge

    await SC._h.pause();
    // ---------- the Statue of Liberty, floodlit
    const lib = E(40.68925, -74.0445);
    try {
      L.liberty(S, lib[0], lib[1], 1, { ry: -2.4, copper: true });   // the restored copper statue of the present-day MCU
      for (const [dx, dz] of [[60, 50], [-60, 50], [0, -75]]) { const pl = new T.PointLight('#fff1dc', 2.4, 260, 1.2); pl.position.set(lib[0] + dx, 30, lib[1] + dz); S.add(pl); (S._floods = S._floods || []).push(pl); }
    } catch (e) { console.warn('liberty', e); }
    light(lib[0], 66, lib[1], [1, .7, .42], 14, .5); light(lib[0], 40, lib[1], [.9, .9, .82], 16, .35);
    light(lib[0] - 4, 93, lib[1] + 2, [1, .8, .4], 5, 3);
    for (let k = 0; k < 14; k++) light(lib[0] + Math.cos(k * .449) * 70, 6, lib[1] + Math.sin(k * .449) * 70, WHITE, 3.5, .35);
    if (!K.still) S.label('Statue of Liberty', lib[0], 100, lib[1]);

    await SC._h.pause();
    // ---------- boats on the harbour
    const boats = [[-1500, 3300, 1], [-2900, 4700, 0], [-600, 5200, 0], [-3900, 2500, 0], [900, 4300, 1], [-2100, 6800, 0], [-5200, 6100, 0], [-1700, 1500, 0], [1500, 2600, 0]];
    const boatPts = [];
    for (const [x, z, ferry] of boats) {
      if (S.onLand(x, z)) continue;
      const a = hash(x, z) * 6.283, n = ferry ? 9 : 4;
      for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * (ferry ? 9 : 14); boatPts.push({ x: x + Math.cos(a) * u, z: z + Math.sin(a) * u, i: pts.length / 8 }); light(x + Math.cos(a) * u, ferry ? 9 : 6 + k * 3, z + Math.sin(a) * u, ferry ? [1, .78, .45] : k === 0 ? [.2, 1, .3] : WHITE, ferry ? 5 : 4, ferry ? 1.6 : 1.2); }
    }

    await SC._h.pause();
    // bloom, without a second pass: wide, faint halos beside the brightest lit blocks and along the main streets
    const halo = [], glowAt = (x, y, z, c, size, k) => halo.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, size, .5);
    const beside = (x, z, r, ys, c, size, k) => { for (const y of ys) for (let a = 0; a < 4; a++) glowAt(x + Math.cos(a * 1.571 + .5) * r, y, z + Math.sin(a * 1.571 + .5) * r, c, size, k); };
    beside(W[0], W[1], 46, [95, 150, 205, 311], [1, .66, .3], 170, .035);
    beside(W[0], W[1], 40, [372, 408], [.8, .95, 1], 120, .018);
    beside(144, 162, 44, [70, 150, 230, 300], [1, .66, .3], 160, .03);
    beside(76, 275, 42, [90, 180, 270], [1, .66, .3], 150, .022);
    beside(-54, -248, 52, [60, 125, 190], [1, .64, .28], 160, .032);
    beside(128, -36, 42, [90, 170], [1, .66, .3], 140, .02);
    for (const l of lines) {
      if (!l.main) continue;
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const ax = l.pts[i], az = l.pts[i + 1], bx = l.pts[i + 2], bz = l.pts[i + 3], len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / 90 + hash(az, bx));
        if (Math.hypot((ax + bx) / 2 - 150, (az + bz) / 2 + 300) > 1900) continue;
        for (let k = 0; k < n; k++) { const u = (k + .5) / n; glowAt(ax + (bx - ax) * u, 14, az + (bz - az) * u, [1, .42, .1], 110, .05); }
      }
    }
    const pointU = { uScale: { value: 1000 }, uMin: { value: 1.5 }, uT: { value: 0 }, lightD: { value: 30000 } };
    const pointMat = defines => new T.ShaderMaterial({ uniforms: pointU, defines, vertexShader: POINT_V, fragmentShader: POINT_F, blending: T.AdditiveBlending, transparent: true, depthWrite: false });
    {
      const n = pts.length / 8, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { const o = i * 8; pos.set(pts.slice(o, o + 3), i * 3); col.set(pts.slice(o + 3, o + 6), i * 3); size[i * 2] = pts[o + 6]; size[i * 2 + 1] = pts[o + 7]; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(size, 2));
      const m = new T.Points(g, pointMat({})); m.frustumCulled = false; m.name = 'Lights'; S.add(m);
    }
    {
      const n = halo.length / 8, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { const o = i * 8; pos.set(halo.slice(o, o + 3), i * 3); col.set(halo.slice(o + 3, o + 6), i * 3); size[i * 2] = halo[o + 6]; size[i * 2 + 1] = halo[o + 7]; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(size, 2));
      const m = new T.Points(g, pointMat({ GLOW: 1 })); m.frustumCulled = false; m.name = 'Glow'; S.add(m);
    }
    {
      const n = cars.length / 8, pos = new Float32Array(n * 3), run = new Float32Array(n * 4), size = new Float32Array(n * 2), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const o = i * 8; pos.set(cars.slice(o, o + 3), i * 3); run.set([cars[o + 3], cars[o + 4], cars[o + 5], cars[o + 6] * 2.4], i * 4); size[i * 2] = 4.6; size[i * 2 + 1] = cars[o + 7]; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(size, 2)); g.setAttribute('aRun', new T.BufferAttribute(run, 4));
      const m = new T.Points(g, pointMat({ CARS: 1 })); m.frustumCulled = false; m.name = 'Traffic'; S.add(m);
    }

    await SC._h.pause();
    // ---------- the two Earths
    // Bodies in the sky, not in the frame: each has a fixed direction in the world, as the moon would, far beyond
    // everything else. Push in, drift or look around and the city moves against them; turn away and they are gone.
    const far = 21500, card = new T.PlaneGeometry(2, 2), planets = PLANETS.map(o => {
      const dir = B.f.clone().addScaledVector(B.r, (o.px[0] - SHOT.w / 2) / SHOT.f).addScaledVector(B.u, (SHOT.h / 2 - o.px[1]) / SHOT.f).normalize();
      const m = new T.Mesh(card, new T.ShaderMaterial({
        uniforms: { sun: { value: new T.Vector3(...o.sun) }, seed: { value: o.seed }, turn: { value: 0 }, ember: { value: o.ember }, uT: { value: 0 }, rim: { value: 1.5 }, gain: { value: 1 } },
        vertexShader: PLANET_V, fragmentShader: PLANET_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      }));
      m.scale.setScalar(far * o.r / SHOT.f * 1.5); m.frustumCulled = false; m.renderOrder = -5; m.name = 'Another Earth';
      S.add(m); return { m, dir, o };
    });

    await SC._h.pause();
    // ---------- time
    S.up(t => {
      pointU.uT.value = t;
      planets.forEach(p => { p.m.material.uniforms.turn.value = t * p.o.spin; p.m.material.uniforms.uT.value = t; });
    });

    await SC._h.pause();
    // ---------- camera: the still's framing, then a slow push toward the tower
    S.cam = { p: cam0.toArray(), t: target.toArray(), fov: 2 * Math.atan(tanV(1.78)) * 180 / Math.PI };
    S.camPlanned = true; S.swing = 1e-6;   // no auto-rotate and no swing: the lens only pushes in
    { const fh = new T.Vector3(B.f.x, 0, B.f.z).normalize(); S.frameAt = (a2, y, b2) => [W[0] - fh.x * b2 + B.r.x * a2, y, W[1] - fh.z * b2 + B.r.z * a2]; }
    S.maxPolar = Math.PI * .4995;
    let coverFit = null;
    if (K.still && window.STK && window.CH) { await SC._h.pause(); coverFit = stillRoof(S, { W, planets, far }); }
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen = new WeakMap(), vp = new T.Vector4(), fwd = new T.Vector3(), side = new T.Vector3();
    const adopt = v => {
      // The shot looks almost level, flatter than the viewer's usual limit.
      const s = { on: false, t0: 0 }; seen.set(v, s);
      if (!K.still) { v.controls.maxPolarAngle = S.maxPolar; v.controls.maxDistance = SHOT.reach * 1.6; v.controls.minDistance = 600; }
      if (v.swing) v.cam.position.copy(v.home.p);
      return s;
    };
    S.up(() => { for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls && !seen.has(v)) adopt(v); });
    S.scene.onBeforeRender = (renderer, scene, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S);
      if (v && v.controls) {
        const s = seen.get(v) || adopt(v);
        if (K.still) { if (coverFit && v.opts && v.opts.passive) coverFit(cam); } else if (v.swing && !v.fly) {
          if (!s.on) { s.on = true; s.t0 = S.t; }
          const u = still ? 0 : S.t - s.t0, push = 1150 * (1 - Math.exp(-u / 110));
          fwd.copy(v.home.t).sub(v.home.p).normalize();
          // a gentle drift across the axis as it goes: the city slides against the two worlds, which stay where they are in the sky
          side.set(-fwd.z, 0, fwd.x).normalize();
          cam.position.copy(v.home.p).addScaledVector(fwd, push).addScaledVector(side, 110 * Math.sin(u * .04));
          cam.position.y += 26 * (1 - Math.cos(u * .027));
          v.controls.target.copy(v.home.t); cam.lookAt(v.home.t);
        } else s.on = false;
        const f = K.still ? cam.fov : 2 * Math.atan(tanV(cam.aspect)) * 180 / Math.PI;
        if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); }
        cam.updateMatrixWorld();
      }
      renderer.getCurrentViewport(vp);
      pointU.uScale.value = vp.w / (2 * Math.tan(cam.fov * Math.PI / 360));
      pointU.uMin.value = 1.35 * renderer.getPixelRatio();
      for (const p of planets) { p.m.position.copy(cam.position).addScaledVector(p.dir, far); p.m.quaternion.copy(cam.quaternion); p.m.updateMatrixWorld(); }
    };
  }

  // ---------- the still: a SoHo roof a mile north of the tower, a few neighbours come up to look
  // The long-lens shot is the film's; frozen, it has nobody in it and the two worlds are small. From a roof the
  // tower stands 18 degrees high, the worlds are put either side of it at ten times the width, and the people at
  // the parapet give them their size. Returns the framing for the front page's wide window.
  function stillRoof(S, { W, planets, far }) {
    const PI = Math.PI, RAD = PI / 180, tall = innerWidth < innerHeight * .8, RY = 44.9;
    const o = S.frameAt(-183, 0, 1490), dl = Math.hypot(W[0] - o[0], W[1] - o[2]), dT = [(W[0] - o[0]) / dl, (W[1] - o[2]) / dl], rt = [-dT[1], dT[0]], ry = Math.atan2(dT[0], dT[1]);
    // roof frame: x to the right and f forward (toward the tower) of the camera's spot, y above the roof
    const w = (x, y, f) => [o[0] + rt[0] * x + dT[0] * f, RY + y, o[2] + rt[1] * x + dT[1] * f];
    const sky = (az, el) => { const a = az * RAD, e = el * RAD, c = Math.cos(e); return new T.Vector3((dT[0] * Math.cos(a) + rt[0] * Math.sin(a)) * c, Math.sin(e), (dT[1] * Math.cos(a) + rt[1] * Math.sin(a)) * c); };

    // the two Earths: one each side of the tower, each wider than the tower is tall is high
    const SKY = tall ? [[-8.5, 22, 5.5], [9, 27, 6]] : [[-12.5, 14, 7], [12.8, 17, 7.6]];
    planets.forEach((p, i) => { const [az, el, r] = SKY[i]; p.dir.copy(sky(az, el)); p.m.scale.setScalar(far * Math.tan(r * RAD) * 1.5); p.m.material.uniforms.gain.value = 1.8; });
    planets.forEach((p, i) => { const [az, el, r] = SKY[i], q = sky(az + r * .15, el + r * .3).multiplyScalar(far * .9); S.label(i ? 'A third Earth' : 'Another Earth', o[0] + q.x, RY + q.y, o[2] + q.z); });

    const k = STK.kit(S, { seed: 2027 }), rnd = k.rnd;
    k.small();
    k.push(o[0], RY, o[2], ry + PI);   // x right, z back toward the camera's side (forward is -z)
    // the building under them, the roof and its deck
    k.box('matte', '#1d1512', 0, -16, -1, 23.4, 15.6, 19.4);
    k.box('matte', '#191a1c', 0, -.4, -1, 23, .4, 19);
    for (let i = 0; i < 9; i++) k.box('matte', i % 2 ? '#1f2023' : '#151618', -10.2 + i * 2.55, 0, -1, .09, .012, 18.6);
    for (let i = 0; i < 26; i++) k.box('matte', ['#4a3b2c', '#43352a', '#514130'][i % 3], -3.4 + i * .3, 0, -5.1, .27, .07, 6.2);
    for (let i = 0; i < 40; i++) k.box('matte', '#26272a', rnd(-10, 10), .0, rnd(-8, 8), rnd(.2, .9), .012, rnd(.2, .9), rnd(3));
    // parapet, coping and a pipe rail
    k.box('matte', '#2a1f1a', 0, 0, -8.35, 23, .5, .34); k.box('matte', '#55524c', 0, .5, -8.35, 23.2, .07, .46);
    for (const sx of [-1, 1]) { k.box('matte', '#2a1f1a', sx * 11.35, 0, -1, .34, .9, 19); k.box('matte', '#55524c', sx * 11.35, .9, -1, .46, .07, 19.2); }
    for (let x = -10.8; x <= 10.9; x += 1.8) k.cyl('metal', '#1b1c1e', x, .57, -8.35, .025, .55, 6);
    for (const yy of [1.12, .85]) k.rod('metal', '#1b1c1e', [-10.9, yy, -8.35], [10.9, yy, -8.35], .022, 6);
    // the water tank on its steel frame, at the right corner
    k.push(5.6, 0, -6.3, .3);
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) k.box('metal', '#1a1b1d', x, 0, z, .14, 3.1, .14);
    for (const yy of [1.1, 2.2]) for (const a of [0, 1]) for (const sg of [-1, 1]) k.rod('metal', '#1a1b1d', a ? [sg * 1.2, yy, -1.2] : [-1.2, yy, sg * 1.2], a ? [sg * 1.2, yy - 1, 1.2] : [1.2, yy - 1, sg * 1.2], .035, 5);
    k.box('metal', '#1a1b1d', 0, 3.1, 0, 3, .16, 3);
    k.cyl('matte', '#3a2b20', 0, 3.26, 0, 1.45, 3.3, 20); for (const yy of [3.5, 4.2, 4.9, 5.6, 6.3]) k.cyl('metal', '#17181a', 0, yy, 0, 1.47, .05, 20);
    k.cone('matte', '#2a2420', 0, 6.56, 0, 1.6, .9, 20); k.rod('metal', '#1a1b1d', [1.5, 0, .2], [1.5, 6.4, .2], .03, 5); k.rod('metal', '#1a1b1d', [1.5, 0, -.2], [1.5, 6.4, -.2], .03, 5);
    for (let yy = .4; yy < 6.4; yy += .4) k.rod('metal', '#1a1b1d', [1.5, yy, .2], [1.5, yy, -.2], .02, 4);
    k.pop();
    // roof clutter: stacks, a turbine vent, condensers, a skylight glowing from the loft below
    for (const [x, z, h] of [[-4.6, -7.2, 1.3], [-5.2, -7.2, .9], [8.6, -2.2, 1.6], [-8.2, -3.5, 1.1]]) { k.cyl('metal', '#2b2c2e', x, 0, z, .09, h, 8); k.cone('metal', '#2b2c2e', x, h, z, .16, .14, 8); }
    k.cyl('metal', '#3a3b3d', -6.6, 0, -6.2, .22, .7, 10); k.ball('metal', '#4a4b4d', -6.6, .7, -6.2, .32, .8);
    for (const [x, z, a] of [[8.2, -5.2, .1], [9.4, -3.6, 1.6], [-9.2, -6.4, .2]]) { k.push(x, 0, z, a); k.box('metal', '#35373a', 0, .12, 0, 1.2, .8, .8); k.box('matte', '#1a1b1d', 0, .92, 0, 1.0, .02, .6); k.cyl('matte', '#101113', 0, .93, 0, .27, .02, 12); k.box('metal', '#1a1b1d', -.5, 0, 0, .06, .12, .7); k.box('metal', '#1a1b1d', .5, 0, 0, .06, .12, .7); k.pop(); }
    k.push(-3.8, 0, -1.6, .0); k.box('matte', '#2a2b2d', 0, 0, 0, 2.6, .34, 1.7); k.glow('#ffcf8a', 0, .34, 0, 2.4, .03, 1.5, 1.5); for (const x of [-.6, 0, .6]) k.box('metal', '#1a1b1d', x, .36, 0, .04, .03, 1.5); k.pop();
    // what they brought up: chairs, a crate for a table, a lantern, a cooler, planters along the parapet
    const chair = (x, z, a, c) => { k.push(x, 0, z, a); for (const sx of [-1, 1]) { k.rod('metal', '#8a8c8e', [sx * .22, 0, .2], [sx * .22, .86, -.24], .012, 5); k.rod('metal', '#8a8c8e', [sx * .22, 0, -.2], [sx * .22, .46, .22], .012, 5); } k.box('matte', c, 0, .44, 0, .46, .03, .42); k.box('matte', c, 0, .62, -.23, .46, .24, .03, 0, -.18); k.pop(); };
    chair(2.9, -3.2, -.5, '#2f5d7a'); chair(3.8, -4.1, -1.2, '#7a2f2f'); chair(-2.6, -3.4, .6, '#3d6b45');
    k.crate(3.5, -3.1, .3); k.glow('#ffd28a', 3.5, .52, -3.1, .1, .16, .1, 3); k.glow('#cfe4ff', 1.02, 1.64, -5.98, .075, .14, .012, 2.2, .3); k.cyl('metal', '#1a1b1d', 3.5, .5, -3.1, .07, .02, 8); k.cyl('metal', '#1a1b1d', 3.5, .68, -3.1, .07, .03, 8);
    for (const [x, z, c] of [[3.25, -3.0, '#7a2a1c'], [3.7, -3.3, '#2d5a3a'], [3.62, -2.92, '#c8c2b2']]) k.cyl('paint', c, x, .5, z, .035, .12, 8);
    k.box('paint', '#2a5f8f', 2.2, 0, -2.4, .62, .36, .36, .4); k.box('paint', '#d8d8d2', 2.2, .36, -2.4, .64, .05, .38, .4);
    for (const [x, c] of [[-2.8, 0], [-.9, 1], [4.3, 0], [-7.4, 1], [9.2, 0]]) { k.box('matte', c ? '#5a3a28' : '#3b3d40', x, 0, -7.85, 1.1, .42, .42); for (let i = 0; i < 9; i++) k.ball('matte', ['#1f3a22', '#27462a', '#1a3020'][i % 3], x - .45 + i * .11 + rnd(-.03, .03), .36 + rnd(.1), -7.85 + rnd(-.1, .1), rnd(.16, .26), rnd(.8, 1.5)); }
    // a string of bulbs from the tank frame to the corner
    k.cyl('metal', '#1b1c1e', 10.9, 0, -8.0, .03, 2.9, 6);
    { const a = [6.6, 3.1, -7.2], b = [10.9, 2.9, -8.0]; let prev = a; for (let i = 1; i <= 16; i++) { const u = i / 16, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * PI) * .45, a[2] + (b[2] - a[2]) * u]; k.rod('matte', '#101112', prev, q, .008, 4); if (i < 16) k.glow('#ffc980', q[0], q[1] - .07, q[2], .05, .06, .05, 2.6); prev = q; } }
    k.pop();
    k.finish('Roof, still');

    // one of the statue's three floodlights is brought up here as the roof's lamp (the count stays the same)
    const lamp = S._floods && S._floods[2];
    if (lamp) { lamp.position.set(...w(3.4, 2.6, -1.4)); lamp.color.set('#ffd9a8'); lamp.intensity = 1.5; lamp.distance = 26; lamp.decay = 1.3; }

    // the neighbours, at the parapet end of the deck, looking up
    const who = [
      // x, f, turn to the right (rad), pose, outfit, build, scale, head: up, right, arms [left, right] as reach targets
      [-.82, 6.14, -.45, 'stand', 'casual', 'slim', .96, -.5, .1, [[-.09, .64, .17], [.09, .64, .17]]],     // hands to her mouth
      [-.19, 6.95, -.3, 'stand', 'crew', 'average', 1, -.45, 0, [null, [.16, .86, .42]]],                    // pointing at the nearer one
      [1.14, 6.18, .3, 'stand', 'tailored', 'average', 1.02, -.5, -.1, [null, [.2, .74, .3]]],                // a phone held up
      [1.54, 5.93, .45, 'stand', 'student', 'slim', .68, -.55, 0, [null, [.2, .9, .36]]],                     // the boy, pointing
      [2.35, 6.78, .3, 'stand', 'mj', 'slim', .95, -.45, -.25, [[-.2, .3, .2], null]],
      [2.81, 6.43, .1, 'stand', 'casual', 'heroic', 1.03, -.4, .3, [[-.13, .8, .04], null]],                 // a hand on his head
      [-1.73, 6.39, -.6, 'stand', 'student', 'average', 1, -.5, 0, [null, null]],
    ];
    const figs = who.map(([x, f, turn, pose, outfit, build, scale], i) => { const q = w(x, .07, f); try { return CH.figure(S, 'civilian', q[0], q[2], { y: q[1], ry: ry - turn, pose, outfit, build, scale, phase: i * 1.7 }); } catch (e) { return null; } });
    const was = S.onStill; S.onStill = t => { was && was(t); figs.forEach((f, i) => { const h = f && f.rig && f.rig.head; if (h) { h.rotation.x = who[i][7]; h.rotation.y = -who[i][8]; } const ar = f && f.rig && f.rig.arms; if (ar) who[i][9].forEach((q, j) => { if (q && ar[j] && ar[j].reach) ar[j].reach(q[0], q[1], q[2]); }); }); };
    STK.hold(S);

    // ---------- camera: a metre off the roof, behind them
    const look = (p, az, el, d) => { const v = sky(az, el); return [p[0] + v.x * d, p[1] + v.y * d, p[2] + v.z * d]; };
    const p = tall ? w(.9, 1.0, -1.2) : w(.6, 1.0, 0), fov = tall ? 62 : 40;
    S.still = 4; S.cam = { p, t: tall ? look(p, 0, 10, 12) : look(p, -1.5, 6.5, 12), fov };
    S.maxPolar = PI * .62; S.camFloor = RY + .5;
    S.orbit = { az: [-.16, .16], dist: [.85, 1.25], polar: [1.5, 1.78] };
    // the front page's window is a wide strip (or, on a phone, nearly square): the same spot, turned up and opened
    // out until the tower and both worlds are inside it
    const box = tall ? { az: 0, el: 15.5, hx: 16, hy: 18.5 } : { az: 0, el: 12.4, hx: 23, hy: 13.4 }, aimV = new T.Vector3();
    return cam => {
      const f = 2 * Math.atan(Math.max(Math.tan(box.hy * RAD), Math.tan(box.hx * RAD) / cam.aspect)) / RAD;
      if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); }
      cam.position.set(p[0], p[1], p[2]); cam.lookAt(aimV.copy(sky(box.az, box.el)).multiplyScalar(100).add(cam.position));
    };
  }

  SC.incursion = { data: 'incursion', build, noClear: true };
  // Static parts drawn merged once built (scenes.js batchScene); this entry replaces the shared wrapper.
  { const d = SC.incursion, f = d.build; d.build = async function (S, D) { await f.call(this, S, D); await SC._h?.pause?.(true); SC._h?.batchScene?.(S); }; }
})();
