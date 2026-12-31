// Drag anywhere on the picture, or use the arrow keys, to move the divider.
document.querySelectorAll('.stage').forEach(stage => {
  const input = stage.querySelector('input');
  const grip = document.createElement('div'); grip.className = 'grip'; grip.setAttribute('aria-hidden', 'true'); grip.append(stage.querySelector('.divider svg').cloneNode(true)); stage.after(grip);
  const done = () => (stage.closest('.panes')?.querySelectorAll('.stage') ?? [stage]).forEach(s => s.classList.add('used'));
  function set(value) {
    const v = Math.min(100, Math.max(0, value));
    input.value = v;
    input.setAttribute('aria-valuetext', `${Math.round(v)}% old, ${Math.round(100 - v)}% new`);
    for (const e of [stage, grip]) e.style.setProperty('--at', v + '%');
  }
  function follow(e) {
    const r = stage.getBoundingClientRect(); done(); // the hint has done its job
    set((e.clientX - r.left) / r.width * 100);
  }
  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    stage.setPointerCapture(e.pointerId);
    // A finger may be about to scroll the page, so wait for it to move sideways.
    if (e.pointerType !== 'touch') follow(e);
  });
  stage.addEventListener('pointermove', e => { if (stage.hasPointerCapture(e.pointerId)) follow(e); });
  stage.addEventListener('click', e => { if (innerWidth >= 900) follow(e); }); // on phones a tap opens it up close (inspect.js)
  // Under the picture, on phones.
  grip.addEventListener('pointerdown', e => { if (!e.button) { grip.setPointerCapture(e.pointerId); follow(e); } });
  grip.addEventListener('pointermove', e => { if (grip.hasPointerCapture(e.pointerId)) follow(e); });
  input.addEventListener('input', () => { done(); set(+input.value); });
  set(+input.value);
});
