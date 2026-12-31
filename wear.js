// The lens has been handled for years. What that leaves on the glass is painted once
// for its size and laid over whatever is under it, so it costs nothing to scroll:
// an edge polished smooth by hands, and a few hairline marks.
// All of it is meant to be missed at first. The same on every page (glass.js,
// lens.js, gallery.js).
window.wear = (W, H, rad, rim, dpr = 1) => {
  const small = W < 700, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  const cloud = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .15;
  // Slow-changing noise is worked out on a coarse grid and read between its points.
  const grid = (cell, of) => {
    const n = Math.ceil(W / cell) + 2, m = Math.ceil(H / cell) + 2, v = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) v[j * n + i] = of(i * cell - W / 2, j * cell - H / 2);
    return (x, y) => { const a = (x + W / 2) / cell, b = (y + H / 2) / cell, i = a | 0, j = b | 0, u = a - i, t = b - j, k = j * n + i; return (v[k] * (1 - u) + v[k + 1] * u) * (1 - t) + (v[k + n] * (1 - u) + v[k + n + 1] * u) * t; };
  };
  const box = (x, y, w, h, r) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
  const out = document.createElement('canvas'); out.width = Math.round(W * dpr); out.height = Math.round(H * dpr);
  const c = out.getContext('2d'), w = out.width, h = out.height, img = c.createImageData(w, h), px = img.data;
  // The edge has been wiped and handled until it's smooth. It holds a soft, clean
  // light, a little brighter in some places than others.
  const deep = small ? 9 : 17, off = deep + rad * .3, lit = grid(16, (x, y) => .35 + .65 * step(.3, .75, cloud(x / 230 + 31, y / 230 + 12)));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) / dpr - W / 2, y = (j + .5) / dpr - H / 2;
    if (Math.abs(x) < W / 2 - off && Math.abs(y) < H / 2 - off) { i += Math.max(0, Math.floor((W / 2 - off - x) * dpr) - 1); continue; } // the middle stays clear
    const d = box(x, y, W / 2, H / 2, rad); if (d > 0) continue;
    const near = step(deep, 0, -d); if (near <= 0) continue;
    const k = (j * w + i) * 4; px[k] = px[k + 1] = 250; px[k + 2] = 246; px[k + 3] = 255 * near * near * .1 * lit(x, y) + hash(i, j) - .5;
  }
  c.putImageData(img, 0, 0); c.scale(dpr, dpr); c.lineCap = 'round';

  // A few scratches. Each catches the light on one side and is dark on the other.
  const scratch = (x, y, len, turn, bow, much) => {
    const n = 40, at = t => { const a = turn + bow * (t - .5); return [x * W + Math.cos(a) * len * (t - .5) - Math.sin(a) * bow * len * (t - .5) ** 2, y * H + Math.sin(a) * len * (t - .5) + Math.cos(a) * bow * len * (t - .5) ** 2]; };
    for (let i = 0; i < n; i++) {
      const t = i / n, gone = noise(t * 9 + x * 50, y * 50); if (gone < .2) continue; // it skips, as a real one does
      const a = much * Math.sin(Math.PI * t) ** .6 * (.5 + .7 * gone), [p, q] = at(t), [r, s] = at(t + 1 / n);
      for (const [o, ink] of [[.8, `rgb(0 0 0 / ${a * .5})`], [0, `rgb(255 253 246 / ${a})`]]) { c.strokeStyle = ink; c.lineWidth = .75; c.beginPath(); c.moveTo(p + o, q + o); c.lineTo(r + o, s + o); c.stroke(); }
    }
  };
  const z = small ? .5 : 1;
  scratch(.8, .1, 200 * z, .2, -.16, .05); scratch(.3, .94, 150 * z, -.14, .24, .045);
  // Fine marks from years of polishing, all close to the edge.
  for (const [x, y, len, turn] of [[.16, .035, 54, .06], [.44, .026, 38, -.05], [.976, .34, 46, 1.52], [.985, .62, 34, 1.62], [.022, .44, 42, 1.6], [.58, .97, 48, .04], [.12, .955, 32, .3]]) scratch(x, y, len * z, turn, .08, .045);
  return out;
};
