// The resume and the gallery (chapters.js does the case studies). Each opens the way the landing page does: its sections laid out as small
// screens, until the lens rises and magnifies one. The real page is what you see
// through the glass. The small screens around it are copies, only for looking at
// and clicking. Step off the glass, or press Escape, to go back to all of them.
(() => {
  const root = document.documentElement, body = document.body, still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
  const page = [...document.querySelectorAll('body > header, body > main, body > footer')], main = document.querySelector('main');
  const gallery = body.classList.contains('gallery'), kind = [...body.classList].join(' ');
  const parts = gallery ? [...main.children].filter(e => e.tagName !== 'H1') : [...document.querySelectorAll('.body > section')];
  const around = document.createElement('div'), sheet = document.createElement('div');
  around.className = 'around'; sheet.className = 'sheet'; around.setAttribute('aria-hidden', 'true'); around.append(sheet);
  let cards = [], V, rise = 1, flying = false;
  const one = body.classList.contains('resume'); // the resume is a single card, however long the page is

  // A copy of one section inside just enough of the page to look the same.
  function copy(part) {
    const shell = document.createElement('div'); shell.className = kind + ' shell';
    if (part) {
      const m = document.createElement('main'), s = part.cloneNode(true); window.flat?.(s); shell.append(m);
      if (gallery) m.append(s); else { const b = document.createElement('div'); b.className = 'body'; b.append(s); m.append(b); }
    } else {
      const m = document.createElement('main'); shell.append(document.querySelector('body > header').cloneNode(true), m);
      m.append(...[...main.querySelectorAll(':scope > h1, :scope > .lede')].map(e => e.cloneNode(true)));
    }
    shell.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); shell.querySelectorAll('[name]').forEach(e => e.removeAttribute('name'));
    const from = (part || document.querySelector('body > header')).querySelectorAll('canvas');
    shell.querySelectorAll('canvas').forEach((c, i) => { if (from[i]?.width) { c.width = from[i].width / 2; c.height = from[i].height / 2; c.getContext('2d').drawImage(from[i], 0, 0, c.width, c.height); } });
    return shell;
  }
  function build() {
    const glass = document.querySelector('.bevel').getBoundingClientRect(), vw = root.clientWidth, vh = innerHeight, tall = vw < 900;
    const bar = document.querySelector('.top').offsetHeight, top = bar + (tall ? 12 : 20), peek = tall ? 0 : 46, room = vh - top - peek - (tall ? 24 : 36), gap = tall ? 8 : 14;
    const box = parseFloat(getComputedStyle(document.querySelector('.bevel')).borderTopLeftRadius);
    V = { vw, vh, w: glass.width, h: glass.height, x: glass.left, y: V ? V.y : glass.top, r: box, peek, cx: vw / 2 };
    V.cy = V.y + V.h / 2;
    sheet.replaceChildren(); sheet.style.cssText = 'transform:none'; around.style.clipPath = '';
    const pad = tall ? 24 : 44;
    cards = (one ? [null] : [null, ...parts]).map(part => {
      const el = document.createElement('div'), shell = copy(part); el.className = 'mini'; el.append(shell); shell.style.width = vw + 'px'; sheet.append(el);
      const o = shell.getBoundingClientRect(), b = shell.querySelector(!part ? '.hero' : gallery ? 'main > *' : 'section').getBoundingClientRect();
      const side = part && !gallery ? pad : 0, left = Math.max(0, b.left - o.left - side), right = Math.min(vw, b.right - o.left + side), lip = part && !gallery ? 56 : 0;
      return { el, shell, part, left, up: b.top - o.top - lip, W: right - left, H: b.bottom - b.top + lip * 2, lip };
    });
    // Reading order: rows from left to right, on the same two edges as the menu
    // bar, with as few to a row as will fit on one screen.
    const x0 = document.querySelector('.top > a').getBoundingClientRect().left, wide = vw - x0 * 2; let best;
    for (let n = Math.min(3, cards.length); n <= cards.length; n++) {
      const cw = (wide - gap * (n - 1)) / n, at = []; let y = 0;
      for (let i = 0; i < cards.length; i += n) {
        const row = cards.slice(i, i + n).map((c, k) => ({ s: cw / c.W, h: c.H * cw / c.W, w: cw, x: k * (cw + gap), y }));
        at.push(...row); y += Math.max(...row.map(a => a.h)) + gap * 1.5;
      }
      best = { at, high: y - gap * 1.5 };
      if (best.high <= room) break;
    }
    const y0 = top + Math.max(0, (room - best.high) / 2);
    cards.forEach((c, i) => { const a = best.at[i]; lay(c, { ...a, x: x0 + a.x, y: y0 + a.y }); }); if (one) alone();
  }
  function lay(c, at) {
    Object.assign(c, at); const { vw } = V;
    c.el.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;
    // The first card is drawn again at its small size, so it stays sharp.
    if (!c.part) { const k = Math.min(devicePixelRatio || 1, 2); drawHero(c.shell.querySelector('.hero canvas'), Math.round(c.w * k), Math.round(c.h * k), c.s * k); }
    c.shell.style.cssText = `width:${vw}px;transform:scale(${c.s}) translate(${-c.left}px,${-c.up}px)`;
  }
  // Arriving, there's only the first card, in the middle, for the lens to come down
  // on. The rest are put out once it has, for when you step back.
  let whole = null;
  function alone() {
    const c = cards[0], s = V.vw < 900 ? .56 : .46; whole = { s: c.s, x: c.x, y: c.y, w: c.w, h: c.h }; around.classList.add('alone');
    lay(c, { s, w: c.W * s, h: c.H * s, x: V.cx - c.W * s / 2, y: V.cy - c.H * s / 2 });
  }
  function together() { if (whole && !one) { lay(cards[0], whole); whole = null; around.classList.remove('alone'); } }
  // Where a card's section really is, in the page.
  function range(c) {
    const t = (c.part || document.querySelector('body > header .hero')).getBoundingClientRect().top + scrollY - c.lip;
    return [t, t + (c.part && main.classList.contains('journey') ? c.part.offsetHeight : c.H)];
  }
  // The place on the small sheet that matches a height on the real page.
  function match(y) {
    let hit = cards[0], away = Infinity, f = 0;
    for (const c of cards) { const [a, b] = range(c), d = y < a ? a - y : y > b ? y - b : 0; if (d < away) { away = d; hit = c; f = clamp((y - a) / (b - a)); } }
    return { c: hit, x: hit.x + (V.cx - hit.left) * hit.s, y: hit.y + f * hit.h };
  }
  const hole = dy => { const { vw, vh } = V, x = V.x + 1, w = V.w - 2, h = V.h - 2, r = V.r - 1, t = V.y + 1 + dy; return `path(evenodd,"M-9 -9H${vw + 9}V${vh + 200}H-9ZM${x + r} ${t}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${t + r}V${t + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${t + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${t + h - r}V${t + r}A${r} ${r} 0 0 1 ${x + r} ${t}Z")`; };
  // rise: 0 is every screen, small. 1 is the lens in place, at full size. The
  // sheet itself never moves: the page grows out of its own small screen.
  const light = () => window.sway?.(28 * scrollY / Math.max(1, root.scrollHeight - innerHeight) - (1 - rise) * 12);
  const settle = () => { page.forEach(e => { e.style.transform = e.style.transformOrigin = ''; }); main.style.opacity = ''; };
  // Only the pieces of glass move (see chapters.js).
  const pieces = [...document.querySelectorAll('.film, .bevel, .tint, .dusk, .wash, .shine')], lower = dy => pieces.forEach(e => { e.style.transform = dy ? `translateY(${dy}px)` : ''; });
  function draw(at) {
    light();
    const dy = (V.vh + 14 - V.y) * (1 - rise) ** 2, up = rise === 1;
    lower(dy); around.style.clipPath = hole(dy); body.classList.toggle('away', !up);
    sheet.style.opacity = 1 - clamp(rise * 1.5 - .5);
    if (up) return settle();
    // The slide keeps step with the zoom, so the words go straight to their place and
    // never drift past it.
    const s = at.c.s, m = s ** (1 - ease(rise)), r = (m - s) / (1 - s), x = mix(at.x, V.cx, r) - V.cx * m, y = mix(at.y, V.cy, r) + scrollY - at.doc * m;
    // From further down the resume, what's under the glass isn't on the card: it fades as the glass lifts.
    main.style.opacity = at.deep ? clamp(rise * 2.2 - 1.2) : '';
    page.forEach(e => { e.style.transformOrigin = `${-e.offsetLeft}px ${-e.offsetTop}px`; e.style.transform = `translate(${x}px,${y}px) scale(${m})`; });
  }
  const middle = () => { const doc = scrollY + V.cy; return { ...match(doc), doc, deep: one && scrollY > V.h * .5 }; };
  // Fly to a card, back to where we were (true), or out to all of them (null).
  function fly(card, time = 900) {
    if (flying || !V) return;
    settle(); // measure the page at its real size
    if (card && card !== true) { const [a] = range(card), clear = card.part && !gallery ? parseFloat(getComputedStyle(card.part).scrollMarginTop) - card.lip : card.part ? V.y + 60 : a; scrollTo({ top: Math.max(0, a - clear), behavior: 'instant' }); }
    const at = middle(), from = rise, to = card ? 1 : 0, start = performance.now();
    if (still.matches) { rise = to; pager?.set(!!to, here, titles); return draw(at); }
    flying = true; pager?.set(!!to, here, titles);
    requestAnimationFrame(function step(now) {
      const t = clamp((now - start) / time); window.slip?.(!card ? t < .7 : from > .1 ? t < 1 && loosely() : t < 1 ? Math.sin(Math.PI * ease(t) ** 1.5) : 0); rise = t === 1 ? to : mix(from, to, ease(t)); draw(at);
      if (t < 1) requestAnimationFrame(step); else { flying = false; if (rise === 1) together(); lifted?.(); dispatchEvent(new Event('scroll')); } // the menu label reads the page where it landed
    });
  }
  // Pulled down by its top edge, the lens keeps under the finger (legend.js).
  const loosely = () => .5 * clamp((1 - rise) * 1.5); let grip = null;
  window.pull({
    top: () => V && !flying && rise === 1 ? V.y : -1, start: () => { settle(); grip = middle(); flying = true; },
    move: d => { rise = 1 - Math.sqrt(clamp(d / (V.vh + 14 - V.y))); window.slip?.(loosely()); draw(grip); },
    end: out => { flying = false; fly(out ? null : true, out ? 600 : 380); }
  });
  let lifted = null;
  window.lift = () => flying || !V || !rise ? new Promise(r => setTimeout(r, 380)) : new Promise(r => { lifted = r; fly(null, 560); }).then(() => { lifted = null; });
  window.lower = () => { if (rise < 1) fly(true); };
  const find = e => { const el = e.target.closest('.mini'); return cards.find(c => c.el === el); };
  around.addEventListener('click', e => fly(rise === 1 ? null : find(e) || true));
  // Zoomed out, any attempt to scroll brings the lens back.
  const back = e => { if (rise < 1) { e.preventDefault(); if (!flying) fly(true); } };
  addEventListener('wheel', back, { passive: false }); addEventListener('touchmove', back, { passive: false });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('.menu[open]')) return fly(rise === 1 ? null : true);
    if (rise < 1 && ['ArrowDown', 'PageDown', ' ', 'Enter', 'Home', 'End', 'ArrowUp'].includes(e.key) && !e.target.closest('.top')) back(e);
  });
  addEventListener('focusin', e => { if (rise < 1 && !flying && page.some(p => p.contains(e.target))) { rise = 1; together(); draw(); } });
  addEventListener('scroll', () => { if (!flying) light(); }, { passive: true });
  // On a phone only turning it counts: its bars come and go by any amount, untouched.
  const touch = matchMedia('(pointer: coarse)').matches;
  let w = innerWidth, h = innerHeight, timer;
  // The glass follows the address bar as it slides away; the page stays as it is.
  const fit = () => { if (!V) return; V.vh = innerHeight; V.h = document.querySelector('.bevel').offsetHeight; V.cy = V.y + V.h / 2; if (!flying) draw(middle()); };
  addEventListener('resize', () => { if (innerWidth === w && (touch || Math.abs(innerHeight - h) < 120)) return fit(); clearTimeout(timer); timer = setTimeout(() => { w = innerWidth; h = innerHeight; V = null; flying = false; rise = 1; whole = null; lower(0); settle(); build(); draw(); }, 200); });

  // The same row of stops as on the case studies.
  const nav = document.querySelector('.legend'), stops = nav && [...nav.querySelectorAll('a')].map(a => document.querySelector(a.getAttribute('href')));
  const titles = nav ? [...nav.querySelectorAll('a')].map(a => a.textContent) : []; let here = 0;
  const visit = i => { if (!flying && stops[i]) stops[i].scrollIntoView({ behavior: still.matches ? 'instant' : 'smooth' }); };
  const pager = nav && tools('Sections', { all: one ? 'Zoom out' : 'All sections', step: way => visit(here + way), zoom: () => fly(rise === 1 ? null : true) });
  if (nav) {
    main.after(nav); // out of the page, which is cut off below the glass on an iPhone and would take the bar with it
    const mark = notches(nav, titles, visit);
    const say = () => { if (rise < 1 || flying) return; const end = scrollY + innerHeight >= root.scrollHeight - 4; here = end ? stops.length - 1 : Math.max(0, stops.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * (main.classList.contains('journey') ? .6 : .45))); mark(here); pager.set(true, here, titles); };
    mark(0); pager.set(root.classList.contains('came'), 0, titles); body.append(pager.nav); addEventListener('scroll', say, { passive: true });
  }

  const drawn = () => new Promise(done => { const by = performance.now() + 1800; (function look() { if ([...document.querySelectorAll('.art')].every(a => a.dataset.print || a.querySelector('canvas')?.width > 1) || performance.now() > by) done(); else setTimeout(look, 30); })(); });
  // Your place is noted each time the page comes to rest. A phone short of memory drops a
  // page and loads it again without a word, and it should come back as it was, not zoomed out.
  const note = () => history.replaceState({ y: scrollY }, ''); let noting; history.scrollRestoration = 'manual';
  addEventListener('pagehide', note); addEventListener('scroll', () => { clearTimeout(noting); noting = setTimeout(note, 300); }, { passive: true });
  const way = performance.getEntriesByType('navigation')[0]?.type, kept = way === 'back_forward' || way === 'reload' ? history.state?.y : undefined, seen = heroReady;
  Promise.race([Promise.all([document.fonts.ready, drawn(), seen]), new Promise(r => setTimeout(r, 2200))]).then(() => {
    body.append(around); build(); body.classList.add('sheeted');
    // Arriving at the top: show the small screens, then let the lens rise.
    if (kept !== undefined) scrollTo({ top: kept, behavior: 'instant' });
    const fresh = kept === undefined && scrollY < 4 && !location.hash && !still.matches;
    if (fresh) { rise = 0; alone(); draw(middle()); pager?.set(root.classList.contains('came'), here, titles); root.classList.remove('wait'); window.calm(root.classList.contains('came') ? 340 : 600).then(() => { if (rise === 0 && !flying) fly(true); }); }
    else { draw(); pager?.set(true, here, titles); root.classList.remove('wait'); }
  });
})();
