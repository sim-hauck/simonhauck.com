// The end of a case study is the next one's card, the same as on the landing page.
(() => {
  const link = document.querySelector('.next'), canvas = link.querySelector('canvas'), foot = link.closest('footer'); let img = null, size = '';
  function draw() {
    const w = link.clientWidth, h = link.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2); if (!w || size === `${w}x${h}`) return; size = `${w}x${h}`;
    const edge = foot.getBoundingClientRect().left + parseFloat(getComputedStyle(foot).paddingLeft) - link.getBoundingClientRect().left, card = new OffscreenCanvas(Math.round(w * dpr), Math.round(h * dpr));
    link.style.setProperty('--in-card', edge + 'px'); canvas.width = card.width; canvas.height = card.height;
    drawCard(card.getContext('2d'), link, img, { name: link.querySelector('b').textContent, about: link.querySelector('span').textContent }, card.width, card.height, { tall: document.documentElement.clientWidth < 700 && h > w * .7, scale: dpr, pad: edge, button: 52 });
    canvas.getContext('2d').drawImage(card, 0, 0);
  }
  const picture = link.dataset.src && new Promise(done => { const i = new Image(); i.onload = () => { img = i; done(); }; i.onerror = done; i.src = link.dataset.src; });
  Promise.all([picture, document.fonts.ready]).then(() => { draw(); new ResizeObserver(draw).observe(link); });
})();
