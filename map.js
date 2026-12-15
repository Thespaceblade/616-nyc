{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  const panel = document.getElementById('panel'), back = document.getElementById('back'), flyRow = document.getElementById('fly');
  const strip = document.getElementById('strip'), stripNav = strip.parentElement, ctl = document.getElementById('mapctl');
  strip.innerHTML = E.map(e => `<a href="#${e.id}" data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span>${UI.badge(e, 'sm')}</a>`).join('');
  UI.glass();
  // The event sheet sits on top of the strip, whatever height the strip wraps to.
  const measure = () => document.body.style.setProperty('--strip-h', stripNav.offsetHeight + 'px');
  measure(); window.ResizeObserver && new ResizeObserver(measure).observe(stripNav);

  // Loading: the engine writes its progress into .load as text; show the megabytes as a bar.
  {
    const load = document.querySelector('#map-stage .load'), bar = document.getElementById('load-bar');
    const sync = () => {
      const m = /([\d.]+) of ([\d.]+) MB/.exec(load.textContent);
      bar.hidden = load.hidden;
      bar.classList.toggle('busy', !m);
      if (m) bar.style.setProperty('--p', Math.min(1, m[1] / m[2]).toFixed(3));
    };
    new MutationObserver(sync).observe(load, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    sync();
  }

  const cover = [panel, back, flyRow, document.querySelector('header .mark'), ctl, stripNav];
  let pending = null; // an event with no scene of its own, waiting for the city to fly to its pin
  const flyPending = () => { if (pending && view.key === 'today' && view.state === 'ready') { N.flyToEvent(view, pending); pending = null; } };
  const view = N.makeView(document.getElementById('map-stage'), 'today', {
    wheel: true,
    onPick: id => { location.hash = id; },
    onReady: () => flyPending(),
    // Keep the subject out from under the event panel: beside it on wide screens, above it on narrow ones.
    inset: r => {
      if (panel.hidden) return null;
      const p = panel.getBoundingClientRect();
      return p.top > r.height * .3 ? { l: 0, r: 0, t: 64, b: r.bottom - p.top } : { l: p.right, r: 0, t: 0, b: 0 };
    },
    avoid: () => cover.map(el => !el.hidden && el.getBoundingClientRect()),
  });
  ctl.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => N.dolly(view, +b.dataset.z)));
  ctl.querySelector('[data-r]').addEventListener('click', () => { if (view.key === 'today') { N.fly(view, 'city'); setFly('city'); } else N.resetView(view); });

  function setFly(key) { flyRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.fly === key)); }
  flyRow.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { N.fly(view, b.dataset.fly); setFly(b.dataset.fly); }));

  // The panel is a card beside the map on wide screens and a bottom sheet on narrow ones.
  // The sheet starts as a short bar (year, title) and opens on a tap or an upward drag.
  const narrow = matchMedia('(max-width: 900px)');
  let open = false;
  const setOpen = v => {
    open = v; panel.classList.toggle('open', open);
    const bar = panel.querySelector('.sheet-bar');
    if (bar) { bar.setAttribute('aria-expanded', open || !narrow.matches); bar.tabIndex = narrow.matches ? 0 : -1; }
  };
  const copy = e => `
    <button class="sheet-bar" type="button" aria-controls="sheet-body"><span class="yr">${e.year}</span><span class="ttl">${e.title}</span><i></i></button>
    <div class="sheet-body" id="sheet-body">
    <p class="meta"><span>${e.place}</span><span>${e.boro}</span></p>
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
    <p class="src">${UI.badge(e)}</p>
    <div class="nav2"><a class="btn" href="#${(E[E.findIndex(x => x.id === e.id) - 1] || E[E.length - 1]).id}">Previous</a><a class="btn" href="#${(E[E.findIndex(x => x.id === e.id) + 1] || E[0]).id}">Next</a></div>
    </div>`;
  {
    let y0 = null, dragged = false;
    panel.addEventListener('pointerdown', ev => { if (narrow.matches && ev.target.closest('.sheet-bar')) { y0 = ev.clientY; dragged = false; } });
    panel.addEventListener('pointermove', ev => {
      if (y0 == null || dragged) return;
      const dy = ev.clientY - y0;
      if (Math.abs(dy) > 24) { dragged = true; setOpen(dy < 0); }
    });
    addEventListener('pointerup', () => { y0 = null; });
    addEventListener('pointercancel', () => { y0 = null; });
    panel.addEventListener('click', ev => {
      if (!narrow.matches || !ev.target.closest('.sheet-bar')) return;
      if (dragged) { dragged = false; return; }
      setOpen(!open);
    });
    narrow.addEventListener('change', () => setOpen(open));
  }

  // From the city, fly down to the pin first, then cut to the event.
  // If the city is still loading, go straight to the event instead of waiting for 12 MB of buildings.
  let timer = 0;
  function travel(id) {
    clearTimeout(timer);
    // No scene for this event yet: stay over the city and fly to its pin.
    if (!UI.hasScene(id)) { pending = id; if (view.key !== 'today') N.show(view, 'today'); flyPending(); return; }
    pending = null;
    if (view.key === 'today' && view.state === 'ready' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      N.flyToEvent(view, id); timer = setTimeout(() => location.hash.slice(1) === id && N.show(view, id), 1500);
    } else N.show(view, id);
  }
  function route() {
    const id = location.hash.slice(1), e = E.find(x => x.id === id);
    strip.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === id));
    if (e) {
      panel.innerHTML = copy(e); panel.hidden = false; back.hidden = false; flyRow.hidden = true; setOpen(open);
      travel(id);
      strip.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    } else {
      clearTimeout(timer); pending = null;
      panel.hidden = true; back.hidden = true; flyRow.hidden = false;
      if (view.key !== 'today') N.show(view, 'today'); else N.fly(view, 'city');
      setFly('city');
    }
  }
  back.addEventListener('click', () => { history.pushState(null, '', location.pathname); route(); });
  addEventListener('hashchange', route);
  addEventListener('keydown', ev => {
    if (ev.target.closest('input,textarea') || ev.metaKey || ev.ctrlKey || ev.altKey || ev.defaultPrevented) return;
    const i = E.findIndex(x => x.id === location.hash.slice(1));
    if (ev.key === 'Escape' && i >= 0) back.click();
    if (i >= 0 && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) location.hash = (E[i + (ev.key === 'ArrowRight' ? 1 : -1)] || E[ev.key === 'ArrowRight' ? 0 : E.length - 1]).id;
  });
  route();
}
