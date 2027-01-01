// The gallery. One card for each project. The same glass
// lens as on the landing page is set down on a card, and that project's pictures slide in
// under it, one at a time. The page itself is just the pictures, one screen each;
// this draws what the lens sees.
(() => {
  const canvas = document.querySelector('#glass'), main = document.querySelector('main'), shots = [...document.querySelectorAll('.stop')], covers = [...document.querySelectorAll('.covers button')], gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) { document.body.classList.add('plain'); return; }
  // A phone may take the graphics away, from a page left in the background for one. Once they're back, start over.
  gl.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); gl.canvas.addEventListener('webglcontextrestored', () => location.reload());
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;
  const names = covers.map(b => b.querySelector('b').textContent);
  let lamp = document.documentElement.classList.contains('came') ? 0 : 1, going = 1; // the light on the cards, for leaving and arriving

  const program = (vs, fs, uniforms) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, '#version 300 es\n' + src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    return { p, u: Object.fromEntries(uniforms.map(n => [n, gl.getUniformLocation(p, n)])) };
  };
  // One picture: at is its middle and half its size, in pixels from the top left.
  const flat = program(`in vec2 a; uniform vec4 at; uniform vec2 res; uniform float flip; out vec2 d; void main(){ d=a*(at.zw+1.); vec2 p=(at.xy+d)/res*2.-1.; gl_Position=vec4(p.x,p.y*flip,0.,1.); }`,
    `precision highp float; in vec2 d; out vec4 o; uniform vec4 at; uniform sampler2D tex; uniform float r, alpha;
    void main(){ vec2 q=abs(d)-at.zw+r; float s=length(max(q,0.))+min(max(q.x,q.y),0.)-r; o=vec4(texture(tex,d/at.zw*.5+.5).rgb,1.)*smoothstep(.6,-.6,s)*alpha; }`, ['at', 'res', 'flip', 'tex', 'r', 'alpha']);
  // A hairline streak in the film. It lightens what's dark and darkens what's light, so it shows on both.
  const hair = program(`in vec2 a; uniform vec4 at; uniform vec2 res; uniform float flip; out float y; void main(){ y=a.y*.5+.5; vec2 p=(at.xy+a*at.zw)/res*2.-1.; gl_Position=vec4(p.x,p.y*flip,0.,1.); }`,
    `precision highp float; in float y; out vec4 o; uniform vec2 ends; uniform float alpha; void main(){ float f=mix(1.,smoothstep(0.,.14,y),ends.x)*mix(1.,smoothstep(1.,.8,y),ends.y); o=vec4(vec3(alpha*f),0.); }`, ['at', 'res', 'flip', 'ends', 'alpha']);
  // The glass, the same as on the landing page (lens.js): the picture is dragged
  // outwards near the edge and splits into colour, with a little light on top.
  const glass = program(`in vec2 a; uniform vec4 at; uniform vec2 res; out vec2 d; void main(){ d=a*(at.zw+2.); vec2 p=(at.xy+d)/res*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); }`,
    `precision highp float; in vec2 d; out vec4 o; uniform vec4 at; uniform sampler2D tex, worn; uniform float rad, rim, unit, sway, bend, glint, stir, swell; uniform vec2 seed, drag;
    float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
    vec3 film(vec3 c, vec2 q, float keep){ float v=length(q)*.7071; return c*(1.-.17*keep*smoothstep(.3,1.05,v))+vec3(1.,.97,.9)*.03*(1.-smoothstep(0.,.72,v)); }
    // On some moves the whole picture slips out of register too: a little
    // more in some patches than others, gone at rest.
    // Red and blue are pushed apart by the result; its length is about 0 to 1.
    vec2 slip(vec2 q){
      vec2 w=vec2(sin(q.y*2.3+seed.x+1.4*sin(q.x*1.7+seed.y)),sin(q.x*2.1+seed.y+1.3*sin(q.y*1.9-seed.x)));
      return stir*mix(w,q*1.3,.7)*mix(.12,1.,smoothstep(.15,1.1,length(q)))*(.4+.6*smoothstep(.15,.9,.5+.5*sin(q.x*2.7+q.y*1.6+seed.y*1.7+seed.x)));
    }
    // While the lens travels, the side it is leaving dims, and its colour slips a
    // little. drag is which way, and how fast, 0 to 1.
    float tail(vec2 q){ float k=length(drag); return k<.004?0.:k*smoothstep(-.15,1.05,dot(q,-drag)/k); }
    // Flat colour has no edges to split, so it takes on a faint sheen instead.
    vec3 sheen(vec2 q){ return 1.+.055*max(min(stir,1.4),1.4*swell)*sin(vec3(0.,2.1,4.2)+q.x*2.4+1.3*sin(q.y*1.8+seed.x)+seed.y); }
    // As the glass comes down it magnifies: the middle swells, straight lines bow
    // outwards, and it all eases flat once the glass is resting.
    vec2 bulge(vec2 d, vec2 q){ return d*swell*.15*(1.-q.x*q.x)*(1.-q.y*q.y); }
    vec3 look(vec2 p, float lod){ return textureLod(tex,p/at.zw*.5+.5,lod).rgb; }
    void main(){
      vec2 hs=at.zw; float sd=box(d,hs,rad); if(sd>1.) discard;
      vec2 n=normalize(vec2(box(d+vec2(1.,0.),hs,rad)-box(d-vec2(1.,0.),hs,rad),box(d+vec2(0.,1.),hs,rad)-box(d-vec2(0.,1.),hs,rad))+1e-5);
      float t=1.-clamp(-sd/rim,0.,1.), D=.75*t*t*(.8+.5*(bend-1.05)), fold=t*t*bend, lod=1.6*fold;
      float lag=tail(d/hs); vec2 pull=lag>0.?normalize(drag)*lag*lag:vec2(0.);
      vec2 z=slip(d/hs), w=bulge(d,d/hs), b=d-n*rim*D-w, ca=n*rim*.34*fold+w*.09+z*rim*.13-pull*rim*.16;
      vec3 c=vec3(look(b-ca,lod).r,look(b,lod).g,look(b+ca,lod).b);
      c=film(c*sheen(d/hs),d/hs,.35*(1.-.45*fold))*(1.-.36*lag);
      float turn=bend*(.62+.38*sin(atan(d.y,d.x)*2.-.9));
      c=mix(c,c.r>max(c.g,c.b)?c.gbr:c.brg,.85*turn*smoothstep(.47,.96,t));
      float s=dot(normalize(d+1e-4),vec2(cos(sway),sin(sway))), lit=pow(max(0.,s),5.)+.5*pow(max(0.,-s),7.);
      vec3 tint=mix(vec3(.72,.82,1.),vec3(1.,.86,.95),.5+.5*sin(atan(d.y,d.x)*2.+sway));
      c+=tint*(.13*(1.+1.4*glint)*pow(t,12.)*lit+.42*(1.+.6*glint)*lit*smoothstep(1.6*unit,.2*unit,abs(sd+.8*unit)));
      vec4 used=texture(worn,d/hs*.5+.5); c=c*(1.-used.a)+used.rgb;
      float a=smoothstep(.7,-.7,sd); o=vec4(c*a,a);
    }`, ['at', 'res', 'tex', 'worn', 'rad', 'rim', 'unit', 'sway', 'bend', 'glint', 'stir', 'swell', 'seed', 'drag']);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(.043, .047, .055, 1);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), most = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; };
  // The glass itself: its thickness, and what years of use have left on it (wear.js).
  gl.activeTexture(gl.TEXTURE1); const used = texture(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0);
  const seen = texture(), buffer = gl.createFramebuffer(); // what the lens is looking at

  const pics = shots.map(el => { const img = el.querySelector('img'); return { el, img, tex: null, of: names.indexOf(el.dataset.of), name: el.dataset.name, long: 'long' in el.dataset, ratio: +img.getAttribute('width') / +img.getAttribute('height') }; });
  function fill(p, img) {
    p.tex ??= texture(); gl.bindTexture(gl.TEXTURE_2D, p.tex);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // Pictures are only fetched once they're needed, or when there's nothing else to do.
  const load = p => p.loading ??= (p.img.loading = 'eager', p.img.decode().catch(() => 0).then(() => { if (p.img.naturalWidth && !p.sharp) fill(p, p.img); wake(); }));
  // The picture under the glass and its neighbours are swapped for full size
  // copies once things are still, and swapped back when they're far away.
  function sharpen(i) {
    pics.forEach((p, k) => {
      const near = Math.abs(k - i) <= 1 && p.of === open;
      if (near && !p.full && p.img.dataset.full) { p.full = new Image(); p.full.src = p.img.dataset.full; p.full.decode().then(() => { p.ready = true; wake(); }, () => { p.full = null; }); }
      if (near && p.ready && !p.sharp && Math.max(p.full.width, p.full.height) <= most) { fill(p, p.full); p.sharp = true; }
      if (!near && p.sharp && Math.abs(k - i) > 2) { fill(p, p.img); p.sharp = p.ready = false; p.full = null; }
    });
  }

  // Each project has its own row of notches in the bar, one for each
  // picture, or for each song, whose two pages share a name.
  const bars = names.map((n, k) => {
    const nav = document.createElement('nav'), row = document.createElement('ul'), own = pics.filter((p, i) => p.of === k && !(pics[i - 1]?.of === k && pics[i - 1].name === p.name)); nav.className = 'legend'; nav.setAttribute('aria-label', n); nav.style.visibility = 'hidden';
    row.append(...own.map(() => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; li.append(b); return li; })); nav.append(row); main.after(nav);
    const mark = notches(nav, own.map(p => p.name), i => fly(stops.findIndex(s => s.pic === pics.indexOf(own[i])))); row.id = 'stops' + k; nav.querySelector('.now').setAttribute('aria-controls', row.id);
    return { nav, mark: i => mark(own.findIndex(p => p.name === pics[i].name)) };
  });

  // Back, out and on, in the strip under the glass (legend.js).
  const pager = tools('Gallery', { all: 'All projects', step: way => step(way), zoom: () => fly(V.up > .5 ? -1 : kept) }); main.after(pager.nav);
  let kept = 0;
  function told(up, i) { if (up) kept = i; pager.set(up, i, stops.map(s => pics[s.pic].name), names[open]); }

  const layer = document.querySelector('.covers');

  // Every picture in the open project, small, inside the glass: down the side when the
  // lens is wide, and below when it's tall. Under them, or in the strip below the
  // glass, a line that says what you're looking at.
  const line = document.createElement('p'); line.className = 'saying'; const words = document.createElement('span'); line.append(words, widen(() => look())); main.after(line);
  // Under a moving picture, how far through it is; drag it to look for a moment. Over
  // it, while it's stopped, the pause sign, which sets it going again.
  const reel = document.createElement('div'), seek = document.createElement('input'), halt = document.createElement('button'); reel.className = 'reel'; reel.append(halt, seek); line.before(reel);
  Object.assign(seek, { type: 'range', min: 0, max: 1, step: .001, value: 0 }); seek.setAttribute('aria-label', 'Place in the video');
  halt.type = 'button'; halt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  const timed = p => { const v = p.clip, at = v.duration ? v.currentTime / v.duration : 0; seek.value = at; seek.style.setProperty('--at', at * 100 + '%'); reel.classList.toggle('held', !!p.held); halt.setAttribute('aria-label', p.held ? 'Play the video' : 'Pause the video'); };
  const rails = names.map((n, k) => {
    const nav = document.createElement('nav'), own = pics.filter(p => p.of === k); nav.className = 'rail'; nav.setAttribute('aria-label', n + ', all pictures'); nav.style.visibility = 'hidden';
    nav.append(...own.map(p => { const b = document.createElement('button'), i = document.createElement('img'); b.type = 'button'; b.setAttribute('aria-label', p.el.dataset.say); i.alt = ''; b.classList.toggle('long', p.long); i.decoding = 'async'; i.loading = 'lazy'; i.src = p.img.getAttribute('src'); b.append(i); b.onclick = () => { const at = pics.indexOf(p); if (stops[Math.round(V.pos)].pic !== at) fly(stops.findIndex(s => s.pic === at)); }; return b; }));
    line.before(nav); return { nav, own };
  });
  function lay() {
    const { vw, vh, w, h, snug, rim, line: edge, bar } = V, { nav, own } = rails[open], n = own.length, odd = n % 2, wide = w > h * 1.15, x0 = (vw - w) / 2, y0 = vh / 2 + bar - h / 2, gap = snug ? 6 : 8;
    let view, box, cell, cols, high = c => c * .64;
    if (wide && !snug) {
      // On a computer: what it is, at the top right, and the small cards under it. The
      // cards start below the longest line in the set, so they never move.
      const W = Math.round(Math.min(230, Math.max(150, vw * .125))), left = w - edge - W, top = rim + 24, said = line.cloneNode(true); said.style.cssText = `width:${W}px;visibility:hidden`; line.after(said);
      const tall = Math.max(...own.map(p => { said.firstChild.textContent = p.el.dataset.say; return said.offsetHeight; })); said.remove();
      cols = 2; const rows = Math.ceil((n + (n > 12 ? odd : 0)) / 2), from = top + tall + 18;
      cell = Math.min(60, ((h - from - rim - 14 + gap) / rows - gap) / .64); box = [left, from, 2 * cell + gap]; view = [0, 0, left - 32, h];
    } else if (wide) {
      // A long set runs in pairs, so the last row or the first stays on its own.
      cols = n > 12 ? 2 : 1; const rows = Math.ceil((n + (cols === 2 ? odd : 0)) / cols), most = h - 2 * (rim + (snug ? 14 : 30));
      cell = Math.min(cols === 2 ? 76 : 104, ((most + gap) / rows - gap) / .64); const W = cols * cell + (cols - 1) * gap, H = rows * (high(cell) + gap) - gap, right = 24;
      // On a phone held sideways the words stand between the picture and the small cards.
      box = [w - right - W, (h - H) / 2, W]; view = [0, 0, w - right - W - 186, h];
    } else {
      const W = w - 2 * edge, flat = own.filter(p => !p.long), need = Math.min(h * .56, flat.length ? Math.max(...flat.map(p => (w - 2 * (rim + (snug ? 6 : 34))) / p.ratio)) + rim + 34 : h * .56);
      let H; for (cols = Math.min(3, n); ; cols++) { cell = (W - gap * (cols - 1)) / cols; if (cols === 2) cell = Math.min(cell, W * .4); H = Math.ceil(n / cols) * (high(cell) + gap) - gap; if (H <= h - need - 64 - edge - 16 || cols === 8) break; }
      box = [edge, h - edge - 14 - H, W]; view = [0, 0, w, h - edge - 14 - H - 62];
    }
    V.view = view; V.wide = wide;
    nav.style.cssText = `left:${x0 + box[0]}px;top:${y0 + box[1]}px;width:${Math.ceil(box[2]) + 1}px;gap:${gap}px;--cell:${cell}px;--cols:${cols}`; nav.classList.toggle('odd', wide && cols === 2 && !!odd && n > 12);
    
    line.style.cssText = wide && !snug ? `left:${x0 + box[0]}px;top:${y0 + rim + 24}px;width:${w - edge - box[0]}px` : wide ? `left:${x0 + view[2] + 12}px;top:${y0 + h / 2}px;width:150px;translate:0 -50%;white-space:normal;text-align:left;font-size:14px;line-height:1.3` : `left:${x0 + edge}px;top:${y0 + view[3] + 10}px;line-height:44px`;
  }

  // Some pictures move: a recording of someone using the page. It plays only while
  // its picture is under the glass, and stays on the frame it reached after that.
  let rolling = -1;
  const frame = (p, map) => {
    if (!p.live) { p.live = texture(); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    gl.bindTexture(gl.TEXTURE_2D, p.live); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, map ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p.clip); if (map) gl.generateMipmap(gl.TEXTURE_2D);
  };
  function roll(i, resume) {
    if (i === rolling) return;
    const was = pics[rolling]; rolling = i;
    if (was?.clip) { was.clip.pause(); if ('again' in was.img.dataset) { if (!resume) { gl.deleteTexture(was.live); was.live = null; } } else if (was.live) frame(was, true); }
    const p = pics[i], src = p?.img.dataset.clip; if (!src || still.matches) return;
    if (!p.clip) { const v = p.clip = document.createElement('video'); v.muted = v.loop = v.playsInline = true; p.held = false; fetch(src).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.currentTime = +p.img.dataset.at; if (rolling === i) { rolling = -1; roll(i); } }, () => {}); return; }
    if (!p.clip.src) return;
    const v = p.clip, next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(show) : requestAnimationFrame(show);
    function show() { if (rolling !== i || v.paused) { p.waiting = false; return; } if (v.readyState > 1) { frame(p); timed(p); if (!ticking && !flying) draw(shown); } next(); }
    if (!resume && 'again' in p.img.dataset) { v.currentTime = +p.img.dataset.at; p.held = false; } // its opening is the best part, so it runs from the top each time
    if (!p.held) v.play().catch(() => {});
    timed(p);
    if (!p.waiting) { p.waiting = true; v.paused ? p.waiting = false : next(); }
  }
  // A click on a moving picture stops it, and another sets it going again.
  function hold(p) { if (!p.clip) return false; p.held = !p.clip.paused; if (p.held) p.clip.pause(); else { const i = rolling; rolling = -1; roll(i, true); } timed(p); return true; }
  const reeled = () => pics[rolling]?.clip?.src ? pics[rolling] : null;
  halt.onclick = () => { const p = reeled(); if (p) hold(p); };
  seek.oninput = () => { const p = reeled(), v = p?.clip; if (!v?.duration) return; v.onseeked ??= () => { if (v.paused && rolling === pics.indexOf(p)) { frame(p); if (!ticking && !flying) draw(shown); } }; v.currentTime = Math.min(seek.value * v.duration, v.duration - .05); seek.style.setProperty('--at', seek.value * 100 + '%'); };

  let V, open = 0, stops = [], shown = null, ticking = false, last = 0, glint = 0, flying = false;
  function measure() {
    const vw = document.documentElement.clientWidth, vh = shots.find(s => s.offsetHeight).offsetHeight, dpr = Math.min(devicePixelRatio || 1, 2), snug = vw < 900;
    // The same piece of glass as on every other page: see lens.js.
    const side = snug ? 6 : Math.max(vw * .056, (vw - 1560) / 2), top = snug ? 50 : 86, foot = snug ? 4 : 16, view = snug ? innerHeight : vh, w = vw - side * 2, h = view - top - foot, rad = snug ? 48 : Math.min(116, Math.max(80, vh * .125));
    V = { vw, vh, dpr, snug, w, h, rad, rim: snug ? 14 : 30, deep: view, bar: top + h / 2 - vh / 2, peek: snug ? 0 : 46, spots: [], lead: document.querySelector('.empty').offsetHeight / vh };
    const line = V.line = snug ? Math.min(56, Math.max(22, vw * .057)) : Math.min(104, Math.max(56, vw * .052, rad * .6)), tall = vw < 700 && innerHeight >= innerWidth;
    // The cards, as on the landing page: each the shape of the lens, two across.
    const cols = 2, gap = tall ? 7 : 8, low = 8, rows = Math.ceil(covers.length / cols), room = vh - top - V.peek - (snug ? 40 : 48), cw = Math.floor(Math.min((w - line * 2) * (tall ? .86 : snug ? .8 : .62) / cols - gap, (room - low * (rows - 1)) / rows * w / h) * dpr) / dpr, ch = Math.round(cw * h / w * dpr) / dpr;
    Object.assign(V, { cw, ch, full: w / cw, drop: (top + (vh - V.peek - top) / 2) - (vh / 2 + V.bar) });
    covers.forEach((b, k) => {
      const at = V.spots[k] = [(k % cols - (cols - 1) / 2) * (cw + gap), (Math.floor(k / cols) - (rows - 1) / 2) * (ch + low)]; b.style.cssText = `width:${cw}px;height:${ch}px;transform:translate(${vw / 2 + at[0] - cw / 2}px,${vh / 2 + V.bar + V.drop + at[1] - ch / 2}px)`;
      const words = { name: names[k], about: b.querySelector('span').textContent };
      faces[k] = [cw, w].map((wide, n) => { const c = new OffscreenCanvas(Math.round(wide * dpr), Math.round((n ? h : ch) * dpr)); drawCard(c.getContext('2d'), b, art[k], words, c.width, c.height, { tall, scale: c.width / w, pad: line }); const f = { tex: faces[k]?.[n].tex }; fill(f, c); return f; });
    });
    set();
    canvas.width = vw * dpr; canvas.height = canvas.offsetHeight * dpr; document.body.style.setProperty('--line', side + line + 'px');
    V.W = Math.round(w * dpr); V.H = Math.round(h * dpr);
    gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wear(V.w, V.h, V.rad, V.rim, dpr)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, seen); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, V.W, V.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, seen, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    been = null; draw(shown ?? scrollY / vh);
  }
  const art = [], faces = [];
  // Where the lens can be set down in the open project: once on most pictures, and
  // several times on the way down a long page. The other projects leave the page.
  function set() {
    lay(); const { snug, rim, view } = V, vh = view[3], left = V.wide && !snug ? V.line : rim + 6, inX = V.wide ? view[2] - left : view[2] - 2 * (rim + (snug ? 6 : 34)), inY = vh - (V.wide ? 2 : 1) * (rim + (snug ? 10 : 24)); V.mid = [V.wide ? left + inX / 2 : view[2] / 2, V.wide ? vh / 2 : vh - inY / 2]; stops = [];
    document.querySelectorAll('.stop.more').forEach(e => e.remove());
    pics.forEach((p, i) => {
      p.el.classList.toggle('off', p.of !== open); if (p.of !== open) return;
      p.w = p.long ? Math.min(inX, 860) : Math.min(inX, inY * p.ratio); p.h = p.w / p.ratio; const over = p.h - inY, n = over > 1 ? Math.ceil(over / (inY * .82)) + 1 : 1; let after = p.el;
      for (let k = 0; k < n; k++) {
        if (k) { const e = document.createElement('div'); e.className = 'stop more'; after.after(e); after = e; }
        stops.push({ pic: i, el: after, at: n > 1 ? inY / 2 + over * k / (n - 1) - p.h / 2 : 0 }); // from the picture's middle
      }
    });
    for (const set of [bars, rails]) set.forEach((b, k) => { if (k !== open) b.nav.style.visibility = 'hidden'; });
  }
  // One picture on a W by H view: its middle and size in page pixels.
  function put(tex, x, y, w, h, r, W, H, flip, alpha = 1, whole) {
    const { dpr } = V; x *= dpr; y *= dpr; let hw = w * dpr / 2, hh = h * dpr / 2; if (!tex) return;
    if (whole) { x = Math.round(x - hw) + hw; y = Math.round(y - hh) + hh; } // whole pixels, so the small ones stay sharp
    if (x + hw < 0 || y + hh < 0 || x - hw > W || y - hh > H) return;
    gl.useProgram(flat.p); gl.uniform2f(flat.u.res, W, H); gl.uniform1f(flat.u.flip, flip); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform4f(flat.u.at, x, y, hw, hh); gl.uniform1f(flat.u.r, r * dpr); gl.uniform1f(flat.u.alpha, alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // A rare, faint streak lies across a photo and the black around it, and moves with
  // them. Product screens and the board, with its project names, stay clean.
  const worn = new Map(), marks = s => worn.get(s.el) ?? worn.set(s.el, s.el.dataset.of === 'Songs' ? Film.streaks('gallery' + s.el.querySelector('img').alt) : []).get(s.el);
  function scratch(list, cx, cy, w, h, W, H, flip, alpha) {
    if (alpha < .01 || !list.length) return; const { dpr, vw } = V, wide = Math.max(1, Math.round(.6 * (vw < 900 ? vw / 330 : vw * .89 / 860) * dpr));
    gl.useProgram(hair.p); gl.uniform2f(hair.u.res, W, H); gl.uniform1f(hair.u.flip, flip); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR);
    for (const l of list) { const x = Math.round(cx + (l.x - .5) * w) + wide / 2, deep = (l.to - l.from) * h; gl.uniform4f(hair.u.at, x, cy + (l.from - .5) * h + deep / 2, wide / 2, deep / 2); gl.uniform2f(hair.u.ends, l.from ? 1 : 0, l.to < 1 ? 1 : 0); gl.uniform1f(hair.u.alpha, l.a * alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // Each picture rests under the glass for a moment before the next one comes.
  const place = s => { const f = Math.max(0, s - V.lead), i = Math.floor(f); return Math.min(stops.length - 1, i + ease(clamp((f - i - .08) / .84))); };
  // Now and then a move knocks the colour out of register: about one in four, never
  // two in a row, and never the same strength or place. Lifting the lens off the
  // sheet, or back onto it, always does, and harder. It never bends or moves the
  // picture, and the middle barely changes, so it can't make anyone queasy.
  // It comes in as the lens sets off and outlasts the move, so the picture lands
  // a little out of register and then pulls into focus.
  // It swells and fades like something with weight: slow to start, slow to stop.
  let slipped = 0, speed = 0;
  const slip = (to, dt) => {
    const w = to > slipped ? .013 : .022, x = slipped - to, a = (speed + w * x) * dt, e = Math.exp(-w * dt);
    slipped = Math.max(0, to + (x + a) * e); speed = (speed - w * a) * e;
    if (to < .01 && slipped < .012) slipped = speed = 0;
  };
  // Putting the glass down is one movement: the bend follows how high the glass is,
  // so it builds, eases away and is flat the moment the glass touches.
  const near = t => t < 1 ? Math.sin(Math.PI * ease(t) ** 1.5) : 0;
  let swell = 0;
  const swells = (to, dt, slow = 200) => { swell += (to - swell) * (1 - Math.exp(-dt / slow)); if (swell < .002) swell = 0; };
  let seed = [0, 0], loose = 0; const reseed = lift => { loose = lift ? 1 + Math.random() * .1 : loose || Math.random() > .36 ? 0 : .65 + Math.random() * .1; seed = [Math.random() * 6.3, Math.random() * 6.3]; };
  // Which way the lens is travelling, from where it was a frame ago. Eased, so it
  // comes on as the lens sets off and lets go as it settles.
  let drag = [0, 0], been = null, then = 0;
  function follow(x, y) {
    const now = performance.now(), dt = clamp(now - then, 1, 50), to = been && !still.matches ? [x - been[0], y - been[1]].map(v => Math.abs(v) > .5 ? 0 : v / dt * 420) : [0, 0], fast = Math.hypot(...to), k = 1 - Math.exp(-dt / (fast > Math.hypot(...drag) ? 90 : 240));
    drag = drag.map((v, i) => v + (to[i] / Math.max(1, fast) - v) * k); if (!fast && Math.hypot(...drag) < .008) drag = [0, 0];
    been = [x, y]; then = now;
  }
  // Normally the scroll says where we are. In flight, all of it is given. up: 0 is
  // all the cards, 1 is a picture under the glass. On the way the lens comes down on
  // the card, and before it has quite landed the picture slides in after it.
  function draw(s, flight) {
    const { vw, vh, dpr, w, h } = V, up = V.up = flight ? flight.up : clamp(s / V.lead), rise = clamp(up / .62), into = ease(clamp((up - .56) / .44)), cy = V.cy = vh / 2 + V.bar, go = ease(rise), pos = flight ? flight.pos : Math.min(stops.length - 1, place(s));
    const a = stops[flight ? flight.from : Math.floor(pos)], b = stops[flight ? flight.to : Math.min(stops.length - 1, Math.ceil(pos))], part = flight ? flight.part : pos % 1, other = a.pic !== b.pic;
    const home = [0, -V.drop], pan = V.pan = [0, 1].map(k => mix(home[k], V.spots[open][k], flight ? flight.pan : ease(clamp(up * 2)))), zoom = V.full ** go, slide = going * -.3 * (1 - lamp) * (+document.documentElement.style.getPropertyValue('--way') || 1), fall = (V.deep + 14 + h / 2 - cy) * (1 - rise) ** 2 / zoom, off = V.off = !flight ? 0 : flight.pull === undefined ? flight.off ?? 0 : flight.pull - fall, ly = V.ly = cy + fall + off;
    V.up = up; V.pos = pos;
    const now = stops[flight ? flight.to : Math.round(pos)], shownBar = clamp(up * 5 - 3.4), bar = bars[open];
    bar.nav.style.opacity = shownBar; bar.nav.style.visibility = shownBar ? 'visible' : 'hidden'; bar.mark(now.pic);
    const there = clamp(into * 2.5 - 1.5), rail = rails[open], see = there * there; rail.nav.style.opacity = line.style.opacity = see; rail.nav.style.visibility = line.style.visibility = see ? 'visible' : 'hidden';
    const film = !flight && !other && see > .9 && now.pic === rolling && reeled(); reel.classList.toggle('on', !!film);
    if (film) { const at = `left:${(vw - w) / 2 + V.mid[0] - film.w / 2}px;top:${cy - h / 2 + V.mid[1] - now.at - film.h / 2}px;width:${film.w}px;height:${film.h}px`; if (reel.dataset.at !== at) reel.style.cssText = reel.dataset.at = at; }
    if (words.textContent !== shots[now.pic].dataset.say) words.textContent = shots[now.pic].dataset.say;
    if (V.told !== now.pic) { V.told = now.pic; rail.own.forEach((p, k) => pics[now.pic] === p ? rail.nav.children[k].setAttribute('aria-current', 'true') : rail.nav.children[k].removeAttribute('aria-current')); }
    if (!flight) { const settled = up > .98 && part < .02; if (settled) sharpen(now.pic); roll(settled ? now.pic : other && part >= .02 || up < .9 ? -1 : rolling); }
    told(flight ? flight.goal : up > .5, stops.indexOf(now)); layer.style.visibility = up > .02 ? 'hidden' : '';
    // From one picture to the next the lens just travels sideways: the next comes in
    // from the right as the last goes out, or from the left on the way back.
    const bare = 1 - clamp(rise * 4 - 3), low = (ly - cy) * zoom, half = s => pics[s.pic].w / 2, way = Math.sign(stops.indexOf(b) - stops.indexOf(a)), step = way * (w / 2 + Math.max(half(a), half(b)) + 12);
    const enter = (1 - into) * (w + 12), W = V.W, H = V.H, mx = w / 2, my = h / 2;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.viewport(0, 0, W, H); gl.clearColor(.064, .066, .07, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    // The open card leaves to the left; the ones on its right part the other way.
    if (into < 1) covers.forEach((_, k) => put(faces[k][1].tex, mx + (V.spots[k][0] - pan[0] - slide * V.cw) * zoom + into * (w + 12) * (V.spots[k][0] > V.spots[open][0] + 1 ? 1 : -1), my + (V.spots[k][1] - pan[1]) * zoom - low, V.cw * zoom, V.ch * zoom, 6 * Math.min(zoom, 2), W, H, 1, lamp));
    // Pictures keep to their own part of the glass, clear of the small ones.
    if (there) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, Math.round(mix(w, V.view[2], there) * dpr), Math.round(mix(h, V.view[3], there) * dpr)); }
    for (const [s, x, amount] of other ? [[a, -part * step, 1], [b, (1 - part) * step, 1]] : [[a, 0, 1]]) {
      const p = pics[s.pic], X = V.mid[0] + x + enter, at = other ? s.at : mix(a.at, b.at, part); if (into > 0) put(p.live ?? p.tex, X, V.mid[1] - at, p.w, p.h, V.snug ? 6 : 14, W, H, 1, lamp);
      if (into > 0) scratch(marks(s), X * dpr, H / 2, W, H, W, H, 1, amount * lamp);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, seen); gl.generateMipmap(gl.TEXTURE_2D);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(.043, .047, .055, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (bare > .004) covers.forEach((_, k) => put(faces[k][0].tex, vw / 2 + V.spots[k][0] - pan[0] - slide * V.cw, cy + V.spots[k][1] - pan[1], V.cw, V.ch, 6, canvas.width, canvas.height, -1, bare * lamp, true));
    gl.useProgram(glass.p); gl.bindTexture(gl.TEXTURE_2D, seen); const u = glass.u; gl.uniform1i(u.worn, 1);
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform4f(u.at, vw / 2 * dpr, ly * dpr, V.w / 2 * dpr, h / 2 * dpr);
    gl.uniform1f(u.rad, V.rad * dpr); gl.uniform1f(u.rim, V.rim * dpr); gl.uniform1f(u.unit, dpr); gl.uniform1f(u.glint, Math.abs(glint)); gl.uniform1f(u.stir, slipped); gl.uniform1f(u.swell, swell); follow(pan[0] / V.cw + (other ? part * way : 0), pan[1] / V.ch + (other ? 0 : mix(a.at, b.at, part) / h)); gl.uniform2f(u.drag, ...drag); gl.uniform2f(u.seed, seed[0] + pos * .15, seed[1] + up * .15); gl.uniform1f(u.sway, -2.2 + pos * .09 - (1 - rise) * .3 + glint * .3);
    gl.uniform1f(u.bend, 1.05 + (still.matches ? 0 : .5 * (flight ? Math.sin(Math.PI * flight.part) : clamp(Math.abs(scrollY / vh - s) * 4))));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Set the lens down on one stop, or lift it off to see all the cards (-1).
  // Leaving for another page, or arriving from one (see lens.js).
  const light = (to, time, start = performance.now(), from = lamp) => new Promise(done => requestAnimationFrame(function step(now) { const t = clamp((now - start) / time); lamp = mix(from, to, ease(t)); if (!flying) draw(shown ?? scrollY / V.vh); if (t < 1) requestAnimationFrame(step); else done(); }));
  window.lift = () => { if (!V || flying) return new Promise(r => setTimeout(r, 380)); going = -1; const up = V.up > .5; if (up) fly(-1, 600); return Promise.all([light(0, up ? 480 : 400), up && new Promise(r => setTimeout(r, 620))]); };
  window.lower = () => { flying = false; going = 1; light(1, 500); };
  function fly(to, lifting, back) {
    if (flying || !V) return;
    const out = to < 0, land = () => { flying = false; glint = 0; scrollTo({ top: out ? 0 : stops[to].el.offsetTop, behavior: 'instant' }); draw(shown = scrollY / V.vh); wake(); };
    const down = !out && V.up < .1; if (still.matches) return land();
    const { up, pos, off } = V, from = up > .1 || out ? clamp(Math.round(pos), 0, stops.length - 1) : to, next = out ? from : to, goal = out ? 0 : 1, across = up > .9 && !out;
    const time = lifting ?? (back ? 380 : across ? 860 : 1300), start = performance.now(); let then = start;
    flying = true; reseed(out || up < .1); roll(-1);
    requestAnimationFrame(function step(now) {
      const t = clamp((now - start) / time), r = ease(t); if (down) { swell = near(t); slipped = .75 * swell * loose; speed = 0; } else if (back) { swell *= 1 - r; slip(0, Math.max(0, now - then)); } else { slip(+(t < .7) * loose, Math.max(0, now - then)); swells(t < .6 ? out ? .6 : .2 : 0, Math.max(0, now - then)); } then = now; glint = Math.sin(Math.PI * t) ** 2 * (out || next < from ? -1 : 1);
      if (t === 1 && !lifting) return land();
      const u = mix(up, goal, r);
      draw(0, { from, to: next, off: off * (1 - r), goal: !out, part: from === next ? 0 : r, pos: mix(from, next, r), up: u, pan: ease(clamp(u * 2)) });
      if (t < 1) requestAnimationFrame(step);
    });
  }
  // Open a project's card. Its first picture has to be there before the lens sets off.
  async function unfold(k) {
    if (flying) return; if (k !== open) { open = k; kept = 0; set(); }
    const own = pics.filter(p => p.of === k), ready = load(own[0]); own.forEach(load);
    await Promise.race([ready, new Promise(r => setTimeout(r, 1500))]); if (open === k && V.up < .1) fly(0);
  }
  // Pulled down by its top edge, the lens keeps under the finger (legend.js). off is how
  // far that is from where it would be on its own way out.
  window.pull({
    top: () => V && !flying && V.up > .98 ? V.cy - V.h / 2 : -1, start: () => { flying = true; reseed(true); roll(-1); },
    move: d => {
      const at = Math.round(V.pos), up = 1 - Math.sqrt(clamp(d / (V.deep + 14 + V.h / 2 - V.cy))); if (!still.matches) { swell = .5 * clamp((1 - up) * 1.5); slipped = swell * loose; }
      draw(0, { from: at, to: at, goal: true, part: 0, pos: at, up, pan: ease(clamp(up * 2)), pull: d });
    },
    end: out => { flying = false; fly(out ? -1 : Math.round(V.pos), undefined, !out); }
  });
  function tick(now) {
    if (flying) { ticking = false; return; }
    const to = scrollY / V.vh, dt = Math.min(Math.max(0, now - last), 100); last = now;
    shown = shown === null || still.matches ? to : shown + (to - shown) * (1 - Math.exp(-dt / 95));
    if (Math.abs(to - shown) < .0005) shown = to;
    const pull = still.matches ? 0 : clamp((to - shown) * 4, -1, 1); if (pull && !glint) reseed(Math.min(shown, to) < V.lead - .002); glint += (pull - glint) * (1 - Math.exp(-dt / (Math.abs(pull) > Math.abs(glint) ? 140 : 380)));
    if (!pull && Math.abs(glint) < .004) glint = 0;
    slip(Math.max(Math.min(1, Math.abs(pull) * 2) * loose, 0), dt);
    if (still.matches) swell = 0; else if (V.up < .98 && V.up > .02 && to > shown) swells(Math.sin(Math.PI * V.up ** 1.5), dt, 50); else swells(.2 * Math.abs(pull), dt, pull ? 160 : 90);
    draw(shown);
    if (shown !== to || glint || slipped || swell || drag[0] || drag[1]) requestAnimationFrame(tick); else ticking = false;
  }
  const wake = () => { if (V && !ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } };
  // One push of the wheel, trackpad or keys is one stop, as on the landing page.
  function step(way) { if (V.up < .5) return way > 0 ? fly(kept) : undefined; const at = Math.round(V.pos), to = clamp(at + way, -1, stops.length - 1); if (to !== at) fly(to); }
  // On a phone a swipe to either side does the same as one up or down. Up and down
  // is the page's own scroll. Swipes from the very edge belong to the browser.
  let from = null;
  addEventListener('touchstart', e => { const t = e.touches[0]; from = e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24 || e.target.closest('.top, .legend, .pager, .rail, input') ? null : [t.clientX, t.clientY]; }, { passive: true });
  addEventListener('touchend', e => { if (!from || flying || !V) return; const t = e.changedTouches[0], x = from[0] - t.clientX, y = from[1] - t.clientY; from = null; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) * 1.4) step(Math.sign(x)); }, { passive: true });
  let sum = 0, armed = true, heard = 0, low = 0, before = 0;
  function push(e) {
    if (e.ctrlKey || document.querySelector('.menu[open]')) return;
    e.preventDefault();
    const by = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * [1, 34, V.vh][e.deltaMode], size = Math.abs(by), now = performance.now();
    if (now - heard > 160) { armed = true; sum = 0; }
    const steady = size >= 60 && size >= before; heard = now; before = size;
    if (flying) { armed = false; low = size; return; }
    if (!armed) { low = Math.min(low, size); if (!steady && size <= low * 2.2 + 12) return; armed = true; sum = 0; }
    sum += by; if (Math.abs(sum) < 24) return;
    armed = false; low = size; step(Math.sign(sum));
  }
  function press(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.menu[open]') || e.key === ' ' && e.target.closest('button, summary') || e.target === seek && e.key.startsWith('Arrow')) return;
    if (e.key === 'Escape') { if (V.up > .9) fly(-1); return; }
    const way = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key], end = { Home: -1, End: stops.length - 1 }[e.key];
    if (way === undefined && end === undefined) return;
    e.preventDefault(); if (flying) return; if (way) step(way); else if (end < 0 || V.up > .9) fly(end);
  }
  // With a picture under the glass: the one at this point, null beside it, or -1
  // off the glass, where there's only the way back out.
  function under(e) {
    if (V.up < .9) return null; const y = e.clientY - V.ly, x = e.clientX - V.vw / 2, s = stops[Math.round(V.pos)], p = pics[s.pic];
    if (Math.abs(x) > V.w / 2 || Math.abs(y) > V.h / 2) return -1;
    return Math.abs(x + V.w / 2 - V.mid[0]) <= p.w / 2 && Math.abs(y + V.h / 2 - V.mid[1] + s.at) <= p.h / 2 && x + V.w / 2 < V.view[2] && y + V.h / 2 < V.view[3] ? s.pic : null;
  }
  // On a phone, the picture up close (inspect.js), from where it was tapped.
  function look(e) {
    const s = stops[Math.round(V.pos)], p = pics[s.pic], left = (V.vw - V.w) / 2 + V.mid[0] - p.w / 2, top = V.ly - V.h / 2 + V.mid[1] - s.at - p.h / 2, v = p.clip?.src && p.clip, at = e ? [(e.clientX - left) / p.w, (e.clientY - top) / p.h] : [.5, clamp((p.h / 2 + s.at) / p.h)];
    if (v) { p.held = true; v.pause(); timed(p); }
    inspect([v ? { video: v.src, at: v.currentTime, w: p.w, h: p.h, alt: p.img.alt } : { src: p.img.dataset.full, near: p.img.currentSrc || p.img.src, w: +p.img.getAttribute('width'), h: +p.img.getAttribute('height'), alt: p.img.alt }], 0, { left, top, width: p.w }, ...at);
  }
  const here = () => V.up > .9 ? stops[Math.round(V.pos)].pic : null;
  Promise.all([document.fonts.ready, ...covers.map((b, k) => { const i = art[k] = new Image(); i.src = b.dataset.src; return i.decode().catch(() => { art[k] = null; }); })]).then(async () => {
    history.scrollRestoration = 'manual'; scrollTo(0, 0); // a visit starts at the cards
    document.body.classList.add('glass'); measure(); if (!lamp) light(1, 560);
    addEventListener('scroll', wake, { passive: true }); addEventListener('wheel', push, { passive: false }); addEventListener('keydown', press);
    covers.forEach((b, k) => { b.onclick = () => unfold(k); b.onpointerenter = () => load(pics.find(p => p.of === k)); });
    main.addEventListener('click', e => { if (flying) return; const i = under(e); if (i === -1) fly(-1); else if (i !== null && !hold(pics[i]) && V.snug) look(e); });
    main.addEventListener('pointermove', e => { main.style.cursor = under(e) === -1 ? 'zoom-out' : 'default'; });
    // On a phone only turning it counts: its bars come and go by any amount, untouched.
    const touch = matchMedia('(pointer: coarse)').matches;
    let w = innerWidth, h = innerHeight, timer, turned = false, kept = null;
    // When the address bar slides away the glass grows into the room it leaves, once
    // the page has come to rest.
    const grow = () => { clearTimeout(timer); timer = setTimeout(() => { if (!V.snug || innerHeight === V.deep) return; if (flying || ticking) return grow(); measure(); }, 180); };
    addEventListener('resize', () => { if (innerWidth === w && (touch || Math.abs(innerHeight - h) < 120)) return turned || grow(); if (!turned) kept = here(); turned = true; w = innerWidth; h = innerHeight; clearTimeout(timer); timer = setTimeout(() => { turned = false; const pic = kept; shown = null; measure(); scrollTo({ top: pic === null ? 0 : stops.find(s => s.pic === pic).el.offsetTop, behavior: 'instant' }); draw(shown = scrollY / V.vh); }, 120); });
    for (const p of names.map((_, k) => pics.find(p => p.of === k)).concat(pics)) { while (flying || ticking) await new Promise(r => setTimeout(r, 120)); await load(p); } // the first of each, then the rest
  });
})();
