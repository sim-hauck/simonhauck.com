// The site menu opens without this. It only adds the ways people expect to close it.
(() => {
  const menu = document.querySelector('.menu'), button = menu.querySelector('summary');
  addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; button.focus(); } });
  menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  addEventListener('pageshow', e => { if (e.persisted) menu.open = false; });
  menu.addEventListener('toggle', () => menu.closest('.top').classList.toggle('open', menu.open));
  // On the homepage the bar is clear over the blue, and solid after it.
  const me = document.querySelector('.me'), top = document.querySelector('.top');
  if (me) new IntersectionObserver(([e]) => top.classList.toggle('past', !e.isIntersecting), { rootMargin: `-${top.offsetHeight}px 0px 0px` }).observe(me);
})();
