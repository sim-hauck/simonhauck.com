// The film every card is printed on. One tile of fine grain lies over the whole
// card, lettering included, and some cards carry a hairline streak or two. The
// landing page and heroes draw it (card.js); cards in the page wear it in CSS.
(() => {
  const N = 512, tile = document.createElement('canvas'); tile.width = tile.height = N;
  const c = tile.getContext('2d'), all = c.createImageData(N, N), d = all.data;
  for (let o = 0; o < d.length; o += 4) { const n = Math.random() + Math.random() - 1; d[o] = d[o + 1] = d[o + 2] = n > 0 ? 255 : 0; d[o + 3] = Math.abs(n) * (n > 0 ? 22 : 20); }
  c.putImageData(all, 0, 0);
  for (let n = 0; n < 420; n++) { const s = .7 + Math.random() * .9; c.fillStyle = `rgb(255 255 255 / ${.05 + Math.random() * .09})`; c.fillRect(Math.random() * N, Math.random() * N, s * (Math.random() > .7 ? 3 : 1), s); }
  // The same words always give the same streaks, so a card and the page it opens
  // match. Most cards have none, no card has two, and they stay
  // faint enough never to be taken for part of a drawing.
  // Hairlines, WIDE of a page pixel, and kept off the edges, where the lens would
  // stretch them.
  const dice = seed => {
    let h = 2166136261; for (const s of seed) h = Math.imul(h ^ s.charCodeAt(0), 16777619);
    const next = () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 | 0; const v = Math.imul(h ^ h >>> 13, 3266489917); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
    next(); return next;
  };
  const WIDE = .6, streaks = seed => {
    const next = dice(seed), luck = next(), count = luck < .6 ? 0 : 1;
    return Array.from({ length: count }, () => { const long = next() > .65, from = long ? 0 : next() * .55; return { x: .14 + next() * .72, from, to: long ? 1 : from + .25 + next() * .4, a: .045 + next() * .03 }; });
  };
  // What the reader's glass has picked up differs from visit to visit, but not from
  // page to page.
  let visit = Math.random(); try { visit = sessionStorage.film ??= visit; } catch {}
  const home = document.body.classList.contains('home');
  // On the landing page most cards carry a streak, over the picture side.
  const crossing = (seed, tall) => { const next = dice(seed + visit); if (next() > .72) return []; const long = next() > .5, from = long ? 0 : next() * .35; return [{ x: tall ? .16 + next() * .68 : .57 + next() * .34, from, to: long ? 1 : from + .4 + next() * .25, a: .09 + next() * .04 }]; };
  // A hair: a short thread that curls one way and then a little the other. Points
  // from its own middle, for a length of 1.
  const curl = next => {
    let way = next() * 6.3, x = 0, y = 0; const bend = (next() > .5 ? 1 : -1) * (1.6 + next() * 3.4), turn = .45 + next() * .4, back = next() * .9, at = [[0, 0]];
    for (let i = 0; i < 28; i++) { way += bend * (i / 28 < turn ? 1 : -back) / 28; x += Math.cos(way) / 28; y += Math.sin(way) / 28; at.push([x, y]); }
    const mx = at.reduce((s, p) => s + p[0], 0) / 29, my = at.reduce((s, p) => s + p[1], 0) / 29; return at.map(p => [p[0] - mx, p[1] - my]);
  };
  const DARK = '24 16 12', PALE = '255 250 240';
  window.Film = {
    streaks,
    // Over a drawn card. u is one page pixel's worth of card.
    print(k, W, H, u, seed, light, { tall, cut }) { // cut: where the plain side ends and the dark one begins
      const p = k.createPattern(tile, 'repeat'), s = Math.max(1, u * .62); p.setTransform(new DOMMatrix().scale(s)); k.save(); k.globalAlpha = 1; k.fillStyle = p; k.fillRect(0, 0, W, H);
      // Where that is thinner than one pixel of the drawing, it fades instead.
      const wide = Math.max(1, Math.round(WIDE * u)), thin = Math.min(1, WIDE * u);
      if (home) light = false; // it lies over the dark side
      for (const l of home ? crossing(seed, tall) : streaks(seed)) { const g = k.createLinearGradient(0, l.from * H, 0, l.to * H), on = `rgb(${light ? '70 48 24' : '255 255 255'} / ${l.a * thin})`, off = on.replace(/[\d.]+\)$/, '0)'); if (l.from) g.addColorStop(0, off); g.addColorStop(l.from ? .15 : 0, on); g.addColorStop(l.to < 1 ? .8 : 1, on); if (l.to < 1) g.addColorStop(1, off); k.fillStyle = g; k.fillRect(Math.round(l.x * W), l.from * H, wide, (l.to - l.from) * H); }
      const next = dice('hair' + seed + visit);
      if (next() < .62 && seed !== 'simon hauck') { // never by the name
        // It can land anywhere, words and picture alike.
        const x = .06 + next() * .88, y = .06 + next() * .88, long = (tall ? 34 + next() * 26 : 46 + next() * 44) * u, w = .8 * u, a = (.34 + next() * .14) * Math.min(1, w);
        k.lineWidth = Math.max(1, w); k.lineCap = k.lineJoin = 'round'; k.beginPath(); for (const [p, q] of curl(next)) k.lineTo(x * W + p * long, y * H + q * long);
        k.globalCompositeOperation = 'multiply'; k.strokeStyle = `rgb(${DARK} / ${a})`; k.stroke();
        // On the dark side it's pale, but still shows dark where it crosses something bright.
        if ((tall ? y : x) > cut) { k.globalCompositeOperation = 'screen'; k.strokeStyle = `rgb(${PALE} / ${a})`; k.stroke(); }
      }
      k.restore();
    },
  };
  // A drawing as a short address. Written out in full inside the styles it would run
  // to half a million letters, read again for every card on every change.
  window.asImage = canvas => { const [, data] = canvas.toDataURL().split(','), raw = atob(data), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); return URL.createObjectURL(new Blob([bytes], { type: 'image/png' })); };
  document.documentElement.style.setProperty('--film', `url(${asImage(tile)})`);
  const dots = devicePixelRatio || 1, unit = innerWidth < 900 ? innerWidth / 330 : innerWidth * .89 / 860, hair = Math.max(1, Math.round(WIDE * unit * dots)) / dots;
  document.querySelectorAll('.case .plate:not(.intro), .case .said, .case .act > *').forEach((card, i) => {
    if (card.matches('.act > *')) return; // product screens stay clean
    const on = card.matches('.cream, .is') ? '70 48 24' : '255 255 255', at = streaks('film' + document.title + i + card.textContent.trim().slice(0, 40));
    // And on about one card in three, a hair.
    const next = dice('hair' + document.title + i + visit), caught = next() < .34 ? (() => {
      const long = 34 + next() * 40, w = Math.ceil(long * 1.1), path = curl(next).map(([a, b]) => `${(w / 2 + a * long).toFixed(1)} ${(w / 2 + b * long).toFixed(1)}`).join('L');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}"><path d="M${path}" fill="none" stroke="rgb(${card.matches('.cream') ? DARK : PALE})" stroke-opacity="${(.3 + next() * .12).toFixed(2)}" stroke-width=".8" stroke-linecap="round"/></svg>`;
      return [`url("data:image/svg+xml,${encodeURIComponent(svg)}") ${(4 + next() * 92).toFixed(1)}% ${(4 + next() * 92).toFixed(1)}% / ${w}px no-repeat`];
    })() : [];
    if (at.length || caught.length) card.style.setProperty('--streaks', caught.concat(at.map(l => `linear-gradient(transparent ${l.from * 100}%, rgb(${on} / ${l.a.toFixed(3)}) ${(l.from + (l.from ? .06 : 0)) * 100}% ${(l.to - (l.to < 1 ? .06 : 0)) * 100}%, transparent ${l.to * 100}%) ${(l.x * 100).toFixed(1)}% 0 / ${hair}px 100% no-repeat`)).join(', '));
  });
  // Photos and sketches that sit straight on the black can have one too, over both.
  // Product screens never do. They fade at
  // each end, since there's no card edge to run off.
  document.querySelectorAll('.case .body > section > .frame').forEach((box, i) => {
    if (!box.querySelector('img[src*="sage/lobby"], img[src*="sage/notes"], img[src*="sage/themes"]')) return;
    const at = streaks('black' + document.title + i + box.textContent.trim().slice(0, 40)); if (!at.length) return;
    box.classList.add('worn'); box.style.setProperty('--streaks', at.map(l => `linear-gradient(transparent ${l.from * 100}%, rgb(255 255 255 / ${l.a.toFixed(3)}) ${(l.from + .08) * 100}% ${(l.to - .08) * 100}%, transparent ${l.to * 100}%) ${(l.x * 100).toFixed(1)}% 0 / ${hair}px 100% no-repeat`).join(', '));
  });
})();
