// Case studies are read in chapters, one for each name in the legend, which
// takes in the sections up to the next name. A chapter scrolls like any page. At its end the next push picks the lens up, carries it
// across to the next chapter and sets it down, as on the landing page. All the
// chapters stand side by side on one small sheet, seen when the lens is away.
(() => {
  const nav = document.querySelector('.case .legend'); if (!nav) return;
  document.querySelector('body > main').before(nav); // in the bar, not part of the page that moves
  const root = document.documentElement, body = document.body, still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
  const head = document.querySelector('body > header'), main = document.querySelector('body > main'), foot = document.querySelector('body > footer'), page = [head, main, foot];
  const links = [...nav.querySelectorAll('a')], sections = [...document.querySelectorAll('.body > section')], CARD = ':is(.hero, .body > section > *)';
  const chapters = links.map(a => ({ id: a.hash.slice(1), parts: [] })); let now = 0;
  for (const s of sections) { const i = chapters.findIndex(c => c.id === s.id); if (i >= 0) now = i; chapters[now].parts.push(s); }
  const cardsOf = i => [...(i ? [] : [head.querySelector('.hero')]), ...chapters[i].parts.flatMap(s => [...s.children])];

  // Only the chapter being read is on the page. null shows everything, to measure.
  // Where a chapter starts and ends never changes, so that's marked once: turning
  // those marks on and off made the browser go over every style on the page.
  const column = sections[0].parentNode; let marked = false;
  function show(i) {
    if (!marked && i !== null) { marked = true; chapters.forEach((c, k) => { if (k) c.parts[0]?.classList.add('first'); if (k < chapters.length - 1) c.parts.at(-1)?.classList.add('last'); }); }
    sections.forEach(s => s.classList.toggle('off', i !== null && !chapters[i].parts.includes(s)));
    if (i) column.style.setProperty('margin-top', '0', 'important'); else column.style.marginTop = '';
    head.classList.toggle('off', !!i); foot.classList.toggle('off', i !== null && i !== chapters.length - 1);
  }
  const end = () => Math.max(0, root.scrollHeight - innerHeight);

  const around = document.createElement('div'), sheet = document.createElement('div'); around.className = 'around'; sheet.className = 'sheet'; around.setAttribute('aria-hidden', 'true'); around.append(sheet);
  const trail = document.createElement('div'); trail.className = 'trail'; trail.setAttribute('aria-hidden', 'true');
  const LIFT = .05; let V, rise = 1, busy = false;

  // A picture of one chapter: only for looking at.
  function copy(i, sharp) {
    const shell = document.createElement('div'), m = document.createElement('main'), b = document.createElement('div'); shell.className = [...body.classList].filter(c => !['away', 'sheeted', 'wait'].includes(c)).join(' ') + ' shell'; b.className = 'body';
    const from = [...(i ? [] : [head]), ...chapters[i].parts], made = from.map(e => e.cloneNode(true));
    made.forEach((e, k) => {
      e.classList.remove('off'); e.classList.toggle('first', k === 0 && i > 0); e.classList.toggle('last', i < chapters.length - 1 && k === made.length - 1);
      const inputs = from[k].querySelectorAll('input'); e.querySelectorAll('input').forEach((n, j) => { n.value = inputs[j].value; });
      e.querySelectorAll('img').forEach(n => { n.loading = 'eager'; n.decoding = 'sync'; });
      // A card held still in the lens has nothing to hold on to in a picture.
      if (sharp) { const a = from[k].querySelector('.act'), n = e.querySelector('.act'); if (a) { n.style.position = 'relative'; n.style.top = a.offsetTop - a.parentNode.offsetTop + 'px'; } }
      const drawn = from[k].querySelectorAll('canvas'), z = sharp ? 1 : 2;
      e.querySelectorAll('canvas').forEach((c, j) => { if (drawn[j]?.width) { c.width = drawn[j].width / z; c.height = drawn[j].height / z; c.getContext('2d').drawImage(drawn[j], 0, 0, c.width, c.height); } });
    });
    if (!i) shell.append(made.shift());
    b.append(...made); m.append(b); shell.append(m); if (sharp && i === chapters.length - 1) { const f = foot.cloneNode(true), c = f.querySelector('canvas'), d = foot.querySelector('canvas'); if (d.width) { c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0); } shell.append(f); }
    for (const a of ['id', 'name']) shell.querySelectorAll(`[${a}]`).forEach(e => e.removeAttribute(a));
    shell.inert = true; return shell;
  }

  // On a phone the page is narrower than the glass until the lens has landed, so each
  // card's colour is carried on past its sides for as long as that takes.
  const spill = () => {
    // Every colour is read before any is set: by turns, the whole page would be restyled for each card.
    [...document.querySelectorAll('.body > section > *')].map(e => [e, getComputedStyle(e).backgroundColor]).forEach(([e, c]) => { if (c !== 'rgba(0, 0, 0, 0)') { e.style.setProperty('--spill', c); e.classList.add('spill'); } });
    const hero = document.querySelector('.hero'), c = hero.querySelector('canvas'); if (!c.width) return;
    const small = document.createElement('canvas'), H = small.height = 200; small.width = 1; const k = small.getContext('2d'); k.drawImage(c, 0, 0, Math.max(4, c.width * .02), c.height, 0, 0, 1, H);
    const d = k.getImageData(0, 0, 1, H).data, at = y => `rgb(${d[y * 4]} ${d[y * 4 + 1]} ${d[y * 4 + 2]})`, far = y => Math.abs(d[y * 4] - d[40]) + Math.abs(d[y * 4 + 1] - d[41]) + Math.abs(d[y * 4 + 2] - d[42]);
    let cut = H; for (let y = 20; y < H; y++) if (far(y) > 90) { cut = y; break; }
    const foot = cut < H ? at(Math.min(H - 1, cut + 20)) : at(10), p = cut / H * 100 + '%'; head.style.setProperty('--spill', `linear-gradient(${at(10)} ${p}, ${foot} ${p})`); head.classList.add('spill');
  };

  function build() {
    const glass = document.querySelector('.bevel').getBoundingClientRect(), vw = root.clientWidth, vh = innerHeight, tall = vw < 900, bar = document.querySelector('.top');
    const top = bar.offsetHeight + (tall ? 12 : 20), peek = tall ? 0 : 46, room = vh - top - peek - (tall ? 24 : 36), gap = tall ? 8 : 14;
    V = { vw, vh, tall, peek, w: glass.width, h: glass.height, x: glass.left, y: V ? V.y : glass.top, r: parseFloat(getComputedStyle(document.querySelector('.bevel')).borderTopLeftRadius), cx: vw / 2 }; V.cy = V.y + V.h / 2;
    sheet.replaceChildren(); sheet.style.cssText = ''; around.style.clipPath = '';
    chapters.forEach((c, i) => {
      c.el = document.createElement('div'); c.shell = copy(i); c.el.className = 'mini'; c.shell.style.width = vw + 'px'; c.el.append(c.shell);
    });
    sheet.append(...chapters.map(c => c.el)); // all in at once, then measured, so the page is laid out once
    chapters.forEach(c => {
      const o = c.shell.getBoundingClientRect(), a = [...c.shell.querySelectorAll(CARD)].map(e => e.getBoundingClientRect());
      c.up = a[0].top - o.top; c.H = Math.max(...a.map(r => r.bottom)) - a[0].top; c.stops = a.map(r => r.top - a[0].top);
    });
    if (tall) spill();
    // Columns side by side, as few to a row as will fit on one screen.
    const x0 = bar.querySelector(':scope > a').getBoundingClientRect().left, wide = vw - x0 * 2; let best;
    for (let n = Math.min(3, chapters.length); n <= chapters.length; n++) {
      const w = (wide - gap * (n - 1)) / n, s = w / V.w, at = []; let y = 0;
      for (let i = 0; i < chapters.length; i += n) { const row = chapters.slice(i, i + n); row.forEach((c, k) => at.push([k * (w + gap), y])); y += Math.max(...row.map(c => c.H)) * s + gap * 1.5; }
      best = { at, s, w, high: y - gap * 1.5 }; if (best.high <= room) break;
    }
    // Long chapters make smaller columns, but never too small to make out: past
    // that they run off the foot of the screen.
    if (best.high > room) {
      const w = Math.min(best.w, Math.max(tall ? 92 : 168, best.w * room / best.high));
      best = { s: w / V.w, w, high: room, at: chapters.map((_, k) => [k * (w + gap), 0]) };
    }
    V.s = best.s; const y0 = top + Math.max(0, (room - best.high) / 2), k = Math.min(devicePixelRatio || 1, 2);
    chapters.forEach((c, i) => {
      c.x = x0 + best.at[i][0]; c.y = y0 + best.at[i][1];
      c.el.style.cssText = `left:${c.x}px;top:${c.y}px;width:${best.w}px;height:${c.H * V.s}px`;
      c.shell.style.cssText = `width:${vw}px;transform:scale(${V.s}) translate(${-V.x}px,${-c.up}px)`;
    });
    // The banner is drawn again at its small size, so it stays sharp.
    drawHero(chapters[0].shell.querySelector('canvas'), Math.round(best.w * k), Math.round(V.h * V.s * k), V.s * k);
  }

  const hole = dy => { const { vw, vh } = V, x = V.x + 1, w = V.w - 2, h = V.h - 2, r = V.r - 1, t = V.y + 1 + dy; return `path(evenodd,"M-9 -9H${vw + 9}V${vh + 200}H-9ZM${x + r} ${t}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${t + r}V${t + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${t + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${t + h - r}V${t + r}A${r} ${r} 0 0 1 ${x + r} ${t}Z")`; };
  // Where the middle of the lens is on the sheet, at chapter i scrolled to y.
  const spot = (i, y) => [chapters[i].x + V.w * V.s / 2, chapters[i].y + (y + V.h / 2) * V.s];
  const put = (els, x, y, m) => els.forEach(e => { e.style.transformOrigin = `${-e.offsetLeft}px ${-e.offsetTop}px`; e.style.transform = `translate(${x}px,${y}px) scale(${m})`; });
  const shown = on => { sheet.style.opacity = on; sheet.style.visibility = on ? '' : 'hidden'; }; // unseen, it costs a phone nothing
  const settle = () => { page.forEach(e => { e.style.transform = e.style.transformOrigin = ''; }); };
  const light = at => window.sway?.(28 * (at ?? now + scrollY / Math.max(1, end())) / chapters.length - (1 - rise) * 12);

  // Only the pieces of glass move. A value on the page itself would restyle all of it, every frame.
  const pieces = [...document.querySelectorAll('.film, .bevel, .tint, .dusk, .wash, .shine')], lower = dy => pieces.forEach(e => { e.style.transform = dy ? `translateY(${dy}px)` : ''; });

  // rise: 0 is every chapter, small. 1 is the lens in place. The sheet never
  // moves: the page grows out of its own small column.
  function draw() {
    light(); const up = rise === 1, dy = (V.vh + 14 - V.y) * (1 - rise) ** 2;
    lower(dy); around.style.clipPath = hole(dy); body.classList.toggle('away', !up); shown(1 - clamp(rise * 1.5 - .5));
    if (up) return settle();
    // The slide keeps step with the zoom, so the words go straight to their place and
    // never drift past it.
    const m = V.s ** (1 - ease(rise)), r = (m - V.s) / (1 - V.s), [sx, sy] = spot(now, scrollY), doc = scrollY + V.cy;
    put(page, mix(sx, V.cx, r) - V.cx * m, mix(sy, V.cy, r) + scrollY - doc * m, m);
  }
  // While the glass moves the page is shrunk, which leaves it with a long empty tail. A
  // trackpad or a finger still coasting could carry on into that, so the page is held where
  // it will be set down, and checked again once it's there.
  const keep = y => { if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); };
  function run(time, step, done) {
    const at = scrollY; busy = true; if (still.matches) { step(1); busy = false; return done?.(); }
    // The clock starts once the first frame is drawn, so getting ready never eats into the move.
    let start = 0, ready = 0; step(0);
    requestAnimationFrame(function tick(t) { if (ready++ < 2) { keep(at); start = t; return requestAnimationFrame(tick); } const k = clamp((t - start) / time); keep(at); step(k); if (k < 1) requestAnimationFrame(tick); else { busy = false; done?.(); keep(Math.min(at, end())); } });
  }
  // Putting the glass down is one movement: the bend follows how high the glass is,
  // so it builds, eases away and is flat the moment the glass touches.
  const near = t => t < 1 ? Math.sin(Math.PI * ease(t) ** 1.5) : 0;
  const zoom = (to, time = 900) => { if (busy || !V) return; settle(); pager.set(!!to, now, titles); const from = rise; run(time, t => { window.slip?.(!to ? t < .7 : from > .1 ? t < 1 && loosely() : near(t)); rise = t === 1 ? to : mix(from, to, ease(t)); draw(); }, () => { told(); lifted?.(); }); };
  // Pulled down by its top edge, the lens keeps under the finger (legend.js).
  const loosely = () => .5 * clamp((1 - rise) * 1.5);
  window.pull({
    top: () => V && !busy && rise === 1 ? V.y : -1, start: () => { busy = true; settle(); },
    move: d => { rise = 1 - Math.sqrt(clamp(d / (V.vh + 14 - V.y))); window.slip?.(loosely()); draw(); },
    end: out => { busy = false; zoom(out ? 0 : 1, out ? 600 : 380); }
  });
  let lifted = null;
  window.lift = () => busy || !V || !rise ? new Promise(r => setTimeout(r, 380)) : new Promise(r => { lifted = r; zoom(0, 560); }).then(() => { lifted = null; });
  window.lower = () => { if (rise < 1) zoom(1); };

  // The label, the address and the chevrons follow along.
  const mark = notches(nav, links.map(a => a.textContent), i => go(i));
  // Past the last chapter, on goes to the card at its end, and from there into the
  // next project.
  const next = document.querySelector('.next'), beyond = next?.querySelector('b').textContent;
  const step = way => {
    if (busy || !next || now + way < chapters.length) return go(now + way);
    if (scrollY < end() - 4) scrollTo({ top: end(), behavior: still.matches ? 'instant' : 'smooth' }); else next.click();
  };
  const titles = links.map(a => a.textContent), pager = tools('Chapters', { all: 'All chapters', beyond, step, zoom: () => zoom(rise < 1 ? 1 : 0) });
  function told() {
    mark(now); pager.set(rise > 0, now, titles);
    const hash = now ? links[now].hash : location.pathname + location.search; if ((now ? location.hash !== hash : location.hash)) history.replaceState(history.state, '', hash);
  }

  // Carry the lens to chapter i, set down at its start, or at its end.
  function go(i, { at = 0, last = false } = {}) {
    if (busy || !V || i < 0 || i >= chapters.length) return;
    if (rise < 1) { now = i; show(i); scrollTo({ top: last ? end() : at, behavior: 'instant' }); return zoom(1); }
    if (i === now) return scrollTo({ top: at, behavior: still.matches ? 'instant' : 'smooth' });
    const was = now, y = scrollY, a = spot(was, y), held = pull; pull = goal = 0; settle();
    if (!still.matches) { // what you leave behind is a picture; the page itself is already the next chapter
      const old = cardsOf(was)[0].getBoundingClientRect().top, shell = copy(was, true); shell.style.width = V.vw + 'px'; trail.replaceChildren(shell);
      shell.style.top = old - shell.querySelector(CARD).getBoundingClientRect().top + 'px';
    }
    now = i; show(i); scrollTo({ top: last ? end() : at, behavior: 'instant' }); told();
    const shell = trail.firstChild, b = spot(i, scrollY), dx = (b[0] - a[0]) / V.s, dy = (b[1] - a[1]) / V.s, far = Math.hypot(dx / V.w, dy / V.h), low = clamp(1.15 / far, .3, .82), top = shell?.offsetTop ?? 0;
    run(820 + Math.min(far, 5) * 70, t => {
      const p = ease(t), arc = Math.sin(Math.PI * p), m = low ** arc * (1 - LIFT * held * (1 - p) ** 3), doc = scrollY + V.cy;
      put(page, (1 - p) * dx * m + V.cx * (1 - m), (1 - p) * dy * m + V.cy + scrollY - doc * m, m);
      if (shell) { shell.style.transformOrigin = `${V.cx}px ${V.cy - top}px`; shell.style.transform = `translate(${-p * dx * m}px,${-p * dy * m}px) scale(${m})`; }
      shown(V.tall ? 0 : clamp(arc * 1.4) * clamp((1 - low) * 1.6)); light(mix(was, i, p)); window.stir?.(arc * Math.sign(i - was), [dx, dy]); window.slip?.(near(t), 0);
    }, () => { settle(); trail.replaceChildren(); shown(0); window.stir?.(0); if (document.activeElement === body || nav.contains(document.activeElement)) { main.tabIndex = -1; main.focus({ preventScroll: true }); } });
  }

  // Leaving a chapter takes some effort, so you can rest at its end. You have to
  // arrive, stop, and then push on for a while. The page lifts a little as you do,
  // and drops back if you let go. What a trackpad coasts on with never counts.
  const EFFORT = 520, REST = 350;
  // On a phone, going on takes a short swipe or a quick flick once you're at the end; going back takes a little more.
  const DRAG = way => way > 0 ? 80 : 120, FLICK = 350; // a flick is under this many milliseconds
  let pull = 0, goal = 0, pulling = false, since = 0, letgo;
  function strain(to) {
    goal = clamp(to); if (pulling || still.matches) return; pulling = true;
    requestAnimationFrame(function step() {
      if (busy || !V || rise < 1) { pulling = false; if (!V) pull = goal = 0; return; }
      pull += (goal - pull) * .2; if (Math.abs(goal - pull) < .002) pull = goal;
      const m = 1 - LIFT * pull; if (pull) put(page, V.cx * (1 - m), V.cy + scrollY - (scrollY + V.cy) * m, m); else settle();
      if (pull !== goal || goal) requestAnimationFrame(step); else pulling = false;
    });
  }
  const rested = (way, rest = REST) => edge(way) && performance.now() - since > rest;
  let still0 = 0; // the bounce at either end isn't scrolling
  addEventListener('scroll', () => { const y = Math.min(end(), Math.max(0, scrollY)); if (Math.abs(y - still0) > 1) since = performance.now(); still0 = y; if (!busy && goal) { sum = 0; strain(0); } }, { passive: true });
  const edge = way => way > 0 ? scrollY >= end() - 4 : scrollY <= 1, busyMenu = () => document.querySelector('.menu[open], .legend.open');
  const push = way => way > 0 ? go(now + 1) : go(now - 1, { last: true });
  let sum = 0, armed = true, heard = 0, low = 0, before = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || busyMenu()) return;
    if (rise < 1) { e.preventDefault(); if (!busy) zoom(1); armed = false; heard = performance.now(); low = Infinity; return; }
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const by = e.deltaY * [1, 34, innerHeight][e.deltaMode], size = Math.abs(by), t = performance.now(); if (!size) return;
    if (t - heard > 160) armed = true;
    const steady = size >= 60 && size > before * 1.02; heard = t; before = size;
    if (busy) { e.preventDefault(); armed = false; low = size; return; }
    if (!edge(Math.sign(by))) { armed = false; low = size; sum = 0; return; }
    if (!rested(Math.sign(by))) { e.preventDefault(); armed = false; low = size; return; }
    e.preventDefault();
    if (!armed) { low = Math.min(low, size); if (!steady || size <= low * 2.2 + 12) return; armed = true; sum = 0; }
    if (sum * by < 0) sum = 0; sum += Math.sign(by) * Math.min(size, 110); const way = Math.sign(sum), there = chapters[now + way];
    clearTimeout(letgo); if (!there) { sum = 0; return; }
    strain(Math.abs(sum) / EFFORT); letgo = setTimeout(() => { sum = 0; strain(0); }, 280);
    if (Math.abs(sum) < EFFORT) return;
    clearTimeout(letgo); armed = false; low = size; sum = 0; push(way);
  }, { passive: false });
  let touch = null;
  addEventListener('touchstart', e => { const t = e.touches[0]; touch = e.touches.length > 1 || busy || busyMenu() || e.target.closest('input, .stage, .grip, .pager, .top, .legend') ? null : { x: t.clientX, y: t.clientY, up: rested(-1) && now > 0, down: rested(1, 90) && now < chapters.length - 1, dy: 0, at: performance.now() }; }, { passive: true });
  addEventListener('touchmove', e => {
    if (busy) return e.cancelable && e.preventDefault();
    if (rise < 1) { if (e.cancelable) e.preventDefault(); return zoom(1); }
    if (!touch) return; const t = e.touches[0]; touch.dy = touch.y - t.clientY; const dx = Math.abs(t.clientX - touch.x); if (dx > 8 && dx > Math.abs(touch.dy)) return;
    if (!(touch.dy > 0 ? touch.down : touch.up)) return strain(0);
    if (e.cancelable) e.preventDefault(); strain(Math.abs(touch.dy) / DRAG(touch.dy));
  }, { passive: false });
  addEventListener('touchend', () => { const t = touch; touch = null; if (!t || rise < 1) return; if (t.down && edge(1) && (t.dy > DRAG(1) || t.dy > 36 && performance.now() - t.at < FLICK)) push(1); else if (t.dy < -DRAG(-1) && t.up && edge(-1)) push(-1); else strain(0); });
  // On a phone the card at the very end always finishes sliding in: once it covers a good
  // part of the lens and the finger is off, it goes the rest of the way by itself.
  let held = false, fill, high = 0, onward = false;
  const finish = () => {
    clearTimeout(fill); if (!onward || held) return;
    fill = setTimeout(() => { if (!V || held || busy || rise < 1 || !V.tall || !next?.offsetHeight || now < chapters.length - 1) return; const left = end() - scrollY; if (left > 2 && left < next.offsetHeight * .66) scrollTo({ top: end(), behavior: still.matches ? 'instant' : 'smooth' }); }, 90);
  };
  addEventListener('touchstart', () => { held = true; clearTimeout(fill); }, { passive: true });
  for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { held = false; finish(); }, { passive: true });
  addEventListener('scroll', () => { if (scrollY !== high) onward = scrollY > high; high = scrollY; finish(); }, { passive: true });
  addEventListener('touchcancel', () => { touch = null; strain(0); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || busyMenu()) return;
    if (e.key === 'Escape') return zoom(rise === 1 ? 0 : 1);
    if (e.target.closest('input')) return;
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.key], way = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!side && !way || (e.key === ' ' && e.target.closest('button, summary, a'))) return;
    if (busy) return e.preventDefault(); if (rise < 1) { e.preventDefault(); return zoom(1); }
    if (side) { e.preventDefault(); if (!e.repeat) step(side); } else if (!e.repeat && rested(way)) { e.preventDefault(); push(way); }
    else if (body.classList.contains('book')) { // a page at a time, as in a deck
      const y = scrollY, stops = chapters[now].parts.flatMap(p => [...p.children]).map(p => Math.round(p.getBoundingClientRect().top + y - V.y)).filter(t => t < end() - 8).concat(0, end()).sort((a, b) => a - b), to = way > 0 ? stops.find(t => t > y + 8) : stops.findLast(t => t < y - 8);
      if (to !== undefined) { e.preventDefault(); if (!e.repeat) scrollTo({ top: to, behavior: still.matches ? 'instant' : 'smooth' }); }
    }
  });
  // On the sheet, pick any card in any column. Off the glass, step back out.
  around.addEventListener('click', e => {
    if (rise === 1) return zoom(0); const i = chapters.findIndex(c => c.el === e.target.closest('.mini')); if (i < 0) return zoom(1);
    const c = chapters[i], y = (e.clientY - c.y) / V.s; go(i, { at: Math.max(0, c.stops.findLast(s => s <= y + 1) ?? 0) });
  });
  addEventListener('focusin', e => { if (rise < 1 && !busy && page.some(p => p.contains(e.target))) { rise = 1; draw(); } });
  addEventListener('scroll', () => { if (!busy) light(); }, { passive: true });
  // An address can name any section, not only the first of a chapter.
  const holds = () => { const s = sections.find(s => '#' + s.id === location.hash); return s ? [chapters.findIndex(c => c.parts.includes(s)), s] : [-1]; };
  const down = s => Math.min(end(), Math.max(0, s.getBoundingClientRect().top + scrollY - V.y));
  addEventListener('hashchange', () => { const [i, s] = holds(); if (i < 0) return; const at = s === chapters[i].parts[0] ? 0 : null; if (i !== now) go(i, { at: at ?? 0 }); else scrollTo({ top: at ?? down(s) }); });

  // Everything has to be on the page to be measured and copied.
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  // On a phone only turning it counts: its bars come and go by any amount, untouched.
  const phone = matchMedia('(pointer: coarse)').matches;
  let w = innerWidth, h = innerHeight, timer;
  // The glass follows the address bar as it slides away; the page stays as it is.
  const fit = () => { if (!V) return; V.vh = innerHeight; V.h = document.querySelector('.bevel').offsetHeight; V.cy = V.y + V.h / 2; if (!busy) draw(); };
  addEventListener('resize', () => { if (innerWidth === w && (phone || Math.abs(innerHeight - h) < 120)) return fit(); clearTimeout(timer); timer = setTimeout(async () => {
    if (busy) return dispatchEvent(new Event('resize')); w = innerWidth; h = innerHeight; const part = scrollY / Math.max(1, end()); V = null; rise = 1; lower(0); settle(); show(null); await frame(); build(); show(now); scrollTo({ top: part * end(), behavior: 'instant' }); draw();
  }, 200); });

  // Every picture is fetched and unpacked before it's reached: the chapter being opened
  // before the lens comes down, then the others, one at a time, nearest first.
  const ready = i => Promise.all(chapters[i].parts.flatMap(s => [...s.querySelectorAll('img')]).map(n => { n.loading = 'eager'; return n.decode().catch(() => 0); }));
  const rest = async () => { for (const i of chapters.map((_, k) => k).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))) await ready(i); };

  const drawn = () => new Promise(done => { const by = performance.now() + 1800; (function look() { if ([...document.querySelectorAll('.art')].every(a => a.dataset.print || a.querySelector('canvas')?.width > 1) || performance.now() > by) done(); else setTimeout(look, 30); })(); });
  // Your place is noted each time the page comes to rest. A phone short of memory drops a
  // page and loads it again without a word, and it should come back as it was, not zoomed out.
  const note = () => history.replaceState({ y: scrollY }, ''); let noting; history.scrollRestoration = 'manual';
  addEventListener('pagehide', note); addEventListener('scroll', () => { clearTimeout(noting); noting = setTimeout(() => { if (!busy && rise === 1 && scrollY > end() + 1) keep(end()); note(); }, 300); }, { passive: true });
  const kind = performance.getEntriesByType('navigation')[0]?.type, [asked, part] = holds(), kept = kind === 'back_forward' || kind === 'reload' ? history.state?.y : undefined; now = Math.max(0, asked);
  // The bar is complete from the start, and comes from another page as it was left there.
  const came = root.classList.contains('came'); mark(now); pager.set(came, now, titles); body.append(pager.nav);
  Promise.race([Promise.all([document.fonts.ready, drawn(), heroReady, ready(now)]), new Promise(r => setTimeout(r, 2200))]).then(async () => {
    body.append(around, trail); // the trail stays on the page, empty: putting it in and out is slow
    scrollTo({ top: 0, behavior: 'instant' }); build(); body.classList.add('sheeted', 'chaptered'); root.classList.add('chapters'); show(now);
    scrollTo({ top: Math.min(kept ?? (part && part !== chapters[now].parts[0] ? down(part) : 0), end()), behavior: 'instant' });
    // Arriving at the top: show the small sheet, then let the lens rise.
    const fresh = (came || asked < 0) && kept === undefined && !still.matches;
    if (fresh) { rise = 0; draw(); pager.set(came, now, titles); root.classList.remove('wait'); window.calm(came ? 340 : 600).then(() => { if (rise === 0 && !busy) zoom(1); }); } else { draw(); told(); root.classList.remove('wait'); }
    rest();
  });
})();
