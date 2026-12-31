// Draws the cards: flat colour, grain, dithered picture or line work, black type.
// The landing page and the top of every inner page share it, so they match.
(() => {
  // The line work: rows of the same small stroke, like typed slashes. Each card
  // sets them its own way. A pattern gets a cell's place in the panel (0 to 1)
  // and answers with a lean, 1 for /, -1 for \\, or null to leave it out.
  const LINES = {
    // Four sheets, fanned out, each leaning against the one behind it.
    stack: (x, y, dx, dy) => {
      for (let k = 0; k < 4; k++) {
        const l = k * .12, b = 1 - k * .12, r = l + .64, t = b - .64;
        if (x > l && x < r && y > t && y < b) return k % 2 ? -1 : 1;
        if (x > l - dx && x < r + dx * 1.5 && y > t - dy && y < b + dy) return null;
      }
      return null;
    },
    // A picture: a sun over two hills, their outlines left blank.
    view: (x, y, dx, dy, tall) => {
      const near = .62 + Math.abs(x - .28) * .62, far = .5 + Math.abs(x - .74) * .7, edge = dy * 1.1;
      if (y > near) return 1; if (y > near - edge) return null;
      if (y > far) return -1; if (y > far - edge) return null;
      const sun = Math.hypot(x - .3, (y - .24) * tall); if (sun < .15) return -1; if (sun < .15 + dx * 1.6) return null;
      return 1;
    },
    // Words and paragraphs.
    page: (x, y, dx, dy, tall, i, j) => {
      const some = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, para = 6, all = Math.round(1 / dy);
      if (j >= all - all % para && all % para < 4) return null;
      if (j % para === para - 1) return null;
      if (x > (j % para === para - 2 ? .3 + some(j) * .3 : .84 + some(j) * .16)) return null;
      let at = 0, n = j * 31; while (at <= i) { const word = 2 + Math.floor(some(n++) * 7); if (i === at + word) return null; at += word + 1; }
      return 1;
    },
    // An envelope, its folds left blank.
    letter: (x, y, dx, dy, tall) => {
      const h = .66 / tall, X = Math.abs(x - .5) / .44, Y = (y - .5) / h * 2;
      if (X > 1 + dx * 3.4 || Math.abs(Y) > 1 + dy * 3) return 1;
      if (X > 1 || Math.abs(Y) > 1) return null;
      const flap = Y - (.25 - X * 1.25); if (Math.abs(flap) < .11) return null;
      return flap < 0 ? 1 : -1;
    },
  };
  function hatch(c, x, y, w, h, color, u, kind) {
    const cols = Math.round(w / (u * 5)), rows = Math.round(h / (u * 12)), cw = w / cols, row = h / rows;
    c.save(); c.strokeStyle = color; c.lineWidth = u * 1.6; c.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const lean = LINES[kind]((i + .5) / cols, (j + .5) / rows, 1 / cols, 1 / rows, h / w, i, j); if (lean === null) continue;
      const X = x + (i + .5) * cw, d = lean * u * 2; c.moveTo(X - d, y + (j + 1) * row - u); c.lineTo(X + d, y + j * row + u);
    }
    c.stroke(); c.restore();
  }
  // Pictures are dithered through five shades of their slide's own colour, from
  // deep to nearly white. The middle shade is the slide itself showing through.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function shades(ground) {
    const g = [1, 3, 5].map(i => parseInt(ground.slice(i, i + 2), 16)), deep = g.map(v => v * .24), pale = g.map(v => v + (255 - v) * .94), half = (a, b) => a.map((v, i) => (v + b[i]) / 2);
    return [deep, half(deep, g), g, half(g, pale), pale];
  }
  // The portrait is dithered at three sizes at once. The dots are finest around
  // the point in data-detail, his face, and that fineness runs on down the
  // picture in ragged streaks, with the coarse dots showing between them.
  const chance = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  function drift(x, y) {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (p, q, t) => p + (q - p) * t;
    return m(m(chance(i, j), chance(i + 1, j), u), m(chance(i, j + 1), chance(i + 1, j + 1), u), v);
  }
  function grade(x, y, [fx, fy]) { // x and y in picture widths; under 1 is fine, under 2 is medium
    const dx = x - fx, dy = y - fy, along = dx * .5 + dy * .866, off = dx * .866 - dy * .5;
    const streak = drift(off * 9 + 4, along * 2.2 + 7) * .7 + drift(off * 26, along * 6) * .3, face = Math.hypot(dx / .25, dy / .29);
    const trail = along < 0 ? 9 : 1 + along * .55 + Math.abs(off) * .7 + (streak - .5) * 6;
    return Math.min(face + (streak - .5) * .7, trail);
  }
  function portrait(c, img, x, y, w, h, px, ground, focus, tone, at) {
    const f = Math.max(1, Math.round(px / 3)), nw = Math.ceil(w / f / 4) * 4, nh = Math.ceil(h / f / 4) * 4, t = new OffscreenCanvas(nw, nh), k = t.getContext('2d', { willReadFrequently: true }), ramp = shades(ground);
    // As wide as the band. If the band is taller, he stands on its bottom edge.
    const s = w / f / img.width, iw = w / f, ih = img.height * s, left = 0, top = Math.max(h / f * .06, h / f - ih);
    k.imageSmoothingQuality = 'high'; k.drawImage(img, left, top, iw, ih);
    const all = k.getImageData(0, 0, nw, nh), d = all.data, from = d.slice();
    const dot = (i, j, n) => { // one dot, n cells across, in the average shade under it
      let l = 0, a = 0; for (let q = j; q < j + n; q++) for (let p = i; p < i + n; p++) { const o = (q * nw + p) * 4, m = from[o + 3]; a += m; l += (from[o] * .3 + from[o + 1] * .59 + from[o + 2] * .11) * m; }
      const clear = a < 128 * n * n, v = clear ? 0 : Math.min(1, Math.max(0, (l / a / 255 - tone[0]) / (tone[1] - tone[0]))), r = Math.floor(v * 3.999 + (BAYER[(j / n % 4) * 4 + i / n % 4] + .5) / 16);
      for (let q = j; q < j + n; q++) for (let p = i; p < i + n; p++) { const o = (q * nw + p) * 4; [d[o], d[o + 1], d[o + 2]] = ramp[r]; d[o + 3] = clear ? 0 : 255; }
    };
    for (let j = 0; j < nh; j += 4) for (let i = 0; i < nw; i += 4) {
      const g = grade((i + 2 - left) / iw, (j + 2 - top) / iw, at), n = g < 1 ? 1 : g < 2 ? 2 : 4;
      for (let q = 0; q < 4; q += n) for (let p = 0; p < 4; p += n) dot(i + p, j + q, n);
    }
    k.putImageData(all, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(t, x, y, nw * f, nh * f);
  }
  function dither(c, img, x, y, w, h, px, ground, fit, focus, tone, side, keep = 0) {
    const ox = Math.round(x / px), oy = Math.round(y / px), nw = Math.round(w / px), nh = Math.round(h / px), t = new OffscreenCanvas(nw, nh), k = t.getContext('2d', { willReadFrequently: true }), ramp = shades(ground);
    const s = (fit === 'contain' || fit === 'whole' ? Math.min : Math.max)(nw / img.width, (nh - keep / px) / img.height), iw = img.width * s, ih = img.height * s;
    k.imageSmoothingQuality = 'high';
    // whole: all of the picture, with its own dark ground carried out to the edges.
    if (fit === 'whole') { k.fillStyle = '#111'; k.fillRect(0, 0, nw, nh); }
    k.drawImage(img, (nw - iw) * side, (nh - keep / px - ih) * focus, iw, ih);
    const all = k.getImageData(0, 0, nw, nh), d = all.data;
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
      const o = (j * nw + i) * 4; if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
      const l = (d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) / 255, v = Math.min(1, Math.max(0, (l - tone[0]) / (tone[1] - tone[0])));
      const q = Math.floor(v * 3.999 + (BAYER[((j + oy) % 4) * 4 + (i + ox) % 4] + .5) / 16);
      [d[o], d[o + 1], d[o + 2]] = ramp[q]; d[o + 3] = q === 2 ? 0 : 255;
    }
    k.putImageData(all, 0, 0);
    c.imageSmoothingEnabled = false; c.drawImage(t, Math.round(x), Math.round(y), nw * px, nh * px);
  }
  // How pictures are printed: 'film' or 'dither'.
  const PRINT = 'film';
  // Microfilm: the real picture, whole and smooth, in shades of the card's own
  // colour. Bright parts glow a little into the dark, as light does through a
  // film reader. The grain and streaks go over the whole card (film.js).
  function film(c, img, x, y, w, h, u, ground, fit, focus, tone, side, keep = 0, tall = false) {
    const nw = Math.round(w), nh = Math.round(h), t = new OffscreenCanvas(nw, nh), k = t.getContext('2d', { willReadFrequently: true }), g = [1, 3, 5].map(i => parseInt(ground.slice(i, i + 2), 16));
    const portrait = fit === 'stand', s = portrait ? Math.min(nw / img.width, tall ? nh * .94 / (img.height * .56) : Infinity) : (fit === 'cover' ? Math.max : Math.min)(nw / img.width, (nh - keep) / img.height), iw = img.width * s, ih = img.height * s;
    const X = portrait ? nw - iw : (nw - iw) * side, Y = portrait ? Math.max(nh * .06, nh - ih) : (nh - keep - ih) * focus;
    if (fit === 'whole') { k.fillStyle = '#111'; k.fillRect(0, 0, nw, nh); }
    k.imageSmoothingQuality = 'high'; k.drawImage(img, X, Y, iw, ih);
    // The glow is the picture shrunk to almost nothing and stretched back out.
    const by = Math.max(2, 14 * u), bw = Math.max(2, Math.round(nw / by)), bh = Math.max(2, Math.round(nh / by)), b = new OffscreenCanvas(bw, bh), z = b.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(t, 0, 0, bw, bh);
    k.globalCompositeOperation = fit === 'whole' ? 'screen' : 'source-atop'; k.globalAlpha = fit === 'whole' ? .2 : .1; k.drawImage(b, 0, 0, nw, nh);
    const all = k.getImageData(0, 0, nw, nh), d = all.data, ramp = [g.map(v => v * .13), g.map(v => v * .5), g, g.map(v => v + (255 - v) * .5), g.map(v => v + (255 - v) * .93)];
    const table = Array.from({ length: 256 }, (_, i) => { const v = Math.min(1, Math.max(0, (i / 255 - tone[0]) / (tone[1] - tone[0]))) * 3.999, n = Math.floor(v), f = v - n; return ramp[n].map((a, q) => a + (ramp[n + 1][q] - a) * f); });
    const px = new Uint32Array(d.buffer), ink = Uint32Array.from(table, r => r[2] << 16 | r[1] << 8 | r[0]);
    for (let n = 0; n < px.length; n++) { const p = px[n], a = p >>> 24; if (a) px[n] = ink[((p & 255) * 77 + (p >> 8 & 255) * 151 + (p >> 16 & 255) * 28) >> 8] | a << 24; }
    k.putImageData(all, 0, 0);
    c.drawImage(t, Math.round(x), Math.round(y));
  }
  const face = getComputedStyle(document.documentElement).getPropertyValue('--face');
  const type = (c, size) => { c.font = `500 ${size}px ${face}`; c.letterSpacing = -.03 * size + 'px'; };
  // Set a line with its ink, not its box, on the left edge.
  const line = (c, s, x, y) => c.fillText(s, x + c.measureText(s).actualBoundingBoxLeft, y);
  // Break into as few lines as fit, then even them out so no word is left alone.
  function wrap(c, s, max) {
    const rows = fill(c, s, max); let best = rows;
    for (let m = max * .97; m > max * .5; m *= .97) { const next = fill(c, s, m); if (next.length > rows.length || next.some(l => c.measureText(l).width > m)) break; best = next; }
    return best;
  }
  function fill(c, s, max) {
    const out = ['']; for (const w of s.split(' ')) { const t = (out.at(-1) + ' ' + w).trim(); if (c.measureText(t).width <= max || !out.at(-1)) out[out.length - 1] = t; else out.push(w); } return out;
  }

  // One card. el carries its colour and picture, words its lettering. scale is
  // canvas pixels to a page pixel, pad the left edge, button the room left for one.
  window.drawCard = (c, el, img, words, W, H, { tall, scale, pad: edge, button: room = 0, shrink = 1, spare: more = 0 }) => {
    // spare is how much of the foot of the card may be hidden: its ground goes on
    // down there, but nothing that matters does.
    const spare = more * scale;
    const { ground, text = '#101114', fit, focus = '.5' } = el.dataset, { name, about, aside, notes = [] } = words;
    const pad = Math.round(edge * scale), iw = W - pad * 2, u = W / (tall ? 330 : 860) * shrink, px = Math.max(1, Math.round((tall ? 2 : +(el.dataset.dot || 3)) * u)), snap = v => Math.round(v / px) * px;
    c.fillStyle = ground; c.fillRect(0, 0, W, H);
    // Words and picture never share space, and the line under a name always
    // sits right under it. Wide: words on the left, picture on
    // the right half, edge to edge. Tall: words on top, picture below, running
    // off the bottom behind the button.
    const half = Math.round(W * .53), button = room * scale, under = room ? button + 28 * u : 0;
    c.fillStyle = text; c.textBaseline = 'alphabetic';
    // The top of a case study reads in three steps: a large name, the sentence
    // under it, then what it was and when, small and light, as one quiet group.
    const lead = notes.length && !aside;
    let big = (lead ? tall ? 60 : 88 : tall ? 49 : 68) * u, small = (lead ? tall ? 21 : 25 : tall ? 20 : 24) * u, lh = small * 1.2;
    type(c, big); // A long name shrinks to stay clear of the picture.
    const wide = c.measureText(name).width, clear = tall ? iw : half - pad - Math.max(pad, W * .07); const two = lead && !tall && wide > clear && name.includes(' '); if (wide > clear && !aside && !two) type(c, big * clear / wide);
    // Pronouns sit small at the end of the name. The name keeps to one line, as
    // large as the two of them can be.
    const tail = (tall ? 13 : 14) * u, names = two ? name.split(' ') : [name];
    if (aside) { type(c, tail); c.letterSpacing = '0px'; const room = clear - c.measureText(aside).width - 9 * u; big = Math.min(big, big * room / wide); type(c, big); }
    // Set the words from a top edge down. Returns where they end, and where the
    // last line's ink sits, so the wide card can centre them on its picture.
    const font = c.font, spacing = c.letterSpacing;
    const set = (top, put) => {
    c.font = font; c.letterSpacing = spacing;
    let y = top + c.measureText('H').actualBoundingBoxAscent;
    names.forEach((s, k) => { if (k) y += big * .94; put(s, pad, y); });
    if (aside) { const end = pad + c.measureText(names.at(-1)).width + 9 * u; type(c, tail); c.letterSpacing = '0px'; put(aside, end, y); }
    type(c, small); const rows = wrap(c, about, clear);
    if (tall) { y += (lead ? 40 : 36) * u; rows.forEach((s, k) => put(s, pad, y + k * lh)); y += (rows.length - 1) * lh + 30 * u; }
    else if (notes.length) { y += (lead ? 52 : 46) * u; rows.forEach((s, k) => put(s, pad, y + k * lh)); y += (rows.length - 1) * lh + 14 * u; }
    else rows.forEach((s, k) => put(s, pad, y + 46 * u + k * lh));
    if (lead) {
      const size = Math.max((tall ? 14.5 : 15.5) * u, 14.5 * scale); c.font = `400 ${size}px ${face}`; c.letterSpacing = '0px'; c.globalAlpha = .82;
      y += (tall ? -8 : 20) * u;
      for (const note of notes) { for (const s of wrap(c, note, clear * (tall ? 1 : .92))) { y += size * 1.42; put(s, pad, y); } y += size * .4; }
      c.globalAlpha = 1; y += 26 * u;
    } else if (notes.length) {
      // Set a touch smaller when that saves a line, which leaves the picture more room.
      const full = (tall ? 16.5 : 19) * u, note = s => { type(c, s); c.letterSpacing = -.01 * s + 'px'; return notes.reduce((n, t) => n + wrap(c, t, clear).length, 0); };
      const sizes = [1, .97, .94, .91].map(k => full * k), counts = sizes.map(note), size = sizes[counts.indexOf(Math.min(...counts))]; note(size);
      if (tall) y -= 22 * u;
      for (const note of notes) { y += size * .7; for (const s of wrap(c, note, clear)) { y += size * 1.32; put(s, pad, y); } }
      y += 26 * u;
    }
    return y;
    };
    const top = tall ? Math.max(pad + 6 * scale, 38 * scale) : pad;
    // The introduction has the most to say. On a short card its words get a little
    // smaller together, and on a very short one the last paragraphs go.
    const again = (words, shrink) => drawCard(c, el, img, words, W, H, { tall, scale, pad: edge, button: room, shrink, spare: more });
    if (aside) {
      const fewer = () => again({ ...words, notes: notes.slice(0, -1) }, 1);
      let last = 0; const end = set(top, (s, x, y) => last = Math.max(last, y));
      if (tall) { if (H - end < H * .46 && shrink > .92) return again(words, shrink - .02); if (H - end < H * .41 && notes.length > 1) return fewer(); }
      else if (last > H - pad - (room ? button + 22 * scale : 0)) { if (shrink > (notes.length ? .74 : .5)) return again(words, shrink - .03); if (notes.length) return fewer(); }
    }
    let from = top;
    if (!tall) { let last = 0; set(0, (s, x, y) => last = Math.max(last, y)); from = Math.max(top, Math.min((H - last) / 2, H - pad - (room ? button + 34 * u : 0) - last)); }
    const y = set(from, () => {});
    const inset = !img || fit === 'contain', foot = H - pad - spare - (tall ? under : 0), side = 'side' in el.dataset;
    const box = tall ? (inset ? [pad, y, iw, foot - y] : side ? [pad, y, W - pad, H - y] : [0, y, W, H - y]) : inset ? (() => { const w = (W - half) * .72, h = Math.min(H * .7, w * 1.35); return [half + (W - half) * .14, (H - h) / 2, w, h]; })() : [half, 0, W - half, H];
    // The dark band behind every picture: the card's own colour, nearly black.
    if (!img || el.dataset.detail) { c.fillStyle = `rgb(${shades(ground)[0].map(Math.round).join(' ')})`; tall ? c.fillRect(0, y, W, H - y) : c.fillRect(half, 0, W - half, H); }
    c.fillStyle = text; set(from, (s, x, y) => line(c, s, x, y));
    const tones = (el.dataset.tone || '.06 .92').split(' ').map(Number);
    if (img && PRINT === 'film') { const f = el.dataset.detail ? 'stand' : fit; film(c, img, ...box, u, ground, f, +focus, tones, +(el.dataset.side ?? .5), (tall && fit === 'whole' && room ? pad + under - 18 * u : 0) + (fit === 'whole' ? spare : 0), tall); }
    else if (img && el.dataset.detail) portrait(c, img, Math.round(box[0]), Math.round(box[1]), box[2], box[3], px, ground, +focus, (el.dataset.tone || '.06 .92').split(' ').map(Number), el.dataset.detail.split(' ').map(Number));
    else if (img) dither(c, img, snap(box[0]), snap(box[1]), box[2], box[3], px, ground, fit, +focus, (el.dataset.tone || '.06 .92').split(' ').map(Number), +(el.dataset.side ?? .5), tall && fit === 'whole' && room ? pad + under - 18 * u : 0); // a whole picture clears the button
    else hatch(c, ...(tall ? [pad, y + pad, iw, foot - y - pad] : box), `rgb(${shades(ground)[2].map(v => Math.round(v + (255 - v) * .18)).join(' ')})`, Math.max(u * 1.2, .48 * Math.min(devicePixelRatio || 1, 2)), el.dataset.lines);
    // Printed last, over the lettering too.
    Film.print(c, W, H, u, name, shades(ground)[2].reduce((a, v) => a + v) > 690, { tall, cut: tall ? y / H : half / W });
  };
})();
