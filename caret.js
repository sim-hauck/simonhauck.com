// Moves the block cursor to the end of the link being pointed at or focused.
(() => {
  const caret = document.getElementById('caret');
  const links = [...document.querySelectorAll('body > footer a')];
  let settled = false, current = null;

  function place() {
    if (!current) return caret.classList.remove('on');
    // Appear in place. Only glide when already showing beside another link.
    const glide = caret.classList.contains('on') && settled;
    const range = document.createRange();
    range.selectNodeContents(current);
    const r = range.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(current).fontSize);
    const x = r.right + scrollX + size * .12;
    const y = r.top + scrollY + r.height / 2 - size * .5;
    caret.classList.toggle('ready', glide);
    caret.style.transform = `translate(${x}px, ${y}px) scale(${size * .46}, ${size * .98})`;
    caret.classList.add('on');
  }
  function go(link) { current = link; place(); }

  links.forEach(a => {
    a.addEventListener('pointerenter', () => go(a));
    a.addEventListener('focus', () => go(a));
    a.addEventListener('pointerleave', () => go(null));
    a.addEventListener('blur', () => go(null));
  });
  addEventListener('resize', place);
  document.fonts.ready.then(() => {
    place();
    settled = true;
  });
})();
