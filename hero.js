// The top of an inner page is its card from the landing page, filling the glass.
// The words stay in the page for reading aloud, copying and printing.
(() => {
  const hero = document.querySelector('.hero'), canvas = hero.querySelector('canvas'), say = s => hero.querySelector(s)?.textContent || '';
  let img = null, size = '';
  window.drawHero = (to, W, H, scale) => {
    to.width = W; to.height = H;
    const pad = parseFloat(getComputedStyle(hero.querySelector('h1')).left);
    // Drawn off the page, as on the landing page, so the lettering measures the same.
    const card = new OffscreenCanvas(W, H);
    drawCard(card.getContext('2d'), hero, img, { name: say('h1'), about: say('.lede'), notes: [...hero.querySelectorAll('.note')].map(e => e.textContent) }, W, H, { tall: innerWidth < 700 && H > W * .7, scale, pad, spare: parseFloat(getComputedStyle(hero).outlineOffset) || 0 });
    to.getContext('2d').drawImage(card, 0, 0);
  };
  function draw() {
    const w = hero.offsetWidth, h = hero.offsetHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!w || size === `${w}x${h}`) return; size = `${w}x${h}`;
    drawHero(canvas, Math.round(w * dpr), Math.round(h * dpr), dpr);
  }
  const picture = hero.dataset.src && new Promise(done => { const i = new Image(); i.onload = () => { img = i; done(); }; i.onerror = done; i.src = hero.dataset.src; });
  window.heroReady = Promise.all([picture, document.fonts.load('500 40px ' + getComputedStyle(document.documentElement).getPropertyValue('--face'), 'Aa')]).catch(() => {}).then(() => { draw(); let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }).observe(hero); });
})();
