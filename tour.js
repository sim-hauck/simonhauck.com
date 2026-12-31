(() => {
  // Anything that scrolls sideways gets a bar that shows how far it goes.
  document.querySelectorAll('.three, .path').forEach(el => {
    const wrap = document.createElement('div'), bar = document.createElement('div'), thumb = document.createElement('i');
    wrap.className = 'slide'; bar.className = 'slidebar'; bar.setAttribute('aria-hidden', 'true');
    el.before(wrap); bar.append(thumb); wrap.append(el, bar);
    const draw = () => {
      const share = el.clientWidth / el.scrollWidth;
      wrap.classList.toggle('more', share < .99);
      thumb.style.width = share * 100 + '%';
      thumb.style.left = el.scrollLeft / el.scrollWidth * 100 + '%';
    };
    el.addEventListener('scroll', draw, { passive: true });
    new ResizeObserver(draw).observe(el);
    addEventListener('load', draw);
  });
})();
