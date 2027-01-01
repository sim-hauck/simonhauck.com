// Where you are, in the bar above the glass: one notch for each stop, and the
// name of the current one. The notches never move or change size. Point at one
// and the name changes in its place. Pressing either drops down the whole list, where it was pressed. The landing page and the case studies share it.
window.notches = (nav, names, go) => {
  const list = nav.querySelector('ul'), links = [...list.children].map(li => li.firstElementChild);
  list.querySelector('.cursor')?.remove(); list.id = 'stops'; links.splice(names.length);
  // On a phone the list is the site's one menu (.menu nav, .legend ul in style.css). Each row
  // takes the colour of the card it goes to, or else of the project or page it's in.
  const cards = [...document.querySelectorAll('[data-ground]')], named = n => cards.find(c => c.querySelector('b')?.textContent === n);
  links.forEach((a, i) => {
    const s = document.createElement('span'), card = named(names[i]) ?? named(nav.getAttribute('aria-label')) ?? (cards.length === names.length ? cards[i] : document.querySelector('.hero[data-ground]'));
    s.textContent = names[i]; a.replaceChildren(s); if (card) a.style.setProperty('--c', card.dataset.ground);
  });
  const now = document.createElement('button'), name = document.createElement('span'), ticks = document.createElement('span');
  now.type = 'button'; now.className = 'now'; now.setAttribute('aria-controls', 'stops'); now.setAttribute('aria-expanded', 'false');
  ticks.className = 'ticks'; ticks.append(...names.map(() => document.createElement('i'))); now.append(name, ticks); nav.prepend(now);
  let at = -1, over = -1;
  const say = () => { name.textContent = names[over < 0 ? at : over] ?? ''; };
  const open = on => { if (on === nav.classList.contains('open')) return; nav.classList.toggle('open', on); list.style.removeProperty('left'); now.setAttribute('aria-expanded', on); };
  // The list opens under the spot that was pressed, or under the notches from a keyboard,
  // and always stays on the screen.
  now.addEventListener('click', e => {
    open(!nav.classList.contains('open')); if (!nav.classList.contains('open')) return;
    const box = list.getBoundingClientRect(), x = e.detail ? e.clientX - 28 : ticks.getBoundingClientRect().left;
    list.style.setProperty('left', list.offsetLeft + Math.max(8, Math.min(x, document.documentElement.clientWidth - list.offsetWidth - 8)) - box.left + 'px', 'important');
  });
  links.forEach((a, i) => {
    for (const e of ['pointerenter', 'focus']) a.addEventListener(e, () => { over = i; say(); });
    for (const e of ['pointerleave', 'blur']) a.addEventListener(e, () => { over = -1; say(); });
    a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(false); go(i); });
  });
  addEventListener('pointerdown', e => { if (!nav.contains(e.target)) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { e.stopImmediatePropagation(); open(false); now.focus(); } }, true);
  addEventListener('scroll', () => open(false), { passive: true });
  return i => {
    if (i === at) return; at = i; say();
    links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    [...ticks.children].forEach((t, k) => t.classList.toggle('on', k === i));
  };
};
// The zoom button in the top bar, beside the notches, the same on every page. Zoomed out,
// the middle one goes back in, to wherever you were. all names what zooming out
// shows; beyond is where on leads after the last stop, if anywhere.
window.tools = (label, { step, zoom, all, beyond }) => {
  const nav = document.createElement('nav'), OUT = 'M16.2 16.2 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M7.3 10.5h6.4'; let state = '';
  nav.className = 'pager'; nav.setAttribute('aria-label', label);
  const [back, lens, on] = [['M15.5 4 7.5 12l8 8', () => step(-1)], [OUT, zoom], ['M8.5 4l8 8-8 8', () => step(1)]].map(([d, act]) => {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; b.onclick = act; nav.append(b); return b;
  });
  const word = document.createElement('span'); lens.append(word);
  const set = (up, i, names, here = names[i]) => {
    if (document.documentElement.classList.contains('leaving')) return; // the bar holds still from one page to the next
    const now = `${up} ${i} ${here}`; if (now === state) return; state = now;
    nav.classList.toggle('out', !up); document.querySelector('.top').classList.toggle('deep', up); back.disabled = !i; on.disabled = !beyond && i === names.length - 1;
    back.setAttribute('aria-label', i ? 'Back to ' + names[i - 1] : 'Back'); on.setAttribute('aria-label', on.disabled ? 'Next' : i === names.length - 1 ? 'Next project, ' + beyond : 'Next, ' + names[i + 1]);
    lens.setAttribute('aria-label', up ? all + ', zoom out' : 'Zoom in to ' + here); word.textContent = up ? all : 'Zoom in'; lens.title = up ? all : 'Zoom in'; lens.querySelector('path').setAttribute('d', up ? OUT : OUT + 'M10.5 7.3v6.4');
  };
  return { nav, set };
};
// Hold the top of the lens and pull it down: it comes away under your finger, and the
// page zooms out with it. Let go early and it settles back. It only starts from the
// lens's top edge, so it never gets in the way of scrolling or swiping.
window.pull = ({ top, start, move, end }) => {
  let at = null, held = false, d = 0, pace = 0, last = 0;
  const away = out => { held = false; at = null; end(out); };
  addEventListener('touchstart', e => {
    if (held) return away(false);
    const t = e.touches[0], y = e.touches.length > 1 || document.querySelector('.menu[open], .legend.open, .inspect[open]') || e.target.closest('input, .grip') ? -1 : top();
    at = y > 0 && t.clientY > y - 26 && t.clientY < y + 44 ? { x: t.clientX, y: t.clientY } : null;
    if (at) e.target.style.webkitUserSelect = 'none'; // holding still a moment would pick up the text instead
  }, { passive: true, capture: true });
  addEventListener('touchmove', e => {
    if (!at) return; const t = e.touches[0];
    if (!held) {
      const x = Math.abs(t.clientX - at.x), y = t.clientY - at.y; if (x < 4 && Math.abs(y) < 4) return;
      if (y <= x || !e.cancelable) { at = null; return; }
      const from = at; dispatchEvent(new Event('touchcancel')); at = from; held = true; at.y = t.clientY; d = pace = 0; last = performance.now(); start();
    }
    e.preventDefault(); e.stopImmediatePropagation();
    const now = performance.now(), to = Math.max(0, t.clientY - at.y); pace += ((to - d) / Math.max(1, now - last) - pace) * .5; d = to; last = now; move(d);
  }, { passive: false, capture: true });
  addEventListener('touchend', e => {
    if (!held) { at = null; return; } e.preventDefault(); e.stopImmediatePropagation();
    away(d > innerHeight * .14 || d > 28 && pace > .45 && performance.now() - last < 80);
  }, { passive: false, capture: true });
  addEventListener('touchcancel', () => { if (held) away(false); at = null; }, true);
};
