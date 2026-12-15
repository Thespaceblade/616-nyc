{
  const E = window.EVENTS, N = window.NYC;
  const copy = e => `
    <p class="yr">${e.year}</p>
    <h2>${e.title}</h2>
    <p class="meta"><span>${e.place}</span><span>${e.boro}</span></p>
    <p>${e.text}</p>
    <p class="after">${e.after}</p>
    <p class="src">${e.film} <span>(${e.rel})</span></p>
    <a class="btn" href="map.html#${e.id}">See it on the map</a>`;

  // Behind the title: the Sanctum at dusk, today.
  N.makeView(document.getElementById('cover-stage'), 'sanctumToday', { passive: true });

  // Timeline rail and list.
  // Two events sit in 1943 and the rest from 2010 on, so the rail skips the empty decades.
  const at = y => (y < 2000 ? 3 + (y - 1942) * 2 : 14 + (y - 2009) / (2028 - 2009) * 84).toFixed(2) + '%';
  const rail = document.getElementById('rail');
  rail.innerHTML = `<span class="gap" style="left:${at(1946)}"></span>` + [1943, 2010, 2015, 2020, 2025].map(y => `<span class="tick" style="left:${at(y)}">${y}</span>`).join('') +
    E.map(e => `<button class="dot" data-id="${e.id}" style="left:${at(e.y)}" aria-label="${e.year}: ${e.title}"></button>`).join('');
  const list = document.getElementById('tl-list');
  list.innerHTML = E.map(e => `<li><button data-id="${e.id}"><b>${e.year.replace('c. ', '')}</b><span>${e.title}</span><i>${e.film}</i></button></li>`).join('');

  const view = N.makeView(document.getElementById('tl-stage'), null);
  const out = document.getElementById('tl-copy');
  function pick(id, scroll) {
    const e = E.find(x => x.id === id); if (!e) return;
    document.querySelectorAll('[data-id]').forEach(b => b.toggleAttribute('aria-current', b.dataset.id === id));
    out.innerHTML = copy(e);
    N.show(view, id);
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
  pick(E.find(e => e.id === 'battle') ? 'battle' : E[0].id, 'instant');
  // The list changes direction at 900px; keep the current event in view.
  matchMedia('(max-width: 900px)').addEventListener('change', () => reveal(list.querySelector('[aria-current]'), true));
}
