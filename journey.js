// The resume is a journey. A line draws itself down the page, and its tip is always at
// the same height in the glass. Each role rises to meet it, holds there, then moves on.
(() => {
  const page = document.querySelector('.body'), clamp = x => Math.min(1, Math.max(0, x)), ease = x => 1 - (1 - x) ** 3;
  // The small copies of the page, and the printed one, use the plain layout.
  window.flat = part => {
    part.querySelectorAll('.stay').forEach(e => e.replaceWith(...e.childNodes)); part.querySelectorAll('.where').forEach(e => e.remove());
    for (const e of [part, ...part.querySelectorAll('.step')]) { e.classList.remove('step', 'on', 'been'); e.removeAttribute('style'); }
    return part;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rail = document.createElement('i'), line = document.createElement('b'); rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true'); rail.append(line);
  let steps = [], focus = 0, lens = 0, top = 0, tall = 0;
  function wrap() {
    page.parentElement.classList.add('journey'); steps = [];
    for (const section of page.querySelectorAll(':scope > section')) {
      const roles = [...section.querySelectorAll('.roles > li')];
      for (const el of roles.length ? roles : [section]) {
        const stay = document.createElement('div'); stay.className = 'stay'; stay.append(...el.childNodes); el.append(stay); el.classList.add('step');
        if (roles.length) { const where = document.createElement('span'); where.className = 'where'; where.setAttribute('aria-hidden', 'true'); where.textContent = section.querySelector('h2').textContent; stay.prepend(where); }
        steps.push({ el, stay, section, first: el === (roles[0] || section) });
      }
    }
    page.append(rail);
  }
  function unwrap() { page.parentElement.classList.remove('journey'); rail.remove(); page.querySelectorAll(':scope > section').forEach(flat); }
  // One rhythm for all of them. Each arrives with its title at the same height, the tip
  // of the line. A long one keeps going until its end is in view. Then it holds, and the
  // same empty stretch follows before the next. The stretch is padding: Safari drops a
  // margin at the end of a list, and the words used to run into each other there.
  // A computer is wide and short, so the next role is already in sight below.
  let TIP = .3, HOLD = .3, GAP = .62;
  function measure() {
    const pane = document.querySelector('.bevel'), glass = { top: parseFloat(getComputedStyle(pane).top), height: pane.offsetHeight }, foot = glass.top + glass.height; lens = glass.height; TIP = lens < 340 ? .2 : .3; focus = glass.top + lens * TIP;
    [HOLD, GAP] = innerWidth < 900 ? [.3, .62] : [.2, .3];
    for (const s of steps) s.el.style.height = s.el.style.paddingBottom = '';
    for (const s of steps) { const t = s.stay.querySelector('.where, h2'); s.h = s.stay.offsetHeight; s.mark = t.offsetTop + parseFloat(getComputedStyle(t).lineHeight) / 2; }
    steps.forEach((s, i) => {
      const gap = i < steps.length - 1 ? lens * GAP : 0; s.at = Math.min(focus - s.mark, foot - 44 - s.h);
      s.stay.style.top = s.at + 'px'; s.stay.style.setProperty('--mark', s.mark + 'px'); s.el.style.paddingBottom = gap + 'px'; s.el.style.height = s.h + lens * HOLD + gap + 'px';
      if (s.first) s.section.style.scrollMarginTop = (s.h < lens - 88 ? s.at : focus - s.mark) - 12 + 'px';
    });
    // The last one holds until the page ends.
    const last = steps[steps.length - 1], end = document.querySelector('body > footer'); end.style.marginTop = Math.max(72, innerHeight - last.at - last.h - end.offsetHeight) + 'px';
    top = page.offsetTop; for (let e = page.offsetParent; e; e = e.offsetParent) top += e.offsetTop;
    tall = page.offsetHeight - last.h + last.mark; rail.style.height = tall + 'px'; move();
  }
  function move() {
    line.style.transform = `scaleY(${clamp((scrollY + focus - top) / tall)})`;
    for (const s of steps) {
      const box = s.stay.getBoundingClientRect(); if (box.bottom < -200 || box.top > innerHeight + 200) { s.el.classList.remove('on'); s.el.classList.toggle('been', box.bottom < 0); continue; }
      // It comes out of the line on the way in, and only dims on the way out.
      const off = box.top + s.mark - focus, gone = s.at - box.top, near = clamp(1 - Math.max(off, gone, 0) / (lens * .42)), come = off > 0 ? ease(near) : 1;
      s.stay.style.setProperty('--near', (.12 + .88 * ease(near)).toFixed(3)); s.stay.style.setProperty('--come', come.toFixed(3));
      s.el.classList.toggle('on', off < 14 && gone < 14); s.el.classList.toggle('been', off < 14);
    }
  }
  wrap(); document.fonts.ready.then(measure); addEventListener('load', measure); measure();
  // On a phone only turning it counts: its bars come and go by any amount, untouched.
  const touch = matchMedia('(pointer: coarse)').matches;
  let timer, w = innerWidth, h = innerHeight; addEventListener('scroll', move, { passive: true });
  addEventListener('resize', () => { if (innerWidth === w && (touch || Math.abs(innerHeight - h) < 120)) return; clearTimeout(timer); timer = setTimeout(() => { w = innerWidth; h = innerHeight; measure(); scrollTo({ top: on ? Math.max(0, scrollY + steps[on].el.getBoundingClientRect().top - steps[on].at) : 0, behavior: 'instant' }); clearTimeout(rest); move(); }, 120); });
  // Which one you're reading, so turning a phone keeps your place.
  let on = 0, rest; const mine = () => { if (innerWidth === w) on = Math.max(0, steps.findLastIndex(s => s.el.getBoundingClientRect().top < focus)); };
  addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(mine, 90); }, { passive: true });
  addEventListener('beforeprint', unwrap); addEventListener('afterprint', () => { wrap(); measure(); });
})();
