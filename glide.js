// Moving to another page is one movement of the lens. It lifts off, the light goes
// down on what it was over, and the next page comes up in its place for the lens
// to settle on. Each page says how its own lens lifts (window.lift) and how it comes
// back (window.lower); this only joins one page to the next.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
  const file = p => p.split('/').pop().replace(/\.html$/, '') || 'index', ORDER = ['index', 'toby', 'ohme', 'spotify', 'sage', 'gallery', 'resume'], here = file(location.pathname);
  // The pages lie side by side in the menu's order, so the lens goes on to the right and back to the left.
  const way = (a, b) => root.style.setProperty('--way', ORDER.indexOf(b) < ORDER.indexOf(a) ? -1 : 1);
  if (root.classList.contains('came')) {
    if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') way(file(new URL(document.referrer).pathname), here); else root.style.setProperty('--way', -1);
    const lit = () => requestAnimationFrame(() => requestAnimationFrame(() => { root.classList.add('lit'); setTimeout(() => root.classList.remove('came', 'lit'), 1000); }));
    if (!root.classList.contains('wait')) lit(); else new MutationObserver((_, o) => { if (!root.classList.contains('wait')) { o.disconnect(); lit(); } }).observe(root, { attributeFilter: ['class'] });
  }
  let leaving = false;
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const to = new URL(a.href, location.href); if (to.origin !== location.origin || !ORDER.includes(file(to.pathname)) || file(to.pathname) === here || !window.lift || still.matches) return;
    e.preventDefault(); if (leaving) return; leaving = true;
    fetch(to.pathname).catch(() => 0); // on its way while the lens lifts
    way(here, file(to.pathname)); const menu = document.querySelector('.menu'); if (menu) menu.open = false;
    root.classList.remove('came', 'lit'); root.classList.add('leaving');
    let gone = false; const go = () => { if (!gone) { gone = true; location.href = to.href; } };
    window.lift().then(go); setTimeout(go, 1100);
  });
  // Coming back to a page the browser kept: put the lens down where it was.
  addEventListener('pageshow', e => { if (!e.persisted || !leaving) return; leaving = false; root.classList.remove('leaving'); window.lower?.(); });
})();
