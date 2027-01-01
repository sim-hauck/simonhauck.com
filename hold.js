// On an iPhone the page scrolls inside a frame exactly the size of the screen, instead
// of the whole window scrolling. The phone shows a window's page behind its clock and
// address bar, where the lens can't cover it; a frame is cut off there by the phone
// itself, with nothing for a script to keep up with. It also keeps the address bar
// still, so the lens never changes size under a reader. Everything else asks the window
// where it is, as on any other device, so the window answers for the frame.
(() => {
  if (!CSS.supports('-webkit-touch-callout', 'none')) return;
  const root = document.documentElement, body = document.body, own = ['scrollY', 'pageYOffset', 'scrollTo'].map(k => [k, Object.getOwnPropertyDescriptor(window, k)]);
  const top = { configurable: true, get: () => body.scrollTop };
  root.classList.add('held');
  Object.defineProperties(window, { scrollY: top, pageYOffset: top, scrollTo: { configurable: true, writable: true, value: (...to) => body.scrollTo(...to) } });
  Object.defineProperty(root, 'scrollHeight', { configurable: true, get: () => body.scrollHeight });
  const pass = e => { if (e.target === body) dispatchEvent(new Event('scroll')); };
  body.addEventListener('scroll', pass, { passive: true });

  // Should a phone ever refuse to scroll the frame, two swipes that go nowhere put the
  // ordinary page back, at the same place.
  let from = null, stuck = 0;
  const swipe = e => { const t = e.touches[0]; from = e.touches.length > 1 || body.classList.contains('away') || e.target.closest('input, .stage, .grip, .top, .legend, dialog') ? null : { x: t.clientX, y: t.clientY, at: body.scrollTop, dy: 0 }; };
  const moved = e => { if (!from) return; from.ours ||= from.last?.defaultPrevented; from.last = e; const t = e.touches[0]; from.dy = from.y - t.clientY; if (Math.abs(t.clientX - from.x) > Math.abs(from.dy)) from.dy = 0; };
  const over = () => {
    const f = from; from = null; if (!f || Math.abs(f.dy) < 60 || f.ours || f.last.defaultPrevented) return; // the page itself took that swipe
    if (body.scrollTop !== f.at) { stuck = 0; return; }
    const room = f.dy > 0 ? body.scrollHeight - body.clientHeight - f.at : f.at; if (room < 60 || ++stuck < 2) return;
    for (const [k, was] of own) { delete window[k]; if (was) Object.defineProperty(window, k, was); }
    delete root.scrollHeight; body.removeEventListener('scroll', pass); for (const [k, f] of [['touchstart', swipe], ['touchmove', moved], ['touchend', over]]) removeEventListener(k, f);
    root.classList.remove('held'); scrollTo({ top: f.at, behavior: 'instant' });
  };
  addEventListener('touchstart', swipe, { passive: true }); addEventListener('touchmove', moved, { passive: true }); addEventListener('touchend', over, { passive: true });
})();
