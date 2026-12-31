// One person pointing from the old design to the new one. The card holds still in
// the lens while you scroll: the old screen starts large and shrinks towards the
// top, and the new one grows up from the bottom to take its place. Only moves and
// scales, so nothing is laid out again on the way.
(() => {
  const block = document.querySelector('.handover'); if (!block) return;
  const act = block.firstElementChild, [was, is] = act.children, rows = [was, is].map(s => s.firstElementChild), clamp = x => Math.min(1, Math.max(0, x)), LARGE = .72;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 900px)');
  let H = 0, run = 1, top = 0, high = [1, 1];
  function measure() { H = act.clientHeight; run = Math.max(1, block.offsetHeight - act.offsetHeight); top = parseFloat(getComputedStyle(act).top) || 0; high = rows.map(r => r.offsetHeight || 1); draw(); }
  function draw() {
    if (!H) return;
    // A rest at either end, so each screen can be looked at.
    const t = clamp(((top - block.getBoundingClientRect().top) / run - .12) / .76), p = calm.matches ? .5 : t * t * (3 - 2 * t);
    const old = H * (LARGE + (1 - 2 * LARGE) * p);
    is.style.transform = `translateY(${old.toFixed(1)}px)`;
    // Each half of the quote stays whole and centred in the room its side has.
    [old, H - old].forEach((h, i) => {
      const k = Math.min(1, (h - Math.min(h * .24, 96)) / high[i]), y = `translateY(${((h - high[i]) / 2).toFixed(1)}px)`, [says, shows] = rows[i].children;
      if (!wide.matches) { rows[i].style.transform = `${y} scale(${k.toFixed(4)})`; says.style.transform = shows.style.transform = ''; return; }
      // On a computer the words keep to the left edge and the screen to the right, so the
      // columns hold while the screens change size.
      rows[i].style.transform = y; says.style.transform = `scale(${Math.max(0, Math.min(1, k + .3, (h - 48) / says.offsetHeight)).toFixed(4)})`; shows.style.transform = `scale(${k.toFixed(4)})`;
    });
  }
  let asked = false; addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; draw(); }); } }, { passive: true });
  const watch = new ResizeObserver(measure); [act, ...rows].forEach(e => watch.observe(e)); [calm, wide].forEach(m => m.addEventListener('change', measure)); measure();
})();
