// The lens, laid over a real page. The middle is flat and clear, so everything
// under it stays sharp and clickable. A band round the edge bends and splits into
// colour, like the lip of real glass, a little more while the page moves.
// Light sits on the rim and drifts round as the lens moves. Safari and Firefox
// can't bend a live page, so there the bevel is frosted instead.
(() => {
  const bends = /Chrome\//.test(navigator.userAgent), pane = document.createElement('div');
  // The light: one soft spot fixed at the centre of the lens, which cards move through.
  const film = document.createElement('div'); film.className = 'film'; film.setAttribute('aria-hidden', 'true');
  pane.className = 'bevel'; pane.setAttribute('aria-hidden', 'true'); 
  // The side the lens is leaving dims while it travels.
  const dusk = document.createElement('div'); dusk.className = 'dusk'; dusk.setAttribute('aria-hidden', 'true'); document.body.append(film, pane, dusk);
  // The turn in hue right at the rim is a pass of its own: inside the bend it cost as
  // much as everything else there together.
  const tint = document.createElement('div'); tint.className = 'tint'; tint.setAttribute('aria-hidden', 'true'); pane.after(tint);
  const holder = document.createElement('div'); holder.setAttribute('aria-hidden', 'true'); holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(holder);
  // The light: a thin line round the lip, a soft glow just inside it, and a faint
  // sheen across the face. Each is a still picture that only turns or slides.
  const shine = document.createElement('div'); shine.className = 'shine'; shine.setAttribute('aria-hidden', 'true');
  shine.innerHTML = '<div class="lip"><canvas></canvas></div><div class="glow"><canvas></canvas></div><div class="sheen"><i></i></div>'; document.body.append(shine);
  const [lip, glow] = shine.querySelectorAll('canvas'), sheen = shine.querySelector('.sheen i');
  // Painted once onto small canvases, so turning them never means repainting.
  for (const c of [lip, glow]) {
    c.width = c.height = 512; const k = c.getContext('2d'), g = k.createConicGradient(-Math.PI / 2, 256, 256);
    for (const [deg, color] of [[0, '255 255 255 / .9'], [24, '255 150 215 / .5'], [66, '140 150 255 / .16'], [120, '170 185 255 / .07'], [158, '110 210 255 / .4'], [182, '255 255 255 / .5'], [206, '190 130 255 / .36'], [250, '170 185 255 / .07'], [305, '150 170 255 / .13'], [336, '110 215 255 / .5'], [360, '255 255 255 / .9']]) g.addColorStop(deg / 360, `rgb(${color})`);
    k.fillStyle = g; k.fillRect(0, 0, 512, 512);
  }
  // Turn the light towards an angle. It always glides there, however abruptly
  // the page moved, so it never jumps or flickers.
  // glint: how fast the page is moving and which way, -1 to 1, eased.
  let glint = 0, turn = null, goal = 0, then = 0, gliding = false;
  function glide(now) {
    turn += (goal - turn) * (1 - Math.exp(-Math.min(Math.max(0, now - then), 50) / 420)); then = now;
    if (Math.abs(goal - turn) < .12) { turn = goal; gliding = false; } else requestAnimationFrame(glide);
    light();
  }
  const light = () => { lip.style.transform = glow.style.transform = `rotate(${turn - 48 + glint * 18}deg)`; sheen.style.transform = `translateX(${turn * .12}%)`;
    const on = Math.abs(glint); lip.parentNode.style.opacity = .6 + .2 * on; glow.parentNode.style.opacity = .04 + .05 * on; sheen.parentNode.style.opacity = .4; };
  window.sway = to => { goal = to; if (turn === null) { turn = to; light(); } else if (!gliding) { gliding = true; then = performance.now(); requestAnimationFrame(glide); } };
  // An iPhone shows the page behind its clock and its address bar, where nothing fixed is
  // drawn, so nothing can cover it there. The page itself is cut to the height of the
  // glass, top and bottom, wherever the glass is.
  if (CSS.supports('-webkit-touch-callout', 'none')) {
    const sill = document.createElement('div'); sill.className = 'sill'; document.body.append(sill);
    const cut = [...document.querySelectorAll('body > header, body > main > :not(nav), body > footer')];
    window.trim = () => {
      const g = pane.getBoundingClientRect(), head = g.top - 1, foot = Math.min(g.bottom + 2, innerHeight), all = [...cut, ...document.querySelectorAll('.trail > .shell')].filter(e => e.offsetHeight);
      const inset = all.map(e => { const r = e.getBoundingClientRect(), k = e.offsetHeight / r.height; return [Math.max(-200, (head - r.top) * k), Math.max(-200, (r.bottom - foot) * k)]; });
      all.forEach((e, i) => { const [t, b] = inset[i]; e.style.clipPath = t > -200 || b > -200 ? `inset(${t.toFixed(1)}px -200px ${b.toFixed(1)}px)` : ''; });
    };
    addEventListener('scroll', trim, { passive: true }); addEventListener('resize', trim); addEventListener('load', trim); addEventListener('beforeprint', () => cut.forEach(e => { e.style.clipPath = ''; })); trim();
  }
  // The glass always bends a little at its edge. While the page moves it bends
  // slightly more, then settles back.
  const REST = 1.05, MORE = .25, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let size = '', moves = [], full = 0, id = '', force = 0, at = scrollY, when = 0, busy = false;
  let pace = 0, steady = 0, since = 0, carried = 0; // the lens itself being carried somewhere, -1 to 1 (chapters.js)
  const set = () => { for (const m of moves) m.setAttribute('scale', (full * (REST + MORE * force)).toFixed(1)); lag(); };
  // heading: which way the lens is going, set by chapters.js
  // while it carries the lens; otherwise it's the scroll, up or down.
  let heading = null, side = '';
  function lag() {
    const on = Math.min(1, Math.abs(glint)); if (on < .02) { if (side) { side = ''; dusk.style.display = 'none'; } return; }
    const [x, y] = heading ?? [0, Math.sign(glint)], next = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'left' : 'right') : y > 0 ? 'top' : 'bottom';
    if (next !== side) { side = next; dusk.style.display = 'block'; dusk.style.background = `linear-gradient(to ${{ left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[side]}, rgb(0 0 0 / .4), rgb(0 0 0 / .17) 24%, rgb(0 0 0 / .05) 44%, transparent 60%)`; }
    dusk.style.opacity = on.toFixed(3);
  }
  function press(now) {
    // Scrolling never comes evenly, so the speed is averaged first, and then only
    // followed when it really changes. Otherwise the glass would shiver. A slow
    // scroll, for reading, doesn't stir it at all.
    const dt = Math.min(50, Math.max(1, now - when)), y = scrollY, raw = Math.min(4, Math.max(-4, (y - at) / dt)); when = now; at = y;
    pace += (raw - pace) * (1 - Math.exp(-dt / (Math.abs(raw) > Math.abs(pace) ? 110 : 260))); if (Math.abs(pace) < .004) pace = 0;
    const now1 = Math.min(1, Math.max(0, (Math.abs(pace) - .3) / 1.7)); if (now1 > steady) { if (now1 > steady + .1) steady = now1; since = now; } else if (now1 > steady - .12) since = now; else if (now - since > 240) steady = now1; // it holds through the gap between two notches of a wheel
    const to = carried ? Math.abs(carried) : steady, way = Math.sign(carried || pace || glint);
    const hold = to;
    if (air && bulge) force = .8 * swell; else force += (hold - force) * (1 - Math.exp(-dt / (hold > force ? 160 : 380)));
    // The light catches as the page moves, passes along the rim, and settles.
    glint += (to * way - glint) * (1 - Math.exp(-dt / (to > Math.abs(glint) ? 180 : heading ? 150 : 420)));
    busy = air || hold > 0 || pace || steady || force > .01 || Math.abs(glint) > .01; if (!busy) { force = glint = 0; heading = null; } else if (!carried && to > .02) heading = null;
    set(); if (turn !== null) light(); if (busy) requestAnimationFrame(press);
  }
  const wake = () => { if (!busy) { busy = true; when = performance.now() - 16; requestAnimationFrame(press); } };
  if (!calm) { addEventListener('scroll', wake, { passive: true }); window.stir = (to, way) => { carried = to; pace = steady = 0; heading = way ?? heading; at = scrollY; wake(); }; }
  // While the lens is carried from chapter to chapter, or lifted off, the colour
  // slips across all of it, not only the rim, and pulls back into focus as it lands
  // (the same as in lens.js). That takes a second filter, worn only for the move,
  // so scrolling and reading never pay for it.
  const wash = document.createElement('div'); wash.className = 'wash'; wash.setAttribute('aria-hidden', 'true'); document.body.append(wash);
  let clear = '', slipped = 0, speed = 0, want = 0, loose = 0, slipping = false, last = 0;
  // As the glass is put down or picked up it magnifies: the middle swells and
  // straight lines bow outwards. Never while scrolling, which makes a reader dizzy.
  let swell = 0, bulge = 1, air = false, worn = false;
  const tune = () => { holder.querySelectorAll('[data-by]').forEach(c => { const k = c.dataset.by * slipped; c.setAttribute('k3', k.toFixed(3)); c.setAttribute('k4', (-k / 2).toFixed(3)); }); holder.querySelectorAll('[data-swell]').forEach(c => { const k = c.dataset.swell * swell; c.setAttribute('k3', k.toFixed(4)); c.setAttribute('k4', (-k / 2).toFixed(4)); }); };
  // Where it slips next: drawn ahead of time, so it's ready when the lens sets off.
  function scatter() {
    if (!bends || calm || !id) return;
    const W = 96, H = Math.round(96 * pane.offsetHeight / pane.offsetWidth), a = Math.random() * 6.3, b = Math.random() * 6.3, sin = Math.sin, maps = [new ImageData(W, H), new ImageData(W, H)], tint = new ImageData(W, H);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) {
      const x = (i + .5) / W * 2 - 1, y = (j + .5) / H * 2 - 1, s = clamp((.5 + .5 * sin(x * 2.7 + y * 1.6 + b * 1.7 + a) - .15) / .75), far = clamp((Math.hypot(x, y) - .15) / .95), much = (.4 + .6 * s * s * (3 - 2 * s)) * (.12 + .88 * far * far * (3 - 2 * far)); // the middle barely changes
      const z = [sin(y * 2.3 + a + 1.4 * sin(x * 1.7 + b)) * .3 + x * .91, sin(x * 2.1 + b + 1.3 * sin(y * 1.9 - a)) * .3 + y * .91].map(v => clamp(v * much, -1, 1));
      maps.forEach((m, n) => { const way = n ? 1 : -1; m.data[k] = 127.5 + way * z[0] * 127.5; m.data[k + 1] = 127.5 + way * z[1] * 127.5; m.data[k + 2] = 128; m.data[k + 3] = 255; });
      const at = x * 2.4 + 1.3 * sin(y * 1.8 + a) + b; [0, 2.1, 4.2].forEach((o, n) => { tint.data[k + n] = 127.5 + 127.5 * sin(o + at); }); tint.data[k + 3] = 255;
    }
    holder.querySelectorAll('[data-slip]').forEach((f, n) => f.setAttribute('href', paint(maps[n])));
    wash.style.backgroundImage = `url(${paint(tint)})`;
  }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), paint = data => { const c = document.createElement('canvas'); c.width = data.width; c.height = data.height; c.getContext('2d').putImageData(data, 0, 0); return c.toDataURL(); };
  const wear = on => { worn = on; pane.style.backdropFilter = `url(#${on || 'bend'}${size})`; pane.style.mask = pane.style.webkitMask = on ? 'none' : clear; wash.style.display = on ? 'block' : ''; };
  // The next pattern is only drawn once the page is still, so it never catches a scroll.
  let later = 0; const quiet = () => { clearTimeout(later); later = setTimeout(() => { if (slipping) return; if (busy) quiet(); else scatter(); }, 350); };
  function drift(now) {
    const dt = clamp(now - last, 0, 50), to = want * loose, w = to > slipped ? .013 : .022, x = slipped - to, a = (speed + w * x) * dt, e = Math.exp(-w * dt); last = now;
    slipped = Math.max(0, to + (x + a) * e); speed = (speed - w * a) * e;
    // Going down, everything keeps step with the glass; lifting, it swells and fades.
    if (air) { swell = want * bulge; slipped = .75 * to; speed = 0; } else swell += ((want ? .6 * bulge : 0) - swell) * (1 - Math.exp(-dt / (want ? 200 : 90)));
    if (!to && slipped < .02 && swell < .003) { slipped = speed = swell = 0; slipping = false; tune(); wear(false); quiet(); return; }
    tune(); wash.style.opacity = Math.max(Math.min(slipped, 1.4), 1.4 * swell) * .06; requestAnimationFrame(drift);
  }
  window.slip = (on, round = 1) => { // round 0: only the colour moves, nothing swells
    bulge = round;
    if (!bends || calm || !id) return; if (on && !want) loose = .9 + Math.random() * .1; want = +on; air = !!on && on !== true; // a number is the way down
    if (air) wake();
    if (on && worn !== 'slip') go('slip');
  };
  const go = kind => { wear(kind); if (slipping) return; slipping = true; last = performance.now(); requestAnimationFrame(drift); };
  function grind() {
    const W = pane.offsetWidth, H = pane.offsetHeight, css = getComputedStyle(pane), rim = parseFloat(css.paddingTop), rad = parseFloat(css.borderTopLeftRadius);
    if (!W || size === `${W}x${H}`) return; size = `${W}x${H}`;
    const used = window.wear(W, H, rad, rim, Math.min(devicePixelRatio || 1, 2)); used.className = 'worn-glass'; shine.querySelector('.worn-glass')?.remove(); shine.append(used);
    const w = Math.ceil(W / 2), h = Math.ceil(H / 2), mask = new ImageData(w, h), soft = new ImageData(w, h), reach = Math.max(18, rim * 1.9);
    const box = (x, y) => { const a = Math.abs(x) - W / 2 + rad, b = Math.abs(y) - H / 2 + rad; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - rad; };
    // The same bend as the landing page's glass (see lens.js): the picture is
    // dragged out towards the edge, by the same amount all the way round. Red and
    // blue land a little to either side, each with half the green: a third pass
    // for green alone makes scrolling stutter. The bend
    // must keep easing in like this: any flatter at the edge and letters smear into bars.
    const warm = new ImageData(w, h), cool = new ImageData(w, h), scale = rim * 2.5, hue = new ImageData(w, h), round = new ImageData(w, h);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) {
      const x = (i + .5) / w * W - W / 2, y = (j + .5) / h * H - H / 2, d = box(x, y), t = 1 - Math.min(1, Math.max(0, -d / rim));
      let nx = 0, ny = 0; if (t) { nx = box(x + 1, y) - box(x - 1, y); ny = box(x, y + 1) - box(x, y - 1); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; }
      const D = .57 * t * t, split = .34 * t * t, dx = -nx * rim * D, dy = -ny * rim * D, cx = nx * rim * split, cy = ny * rim * split;
      const put = (m, a, b) => { m.data[k] = Math.round(127.5 + a / scale * 255); m.data[k + 1] = Math.round(127.5 + b / scale * 255); m.data[k + 2] = 128; m.data[k + 3] = 255; };
      put(warm, dx - cx, dy - cy); put(cool, dx + cx, dy + cy);
      const qx = 2 * x / W, qy = 2 * y / H, far = -(1 - qx * qx) * (1 - qy * qy); put(round, x / W * 2.4 * far * scale, y / W * 2.4 * far * scale);
      // Flat colour has nothing to split, so its hue turns right at the edge.
      const s = Math.min(1, Math.max(0, (t - .54) / .38)); hue.data[k + 3] = .7 * s * s * (3 - 2 * s) * (.62 + .38 * Math.sin(Math.atan2(y, x) * 2 - .9)) * 255;
      soft.data[k + 3] = Math.max(0, 1 + Math.min(0, d) / reach) ** 2.6 * 255;
      mask.data[k + 3] = (bends ? Math.min(1, Math.hypot(dx, dy) / 1.2) : .75 * Math.max(0, (t - .5) / .5) ** 1.6) * 255; // frosted: a fine line at the very edge that fades straight in
    }
    const url = paint;
    clear = `url(${url(mask)}) 0 0 / 100% 100% no-repeat`; pane.style.mask = pane.style.webkitMask = clear;
    const g = glow.parentNode; g.style.mask = g.style.webkitMask = `url(${url(soft)}) 0 0 / 100% 100% no-repeat`;
    if (!bends) return;
    // Warm pages turn through violet and cool ones through pink, as in lens.js.
    const [r, gr, bl] = [1, 3, 5].map(i => parseInt((document.querySelector('.hero')?.dataset.ground || '#ff0000').slice(i, i + 2), 16));
    const swap = r > Math.max(gr, bl) ? '0 1 0 0 0  0 0 1 0 0  1 0 0 0 0' : '0 0 1 0 0  1 0 0 0 0  0 1 0 0 0';
    id = size; full = scale;
    const whole = `x="0" y="0" width="${W}" height="${H}"`, flat = `${whole} preserveAspectRatio="none"`, where = url(hue);
    const filter = (name, slips) => `<filter id="${name}${size}" ${whole} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      ${[[url(warm), 'warm', '1 0 0 0 0  0 .5 0 0 0  0 0 0 0 0', .06], [url(cool), 'cool', '0 0 0 0 0  0 .5 0 0 0  0 0 1 0 0', .06]].map(([m, name, only, by]) => `${slips ? `<feImage data-slip ${flat} result="far"/>` : ''}<feImage href="${m}" ${flat} result="to"/>
      ${slips ? `<feComposite data-by="${by}" in="to" in2="far" operator="arithmetic" k2="1" result="to"/><feImage href="${url(round)}" ${flat} result="round"/><feComposite data-swell="${(.15 * W / 2.4 / scale * (name === 'warm' ? 1.09 : .91)).toFixed(4)}" in="to" in2="round" operator="arithmetic" k2="1" result="to"/>` : ''}<feDisplacementMap in="SourceGraphic" in2="to" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      <feColorMatrix values="${only}  0 0 0 1 0" result="${name}"/>`).join('')}
      <feComposite in="warm" in2="cool" operator="arithmetic" k2="1" k3="1" result="bent"/>
      </filter>`;
    holder.innerHTML = `<svg width="0" height="0">${filter('bend')}${calm ? '' : filter('slip', true)}<filter id="turn${size}" color-interpolation-filters="sRGB"><feColorMatrix values="${swap}  0 0 0 1 0"/></filter></svg>`;
    tint.style.mask = tint.style.webkitMask = `url(${where}) 0 0 / 100% 100% no-repeat`; tint.style.backdropFilter = `url(#turn${size})`;
    moves = [...holder.querySelectorAll('feDisplacementMap')]; set(); tune(); wear(worn); scatter();
  }
  let timer; new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(grind, size ? 120 : 0); }).observe(pane);
})();
// Loading a page is work, and the lens can't glide while it's going on. This waits for
// a few even frames in a row, so it comes down in one movement, but never for long.
window.calm = (least, most = 1600) => new Promise(done => {
  const from = performance.now(); let last = from, even = 0;
  requestAnimationFrame(function look(t) { even = t - last < 24 ? even + 1 : 0; last = t; const gone = t - from; if (gone > most || gone >= least && even > 5) done(); else requestAnimationFrame(look); });
});
