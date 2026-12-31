// The Manage Algorithm sliders. Newness and Variety each resize a circle, and
// Proximity the white line. Sizes are measured from the original screens.
(() => {
  const dial = document.querySelector('.dial'), inputs = [...dial.querySelectorAll('input')], who = [...dial.querySelectorAll('button')];
  const draw = () => {
    inputs.forEach(i => {
      i.style.setProperty('--at', i.value);
      i.parentNode.querySelector('output').value = i.value + '%';
    });
    // Near 100% a circle grows past the outer limit, and the two draw together.
    const [n, v, p] = 'nvp'.split('').map(k => +inputs.find(i => i.dataset.k === k).value);
    const flood = x => (x / 100) ** 22, h = Math.min(96 + 3.2 * p, 153 + 1.61 * p);
    const set = { nw: 100 + 2 * n + 260 * flood(n), vw: 100 + 2.1 * v + 250 * flood(v), h, half: .375 * h * (1 - .22 * (flood(n) + flood(v))) };
    for (const k in set) dial.style.setProperty('--' + k, set[k].toFixed(1));
    const now = inputs.map(i => i.value).join();
    who.forEach(b => b.setAttribute('aria-pressed', b.dataset.set === now));
  };
  inputs.forEach(i => i.addEventListener('input', draw));
  who.forEach(b => b.addEventListener('click', () => {
    b.dataset.set.split(',').forEach((v, k) => { inputs[k].value = v; });
    draw();
  }));
  draw();
})();
