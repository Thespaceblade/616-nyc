{
  const E = window.EVENTS, N = window.NYC, UI = window.UI;
  const $ = id => document.getElementById(id);
  const copy = e => `
    <p class="yr">${e.year}</p>
    <h2>${e.title}</h2>
    <p class="meta"><span>${e.place}</span><span>${e.boro}</span></p>
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
    <p class="src">${UI.badge(e)}</p>
    <a class="btn" href="map.html#${e.id}">See it on the map</a>`;

  // Keep the timeline heading's count in step with the event list.
  {
    const words = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
    const tens = { 2: 'twenty', 3: 'thirty', 4: 'forty' };
    const say = n => n < 20 ? words[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + words[n % 10] : '');
    const h = $('tl-title'), n = say(E.length);
    if (h) h.textContent = h.textContent.replace(/^\S+/, n[0].toUpperCase() + n.slice(1));
  }

  // The cover: the featured event, seen through the window. UI.featuredScene() is its scene, or the Sanctum until that scene exists.
  const feat = E.find(e => e.id === UI.FEATURED) || E[E.length - 1];
  $('feat').innerHTML = `
    <p class="yr">${feat.year}</p>
    <h2>${feat.title}</h2>
    <p class="meta"><span>${feat.place}</span></p>
    <div class="feat-go">${UI.badge(feat)}<a class="btn" href="map.html#${feat.id}">See it on the map</a></div>`;
  N.makeView($('cover-stage'), UI.featuredScene(), { passive: true });
  // The rose sits in the open glass: between the two plates on a wide cover, behind the title on a narrow one.
  const cover = $('cover-glass');
  cover.rose = (W, H) => {
    const c = cover.getBoundingClientRect(), a = document.querySelector('.cover-copy').getBoundingClientRect(), b = $('feat').getBoundingClientRect();
    if (b.top < a.bottom - 1) {
      const gap = b.left - a.right, top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
      const r = Math.min(gap / 2 - 10, (c.bottom - top) / 2 - 12);
      return r > 50 ? { x: (a.right + b.left) / 2 - c.left, y: (top + c.bottom) / 2 - c.top - 4, r } : null;
    }
    const h = document.querySelector('.cover-copy h1').getBoundingClientRect();
    return { x: W - 58, y: h.top + h.height / 2 - c.top, r: Math.min(96, h.height * 1.15) };
  };
  UI.glass();
  document.fonts?.ready.then(() => { cover._w = 0; UI.draw(cover); });

  // Timeline rail and list.
  // Two events sit in 1943 and the rest from 2010 on, so the rail skips the empty decades.
  const pos = y => y < 2000 ? 3 + (y - 1942) * 2 : 14 + (y - 2009) / (2028 - 2009) * 84, at = y => pos(y).toFixed(2) + '%';
  const rail = $('rail');
  rail.innerHTML = `<span class="gap" style="left:${at(1946)}"></span>` + [1943, 2010, 2015, 2020, 2025].map(y => `<span class="tick" style="left:${at(y)}">${y}</span>`).join('') +
    E.map(e => `<button class="dot" data-id="${e.id}" style="left:${at(e.y)}" aria-label="${e.year}: ${e.title}"></button>`).join('');
  // Events in the same year would sit on top of each other; push each dot clear of the one before it.
  const dots = [...rail.querySelectorAll('.dot')].map((el, i) => ({ el, i, p: pos(E[i].y) })).sort((a, b) => a.p - b.p || a.i - b.i);
  function spread() {
    const w = rail.clientWidth; if (!w) return;
    const gap = 19 / w * 100; let prev = -1e9;
    for (const d of dots) { d.q = Math.max(d.p, prev + gap); prev = d.q; }
    let next = 100 - gap / 2;
    for (let i = dots.length - 1; i >= 0; i--) { const d = dots[i]; d.q = Math.min(d.q, next); next = d.q - gap; d.el.style.left = d.q.toFixed(2) + '%'; }
  }
  spread(); window.ResizeObserver && new ResizeObserver(spread).observe(rail);

  const list = $('tl-list');
  list.innerHTML = E.map(e => `<li><button data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span>${UI.badge(e, 'sm')}</button></li>`).join('');

  const stage = $('tl-stage'), still = $('tl-still'), view = N.makeView(stage, null);
  const out = $('tl-copy');
  let current = null;
  function pick(id, scroll) {
    const e = E.find(x => x.id === id); if (!e) return;
    current = id;
    document.querySelectorAll('[data-id]').forEach(b => b.toggleAttribute('aria-current', b.dataset.id === id));
    out.innerHTML = copy(e);
    $('tl-pos').textContent = `${E.indexOf(e) + 1} / ${E.length}`;
    // An event whose scene is not built yet gets a still window in place of the stage.
    const has = UI.hasScene(id);
    stage.hidden = !has; still.hidden = has;
    if (has) N.show(view, id);
    else { still.innerHTML = `<div class="glass" data-glass="${id === 'incursion' ? 'incursion' : 'window'}"></div>`; UI.glass(still); }
    // The arrows lead to the neighbours: have their scene code in the cache.
    const i = E.indexOf(e); [E[i + 1] || E[0], E[i - 1] || E[E.length - 1]].forEach(n => N.soon?.(n.id));
    if (scroll) reveal(list.querySelector(`[data-id="${id}"]`), scroll === 'instant');
  }
  // Bring the item into view inside the list only. scrollIntoView would also scroll the page.
  function reveal(b, instant) {
    if (!b) return;
    const lr = list.getBoundingClientRect(), br = b.getBoundingClientRect(), behavior = instant ? 'instant' : 'smooth';
    if (list.scrollWidth > list.clientWidth + 1) {
      const dx = br.left < lr.left ? br.left - lr.left - 24 : br.right > lr.right ? br.right - lr.right + 24 : 0;
      if (dx) list.scrollBy({ left: dx, behavior });
    } else if (list.scrollHeight > list.clientHeight + 1) {
      const dy = br.top < lr.top ? br.top - lr.top : br.bottom > lr.bottom ? br.bottom - lr.bottom : 0;
      if (dy) list.scrollBy({ top: dy, behavior });
    }
  }
  document.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => pick(b.dataset.id, b.classList.contains('dot'))));
  const step = d => { const i = E.findIndex(e => e.id === current); pick(E[(i + d + E.length) % E.length].id, true); };
  $('tl-prev').addEventListener('click', () => step(-1));
  $('tl-next').addEventListener('click', () => step(1));
  pick(E.find(e => e.id === 'battle') ? 'battle' : E[0].id, 'instant');
  document.fonts?.ready.then(() => reveal(list.querySelector('[aria-current]'), true));
  // The list changes direction at 900px; keep the current event in view.
  matchMedia('(max-width: 900px)').addEventListener('change', () => reveal(list.querySelector('[aria-current]'), true));
}
