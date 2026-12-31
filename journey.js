// The resume is a journey. A line draws itself down the page, and its tip is always in
// the middle of the glass. Each role rises to meet it, holds there, then moves on.
(() => {
  const page = document.querySelector('.body'), clamp = x => Math.min(1, Math.max(0, x)), ease = x => 1 - (1 - x) ** 3;
  // The small copies of the page, and the printed one, use the plain layout.
  window.flat = part => {
    part.querySelectorAll('.stay').forEach(e => e.replaceWith(...e.childNodes)); part.querySelectorAll('.where').forEach(e => e.remove());
    for (const e of [part, ...part.querySelectorAll('.step')]) { e.classList.remove('step', 'long', 'on', 'been'); e.removeAttribute('style'); }
    return part;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rail = document.createElement('i'), line = document.createElement('b'); rail.className = 'rail'; rail.setAttribute('aria-hidden', 'true'); rail.append(line);
  let steps = [], middle = 0, lens = 0, top = 0, tall = 0;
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
  function measure() {
    const glass = document.querySelector('.bevel').getBoundingClientRect(); lens = glass.height; middle = glass.top + lens / 2;
    for (const s of steps) { s.el.style.height = ''; s.el.classList.remove('long'); }
    for (const s of steps) s.h = s.stay.offsetHeight;
    steps.forEach((s, i) => {
      const long = s.h > lens - 72, at = middle - s.h / 2; s.long = long; s.el.classList.toggle('long', long);
      s.stay.style.top = long ? '' : at + 'px'; s.el.style.height = s.h + (long ? 0 : lens * .4) + 'px'; s.el.style.setProperty('margin-bottom', (i < steps.length - 1 ? lens * .5 : 0) + 'px', 'important');
      if (s.first) s.section.style.scrollMarginTop = (long ? glass.top + 40 : at - 12) + 'px';
    });
    // The last one holds until the page ends.
    const last = steps[steps.length - 1], foot = document.querySelector('body > footer'); foot.style.marginTop = Math.max(24, innerHeight - middle - last.h / 2 - foot.offsetHeight) + 'px';
    top = page.getBoundingClientRect().top + scrollY;
    tall = last.el.getBoundingClientRect().bottom + scrollY - top - last.h / 2; rail.style.height = tall + 'px'; move();
  }
  function move() {
    const up = scrollY - top; rail.style.clipPath = `inset(${Math.max(0, up + middle - lens / 2 + 2)}px -20px ${Math.max(0, tall - up - middle - lens / 2 + 2)}px)`;
    line.style.transform = `scaleY(${clamp((scrollY + middle - top) / tall)})`;
    for (const s of steps) {
      const box = s.stay.getBoundingClientRect(); if (box.bottom < -200 || box.top > innerHeight + 200) { s.el.classList.remove('on'); s.el.classList.toggle('been', box.bottom < 0); continue; }
      const off = s.long ? Math.max(0, box.top - middle) - Math.max(0, middle - box.bottom) : box.top + s.h / 2 - middle;
      // It comes out of the line on the way in, and only dims on the way out.
      const near = clamp(1 - Math.abs(off) / (lens * .42)), come = off > 0 ? ease(near) : 1;
      s.stay.style.setProperty('--near', (.12 + .88 * ease(near)).toFixed(3)); s.stay.style.setProperty('--come', come.toFixed(3));
      s.el.classList.toggle('on', Math.abs(off) < 14); s.el.classList.toggle('been', off < 14);
    }
  }
  wrap(); document.fonts.ready.then(measure); measure();
  let timer, w = innerWidth, h = innerHeight; addEventListener('scroll', move, { passive: true });
  addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; clearTimeout(timer); timer = setTimeout(() => { w = innerWidth; h = innerHeight; measure(); }, 120); });
  addEventListener('beforeprint', unwrap); addEventListener('afterprint', () => { wrap(); measure(); });
})();
