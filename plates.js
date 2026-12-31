// Plates: the case study infographics. Each is a card with its point in words
// and a drawing made only of small slanted strokes, like the landing page.
//
//   <div class="art" data-scene="name" data-cols="84"><span class="tag">…</span></div>
//
// A scene paints shapes onto a grid of cells, 0 to 100 both ways, back to
// front; each shape keeps a thin blank edge so it reads against what's behind.
// Tags are real text, and the strokes make room for them. Every scene is handed
// t (0 to 1) so it can be animated later. For now it is always 1.
(() => {
  const FAINT = 0, PLAIN = 1, BOLD = 2;
  const noise = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Each stroke is painted in four parts, so it can stop where a shape's edge does.
  const PARTS = 4;
  function painter(cols, rows, wide = 1) { // wide: how many times wider than tall, for pictures that aren't square
    const deep = rows * PARTS, cells = new Array(cols * deep).fill(null), row = 100 / rows, snap = y => Math.round(y / row) * row;
    const p = {
      cols, rows, cells,
      // Fill wherever test(x, y) is true. lean: 1 is /, 0 is |, -1 is \.
      fill(test, { lean = 1, tone = PLAIN, gap = 1 } = {}) {
        const hit = new Uint8Array(cells.length);
        for (let s = 0; s < deep; s++) for (let i = 0; i < cols; i++) if (test((i + .5) / cols * 100 * wide, (s + .5) / deep * 100, i, Math.floor(s / PARTS))) hit[s * cols + i] = 1;
        if (gap) for (let s = 0; s < deep; s++) for (let i = 0; i < cols; i++) if (hit[s * cols + i])
          for (let b = -gap * 2; b <= gap * 2; b++) for (let a = -gap * 2; a <= gap * 2; a++) { const I = i + a, J = s + b; if (I >= 0 && J >= 0 && I < cols && J < deep && !hit[J * cols + I]) cells[J * cols + I] = null; }
        hit.forEach((h, k) => { if (h) { const x = (k % cols + .5) / cols * 100, y = (Math.floor(k / cols / PARTS) + .5) / rows * 100; cells[k] = { lean: typeof lean === 'function' ? lean(x, y) : lean, tone: typeof tone === 'function' ? tone(x, y) : tone }; } });
        return p;
      },
      cut(test) { for (let s = 0; s < deep; s++) for (let i = 0; i < cols; i++) if (test((i + .5) / cols * 100 * wide, (s + .5) / deep * 100)) cells[s * cols + i] = null; return p; },
      // Boxes sit on whole rows of strokes, at least one deep. exact: for amounts.
      rect(x, y, w, h, o = {}) { const T = o.exact ? y : snap(y), B = o.exact ? y + h : Math.max(T + row, snap(y + h)); return p.fill((X, Y) => X >= x && X <= x + w && Y >= T && Y <= B, o); },
      hole(x, y, w, h) { const T = snap(y), B = Math.max(T + row, snap(y + h)); return p.cut((X, Y) => X >= x && X <= x + w && Y >= T && Y <= B); },
      // An outlined box, one row of strokes thick.
      frame(x, y, w, h, o, t = 3.6) { const T = snap(y), B = snap(y + h); return p.fill((X, Y) => X >= x && X <= x + w && Y >= T && Y <= B && !(X > x + t && X < x + w - t && Y > T + row && Y < B - row), o); },
      pill: (x, y, w, h, o) => p.fill((X, Y) => { const r = h / 2, q = Math.max(x + r, Math.min(x + w - r, X)); return Math.hypot(X - q, Y - y - r) <= r; }, o),
      disc: (x, y, r, o) => p.fill((X, Y) => Math.hypot(X - x, Y - y) <= r, o),
      ring: (x, y, r, t, o) => p.fill((X, Y) => { const d = Math.hypot(X - x, Y - y); return d <= r && d >= r - t; }, o),
      poly: (pts, o) => p.fill(inside(pts), o),
      // A thick line through points.
      line: (pts, w, o) => p.fill(near(pts, w), o),
      arrow(pts, w, o) {
        const [a, b] = pts.at(-2), [c, d] = pts.at(-1), L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, h = w * 2.4, bx = c - u * h, by = d - v * h;
        p.line([...pts.slice(0, -1), [bx, by]], w, o); return p.poly([[c, d], [bx - v * h * .8, by + u * h * .8], [bx + v * h * .8, by - u * h * .8]], { ...o, gap: 0 });
      },
      // Head and shoulders, s across.
      person(x, y, s, o) { p.fill((X, Y) => Y <= y + s * .62 && ((X - x) / (s * .5)) ** 2 + ((Y - y - s * .62) / (s * .46)) ** 2 <= 1, o); return p.disc(x, y - s * .12, s * .23, o); },
      // A page or an app: a frame with a bar across the top and its buttons.
      window(x, y, w, h, o) { p.frame(x, y, w, h, o); p.rect(x, y, w, row * 2, { ...o, gap: 0 }); [0, 1, 2].forEach(k => p.disc(x + 7 + k * 6, snap(y) + row, 1.9, { tone: FAINT, lean: 0 })); return p; },
      // The mouse pointer, its tip at x, y.
      pointer: (x, y, s, o) => p.poly([[0, 0], [0, 27], [6.4, 21], [11, 32], [16, 30], [11.4, 19.4], [20, 19]].map(([a, b]) => [x + a * s, y + b * s]), o),
      gear(x, y, r, o) { p.fill((X, Y) => { const d = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x); return d <= r * .74 || d <= r && Math.cos(a * 8) > .1; }, o); return p.cut((X, Y) => Math.hypot(X - x, Y - y) <= r * .34); },
      bubble(x, y, w, h, side, o) { p.rect(x, y, w, h, o); const at = side < 0 ? x + 6 : x + w - 6, B = snap(y + h); return p.poly([[at, B - 1], [at - side * 16, B - 1], [at, B + 13]], { ...o, gap: 0 }); },
      heart: (x, y, s, o) => p.fill((X, Y) => { const a = (X - x) / s * 1.25, b = (y - Y) / s * 1.25 + .15; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 <= 0; }, o),
      note(x, y, s, o) { p.fill((X, Y) => ((X - x) / (s * .32)) ** 2 + ((Y - y) / (s * .24)) ** 2 <= 1, o); p.fill((X, Y) => X >= x + s * .16 && X <= x + s * .32 && Y >= y - s && Y <= y, { ...o, gap: 0 }); return p.poly([[x + s * .3, y - s], [x + s * .78, y - s * .68], [x + s * .78, y - s * .32], [x + s * .3, y - s * .62]], { ...o, gap: 0 }); },
      cross(x, y, r, w, o) { p.line([[x - r, y - r], [x + r, y + r]], w, o); return p.line([[x + r, y - r], [x - r, y + r]], w, { ...o, gap: 0 }); },
      glass(x, y, r, o) { p.ring(x, y, r, r * .3, o); return p.line([[x + r * .78, y + r * .78], [x + r * 1.75, y + r * 1.75]], r * .42, { ...o, gap: 0 }); },
    };
    return p;
  }
  const inside = pts => (X, Y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if (b > Y !== e > Y && X < (d - a) * (Y - b) / (e - b) + a) c = !c; } return c; };
  const near = (pts, w) => (X, Y) => pts.some((q, i) => { if (!i) return false; const [a, b] = pts[i - 1], [c, d] = q, L = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((X - a) * (c - a) + (Y - b) * (d - b)) / L)); return Math.hypot(X - a - t * (c - a), Y - b - t * (d - b)) <= w / 2; });

  // Printed blocks: a field of strokes with a picture set in it, filling the
  // space under a section title. Repeats fit however wide the block is.
  const field = p => p.fill(() => true, { tone: FAINT, gap: 0 });
  const along = (w, size, paint) => { const n = Math.max(2, Math.floor((w - 8) / size)), step = w / n; for (let i = 0; i < n; i++) paint(step * (i + .5), i, n); };
  const PRINTS = {
    // One thing looked at closely.
    look: (p, w) => { field(p); along(w, 34, x => { p.rect(x - 11, 16, 22, 26, {}); p.rect(x - 11, 58, 22, 26, {}); }); const x = w * .62; p.line([[x + 20, 62], [x + 40, 90]], 13, { tone: BOLD, lean: -1 }); p.disc(x, 42, 34, { tone: BOLD, lean: -1 }); p.disc(x, 42, 19, { lean: 0 }); },
    // Conversations.
    talk: (p, w) => { field(p); along(w, 76, (x, i) => { const o = i % 2 ? { tone: BOLD, lean: -1 } : {}, s = i % 2 ? 1 : -1; p.rect(x - 30, 16, 60, 46, o); p.poly([[x + s * 24, 62], [x + s * 6, 62], [x + s * 24, 86]], { ...o, gap: 0 }); }); },
    // A rough line that comes to rest.
    calm: (p, w) => { const at = x => 50 + 38 * Math.sin(x / 9) * Math.max(0, 1 - x / (w * .72)) ** 1.3; p.fill((x, y) => y < at(x) - 5, { tone: FAINT, gap: 0 }); p.fill((x, y) => y > at(x) + 5, { tone: BOLD, lean: -1, gap: 0 }); },
    // Everything tried before anyone else gets it.
    checks: (p, w) => { field(p); along(w, 78, (x, i, n) => { p.rect(x - 30, 14, 60, 72, {}); p.line([[x - 17, 50], [x - 5, 66], [x + 18, 32]], 11, { tone: BOLD, lean: -1 }); }); },
    // Every course is about as tall as every other wall's, however much room there is.
    bricks: (p, w, h) => { const n = Math.max(4, Math.round(h / 44)), u = 4 / n * .04; for (let j = 0; j < n; j++) for (let x = j % 2 ? -600 * u : 0; x < w; x += 1200 * u) p.rect(x + 1.5, j * 625 * u + 50 * u, 1200 * u - 3, 525 * u, j ? { tone: BOLD, lean: j % 2 ? -1 : 1 } : { tone: FAINT }); },
    // Four stars out of five.
    stars: (p, w) => { field(p); const s = Math.min(44, w / 10.6), step = w / 5; for (let i = 0; i < 5; i++) p.poly([...Array(10)].map((_, k) => { const r = k % 2 ? s * .42 : s, a = k * Math.PI / 5 - Math.PI / 2; return [step * (i + .5) + r * Math.cos(a), 53 + r * Math.sin(a)]; }), i < 4 ? { tone: BOLD, lean: -1 } : { lean: 0 }); },
    // A shelf of snack bags, and the one she came for.
    shelf: (p, w) => { field(p); along(w, 60, (x, i, n) => { const o = i === n - 2 ? { tone: BOLD, lean: -1 } : {}; p.poly([[x - 20, 8], [x + 20, 8], [x + 24, 84], [x - 24, 84]], o); p.disc(x, 48, 13, { lean: 0, tone: i === n - 2 ? PLAIN : FAINT }); }); p.rect(0, 90, w, 10, { tone: BOLD, lean: 0 }); },
    // Three ideas, one chosen.
    bulbs: (p, w) => { field(p); for (let i = 0; i < 3; i++) { const x = w * (i + .5) / 3, o = i === 1 ? { tone: BOLD, lean: -1 } : {}; p.disc(x, 38, 30, o); p.rect(x - 13, 62, 26, 14, { ...o, gap: 0 }); p.rect(x - 11, 81, 22, 11, { ...o, lean: 0 }); } },
    hat: (p, w) => { field(p); const x = w * .5; p.poly([[x - 32, 80], [x + 12, 4], [x + 32, 80]], { tone: BOLD, lean: -1 }); p.rect(x - 56, 80, 112, 13, { tone: BOLD, lean: 0 }); [[.13, 36], [.29, 64], [.71, 36], [.87, 64]].forEach(([a, y]) => p.poly([...Array(8)].map((_, k) => { const r = k % 2 ? 9 : 27, t = k * Math.PI / 4 - Math.PI / 2; return [w * a + r * Math.cos(t), y + r * Math.sin(t)]; }), {})); },
    // A run of notes, and the one that leads somewhere else.
    notes: (p, w) => { field(p); along(w, 58, (x, i, n) => { const o = i === n - 2 ? { tone: BOLD, lean: -1 } : {}; p.rect(x + 5, 12, 9, 62, o); p.poly([[x + 14, 12], [x + 28, 24], [x + 28, 40], [x + 14, 30]], { ...o, gap: 0 }); p.disc(x - 2, 74, 15, { ...o, gap: 0 }); }); },
  };

  const M = { tone: BOLD, lean: -1 }; // the thing to look at
  const bag = (p, x, y, s, o) => { p.poly([[x - s * .42, y], [x + s * .42, y], [x + s * .5, y + s * 1.15], [x - s * .5, y + s * 1.15]], o); p.hole(x - s * .26, y + s * .28, s * .52, 4); return p.cut((X, Y) => Math.hypot(X - x, Y - y - s * .78) < s * .17); };
  const SCENES = {
    // Toby
    places: p => { p.window(0, 4, 100, 92, {}); p.rect(26, 14, 3, 80, { tone: FAINT, lean: 0 }); p.gear(14, 80, 11, M); p.gear(48, 38, 15, M); p.gear(78, 70, 18, M); },
    menus: p => { p.rect(0, 4, 46, 42, {}); [10, 21, 32].forEach((y, i) => p.hole(7, y, [30, 22, 30][i], 4)); p.fill((x, y) => { const a = Math.max(Math.abs(x - 77) - 11, 0), b = Math.max(Math.abs(y - 28) - 14, 0); return Math.hypot(a, b) <= 12; }, M); [18, 29, 40].forEach((y, i) => p.hole(64, y, [26, 26, 16][i], 4)); p.frame(0, 58, 60, 38, {}); [68, 80].forEach((y, i) => p.rect(9, y, [40, 28][i], 4, { lean: 0 })); p.rect(70, 60, 30, 36, { tone: BOLD, lean: 0 }); [68, 80].forEach(y => p.hole(76, y, 18, 4)); },
    keys: p => { p.frame(0, 14, 100, 74, { tone: FAINT }); const k = (x, y, w, o) => p.rect(x, y, w, 14, o || {}); for (let i = 0; i < 5; i++) k(9 + i * 17.2, 24, 13); k(9, 44, 28, M); k(41, 44, 14); k(59, 44, 14); k(77, 44, 14, M); k(9, 64, 14); k(27, 64, 46); k(77, 64, 14); },
    detour: p => { p.poly([[0, 28], [5, 6], [33, 6], [38, 28]], M); p.line([[44, 18], [90, 18], [90, 44], [12, 44], [12, 80], [28, 80]], 4.5, { lean: 0 }); p.poly([[28, 67], [46, 80], [28, 93]], { lean: 0, gap: 0 }); p.poly([[54, 58], [70, 58], [75, 65], [100, 65], [100, 98], [54, 98]], {}); p.hole(60, 74, 34, 2); },
    // A row of open tabs; one comes down and is kept, a card among the others.
    rest: p => { [0, 1, 2, 3].forEach(i => { if (i !== 1) p.rect(i * 26, 0, 22, 13, { tone: FAINT }); }); p.frame(26, 0, 22, 13, { tone: FAINT }); p.arrow([[37, 19], [37, 40]], 5, M); p.frame(0, 45, 100, 53, {}); [0, 1, 2].forEach(i => { p.rect(6 + i * 31, 53, 26, 16, i === 1 ? M : { tone: FAINT }); p.rect(6 + i * 31, 76, 26, 16, { tone: FAINT }); }); },
    // Votes, as bars under their names.
    votes: p => [268, 173, 106, 98].forEach((v, i) => p.rect(0, i * 25 + 9.5, v / 2.68, 11, { exact: true, tone: i ? PLAIN : BOLD, lean: i ? 1 : -1 })),
    calm: p => { p.rect(0, 13, 100, 32, { tone: BOLD, lean: 0 }); p.rect(0, 66, 53, 32, { lean: 1.7 }); },
    // One person, two designs, and the one they go for.
    choice: p => { const w = (x, o, bars) => { p.rect(x, 0, 64, 62, { ...o, tone: FAINT }); bars.forEach(([a, b, c, d]) => p.rect(x + a * 1.37, b * 1.32, c * 1.37, d * 1.32, o)); }; w(0, {}, [[4, 5, 12, 7], [20, 5, 9, 7], [33, 5, 9, 7], [4, 16, 20, 9], [28, 16, 14, 9], [4, 29, 9, 12], [17, 29, 25, 12]]); w(71, { tone: BOLD, lean: -1 }, [[4, 5, 10, 36], [18, 5, 24, 15], [18, 26, 24, 15]]); p.person(103, 78, 34, { tone: BOLD }); },
    // One stroke for each of the 1,009 changes.
    changes: p => p.fill((x, y, i, j) => j * p.cols + i < 1009, { tone: (x, y) => Math.floor(y / 100 * p.rows) * p.cols + Math.floor(x / 100 * p.cols) < 553 ? BOLD : FAINT, gap: 0 }),
    // Three ratings on a scale from one star up. What was lost since the first stays faint.
    rating: p => { const at = v => 80 - (v - 1) / 3.2 * 60; [4.2, 3.5, 4].forEach((v, i) => { const x = i * 36; p.rect(x, 20, 28, 60, { tone: FAINT }).rect(x, at(v), 28, 80 - at(v), { exact: true, tone: BOLD, lean: i === 1 ? -1 : 1 }); }); },
    // One control stands out, the rest go quiet.
    one: p => { p.window(0, 4, 100, 92, { tone: FAINT }); [28, 40, 52].forEach((y, i) => p.rect(9, y, [16, 12, 16][i], 4, { tone: FAINT })); [0, 1].forEach(j => [0, 1].forEach(i => p.rect(34 + i * 30, 56 + j * 18, 25, 13, { tone: FAINT }))); p.pill(44, 20, 47, 28, M); p.cut((x, y) => Math.abs(x - 67.5) < 2.4 && Math.abs(y - 34) < 9 || Math.abs(x - 67.5) < 9 && Math.abs(y - 34) < 2.4); },
    // Something arriving slowly.
    fade: p => [0, 1, 2].forEach(i => { const x = i * 35, o = [{ tone: FAINT }, {}, M][i]; p.rect(x, 14, 30, 72, o); p.hole(x + 6, 24, 18, 20).hole(x + 6, 51, 18, 4).hole(x + 6, 59, 12, 4).hole(x + 6, 70, 18, 8); }),
    words: p => { p.pill(0, 8, 100, 30, { tone: FAINT }); [[12, 24], [40, 14], [58, 30]].forEach(([x, w]) => p.hole(x, 19, w, 8)); p.line([[4, 40], [96, 6]], 4, {}); p.arrow([[30, 44], [30, 60]], 4, { lean: 0 }); p.pill(0, 64, 60, 30, M); p.hole(13, 75, 34, 8); },
    notes: p => { p.window(0, 4, 88, 74, {}); [26, 38, 50, 62].forEach((y, i) => p.rect(9, y, [22, 16, 22, 14][i], 4, { tone: FAINT })); p.rect(48, 34, 24, 14, {}); p.fill((x, y) => { const d = Math.hypot((x - 60) / 1.3, (y - 41) / .95); return d < 20 && d > 15.5; }, M); p.rect(46, 72, 54, 24, M); p.hole(54, 78, 38, 3).hole(54, 87, 24, 3); },
    proto: p => { p.window(0, 4, 100, 92, { tone: FAINT }); [9, 40, 71].forEach(x => p.rect(x, 24, 21, 14, { tone: FAINT })); p.frame(9, 48, 26, 28, { tone: FAINT }); p.poly([[26, 52], [66, 45], [71, 74], [31, 81]], {}); p.pointer(62, 60, 1.05, { tone: BOLD, lean: 0 }); },
    code: p => { p.window(0, 4, 100, 92, { tone: FAINT }); p.line([[31, 36], [15, 56], [31, 76]], 6.5, {}); p.line([[57, 32], [43, 80]], 6.5, M); p.line([[69, 36], [85, 56], [69, 76]], 6.5, {}); },
    // How much of everyone had 2.0, step by step.
    rollout: p => [5, 20, 30, 70, 85, 100].forEach((v, i) => p.rect(i * 17.2, 82 - v * .66, 14, v * .66, { exact: true, tone: v === 100 ? BOLD : PLAIN, lean: v === 100 ? -1 : 1 })),
    settle: p => p.fill(() => true, { lean: (x, y) => (noise(x, y) * 2 - 1) * 2.2 * Math.max(0, 1 - x / 72) ** .7, tone: x => x > 72 ? BOLD : PLAIN, gap: 0 }),
    // Two amounts side by side: data-v="before,after,most".
    pair: (p, t, el) => { const [a, b, m] = el.dataset.v.split(',').map(Number), A = a / m * 66, B = b / m * 66; p.rect(0, 84 - A, 45, A, { exact: true }); p.rect(55, 84 - B, 45, B, { exact: true, tone: BOLD, lean: -1 }); },

    // OHME!
    arrive: p => { p.window(0, 4, 100, 92, {}); p.rect(9, 26, 38, 8, {}).rect(9, 38, 28, 4, { tone: FAINT }).rect(9, 48, 24, 8, { lean: -1 }); bag(p, 72, 24, 34, {}); [9, 38, 67].forEach(x => p.rect(x, 70, 24, 17, { tone: FAINT })); },
    // The same page again, with the button she pressed marked.
    again: p => { p.window(0, 4, 100, 92, { tone: FAINT }); p.rect(9, 20, 38, 6, { tone: FAINT }); bag(p, 78, 20, 26, { tone: FAINT }); p.pill(9, 36, 54, 26, M); p.hole(20, 48, 30, 3); [9, 38, 67].forEach(x => p.rect(x, 74, 24, 13, { tone: FAINT })); p.pointer(48, 54, 1.25, { tone: BOLD, lean: 0, gap: 1.5 }); },
    mango: p => { const m = g => (x, y) => { const a = x - 47, b = y - 60, c = a * .85 + b * .53, d = -a * .53 + b * .85; return (c / 45) ** 2 + ((d - c * c / 260) / 31) ** 2 < g; }; p.fill(m(1), { tone: BOLD }); p.cut((x, y) => { const a = x - 47, b = y - 60, c = a * .85 + b * .53, d = -a * .53 + b * .85, e = ((c + 4) / 31) ** 2 + ((d + 2) / 19) ** 2; return e < 1 && e > .72 && d < -2 && c < 8; }); p.line([[36, 32], [38, 16]], 5, { tone: BOLD, lean: 0 }); p.fill((x, y) => { const a = (x - 42) * .94 - (y - 16) * .34, b = (x - 42) * .34 + (y - 16) * .94; return a > 0 && a < 50 && Math.abs(b) < 11 * Math.sin(a / 50 * Math.PI) && Math.abs(b) > .9; }, { lean: -1 }); },
    cart: p => { p.line([[1, 10], [15, 10], [30, 72], [88, 72]], 5.5, { tone: BOLD, lean: 0 }); p.poly([[23, 22], [100, 22], [89, 60], [32, 60]], {}); [[38, 41], [55, 57], [73, 73.5]].forEach(([a, b]) => p.cut((x, y) => Math.abs(x - a - (y - 22) / 38 * (b + 3 - a) * .3) < 1.6)); p.hole(20, 38, 80, 1); p.ring(40, 88, 9.5, 5.5, { tone: BOLD, lean: 0 }); p.ring(80, 88, 9.5, 5.5, { tone: BOLD, lean: 0 }); },
    sitemap: p => {
      const L = (a, b, c, d) => p.line([[a, b], [a, (b + d) / 2], [c, (b + d) / 2], [c, d]], 2.8, { lean: 0, gap: 0 });
      [11, 37, 63, 89].forEach((x, i) => { L(50, 20, x, 42); if (i !== 1) L(x, 58, x, 80); });
      p.rect(34, 2, 32, 18, { tone: BOLD }); [0, 26, 52, 78].forEach((x, i) => p.rect(x, 41, 22, 18, i === 3 ? { tone: BOLD, lean: -1 } : {})); [0, 52, 78].forEach((x, i) => p.rect(x, 80, 22, 18, i ? { tone: BOLD, lean: -1 } : {}));
    },
    direct: p => [10, 62].forEach((y, n) => { const o = { tone: n ? BOLD : PLAIN, lean: 1 }; p.rect(0, y, 32, 34, {}); p.rect(36, y + 13, 14, 8, { ...o, gap: 0 }).poly([[49, y + 5], [64, y + 17], [49, y + 29]], { ...o, gap: 0 }); p.rect(68, y, 32, 34, n ? { tone: BOLD, lean: -1 } : {}); }),
    base: p => { p.rect(14, 4, 72, 42, { lean: -1 }); p.rect(0, 52, 100, 44, { tone: BOLD }); },

    // Spotify
    middle: p => { p.disc(50, 50, 50, { tone: FAINT }); p.disc(50, 50, 33, { lean: -1 }); p.disc(50, 50, 17, { tone: BOLD, lean: 0 }); },
    three: p => { p.person(22, 34, 44, {}); p.person(75, 34, 44, {}); p.person(128, 34, 44, { tone: BOLD, lean: -1 }); },
    // One row of a playlist for each of the 33 songs.
    songs: p => { const w = p.cols > 80 ? 8 : 5; for (let k = 0; k < 33; k++) p.fill((x, y, a, b) => Math.floor(b / 4) === Math.floor(k / 11) && b % 4 < 3 && Math.floor(a / w) === k % 11 && a % w < w - 1, k < 22 ? { tone: BOLD, gap: 0 } : { tone: FAINT, lean: -1, gap: 0 }); },
    // How far each of them would let Spotify roam, from their settings: 52% and 93%.
    roam: p => { p.disc(32, 39, 20, {}); p.disc(32, 39, 7, { tone: BOLD, lean: 0 }); p.disc(105, 39, 39, {}); p.disc(105, 39, 7, { tone: BOLD, lean: 0 }); },
    gateway: p => { const a = (x, y) => Math.hypot(x - 52, y - 50) <= 38, b = (x, y) => Math.hypot(x - 98, y - 50) <= 38; p.fill(a, {}); p.fill(b, { lean: -1 }); p.fill((x, y) => a(x, y) && b(x, y), { tone: BOLD, lean: 0 }); },
    ways: p => { p.rect(6, 0, 54, 47, {}); p.disc(103, 24, 24, { lean: -1 }); p.poly([[36, 99], [67.5, 50], [99, 99]], { lean: 0 }); [[33, 24, 27], [103, 24, 27], [67.5, 82, 21]].forEach(([x, y, w]) => { p.cut((X, Y) => Math.hypot(X - x, Y - y) < w * .66); p.person(x, y - 3, w, { tone: BOLD, lean: 0 }); }); },

    // Sage Advice
    residence: p => { p.rect(8, 14, 84, 82, {}); p.rect(2, 8, 96, 7, { tone: BOLD, lean: 0 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if (j < 2 || i % 3 === 0) p.rect(16 + i * 19, 25 + j * 21, 11, 13, M); p.poly([[34, 68], [66, 68], [70, 75], [30, 75]], { tone: BOLD, lean: 0 }); p.rect(39, 78, 10, 18, { tone: BOLD, lean: 0 }).rect(51, 78, 10, 18, { tone: BOLD, lean: 0 }); },
    house: p => { p.rect(72, 10, 10, 26, {}); p.rect(16, 46, 68, 50, {}); p.poly([[2, 48], [50, 6], [98, 48]], M); p.rect(25, 60, 18, 18, M); p.cut((x, y) => Math.abs(x - 34) < 1.3 && y > 58 && y < 80); p.rect(56, 60, 17, 36, { tone: BOLD, lean: 0 }); p.cut((x, y) => Math.hypot(x - 69, y - 80) < 2.2); },
    ten: p => { [[9, 12], [29, 12], [49, 12], [9, 38], [29, 38], [49, 38]].forEach(([x, y]) => p.person(x, y, 19, {})); [9, 29].forEach(x => p.person(x, 64, 19, { tone: BOLD, lean: -1 })); [9, 29].forEach(x => p.person(x, 90, 19, { tone: FAINT, lean: 0 })); },
    shift: p => { p.frame(0, 4, 62, 92, {}); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (i !== 2 || j !== 1) p.rect(9 + i * 16.5, 15 + j * 18.5, 11.5, 12, { tone: FAINT }); p.rect(79, 8, 20, 20, M); p.line([[46, 41], [70, 29]], 4, { lean: 0 }); p.poly([[66, 21], [78, 25], [71, 36]], { lean: 0, gap: 0 }); },
    stairs: p => { p.poly([[30, 96], [30, 78], [47, 78], [47, 60], [64, 60], [64, 42], [81, 42], [81, 24], [100, 24], [100, 96]], {}); p.person(13, 74, 25, M); p.rect(1, 88, 25, 8, { ...M, gap: 0 }); },
    web: p => { p.frame(10, 8, 80, 62, {}); p.poly([[2, 78], [98, 78], [100, 90], [0, 90]], {}); p.hole(40, 80, 20, 3); p.person(42, 38, 38, M); p.rect(68, 18, 13, 16, { tone: FAINT }); },
    social: p => { p.person(15, 46, 36, {}); p.person(85, 46, 36, {}); p.person(50, 42, 58, M); },
    alone: p => { p.poly([[0, 46], [50, 4], [100, 46], [94, 52], [50, 15], [6, 52]], {}); p.fill((x, y) => y > 48 && y < 96 && (x > 11 && x < 15.5 || x > 84.5 && x < 89) || y > 91.5 && y < 96 && x > 11 && x < 89, { gap: 0 }); p.person(50, 58, 38, M); },
    carer: p => { p.person(78, 62, 38, {}); p.person(34, 38, 66, M); p.heart(34, 67, 11, { tone: FAINT, gap: 0 }); p.cut((x, y) => { const a = (x - 34) / 11 * 1.25, b = (67 - y) / 11 * 1.25 + .15; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 <= 0; }); },
    equal: p => { p.person(30, 34, 56, {}); p.person(105, 34, 56, M); [74, 88].forEach(y => p.rect(2, y, 131, 6.4, { tone: BOLD, lean: 0 })); },
    // Spotify, Sage Advice: one button, one job.
    once: p => { p.line([[4, 30], [24, 30], [66, 72], [84, 72]], 7, {}); p.line([[4, 72], [24, 72], [66, 30], [84, 30]], 7, M); p.poly([[80, 16], [100, 30], [80, 44]], { ...M, gap: 0 }); p.poly([[80, 58], [100, 72], [80, 86]], { gap: 0 }); },

    // Something new, just past what you know.
    edge: p => { p.disc(40, 58, 40, { tone: FAINT }); p.disc(40, 58, 24, {}); p.disc(40, 58, 9, { tone: BOLD, lean: 0 }); p.cut((x, y) => Math.hypot(x - 78, y - 28) < 24); p.note(72, 42, 38, M); },

    // A song handed from one person to another.
    friends: p => { p.person(22, 60, 42, {}); p.person(78, 60, 42, M); p.note(46, 34, 28, M); },

    // A cup of coffee: something they already do every day.
    habit: p => { p.fill((x, y) => y > 36 && y < 84 && Math.abs(x - 42) < 32 - Math.max(0, y - 66) ** 2 / 26, M); p.fill((x, y) => { const d = Math.hypot(x - 74, y - 54); return d < 18 && d > 10.5 && x > 71; }, M); p.rect(4, 89, 78, 6, { tone: BOLD, lean: 0 }); [26, 42, 58].forEach(u => p.line([...Array(9)].map((_, k) => [u + 4 * Math.sin(k / 8 * 6.3), 4 + k * 3]), 4.5, {})); },
    // One day at Bob's store, a picture for each step.
    playlist: p => { [12, 34, 56, 78].forEach((y, i) => { p.rect(0, y, 14, 12, i === 1 ? M : { tone: FAINT }); p.rect(20, y + 3, [44, 36, 50, 30][i], 5, i === 1 ? M : { tone: FAINT }); }); p.pointer(62, 40, 1.35, { tone: BOLD, lean: 0 }); },
    headphones: p => { p.fill((x, y) => { const d = Math.hypot(x - 50, y - 50); return y < 60 && d < 45 && d > 36; }, {}); p.rect(4, 54, 22, 38, M); p.rect(74, 54, 22, 38, M); },
    ended: p => { [10, 28, 46].forEach((y, i) => p.rect(0, y, [84, 64, 74][i], 6, { tone: FAINT })); p.rect(0, 74, 88, 5, {}); p.disc(88, 76, 11, M); },
    radio: p => { p.line([[24, 34], [78, 6]], 4, { lean: 0 }); p.rect(2, 32, 96, 60, {}); p.disc(30, 62, 20, M); p.cut((x, y) => { const d = Math.hypot(x - 30, y - 62); return d < 12 && d > 8.5; }); p.hole(58, 42, 32, 12); p.cut((x, y) => Math.hypot(x - 64, y - 74) < 6 || Math.hypot(x - 83, y - 74) < 6); },
    options: p => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) p.rect(i * 26, 4 + j * 24.5, 20, 17, { tone: (i + j * 3) % 4 ? FAINT : PLAIN }); p.cut((x, y) => Math.hypot(x - 46, y - 44) < 30 || near([[64, 62], [92, 90]], 18)(x, y)); p.glass(46, 44, 25, M); },
    shop: p => { p.rect(8, 40, 84, 56, {}); for (let i = 0; i < 6; i++) p.fill((x, y) => { const a = (x - 50) / (1 + (y - 8) / 160); return y > 8 && y < 38 && a > -42 + i * 14 && a < -42 + i * 14 + 14; }, { tone: i % 2 ? BOLD : FAINT, lean: 0, gap: 0 }); p.hole(18, 50, 34, 30); p.frame(18, 50, 34, 30, { tone: FAINT }, 2.4); p.rect(62, 50, 20, 46, M); p.hole(67, 60, 10, 6); },

    // Elizabeth's journey, then Brian's.
    stamp: p => { p.rect(6, 2, 88, 96, {}); for (let i = 0; i < 6; i++) { const u = 6 + i * 17.6, v = 2 + i * 19.2; p.cut((x, y) => Math.min(Math.hypot(x - u, y - 1), Math.hypot(x - u, y - 99), Math.hypot(x - 5, y - v), Math.hypot(x - 95, y - v)) < 5.4); } p.hole(20, 18, 60, 64); p.person(50, 44, 44, M); },
    asks: p => { p.person(22, 58, 42, M); p.person(80, 62, 36, {}); p.bubble(32, 4, 46, 24, -1, M); p.hole(40, 13, 30, 4); },
    event: p => { p.frame(4, 12, 92, 84, {}); p.rect(4, 12, 92, 14, { gap: 0 }); [26, 70].forEach(x => p.rect(x, 4, 5, 14, { lean: 0 })); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) p.rect(13 + i * 20, 35 + j * 20, 13, 11, i === 2 && j === 1 ? M : { tone: FAINT }); },
    street: p => { [[0, 30], [70, 30]].forEach(([x, w], i) => { p.poly([[x - 6, 60], [x + w / 2, 38], [x + w + 6, 60]], {}); p.rect(x, 62, w, 34, {}); p.hole(x + (i ? 15 : 5), 70, 9, 10); }); p.poly([[17, 48], [50, 14], [83, 48]], M); p.rect(26, 52, 48, 44, M); p.hole(43, 70, 14, 26); },
    online: p => { p.frame(10, 8, 80, 62, {}); p.poly([[2, 78], [98, 78], [100, 90], [0, 90]], {}); p.hole(40, 80, 20, 3); p.glass(45, 33, 14, M); },
    quits: p => { p.frame(10, 8, 80, 62, { tone: FAINT }); p.poly([[2, 78], [98, 78], [100, 90], [0, 90]], { tone: FAINT }); p.hole(40, 80, 20, 3); p.cross(50, 39, 15, 7, M); },
    family: p => { p.person(26, 58, 46, {}); p.person(78, 66, 34, {}); p.heart(56, 20, 17, M); },
    missing: p => { p.glass(42, 42, 40, M); p.person(42, 40, 32, { tone: FAINT }); },
    feed: p => { for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = i * 53, y = 4 + j * 24.5 - i * 6, o = (i + j) % 3 === 0 ? M : {}; p.disc(x + 8, y + 8, 8, o); p.rect(x + 20, y + 2, 26, 5, o); p.rect(x + 20, y + 13, 18, 5, o); } },
    send: p => { p.poly([[2, 46], [98, 6], [38, 62]], M); p.poly([[98, 6], [72, 90], [46, 66]], { tone: BOLD, lean: 1 }); p.poly([[36, 66], [44, 72], [36, 90]], {}); },
    inbox: p => { p.frame(4, 10, 74, 54, { tone: FAINT }); p.line([[8, 16], [41, 42], [74, 16]], 4, { tone: FAINT, gap: 0 }); p.glass(62, 60, 21, M); },
    withdraws: p => { p.person(36, 54, 62, { tone: FAINT }); p.frame(56, 4, 44, 30, {}, 5); p.cross(78, 19, 5, 4.5, {}); p.poly([[60, 34], [74, 34], [60, 48]], { gap: 0 }); },

    // Pages of information, and the person it came from.
    who: p => { for (let j = 0; j < 8; j++) p.rect(0, j * 12.6, [100, 92, 100, 84, 100, 95, 88, 100][j], 7, { tone: FAINT }); p.person(50, 44, 74, { tone: BOLD, lean: -1 }); },
    apart: p => [0, 1, 2, 3].forEach(i => p.person(40 + i * 84, 36, 79, i === 3 ? { tone: BOLD, lean: -1 } : {})),
    // Two amounts as bars, on one scale.
    share: p => { p.rect(58, 4, 121, 40, { exact: true }); p.rect(58, 56, 220, 40, { exact: true, tone: BOLD, lean: -1 }); },
    beneath: p => { p.rect(0, 0, 100, 26, { lean: 0 }); p.rect(0, 33, 100, 67, { tone: BOLD, lean: (x, y) => (noise(x, y) * 2 - 1) * 2 }); },
    answer: p => { p.rect(0, 6, 52, 28, {}); p.poly([[8, 34], [22, 34], [8, 44]], { gap: 0 }); p.rect(20, 50, 80, 36, { tone: BOLD, lean: -1 }); p.poly([[78, 86], [92, 86], [92, 98]], { tone: BOLD, lean: -1, gap: 0 }); },
    tablet: p => { p.frame(12, 2, 76, 96, {}, 5); p.rect(23, 13, 54, 26, M); p.cut((x, y) => inside([[28, 37], [42, 21], [50, 30], [57, 24], [72, 37]])(x, y)); [45, 54, 63].forEach((y, i) => p.rect(23, y, [54, 46, 54][i], 4, { tone: FAINT })); p.rect(23, 73, 24, 10, {}).rect(53, 73, 24, 10, {}); },
    chat: p => { p.bubble(0, 6, 66, 32, -1, {}); p.hole(9, 15, 46, 4).hole(9, 24, 30, 4); p.bubble(32, 52, 68, 32, 1, M); [50, 66, 82].forEach(x => p.cut((X, Y) => Math.hypot(X - x, Y - 68) < 4.2)); },
    // The same bar, day after day, and then one a step higher.
    nudge: p => { p.frame(4, 12, 92, 84, {}); p.rect(4, 12, 92, 14, { gap: 0 }); [26, 70].forEach(x => p.rect(x, 4, 5, 14, { lean: 0 })); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if (j < 2 || i < 2) p.rect(13 + i * 20, 35 + j * 20, 13, 11, { tone: FAINT }); p.disc(66, 78, 17, M); p.cut((x, y) => near([[57, 78], [64, 85], [75, 71]], 4.5)(x, y)); },
    path: p => { p.line([[50, 94], [50, 54], [82, 40], [82, 26]], 7, { tone: FAINT }); p.line([[50, 54], [18, 40], [18, 22]], 8, M); p.poly([[2, 26], [18, 4], [34, 26]], { ...M, gap: 0 }); p.poly([[72, 26], [82, 11], [92, 26]], { tone: FAINT, gap: 0 }); p.disc(50, 90, 9, { tone: BOLD, lean: 0 }); },
    tidy: p => { p.pill(0, 10, 46, 22, M); p.hole(12, 19, 22, 4); p.pill(56, 10, 44, 22, {}); p.cut((x, y) => Math.hypot(x - 88, y - 21) < 7.5); p.frame(2, 54, 40, 40, {}); p.line([[11, 74], [20, 83], [34, 62]], 6, M); p.disc(78, 74, 21, { tone: FAINT }); p.fill((x, y) => x < 77 && Math.hypot(x - 78, y - 74) <= 21, { tone: BOLD, lean: 0 }); },
    more: p => { p.frame(0, 4, 62, 58, { tone: FAINT }); p.rect(8, 14, 24, 8, { tone: FAINT }); p.cut((x, y) => x > 17 && y > 19 && x < 83 && y < 82); p.frame(19, 21, 62, 58, {}); p.rect(27, 32, 20, 8, {}); p.rect(38, 38, 62, 58, M); p.hole(46, 47, 46, 13).hole(46, 67, 20, 4).hole(46, 76, 20, 4).hole(73, 67, 19, 17); },
    // The wand's star.
    brand: p => p.poly([...Array(10)].map((_, i) => { const r = i % 2 ? 20 : 48, a = i * Math.PI / 5 - Math.PI / 2; return [50 + r * Math.cos(a), 52 + r * Math.sin(a)]; }), { tone: BOLD }),
    // The figures that stand beside a section's text. They are wider than tall, so x runs past 100.
    row: p => { p.frame(0, 3, 40, 92, { tone: FAINT }); for (let i = 0; i < 7; i++) p.rect(8, 13 + i * 11, [22, 16, 24, 18, 24, 14, 20][i], 5, i === 4 ? M : {}); p.arrow([[46, 48], [62, 48]], 4.5, { lean: 0 }); p.frame(68, 3, 57, 92, { tone: FAINT }); [0, 1, 2, 3].forEach(i => p.rect(75 + i * 11.5, 14, 8, 11, i === 1 ? M : {})); [0, 1].forEach(j => [0, 1].forEach(i => p.rect(75 + i * 23, 36 + j * 26, 19, 19, { tone: FAINT }))); },
    crowd: p => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) p.person(12 + i * 20.2, 11 + j * 25, 18, i < 2 && j > 1 ? M : i > 3 && j < 2 ? { tone: BOLD, lean: 1 } : { tone: FAINT }); },
    marked: p => { p.frame(0, 2, 88, 96, { tone: FAINT }); [[0, 60], [0, 68], [12, 44], [0, 66], [0, 52], [12, 54], [0, 68], [0, 40]].forEach(([x, w], i) => p.rect(9 + x, 11 + i * 10.4, w, 5, [2, 5, 6].includes(i) ? M : {})); [[31, 13], [63, 17]].forEach(([y, h]) => { p.line([[80, y + h / 2], [98, y + h / 2]], 2.6, { lean: 0, gap: 0 }); p.rect(99, y - 2, 26, h + 4, M); }); },
    chair: p => { p.fill((x, y) => { const a = Math.max(Math.abs(x - 62.5) - 24, 0), b = Math.max(18 - y, 0); return y < 62 && Math.hypot(a, b) < 14; }, {}); [20, 105].forEach(u => { p.fill((x, y) => Math.abs(x - u) < 13 && y > 50 && y < 88 || Math.hypot(x - u, y - 48) < 15, { tone: PLAIN, lean: 0 }); }); p.rect(35, 54, 55, 16, M); p.rect(35, 73, 55, 15, {}); [28, 97].forEach(u => p.rect(u - 4, 90, 8, 8, { tone: BOLD, lean: 0 })); },
    distil: p => { for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) p.rect(1 + i * 14, 2 + j * 11, 10, 7, (i * 5 + j * 3) % 7 < 2 ? M : { tone: FAINT }); [21, 62.5, 104].forEach(x => { p.arrow([[x, 37], [x, 53]], 4.5, { lean: 0 }); p.person(x, 70, 36, M); }); },
    blocked: p => { [[14, 15], [111, 15], [14, 85], [111, 85]].forEach(([x, y]) => { p.line([[62.5 + (x - 62.5) * .38, 50 + (y - 50) * .38], [62.5 + (x - 62.5) * .74, 50 + (y - 50) * .74]], 5, { tone: PLAIN, lean: 0 }); p.cross(x, y, 10, 7, {}); }); p.person(62.5, 46, 36, M); },
    outside: p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; p.person(42 + 33 * Math.cos(a), 47 + 36 * Math.sin(a), 22, {}); } p.person(110, 47, 30, M); },
    clock: p => { const on = (x, y) => Math.hypot(x - 62.5, y - 50) < 47, late = (x, y) => { const a = (Math.atan2(x - 62.5, 50 - y) + 6.283) % 6.283; return a < 1.75; }; p.fill((x, y) => on(x, y) && !late(x, y), {}); p.fill((x, y) => on(x, y) && late(x, y) && Math.hypot(x - 62.5, y - 50) > 4, { ...M, gap: 1 }); },
    room: p => { [2, 19, 66, 83].forEach((y, i) => { p.rect(0, y, 14, 13, { tone: FAINT }); p.rect(20, y + 4, [70, 54, 62, 74][i], 5, {}); }); p.rect(26, 38, 20, 20, M); p.rect(53, 41, 72, 5, M); p.rect(53, 51, 44, 5, M); },
    // Six blades, and how far they stand open.
    aperture: p => [[41, 9], [129, 27]].forEach(([u, open], n) => { p.disc(u, 43, 40, { tone: n ? PLAIN : PLAIN, lean: 1 }); const at = k => [open * Math.cos(k * Math.PI / 3), open * Math.sin(k * Math.PI / 3)]; for (let k = 0; k < 6; k++) { const [a, b] = at(k), [c, d] = at(k + 1), l = Math.hypot(c - a, d - b), v = 80 / l; p.cut(near([[u + a, 43 + b], [u + a + (c - a) * v, 43 + b + (d - b) * v]], 2.6)); } const hex = [...Array(6)].map((_, k) => at(k)).map(([a, b]) => [u + a, 43 + b]); p.cut(inside(hex)); p.poly(hex.map(([x, y]) => [u + (x - u) * .86, 43 + (y - 43) * .86]), { tone: BOLD, lean: 0 }); }),
    skim: p => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) bag(p, 15 + i * 31.6, 6 + j * 48, 29, i === 2 && j ? M : { tone: i + j * 4 > 6 ? FAINT : PLAIN }); },
    scan: p => { const s = 7.4, Q = ['111011', '101001', '110110', '011011', '100101', '110111']; Q.forEach((r, j) => [...r].forEach((c, i) => { if (+c) p.fill((x, y) => x >= i * s && x < (i + 1) * s && y >= 28 + j * s && y < 28 + (j + 1) * s, { gap: 0 }); })); p.arrow([[50, 50], [66, 50]], 4.5, { lean: 0 }); p.frame(73, 1, 50, 97, {}, 4); bag(p, 98, 28, 36, M); },
    // One stroke for each month a request waited.
    wait: (p, t, el) => p.fill((x, y, i, j) => j * p.cols + i < +el.dataset.m, { tone: BOLD, gap: 0 }),
  };

  // The paper: a soft grain, tiled over every plate.
  function grain() {
    const c = document.createElement('canvas'); c.width = c.height = 220; const k = c.getContext('2d');
    for (let n = 0; n < 5200; n++) { k.fillStyle = Math.random() > .5 ? 'rgb(255 255 255 / .03)' : 'rgb(0 0 0 / .018)'; k.fillRect(Math.random() * 220, Math.random() * 220, 1 + Math.random() * 3, 1.2); }
    document.documentElement.style.setProperty('--grain', `url(${asImage(c)})`);
  }

  // The request chart counts months, so it is set in whole strokes: 68 across,
  // or 36 to a row on a phone.
  function fit(el) {
    if (el.dataset.scene !== 'wait' || !el.parentElement.clientWidth) return [];
    const w = document.querySelector('.hero')?.offsetWidth || document.querySelector('.bevel')?.offsetWidth || innerWidth, wide = innerWidth >= 900, k = wide ? (el.closest('li').clientWidth - 48) / 2 / 408 : Math.min(w / 330, 1.3), cols = wide ? 68 : 36, rows = wide ? 1 : Math.ceil(el.dataset.m / 36);
    el.style.aspectRatio = 'auto'; el.style.width = cols * k * 6 + 'px'; el.style.height = rows * k * 14.4 + 'px';
    return [cols, rows];
  }

  function draw(el, t = 1) {
    const [across, down] = fit(el), w = el.clientWidth, h = el.clientHeight, print = PRINTS[el.dataset.print]; if (!w) return;
    // Coming back to a chapter finds its drawings as they were left.
    const same = `${w}x${h}x${innerWidth}x${devicePixelRatio}`; if (el.done === same) return; el.done = same;
    // A sliver of space is better left empty.
    if (print) { el.style.visibility = h < 60 ? 'hidden' : ''; if (h < 60) return; }
    const canvas = el.querySelector('canvas') || el.appendChild(document.createElement('canvas')), dpr = Math.min(devicePixelRatio || 1, 2);
    const cols = across || (print ? Math.round(w / 3.4) : +(innerWidth >= 900 && el.dataset.wideCols || el.dataset.cols) || Math.round(Math.max(w / (w > 400 ? 5 : 4.2), Math.min(40, w / 2)))), rows = down || Math.max(1, Math.round(cols * .43 * h / w)), p = painter(cols, rows, print || 'wide' in el.dataset ? w / h : 1), cw = w / cols, ch = h / rows;
    if (print) print(p, w / h * 100, h); else SCENES[el.dataset.scene](p, t, el);
    // Every figure in the rollout sits just above its own bar.
    if (el.dataset.scene === 'rollout') for (const tag of el.querySelectorAll('.tag.n')) {
      const i = Math.round(parseFloat(tag.style.getPropertyValue('--x')) / 100 * cols), j = p.cells.findIndex((q, k) => q && k % cols === i);
      if (j >= 0) tag.style.top = Math.floor(j / cols) / PARTS * ch - tag.offsetHeight / 2 - 2 + 'px';
    }
    // Make room for the words.
    const box = el.getBoundingClientRect();
    if (!['pair', 'rollout', 'share'].includes(el.dataset.scene)) for (const tag of el.querySelectorAll('.tag')) {
      tag.style.margin = '';
      const z = box.width / w || 1, r = tag.getBoundingClientRect(), L = (r.left - box.left) / z, R = (r.right - box.left) / z, T = (r.top - box.top) / z, B = (r.bottom - box.top) / z;
      const at = x => p.cells[Math.floor((T + B) / 2 / ch * PARTS) * cols + Math.floor(x / cw)], within = L > cw && R < w - cw && at(L - cw) && at(R + cw);
      const size = parseFloat(getComputedStyle(tag).fontSize), padX = within ? size * .42 : 8, padY = within ? size * .14 : 3;
      const i0 = Math.max(0, Math.floor((L - padX) / cw)), i1 = el.dataset.scene === 'calm' ? cols : Math.min(cols, Math.ceil((R + padX) / cw)), j0 = Math.max(0, Math.floor((T - padY) / ch)), j1 = Math.min(rows, Math.ceil((B + padY) / ch));
      for (let j = j0 * PARTS; j < j1 * PARTS; j++) for (let i = i0; i < i1; i++) p.cells[j * cols + i] = null;
      // The gap is cut in whole strokes, so a word set among them moves to its middle.
      if (within) tag.style.margin = `${(j0 + j1) / 2 * ch - (T + B) / 2}px 0 0 ${(i0 + i1) / 2 * cw - (L + R) / 2}px`;
    }
    canvas.width = w * dpr; canvas.height = h * dpr;
    const c = canvas.getContext('2d'), css = getComputedStyle(el), thin = Math.max(.9, cw * .25); c.scale(dpr, dpr);
    for (const tone of [FAINT, PLAIN, BOLD]) {
      c.strokeStyle = tone === BOLD ? css.getPropertyValue('--mark') : css.color; c.globalAlpha = [.34, .8, 1][tone]; c.lineWidth = thin * [1, 1, 2][tone]; c.beginPath();
      // Drawn by hand: no two strokes stand or reach quite the same.
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (let a = 0, b; a < PARTS; a = b) {
        const q = p.cells[(j * PARTS + a) * cols + i]; b = a + 1; if (!q || q.tone !== tone) continue;
        while (b < PARTS) { const n = p.cells[(j * PARTS + b) * cols + i]; if (!n || n.tone !== tone || n.lean !== q.lean) break; b++; }
        if (b - a < 2) continue;
        const loose = noise(i, j) - .5, d = (q.lean + loose * .34) * cw * .4, x = (i + .5 + loose * .16) * cw, at = v => [x + d * (1 - 2 * v), (j + .08 + .84 * v + (noise(j, i) - .5) * .05) * ch];
        c.moveTo(...at(a / PARTS)); c.lineTo(...at(b / PARTS));
      }
      c.stroke();
    }
    if (print) return;
    const first = Math.max(0, Math.floor(p.cells.findIndex(q => q) / cols / PARTS)) * ch + ch * .08;
    let end = p.cells.length; while (end && !p.cells[end - 1]) end--;
    let ink = cols; p.cells.forEach((q, k) => { if (q && k % cols < ink) ink = k % cols; }); el.ink = ink * cw;
    trim(el, first, h - Math.ceil(end / cols / PARTS) * ch);
    if (!line(el, first, Math.ceil(end / cols / PARTS) * ch)) level(el, first);
  }

  // Empty rows above and below a drawing would add to the gap round it. In a row
  // of drawings they stay, so the captions line up.
  function trim(el, over, under) {
    if (el.closest('li')) { if (el.dataset.scene !== 'wait') el.style.left = innerWidth >= 900 && !el.querySelector('.tag') ? -(el.ink || 0) + 'px' : ''; return; }
    const box = el.getBoundingClientRect(), z = box.width / el.offsetWidth || 1;
    for (const tag of el.querySelectorAll('.tag')) { const r = tag.getBoundingClientRect(); over = Math.min(over, (r.top - box.top) / z); under = Math.min(under, (box.bottom - r.bottom) / z); }
    el.style.marginBottom = -under + 'px'; el.dataset.over = over;
  }

  // On a wide page everything sits on one set of lines, as far apart as the lines of
  // the text. A drawing beside a title starts at the tops of its capitals, and what
  // comes under the drawing starts on the next line down that leaves it room.
  function line(el, over, end) {
    const title = innerWidth >= 900 && (el.closest('.side') ? el.closest('.beat') : el.parentElement.querySelector(':scope > .beat'))?.querySelector('h2'); if (!title || el.closest('li')) return false;
    const say = el.parentElement.querySelector(':scope > .say'); if (say?.querySelector('.big')) { el.style.marginTop = -over + 'px'; el.style.marginBottom = ''; return true; }
    const box = el.getBoundingClientRect(), z = box.width / el.offsetWidth || 1;
    for (const tag of el.querySelectorAll('.tag')) { const r = tag.getBoundingClientRect(); over = Math.min(over, (r.top - box.top) / z); end = Math.max(end, (r.bottom - box.top) / z); }
    // The ink, not its box, starts on the column's edge and ends just above the caption.
    let left = box.width / z; for (const tag of el.querySelectorAll('.tag')) left = Math.min(left, (tag.getBoundingClientRect().left - box.left) / z);
    const cells = el.ink || 0; left = Math.max(0, Math.min(left, cells));
    el.style.marginTop = -over + 'px'; el.style.marginBottom = end - el.offsetHeight + 'px'; el.style.left = -left + 'px'; return true;
  }

  // A drawing beside its title starts level with the tops of the title's capitals.
  function level(el, first) {
    const say = el.parentElement.querySelector(':scope > .say'), words = say?.firstElementChild; if (el.closest('.side')) { el.style.marginTop = -el.dataset.over + 'px'; return; } if (!words || el.parentElement.matches('.many')) return;
    el.style.marginTop = ''; const box = el.getBoundingClientRect(), z = box.width / el.offsetWidth || 1;
    if (innerWidth < 600 || box.left < say.getBoundingClientRect().right - 4) { el.style.marginTop = -el.dataset.over + 'px'; return; }
    el.style.marginTop = '0px'; const now = el.getBoundingClientRect(), size = e => parseFloat(getComputedStyle(e).fontSize) * z;
    const range = document.createRange(); range.selectNodeContents(words); const line = range.getClientRects()[0], cap = line.top + line.height / 2 - size(words) * parseFloat(getComputedStyle(words).getPropertyValue('--cap'));
    const top = Math.min(now.top + first * z, ...[...el.querySelectorAll('.tag')].map(g => g.getBoundingClientRect().top + size(g) * .2));
    el.style.marginTop = (cap - top) / z + 'px';
  }

  const all = [...document.querySelectorAll('.art')]; if (!all.length) return;
  grain();
  const watch = new ResizeObserver(list => list.forEach(e => draw(e.target)));
  Promise.race([document.fonts.load('600 40px ' + getComputedStyle(document.documentElement).getPropertyValue('--face'), 'Aa'), new Promise(r => setTimeout(r, 2000))]).catch(() => 0).then(() => all.forEach(el => watch.observe(el)));
})();
