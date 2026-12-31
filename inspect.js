// A closer look, for phones: tap a product picture and it fills the screen, already
// large, with the place you tapped in the middle. Pinch or tap twice to change the size,
// drag to look around. Closing it leaves the page exactly where it was.
(() => {
  const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>', still = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const box = document.createElement('dialog'), shut = document.createElement('button'), sides = document.createElement('div'); box.className = 'inspect'; sides.className = 'sides';
  shut.type = 'button'; shut.className = 'shut'; shut.setAttribute('aria-label', 'Close'); shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
  let list = [], pic = null, W = 0, H = 0, s = 1, x = 0, y = 0, small = 1, large = 1, most = 1, run = 0;
  const put = () => {
    const w = W * s, h = H * s, vw = innerWidth, vh = innerHeight; x = w > vw ? clamp(x, vw - w, 0) : (vw - w) / 2; y = h > vh ? clamp(y, vh - h, 0) : (vh - h) / 2;
    pic.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  };
  // Change size, keeping one point of the screen where it is.
  const size = (to, px, py) => { const k = clamp(to, small, most) / s; x = px - (px - x) * k; y = py - (py - y) * k; s *= k; put(); };
  const smooth = (on = 260) => { cancelAnimationFrame(run); pic.style.transition = still.matches || !on ? 'none' : `transform ${on}ms cubic-bezier(.3, 0, .1, 1)`; };
  // It is laid out at its largest and scaled down from there, so it's sharp at every size.
  function fit(w, h) { const vw = innerWidth, vh = innerHeight, one = Math.min(vw / w, vh / h); large = Math.max(vw / w, one * 2.3); W = w * Math.max(large, one * 4); H = W * h / w; most = 1; small = one * w / W; large = large * w / W; pic.style.width = W + 'px'; pic.style.height = H + 'px'; }
  function show(i, from, fx = .5, fy = .5) {
    const it = list[i], was = pic, keep = was && { s, cx: (innerWidth / 2 - x) / (W * s), cy: (innerHeight / 2 - y) / (H * s), r: H / W };
    pic = document.createElement(it.video ? 'video' : 'img');
    if (it.video) { Object.assign(pic, { muted: true, loop: true, playsInline: true, autoplay: true, src: it.video }); pic.currentTime = it.at || 0; pic.play().catch(() => {}); }
    else { pic.alt = it.alt || ''; pic.draggable = false; pic.src = it.near || it.src; if (it.near && it.near !== it.src) { const mine = pic, full = new Image(); full.src = it.src; full.decode().then(() => { mine.src = it.src; }, () => {}); } }
    fit(it.w, it.h); if (was) was.replaceWith(pic); else box.prepend(pic);
    [...sides.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    const alike = keep && Math.abs(keep.r - H / W) < .03; if (alike) { s = keep.s; fx = keep.cx; fy = keep.cy; } else s = large;
    const end = () => { x = innerWidth / 2 - fx * W * s; y = innerHeight / 2 - fy * H * s; put(); };
    if (!from || still.matches) { smooth(0); return end(); }
    // It grows out of the picture on the page.
    smooth(0); pic.style.transform = `translate(${from.left}px,${from.top}px) scale(${from.width / W})`; pic.offsetWidth; smooth(380); end();
  }
  // items: { src, near, w, h, alt, name } or { video, at, w, h }. from: where it is on the page.
  window.inspect = (items, i, from, fx, fy) => {
    if (box.open) return; list = items; if (pic) pic.remove(); pic = null;
    sides.replaceChildren(...(items.length > 1 ? items.map((it, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = it.name; b.onclick = () => show(k); return b; }) : []));
    if (!box.isConnected) { box.append(sides, shut); document.body.append(box); }
    box.setAttribute('aria-label', items[i].alt || 'The picture, up close'); box.tabIndex = -1; box.showModal(); box.focus({ preventScroll: true }); show(i, from, fx, fy);
  };
  shut.onclick = () => box.close();
  box.addEventListener('close', () => { cancelAnimationFrame(run); pic?.remove(); pic = null; });
  // Nothing done in here reaches the page underneath.
  for (const e of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'wheel', 'keydown', 'click', 'pointerdown', 'pointermove']) box.addEventListener(e, v => { v.stopPropagation(); if ((e === 'touchmove' || e === 'wheel') && v.cancelable) v.preventDefault(); }, { passive: false });
  const down = new Map(); let gap = 0, mid = null, moved = 0, tapped = 0, spot = [0, 0], pace = [0, 0], then = 0;
  const middle = () => { const p = [...down.values()]; return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; }, apart = () => { const [a, b] = [...down.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
  box.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return; box.setPointerCapture(e.pointerId); if (!down.size) { moved = 0; pace = [0, 0]; }
    // Caught while still moving, it stays right where it is.
    const m = new DOMMatrix(getComputedStyle(pic).transform); smooth(0); s = m.a; x = m.e; y = m.f; pic.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    down.set(e.pointerId, [e.clientX, e.clientY]); mid = middle(); gap = apart(); then = performance.now();
  });
  box.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId)) return; down.set(e.pointerId, [e.clientX, e.clientY]);
    const to = middle(), wide = apart(), dx = to[0] - mid[0], dy = to[1] - mid[1], now = performance.now(), dt = Math.max(1, now - then); moved += Math.hypot(dx, dy) + (gap ? Math.abs(wide - gap) : 0);
    x += dx; y += dy; pace = [dx, dy].map((v, k) => pace[k] + (v / dt - pace[k]) * .4); if (gap && wide) { size(s * wide / gap, ...to); pace = [0, 0]; } else put();
    mid = to; gap = wide; then = now;
  });
  const up = e => {
    if (!down.delete(e.pointerId)) return; if (down.size) { mid = middle(); gap = apart(); return; }
    const now = performance.now();
    if (moved < 8 && e.type === 'pointerup') {
      if (now - tapped < 320 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 40) { tapped = 0; smooth(); return size(s > small * 1.25 ? small : large, e.clientX, e.clientY); }
      tapped = now; spot = [e.clientX, e.clientY]; return;
    }
    if (now - then > 60 || still.matches) return; let last = now;
    run = requestAnimationFrame(function glide(t) { const dt = clamp(t - last, 0, 40); last = t; x += pace[0] * dt; y += pace[1] * dt; pace = pace.map(v => v * Math.exp(-dt / 260)); put(); if (Math.hypot(...pace) > .02) run = requestAnimationFrame(glide); });
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (!box.open || !pic) return; const it = list[[...sides.children].findIndex(b => b.getAttribute('aria-pressed') === 'true')] ?? list[0], cx = (innerWidth / 2 - x) / (W * s), cy = (innerHeight / 2 - y) / (H * s); fit(it.w, it.h); smooth(0); s = clamp(large, small, 1); x = innerWidth / 2 - clamp(cx, 0, 1) * W * s; y = innerHeight / 2 - clamp(cy, 0, 1) * H * s; put(); });

  // On the case studies: every product picture, and both sides of a before and after.
  const phone = () => innerWidth < 900, item = (im, name) => ({ src: im.src, near: im.currentSrc, w: im.naturalWidth || +im.getAttribute('width'), h: im.naturalHeight || +im.getAttribute('height'), alt: im.alt, name });
  const PICS = '.body :is(.shots, .side, .screens) img, .handover .row img';
  function open(im, e) {
    const stage = im.closest('.stage'), all = stage ? [...stage.querySelectorAll('img')] : [im], half = stage && e ? +(e.clientX > stage.getBoundingClientRect().left + stage.clientWidth * stage.querySelector('input').value / 100) : all.length - 1, r = all[half].getBoundingClientRect();
    // How the picture sits in its place, when it's set inside a wider one.
    const w = all[half].naturalWidth || 1, h = all[half].naturalHeight || 1, k = Math.min(r.width / w, r.height / h), left = r.left + (r.width - w * k) / 2, top = r.top + (r.height - h * k) / 2;
    inspect(all.map((p, i) => item(p, ['Before', 'After'][i])), half, { left, top, width: w * k }, e ? clamp((e.clientX - left) / (w * k), 0, 1) : .5, e ? clamp((e.clientY - top) / (h * k), 0, 1) : .5);
  }
  document.querySelector('main')?.addEventListener('click', e => {
    if (!phone() || document.body.classList.contains('board') || e.target.closest('button, a')) return; const stage = e.target.closest('.stage'), im = stage ? stage.querySelector('img') : e.target.closest(PICS); if (im) open(im, e);
  });
  window.widen = act => { const b = document.createElement('button'); b.type = 'button'; b.className = 'widen'; b.setAttribute('aria-label', 'Open the picture up close'); b.innerHTML = MARK; b.onclick = e => { e.stopPropagation(); act(); }; return b; };
  // The caption says it opens, with one small mark after the words.
  document.querySelectorAll('.body :is(.fig)').forEach(f => {
    const home = f.closest('figure, .screens > li, .pane, .frame'), im = home?.querySelector('.shots img, .stage img') ?? (home?.matches('.side, li') ? home.querySelector('img') : null); if (!im) return;
    // The mark stays with the last word, so it never sits on a line of its own.
    const last = f.parentNode, end = last.lastChild, keep = document.createElement('span'); keep.style.whiteSpace = 'nowrap'; if (end.nodeType !== 3) return;
    const text = end.data.trimEnd(), cut = text.lastIndexOf(' ') + 1; end.data = text.slice(0, cut); keep.append(text.slice(cut), widen(() => open(im))); last.append(keep);
  });
})();
