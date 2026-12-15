{
  const E = window.EVENTS, N = window.NYC;
  const panel = document.getElementById('panel'), back = document.getElementById('back'), flyRow = document.getElementById('fly');
  const strip = document.getElementById('strip');
  strip.innerHTML = E.map(e => `<a href="#${e.id}" data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span></a>`).join('');

  const cover = [panel, back, flyRow, document.querySelector('header .mark'), document.querySelector('.mapctl'), strip];
  const view = N.makeView(document.getElementById('map-stage'), 'today', {
    wheel: true,
    onPick: id => { location.hash = id; },
    // Keep the subject out from under the event panel: beside it on wide screens, above it on narrow ones.
    inset: r => {
      if (panel.hidden) return null;
      const p = panel.getBoundingClientRect();
      return p.top > r.height * .3 ? { l: 0, r: 0, t: 64, b: r.bottom - p.top } : { l: p.right, r: 0, t: 0, b: 0 };
    },
    avoid: () => cover.map(el => !el.hidden && el.getBoundingClientRect()),
  });
  document.querySelectorAll('.mapctl [data-z]').forEach(b => b.addEventListener('click', () => N.dolly(view, +b.dataset.z)));
  document.querySelector('.mapctl [data-r]').addEventListener('click', () => { if (view.key === 'today') { N.fly(view, 'city'); setFly('city'); } else N.resetView(view); });

  function setFly(key) { flyRow.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.fly === key)); }
  flyRow.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { N.fly(view, b.dataset.fly); setFly(b.dataset.fly); }));

  const copy = e => `
    <p class="yr">${e.year}</p>
    <h2>${e.title}</h2>
    <p class="meta"><span>${e.place}</span><span>${e.boro}</span></p>
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
    <p class="src">${e.film} <span>(${e.rel})</span></p>
    <div class="nav2"><a class="btn" href="#${(E[E.findIndex(x => x.id === e.id) - 1] || E[E.length - 1]).id}">Previous</a><a class="btn" href="#${(E[E.findIndex(x => x.id === e.id) + 1] || E[0]).id}">Next</a></div>`;

  // From the city, fly down to the pin first, then cut to the event.
  // If the city is still loading, go straight to the event instead of waiting for 12 MB of buildings.
  let timer = 0;
  function travel(id) {
    clearTimeout(timer);
    if (view.key === 'today' && view.state === 'ready' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      N.flyToEvent(view, id); timer = setTimeout(() => location.hash.slice(1) === id && N.show(view, id), 1500);
    } else N.show(view, id);
  }
  function route() {
    const id = location.hash.slice(1), e = E.find(x => x.id === id);
    strip.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === id));
    if (e) {
      panel.innerHTML = copy(e); panel.hidden = false; back.hidden = false; flyRow.hidden = true;
      travel(id);
      strip.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
    } else {
      clearTimeout(timer);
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
