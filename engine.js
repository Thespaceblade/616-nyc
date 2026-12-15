{
  const T = THREE, E = window.EVENTS, cache = {};
  const canvas = document.getElementById('gl');
  const renderer = new T.WebGLRenderer({ canvas, logarithmicDepthBuffer: true, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setScissorTest(true);
  window.LOOK?.init(renderer);
  const pmrem = new T.PMREMGenerator(renderer), environments = new Map();
  const header = document.querySelector('header'), overlay = document.body.dataset.overlay != null;
  const fmt = n => n.toLocaleString('en-US');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- views
  const views = [];
  const built = new Map(); // key -> finished scene, shared by every view that shows it
  function makeView(el, key, opts = {}) {
    const v = { el, key, opts, labels: el.querySelector('.labels'), load: el.querySelector('.load'), ctl: el.querySelector('.ctl'), state: key ? 'idle' : 'empty' };
    views.push(v);
    el.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => dolly(v, +b.dataset.z)));
    const r = el.querySelector('[data-r]'); if (r) r.addEventListener('click', () => resetView(v));
    // Buttons inside the stage must not start an orbit drag (OrbitControls captures the pointer, which eats the click).
    el.querySelectorAll('.ctl').forEach(c => c.addEventListener('pointerdown', e => e.stopPropagation()));
    el.addEventListener('wheel', e => {
      if (!v.controls || opts.passive) return; if (!e.ctrlKey && !opts.wheel) return;
      e.preventDefault();
      // Scale by the wheel distance so trackpads (many small events) and mice (few large ones) zoom at the same rate.
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      dolly(v, Math.exp(T.MathUtils.clamp(dy, -120, 120) * (e.ctrlKey ? .01 : .0012)));
    }, { passive: false });
    return v;
  }
  // Point a view at another scene. Built scenes are kept, so going back is instant.
  function show(v, key) {
    if (v.key === key && v.state !== 'error') { resetView(v); return; }
    v.controls?.dispose(); v.controls = null; v.S = null; v.home = null; v.key = key; v.fly = null; v.hold = false;
    v.labels.innerHTML = ''; v.labelEls = [];
    if (v.load) { v.load.hidden = false; v.load.textContent = 'Loading'; }
    if (built.has(key)) finish(v, built.get(key)); else v.state = 'idle';
  }
  function evict(keep) {
    const busy = new Set(views.map(v => v.key).concat(keep));
    const extra = [...built.keys()].filter(k => !busy.has(k) && k !== 'today');
    while (extra.length > 4) { const k = extra.shift(), S = built.get(k); built.delete(k); if (S.dispose) S.dispose(); else S.scene.traverse(o => { o.geometry?.dispose(); }); }
  }
  function dolly(v, k) {
    if (!v.controls) return;
    const c = v.controls, off = v.cam.position.clone().sub(c.target);
    off.setLength(T.MathUtils.clamp(off.length() * k, c.minDistance, c.maxDistance));
    v.cam.position.copy(c.target).add(off); c.autoRotate = false; v.fly = null; v.swing = 0;
  }
  function resetView(v) {
    if (!v.home || !v.controls) return;
    v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t);
    v.swing = v.S.swing; v.swingStart = v.S.t;
    v.controls.autoRotate = !reduce && !v.swing; v.fly = null;
    v.cam.fov = v.home.fov;
    if (v.S.flys) fly(v, 'city');
  }

  // One request per file, even when several scenes ask for it at once.
  function getData(id, onBytes) {
    if (!cache[id]) cache[id] = fetchData(id, onBytes).catch(e => { delete cache[id]; throw e; });
    return cache[id];
  }
  async function fetchData(id, onBytes) {
    const res = await fetch(id.endsWith('.bin') || id.endsWith('.json') ? id : `data/s/${id}.json`);
    if (!res.ok) throw new Error(id + " HTTP " + res.status);
    const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes && onBytes(got, total); }
    const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    return id.endsWith('.bin') ? buf.buffer : JSON.parse(new TextDecoder().decode(buf));
  }

  function finish(v, S) {
    v.pins = S.pins;
    // Custom event effects must write the same depth as built-in materials.
    S.scene.traverse(obj => {
      const m = obj.material;
      if (!m?.isShaderMaterial || !m.depthTest || m.vertexShader.includes('logdepthbuf_vertex')) return;
      m.vertexShader = '#include <common>\n#include <logdepthbuf_pars_vertex>\n' +
        m.vertexShader.replace(/}\s*$/, '\n#include <logdepthbuf_vertex>\n}');
      m.fragmentShader = '#include <logdepthbuf_pars_fragment>\n' +
        m.fragmentShader.replace(/}\s*$/, '\n#include <logdepthbuf_fragment>\n}');
    });
    // Reuse one reflection map per sky preset across all event files.
    if (!environments.has(S.skyKey)) {
      const env = new T.Scene(), sk = S.skyMesh.clone();
      sk.material = sk.material.clone();
      sk.material.defines.ENV_SKY = 1;
      env.add(sk);
      environments.set(S.skyKey, pmrem.fromScene(env, 0, .1, 5000));
      sk.material.dispose();
    }
    S.scene.environment = environments.get(S.skyKey).texture;
    window.LOOK?.finish(S, v.key);
    const cfg = S.cam;
    v.cam = new T.PerspectiveCamera(cfg.fov, 1, S.near || 1, S.far || 9000);
    v.cam.position.set(...cfg.p);
    const c = new T.OrbitControls(v.cam, v.el); c.enabled = !v.opts.passive;
    c.target.set(...cfg.t); c.enableDamping = true; c.dampingFactor = .08; c.enableZoom = false; c.enablePan = false;
    c.autoRotate = !reduce && !S.swing; c.autoRotateSpeed = S.spin || .35; c.maxPolarAngle = Math.PI * .49;
    const d = v.cam.position.distanceTo(c.target); c.minDistance = d * .25; c.maxDistance = d * 2.4;
    // Start the swing from the home angle; a cached scene's clock has kept running.
    v.swing = S.swing; v.swingStart = S.t;
    v.azimuth = Math.atan2(v.cam.position.x - c.target.x, v.cam.position.z - c.target.z);
    c.addEventListener('start', () => { v.swing = 0; c.autoRotate = false; v.fly = null; });
    v.el.style.touchAction = v.opts.passive ? 'auto' : v.opts.wheel ? 'none' : 'pan-y';
    v.controls = c; v.home = { fov: cfg.fov, p: v.cam.position.clone(), t: c.target.clone() };
    v.S = S;
    // Hidden until the first frame places them, so they never flash in the corner.
    v.labels.innerHTML = S.labels.map(l => `<span style="visibility:hidden"${l.href ? ` data-href="${l.href}" class="pin"` : ''}>${l.t}</span>`).join('');
    v.labelEls = [...v.labels.children];
    v.labelEls.forEach(el => {
      if (!el.dataset.href) return;
      el.addEventListener('pointerdown', e => e.stopPropagation());
      // Hold the auto-rotation while the pointer is on a pin, so the target does not slide away.
      el.addEventListener('pointerenter', () => { v.hold = true; });
      el.addEventListener('pointerleave', () => { v.hold = false; });
      el.addEventListener('click', () => v.opts.onPick ? v.opts.onPick(el.dataset.href) : (location.href = 'map.html#' + el.dataset.href));
    });
    // A cached city may have been left mid close-up with its pins hidden.
    v.labels.classList.remove('close'); if (S.pins) S.pins.visible = true;
    if (v.load) v.load.hidden = true; v.state = 'ready';
    if (S.flys) { v.controls.minDistance = 40; v.controls.maxDistance = 40000; }
    v.opts.onReady?.(v);
  }

  // Scenes in progress, shared so a view that switches away and back never builds the same scene twice.
  const building = new Map();
  function progress(key, text) { for (const v of views) if (v.key === key && v.load && v.state !== 'ready') v.load.textContent = text; }
  function produce(key) {
    if (!building.has(key)) building.set(key, (key === 'today' ? buildToday() : buildScene(key))
      .then(S => { built.set(key, S); evict(key); return S; })
      .finally(() => building.delete(key)));
    return building.get(key);
  }
  async function build(v) {
    v.state = 'loading'; const key = v.key;
    try {
      const S = await produce(key);
      if (v.key === key && v.state === 'loading') finish(v, S);
    } catch (e) {
      if (v.key !== key) return;
      console.error(e); if (v.load) v.load.textContent = 'This view could not load.'; v.state = 'error';
    }
  }
  async function buildScene(key) {
    const def = SC[key];
    if (!def) throw new Error('No scene ' + key);
    // The shared city (city.js): the detail tiles around the scene's origin, cached across scenes.
    const D = await K.city.scene(def, key, g => progress(key, `Loading real buildings… ${fmt(Math.round(g / 1024))} KB`));
    progress(key, `Building ${fmt(D.b.length)} real buildings`);
    await new Promise(r => setTimeout(r, 20));
    const S = K.ctx({ seed: key.length * 31, cam: null });
    try {
      def.build(S, D);
    } catch (error) {
      // Event details are added after the neighborhood. Keep that usable
      // if a landmark builder fails before the scene supplies its camera.
      if (!S._ix || !S.skyMesh) throw error;
      console.warn('Incomplete scene', key, error);
      const radius = Math.min(D.r, 450);
      S.cam ??= { p: [-.55 * radius, radius, radius], t: [0, 20, 0], fov: 45 };
    }
    // The rest of the city streams in behind the scene. On a fast connection it is already
    // here; on a slow one the scene shows first and the horizon fills in.
    if (S.cityRest) await Promise.race([S.cityRest, new Promise(r => setTimeout(r, 1500))]);
    return S;
  }

  // ---------- the whole city, today
  const EV_LL = { rebirth: [40.6765, -74.0130], expo: [40.7461, -73.84485], harlem: [40.81002, -73.95005], times: [40.758, -73.9855], battle: [40.75272, -73.97723], sanctum: [40.72906, -74.00057], ferry: [40.684, -74.026], coney: [40.5745, -73.981], village: [40.73082, -73.99754], heist: [40.7535, -73.9765], grc: [40.7115, -74.0155], reveal: [40.7505, -73.9905], liberty: [40.68925, -74.0445], rockefeller: [40.75874, -73.9787], gargantos: [40.7525, -73.981], kitchen: [40.762, -73.9925], void: [40.7545, -73.9745], incursion: [40.7127, -74.0134], expo43: [40.7448, -73.8462], centralpark: [40.77404, -73.97086], damage: [40.7518, -73.9780], ultron: [40.7537, -73.9762], queens: [40.718, -73.844], thor: [40.7295, -74.0012], bridge: [40.8466, -73.9286], josie: [40.7618, -73.9922] };
  function fly(v, key) {
    const S = v.S; if (!S || !S.flys || !S.flys[key]) return;
    v.labels.classList.toggle('close', key !== 'city');
    if (S.pins) S.pins.visible = key === 'city';
    const f = S.flys[key]; v.controls.autoRotate = false; v.swing = 0;
    v.fly = { t0: performance.now(), f0: v.cam.fov, f1: f.fov, p0: v.cam.position.clone(), q0: v.controls.target.clone(), p1: new T.Vector3(...f.p), q1: new T.Vector3(...f.t) };
  }
  // Fly the city view to any event pin.
  function flyToEvent(v, id) {
    const S = v.S, ll = EV_LL[id]; if (!S || !ll) return;
    const p = K.ll({ c: [40.7128, -74.0060] }, ll[0], ll[1]);
    S.flys['ev:' + id] = { p: [p[0] - 900, 700, p[1] + 1100], t: [p[0], 0, p[1]], fov: 40 };
    fly(v, 'ev:' + id); v.labels.classList.remove('close'); if (S.pins) S.pins.visible = true;
  }
  // The overview has no live shadow pass. Project the boxes into a single
  // 13 m/texel ground irradiance mask once, while their dimensions are hot.
  // Only modulate ground albedo: these soft footprints can't resolve roofs.
  function groundShade(sun) {
    if (!renderer.capabilities?.isWebGL2 || renderer.capabilities.maxTextureSize < 4096) return null;
    const n = 4096, m = 13, data = new Uint8Array(n*n);
    const texture = new T.DataTexture(data, n, n, T.RedFormat);
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    const dx = -sun.x / sun.y, dz = -sun.z / sun.y;
    return {
      add(x, z, w, d, h, c, s) {
        if (h < 4 || w*d < 30) return;
        // Tests in box coordinates. Expand only the far end of the
        // swept footprint, retaining some skylight under small buildings.
        const a = w*.5, b = d*.5, reach = Math.min(360,h);
        const u = dx*reach, v = dz*reach;
        const rx = Math.abs(c)*a + Math.abs(s)*b, rz = Math.abs(s)*a + Math.abs(c)*b;
        const i0 = Math.max(0, Math.floor((x-rx+Math.min(0,u))/m+n/2));
        const i1 = Math.min(n, Math.ceil((x+rx+Math.max(0,u))/m+n/2));
        const j0 = Math.max(0, Math.floor((z-rz+Math.min(0,v))/m+n/2));
        const j1 = Math.min(n, Math.ceil((z+rz+Math.max(0,v))/m+n/2));
        const du = u*c + v*s, dv = v*c - u*s;
        const shade = Math.min(145, 44 + h*4, w*d*.68) | 0;
        for (let j=j0; j<j1; j++) for (let i=i0; i<i1; i++) {
          const X = (i+.5-n/2)*m-x, Z = (j+.5-n/2)*m-z;
          const A = X*c+Z*s, B = Z*c-X*s;
          // Separating axes of the footprint plus the sweep normal.
          if (Math.abs(A-.5*du) > a+.5*Math.abs(du) ||
              Math.abs(B-.5*dv) > b+.5*Math.abs(dv) ||
              Math.abs(A*dv-B*du) > a*Math.abs(dv)+b*Math.abs(du)) continue;
          const k = j*n+i;
          data[k] = Math.max(data[k], shade);
        }
      },
      apply(mat) {
        const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => key + '-groundShade';
        mat.onBeforeCompile = function(shader, renderer) {
          compile.call(this, shader, renderer);
          shader.uniforms.groundShade = {value:texture};
          shader.vertexShader = 'varying vec2 shadeUV;\n' + shader.vertexShader.replace(
            '#include <project_vertex>', `#include <project_vertex>
            shadeUV = (modelMatrix*vec4(transformed,1.)).xz / ${(n*m).toFixed(1)} + .5;`);
          shader.fragmentShader = 'uniform sampler2D groundShade; varying vec2 shadeUV;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>', `#include <color_fragment>
            diffuseColor.rgb *= 1.-texture2D(groundShade,shadeUV).r;`);
        };
      }
    };
  }

  // Shared mipmaps on the walls. Roof reflectance is stable per footprint,
  // independent of tile order and the compact view's height cutoff.
  function cityMaterial() {
    const masonry = K.facade('white'), glass = K.facade('glass');
    const membrane = K.overviewRoof();
    const m = new T.MeshLambertMaterial({ map: masonry.map });
    m.onBeforeCompile = shader => {
      shader.uniforms.curtain = {value:glass.map};
      shader.uniforms.membrane = {value:membrane};
      shader.vertexShader = 'varying vec2 surface; varying vec4 roofEdge;\n' + shader.vertexShader.replace('#include <uv_vertex>', `
        float width = length(instanceMatrix[0].xz);
        float depth = length(instanceMatrix[2].xz);
        float height = instanceMatrix[1].y;
        vec2 block = instanceMatrix[3].xz;
        vec3 seed = fract(vec3(block.xyx)*vec3(.1031,.1030,.0973));
        seed += dot(seed,seed.yxz+33.33);
        vec3 pick = fract((seed.xxy+seed.yxx)*seed.zyx);
        float wall = 1.-abs(normal.y);
        float glazing = step(22.,height)*step(instanceColor.r,instanceColor.b);
        surface = vec2(wall,glazing);
        roofEdge = vec4(uv,1.-uv)*vec4(width,depth,width,depth);
        vec2 size = vec2(mix(width,depth,abs(normal.x)),height);
        vUv = wall>.5 ? uv * max(vec2(1.),floor(size/vec2(3.2,3.6)+.5))/vec2(4.,6.) + floor(pick.xy*vec2(4.,6.))/vec2(4.,6.)
                      : uv * vec2(width,depth)/64. + pick.xy;
      `).replace('#include <color_vertex>', `
        #include <color_vertex>
        // Weathered bitumen, gravel, coated membrane, occasional copper
        // or planted roof. Large newer buildings favour light coatings.
        float age = step(instanceColor.b,instanceColor.r);
        float white = .16+.13*(1.-age)+.09*step(650.,width*depth);
        vec3 roof = mix(vec3(.068,.071,.076),vec3(.221,.224,.218),pick.y);
        if (pick.x<white) roof = vec3(.54,.55,.54);
        else if (pick.x<white+.19) roof = vec3(.042,.045,.049);
        else if (pick.x>.936) roof = vec3(.16,.106,.081);
        else if (pick.x>.918) roof = vec3(.093,.148,.109);
        vec3 facade = mix(vColor.rgb*1.48,vec3(1.2,1.28,1.36),glazing);
        vColor.rgb = mix(roof*(.73+.44*pick.z),facade*(.59+.41*position.y),wall);
      `);
      shader.fragmentShader = 'varying vec2 surface; varying vec4 roofEdge; uniform sampler2D curtain, membrane;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 wall = mix(texture2D(map,vUv).rgb,texture2D(curtain,vUv).rgb,surface.y);
          vec2 finish = texture2D(membrane,vUv).rg;
          float edge = min(min(roofEdge.x,roofEdge.y),min(roofEdge.z,roofEdge.w));
          float detailWeight = 1.-smoothstep(380.,2400.,vViewPosition.z);
          vec3 roof = vColor.rgb*finish.r + finish.g;
          roof *= 1.-detailWeight*.48*(1.-smoothstep(.28,1.4,edge));
          roof += detailWeight*.13*(1.-smoothstep(.09,.28,edge));
          diffuseColor.rgb *= mix(roof,wall*vColor.rgb,surface.x);
        `).replace('#include <color_fragment>', `
          // Instance colour already applied before mixing in roof equipment.
        `);
    };
    return m;
  }

  async function buildToday() {
    const S = K.ctx({ seed: 5 }), D0 = { c: [40.7128, -74.0060] };
    K.sky(S, { top: '#527598', mid: '#c8d4da', bot: '#94a7b2', sun: [-.8, .66, .5],
      sunCol: '#fff1da', fog: '#b2bfc7', near: 12000, far: 59000 });
    const hemi = new T.HemisphereLight('#dbe7f5', '#938f87', .96);
    const sun = new T.DirectionalLight('#fff0da', 1.88);
    sun.position.set(-.8, .66, .5); S.add(hemi, sun);
    const shade = groundShade(sun.position);
    S.exposure = .83; S.far = 120000; S.near = 1; S.spin = .12;
    const land = await getData('data/land.json');
    K.landSea(S, { ...land, land: land.ny }, {
      overview: true, shade, rep: 2400, size: 200000, wy: -3, py: .08,
      water: '#2f4954', land: '#72746f', park: '#63754f'
    });
    // Every building in the city: the far tiles of the shared city (city.js), 4 km each.
    const far = await K.city.everyBox((g, t) => progress('today', `Loading every building in New York… ${(g / 1048576).toFixed(1)} of ${(t / 1048576 || 7).toFixed(1)} MB`));
    progress('today', `Placing ${fmt(far.reduce((n, c) => n + c.n, 0))} buildings`);
    await new Promise(r => setTimeout(r, 30));
    const small = innerWidth < 760;
    const met = K.ll(D0, 40.75352, -73.97653), san = K.ll(D0, 40.72906, -74.00057), lib = K.ll(D0, 40.68925, -74.04450);
    const cuts = [[met, 50], [san, 9], [lib, 110]];
    // One mesh per tile, so a landmark flight can cull whole neighborhoods.
    const tiles = [];
    for (const c of far) {
      const keep = [];
      for (let i = 0; i < c.n; i++) {
        if (c.y1[i] || (small && c.h[i] < 48)) continue; // demolished since the survey; low-rise on phones
        const x = c.px[i] + c.ti * K.city.XT - K.city.OFF + .5, z = c.pz[i] + c.tj * K.city.XT - K.city.OFF + .5;
        if (cuts.some(([p, r]) => (x - p[0]) ** 2 + (z - p[1]) ** 2 < r * r)) continue;
        keep.push(i);
      }
      if (keep.length) tiles.push({ c, keep });
    }
    const pal = ['#a9725c', '#b59984', '#bdb7aa', '#8da1af'].map(h => new T.Color(h));
    const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
    // No underside is visible from above street level.
    g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i >= 24));
    const material = cityMaterial(), matrix = new T.Matrix4(), color = new T.Color();
    const cells = [];
    for (const { c, keep } of tiles) {
      const im = new T.InstancedMesh(g, material, keep.length);
      const bounds = new T.Box3(), point = new T.Vector3();
      keep.forEach((k, i) => {
        const x = c.px[k] + c.ti * K.city.XT - K.city.OFF + .5, z = c.pz[k] + c.tj * K.city.XT - K.city.OFF + .5;
        const w = c.w[k] / 4, d = c.d[k] / 4, h = c.h[k] / 4, a = c.ang[k] / 255 * Math.PI;
        const y = c.y0[k] ? c.y0[k] + 1799 : 0, age = y && y < 1900 ? 0 : y && y < 1946 ? 1 : y && y < 1980 ? 2 : 3;
        const cs = Math.cos(a), s = Math.sin(a), r = (w + d) / 2;
        matrix.set(cs*w, 0, -s*d, x, 0, h, 0, 0, s*w, 0, cs*d, z, 0, 0, 0, 1);
        shade?.add(x, z, w, d, h, cs, s);
        im.setMatrixAt(i, matrix);
        im.setColorAt(i, color.copy(pal[age]).multiplyScalar(.84 + (i * 137 % 317) / 1000));
        bounds.expandByPoint(point.set(x-r, 0, z-r));
        bounds.expandByPoint(point.set(x+r, h, z+r));
      });
      cells.push({ im, bounds }); S.add(im);
    }
    const frustum = new T.Frustum(), viewDir = new T.Vector3();
    S.cull = camera => {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // Stop drawing tiles beyond full fog, especially in landmark close-ups.
      const back = camera.getWorldDirection(viewDir).negate();
      frustum.planes[4].set(back, S.scene.fog.far - back.dot(camera.position));
      for (const cell of cells) cell.im.visible = frustum.intersectsBox(cell.bounds);
    };
    // today's landmarks
    const sd = await K.city.scene({ at: [40.72906, -74.00057], r: 120, near: 120, sky: 0 }, 'sanctumToday');
    L.tower(S, met[0], met[1], { ry: K.GRID + Math.PI, lit: .6, variant: 'newavengers' });
    const facing = sanFacing(sd);
    // Keep the map usable if a decorative pass fails after adding the model.
    const before = S.scene.children.length;
    try {
      L.sanctum(S, san[0], san[1], facing, .8);
    } catch (error) {
      if (S.scene.children.length === before) throw error;
      console.warn('Sanctum details incomplete', error);
    }
    L.liberty(S, lib[0], lib[1], 1, { ry: -2.4, copper: true });
    S.label('New Avengers Tower', met[0], 330, met[1]);
    S.label('Sanctum Sanctorum', san[0], 25, san[1]);
    S.label('Statue of Liberty, restored copper', lib[0], 106, lib[1]);
    // event pins
    S.pins = S.add(new T.Group());
    const pinM = new T.MeshBasicMaterial({ color: '#ec1d24', transparent: true, opacity: .85, depthWrite: false });
    E.forEach((e, i) => { if (!EV_LL[e.id]) return; const [la, lo] = EV_LL[e.id], p = K.ll(D0, la, lo), hgt = 420 + (i % 6) * 300; const pin = new T.Mesh(new T.CylinderGeometry(5, 5, hgt, 8, 1, true), pinM); pin.position.set(p[0], hgt / 2, p[1]); S.pins.add(pin, K.glow(S, '#ff3b3f', 110, p[0], hgt, p[1], .9)); S.labels.push({ t: `<b>${e.year.replace('c. ', '')}</b><i> · ${e.title}</i>`, p: new T.Vector3(p[0], hgt, p[1]), href: e.id, pin: 1 }); });
    const ov = { p: [-7600, 6800, 9200], t: [2600, 0, -5200], fov: 40 };
    S.cam = ov;
    S.flys = {
      city: ov,
      sanctum: { p: [san[0] + 45 * Math.sin(facing + .11), 22, san[1] + 45 * Math.cos(facing + .11)], t: [san[0], 12, san[1]], fov: 42 },
      tower: { p: [met[0] - 420, 260, met[1] + 560], t: [met[0], 180, met[1]], fov: 42 },
      liberty: { p: [lib[0] - 150, 90, lib[1] - 165], t: [lib[0], 60, lib[1]], fov: 42 },
    };
    return S;
  }
  function sanFacing(sd) {
    // replicate the Sanctum file's choice: face the nearest open street
    const lots = sd.b.map(b => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); return { ring: r, x: x / r.length, z: z / r.length }; });
    const s0 = K.ll(sd, 40.72906, -74.00057);
    const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const near = lots.filter(l => Math.hypot(l.x - s0[0], l.z - s0[1]) < 90 && Math.hypot(l.x - s0[0], l.z - s0[1]) > 9);
    let best = 0, bs = 1e9;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, dx = Math.sin(a), dz = Math.cos(a); let s = 1; while (s < 60 && near.some(l => pip(s0[0] + dx * s, s0[1] + dz * s, l.ring))) s++; if (s < bs) { bs = s; best = a; } }
    return best;
  }


  // ---------- render loop
  const vp = new T.Vector3(); let last = performance.now(), frame = 0, sizeW = 0, sizeH = 0, sizeDpr = 0, shiftY = null;
  // On scrolling pages the canvas lives in the document and is moved to the viewport each frame.
  // When the browser scrolls between two of our frames the canvas then moves with the stages instead of lagging behind them.
  const scrolls = !overlay && canvas.parentElement.classList.contains('gl-clip');
  // Label sizes only change with fonts and text, so measure once instead of forcing layout every frame.
  const remeasure = () => views.forEach(v => v.labelEls?.forEach(el => { el._w = el._h = 0; }));
  document.fonts?.addEventListener?.('loadingdone', remeasure); document.fonts?.ready.then(remeasure);
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now; frame++;
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio, 1.75) * (window.LOOK?.state.scale || 1);
    // Size the buffer and the element together, in px: 100vh is not innerHeight on mobile.
    if (W !== sizeW || H !== sizeH || dpr !== sizeDpr) { sizeW = W; sizeH = H; sizeDpr = dpr; renderer.setPixelRatio(dpr); renderer.setSize(W, H, true); }
    if (scrolls && scrollY !== shiftY) { shiftY = scrollY; canvas.style.transform = `translate3d(0,${shiftY}px,0)`; }
    renderer.setScissor(0, 0, W, H); renderer.setClearColor(0, 0); renderer.clear();
    window.LOOK?.govern();
    const top = overlay || !header ? 0 : header.getBoundingClientRect().bottom;
    for (const v of views) {
      const r = v.el.getBoundingClientRect();
      const near = r.bottom > -H * 1.2 && r.top < H * 2.2;
      if (near && v.state === 'idle' && v.el.getClientRects().length > 0) build(v);
      if (v.state !== 'ready' || !r.width || !r.height || r.bottom <= top || r.top >= H || !v.el.getClientRects().length) continue;
      const S = v.S;
      if (S.frame !== frame) { S.frame = frame; S.t += reduce ? 0 : dt; for (const f of S.ups) f(S.t, reduce ? 0 : dt); }
      if (v.fly) {
        const f = v.fly, k = reduce ? 1 : T.MathUtils.clamp((now - f.t0) / 1800, 0, 1);
        const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        v.cam.position.lerpVectors(f.p0, f.p1, e);
        v.controls.target.lerpVectors(f.q0, f.q1, e);
        v.cam.fov = T.MathUtils.lerp(f.f0, f.f1, e);
        if (k === 1) v.fly = null;
      }
      if (v.swing && !reduce) {
        const a = v.azimuth + v.swing * Math.sin((S.t - (v.swingStart || 0)) * .055);
        const p = v.cam.position, t = v.controls.target, radius = Math.hypot(p.x - t.x, p.z - t.z);
        p.x = t.x + radius * Math.sin(a); p.z = t.z + radius * Math.cos(a);
      }
      const spin = v.controls.autoRotate; if (v.hold) v.controls.autoRotate = false;
      v.controls.update(); v.controls.autoRotate = spin;
      if (S.flys) {
        const d = v.cam.position.distanceTo(v.controls.target);
        // Keep the nadir plane clear at every altitude. Oblique views
        // still soften toward the horizon.
        const elevation = (v.cam.position.y-v.controls.target.y)/d;
        S.scene.fog.near = d * (.58 + .46*elevation);
        S.scene.fog.far = Math.min(105000, 8500 + d * 2.7);
      }
      v.cam.aspect = r.width / r.height;
      // opts.inset(): px of the stage covered by page UI. Move the picture's centre into the open part, easing so it never jumps.
      const ins = v.opts.inset?.(r), o = v.ofs || (v.ofs = { x: 0, y: 0 });
      const ox = ins ? (ins.l - ins.r) / 2 : 0, oy = ins ? (ins.t - ins.b) / 2 : 0, ease = reduce ? 1 : 1 - Math.exp(-dt * 8);
      o.x += (ox - o.x) * ease; o.y += (oy - o.y) * ease;
      if (Math.abs(o.x) > .5 || Math.abs(o.y) > .5) v.cam.setViewOffset(r.width, r.height, -o.x, -o.y, r.width, r.height);
      else v.cam.clearViewOffset();
      v.cam.updateProjectionMatrix();
      const y = H - r.bottom, sy = Math.max(y, 0), st = Math.min(r.bottom, H) - Math.max(r.top, top);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, sy, r.width, Math.max(0, st));
      renderer.toneMappingExposure = S.exposure;
      if (S.cull) { v.cam.updateMatrixWorld(); S.cull(v.cam); }
      if (window.LOOK) LOOK.render(renderer, S, v.cam, v.controls.target, r); else renderer.render(S.scene, v.cam);
      // Keep labels off the stage's own buttons. Their box only moves when the stage is resized.
      if (v.ctl && (v.ctlW !== r.width || v.ctlH !== r.height)) {
        v.ctlW = r.width; v.ctlH = r.height; const c = v.ctl;
        v.ctlBox = [c.offsetLeft, c.offsetTop, c.offsetLeft + c.offsetWidth, c.offsetTop + c.offsetHeight];
      }
      const taken = v.ctlBox ? [v.ctlBox] : [];
      // opts.avoid(): page UI drawn over the stage (viewport rects). Labels under it could not be read or clicked.
      v.opts.avoid?.().forEach(b => { if (b && b.width) taken.push([b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top]); });
      S.labels.forEach((l, i) => {
        const el = v.labelEls[i]; if (!el) return;
        if (l.o) { l.o.getWorldPosition(l.p); l.p.y += l.dy; }
        vp.copy(l.p).project(v.cam);
        let vis = (!l.pin || S.pins?.visible) && vp.z >= -1 && vp.z < 1 && Math.abs(vp.x) < 1.02 && Math.abs(vp.y) < 1.02;
        const x = (vp.x + 1) / 2 * r.width, y = (1 - vp.y) / 2 * r.height;
        if (vis) {
          const w = el._w || (el._w = el.offsetWidth), h = el._h || (el._h = el.offsetHeight);
          const left = T.MathUtils.clamp(x - 1, 0, r.width - w);
          const b = [left, y - h - 11, left + w, y - 11];
          if (x < 0 || x > r.width || b[1] < 0 || y > r.height || w > r.width ||
              taken.some(t => b[0] < t[2] + 4 && b[2] > t[0] - 4 && b[1] < t[3] + 3 && b[3] > t[1] - 3)) vis = false;
          else {
            taken.push(b);
            el.style.setProperty('--anchor', (x - left).toFixed(1) + 'px');
            el.style.transform = `translate(${left.toFixed(1)}px,${b[1].toFixed(1)}px)`;
          }
        }
        if (el._vis !== vis) { el._vis = vis; el.style.visibility = vis ? 'visible' : 'hidden'; }
      });
    }
  }
  requestAnimationFrame(loop);
  window.NYC = { renderer, makeView, show, fly, dolly, resetView, flyToEvent, views, EV_LL, events: E };
}
