// A row of names that picks what a figure shows: another picture or
// another journey.
document.querySelectorAll('.tabs').forEach(tabs => {
  const figure = tabs.closest('.side') || tabs.parentNode, buttons = [...tabs.children], panes = [...figure.querySelectorAll('.pane')];
  buttons.forEach((b, i) => { b.type = 'button'; b.setAttribute('aria-pressed', !i); b.addEventListener('click', () => {
    buttons.forEach(o => o.setAttribute('aria-pressed', o === b));
    panes.forEach(p => p.classList.toggle('on', +(p.dataset.pane ?? panes.indexOf(p)) === i));
  }); });
});
// Four screens and what each one shows. On a computer the list stands beside one large
// screen and picks which; on a phone they follow one another.
document.querySelectorAll('.screens:not(.three)').forEach(set => {
  const all = [...set.children], wide = matchMedia('(min-width: 900px)'); set.classList.add('chooser');
  const pick = li => all.forEach(o => { const on = o === li; o.classList.toggle('on', on); o.querySelector('button').setAttribute('aria-pressed', on); });
  all.forEach(li => {
    const h = li.querySelector('h3'), b = document.createElement('button'), under = document.createElement('span'); b.type = 'button'; b.append(...h.childNodes); h.append(b);
    under.className = 'under'; under.setAttribute('aria-hidden', 'true'); under.append(li.querySelector('.fig').cloneNode(true), ' ' + b.textContent); li.append(under);
    li.addEventListener('click', () => { if (wide.matches) pick(li); });
  });
  const fit = () => all.forEach(li => { li.querySelector('h3 button').disabled = !wide.matches; });
  wide.addEventListener('change', fit); fit(); pick(all[0]);
});
