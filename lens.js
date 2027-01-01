// The landing page. A tiny strip of screens sits in the middle of the blue, and
// a glass lens rises over it as you scroll. The page itself is plain links, one
// screen tall each; this draws what the lens sees.
(() => {
  const canvas = document.querySelector('#glass'), links = [...document.querySelectorAll('.stop a')];
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return;
  // A phone may take the graphics away, from a page left in the background for one. Once they're back, start over.
  gl.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); gl.canvas.addEventListener('webglcontextrestored', () => location.reload());
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // The sheet has one card per section. The case studies share a card: a stack,
  // with a cover on top, dealt off one at a time as you scroll.
  const cards = [], card = links.map((a, i) => { if (a.dataset.stack === undefined || links[i - 1]?.dataset.stack === undefined) cards.push(i); return cards.length - 1; });
  const PILE = links.findIndex(a => a.dataset.stack !== undefined), DEEP = links.filter(a => a.dataset.stack !== undefined).length;
  const COLS = 3, ROWS = Math.ceil(links.length / COLS);

  const drawFrame = (c, i, W, H, tall) => drawCard(c, links[i], pictures[i], { name: links[i].querySelector('b').textContent, about: links[i].querySelector('span').textContent, notes: [...links[i].querySelectorAll('p')].map(p => p.textContent) }, W, H, { tall, scale: W / V.iw, pad: V.line, button: 52 });

  const vs = `#version 300 es
  in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const fs = `#version 300 es
  precision highp float; out vec4 o; uniform sampler2D tex, tiny, worn; uniform vec2 res, mid, lens, hs, size, pan, gap; uniform float rad, rim, mag, full, count, unit, across, bare, deal, sway, bend, glint, stir, swell, lamp; uniform vec2 seed, drag;
  const vec3 GREY=vec3(.043,.047,.055);
  // One light, fixed at the centre of the lens: cards move through it (.film in
  // style.css). q runs from 0 in the middle to 1 at each side.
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
  // The sheet of cards, counted in cards from the first.
  float box(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  // Off the glass (lod<0) cards come from a second set, drawn at their small size.
  vec3 face(float n, vec2 f, float lod){
    vec2 cell=vec2(mod(n,${COLS}.),floor(n/${COLS}.));
    if(lod<0.){ vec2 px=(1.-gap)*size/full; return textureLod(tiny,(cell+clamp(f,.5/px,1.-.5/px))/vec2(${COLS}.,${ROWS}.),0.).rgb; }
    return textureLod(tex,(cell+clamp(f,.004,.996))/vec2(${COLS}.,${ROWS}.),lod).rgb;
  }
  // soft: how many small-card pixels one screen pixel covers, so that every edge
  // is one pixel wide. Only the bent rim of the glass is softer than that.
  vec4 sheet(vec2 q, float lod, float soft){
    vec2 v=q+.5, i=floor(v), f=(v-i-gap*.5)/(1.-gap);
    float e=.6*soft, n=i.y*across+i.x;
    // Cards have 6px corners at their small size.
    vec2 card=(1.-gap)*size/full;
    float c=smoothstep(e,-e,box((f-.5)*card,card*.5,6.*unit))*step(0.,i.x)*step(i.x,across-1.)*step(0.,i.y)*step(n,count-1.)*step(.5,abs(n-${PILE}.));
    vec4 o=vec4(face(n>${PILE}.?n+${DEEP - 1}.:n,f,lod),c);
    // The stack, from the back: each card sits a little lower than the one on
    // top of it, and the top one lifts away as it is dealt.
    f=(q-vec2(${PILE}.,0.))/(1.-gap)+.5;
    if(f.x>-.1&&f.x<1.1&&f.y>-1.3&&f.y<1.3) for(int j=${DEEP - 1};j>=0;j--){
      float z=float(j)-deal; if(z<=-1.) continue;
      vec2 h=f+vec2(0.,z<0.?-z*1.15:-z*4.*unit/card.y);
      float a=smoothstep(e,-e,box((h-.5)*card,card*.5,6.*unit));
      float under=o.a*(1.-a), sum=a+under; vec3 top=face(${PILE}.+float(j),h,lod);
      o=vec4(sum>.001?(top*a+o.rgb*under)/sum:top,sum);
    }
    return o;
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
    // Whole pixels, so the small cards stay sharp.
    vec2 pitch=size/full, edge=mid-(pan+.5*(1.-gap))*pitch; vec4 s=sheet((p-floor(edge+.5))/pitch-.5*(1.-gap),-1.,1.); vec2 d=p-lens; float sd=box(d,hs,rad);
    // The sheet runs right up to the glass, and on phones it bows out.
    vec3 col=mix(GREY,s.rgb,s.a*bare*lamp);
    if(sd<1.){
      vec2 n=normalize(vec2(box(d+vec2(1.,0.),hs,rad)-box(d-vec2(1.,0.),hs,rad),box(d+vec2(0.,1.),hs,rad)-box(d-vec2(0.,1.),hs,rad))+1e-5);
      float t=1.-clamp(-sd/rim,0.,1.);
      vec2 off=pan+(lens-mid)*full/size; float k=full/mag;
      vec3 g=GREY+vec3(.028,.026,.02);
      // The card fills the glass. Near the edge the picture is dragged outwards, by
      // the same amount all the way round, and splits into colour, a little more
      // while things move. bend is how hard, 0 to 1.
      float D=.75*t*t*(.8+.5*(bend-1.05)), fold=t*t*bend;
      float lag=tail(d/hs); vec2 pull=lag>0.?normalize(drag)*lag*lag:vec2(0.);
      vec2 z=slip(d/hs), w=bulge(d,d/hs), b=d-n*rim*D-w, ca=n*rim*.34*fold+w*.09+z*rim*.13-pull*rim*.16, q=off+b/size*k;
      vec2 gx=dFdx(b)*k, gy=dFdy(b)*k; float per=clamp(max(length(gx),length(gy)),.02,24.), lod=max(0.,log2(per))+1.6*fold, soft=per/full*(1.+4.*fold);
      vec4 A=sheet(off+(b-ca)/size*k,lod,soft), B=sheet(q,lod,soft), C=sheet(off+(b+ca)/size*k,lod,soft);
      vec3 c=vec3(mix(g.r,A.r,A.a*lamp),mix(g.g,B.g,B.a*lamp),mix(g.b,C.b,C.a*lamp));
      c=mix(c,g,.08*fold);
      c=film(c*sheen(d/hs),d/hs,1.-.45*fold)*(1.-.36*lag);
      // Flat colour has nothing to split, so right at the edge its hue turns, as
      // light does through a bevel. It comes and goes round the glass.
      float turn=bend*(.62+.38*sin(atan(d.y,d.x)*2.-.9));
      // Warm cards turn through violet and cool ones through pink, never to mud.
      c=mix(c,c.r>max(c.g,c.b)?c.gbr:c.brg,.85*turn*smoothstep(.47,.96,t));
      // Light on the glass.
      // It comes from one side, glints faintly on the other, and turns with the lens.
      float at=dot(normalize(d+1e-4),vec2(cos(sway),sin(sway))), lit=pow(max(0.,at),5.)+.5*pow(max(0.,-at),7.);
      vec3 tint=mix(vec3(.72,.82,1.),vec3(1.,.86,.95),.5+.5*sin(atan(d.y,d.x)*2.+sway));
      c+=tint*(.13*(1.+1.4*glint)*pow(t,12.)*lit+.42*(1.+.6*glint)*lit*smoothstep(1.6*unit,.2*unit,abs(sd+.8*unit)));
      float band=(d.x*.93+d.y*.37)/hs.x-.3*sin(sway*1.7);
      c+=.011*smoothstep(-.35,0.,band)*smoothstep(.35,0.,band);
      // The glass itself: its thickness, and what years of use have left on it (wear.js).
      vec4 used=texture(worn,d/hs*.5+.5); c=c*(1.-used.a)+used.rgb;
      col=mix(col,c,smoothstep(.7,-.7,sd));
    }
    o=vec4(col,1.);
  }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return; }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['res', 'mid', 'lens', 'hs', 'size', 'pan', 'gap', 'rad', 'rim', 'mag', 'full', 'count', 'unit', 'across', 'bare', 'deal', 'sway', 'bend', 'glint', 'stir', 'swell', 'lamp', 'seed', 'drag'].map(n => [n, gl.getUniformLocation(prog, n)]));
  // Two textures: the small cards, then the big ones the glass looks at.
  const small = gl.createTexture(), large = gl.createTexture(); gl.uniform1i(gl.getUniformLocation(prog, 'tiny'), 1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, small);
  for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
  const used = gl.createTexture(); gl.uniform1i(gl.getUniformLocation(prog, 'worn'), 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, used);
  for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, large);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  // The same row of notches as on the case studies, one for each slide.
  const jump = i => fly(i), names = links.map((a, i) => i ? a.querySelector('b').textContent : 'About');
  const counter = document.createElement('nav'), row = document.createElement('ul'); counter.className = 'legend'; counter.setAttribute('aria-label', 'Slides');
  row.append(...links.map(() => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; li.append(b); return li; })); counter.append(row);
  const mark = notches(counter, names, jump);
  // One button on the glass, for whichever slide is under it. The slides are
  // links already, so this one is left out for keyboards and screen readers.
  const cta = document.createElement('a'); cta.className = 'cta'; cta.tabIndex = -1; cta.setAttribute('aria-hidden', 'true');
  const inside = e => { const id = e.currentTarget.getAttribute('href'); if (id[0] === '#') { e.preventDefault(); jump(links.findIndex(a => a.parentNode.id === id.slice(1))); } };
  cta.onclick = inside;
  // The card for the other case studies has a button for each of them.
  const pile = links.findIndex(a => a.parentNode.id === 'work'), picks = document.createElement('div'); picks.className = 'picks'; picks.setAttribute('aria-hidden', 'true');
  picks.append(...links.slice(pile + 1).filter(a => 'stack' in a.dataset).map(a => { const b = document.createElement('a'); b.href = a.getAttribute('href'); b.textContent = a.querySelector('b').textContent; b.tabIndex = -1; b.style.setProperty('--c', a.dataset.ground); return b; }));
  document.querySelector('main').after(counter, cta, picks);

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
  // The case study cards lie in one stack and change places under a glass that isn't
  // going anywhere, so between two of them nothing swells.
  const within = s => s >= PILE - .01 && s <= PILE + DEEP - 1 + .01;
  const swells = (to, dt, slow = 200) => { swell += (to - swell) * (1 - Math.exp(-dt / slow)); if (swell < .002) swell = 0; };
  let seed = [0, 0], loose = 0; const reseed = lift => { loose = lift ? 1 + Math.random() * .1 : loose || Math.random() > .36 ? 0 : .65 + Math.random() * .1; seed = [Math.random() * 6.3, Math.random() * 6.3]; };
  let rest = null; // draws the large cards still to come
  let V, pictures = [], shown = null, ticking = false, last = 0, glint = 0; // glint: how fast and which way things move, eased, -1 to 1
  function measure() {
    const vw = document.documentElement.clientWidth, vh = links[0].parentNode.offsetHeight, dpr = Math.min(devicePixelRatio || 1, 2), tall = vw < 700 && innerHeight >= innerWidth, snug = vw < 900;
    // The same piece of glass as on every other page: see --side, --over and
    // --under in style.css.
    const side = snug ? 6 : Math.max(vw * .056, (vw - 1560) / 2), top = snug ? 50 : 86, foot = snug ? 4 : 16, view = snug ? innerHeight : vh, w = vw - side * 2, h = view - top - foot;
    const rim = snug ? 14 : 30;
    V = { vw, vh, dpr, tall, snug, w, h, rim, rad: snug ? 48 : Math.min(116, Math.max(80, vh * .125)), iw: w, ih: h, deep: view, bar: top + h / 2 - vh / 2, lead: document.querySelector('.empty').offsetHeight / vh };
    V.line = snug ? Math.min(56, Math.max(22, vw * .057)) : Math.min(104, Math.max(56, vw * .052, V.rad * .6)); // the one left edge, from the side of the glass, in step with --edge in style.css
    // The sheet: every slide in view at once, centred, and small enough that the
    // glass has a long way to zoom.
    const across = 3, down = Math.ceil(cards.length / across), small = snug ? .84 : .78, gap = tall ? 7 : 8, low = 25, cell = Math.floor((w - V.line * 2) * small / across * dpr - gap * dpr) / dpr, tallness = Math.round(V.ih * cell / V.iw * dpr) / dpr;
    Object.assign(V, { across, down, full: V.iw / cell, px: cell + gap, py: tallness + low, gap, low });
    canvas.width = vw * dpr; canvas.height = canvas.offsetHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height);
    document.body.style.setProperty('--lens-w', w + 'px'); document.body.style.setProperty('--bar', V.bar + 'px'); document.body.style.setProperty('--line', (vw - w) / 2 + V.line + 'px'); document.body.style.setProperty('--lens-h', h + 'px');
    const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192), k = Math.min(dpr, max / (V.iw * COLS), max / (V.ih * ROWS));
    // One card at a time, each on its own piece of the sheet. The large ones wait their
    // turn, one to a frame, so the page never stops to draw them all; reaching for the
    // glass before they are done draws the rest at once.
    const sheet = (unit, W, H, wait) => {
      const page = new OffscreenCanvas(W, H), c = page.getContext('2d'); let i = 0;
      gl.activeTexture(unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, W * COLS, H * ROWS, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      const one = () => { c.save(); drawFrame(c, i, W, H, tall); c.restore(); gl.activeTexture(unit); gl.texSubImage2D(gl.TEXTURE_2D, 0, i % COLS * W, Math.floor(i / COLS) * H, gl.RGB, gl.UNSIGNED_BYTE, page); if (++i === links.length) { rest = null; if (unit === gl.TEXTURE0) gl.generateMipmap(gl.TEXTURE_2D); } };
      const all = () => { while (i < links.length) one(); }; if (!wait) return all();
      rest = all; requestAnimationFrame(function next() { if (rest !== all) return; one(); if (rest === all) requestAnimationFrame(next); });
    };
    gl.activeTexture(gl.TEXTURE2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wear(w, h, V.rad, rim, dpr)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    rest = null; sheet(gl.TEXTURE1, Math.round(cell * dpr), Math.round(tallness * dpr));
    sheet(gl.TEXTURE0, Math.floor(V.iw * k), Math.floor(V.ih * k), true);
    been = null; draw(shown ?? scrollY / vh);
  }
  const ease = x => x * x * (3 - 2 * x), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // Each frame rests under the glass for a moment before the next one comes.
  const place = s => { const f = Math.max(0, s - V.lead), i = Math.floor(f); return i + ease(clamp((f - i - .08) / .84)); };
  const spot = i => [card[i] % V.across, Math.floor(card[i] / V.across)];
  const mix = (a, b, t) => a + (b - a) * t;
  // Which small slide is at this point of the opening sheet?
  function under(e) {
    const [px, py] = V.pan, x = Math.round(px + (e.clientX - V.vw / 2) / V.px), y = Math.round(py + (e.clientY - V.cy) / V.py), i = y * V.across + x;
    return x >= 0 && x < V.across && y >= 0 && i < cards.length ? cards[i] : -1;
  }
  // Which way the lens is travelling, from where it was a frame ago. Eased, so it
  // comes on as the lens sets off and lets go as it settles.
  let drag = [0, 0], been = null, then = 0;
  function follow(x, y) {
    const now = performance.now(), dt = clamp(now - then, 1, 50), to = been && !still.matches ? [x - been[0], y - been[1]].map(v => Math.abs(v) > .5 ? 0 : v / dt * 420) : [0, 0], fast = Math.hypot(...to), k = 1 - Math.exp(-dt / (fast > Math.hypot(...drag) ? 90 : 240));
    drag = drag.map((v, i) => v + (to[i] / Math.max(1, fast) - v) * k); if (!fast && Math.hypot(...drag) < .008) drag = [0, 0];
    been = [x, y]; then = now;
  }
  // Back, out and on, in the strip under the glass (legend.js).
  const titles = links.map(a => a.querySelector('h1 b, h2 b').textContent), pager = tools('Cards', { all: 'All cards', step: way => step(way), zoom: () => fly(V.rise > .5 ? -1 : kept) }); let kept = 0;
  document.querySelector('main').after(pager.nav);
  function told(up, i) { if (up) kept = i; pager.set(up, up ? i : kept, titles); }
  // Normally the scroll says where we are. In flight, all of it is given.
  function draw(s, flight) {
    const { vw, vh, dpr, h } = V, rise = flight ? flight.rise : clamp(s / V.lead), full = V.full, cy = V.cy = vh / 2 + V.bar;
    const pos = flight ? flight.pos : Math.min(links.length - 1, place(s)), a = spot(Math.floor(pos)), b = spot(Math.min(links.length - 1, Math.ceil(pos))), go = ease(rise);
    // The sheet starts centred, then pans until the slide is under the glass.
    const pan = V.pan = flight ? flight.pan : [0, 1].map(k => mix(([V.across, V.down][k] - 1) / 2, mix(a[k], b[k], pos % 1), go));
    // The glass comes up at life size, and the picture swells as it settles.
    const mag = full ** (ease(rise) * (1 - (flight ? flight.dip : 0))), fall = (V.deep + 14 + h / 2 - cy) * (1 - rise) ** 2 / mag, off = V.off = !flight ? 0 : flight.pull === undefined ? flight.off ?? 0 : flight.pull - fall, ly = cy + fall + off;
    const seen = clamp(rise * 5 - 2), now = flight ? flight.to : Math.round(pos);
    V.rise = rise; V.pos = pos; if (rise > 0) rest?.();
    // How many cards are off the stack. Once you've moved on, it's whole again.
    V.deal = flight ? flight.deal : rise < 1 || pos >= PILE + DEEP ? 0 : clamp(pos - PILE, 0, DEEP - 1); gl.uniform1f(U.deal, V.deal);
    counter.style.cssText = `opacity:${seen};visibility:${seen ? 'visible' : 'hidden'}`; mark(now);
    // The button sits inside the picture, under the words, once the glass settles.
    const inset = V.line, ready = clamp(rise * 8 - 7) * (1 - clamp((flight?.dip ?? 0) * 8));
    told(flight ? flight.up : rise > .5, now);
    [cta, picks].forEach((e, k) => { const on = (now === pile) === !!k ? ready : 0; e.style.cssText = `left:${(vw - V.w) / 2 + inset}px;${V.tall ? `width:${V.w - inset * 2}px;` : ''}opacity:${on};visibility:${on ? 'visible' : 'hidden'};transform:translateY(${ly + h / 2 - inset - 52}px)`; });
    if (cta.dataset.i !== String(now)) { cta.dataset.i = now; cta.href = links[now].getAttribute('href'); cta.textContent = links[now].dataset.cta; }
    gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform2f(U.mid, vw / 2 * dpr, cy * dpr); gl.uniform2f(U.lens, vw / 2 * dpr, ly * dpr);
    gl.uniform2f(U.hs, V.w / 2 * dpr, h / 2 * dpr); gl.uniform2f(U.size, V.px * full * dpr, V.py * full * dpr); gl.uniform2f(U.pan, pan[0] + drift(), pan[1]); gl.uniform1f(U.lamp, lamp); gl.uniform2f(U.gap, V.gap / V.px, V.low / V.py); gl.uniform1f(U.across, V.across); gl.uniform1f(U.bare, 1 - clamp(rise * 4 - 3) * (V.tall ? 1 : 1 - clamp((flight?.dip ?? 0) * 4)));
    gl.uniform1f(U.rad, V.rad * dpr); gl.uniform1f(U.rim, V.rim * dpr); gl.uniform1f(U.unit, dpr); gl.uniform1f(U.count, cards.length);
    V.bend = 1.05 + (still.matches ? 0 : .5 * (flight ? Math.sin(Math.PI * clamp(flight.part ?? 0)) : clamp(Math.abs(scrollY / vh - s) * 4))); gl.uniform1f(U.bend, V.bend); gl.uniform1f(U.sway, -2.2 + pos * .09 - (1 - rise) * .3 + glint * .3); gl.uniform1f(U.glint, Math.abs(glint)); gl.uniform1f(U.stir, slipped); gl.uniform1f(U.swell, swell); follow(pan[0], pan[1] + V.deal * .8); gl.uniform2f(U.drag, ...drag); gl.uniform2f(U.seed, seed[0] + pos * .15, seed[1] + rise * .15); gl.uniform1f(U.full, full); gl.uniform1f(U.mag, mag);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Go straight to one slide, or back out to the whole sheet (-1), without
  // passing the rest. Between two slides that aren't neighbours the glass eases
  // off, crosses the small sheet, and closes in again.
  let flying = false;
  // Leaving for another page, or arriving from one: the light on the cards goes down
  // or comes up, and they slide a little the way the lens is going.
  let lamp = document.documentElement.classList.contains('came') ? 0 : 1, going = -1; const drift = () => going * -.3 * (1 - lamp) * (+document.documentElement.style.getPropertyValue('--way') || 1);
  const light = (to, time, start = performance.now(), from = lamp) => new Promise(done => requestAnimationFrame(function step(now) { const t = clamp((now - start) / time); lamp = mix(from, to, ease(t)); if (!flying) draw(shown ?? scrollY / V.vh); if (t < 1) requestAnimationFrame(step); else done(); }));
  window.lift = () => { if (!V || flying) return new Promise(r => setTimeout(r, 380)); going = -1; const up = V.rise > .5; if (up) fly(-1, 560); return Promise.all([light(0, up ? 460 : 400), up && new Promise(r => setTimeout(r, 580))]); };
  window.lower = () => { flying = false; going = 1; light(1, 500); };
  function fly(to, lifting, back) {
    if (flying) return;
    const out = to < 0, land = () => { flying = false; glint = 0; scrollTo({ top: out ? 0 : links[to].parentNode.offsetTop, behavior: 'instant' }); draw(shown = scrollY / V.vh); wake(); };
    const down = !out && V.rise < .1; if (still.matches) return land();
    const { rise, pan, pos, off } = V, end = out ? [(V.across - 1) / 2, (V.down - 1) / 2] : spot(to), goal = out ? 0 : 1, next = out ? Math.round(pos) : to;
    const far = Math.hypot(end[0] - pan[0], end[1] - pan[1]), across = rise > .9 && !out, begin = rise < .1 ? next : pos, from = Math.round(begin), home = !out && card[to] === card[PILE], // coming back to the stack finds it as it was left, already on that card
      dealt = home && across && card[Math.round(pos)] !== card[PILE] ? to - PILE : V.deal, deal = out ? 0 : home ? to - PILE : dealt, time = lifting ?? (back ? 380 : across ? 640 + Math.min(far, 3) * 70 : 900);
    const stay = across && within(pos) && within(to); flying = true; reseed(out || rise < .1); const start = performance.now(); let then = start;
    requestAnimationFrame(function step(now) {
      const t = clamp((now - start) / time), r = ease(t); if (down) { swell = near(t); slipped = .75 * swell * loose; speed = 0; } else if (back) { swell *= 1 - r; slip(0, Math.max(0, now - then)); } else { slip(+(t < .7) * loose, Math.max(0, now - then)); swells(t < .6 && !stay ? .6 : 0, Math.max(0, now - then)); } then = now; glint = Math.sin(Math.PI * t) ** 2 * (out || next < begin ? -1 : 1);
      if (t === 1 && !lifting) return land();
      // Line the slide up first and then close in; on the way out, the reverse.
      const slide = across ? r : out ? 1 - ease(clamp((1 - r) * 1.6)) : ease(clamp(r * 1.6)), arc = Math.sin(t * Math.PI);
      draw(0, { up: !out, off: off * (1 - r), from, part: r, deal: mix(dealt, deal, r), rise: mix(rise, goal, r), pan: [0, 1].map(k => mix(pan[k], end[k], slide)), pos: mix(begin, next, r), to: next, dip: across ? arc * clamp((far - 1) * 1.4, 0, .8) : 0 });
      if (t < 1) requestAnimationFrame(step);
    });
  }
  // Pulled down by its top edge, the lens keeps under the finger (legend.js). off is how
  // far that is from where it would be on its own way out.
  window.pull({
    top: () => V && !flying && V.rise > .98 ? V.cy - V.h / 2 : -1, start: () => { flying = true; reseed(true); },
    move: d => {
      const at = Math.round(V.pos), rise = 1 - Math.sqrt(clamp(d / (V.deep + 14 + V.h / 2 - V.cy))); if (!still.matches) { swell = .5 * clamp((1 - rise) * 1.5); slipped = swell * loose; }
      draw(0, { up: true, from: at, to: at, part: 0, deal: clamp(at - PILE, 0, DEEP - 1) * (at < PILE + DEEP), rise, pan: spot(at), pos: at, dip: 0, pull: d });
    },
    end: out => { flying = false; fly(out ? -1 : Math.round(V.pos), undefined, !out); }
  });
  function tick(now) {
    if (flying) { ticking = false; return; }
    const to = scrollY / V.vh, dt = Math.min(Math.max(0, now - last), 100); last = now;
    shown = shown === null || still.matches ? to : shown + (to - shown) * (1 - Math.exp(-dt / 95));
    if (Math.abs(to - shown) < .0005) shown = to;
    const pull = still.matches ? 0 : Math.max(-1, Math.min(1, (to - shown) * 4)); if (pull && !glint) reseed(Math.min(shown, to) < V.lead - .002); glint += (pull - glint) * (1 - Math.exp(-dt / (Math.abs(pull) > Math.abs(glint) ? 140 : 380)));
    if (!pull && Math.abs(glint) < .004) glint = 0;
    slip(Math.max(Math.min(1, Math.abs(pull) * 2) * loose , 0), dt);
    if (still.matches) swell = 0; else if (V.rise < .98 && V.rise > .02 && to > shown) swells(Math.sin(Math.PI * V.rise ** 1.5), dt, 50); else swells(within(V.pos) && within(place(to)) ? 0 : .6 * Math.abs(pull), dt, pull ? 160 : 90);
    draw(shown);
    if (shown !== to || glint || slipped || swell || drag[0] || drag[1]) requestAnimationFrame(tick); else ticking = false;
  }
  // One push of the wheel, trackpad or keys is one slide, always at the same
  // pace. Whatever a trackpad coasts on with afterwards doesn't count.
  function step(way) {
    const at = V.rise < .5 ? -1 : Math.round(V.pos), to = clamp(at + way, -1, links.length - 1);
    if (to !== at) fly(to);
  }
  // On a phone a swipe to either side does the same as one up or down. Up and down
  // is the page's own scroll. Swipes from the very edge belong to the browser.
  let from = null;
  addEventListener('touchstart', e => { const t = e.touches[0]; from = e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24 || e.target.closest('.top, .legend, .pager, .rail') ? null : [t.clientX, t.clientY]; }, { passive: true });
  addEventListener('touchend', e => { if (!from || flying || !V) return; const t = e.changedTouches[0], x = from[0] - t.clientX, y = from[1] - t.clientY; from = null; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) * 1.4) step(Math.sign(x)); }, { passive: true });
  let sum = 0, armed = true, heard = 0, low = 0, before = 0;
  function push(e) {
    if (e.ctrlKey || document.querySelector('.menu[open]')) return;
    e.preventDefault();
    const by = e.deltaY * [1, 34, V.vh][e.deltaMode], size = Math.abs(by), now = performance.now();
    if (now - heard > 160) { armed = true; sum = 0; }
    const steady = size >= 60 && size >= before; heard = now; before = size;
    if (flying) { armed = false; low = size; return; }
    if (!armed) { low = Math.min(low, size); if (!steady && size <= low * 2.2 + 12) return; armed = true; sum = 0; }
    sum += by; if (Math.abs(sum) < 24) return;
    armed = false; low = size; step(Math.sign(sum));
  }
  function press(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.menu[open]') || e.key === ' ' && e.target.closest('button, summary')) return;
    const way = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key], end = { Home: -1, End: links.length - 1 }[e.key];
    if (way === undefined && end === undefined) return;
    e.preventDefault(); if (flying) return; if (way) step(way); else fly(end);
  }
  const wake = () => { if (V && !ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } };

  const font = Promise.race([document.fonts.load('500 40px ' + getComputedStyle(document.documentElement).getPropertyValue('--face'), 'Aa'), new Promise(done => setTimeout(done, 2500))]).catch(() => 0);
  Promise.all(links.map(a => a.dataset.src && new Promise(done => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = a.dataset.src; }))).then(p => font.then(() => p)).then(p => {
    pictures = p; document.body.classList.add('glass'); measure(); if (!lamp) { going = 1; light(1, 560); }
    addEventListener('scroll', wake, { passive: true }); addEventListener('wheel', push, { passive: false }); addEventListener('keydown', press);
    const open = document.querySelector('.empty');
    open.onclick = e => { const i = under(e); if (i >= 0) fly(i); };
    // Off the glass: another small slide opens it, anywhere else steps back out.
    // Escape steps out too.
    const beside = e => V.tall ? -1 : under(e), up = () => V.rise > .9;
    links.forEach(a => {
      a.addEventListener('click', inside);
      const stop = a.parentNode;
      stop.addEventListener('click', e => { if (e.target === stop && up()) fly(beside(e)); });
      stop.addEventListener('pointermove', e => { stop.style.cursor = e.target === stop && beside(e) >= 0 ? 'zoom-in' : ''; });
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && up() && !document.querySelector('.menu[open]')) fly(-1); });
    open.onpointermove = e => { open.style.cursor = under(e) >= 0 ? 'zoom-in' : ''; };
    // On a phone only turning it counts: its bars come and go by any amount, untouched.
    const touch = matchMedia('(pointer: coarse)').matches;
    let w = innerWidth, h = innerHeight, timer, turned = false;
    // When the address bar slides away the glass grows into the room it leaves, once
    // the page has come to rest.
    const grow = () => { clearTimeout(timer); timer = setTimeout(() => { if (!V.snug || innerHeight === V.deep) return; if (flying || ticking) return grow(); measure(); }, 180); };
    addEventListener('resize', () => { if (innerWidth === w && (touch || Math.abs(innerHeight - h) < 120)) return turned || grow(); turned = true; w = innerWidth; h = innerHeight; clearTimeout(timer); timer = setTimeout(() => { turned = false; shown = null; measure(); }, 120); });
  });
})();
