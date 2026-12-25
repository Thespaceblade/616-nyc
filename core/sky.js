// 616 NYC — sky, clouds, atmosphere and weather.
//   const h = K.sky.apply(S, { time: 'day' | 'golden' | 'dusk' | 'overcast' | 'night', sunDir: [x, y, z],
//                              clouds: 0..1 | { cover, kind: 'cumulus' | 'overcast' | 'storm', cirrus, base, thick, scale, wind, speed },
//                              weather: 'none' | 'rain' | 'snow' | 'ash', fog: { color, near, far, haze, height, bank, tint } | false });
//   h.update(dt, camera, target)   h.dispose()   h.env(renderer)   K.sky.envMap(renderer, preset)
//   K.sky.fromWorld(LOOK.world(t, weather)) -> the preset for look.js's hour and weather; h.set(preset, final) follows it live
//   K.sky.fromLook(name, lookPreset) -> the preset for a look.js time/weather preset, or null where a scene draws its own sky
// Load after three.js, look.js (if present) and lib.js.
(() => {
  const T = THREE, q = new URLSearchParams(location.search), C = v => new T.Color(v);
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const pin = q.get('skytier') || q.get('look');
  const tier = pin === 'lite' || pin === 'full' ? pin
    : (innerWidth < 760 || (coarse && Math.min(screen.width, screen.height) < 820)) ? 'lite' : 'full';
  const FULL = tier === 'full';

  // ---------- times of day. Colours are hex as on a swatch; li = strength of the light on the clouds.
  //   turb/ray/mie/g: the scattering sky (Preetham, as in three.js Sky)    gain: its brightness
  //   art: how far the sky leans on the painted gradient top/mid (0 = pure scattering)
  const TIME = {
    day: { sun: [.5, .7, .35], turb: 2, ray: 2.4, mie: .0008, g: .8, gain: .5, contrast: 2, sat: 1.3, top: '#2a66c4', mid: '#8fbbe8', art: .4, sc: '#fff3dc', li: 1.5, disc: 30,
      ambTop: '#d5dbe6', ambBot: '#9aa3b4', night: 0, stars: 0, silver: .7,
      clouds: { cover: .5, kind: 'cumulus', cirrus: .3 },
      fog: { color: '#c3ccd3', near: 500, far: 3600, haze: .00018, height: 160, tint: [1.1, 1.05, .96] } },
    golden: { sun: [-.8, .2, .4], turb: 5.5, ray: 2.3, mie: .006, g: .82, gain: .7, sc: '#ffc27a', li: 2.1, disc: 30,
      ambTop: '#93899c', ambBot: '#5d566c', art: .55, night: 0, stars: 0, silver: 1.5,
      clouds: { cover: .4, kind: 'cumulus', cirrus: .55 },
      fog: { color: '#d8b48e', near: 350, far: 2600, haze: .0003, height: 140, tint: [1.3, 1.1, .82] } },
    dusk: { sun: [-.85, .05, .3], turb: 7, ray: 3, mie: .005, g: .8, gain: .72, sc: '#ff9c60', li: 1.8, disc: 22,
      ambTop: '#7a759c', ambBot: '#45435f', art: .6, night: .22, stars: .35, silver: 1.6,
      nTop: '#0a1026', nMid: '#000000', glow: '#000000',
      clouds: { cover: .36, kind: 'cumulus', cirrus: .6 },
      fog: { color: '#b98a7c', near: 400, far: 3000, haze: .0003, height: 140, tint: [1.35, 1.06, .82] } },
    overcast: { sun: [.38, .72, .4], turb: 12, ray: 1, mie: .01, g: .7, gain: .5, sc: '#f1efe8', li: .55, disc: 0,
      ambTop: '#d3d8dc', ambBot: '#80868c', night: 0, stars: 0, silver: .3, art: .7, top: '#7c858c', mid: '#b9bec1',
      clouds: { cover: 1, kind: 'overcast', cirrus: 0 },
      fog: { color: '#b0b5b8', near: 350, far: 2600, haze: .0004, height: 200, tint: [1.03, 1.02, 1] } },
    night: { sun: [.3, .4, -.6], turb: 2, ray: 1, mie: .003, g: .8, gain: 0, sc: '#9fb4ff', li: .16, disc: 0,
      ambTop: '#111724', ambBot: '#2b241f', art: 0, night: 1, stars: 1, silver: 1.2,
      nTop: '#03050b', nMid: '#111a2b', glow: '#3b2a1e',
      clouds: { cover: .34, kind: 'cumulus', cirrus: .25 },
      fog: { color: '#121925', near: 300, far: 2600, haze: .0006, height: 60, bank: .35, tint: [1.12, 1.1, 1.18] } },
  };
  const KIND = {
    // soft: edge feather   erode: depth of the billows   shape: how fast a heap narrows with height (noise units)
    // cover above 1 leaves no gaps; ragged: how far the underside of a deck hangs and lifts, as a share of its depth
    cumulus: { base: 1400, thick: 1100, scale: 1700, soft: .04, erode: .15, shape: .3, dark: 0, opacity: 1 },
    overcast: { base: 700, thick: 600, scale: 2600, soft: .3, erode: .05, shape: 0, dark: .16, opacity: 1.2, cover: 1.1, ragged: .5 },
    storm: { base: 520, thick: 900, scale: 2300, soft: .2, erode: .09, shape: .03, dark: .6, opacity: 1.5, cover: 1.14, ragged: .62 },
  };

  function resolve(p = {}) {
    const time = TIME[p.time] ? p.time : 'day', t = TIME[time];
    const c = p.clouds == null ? {} : typeof p.clouds === 'number' ? { cover: p.clouds } : p.clouds === false ? { cover: 0 } : p.clouds;
    const kind = KIND[c.kind] ? c.kind : t.clouds.kind;
    const clouds = { ...KIND[kind], ...t.clouds, wind: [1, .35], speed: 9, ...c, kind };
    if (c.cover == null) clouds.cover = KIND[kind].cover || (t.clouds.kind === 'cumulus' ? t.clouds.cover : .42);
    const fog = p.fog === false ? false : { ...t.fog, ...(p.fog || {}) };
    const o = { ...t, ...p, time, clouds, fog, weather: p.weather || 'none' };
    o.sunDir = new T.Vector3(...(p.sunDir || t.sun)).normalize();
    delete o.sun;
    return o;
  }
  // ---------- driven by the shared look. look.js names a time and weather for each scene and holds its sun,
  // colours, haze and exposure; the sky takes all of them from there so sky, haze and light always agree.
  // null = the scene draws its own sky (the Incursion's two Earths, the Void's darkness).
  const LOOKS = {
    dawn: { time: 'dusk' }, morning: { time: 'day' }, midday: { time: 'day' }, map: { time: 'day' },
    overcast: { time: 'overcast' }, golden: { time: 'golden' }, dusk: { time: 'dusk' },
    night: { time: 'night' }, violet: { time: 'night' },
    wetNight: { time: 'night', clouds: { kind: 'overcast' }, weather: 'rain', stars: 0, moon: 0 },
    snow: { time: 'night', clouds: { kind: 'overcast' }, weather: 'snow', stars: 0, moon: 0 },
    smoke: { time: 'day', clouds: { cover: .34, cirrus: .5 }, weather: 'ash', turb: 9, mie: .004, art: .6 },
    quantum: { time: 'day', art: .8 },
    void: null, incursion: null, incursionOwn: null,
  };
  const ART = { day: .35, golden: .55, dusk: .6, overcast: .7, night: 0 };
  // name: a look.js preset name (or null to judge by the colours); p: that preset, { sky: { top, mid, sun, sunCol, fog, near, far, stars }, li: { dir, sunCol } }
  function fromLook(name, p = {}, extra = {}) {
    if (name in LOOKS && !LOOKS[name]) return null;
    const o = p.sky || {}, li = p.li || {}, base = LOOKS[name] || {};
    const top = C(o.top || '#000'), mid = C(o.mid || '#000'), lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b;
    const hsl = {}; mid.getHSL(hsl);
    const dir = li.dir || o.sun, sunY = dir ? new T.Vector3(...dir).normalize().y : 1;
    const time = base.time || (o.stars || lum(mid) < .05 ? 'night' : !o.sun || hsl.s < .12 ? 'overcast'
      : sunY < .11 ? 'dusk' : sunY < .34 || (hsl.h < .14 && hsl.s > .45) ? 'golden' : 'day');
    const out = { ...base, time, fog: { color: o.fog || o.mid, near: o.near || 400, far: o.far || 2600 }, ...extra };
    if (o.top && o.mid) { if (time === 'night') { out.nTop = o.top; out.nMid = o.mid; } else { out.top = o.top; out.mid = o.mid; out.art = base.art ?? ART[time]; } }
    if (dir) out.sunDir = dir;
    if (time !== 'night' && (li.sunCol || o.sunCol)) out.sc = li.sunCol || o.sunCol;
    if (time === 'night' && !o.stars && out.stars == null) out.stars = 0;
    return out;
  }
  // look.js's world(t, weather): one sun, moon and sky for the whole city at some hour. The four clear-sky times
  // here are keyed to the sun's height as look.js keys its colours, weather lies over them, and the sun, the light on
  // the clouds, the sky's colours and the haze colour are the world's own.
  const lerpV = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k)
    : typeof a === 'string' && a[0] === '#' ? C(a).lerp(C(b), k) : a && a.isColor ? a.clone().lerp(C(b), k) : k < .5 ? a : b;
  function blend(a, b, k) {
    const out = {};
    for (const n in a) out[n] = b[n] === undefined ? a[n] : a[n] && typeof a[n] === 'object' && !Array.isArray(a[n]) && !a[n].isColor ? blend(a[n], b[n], k) : lerpV(a[n], b[n], k);
    for (const n in b) if (!(n in out)) out[n] = b[n];
    return out;
  }
  const ELEV = [-8, 3, 12, 35], NAMES = ['night', 'dusk', 'golden', 'day'];
  function fromWorld(w, extra = {}) {
    const e = w.elevation, x = w.weather || {}, ss = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
    let i = 0; while (i < 2 && e > ELEV[i + 1]) i++;
    const k = ss(ELEV[i], ELEV[i + 1], e), day = w.day ?? ss(-6, 6, e);
    let p = blend(TIME[NAMES[i]], TIME[NAMES[i + 1]], k);
    const deck = Math.max(x.overcast || 0, x.rain || 0, x.snow || 0);
    if (deck > 0) p = blend(p, { ...TIME.overcast, night: p.night, stars: 0, glow: p.glow, nTop: p.nTop, nMid: p.nMid, ambTop: C(p.ambTop).lerp(C(TIME.overcast.ambTop), day), ambBot: C(p.ambBot).lerp(C(TIME.overcast.ambBot), day), li: p.li * (1 - .7 * day), gain: p.gain * .8, fog: { ...TIME.overcast.fog, bank: p.fog.bank || 0, height: p.fog.height, haze: p.fog.haze } }, deck);
    if (x.smoke) p = blend(p, { ...p, turb: 9, mie: .004, clouds: { ...p.clouds, cover: .34, cirrus: .5 }, art: Math.max(p.art || 0, .6) }, x.smoke);
    delete p.sun; delete p.nTop; delete p.nMid;
    const kind = deck > .5 ? (x.rain > .5 && day > .5 ? 'storm' : 'overcast') : 'cumulus';
    const cl = p.clouds;
    // look.js's 'brooding' weather: a heavy, dark-based storm deck with breaks in it, its edges lit hard from the low sun
    const brood = (x.brood || 0) > .5 && day > .5 ? { clouds: { kind: 'storm', cover: .9, cirrus: 0, base: 1000, thick: 1100 }, ambTop: '#566578', ambBot: '#252c37', li: .16, silver: 3.4, gain: p.gain * .8 } : null;
    // by night the scattering is dark and the world's own gradient carries the sky
    return { ...p, time: e < -3 ? 'night' : NAMES[k > .5 ? i + 1 : i], art: (p.art ?? .4) + (1 - (p.art ?? .4)) * (1 - day),
      top: w.top, mid: w.mid, sunDir: w.sunDir.toArray(), sunTrue: w.sunDir.toArray(), lightDir: w.keyDir.toArray(), moonDir: w.moon ? w.keyDir.toArray() : undefined,
      sc: w.moon ? TIME.night.sc : w.sun, stars: w.stars ?? p.stars, moon: (w.stars ?? 1) > .5 && day < .5 ? 1 : 0,
      clouds: kind === 'cumulus' ? { kind, cover: +cl.cover.toFixed(2), cirrus: +(cl.cirrus || 0).toFixed(2) } : { kind, cirrus: 0 },
      weather: x.rain > .5 ? 'rain' : x.snow > .5 ? 'snow' : x.smoke > .5 ? 'ash' : 'none',
      fog: { haze: p.fog.haze, height: p.fog.height, bank: p.fog.bank || 0, tint: p.fog.tint }, ...brood, ...extra };
  }
  // The options lib.js K.sky(S, o) takes, as a preset here.
  const fromLegacy = (o, extra) => fromLook(null, { sky: o }, extra);

  // ---------- shared noise: one small random texture, read with smooth interpolation as value noise
  let noiseTex = null;
  function noise() {
    if (noiseTex) return noiseTex;
    const n = 256, d = new Uint8Array(n * n * 4);
    let s = 20120504;
    for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = (s >>> 24) & 255; }
    // green is red moved by (37, 239): one read then gives two neighbouring slices of a 3D noise
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[(y * n + x) * 4 + 1] = d[(((y + 239) % n) * n + (x + 37) % n) * 4];
    noiseTex = new T.DataTexture(d, n, n, T.RGBAFormat);
    noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = T.LinearFilter;
    noiseTex.generateMipmaps = false; noiseTex.needsUpdate = true;
    if (window.K && K.shared) K.shared(noiseTex);
    return noiseTex;
  }

  // ---------- aerial perspective, in every fogged material.
  // Three's fog is one colour by distance. This adds a haze layer that thins with height (so street level
  // sits in it and tower tops stand clear, and night scenes get a low bank), and warms the haze toward the sun.
  // The values are shared typed arrays set as each scene starts to draw, so several scenes can be on screen at once.
  const G = { sun: new Float32Array(4), tint: new Float32Array(4), h: new Float32Array(4) };
  (function patchFog() {
    const S = T.ShaderChunk;
    if (S.fog_pars_fragment.includes('skyFogSun')) return;
    S.fog_pars_vertex += '\n#ifdef USE_FOG\n\tvarying vec3 vSkyRay;\n#endif\n';
    S.fog_vertex += '\n#ifdef USE_FOG\n\tvSkyRay = mvPosition.xyz * mat3( viewMatrix );\n#endif\n';
    S.fog_pars_fragment += '\n#ifdef USE_FOG\n\tvarying vec3 vSkyRay;\n\tuniform vec4 skyFogSun, skyFogTint, skyFogH;\n#endif\n';
    const f = S.fog_fragment, i = f.indexOf('#endif', f.indexOf('fogFactor')) + 6;
    S.fog_fragment = f.slice(0, i) + `
	vec3 skyFogCol = fogColor;
	if ( skyFogTint.w > 0. ) {
		float skyD = length( vSkyRay ), skyY = cameraPosition.y + vSkyRay.y;
		// far tops stand a little clearer than the streets under them
		fogFactor *= 1. - skyFogH.z * smoothstep( 0., skyFogH.w, skyY ) * ( 1. - smoothstep( .55, .98, fogFactor ) );
		// a layer that thins with height, integrated along the line of sight
		float skyE0 = exp( - skyFogH.x * max( cameraPosition.y - skyFogH.y, 0. ) ), skyE1 = exp( - skyFogH.x * max( skyY - skyFogH.y, 0. ) );
		float skyDy = skyFogH.x * vSkyRay.y;
		fogFactor = 1. - ( 1. - fogFactor ) * exp( - skyFogSun.w * skyD * ( abs( skyDy ) > .01 ? ( skyE0 - skyE1 ) / skyDy : skyE0 ) );
		float skyS = max( dot( vSkyRay, skyFogSun.xyz ) / max( skyD, 1e-4 ), 0. );
		skyFogCol *= mix( vec3( 1. ), skyFogTint.rgb, skyS * skyS * skyS );
	}` + f.slice(i).replace(/\bfogColor\b/g, 'skyFogCol');
    for (const k in T.ShaderLib) {
      const u = T.ShaderLib[k].uniforms;
      if (u && u.fogColor) { u.skyFogSun = { value: G.sun }; u.skyFogTint = { value: G.tint }; u.skyFogH = { value: G.h }; }
    }
  })();

  // ---------- the dome
  const VS = `// drawn first, at the far plane
    varying vec3 v;
    void main() { v = position; gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; }`;
  const FS = `
    uniform sampler2D nz, ct;
    uniform vec2 bake;   // clouds ready, drift (turn per second)
    uniform vec3 sd, md, ld, sc, lc, mist, fogTint, bR, bM, nTop, nMid, glow, ambTop, ambBot, aTop, aMid, ground;
    uniform vec4 P;    // sun strength, sun fade, mie g, gain
    uniform vec4 Q;    // night, painted-gradient mix, time, horizon band
    uniform vec4 cA;   // cover, opacity, base, thickness
    uniform vec4 cB;   // 1 / scale, softness, erosion, top shaping
    uniform vec4 cC;   // cirrus, cirrus height, dark bases, silver lining
    uniform vec4 M;    // cos moon radius, phase, moon brightness, stars
    uniform vec4 D;    // sun disc brightness, cos sun radius, shafts, city glow on cloud bases
    uniform vec4 G2;   // sky contrast, saturation, how far cloud shade takes the sky's colour
    uniform vec2 wind;
    varying vec3 v;
    const mat2 R2 = mat2( 1.6, 1.2, -1.2, 1.6 );
    float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return texture2D( nz, ( i + f + .5 ) / 256. ).r; }
    float fbm( vec2 p ) { float s = 0., a = .5; for ( int i = 0; i < 3; i ++ ) { s += a * n2( p ); p = R2 * p + 11.7; a *= .5; } return s / .875; }
    float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
    float hash3( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }

    // Preetham scattering, as in three.js examples/js/objects/Sky.js, with the per-frame terms worked out in JS.
    vec3 scatter( vec3 d, out vec3 fex ) {
      float zc = max( d.y, 0. ), za = acos( zc );
      float inv = 1. / ( zc + .15 * pow( 93.885 - za * 57.29578, - 1.253 ) );
      fex = exp( - ( bR * 8400. + bM * 1250. ) * inv );
      float c = dot( d, sd ), r = c * .5 + .5;
      vec3 bRT = bR * .05968310 * ( 1. + r * r );
      vec3 bMT = bM * .07957747 * ( 1. - P.z * P.z ) / pow( 1. - 2. * P.z * c + P.z * P.z, 1.5 );
      vec3 k = P.x * ( bRT + bMT ) / ( bR + bM );
      vec3 lin = pow( k * ( 1. - fex ), vec3( 1.5 ) );
      lin *= mix( vec3( 1. ), pow( k * fex, vec3( .5 ) ), clamp( pow( 1. - sd.y, 5. ), 0., 1. ) );
      vec3 t = ( lin + .1 * fex ) * .04 + vec3( 0., .0003, .00075 );
      return pow( t, vec3( 1. / ( 1.2 + 1.2 * P.y ) ) );
    }

    void main() {
      vec3 d = normalize( v );
      float y = d.y, up = max( y, 0. );
      vec3 du = normalize( vec3( d.x, max( y, .0005 ), d.z ) );
      vec3 fex;
      vec3 col = pow( scatter( du, fex ), vec3( G2.x ) ) * P.w;
      col = mix( vec3( dot( col, vec3( .2126, .7152, .0722 ) ) ), col, G2.y );
      // the painted gradient a scene was authored with, hotter toward the sun and cooler away from it
      float toSun = dot( normalize( d.xz + 1e-5 ), normalize( sd.xz + 1e-5 ) );
      vec3 art = mix( aMid, aTop, pow( up, .55 ) );
      art *= mix( vec3( 1. ), mix( vec3( .8, .86, 1.06 ), vec3( 1.22, 1.06, .86 ), toSun * .5 + .5 ), G2.w * ( 1. - up ) );
      col = mix( col, art, Q.y );
      float c = dot( d, sd );

      // night: deep gradient, the glow of the city on the horizon, stars
      vec3 nightCol = mix( nMid, nTop, pow( up, .42 ) ) + glow * exp( - up * 7. );
      col += nightCol * Q.x;
      vec3 sky = col;
      #ifndef ENV_SKY
      if ( M.w > 0. && y > 0. ) {
        vec3 p = d * 170., i = floor( p ), f = fract( p ) - .5;
        float h = hash3( i );
        vec3 off = vec3( hash3( i + 3.1 ), hash3( i + 7.7 ), hash3( i + 13.3 ) ) - .5;
        float r = length( f - off * .6 ), big = hash3( i + 21.9 );
        float tw = .75 + .25 * sin( Q.z * ( 1.5 + 3. * big ) + h * 90. );
        col += mix( vec3( 1., .86, .7 ), vec3( .75, .86, 1. ), hash3( i + 31.7 ) ) * step( 1. - .028 * M.w, h )
          * smoothstep( .05 + .09 * big, 0., r ) * ( .5 + 3. * big * big ) * tw * M.w * smoothstep( .0, .3, y );
      }
      #endif
      // moon: a lit sphere with a phase, soft seas and a halo
      if ( M.z > 0. ) {
        float mc = dot( d, md );
        if ( mc > M.x ) {
          vec3 ux = normalize( cross( md, vec3( 0., 1., 0. ) ) ), uy = cross( ux, md );
          vec2 mq = vec2( dot( d, ux ), dot( d, uy ) ) / sqrt( 1. - M.x * M.x );
          vec3 n = vec3( mq, sqrt( max( 1. - dot( mq, mq ), 0. ) ) );
          float lit = smoothstep( - .04, .3, dot( n, normalize( vec3( sin( M.y ), .22, - cos( M.y ) ) ) ) );
          float seas = mix( .5, 1., smoothstep( .38, .62, fbm( mq * 2.1 + 7. ) ) );
          float edge = smoothstep( 1., .93, length( mq ) );
          col = mix( col, vec3( .93, .95, 1. ) * M.z * ( lit * seas * ( .55 + .45 * n.z ) + .012 ), edge );
        }
        float mh = max( mc, 0. );
        col += vec3( .6, .7, 1. ) * M.z * ( .05 * pow( mh, 600. ) + .012 * pow( mh, 40. ) );
      }
      // sun: a disc with a darker limb, reddened by the air it shines through, and its glare
      if ( D.x > 0. && c > 0. ) {
        float disc = smoothstep( D.y, D.y + .00003, c ), limb = .55 + .45 * smoothstep( D.y, 1., c );
        vec3 through = mix( vec3( 1. ), fex / max( max( fex.r, fex.g ), max( fex.b, 1e-4 ) ), .8 );
        #ifdef ENV_SKY
          col += sc * through * min( D.x, 6. ) * smoothstep( D.y - .002, D.y + .001, c );
        #else
          col += sc * through * ( D.x * disc * limb + 1.1 * pow( c, 1800. ) + .22 * pow( c, 160. ) ) * smoothstep( - .012, .004, y );
        #endif
      }

      // clouds: baked once as light, shade and cover (see CLOUD), coloured here so they follow the sky
      float h0 = cA.z - cameraPosition.y;
      if ( bake.x > 0. && h0 > 40. ) {
        float az = atan( d.z, d.x ) - Q.z * bake.y;
        vec4 ck = texture2D( ct, vec2( az * .15915494, sqrt( asin( clamp( du.y, 0., 1. ) ) * .63661977 ) ) ) * smoothstep( 40., 400., h0 ) * bake.x;
        float lf = max( dot( d, ld ), 0. ), hf = ck.g / max( ck.a, 1e-3 );
        vec3 amb = mix( vec3( 1. ), sky / max( dot( sky, vec3( .2126, .7152, .0722 ) ), 1e-3 ), G2.z );
        // forward scattering: thin edges toward the light take a bright rim
        vec3 cl = lc * ( ck.r * 1.5 + ck.b * cC.w * ( .9 * pow( lf, 6. ) + 4. * pow( lf, 60. ) ) )
          + mix( ambBot, ambTop, hf ) * amb * ck.a + glow * D.w * ( ck.a - ck.g );
        cl *= 1. - cC.z * ( 1. - hf * hf );
        #ifdef SHAFTS
          // light fanning out through the gaps
          if ( D.z > 0. && c > 0. ) {
            vec3 ux = normalize( cross( sd, vec3( 0., 1., 0. ) ) ), uy = cross( ux, sd );
            vec2 sq = vec2( dot( d, ux ), dot( d, uy ) ); float r = length( sq ); sq /= max( r, 1e-4 );
            float ray = n2( sq * 5. + Q.z * .01 ) * n2( sq * 13. + 3. - Q.z * .013 );
            col += sc * D.z * smoothstep( .16, .5, ray ) * smoothstep( .95, .1, r ) * smoothstep( .01, .12, r ) * c * ( .35 + .65 * ck.a );
          }
        #endif
        col = col * ( 1. - ck.a ) + cl;
      }
      #ifdef ENV_SKY
        col = mix( ground, col, smoothstep( - .03, .02, y ) );
      #endif
      gl_FragColor = vec4( col, 1. );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #ifndef ENV_SKY
        // the horizon is the haze the far city fades into, warmed toward the sun exactly as the fog is
        float s3 = max( dot( du, sd ), 0. );
        vec3 hz = mist * mix( vec3( 1. ), fogTint, s3 * s3 * s3 );
        gl_FragColor.rgb = mix( linearToOutputTexel( vec4( hz, 1. ) ).rgb, gl_FragColor.rgb, smoothstep( 0., Q.w, y ) );
        gl_FragColor.rgb += ( ign( gl_FragCoord.xy ) - .5 ) / 255.;
      #endif
    }`;

  const U = v => ({ value: v });
  function skyUniforms(o) {
    const s = o.sunDir, night = o.night > .5;
    // The scattering sun: unless the true sun is given, by night it is under the horizon and the direction is the moon's.
    const sun = o.sunTrue ? new T.Vector3(...o.sunTrue).normalize() : night ? new T.Vector3(-s.x, -.6, -s.z).normalize() : s.clone();
    const up = Math.max(-1, Math.min(1, sun.y));
    const sunE = 1000 * Math.max(0, 1 - Math.exp(-((1.6110731556870734 - Math.acos(up)) / 1.5)));
    const fade = 1 - Math.min(1, Math.max(0, 1 - Math.exp(sun.y)));
    const rc = o.ray - (1 - fade);
    const bR = new T.Vector3(5.804542996261093e-6, 1.3562911419845635e-5, 3.0265902468824876e-5).multiplyScalar(rc);
    const bM = new T.Vector3(1.8399918514433978e14, 2.7798023919660528e14, 4.0790479543861094e14).multiplyScalar(.434 * (.2 * o.turb) * 10e-18 * o.mie);
    const cl = o.clouds, fog = o.fog || {}, sc = C(o.sc);
    const moonR = (o.moonSize || 1.5) * Math.PI / 180, sunR = (o.sunSize || .85) * Math.PI / 180;
    const wl = Math.hypot(cl.wind[0], cl.wind[1]) || 1;
    const moon = o.moonDir ? new T.Vector3(...o.moonDir).normalize() : night ? s.clone() : new T.Vector3(-s.x, .5, -s.z).normalize();
    return {
      nz: U(noise()), ct: U(null), bake: U(new T.Vector2(0, cl.speed / 6000)), sd: U(sun), md: U(moon), ld: U(o.lightDir ? new T.Vector3(...o.lightDir).normalize() : night ? moon.clone() : new T.Vector3(s.x, Math.max(s.y, .06), s.z).normalize()),
      sc: U(sc), lc: U(sc.clone().multiplyScalar(o.li)), mist: U(C(fog.color || o.mid || '#c3ccd3')),
      fogTint: U(new T.Vector3(...(fog.tint || [1, 1, 1]))), bR: U(bR), bM: U(bM),
      nTop: U(C(o.nTop || '#000')), nMid: U(C(o.nMid || '#000')), glow: U(C(o.glow || '#000')),
      ambTop: U(C(o.ambTop)), ambBot: U(C(o.ambBot)), aTop: U(C(o.top || '#000')), aMid: U(C(o.mid || '#000')),
      ground: U(C(o.ground || fog.color || '#555').multiplyScalar(.55)),
      P: U(new T.Vector4(sunE, fade, o.g, o.gain)),
      Q: U(new T.Vector4(o.night, o.top && o.mid ? o.art ?? .4 : 0, 0, o.band ?? .1)),
      G2: U(new T.Vector4(o.contrast ?? 1, o.sat ?? 1, o.ambSky ?? .25, o.sunSide ?? (o.time === 'golden' || o.time === 'dusk' ? 1 : .3))),
      cA: U(new T.Vector4(cl.cover, cl.opacity, cl.base, cl.thick)),
      cB: U(new T.Vector4(1 / cl.scale, cl.soft, cl.erode, cl.shape)),
      cC: U(new T.Vector4(cl.cirrus || 0, cl.cirrusHeight || 7500, cl.dark, o.silver)),
      M: U(new T.Vector4(Math.cos(moonR), o.moonPhase ?? 2.1, o.night > .5 || o.moon ? (o.moon ?? 1) * 2.2 : 0, o.stars)),
      D: U(new T.Vector4(o.disc, Math.cos(sunR), FULL ? o.shafts ?? (o.time === 'golden' || o.time === 'dusk' ? .1 : 0) : 0, .5 * o.night)),
      wind: U(new T.Vector2(cl.wind[0] / wl, cl.wind[1] / wl).multiplyScalar(cl.speed / cl.scale)),
    };
  }
  function skyMaterial(o, env) {
    const defines = {};
    if (FULL && !env) defines.SHAFTS = 1;
    if (env) defines.ENV_SKY = 1;
    return new T.ShaderMaterial({ uniforms: skyUniforms(o), vertexShader: VS, fragmentShader: FS, defines,
      side: T.BackSide, depthWrite: false, depthTest: false, fog: false });
  }
  // ---------- clouds, baked.
  // The layer is marched properly (many steps, light marched toward the sun) but only once, into a panorama of
  // the upper sky: r = sunlight reaching the cloud, g = height in the layer (for the shade colour), b = thin edges
  // toward the light, a = cover; r, g, b premultiplied. The dome reads one texel, so a phone pays what a desktop does.
  const CLOUD = `
    uniform sampler2D nz;
    uniform vec3 ld; uniform vec4 cA, cB, cC; uniform float camY, ragged;
    varying vec2 vUv;
    const mat2 R2 = mat2( 1.6, 1.2, -1.2, 1.6 );
    float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return texture2D( nz, ( i + f + .5 ) / 256. ).r; }
    float n3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
      vec2 rg = texture2D( nz, ( i.xy + vec2( 37., 239. ) * i.z + f.xy + .5 ) / 256. ).rg; return mix( rg.x, rg.y, f.z ); }
    float fbm( vec2 p ) { float s = 0., a = .5; for ( int i = 0; i < 4; i ++ ) { s += a * n2( p ); p = R2 * p + 11.7; a *= .5; } return s / .9375; }
    float shell( float y, float h ) { const float R = 260000.; return sqrt( R * R * y * y + 2. * R * h + h * h ) - R * y; }
    // a field of heaps with flat bases, their tops narrowing as they rise, their flanks broken into billows
    float map( vec3 q, float hf, int fine ) {
      float b = .5 * n3( q ) + .25 * n3( q * 2.03 + 7.1 ) + .125 * n3( q * 4.1 + 3.7 );
      b = b / .875 + .22 * ( n2( q.xz * .19 + 40. ) - .5 );
      float d = b - mix( .8, .2, cA.x ) - cB.w * hf * hf;
      // a deck's underside hangs in places and lifts in others, so it reads as light and dark patches from below
      float lowf = hf - ragged * n2( q.xz * 1.7 + 3. ) * ( .55 + .45 * n2( q.xz * 4.3 + 8. ) );
      float prof = smoothstep( 0., .09, lowf ) * smoothstep( 1., .8, hf ), deck = max( cA.x - 1., 0. ) * 2.5 * cB.y * prof;
      d *= prof;
      if ( d <= - cB.z && deck <= 0. ) return 0.;
      if ( fine > 0 ) { vec3 r = q * 5.3; d -= cB.z * ( .6 * abs( 2. * n3( r ) - 1. ) + .3 * abs( 2. * n3( r * 2.1 + 5. ) - 1. ) + .15 * abs( 2. * n3( r * 4.3 + 9. ) - 1. ) ) * ( 1.2 - .5 * hf ); }
      // a deck (cover above 1) never thins to a hole
      return clamp( max( d, deck ) / cB.y, 0., 1. );
    }
    void main() {
      float az = vUv.x * 6.2831853, el = vUv.y * vUv.y * 1.5707963;   // more rows near the horizon, where the camera looks
      vec3 d = vec3( cos( el ) * cos( az ), max( sin( el ), .0005 ), cos( el ) * sin( az ) );
      vec4 acc = vec4( 0. );
      float h0 = max( cA.z - camY, 60. );
      if ( cA.x > 0. ) {
        float t0 = shell( d.y, h0 ), t1 = shell( d.y, h0 + cA.w ), dt = ( t1 - t0 ) / float( STEPS ), tr = 1.;
        vec3 ln = normalize( vec3( ld.x, max( ld.y, .12 ), ld.z ) );
        for ( int i = 0; i < STEPS; i ++ ) {
          float f = ( float( i ) + .5 ) / float( STEPS ), t = mix( t0, t1, f );
          vec3 q = vec3( d.x * t, f * cA.w, d.z * t ) * cB.x;
          float dn = map( q, f, 1 );
          if ( dn > .002 ) {
            // how much cloud lies between here and the light
            float ls = 0.;
            for ( int j = 1; j <= 5; j ++ ) { float s = float( j ) * float( j ) * 22.; ls += map( q + ln * s * cB.x, f + ln.y * s / cA.w, j < 3 ? 1 : 0 ) * float( j ); }
            float sun = exp( - .2 * ls ) * ( 1. - exp( - 4. * dn - .3 ) ) * 1.25, thin = exp( - .7 * ls ) * ( 1. - dn * .5 );
            float a = 1. - exp( - dn * cA.y * dt / 140. );
            acc.rgb += tr * a * vec3( sun * mix( .7, 1., f ), f, thin ); tr *= 1. - a;
            if ( tr < .01 ) break;
          }
        }
        // far cloud melts toward the horizon
        acc = vec4( acc.rgb, 1. - tr ) * exp( - t0 / 42000. );
      }
      if ( cC.x > 0. ) {
        // high thin cloud behind: patches of fine strands combed by the wind
        float t = shell( d.y, cC.y - camY );
        vec2 p = d.xz * t * .00011; p = vec2( p.x * .82 + p.y * .57, p.y * .82 - p.x * .57 );
        float w = fbm( vec2( p.x, p.y * 5. ) + 1.4 * vec2( n2( p * .8 ), n2( p * .8 + 9. ) ) );
        float a = clamp( smoothstep( .42, .8, w ) * smoothstep( .45, .7, fbm( p * .45 + 3. ) ) * cC.x * exp( - t / 60000. ), 0., .75 );
        acc += ( 1. - acc.a ) * a * vec4( .3, 1., .55, 1. );
      }
      gl_FragColor = acc;
    }`;
  const bakes = new Map(), STRIPS = 8;
  const cloudMaterial = (u, camY, ragged, small) => new T.ShaderMaterial({ uniforms: { nz: u.nz, ld: u.ld, cA: u.cA, cB: u.cB, cC: u.cC, camY: U(camY), ragged: U(ragged || 0) }, defines: { STEPS: small ? 20 : FULL ? 64 : 40 },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: CLOUD, depthTest: false, depthWrite: false, toneMapped: false });
  // ---------- programs kept (engine.js): the cloud march and the reflection sky are slow to compile. One material
  // per variant is kept so its program outlives the bake, and warm(compile) lets the engine start all three on the
  // driver's threads while the map is idle: compile(scene, camera) is called once per variant.
  const held = new Map();
  function hold(key, m) { if (held.has(key)) m.dispose(); else held.set(key, m); }
  function warm(compile) {
    const o = resolve({}), u = skyUniforms(o), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    for (const small of [false, true]) {
      const m = cloudMaterial(u, 60, 0, small), k = 'cloud' + m.defines.STEPS, sc = new T.Scene(), mesh = new T.Mesh(new T.PlaneGeometry(2, 2), m);
      mesh.frustumCulled = false; sc.add(mesh); compile(sc, cam); hold(k, m);
    }
    const m = skyMaterial(o, true), sc = new T.Scene(), mesh = new T.Mesh(domeGeo(), m); mesh.frustumCulled = false; sc.add(mesh);
    compile(sc, new T.PerspectiveCamera(90, 1, .1, 100)); hold('env', m);
  }
  let bakeScene = null, bakeCam = null, bakeMesh = null;
  // Returns the shared bake for these clouds; call step() until it reports done (a strip per frame keeps slow GPUs smooth).
  function bakeClouds(renderer, o, camY, small) {
    const cl = o.clouds, u = skyUniforms(o), night = o.time === 'night';
    const key = JSON.stringify([cl.cover, cl.opacity, cl.base, cl.thick, cl.scale, cl.soft, cl.erode, cl.shape, cl.cirrus, cl.ragged || 0, u.ld.value.toArray().map(x => +x.toFixed(2)), Math.round(camY / 150), night, !!small]);
    let b = bakes.get(key);
    if (b) { b.refs++; return b; }
    const w = small ? 512 : Math.min(FULL ? 4096 : 2048, renderer.capabilities.maxTextureSize), h = w / 4;
    const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping });
    rt.scissorTest = true;
    const m = cloudMaterial(u, camY, cl.ragged, small);
    if (!bakeScene) { bakeScene = new T.Scene(); bakeCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); bakeMesh = new T.Mesh(new T.PlaneGeometry(2, 2)); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh); }
    b = { rt, refs: 1, key, strip: 0, done: false,
      step(all) {
        if (b.done) return true;
        const keep = renderer.getRenderTarget(), auto = renderer.autoClear;
        bakeMesh.material = m; renderer.autoClear = false;
        do {
          rt.scissor.set(Math.floor(b.strip * w / STRIPS), 0, Math.ceil(w / STRIPS), h);
          renderer.setRenderTarget(rt); renderer.render(bakeScene, bakeCam);
        } while (++b.strip < STRIPS && all);
        renderer.setRenderTarget(keep); renderer.autoClear = auto;
        if (b.strip >= STRIPS) { b.done = true; hold('cloud' + m.defines.STEPS, m); }
        return b.done;
      } };
    bakes.set(key, b);
    return b;
  }
  function releaseBake(b) { if (b && --b.refs <= 0) { b.rt.dispose(); bakes.delete(b.key); } }

  let box = null;
  const domeGeo = () => box || (box = new T.BoxGeometry(2, 2, 2));

  // ---------- weather: stateless particles in a box that wraps around a point ahead of the camera
  const WRAP = `
    uniform float time, range;
    vec3 wrap( vec3 p ) {
      vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] );
      vec3 c = cameraPosition + fwd * range * .42;
      return mod( p - c + .5 * range, range ) - .5 * range + c;
    }
    float edge( vec3 p ) {
      vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] );
      vec3 e = abs( p - cameraPosition - fwd * range * .42 ) / ( .5 * range );
      return smoothstep( 1., .8, max( e.x, max( e.y, e.z ) ) );
    }`;
  const LOGV = '\n#include <common>\n#include <logdepthbuf_pars_vertex>\n', LOGF = '\n#include <logdepthbuf_pars_fragment>\n';
  const rnd = (n, k) => { const a = new Float32Array(n * k); let s = 9781 + n * 7 + k; for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; a[i] = (s >>> 8) / 16777216; } return a; };
  const viewport = new T.Vector4();
  function quadInstances(n) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('seed', new T.InstancedBufferAttribute(rnd(n, 4), 4));
    g.instanceCount = n;
    return g;
  }
  const particleMat = (o) => new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, ...o });

  function rain(o, W) {
    const n = Math.round((FULL ? 26000 : 7000) * (W.amount ?? 1));
    const m = particleMat({
      uniforms: { time: U(0), range: U(90), vel: U(new T.Vector3(W.wind?.[0] ?? 2.2, -(W.fall ?? 21), W.wind?.[1] ?? .8)), col: U(C(W.color || (o.night > .5 ? '#93a4c4' : '#dfe6ee'))), alpha: U(W.alpha ?? (o.night > .5 ? .5 : .42)) },
      vertexShader: LOGV + WRAP + `
        attribute vec4 seed; uniform vec3 vel; varying vec2 vUv; varying float vA;
        void main() {
          float k = range / 90.;
          vec3 p = wrap( seed.xyz * range + vel * k * time * ( .75 + .5 * seed.w ) );
          vec3 ax = normalize( vel ), tc = cameraPosition - p; float dist = length( tc );
          vec3 side = normalize( cross( ax, tc ) );
          // never thinner than a pixel or so: far streaks dim instead of shimmering
          float w = .017 * k * ( .7 + .6 * seed.w ), wMin = dist * .0007, len = ( .6 + .8 * seed.w ) * k * 2.;
          vec3 wp = p + ax * ( position.y - .5 ) * len + side * position.x * max( w, wMin );
          vUv = position.xy; vA = edge( p ) * min( 1., w / wMin ) * smoothstep( .6 * k, 3. * k, dist );
          vec4 mvPosition = viewMatrix * vec4( wp, 1. );
          gl_Position = projectionMatrix * mvPosition;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: LOGF + `
        uniform vec3 col; uniform float alpha; varying vec2 vUv; varying float vA;
        void main() {
          #include <logdepthbuf_fragment>
          float a = ( 1. - abs( vUv.x ) ) * smoothstep( 0., .25, vUv.y ) * smoothstep( 1., .5, vUv.y ) * vA * alpha;
          gl_FragColor = vec4( col, a );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const mesh = new T.Mesh(quadInstances(n), m);
    const out = [mesh];
    if (FULL && W.splash !== false) {
      // rings where drops land on the street
      const sm = particleMat({
        uniforms: { time: U(0), range: U(90), col: m.uniforms.col, alpha: U((W.alpha ?? .3) * 1.5), gy: U(W.ground ?? .06) },
        vertexShader: LOGV + WRAP + `
          attribute vec4 seed; uniform float gy; varying vec2 vUv; varying float vA;
          void main() {
            float k = min( range, 140. ), life = fract( time * ( 1.4 + seed.w ) + seed.y * 9. ), cyc = floor( time * ( 1.4 + seed.w ) + seed.y * 9. );
            vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], 0., viewMatrix[ 2 ][ 2 ] );
            vec2 c = cameraPosition.xz + normalize( fwd.xz + 1e-5 ) * k * .4;
            vec2 s = fract( seed.xz + cyc * vec2( .618, .381 ) ) * k;
            vec2 xz = mod( s - c + .5 * k, k ) - .5 * k + c;
            vec3 p = vec3( xz.x, gy, xz.y );
            float r = ( .03 + .16 * life ) * ( .7 + .6 * seed.w ), dist = length( cameraPosition - p );
            vUv = vec2( position.x, position.y * 2. - 1. );
            vA = ( 1. - life ) * smoothstep( .5 * k, .3 * k, length( xz - c ) ) * smoothstep( 160., 30., dist );
            vec4 mvPosition = viewMatrix * vec4( p + vec3( vUv.x, 0., vUv.y ) * r, 1. );
            gl_Position = projectionMatrix * mvPosition;
            #include <logdepthbuf_vertex>
          }`,
        fragmentShader: LOGF + `
          uniform vec3 col; uniform float alpha; varying vec2 vUv; varying float vA;
          void main() {
            #include <logdepthbuf_fragment>
            float r = length( vUv ), a = smoothstep( .45, .75, r ) * smoothstep( 1., .8, r ) * vA * alpha;
            if ( a < .004 ) discard;
            gl_FragColor = vec4( col, a );
            #include <tonemapping_fragment>
            #include <encodings_fragment>
          }`,
      });
      sm.polygonOffset = true; sm.polygonOffsetFactor = -2; sm.polygonOffsetUnits = -4;
      out.push(new T.Mesh(quadInstances(4200), sm));
    }
    return out;
  }

  // snow and ash: soft round flakes as points
  function flakes(o, W, ash) {
    const n = Math.round((FULL ? (ash ? 9000 : 20000) : (ash ? 2600 : 6000)) * (W.amount ?? 1));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(rnd(n, 3), 3));
    g.setAttribute('seed', new T.Float32BufferAttribute(rnd(n, 4), 4));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9);
    const night = o.night > .5;
    const m = particleMat({
      uniforms: { time: U(0), range: U(70), px: U(500), size: U(W.size ?? (ash ? .1 : .085)),
        vel: U(new T.Vector3(W.wind?.[0] ?? (ash ? 1.6 : .7), -(W.fall ?? (ash ? .25 : 1.5)), W.wind?.[1] ?? (ash ? .7 : .3))),
        col: U(C(W.color || (ash ? '#4a4540' : night ? '#c9d4ea' : '#f4f7fb'))), alpha: U(W.alpha ?? (ash ? .8 : .88)), ember: U(ash ? W.embers ?? .07 : 0) },
      vertexShader: LOGV + WRAP + `
        attribute vec4 seed; uniform vec3 vel; uniform float px, size, ember; varying float vA, vE;
        void main() {
          float k = range / 70., t = time;
          vec3 p = position * range + vel * k * t * ( .55 + .9 * seed.x );
          // flakes wander; ash tumbles on the hot air
          p += k * vec3( sin( t * ( .5 + seed.y ) + seed.z * 40. ), ${ash ? '1.6 * sin( t * ( .3 + .5 * seed.w ) + seed.x * 30. )' : '.25 * sin( t * .8 + seed.w * 20. )'}, cos( t * ( .4 + seed.z ) + seed.y * 31. ) ) * ( .35 + .9 * seed.w );
          p = wrap( p );
          vec4 mvPosition = viewMatrix * vec4( p, 1. );
          gl_Position = projectionMatrix * mvPosition;
          float s = size * k * ( .45 + 1.3 * seed.w * seed.w ) * px / max( - mvPosition.z, .1 );
          vE = step( 1. - ember, seed.y ) * ( .55 + .45 * sin( t * ( 5. + 9. * seed.x ) + seed.z * 50. ) );
          vA = edge( p ) * min( 1., s / 1.6 ) * smoothstep( .5 * k, 2.5 * k, - mvPosition.z )${ash ? ' * ( .6 + .4 * sin( t * ( 2. + 4. * seed.z ) + seed.x * 70. ) )' : ''};
          gl_PointSize = clamp( s, 1.6, 90. );
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: LOGF + `
        uniform vec3 col; uniform float alpha; varying float vA, vE;
        void main() {
          #include <logdepthbuf_fragment>
          float r = length( gl_PointCoord - .5 ) * 2., a = smoothstep( 1., .35, r ) * vA * alpha;
          if ( a < .004 ) discard;
          gl_FragColor = vec4( mix( col, vec3( 9., 2.6, .5 ), vE ), a );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    const pts = new T.Points(g, m);
    pts.onBeforeRender = (r, sc, cam) => { r.getCurrentViewport(viewport); m.uniforms.px.value = viewport.w * .5 * cam.projectionMatrix.elements[5]; };
    return [pts];
  }

  // drifting sheets: smoke for the aftermath, mist for the low bank on a night street
  function drift(o, W) {
    const n = Math.round((FULL ? W.count : W.count * .4));
    const m = particleMat({
      uniforms: { time: U(0), range: U(W.range), nz: U(noise()), col: U(C(W.color)), col2: U(C(W.color2 || W.color)), alpha: U(W.alpha),
        y: U(new T.Vector2(W.y0, W.y1)), size: U(W.size), vel: U(new T.Vector3(W.wind[0], 0, W.wind[1])) },
      vertexShader: LOGV + `
        uniform float time, range, size; uniform vec2 y; uniform vec3 vel;
        attribute vec4 seed; varying vec2 vUv; varying float vA, vS, vH;
        void main() {
          vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], 0., viewMatrix[ 2 ][ 2 ] );
          vec2 c = cameraPosition.xz + normalize( fwd.xz + 1e-5 ) * range * .35;
          vec2 s = seed.xz * range + vel.xz * time * ( .6 + .8 * seed.w );
          vec2 xz = mod( s - c + .5 * range, range ) - .5 * range + c;
          float r = size * ( .6 + .9 * seed.w );
          vec3 p = vec3( xz.x, mix( y.x, y.y, seed.y * seed.y ) + r * .35, xz.y );
          vec2 e = abs( xz - c ) / ( .5 * range );
          vUv = vec2( position.x, position.y * 2. - 1. ); vS = seed.w * 37. + seed.x * 11.; vH = seed.y;
          vec4 mvPosition = viewMatrix * vec4( p, 1. );
          // do not put a sheet across the lens
          vA = smoothstep( 1., .7, max( e.x, e.y ) ) * smoothstep( r * .6, r * 2.2, - mvPosition.z );
          mvPosition.xy += vUv * r * vec2( 1.5, .62 );
          gl_Position = projectionMatrix * mvPosition;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: LOGF + `
        uniform sampler2D nz; uniform vec3 col, col2; uniform float alpha, time; varying vec2 vUv; varying float vA, vS, vH;
        float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return texture2D( nz, ( i + f + .5 ) / 256. ).r; }
        void main() {
          #include <logdepthbuf_fragment>
          vec2 p = vUv * 1.7 + vS + vec2( time * .03, 0. );
          float w = .6 * n2( p ) + .28 * n2( p * 2.3 + 3. ) + .12 * n2( p * 5.1 + 8. );
          float r = length( vUv ), a = smoothstep( 1., .15, r ) * smoothstep( .28, .72, w ) * vA * alpha;
          if ( a < .003 ) discard;
          gl_FragColor = vec4( mix( col, col2, clamp( vUv.y * .5 + .5 + ( w - .5 ), 0., 1. ) ), a );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`,
    });
    return [new T.Mesh(quadInstances(n), m)];
  }

  // ---------- one scene
  const tiny = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(9, 3)); return g; };
  let active = null;
  function apply(S, preset) {
    preset = preset || {};
    let o = resolve(preset); const scene = S.scene || S, objs = [], add = x => { objs.push(x); x.userData.noContact = true; x.frustumCulled = false; if (S.add) S.add(x); else scene.add(x); return x; };
    const prev = { skyMesh: S.skyMesh, skyKey: S.skyKey, fog: scene.fog };
    if (prev.skyMesh && prev.skyMesh.parent) prev.skyMesh.parent.remove(prev.skyMesh);

    // fog: keep the scene's own if it has one and the preset does not say otherwise
    const F = o.fog;
    if (F) {
      if (!scene.fog || (preset && preset.fog && (preset.fog.color || preset.fog.near != null))) scene.fog = new T.Fog(C(F.color), F.near, F.far);
      else if (preset && preset.fog && preset.fog.far != null) scene.fog.far = F.far;
    }
    const mat = skyMaterial(o, false), u = mat.uniforms;
    if (scene.fog) u.mist.value.copy(scene.fog.color);
    const dome = add(new T.Mesh(domeGeo(), mat));
    dome.renderOrder = -1000;  // first, behind everything: some scenes lay water and backdrops over the sky without writing depth
    S.skyMesh = dome; S.skyKey = 'sky:' + JSON.stringify(preset || {});

    // set the shared haze values as this scene starts to draw, and clear them when it is done
    const fogSun = new Float32Array(4), fogTint = new Float32Array(4), fogH = new Float32Array(4);
    const haze = () => {
      const F = o.fog; if (!F) { fogTint[3] = 0; return; }
      const s = o.night > .5 ? u.md.value : u.sd.value, t = F.tint || [1, 1, 1];
      // by night the layer is a low bank over the streets; by day a thin haze a few hundred metres deep
      fogSun.set([s.x, s.y, s.z, (F.haze || 0) * (F.bank ? .5 : 1) + (F.bank || 0) * .012]);
      fogTint.set([t[0], t[1], t[2], 1]);
      fogH.set([1 / (F.bank > .1 ? F.height * .25 : F.height), F.ground || 0, F.clear ?? .3, F.clearHeight || 260]);
    };
    haze();
    const first = add(new T.Mesh(tiny(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, fog: false })));
    first.renderOrder = -1e9;
    let rdr = null, camY = 0, baked = null;
    first.onBeforeRender = (r, sc, cam) => { G.sun.set(fogSun); G.tint.set(fogTint); G.h.set(fogH); active = h; rdr = r; camY = cam.position.y; };
    const last = add(new T.Mesh(tiny(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, fog: false, transparent: true })));
    last.renderOrder = 1e9;
    last.onAfterRender = () => { G.tint[3] = 0; G.sun[3] = 0; };

    // weather
    let wx = [], wxKey = null;
    const weather = () => {
      const W = typeof o.weather === 'string' ? { kind: o.weather } : o.weather, F = o.fog, key = W.kind + (F && F.bank > .1 && F.mist !== false ? '+mist' : '');
      if (key === wxKey) return; wxKey = key;
      for (const x of wx) { if (x.parent) x.parent.remove(x); x.geometry.dispose(); x.material.dispose(); objs.splice(objs.indexOf(x), 1); }
      wx = [];
      if (W.kind === 'rain') wx.push(...rain(o, W));
      if (W.kind === 'snow') wx.push(...flakes(o, W, false));
      if (W.kind === 'ash') {
        wx.push(...flakes(o, W, true));
        if (W.smoke !== false) wx.push(...drift(o, { count: 46, range: 520, y0: 25, y1: 260, size: 85, alpha: .2, color: '#2c2824', color2: '#8a7b68', wind: [5, 2], ...(W.smoke || {}) }));
      }
      if (F && F.bank > .1 && F.mist !== false) {
        const fc = (scene.fog ? scene.fog.color : C(F.color)).clone();
        wx.push(...drift(o, { count: 30, range: 260, y0: .5, y1: 9, size: 26, alpha: .1 * Math.min(1.5, F.bank / .35),
          color: '#' + fc.clone().lerp(C('#8fa0c0'), .35).getHexString(), color2: '#' + fc.clone().lerp(C('#c8d2e6'), .5).getHexString(), wind: [.9, .4] }));
      }
      wx.forEach(x => { x.renderOrder = 900; add(x); });
      // Weather swapped on a scene already on screen (the look settling as a flight lands): drawn out of sight
      // first (engine.js K.stage, its programs built off the frame), then shown.
      if (S.drawn && window.K && K.stage) for (const x of wx) if (x.parent) K.stage(S, x);
      h.weather = wx;
    };

    let time = 0, dead = false;
    const span = new T.Vector3();
    const cloudKey = () => JSON.stringify([o.clouds, u.ld.value.toArray().map(x => +x.toFixed(1))]);
    let bakedKey = cloudKey();
    const h = {
      preset: o, sky: dome, weather: wx,
      update(dt, camera, target) {
        if (dead) return;
        time += dt || 0; u.Q.value.z = time;
        if (rdr && (o.clouds.cover > 0 || o.clouds.cirrus > 0)) {
          if (!baked) { baked = bakeClouds(rdr, o, camY); u.ct.value = baked.rt.texture; }
          // the clouds come in over a second once their panorama is complete
          if (baked.step(false)) u.bake.value.x = Math.min(1, u.bake.value.x + (dt || .016) * 1.2);
        }
        // weather is sized to the shot: a box around what the camera is looking at
        let d = 0;
        if (camera && target) d = camera.position.distanceTo(target);
        else if (S.cam && S.cam.p && S.cam.t) d = span.set(...S.cam.p).distanceTo(span.clone().set(...S.cam.t));
        for (const x of wx) {
          const mu = x.material.uniforms; mu.time.value = time;
          if (d && !mu.y) mu.range.value = Math.min(420, Math.max(mu.px ? 45 : 60, d * 1.15));
        }
      },
      // Follow a new preset in place (the look's clock running during a flight). Colours, sun and haze move every
      // call; the clouds are marched again and the weather swapped only on a final call, when the clock has settled.
      set(p, final = true) {
        if (dead) return;
        preset = p; o = h.preset = resolve(p);
        const n = skyUniforms(o);
        for (const k in n) { if (k === 'nz' || k === 'ct') continue; const a = u[k].value, b = n[k].value;
          if (k === 'bake') a.y = b.y; else if (k === 'Q') a.set(b.x, b.y, a.z, b.w); else a.copy(b); }
        if (scene.fog) u.mist.value.copy(scene.fog.color);
        haze();
        if (!final) return;
        weather();
        const key = cloudKey();
        if (key !== bakedKey) { bakedKey = key; releaseBake(baked); baked = null; u.bake.value.x = 0; }
      },
      env(renderer) { return envMap(renderer, preset, o); },
      dispose() {
        if (dead) return; dead = true;
        for (const x of objs) { if (x.parent) x.parent.remove(x); if (x.geometry !== box) x.geometry.dispose(); x.material.dispose(); }
        releaseBake(baked);
        if (S.skyMesh === dome) { S.skyMesh = prev.skyMesh; S.skyKey = prev.skyKey; if (prev.skyMesh) scene.add(prev.skyMesh); }
        scene.fog = prev.fog;
        if (active === h) { G.tint[3] = 0; G.sun[3] = 0; active = null; }
      },
    };
    weather();
    if (S.up) S.up((t, dt) => h.update(dt));
    return h;
  }

  // ---------- reflections: the sky, prefiltered, for scene.environment
  const envs = new Map();
  let pmrem = null, pmremFor = null;
  function envMap(renderer, preset, resolved) {
    const key = JSON.stringify(preset || {}, (k, v) => v && v.isColor ? v.getHexString() : typeof v === 'number' ? +v.toFixed(2) : v);
    if (envs.has(key)) return envs.get(key);
    if (pmremFor !== renderer) { pmrem = new T.PMREMGenerator(renderer); pmremFor = renderer; }
    const o = resolved || resolve(preset), sc = new T.Scene(), m = skyMaterial(o, true);
    const b = o.clouds.cover > 0 || o.clouds.cirrus > 0 ? bakeClouds(renderer, o, 60, true) : null;   // reflections are blurred: a small quick panorama does
    if (b) { b.step(true); m.uniforms.ct.value = b.rt.texture; m.uniforms.bake.value.x = 1; }
    const mesh = new T.Mesh(domeGeo(), m); mesh.frustumCulled = false; sc.add(mesh);
    // The generator makes and disposes its own background material each time: keep that program (and the
    // blur programs the first call builds) so later reflections do not compile it again.
    const list = renderer.info.programs, push = list.push;
    list.push = function (p) { p.usedTimes++; return push.apply(this, arguments); };
    let tex; try { tex = pmrem.fromScene(sc, 0, .1, 100).texture; } finally { if (push === Array.prototype.push) delete list.push; else list.push = push; }
    hold('env', m); releaseBake(b); envs.set(key, tex);
    return tex;
  }

  const api = { warm, apply, envMap, resolve, fromWorld, fromLook, fromLegacy, looks: LOOKS, times: TIME, kinds: KIND, tier };
  if (!window.K) window.K = {};
  if (typeof K.sky === 'function') Object.assign(K.sky, api); else K.sky = api;
})();
