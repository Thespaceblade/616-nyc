{
  const T = THREE, E = window.EVENTS, cache = {};
  const canvas = document.getElementById('gl');
  const renderer = new T.WebGLRenderer({ canvas, logarithmicDepthBuffer: /[?&]logz=1/.test(location.search), antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setScissorTest(true);
  window.LOOK?.init(renderer);
  const pmrem = new T.PMREMGenerator(renderer), environments = new Map();
  const header = document.querySelector('header'), overlay = document.body.dataset.overlay != null;
  const fmt = n => n.toLocaleString('en-US');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- scene code, fetched when a scene is about to be built
  // The pages load the shared kit (city, landmarks, districts, the scene registry in scenes.js). Each scene's
  // own files, and the figure kit every scene builder uses, are loaded here first, in this order. A scene
  // file must be listed in NEED (with any scene file it borrows from) or it is never loaded; a key only its
  // own file registers (SC.key = {...}) is listed in OWN so the pages know it before the file arrives.
  const KIT = ['core/characters.js', 'core/chitauri.js', 'core/stillkit.js'];
  const NEED = {
    rebirth: ['scenes/rebirth43.js'], liberty: ['scenes/liberty2024.js'], expo: ['scenes/expo2010.js'],
    sanctum: ['scenes/sanctum.js'], village: ['scenes/village.js'], ferry: ['scenes/ferry.js'], coney: ['scenes/coney.js'],
    reveal: ['scenes/reveal.js'], bridge: ['scenes/bridge.js'], times: ['scenes/times.js'], harlem: ['scenes/times.js', 'scenes/harlem.js'],
    rockefeller: ['scenes/rockefeller.js'], gargantos: ['scenes/gargantos.js'], ultron: ['scenes/ultron.js'], void: ['scenes/void.js'],
    grc: ['scenes/grc.js'], kitchen: ['scenes/kitchen.js'], josie: ['scenes/kitchen.js', 'scenes/josie.js'],
    incursion: ['scenes/incursion.js'], roosevelt: ['scenes/roosevelt.js'], dodc: ['scenes/roosevelt.js', 'scenes/dodc.js'],
  };
  const OWN = ['incursion', 'roosevelt', 'dodc'];
  if (window.SC) for (const k of OWN) if (!SC[k]) SC[k] = { lazy: true, build() { throw new Error(k + ' is not loaded'); } };
  // Deploys stamp each file's content hash into V616 (tools/stamp.mjs), so cached copies are never stale.
  const ver = p => { const h = window.V616 && V616.f && V616.f[p]; return h ? p + '?v=' + h : p; };
  const scripts = new Map();
  function script(src) {
    if (!scripts.has(src)) scripts.set(src, [...document.scripts].some(s => s.getAttribute('src')?.split('?')[0] === src) ? Promise.resolve() : new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = ver(src); s.async = false;   // run in the order asked
      s.onload = ok; s.onerror = () => { scripts.delete(src); s.remove(); no(new Error(src + ' did not load')); };
      document.head.appendChild(s);
    }));
    return scripts.get(src);
  }
  // Fetched into the cache without running, for a scene that may come next (the next event in line).
  const soon = key => { if (key === 'today' || !SC[key] && !NEED[key]) return; for (const src of KIT.concat(NEED[key] || [])) if (!scripts.has(src) && !document.querySelector(`link[data-src="${src}"]`)) { const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = ver(src); l.dataset.src = src; document.head.appendChild(l); } };
  const need = key => key === 'today' || !SC[key] && !NEED[key] ? Promise.resolve() : Promise.all(KIT.concat(NEED[key] || []).map(script));

  // ---------- stills
  // Every event is one frozen moment. A scene is built as before, its updates are run in small fixed steps up to
  // S.still seconds of its own clock (so whatever grows over time: smoke, debris, particles, is where the loop
  // would have it), S.onStill composes the frame, and then the updates stop: the clock holds, nothing runs per
  // frame, the camera rests on the scene's hero shot until the viewer orbits or zooms. ?still=0 runs the loop,
  // as does a scene whose still has not been composed yet (no S.still).
  const STILL = !/[?&]still=0/.test(location.search), STEP = 1 / 30;
  if (window.K) K.still = STILL;
  async function freeze(S) {
    const def = SC[S.key] || {}, to = Math.max(0, S.still ?? def.still ?? 6);
    // from S.stillFrom on in fine steps (default: all of it); the stretch before, if any, in half-second ones
    const from = Math.min(to, Math.max(0, S.stillFrom ?? 0));
    const run = dt => { S.t += dt; for (const f of S.ups) { try { f(S.t, dt); } catch (e) { if (!S._upErr) { S._upErr = true; console.warn('still', S.key, e); } } } };
    run(0);
    while (S.t < from - 1e-6) { run(Math.min(.5, from - S.t)); await K.slice(); }
    while (S.t < to - 1e-6) { run(Math.min(STEP, to - S.t)); await K.slice(); }
    if (S.onStill) { try { S.onStill(S.t); } catch (e) { console.warn('still', S.key, e); } }
    run(0);   // lets followers (contact shadows, labels on moved parts) catch up with the composed frame
    S.scene.updateMatrixWorld(true);
    S.frozen = true; S.live = S.ups; S.ups = [];   // S.up() after this is run once, on the next frame drawn (below)
  }
  // The picture is drawn only when it changes (the loop, below). Anything outside the loop that changes it asks here.
  let dirty = 3;
  const redraw = (n = 2) => { if (dirty < n) dirty = n; };
  addEventListener('visibilitychange', () => redraw(3)); addEventListener('pageshow', () => redraw(3)); addEventListener('focus', () => redraw(2));
  canvas.addEventListener('webglcontextrestored', () => redraw(3));
  document.fonts?.ready.then(() => redraw(3));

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
    v.controls?.dispose(); v.controls = null; v.S = null; v.home = null; v.key = key; v.fly = null; v.hold = false; v.trip = null;
    v.labels.innerHTML = ''; v.labelEls = [];
    if (v.load) { v.load.hidden = false; v.load.textContent = 'Loading'; }
    if (built.has(key)) finish(v, built.get(key)); else v.state = 'idle';
  }
  function evict(keep) {
    const busy = new Set(views.map(v => v.key).concat(keep));
    for (const v of views) if (v.trip) { busy.add(v.trip.S.key); if (v.trip.fade) busy.add(v.trip.fade.S.key); }
    const extra = [...built.keys()].filter(k => !busy.has(k) && k !== 'today');
    while (extra.length > 4) { const k = extra.shift(), S = built.get(k); built.delete(k); drop(S); }
  }
  // S.dispose (lib.js) lets go of materials and textures; the geometry is let go here, all but what a scene still
  // kept shares (that would only be sent to the GPU again). Left alone, every scene ever visited stayed in memory:
  // its buffers on the GPU, and its arrays through three's attribute cache.
  function drop(S) {
    S.dropped = true;
    if (S.dispose) S.dispose();
    window.LOOK?.forget?.(S);
    const keep = new Set(); for (const L of built.values()) L.scene.traverse(o => { if (o.geometry) keep.add(o.geometry); });
    S.scene.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); });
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
    v.swing = v.S.frozen ? 0 : v.S.swing; v.swingStart = v.S.t;
    v.controls.autoRotate = !reduce && !v.swing && !v.S.frozen; v.fly = null;
    v.cam.fov = v.home.fov;
    if (v.S.flys) fly(v, 'city');
  }

  // One request per file, even when several scenes ask for it at once.
  function getData(id, onBytes) {
    if (!cache[id]) cache[id] = fetchData(id, onBytes).catch(e => { delete cache[id]; throw e; });
    return cache[id];
  }
  async function fetchData(id, onBytes) {
    const url = id.endsWith('.bin') || id.endsWith('.json') ? id : `data/s/${id}.json`, res = await fetch(window.V616 && V616.d ? url + '?v=' + V616.d : url);
    if (!res.ok) throw new Error(id + " HTTP " + res.status);
    const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes && onBytes(got, total); }
    const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    return id.endsWith('.bin') ? buf.buffer : JSON.parse(new TextDecoder().decode(buf));
  }

  // What a built scene needs before its first frame; safe to repeat (objects streamed in later are caught).
  function dress(S) {
    // Custom event effects must write the same depth as built-in materials.
    S.scene.traverse(obj => {
      const m = obj.material;
      if (!m?.isShaderMaterial || !m.depthTest || m.vertexShader.includes('logdepthbuf_vertex')) return;
      m.vertexShader = '#include <common>\n#include <logdepthbuf_pars_vertex>\n' +
        m.vertexShader.replace(/}\s*$/, '\n#include <logdepthbuf_vertex>\n}');
      m.fragmentShader = '#include <logdepthbuf_pars_fragment>\n' +
        m.fragmentShader.replace(/}\s*$/, '\n#include <logdepthbuf_fragment>\n}');
    });
    // The look first: it puts up the sky that the reflections below are made from.
    window.LOOK?.finish(S, S.key);
    // Reuse one reflection map per sky preset across all event files.
    if (!environments.has(S.skyKey)) {
      const env = new T.Scene(), sk = S.skyMesh.clone();
      sk.material = sk.material.clone();
      sk.material.defines.ENV_SKY = 1;
      env.add(sk);
      environments.set(S.skyKey, pmrem.fromScene(env, 0, .1, 5000));
      setTimeout(() => sk.material.dispose(), 10000);   // not at once: a program deleted while the driver still links it is a GL error
    }
    S.scene.environment = environments.get(S.skyKey).texture;
    steady(S);
  }
  function finish(v, S) {
    v.pins = S.pins;
    // Shown before its out-of-sight first frame finished (prime, below): put back what that had hidden.
    if (S.warm) unprime(S);
    dress(S);
    const cfg = S.cam;
    v.cam = new T.PerspectiveCamera(cfg.fov, 1, S.near || 1, S.far || 9000);
    v.cam.position.set(...cfg.p);
    const c = new T.OrbitControls(v.cam, v.el); c.enabled = !v.opts.passive;
    c.target.set(...cfg.t); c.enableDamping = true; c.dampingFactor = .08; c.enableZoom = false; c.enablePan = false;
    c.autoRotate = !reduce && !S.swing && !S.frozen; c.autoRotateSpeed = S.spin || .35; c.maxPolarAngle = S.maxPolar || Math.PI * .49;   // a still may look up from the street (S.maxPolar); the loop keeps its camera over S.camFloor
    const d = v.cam.position.distanceTo(c.target); c.minDistance = d * .25; c.maxDistance = d * 2.4;
    // A still says how far its hero shot can be left: S.orbit = { az: [left, right] in radians from the hero bearing, dist: [in, out] as factors, polar: [min, max] }.
    if (S.frozen && S.orbit) {
      const o = S.orbit, a0 = Math.atan2(v.cam.position.x - c.target.x, v.cam.position.z - c.target.z);
      if (o.az) { c.minAzimuthAngle = a0 + o.az[0]; c.maxAzimuthAngle = a0 + o.az[1]; }
      if (o.dist) { c.minDistance = d * o.dist[0]; c.maxDistance = d * o.dist[1]; }
      if (o.polar) { c.minPolarAngle = o.polar[0]; c.maxPolarAngle = o.polar[1]; }
    }
    // Start the swing from the home angle; a cached scene's clock has kept running.
    v.swing = S.frozen ? 0 : S.swing; v.swingStart = S.t;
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
    if (S.flys) soonPaint();
    if (!skyWarm) setTimeout(() => idle(warmSky), 600);
    if (v.pin) { const id = v.pin; v.pin = null; if (S.flys) flyToEvent(v, id); }
  }

  // The facade atlas (facades.js) is painted the first time a scene's buildings need it, a seventh of a second
  // inside the scene's build, and sent to the GPU in its first frame. With the map on screen and idle, do both
  // ahead, in three separate moments, so the flight into the first scene does not carry them.
  let painted = false;
  const idle = f => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : f(), 400);
  function soonPaint() {
    if (painted || !K.facades?.init) return; painted = true;
    setTimeout(() => idle(() => { const A = K.facades.init(); idle(() => { renderer.initTexture(A.albedo); idle(() => renderer.initTexture(A.data)); }); }), 1200);
  }
  // Scenes in progress, shared so a view that switches away and back never builds the same scene twice.
  const building = new Map();
  function progress(key, text) { for (const v of views) if (v.key === key && v.load && v.state !== 'ready') v.load.textContent = text; }
  function produce(key) {
    if (!building.has(key)) building.set(key, (key === 'today' ? buildToday() : buildScene(key))
      .then(async S => { S.key = key; S.org = new T.Vector3(...ground(key, S.at)); if (STILL && key !== 'today' && (S.still ?? SC[key].still) != null) await freeze(S); built.set(key, S); evict(key); redraw(); return S; })
      .finally(() => building.delete(key)));
    return building.get(key);
  }
  async function build(v) {
    v.state = 'loading'; const key = v.key;
    try {
      // With nothing on screen yet, the sky's and the screen effects' programs start now, beside the download.
      if (!live()) { try { warmSky(); first.push(passes()); } catch (e) { console.warn(e); } }
      const S = await produce(key);
      while (first.length && v.key === key && v.state === 'loading') { if (!first[0] || first[0].done()) { const q = first.shift(); q && q.end(); } else await new Promise(r => setTimeout(r, 30)); }
      if (v.key === key && v.state === 'loading') {
        // Everything the scene will draw, also what its story reveals later, is drawn once behind the loading
        // notice: nothing is left to build in the first frame or in the middle of the story.
        try {
          dress(S); await drained();
          prime(S, 1);   // starts the programs on the driver's threads, where it can
          while (S.warm && S.warm.kick && !(S.warm.kick.step(12) && S.warm.kick.done()) && v.key === key && v.state === 'loading') await new Promise(r => setTimeout(r, 30));
          while (!S.drawn && v.key === key && v.state === 'loading') { prime(S, LOAD); const t = await drained(); if (S.warm) S.warm.solos = t < 14 ? Math.min(32, S.warm.solos * 2) : t > 40 ? 1 : S.warm.solos; }
        } catch (e) { console.warn(e); if (S.warm) unprime(S); }
        if (v.key !== key || v.state !== 'loading') return;
        finish(v, S);
      }
    } catch (e) {
      if (v.key !== key) return;
      console.error(e); if (v.load) v.load.textContent = 'This view could not load.'; v.state = 'error';
    }
  }
  // Long work lets a frame through every few milliseconds while a view is drawing.
  const live = () => views.some(v => v.trip || v.state === 'ready');
  // While a view shows its loading notice the page is alive too (its bar moves, the timeline scrolls, buttons
  // press): long work then lets it draw every LOAD ms, giving way only for as long as the page needs.
  const waiting = () => views.some(v => v.state === 'loading'), LOAD = 24;
  // (a message, not a timer: nested timers wait 4 ms each, and a second each in a tab left in the background)
  const post = new MessageChannel(), posted = []; post.port1.onmessage = () => { const r = posted.shift(); r && r(); };
  const gap = () => new Promise(r => { posted.push(r); post.port2.postMessage(0); });
  // Resolves, with the milliseconds it took, once the GPU has done what it was given. The first draw with a program
  // can take it a while, and a call made meanwhile (an upload, a new buffer) holds the page until it is through.
  async function drained() {
    const gl = renderer.getContext(), t0 = performance.now(), ms = () => performance.now() - t0;
    if (!gl.fenceSync || document.hidden) { await gap(); return 0; }
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    do await (ms() < 3 ? gap() : new Promise(r => setTimeout(r, 2))); while (!gl.isContextLost() && !document.hidden && ms() < 20000 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED);
    gl.deleteSync(f); return ms();
  }
  let breath = 0;
  K.breathe = async () => {
    if (!live()) { if (waiting() && performance.now() - breath > LOAD) { await gap(); breath = performance.now(); } return; }
    if (performance.now() - breath < 4) return;
    await new Promise(r => { const t = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
    breath = performance.now();
  };
  // Builds in slices. A builder that awaits K.slice() at its seams lets a frame through once it has had its share of
  // this one (SLICE ms), whenever something is on screen; with nothing on screen it runs straight through.
  // K.steps(it) runs a generator (lib.js K.realCityParts, scenes.js base) the same way, slicing between its steps.
  const SLICE = 8; let sliceT = 0;
  K.slice = force => {   // force: a frame now, whatever is left of this one's share
    if (!live()) return waiting() && performance.now() - sliceT > LOAD ? gap().then(() => { sliceT = performance.now(); }) : undefined;
    if (!force && performance.now() - sliceT < SLICE) return;
    return new Promise(r => { const t = setTimeout(go, 50); function go() { clearTimeout(t); sliceT = performance.now(); r(); } requestAnimationFrame(go); });
  };
  K.steps = async it => { let r; while (!(r = it.next()).done) await K.slice(); return r.value; };
  const calm = () => new Promise(r => {
    const t0 = performance.now();
    (function wait() { if (!views.some(v => v.trip && v.trip.leg && v.trip.speed > .15) || performance.now() - t0 > 5000) r(); else setTimeout(wait, 30); })();
  });
  let builder = Promise.resolve();
  async function buildScene(key) {
    await need(key);
    const def = SC[key];
    if (!def) throw new Error('No scene ' + key);
    // The shared city (city.js): the detail tiles around the scene's origin, cached across scenes.
    const D = await K.city.scene(def, key, g => progress(key, `Loading real buildings… ${fmt(Math.round(g / 1024))} KB`));
    progress(key, `Building ${fmt(D.b.length)} real buildings`);
    await new Promise(r => setTimeout(r, 20));
    // A builder that does not slice (a plain function) runs in one piece: hold it until any flight on screen is
    // hovering. The sliced ones (async, scenes.js) start at once and let the flight's frames through.
    if (!(def.sliced ?? def.build.constructor.name === 'AsyncFunction')) await calm();
    // One builder at a time: a sliced one leaves the page between its steps, and builders share state of their own.
    const turn = builder; let done; builder = new Promise(r => { done = r; });
    await turn;
    const S = K.ctx({ seed: key.length * 31, cam: null });
    S.at = D.c; const t0 = performance.now();
    // The city around the scene (city.js) reads what the builder leaves (its fog, its options): it waits for this.
    let built; S.built = new Promise(r => { built = r; });
    try {
      await def.build(S, D);
    } catch (error) {
      // Event details are added after the neighborhood. Keep that usable
      // if a landmark builder fails before the scene supplies its camera.
      if (!S._ix || !S.skyMesh) throw error;
      console.warn('Incomplete scene', key, error);
      const radius = Math.min(D.r, 450);
      S.cam ??= { p: [-.55 * radius, radius, radius], t: [0, 20, 0], fov: 45 };
    } finally { done(); built(); }
    S.ms = { build: performance.now() - t0 };
    // The far ground closes the horizon before the scene shows; the rest of the city is built
    // tile by tile once the scene is on screen (two frames from now).
    if (S.cityFirst) await Promise.race([S.cityFirst, new Promise(r => setTimeout(r, 500))]);
    if (S.cityGo) { const go = S.cityGo; requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 700); }
    return S;
  }

  // ---------- one world: flights between the whole-city map and the scenes
  // Every scene is a place in the same city. A scene is built around its own origin; S.org is that origin on
  // the map, so one camera pose (kept in map metres) can be handed from the map to a scene and back.
  const MAP0 = { c: [40.7128, -74.0060] };
  const whereIs = key => { const def = SC[key]; return key === 'today' ? MAP0.c : def && (def.at || K.city.SCENES[def.data]) || EV_LL[key]; };
  const ground = (key, at) => { at = at || whereIs(key); return key === 'today' || !at ? [0, 0, 0] : [K.ll(MAP0, at[0], at[1])[0], 0, K.ll(MAP0, at[0], at[1])[1]]; };
  // A pose is a point looked at (q), and the camera's distance, elevation and bearing from it.
  const pose = (p, q, fov) => { const o = p.clone().sub(q), d = o.length() || 1; return { q: q.clone(), d, el: Math.asin(T.MathUtils.clamp(o.y / d, -1, 1)), az: Math.atan2(o.x, o.z), fov }; };
  const shot = (f, S) => pose(new T.Vector3(...f.p).add(S.org), new T.Vector3(...f.t).add(S.org), f.fov);
  const eye = (a, out) => out.set(Math.sin(a.az) * Math.cos(a.el), Math.sin(a.el), Math.cos(a.az) * Math.cos(a.el)).multiplyScalar(a.d).add(a.q);
  // Above a scene, on the bearing of its opening shot: where the map hands over to it.
  const hover = S => { const h = shot(S.cam, S); h.d = T.MathUtils.clamp(h.d * 2, 600, 1200); h.el = Math.max(h.el, .62); h.fov = 40; return h; };
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  function leg(a, b, dur, last) {
    const run = Math.hypot(b.q.x - a.q.x, b.q.z - a.q.z);
    const size = Math.max(Math.abs(Math.log(b.d / a.d)) / 1.6, run / (a.d + b.d) * 1.2, Math.abs(turn(b.az - a.az)) / 1.6, Math.abs(b.el - a.el) / .9);
    // A long crossing climbs on the way, so the city passes under the camera instead of through it.
    return { a: { ...a, q: a.q.clone() }, b, k: 0, last, dur: dur * T.MathUtils.clamp(size, .2, 1) + Math.min(1.2, run / 9000), rise: Math.max(0, .45 * run - Math.max(a.d, b.d)) };
  }
  function along(g, k, out) {
    const a = g.a, b = g.b, hump = Math.sin(Math.PI * k);
    out.q.lerpVectors(a.q, b.q, k);
    out.d = Math.exp(T.MathUtils.lerp(Math.log(a.d), Math.log(b.d), k)) + g.rise * hump;
    out.el = T.MathUtils.lerp(a.el, b.el, k) + (g.rise ? .12 * hump : 0);
    out.az = a.az + turn(b.az - a.az) * k;
    out.fov = T.MathUtils.lerp(a.fov, b.fov, k);
  }
  // The map's clock runs to the hour of the scene it is flying to (look.js), and back to its own.
  function clock(M, S, dur) {
    const L = window.LOOK || K.look; if (!L || !L.setTime || !M || !M._w) return;
    M._w0 = M._w0 || { t: M._w.t, wx: { ...M._w.wx } };
    const w = S ? S._w : M._w0; if (w) L.setTime(w.t, { ...w.wx }, dur, M);
  }
  // Fly a view to another scene (or to the map, key 'today'; o.pin: end over that event's pin).
  // Nothing is cut: the camera lifts out of the scene it is in, the map takes over at the same pose,
  // crosses the city, and the destination fades in around the camera as it comes down.
  function travel(v, key, o = {}) {
    const cur = v.trip ? v.trip.S : v.state === 'ready' ? v.S : null;
    if (!cur || !cur.org || reduce || !whereIs(key) || !(key === 'today' || SC[key])) {
      show(v, key); v.pin = null;
      if (o.pin) { if (v.state === 'ready') flyToEvent(v, o.pin); else v.pin = o.pin; }
      return;
    }
    if (!v.trip && cur.key === key) { if (o.pin) flyToEvent(v, o.pin); else resetView(v); return; }
    const at = v.trip ? v.trip.pose : pose(v.cam.position.clone().add(cur.org), v.controls.target.clone().add(cur.org), v.cam.fov);
    const a = ground(cur.key, cur.at), b = ground(key);
    v.controls?.dispose(); v.controls = null; v.S = null; v.home = null; v.fly = null; v.swing = 0; v.hold = false; v.pin = null;
    v.labels.innerHTML = ''; v.labelEls = []; v.key = key; v.state = 'trip';
    if (v.load) v.load.hidden = true;
    v.trip = { to: key, pin: o.pin, S: cur, pose: at, leg: null, speed: v.trip ? v.trip.speed : 0, fade: v.trip ? v.trip.fade : null, cams: v.trip ? v.trip.cams : new Map(), wait: 0,
      direct: key !== 'today' && cur.key !== 'today' && Math.hypot(a[0] - b[0], a[2] - b[2]) < 1500, clock: cur.key === 'today' && key !== 'today' };
    const fail = e => { if (v.trip && v.trip.to === key) { console.error(e); show(v, key); } };
    if (!built.has(key)) produce(key).catch(fail);
    if (key !== 'today' && cur.key !== 'today' && !v.trip.direct && !built.has('today')) produce('today').catch(fail);
  }
  // Build a scene ahead of the flight that will need it.
  // With `ready`, its first frames are also drawn out of sight, a few milliseconds a frame, while nothing is
  // flying (map.js asks for this when the pointer rests on an event).
  let eager = null, guessed = false, line = [];   // guessed: from the line below, not from the pointer
  function warm(key, ready, guess) { if (!SC[key]) return; if (ready) { eager = key; guessed = !!guess; } if (!built.has(key)) produce(key).catch(() => {}); }
  // The scenes likely to be asked for next (map.js: the next and previous events), made ready one after the other
  // while a scene is being looked at and nothing else is going on. A new list replaces what is left of the old one.
  function next(keys) { line = keys.filter(k => SC[k]); }
  let touched = 0; for (const e of ['pointerdown', 'pointermove', 'wheel']) addEventListener(e, () => { touched = performance.now(); }, { passive: true });
  function queue() {
    if (eager || !line.length || document.hidden || staging.some(w => views.some(v => v.S === w.S)) || building.size || performance.now() - touched < 250 || views.some(v => v.trip || v.state === 'loading')) return;
    const k = line[0], S = built.get(k);
    if (S && (S.drawn || S.costly)) line.shift(); else warm(k, true, true);
  }
  // Hand the picture to another scene at the same pose; the old one fades out over it.
  function swap(v, S) {
    const tr = v.trip, old = tr.S;
    tr.fade = { S: old, k: 0 }; tr.S = S;
    window.LOOK?.finish?.(S, S.key);
    if (S.key === 'today') { clock(S, old, 0); if (tr.to === 'today') clock(S, null, 2.5); else tr.clock = true; }
  }
  // A scene's first frame is its slowest by far: every program compiled, every buffer and texture sent, seconds
  // in all. Do that work out of sight a few objects at a time, a few milliseconds a frame, while the camera
  // is still flying; the scene is handed the picture only once it can be drawn without a stall.
  // A scene's small lights keep their number. three builds every lit program for the exact count of lights
  // in view, so a lamp or a fire switched on in the middle of a story rebuilt them all (seconds, on a cold
  // cache). Each point and spot light is stood in for by one at the scene root that is always counted and
  // follows the original's place, colour and strength: zero while the original or a group above it is hidden.
  function steady(S) {
    const found = [];
    S.scene.traverse(o => { if (o.isLight && (o.isPointLight || o.isSpotLight) && !o.castShadow) found.push(o); });
    if (!found.length) return;
    S.lamps = S.lamps || [];
    for (const o of found) {
      const t = new o.constructor(); t.userData.twin = true; t.matrixAutoUpdate = false; S.scene.add(t);
      if (o.isSpotLight) { t.target.matrixAutoUpdate = false; S.scene.add(t.target); }
      o.isLight = false; S.lamps.push([o, t]);
    }
    lamps(S);
  }
  function lamps(S) {
    if (!S.lamps) return;
    for (const [o, t] of S.lamps) {
      let on = true; for (let p = o; p; p = p.parent) if (!p.visible) { on = false; break; }
      t.intensity = on ? o.intensity : 0;
      if (!on) continue;
      t.color.copy(o.color); t.distance = o.distance; t.decay = o.decay;
      o.updateWorldMatrix(true, false); t.matrix.copy(o.matrixWorld); t.matrixWorldNeedsUpdate = true;
      if (o.isSpotLight) { t.angle = o.angle; t.penumbra = o.penumbra; o.target.updateWorldMatrix(true, false); t.target.matrix.copy(o.target.matrixWorld); t.target.matrixWorldNeedsUpdate = true; }
    }
  }
  let primeRT = null;
  const cam0 = S => { const cam = new T.PerspectiveCamera(50, 1, S.near || 1, S.far || 9000), h = S.flys ? shot(S.cam, S) : hover(S); eye(h, cam.position).sub(S.org); cam.lookAt(aim.copy(h.q).sub(S.org)); cam.updateProjectionMatrix(); return cam; };
  // Compiling a program blocks the page for as long as the driver takes (a quarter second each on Direct3D
  // with a cold cache, a hundred programs a scene). Where the browser can compile on its own threads
  // (KHR_parallel_shader_compile), every program of a new scene is started there first: three is asked to
  // compile the scene while the questions it would block on are answered at once, the driver is polled until
  // all are built, and those stand-in programs are dropped. The real ones, built next by prime(), are then
  // the same sources again and come from the browser's program cache.
  // The programs started here are the real ones, not stand-ins: three r147 waits on a program twice, when it
  // checks it for errors (skipped here) and when it reads its uniforms (answered here with none). Once the
  // driver has linked them all, the materials are told to read their uniforms again when first drawn, which
  // no longer waits. No browser program cache is relied on (it missed for most programs during a flight).
  const NOU = { seq: [], map: {} };
  // quiet(run, roots): run() asks three for programs (renderer.compile) without drawing; they are started on the
  // driver's threads and the materials under roots read their uniforms again when first drawn. Returns
  // { done(), end() } to poll, or null when nothing was started (or the browser cannot compile on its own threads).
  const parallel = () => !/[?&]ahead=0/.test(location.search) && renderer.getContext().getExtension('KHR_parallel_shader_compile');
  // Programs quiet() started whose link may still be running. A later quiet() answers for them too: a material
  // that meets one of them again (another object, another part of the scene) does not wait on it either.
  const pend = new Set();
  // How many of them the driver is still building. Kept low: a frame that needs a program of its own (the flight
  // drawing something new) waits behind every one queued before it.
  const inflight = () => { const gl = renderer.getContext(), ext = parallel(); let n = 0; if (ext) for (const p of pend) if (!p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) pend.delete(p); else n++; return n; };
  const QUEUE = 4, queued = () => views.some(v => v.trip && !v.trip.leg) ? 12 : views.some(v => v.trip) ? 8 : QUEUE;   // more at once while someone waits
  function quiet(run, roots) {
    const gl = renderer.getContext(), ext = parallel();
    if (!ext) return null;
    for (const p of pend) if (!p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) pend.delete(p);
    const list = renderer.info.programs, made = [], check = renderer.debug.checkShaderErrors;
    const held = [...pend].map(p => [p, p.getUniforms]);
    for (const [p] of held) p.getUniforms = () => NOU;
    list.push = function (p) { made.push([p, p.getUniforms]); p.getUniforms = () => NOU; return Array.prototype.push.call(this, p); };
    renderer.debug.checkShaderErrors = false;
    try { run(); } catch (e) { console.warn(e); }
    renderer.debug.checkShaderErrors = check; delete list.push;
    for (const [p, real] of made.concat(held)) p.getUniforms = real;
    for (const [p] of made) pend.add(p);
    const P = renderer.properties, stub = new Set(made.concat(held).map(m => m[0])), seen = new Set();
    for (const r of roots) r.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [], o.customDistanceMaterial || [])) if (m && !seen.has(m)) { seen.add(m); const q = P.get(m); if (stub.has(q.currentProgram)) { q.currentProgram = null; q.uniformsList = null; q.__version = -1; } } });
    if (!made.length) return null;
    const t0 = performance.now();
    return {
      n: made.length, progs: made.map(m => m[0]),
      done: () => performance.now() - t0 > 20000 || made.every(([p]) => !p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)),
      // The errors three would have reported, now that asking no longer waits.
      end: () => { if (check) for (const [p] of made) if (p.program && gl.getProgramParameter(p.program, gl.LINK_STATUS) === false) console.error('THREE.WebGLProgram: Shader Error', p.name, gl.getProgramInfoLog(p.program)); },
    };
  }
  // Compiles S as drawn (its lights, fog, target and shadow passes) but only for the objects in `objs`: three's
  // compile visits every object with a material, so the others lend theirs out for the moment.
  // Glass that transmits (MeshPhysicalMaterial.transmission) has three draw the opaque objects once more first, into
  // a plain linear target with no tone mapping: in a scene with any, they need that program too.
  let glassRT = null;
  const clear = m => m && !m.transparent && !(m.transmission > 0);
  // Materials clipped by their own planes are left to prime()'s passes: three works out their clipping only as it
  // draws, so a compile would build them a variant no frame uses.
  const clipped = o => [].concat(o.material || []).some(m => m && m.clippingPlanes && m.clippingPlanes.length);
  function compileOnly(S, cam, objs) {
    const keep = new Set(objs.filter(o => !clipped(o))), lent = [];
    S.scene.traverse(o => { if (o.material && !keep.has(o)) { lent.push([o, o.material]); o.material = null; } });
    try {
      const post = aside(S);
      try { renderer.compile(S.scene, cam); } finally { if (post) { renderer.setRenderTarget(null); renderer.toneMapping = post.tone; } }
      if (S._glassy === undefined) { S._glassy = false; for (const [, m] of lent.concat(objs.map(o => [o, o.material]))) if ([].concat(m || []).some(x => x && x.transmission > 0)) S._glassy = true; }
      if (S._glassy) {
        const more = []; for (const o of objs) if (![].concat(o.material || []).every(clear)) { more.push([o, o.material]); o.material = null; }
        if (!glassRT) glassRT = new T.WebGLRenderTarget(1, 1);
        renderer.setRenderTarget(glassRT);
        try { renderer.compile(S.scene, cam); } finally { renderer.setRenderTarget(null); for (const [o, m] of more) o.material = m; }
      }
      shade(S, cam);
    } finally { for (const [o, m] of lent) o.material = m; }
  }
  // ahead(S, cam, objs): the programs for every object of S, started a few objects at a time (step(ms) does a
  // frame's share), then polled. Returns { step, done, end } or null.
  // Then, once linked, each program's uniforms are read (three asks the driver for them on first use, a call per
  // uniform), a few programs a frame, so the first frames that draw with them do not.
  function readUniforms(progs, ms, force) {
    const gl = renderer.getContext(), ext = parallel(), t = performance.now();
    while (progs.length && performance.now() - t < ms) {
      const p = progs[0];
      if (!force && p.program && !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) return false;
      progs.shift(); if (p.program && p.usedTimes > 0) try { p.getUniforms(); } catch (e) { console.warn(e); }
    }
    return !progs.length;
  }
  function ahead(S, cam, all) {
    if (!parallel()) return null;
    // One object for each program three would tell apart (WebGLPrograms.getParameters: the material, and what it
    // looks at in the object); the thousands that repeat them have nothing to compile.
    const met = new Set(), objs = all.filter(o => {
      const g = o.geometry, a = g ? g.attributes : {}, mo = g ? g.morphAttributes : {};
      const k = [[].concat(o.material || []).map(m => m && m.uuid).join('+'), o.type, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, !!a.tangent, a.color ? a.color.itemSize : 0, !!a.uv2, (mo.position || []).length, (mo.normal || []).length, (mo.color || []).length, !!o.customDepthMaterial].join();
      return !met.has(k) && met.add(k);
    });
    let i = 0, n = 16, made = 0; const qs = [], read = [], seen = new Set(), t0 = performance.now();
    return {
      step(ms) {
        const t = performance.now();
        while (i < objs.length && performance.now() - t < ms) {
          const busy = inflight(), room = queued(); if (busy >= room) return false;
          // Objects with materials met before cost little; a new material is a new program or two: only as many
          // of those as the queue has room for.
          let j = i, fresh = 0;
          while (j < objs.length && j - i < n) {
            const ms2 = [].concat(objs[j].material || []), nu = ms2.some(m => m && !seen.has(m));
            if (nu && fresh >= room - busy) break;
            if (nu) fresh++; for (const m of ms2) if (m) seen.add(m); j++;
          }
          if (j === i) j = i + 1;
          const part = objs.slice(i, j), t1 = performance.now(); i = j;
          const q = quiet(() => compileOnly(S, cam, part), [S.scene]);
          if (q) { qs.push(q); made += q.n; read.push(...q.progs); }
          const dt = performance.now() - t1; n = dt < 2 ? Math.min(2048, n * 2) : dt > 5 ? Math.max(16, n >> 1) : n;   // a step costs much the same for one object as for many: smaller ones only take longer
        }
        if (i < objs.length) return false;
        return readUniforms(read, Math.max(1, ms - (performance.now() - t)), performance.now() - t0 > 20000);
      },
      done: () => i >= objs.length && !read.length && qs.every(q => q.done()),
      end: () => { for (const q of qs) q.end(); if (S.ms) { S.ms.ahead = Math.round(performance.now() - t0); S.ms.aheadN = made; } },
    };
  }
  // The sky's own programs (sky.js: the cloud march, long to compile, and the reflection sky) are started while
  // the map is idle, so no flight waits on them; sky.js keeps one material per variant holding each program.
  let skyRT = null, skyWarm = false, first = [];
  // The screen effects' programs (look.js), the same way: those of scene S, or with none the usual set.
  function passes(S) {
    if (!window.LOOK?.warm) return null;
    const roots = [];
    if (!skyRT) skyRT = new T.WebGLRenderTarget(1, 1);
    return quiet(() => LOOK.warm((scene, cam, toCanvas) => {
      roots.push(scene); renderer.setRenderTarget(toCanvas ? null : skyRT);
      try { renderer.compile(scene, cam); } finally { renderer.setRenderTarget(null); }
    }, S), roots);
  }
  function warmSky() {
    if (skyWarm || !K.sky?.warm) return; skyWarm = true;
    const roots = [];
    if (!skyRT) skyRT = new T.WebGLRenderTarget(1, 1);
    // The flight's crossfade (mixM below), drawn on screen.
    first.push(quiet(() => renderer.compile(mixS, mixC), [mixS]), quiet(() => K.sky.warm((scene, cam) => {
      roots.push(scene); renderer.setRenderTarget(skyRT);   // both are drawn into plain linear targets
      try { renderer.compile(scene, cam); } finally { renderer.setRenderTarget(null); }
    }), roots));
  }
  // The shadow passes draw every caster with a depth material of their own choosing (three's WebGLShadowMap
  // getDepthMaterial), which renderer.compile never sees. Stand-ins with the same program parameters are
  // compiled here in the same out-of-sight way; three shares a program among materials with equal parameters.
  // The stand-ins live as long as the scene, so their programs are still there when its shadows first need them.
  let shadeRT = null;
  function shade(S, cam) {
    if (!renderer.shadowMap.enabled) return;
    const kinds = new Set(); S.scene.traverse(o => { if (o.isLight && o.castShadow) kinds.add(o.isPointLight ? 'dist' : 'depth'); });
    if (!kinds.size) return;
    const vsm = renderer.shadowMap.type === T.VSMShadowMap, flip = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide };
    const mats = S._shade || (S._shade = new Map());
    const stand = (m, kind) => {
      const side = m.shadowSide != null ? m.shadowSide : vsm ? m.side : flip[m.side];
      const key = [kind, side, !!m.map, !!m.alphaMap, m.alphaTest > 0, !!m.displacementMap, (m.clippingPlanes || []).length].join();
      let d = mats.get(key);
      if (!d) {
        d = kind === 'dist' ? new T.MeshDistanceMaterial() : new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
        Object.assign(d, { side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, displacementMap: m.displacementMap, clippingPlanes: m.clippingPlanes, clipShadows: m.clipShadows });
        mats.set(key, d);
      }
      return d;
    };
    const fog = S.scene.fog, keep = [];
    if (!shadeRT) shadeRT = new T.WebGLRenderTarget(1, 1);   // a shadow map is a plain target: linear, no tone mapping
    renderer.setRenderTarget(shadeRT); S.scene.fog = null;   // a shadow pass draws with no scene, so no fog
    try {
      for (const kind of kinds) {
        // Every object that casts a shadow, also one hidden for now (prime() shows each in turn); the others
        // lend their materials out, or three would build them a fogless, untoned variant no frame draws with.
        S.scene.traverse(o => {
          if (!o.material) return;
          if (!o.castShadow || !(o.isMesh || o.isLine || o.isPoints)) { keep.push([o, o.material]); o.material = null; return; }
          const c = kind === 'dist' ? o.customDistanceMaterial : o.customDepthMaterial;
          keep.push([o, o.material]); o.material = c || (Array.isArray(o.material) ? o.material.map(m => stand(m, kind)) : stand(o.material, kind));
        });
        renderer.compile(S.scene, cam);
        for (const [o, m] of keep) o.material = m; keep.length = 0;
      }
    } finally {
      for (const [o, m] of keep) o.material = m;
      S.scene.fog = fog; renderer.setRenderTarget(null);
    }
    if (!S._shadeOff) { const off = S.dispose; S._shadeOff = true; S.dispose = function () { for (const m of mats.values()) m.dispose(); mats.clear(); return off ? off.apply(this, arguments) : S.scene.traverse(o => { o.geometry?.dispose(); }); }; }
  }
  // Draw out of sight the way look.js will draw on screen: same kind of target, same colour state.
  function aside(S) {
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1); renderer.toneMappingExposure = S.exposure;
    if (!(window.LOOK && LOOK.state.tier === 'full')) return null;
    const own = !!((S._look && S._look.screen) || S.lookScreen), tone = renderer.toneMapping;
    primeRT = LOOK.proxy(); primeRT.isXRRenderTarget = true;
    primeRT.texture.encoding = own ? T.sRGBEncoding : T.LinearEncoding;
    if (own) renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.setRenderTarget(primeRT);
    return { tone };
  }
  // A model added to a scene that is already on screen (a district's full model on the map) is drawn out of
  // sight first, a few milliseconds a frame, and only then shown: K.stage(S, group, done).
  const staging = [];
  K.stage = (S, group, done) => {
    // A scene that has not been looked over yet (prime) takes it in with the rest.
    if (!S.drawn && !S.warm) { done && done(); return; }
    const seen = new Set(), first = [], rest = [];
    group.traverse(o => {
      if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
      const key = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' : '');
      o._vis = o.visible; o._fc = o.frustumCulled; o.visible = false; o.frustumCulled = false;
      if (seen.has(key)) rest.push(o); else { seen.add(key); first.push(o); }
    });
    group.visible = false;
    staging.push({ S, group, done, list: first.concat(rest), solo: first.length, i: 0, n: 1, kick: null });
  };
  // The programs a staged model needs, started on the driver's threads and their uniforms read, before its
  // first pass: () => true once ready (or when they cannot be started off the frame).
  function prep(S, objs) {
    const q = quiet(() => compileOnly(S, cam0(S), objs), [S.scene]);
    if (!q) return () => true;
    const read = q.progs.slice(), t0 = performance.now();
    return () => { if (!q.done() || !readUniforms(read, 4, performance.now() - t0 > 20000)) return false; q.end(); return true; };
  }
  function stage(ms) {
    const w = staging[0], S = w.S, t0 = performance.now(), v = views.find(v => v.S === S || (v.trip && v.trip.S === S));
    const cam = v && (v.cam || (v.trip && v.trip.cams.get(S)));
    const end = () => { staging.shift(); for (const o of w.list) { o.visible = o._vis; o.frustumCulled = o._fc; delete o._vis; delete o._fc; } };
    const later = () => { if (staging.length > 1) staging.push(staging.shift()); };
    if (!w.group.parent || S.dropped) { end(); return; }
    // A scene not on screen yet (still being drawn out of sight, or flown towards): wait for it.
    if (!cam || !S.drawn) return later();
    if (!w.kick) w.kick = prep(S, w.list);
    if (!w.kick()) return later();
    // Only the new model and the lights are drawn in these passes.
    let top = w.group; while (top.parent && top.parent !== S.scene) top = top.parent;
    const others = S.scene.children.filter(o => o !== top && o.visible && !o.isLight);
    // and whatever shares a parent with it on the way up (a city tile sits among the tiles before it)
    for (let p = w.group; p.parent && p.parent !== S.scene; p = p.parent) for (const o of p.parent.children) if (o !== p && o.visible && !o.isLight) others.push(o);
    for (const o of others) o.visible = false;
    const chain = []; for (let p = w.group; p && p !== S.scene; p = p.parent) { chain.push([p, p.visible]); p.visible = true; }
    const post = aside(S);
    while (w.i < w.list.length && performance.now() - t0 < ms) {
      const a = w.i, b = a < w.solo ? a + 1 : Math.min(w.list.length, a + w.n), t = performance.now();
      for (let i = a; i < b; i++) w.list[i].visible = true;
      renderer.render(S.scene, cam);
      for (let i = a; i < b; i++) w.list[i].visible = false;
      const dt = performance.now() - t; w.i = b; w.n = dt < 3 ? Math.min(256, w.n * 2) : dt > 9 ? Math.max(1, w.n >> 1) : w.n;
    }
    if (post) { renderer.setRenderTarget(null); renderer.toneMapping = post.tone; }
    for (const [p, vis] of chain) p.visible = vis; for (const o of others) o.visible = true;
    if (w.i >= w.list.length) { end(); w.group.visible = true; w.done && w.done(); }
  }
  // Late models of a scene prepared for later wait until it is shown: they are no reason to draw. Brings one that
  // can be worked on now to the front, and says whether there is any.
  function stageable() {
    const i = staging.findIndex(w => !w.group.parent || w.S.dropped || w.S.drawn && views.some(v => v.S === w.S || v.trip && v.trip.S === w.S));
    if (i > 0) staging.unshift(staging.splice(i, 1)[0]);
    return i >= 0;
  }
  // Updates registered after a scene froze (a city tile or district that streamed in): run once, at the held moment.
  function late(S) {
    if (!S.ups.length) return false;
    const fs = S.ups; S.ups = [];
    for (const f of fs) { try { f(S.t, 0); } catch (e) { console.warn(e); } S.live.push(f); }
    return true;
  }
  function unprime(S) {
    const w = S.warm; S.warm = null;
    for (const o of w.list.concat(w.glass)) { o.visible = o._vis; o.frustumCulled = o._fc; delete o._fc; delete o._vis; }
    for (const o of w.shut) o.visible = false; for (const o of w.dark) o.visible = true;
  }
  function prime(S, ms) {
    let w = S.warm; const t0 = performance.now();
    if (!w) {
      dress(S);
      // One step of the scene's own motion first: it may light lamps or show effects that the programs depend on.
      try { for (const f of S.ups) f(S.t, 0); } catch (e) { console.warn(e); }
      // What a story keeps hidden until its moment is drawn here too, or its programs are built at that moment.
      const shut = []; S.scene.traverse(o => { if (!o.visible && !o.isLight && o.children.length && !(o.isMesh || o.isLine || o.isPoints || o.isSprite)) shut.push(o); });
      const dark = []; S.scene.traverse(o => { if (o.isLight && o.visible) for (let p = o.parent; p; p = p.parent) if (!p.visible) { dark.push(o); break; } });
      for (const o of shut) o.visible = true; for (const o of dark) o.visible = false;
      // One object of each material first, one to a pass: a pass then holds at most one new program, the slow part.
      const seen = new Set(), first = [], rest = [], glass = [];
      S.scene.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        o._vis = o.visible;
        const key = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '');
        // Glass that transmits has the scene behind it drawn a second way (other programs): keep it in every pass.
        if (o.visible && [].concat(o.material).some(m => m && m.transmission > 0)) { o._fc = o.frustumCulled; o.frustumCulled = false; glass.push(o); return; }
        if (seen.has(key)) rest.push(o); else { seen.add(key); first.push(o); }
      });
      const list = first.concat(rest);
      // Off the frame only when there are frames to keep: with nothing on screen the passes build them at once.
      const kick = ms < 1e6 && (live() || waiting()) ? ahead(S, cam0(S), list.concat(glass)) : null;
      // and the screen effects as this scene uses them, where no scene has yet
      const fx = kick && passes(S);
      if (fx) { const { done, end } = kick; kick.done = () => done() && fx.done(); kick.end = () => { end(); fx.end(); }; }
      for (const o of list) { o.visible = false; o._fc = o.frustumCulled; o.frustumCulled = false; }
      const cam = new T.PerspectiveCamera(50, 1, S.near || 1, S.far || 9000), h = S.flys ? shot(S.cam, S) : hover(S);
      eye(h, cam.position).sub(S.org); cam.lookAt(aim.copy(h.q).sub(S.org)); cam.updateProjectionMatrix();
      w = S.warm = { list, i: 0, n: 1, cam, ms: 0, solos: 1, solo: first.length, glass, shut, dark, kick, clips: list.some(clipped) };
      if (kick) { w.ms += performance.now() - t0; return; }   // this frame's share went on looking the scene over
    }
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1); renderer.toneMappingExposure = S.exposure;
    // Programs depend on where the scene is drawn. look.js draws it into a linear target and tone-maps on
    // screen (or, for a scene that finishes its own colour, an sRGB target with tone mapping): match that.
    // Wait (without blocking) for the programs started on the driver's own threads.
    if (w.kick) { const started = w.kick.step(Math.max(2, ms - (performance.now() - t0))); if ((!started || !w.kick.done()) && ms < 1e6) { w.ms += performance.now() - t0; return; } w.kick.end(); w.kick = null; }
    // Only a guess: built, with its programs compiled on the driver's threads, is as far as it goes without holding
    // up the scene being watched. Its first draws (uploads, pipelines) are the GPU's own time: leave them for the flight.
    if (guessed && eager === S.key && ms < 1e6 && !views.some(v => v.trip)) { S.costly = true; return; }
    // Frames are being shown: hand the GPU its next few first draws only once it is through the last ones, or the
    // frames queue up behind them (over a second, for a scene with many programs). How long it takes to answer when
    // it was given nothing extra (`base`, two to five frames depending on the machine) is what the rest is held to.
    const gl = renderer.getContext(), paced = ms < 1e6 && live() && !!gl.fenceSync && w.i < w.solo;
    const mark = () => { w.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); w.sent = performance.now(); gl.flush(); };
    if (paced && w.fence) {
      const took = performance.now() - w.sent;
      if (gl.getSyncParameter(w.fence, gl.SYNC_STATUS) !== gl.SIGNALED && took < 5000 && !gl.isContextLost()) return;
      gl.deleteSync(w.fence); w.fence = null;
      if (!w.base) w.base = took;
      else {
        // Someone waiting for this scene gets it sooner, at the price of a longer frame now and then.
        const over = took - (w.base = Math.min(w.base, took)), fast = views.some(v => v.trip);
        w.solos = over < (fast ? 40 : 18) ? Math.min(24, fast ? w.solos * 2 : w.solos + 1) : over > (fast ? 120 : 45) ? Math.max(fast ? 2 : 1, w.solos >> 1) : w.solos;
      }
    } else if (paced && !w.base) return mark();
    const post = aside(S), tone = post && post.tone, local = renderer.localClippingEnabled;
    if (w.clips) renderer.localClippingEnabled = true;   // as the scene sets it when drawn (scenes/grc.js cuts its pit so)
    let sent = 0;
    while (w.i < w.list.length && performance.now() - t0 < ms) {
      const a = w.i, b = ms > 1e6 ? w.list.length : a < w.solo ? a + 1 : Math.min(w.list.length, a + w.n), t = performance.now();   // all at once when nothing is on screen to keep moving
      for (let i = a; i < b; i++) w.list[i].visible = true;
      renderer.render(S.scene, w.cam);
      for (let i = a; i < b; i++) w.list[i].visible = false;
      const dt = performance.now() - t; w.i = b; w.n = dt < 3 ? Math.min(512, w.n * 2) : dt > 9 ? Math.max(1, w.n >> 1) : w.n;
      // A new program's first draw can be long work for the GPU: few at a time, as many as it keeps up with (build()).
      if (a < w.solo && ms < 1e6 && (paced || !live()) && ++sent >= w.solos) break;
    }
    if (post) { renderer.setRenderTarget(null); renderer.toneMapping = tone; }
    renderer.localClippingEnabled = local;
    w.ms += performance.now() - t0;
    if (paced && sent) mark();
    if (w.i < w.list.length) return;
    if (w.fence) { gl.deleteSync(w.fence); w.fence = null; }
    unprime(S);
    if (S.ms) { S.ms.prime = w.ms; S.ms.programs = renderer.info.programs.length; S.ms.objects = w.list.length; S.ms.materials = w.solo; }
    S.warm = null;
    // One whole frame through the real path, still out of sight: the screen passes, and anything missed.
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1);
    w.cam.aspect = 1.6; clip(S, w.cam, aim); w.cam.updateProjectionMatrix();
    paint(S, w.cam, aim, { left: 0, top: 0, width: 64, height: 64 });
    // The shadow passes have taken the depth programs they draw with; let the stand-ins' other variants go.
    if (S._shade) setTimeout(() => { if (S._shade) { for (const m of S._shade.values()) m.dispose(); S._shade.clear(); } }, 10000);
  }
  // More of it a frame while the camera hovers than while it flies, but never past the frame (16 ms: with the
  // frame's own drawing, under 50).
  const set = (key, ms = 9) => { const S = built.get(key); if (S && !S.drawn) prime(S, ms); return S && S.drawn ? S : undefined; };
  function nextLeg(v) {
    const tr = v.trip, cur = tr.S, to = tr.to, here = tr.pose, Sto = set(to, 16);
    if (cur.key === to) return leg(here, to !== 'today' ? shot(cur.cam, cur) : shot(tr.pin ? pinShot(EV_LL[tr.pin]) : cur.cam, cur), to === 'today' ? 2.2 : 2, true);
    if (cur.key !== 'today') {
      if (!tr.up) { tr.up = true; return leg(here, hover(cur), 1.3); }
      const S = tr.direct ? Sto : set('today', 16); if (!S) return null;
      swap(v, S); return nextLeg(v);
    }
    if (!tr.over) { tr.over = true; const g = ground(to); return leg(here, Sto ? hover(Sto) : { q: new T.Vector3(...g), d: 1100, el: .7, az: here.az, fov: 40 }, 1.4); }
    if (!Sto) return null;
    swap(v, Sto); return nextLeg(v);
  }
  function advance(v, dt) {
    const tr = v.trip;
    if (tr.clock && tr.S.key === 'today' && built.has(tr.to)) { tr.clock = false; const S = built.get(tr.to); window.LOOK?.finish?.(S, S.key); clock(tr.S, S, 2); }
    if (!tr.leg) {
      tr.leg = nextLeg(v);
      // The next scene is not ready: keep gliding in and round the place, with no notice, until it is (a
      // connection slow enough to take many seconds does get one).
      if (!tr.leg) {
        const k = Math.min(1, (tr.wait += dt) / .8);
        tr.pose.az += dt * .07 * k; if (tr.pose.d > 620) tr.pose.d *= Math.exp(-dt * .09 * k);
        tr.speed *= Math.exp(-dt * 4); if (v.load) v.load.hidden = tr.wait < 9; return;
      }
      tr.wait = 0; if (v.load) v.load.hidden = true;
    }
    const g = tr.leg, ahead = !g.last && !!set(tr.S.key !== 'today' && !tr.direct ? 'today' : tr.to);
    // Ease to a stop only where the flight has to wait; otherwise run on into the next leg.
    const want = ahead ? 1 : Math.min(1, Math.max(.16, Math.sqrt(Math.max(0, 1 - g.k) / .2)));
    tr.speed += (want - tr.speed) * (1 - Math.exp(-dt * (want < tr.speed ? 14 : 4)));
    g.k = Math.min(1, g.k + dt / g.dur * Math.max(tr.speed, .02));
    along(g, g.k, tr.pose);
    if (g.k >= 1) { tr.leg = null; if (g.last) tr.done = true; }
  }
  // The outgoing scene is drawn first and kept as a picture, then laid over the incoming one as it fades.
  const mixM = new T.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,a);}' });
  const mixS = new T.Scene(), mixC = new T.Camera(), mixAt = new T.Vector2(), aim = new T.Vector3(); let snap = null;
  { const m = new T.Mesh(new T.PlaneGeometry(2, 2), mixM); m.frustumCulled = false; mixS.add(m); }
  function drawTrip(v, r, dt, W, H, top) {
    const tr = v.trip;
    // The flight keeps real time through slow frames (the loop's own step is capped for the scenes' motion).
    const clk = performance.now(), real = Math.min(.12, (clk - (tr.at || clk)) / 1000) || dt; tr.at = clk;
    if (!tr.hold) advance(v, real);
    const y = H - r.bottom, sy = Math.max(y, 0), st = Math.min(r.bottom, H) - Math.max(r.top, top);
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setScissor(r.left, sy, r.width, Math.max(0, st));
    shift(v, r, dt);
    const see = S => {
      const t0 = performance.now();
      if (S.frame !== frame) { S.frame = frame; if (S.frozen) late(S); else { S.t += dt; for (const f of S.ups) f(S.t, dt); } }
      const t1 = performance.now();
      let cam = tr.cams.get(S); if (!cam) tr.cams.set(S, cam = new T.PerspectiveCamera(40, 1, S.near || 1, S.far || 9000));
      eye(tr.pose, cam.position).sub(S.org); cam.lookAt(aim.copy(tr.pose.q).sub(S.org)); cam.fov = tr.pose.fov;
      if (S.flys) mapFog(S, tr.pose.d, Math.sin(tr.pose.el));
      // The pins belong to the overview: up close they are red columns across the picture.
      if (S.pins) S.pins.visible = tr.to === 'today' && tr.pose.d > 3000;
      clip(S, cam, aim); lens(v, r, cam); paint(S, cam, aim, r);
      if (S.ms && S.ms.draw1 == null) { S.ms.ups1 = t1 - t0; S.ms.draw1 = performance.now() - t1; S.ms.programs1 = renderer.info.programs.length;  }
    };
    const f = tr.fade, dpr = renderer.getPixelRatio();
    // The picture can only be kept when the whole stage is on the canvas.
    if (f && r.left >= 0 && y >= 0 && r.right <= W + .5 && r.top >= -.5) {
      const w = Math.floor(r.width * dpr), h = Math.floor(r.height * dpr);
      see(f.S);
      if (!snap || snap.image.width !== w || snap.image.height !== h) { snap?.dispose(); snap = new T.FramebufferTexture(w, h, T.RGBAFormat); mixM.uniforms.t.value = snap; }
      renderer.copyFramebufferToTexture(mixAt.set(Math.floor(r.left * dpr), Math.floor(y * dpr)), snap);
      see(tr.S);
      const k = Math.min(1, f.k); mixM.uniforms.a.value = 1 - k * k * (3 - 2 * k);
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(mixS, mixC); renderer.autoClear = auto;
    } else see(tr.S);
    if (f && !tr.hold && (f.k += dt / .9) >= 1) tr.fade = null;
    if (tr.done) {
      const S = tr.S, end = tr.pose; v.trip = null; if (v.load) v.load.hidden = true;
      finish(v, S);
      if (S.flys) { eye(end, v.cam.position); v.controls.target.copy(end.q); v.cam.fov = end.fov; if (tr.pin) v.controls.autoRotate = false; }
    }
  }

  // ---------- the whole city, today
  const EV_LL = { rebirth: [40.6765, -74.0130], expo: [40.7461, -73.84485], harlem: [40.81002, -73.95005], times: [40.758, -73.9855], battle: [40.75272, -73.97723], sanctum: [40.72906, -74.00057], ferry: [40.684, -74.026], coney: [40.5745, -73.981], village: [40.73082, -73.99754], heist: [40.7535, -73.9765], grc: [40.7115, -74.0155], reveal: [40.7505, -73.9905], liberty: [40.68925, -74.0445], rockefeller: [40.75874, -73.9787], gargantos: [40.72362, -74.0000], kitchen: [40.762, -73.9925], void: [40.7545, -73.9745], incursion: [40.7127, -74.0134], roosevelt: [40.7705, -73.9420], dodc: [40.7154, -74.0044], expo43: [40.7448, -73.8462], centralpark: [40.77404, -73.97086], damage: [40.7518, -73.9780], ultron: [40.7537, -73.9762], queens: [40.718, -73.844], bridge: [40.8466, -73.9286], josie: [40.7618, -73.9922] };
  const pinShot = ll => { const p = K.ll(MAP0, ll[0], ll[1]); return { p: [p[0] - 900, 700, p[1] + 1100], t: [p[0], 0, p[1]], fov: 40 }; };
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
    S.flys['ev:' + id] = pinShot(ll);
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
    await K.steps(K.landSeaParts(S, { ...land, land: land.ny }, {
      overview: true, shade, rep: 2400, size: 200000, wy: -3, py: .08,
      water: '#2f4954', land: '#72746f', park: '#63754f'
    }));
    // Every building in the city: the far tiles of the shared city (city.js), 4 km each.
    const far = await K.city.everyBox((g, t) => progress('today', `Loading every building in New York… ${(g / 1048576).toFixed(1)} of ${(t / 1048576 || 7).toFixed(1)} MB`));
    progress('today', `Placing ${fmt(far.reduce((n, c) => n + c.n, 0))} buildings`);
    await new Promise(r => setTimeout(r, 30));
    const small = innerWidth < 760;
    // MCU buildings on real sites come from the one registry (mcu-sites.js), as they stand today.
    const rule = K.city.ruler(K.city.frame(K.city.LAT0, K.city.LON0), undefined, false, true);
    const sanF = MCU.sanctum.frame(D0), facing = sanF.ry;
    const met = K.ll(D0, ...MCU.tower.at), san = sanF.mid, lib = K.ll(D0, 40.68925, -74.04450);
    const cuts = [[lib, 320]];
    // One mesh per tile, so a landmark flight can cull whole neighborhoods.
    const tiles = [];
    for (const c of far) {
      const keep = [];
      for (let i = 0; i < c.n; i++) {
        if (c.y1[i] || (small && c.h[i] < 48)) continue; // demolished since the survey; low-rise on phones
        if (rule.removed(c.px[i] + c.ti * K.city.XT, c.pz[i] + c.tj * K.city.XT)) continue;
        const x = c.px[i] + c.ti * K.city.XT - K.city.OFF + .5, z = c.pz[i] + c.tj * K.city.XT - K.city.OFF + .5;
        if (cuts.some(([p, r]) => (x - p[0]) ** 2 + (z - p[1]) ** 2 < r * r)) continue;
        keep.push(i);
      }
      if (keep.length) tiles.push({ c, keep });
      await K.breathe();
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
      await K.breathe();
    }
    const frustum = new T.Frustum(), viewDir = new T.Vector3();
    S.cull = camera => {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // Stop drawing tiles beyond full fog, especially in landmark close-ups.
      const back = camera.getWorldDirection(viewDir).negate();
      frustum.planes[4].set(back, S.scene.fog.far - back.dot(camera.position));
      for (const cell of cells) cell.im.visible = frustum.intersectsBox(cell.bounds);
      // Shadows are drawn from a second pass over the city. From high up one shadow texel is tens of metres
      // (the map covers the whole view), so buildings cast none worth the pass: tiles cast only once a texel
      // is under 8 m, and only those the shadow map reaches.
      const sun = S._sun, fit = S._fit;
      if (sun && fit && fit.r) {
        const fine = 2 * fit.r / sun.shadow.mapSize.x < 8, c = sun.target.position, reach = fit.r * 1.42 + 700;
        for (const cell of cells) {
          const b = cell.bounds, dx = Math.max(b.min.x - c.x, 0, c.x - b.max.x), dz = Math.max(b.min.z - c.z, 0, c.z - b.max.z);
          const cast = fine && dx * dx + dz * dz < reach * reach;
          if (cell.cast === undefined) cell.cast = cell.im.castShadow;
          cell.im.castShadow = cell.cast && cast;
        }
      }
    };
    // today's landmarks (the neighbourhoods among them wear the painted facades: paint those in steps first)
    if (K.facades?.steps) await K.steps(K.facades.steps());
    for (const site of rule.late) {
      await K.slice();
      // Keep the map usable if a decorative pass fails after adding the model.
      const before = S.scene.children.length;
      try { site.place(S, D0, { lit: .8, full: true, reach: 1e9 }); }
      catch (error) { if (S.scene.children.length === before) throw error; console.warn(site.name + ' details incomplete', error); }
    }
    L.liberty(S, lib[0], lib[1], 1, { ry: -2.4, copper: true });
    S.label(MCU.tower.forYear().name, met[0], 330, met[1]);
    S.label('Sanctum Sanctorum', san[0], 25, san[1]);
    S.label('Statue of Liberty, restored copper', lib[0], 97, lib[1]);
    // event pins
    S.pins = S.add(new T.Group());
    const pinM = new T.MeshBasicMaterial({ color: '#ec1d24', transparent: true, opacity: .85, depthWrite: false });
    E.forEach((e, i) => { if (!EV_LL[e.id]) return; const [la, lo] = EV_LL[e.id], p = K.ll(D0, la, lo), hgt = 420 + (i % 6) * 300; const pin = new T.Mesh(new T.CylinderGeometry(5, 5, hgt, 8, 1, true), pinM); pin.position.set(p[0], hgt / 2, p[1]); S.pins.add(pin, K.glow(S, '#ff3b3f', 110, p[0], hgt, p[1], .9)); S.labels.push({ t: `<b>${e.year.replace('c. ', '')}</b><i> · ${e.title}</i>`, p: new T.Vector3(p[0], hgt, p[1]), href: e.id, pin: 1 }); });
    const ov = { p: [-7600, 6800, 9200], t: [2600, 0, -5200], fov: 40 };
    S.cam = ov;
    S.flys = {
      city: ov,
      // from over the roofs across Bleecker Street, down onto the front
      sanctum: { p: [sanF.out(38)[0] + 6 * sanF.t[0], 46, sanF.out(38)[1] + 6 * sanF.t[1]], t: [sanF.x, 10, sanF.z], fov: 40 },
      tower: { p: [met[0] - 420, 260, met[1] + 560], t: [met[0], 180, met[1]], fov: 42 },
      liberty: { p: [lib[0] + 60, 62, lib[1] + 235], t: [lib[0] - 25, 38, lib[1] - 30], fov: 42 },
    };
    return S;
  }


  // ---------- render loop
  const vp = new T.Vector3(); let last = performance.now(), frame = 0, sizeW = 0, sizeH = 0, sizeDpr = 0, shiftY = null;
  // On scrolling pages the canvas lives in the document and is moved to the viewport each frame.
  // When the browser scrolls between two of our frames the canvas then moves with the stages instead of lagging behind them.
  const scrolls = !overlay && canvas.parentElement.classList.contains('gl-clip');
  // Label sizes only change with fonts and text, so measure once instead of forcing layout every frame.
  const remeasure = () => views.forEach(v => v.labelEls?.forEach(el => { el._w = el._h = 0; }));
  document.fonts?.addEventListener?.('loadingdone', remeasure); document.fonts?.ready.then(remeasure);
  // The map's haze follows the camera's height. Keep the nadir plane clear at every altitude;
  // oblique views still soften toward the horizon.
  function mapFog(S, d, elevation) {
    S.scene.fog.near = d * (.58 + .46 * elevation);
    S.scene.fog.far = Math.min(105000, 8500 + d * 2.7);
  }
  // opts.inset(): px of the stage covered by page UI. Move the picture's centre into the open part, easing so it never jumps.
  function shift(v, r, dt) {
    const ins = v.opts.inset?.(r), o = v.ofs || (v.ofs = { x: 0, y: 0 });
    const ox = ins ? (ins.l - ins.r) / 2 : 0, oy = ins ? (ins.t - ins.b) / 2 : 0, ease = reduce ? 1 : 1 - Math.exp(-dt * 8);
    o.x += (ox - o.x) * ease; o.y += (oy - o.y) * ease;
  }
  // The depth buffer is the standard one: a logarithmic buffer writes depth per pixel, which stops the GPU
  // rejecting hidden surfaces before shading them (it cost half to four fifths of the frame rate). Precision
  // comes from the near plane instead: as far out as the view allows, by the camera's distance and height.
  function clip(S, cam, target) {
    const d = cam.position.distanceTo(target), h = Math.abs(cam.position.y);
    cam.near = S.flys ? T.MathUtils.clamp(Math.min(.05 * d, .35 * h), 1, 3000) : T.MathUtils.clamp(.012 * d, .5, 12);
    cam.far = S.far || 9000;
  }
  function lens(v, r, cam) {
    const o = v.ofs;
    cam.aspect = r.width / r.height;
    if (Math.abs(o.x) > .5 || Math.abs(o.y) > .5) cam.setViewOffset(r.width, r.height, -o.x, -o.y, r.width, r.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  // One scene into the viewport and scissor already set.
  function paint(S, cam, target, r) {
    renderer.toneMappingExposure = S.exposure;
    if (S.cull) { cam.updateMatrixWorld(); S.cull(cam); }
    lamps(S);
    if (window.LOOK) LOOK.render(renderer, S, cam, target, r); else renderer.render(S.scene, cam);
    S.drawn = true;
  }
  // A still's hero camera stands in the street: an orbit or a zoom out would carry it into the houses. Pull it
  // back toward what it looks at until it is outside every building (and whatever else the scene says is solid).
  function keepOut(v, S) {
    const at = S.solid, p = v.cam.position, t = v.controls.target; if (!at && !S.blocked) return;
    const in1 = (x, z) => at(x, z) + .5 > p.y;
    const hit = () => (at && (in1(p.x, p.z) || in1(p.x + 1, p.z) || in1(p.x - 1, p.z) || in1(p.x, p.z + 1) || in1(p.x, p.z - 1))) || (S.blocked && S.blocked(p.x, p.y, p.z));
    let n = 0; while (n++ < 60 && hit()) p.lerp(t, .04);
    if (n > 1) v.cam.lookAt(t);
  }
  // Draw on demand. A frozen scene's picture only changes when the camera, the stage or the look does: a frame
  // that would be the same as the one on the canvas is not drawn at all (the canvas keeps it). `sig` is what the
  // last drawn frame of a view was made from. Flights, fades, scenes still running (the map, ?still=0), building,
  // staging and priming draw every frame, and a few more after they end. ?bench=1 or ?draw=1 draws always.
  const ALWAYS = /[?&](bench|draw)=1/.test(location.search), NSIG = 24;
  const pendingBatch = S => { const B = S._bt; return !!B && (B.queue.length > 0 || B.roots.some(R => R.t0 != null)); };
  let sid = 0, drewLast = false, govT = 0, govOK = false;
  function sigOf(v, r, top, out) {
    const c = v.cam, p = c.position, q = c.quaternion, t = v.controls.target, o = v.ofs, S = v.S;
    out[0] = p.x; out[1] = p.y; out[2] = p.z; out[3] = q.x; out[4] = q.y; out[5] = q.z; out[6] = q.w; out[7] = t.x; out[8] = t.y; out[9] = t.z;
    out[10] = c.fov; out[11] = r.left; out[12] = r.top; out[13] = r.width; out[14] = r.height; out[15] = Math.round(o.x * 4) / 4; out[16] = Math.round(o.y * 4) / 4;
    out[17] = top; out[18] = S._sid || (S._sid = ++sid); out[19] = window.LOOK ? LOOK.level : 0; out[20] = v.labelEls.length; out[21] = c.near;
    out[22] = S.exposure; out[23] = S.scene.children.length;
  }
  const TOL = [1e-4, 1e-4, 1e-4, 2e-6, 2e-6, 2e-6, 2e-6, 1e-4, 1e-4, 1e-4, 1e-4, .01, .01, .01, .01, .01, .01, .01, 0, 0, 0, 1e-4, 0, 0];
  const sigSame = (a, b) => { for (let i = 0; i < NSIG; i++) if (Math.abs(a[i] - b[i]) > TOL[i]) return false; return true; };
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now; frame++;
    const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio, 1.75) * (window.LOOK?.state.scale || 1);
    // Size the buffer and the element together, in px: 100vh is not innerHeight on mobile.
    if (W !== sizeW || H !== sizeH || dpr !== sizeDpr) { sizeW = W; sizeH = H; sizeDpr = dpr; renderer.setPixelRatio(dpr); renderer.setSize(W, H, true); redraw(); }
    if (scrolls && scrollY !== shiftY) { shiftY = scrollY; canvas.style.transform = `translate3d(0,${shiftY}px,0)`; }
    // The governor (look.js) lowers quality for a machine that cannot hold the frame rate. It judges the steady
    // picture only: frames spent flying, building or drawing a new scene out of sight are not the machine's pace.
    let busy = staging.some(w => w.kick && views.some(v => v.S === w.S)) || views.some(v => v.trip || v.state === 'loading');
    queue();
    const Se = eager && !views.some(v => v.trip) ? built.get(eager) : null;
    if (Se && (Se.drawn || Se.costly && guessed)) eager = null;
    const priming = !!Se && !Se.drawn && !!eager;
    const top = overlay || !header ? 0 : header.getBoundingClientRect().bottom;
    // First, move everything to this frame's state and see whether any view's picture changed.
    const late1 = stageable();
    let live = busy || priming || late1 || ALWAYS;
    for (const v of views) {
      const r = v.r = v.el.getBoundingClientRect(); v.on = false;
      const near = r.bottom > -H * 1.2 && r.top < H * 2.2;
      if (near && v.state === 'idle' && v.el.getClientRects().length > 0) { build(v); live = true; }
      if (v.trip) { live = true; continue; }
      if (v.state !== 'ready' || !r.width || !r.height || r.bottom <= top || r.top >= H || !v.el.getClientRects().length) { if (v.shown) { v.shown = false; live = true; } continue; }
      const S = v.S; v.on = true;
      if (S.frame !== frame) {
        S.frame = frame;
        if (S.frozen) { if (late(S)) redraw(); }
        else { S.t += reduce ? 0 : dt; for (const f of S.ups) f(S.t, reduce ? 0 : dt); live = true; }
      }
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
      if (S.maxPolar && v.cam.position.y < (S.camFloor ?? .8)) { v.cam.position.y = S.camFloor ?? .8; v.cam.lookAt(v.controls.target); }
      if (S.frozen) keepOut(v, S);
      if (S.flys) { const d = v.cam.position.distanceTo(v.controls.target); mapFog(S, d, (v.cam.position.y - v.controls.target.y) / d); }
      shift(v, r, dt); clip(S, v.cam, v.controls.target); lens(v, r, v.cam);
      if (!v.sig) { v.sig = new Float64Array(NSIG); v.sig0 = new Float64Array(NSIG).fill(NaN); }
      sigOf(v, r, top, v.sig);
      if (!v.shown || (S._w && S._w.anim) || pendingBatch(S) || !sigSame(v.sig, v.sig0)) live = true;
    }
    if (live) redraw(2);
    if (dirty <= 0) { drewLast = false; return; }
    dirty--;
    renderer.setScissor(0, 0, W, H); renderer.setClearColor(0, 0); renderer.clear();
    if (late1) stage(6);
    if (priming) { prime(Se, 8); busy = true; }
    // Only on a frame that follows a drawn frame: the gap after frames that drew nothing is not a slow frame.
    if (busy || !drewLast) govOK = false;
    if (!busy && window.LOOK) { const pn = performance.now(); if (govOK || pn - govT > 250) { LOOK.govern(); govT = pn; govOK = true; } }
    drewLast = true;
    for (const v of views) {
      const r = v.r;
      if (v.trip) { if (r.width && r.height && v.el.getClientRects().length) drawTrip(v, r, dt, W, H, top); v.shown = false; continue; }
      if (!v.on) continue;
      const S = v.S;
      v.shown = true; v.sig0.set(v.sig);
      const y = H - r.bottom, sy = Math.max(y, 0), st = Math.min(r.bottom, H) - Math.max(r.top, top);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, sy, r.width, Math.max(0, st));
      paint(S, v.cam, v.controls.target, r);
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
  window.NYC = { renderer, redraw, still: STILL, makeView, show, travel, warm, next, need: key => need(key).catch(() => {}), soon, has: key => built.has(key), fly, dolly, resetView, flyToEvent, views, EV_LL, events: E };
}
