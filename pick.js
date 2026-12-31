// A row of names that picks what a figure shows: another picture or
// another journey.
document.querySelectorAll('.tabs').forEach(tabs => {
  const figure = tabs.closest('.side') || tabs.parentNode, buttons = [...tabs.children], panes = [...figure.querySelectorAll('.pane')];
  buttons.forEach((b, i) => { b.type = 'button'; b.setAttribute('aria-pressed', !i); b.addEventListener('click', () => {
    buttons.forEach(o => o.setAttribute('aria-pressed', o === b));
    panes.forEach(p => p.classList.toggle('on', +(p.dataset.pane ?? panes.indexOf(p)) === i));
  }); });
});
