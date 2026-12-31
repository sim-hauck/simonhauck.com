// Lines up the ink of large type with the left edge of the text below it.
// Every letter carries a different amount of space on its left, so measure it.
(() => {
  const face = '500 100px ' + getComputedStyle(document.documentElement).getPropertyValue('--face');
  document.fonts.load(face).then(() => {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = face;
  document.querySelectorAll('.case:not(.resume) .body h2, .big, .said p, .turn p').forEach(el => {
    const space = -ctx.measureText(el.matches('.said p') ? '“' : el.textContent.trim()[0]).actualBoundingBoxLeft / 100;
    el.style.marginLeft = `calc(1px - ${space.toFixed(3)}em)`;
  });
});
})();
