// Swaps the dashboard between Toby 2.0's themes at launch, in the order Toby lists them.
(() => {
  const themes = {
    pink: ['#f65077', '#f0ede8'],
    blue: ['#435bc7', '#e6e4e6'],
    purple: ['#6e54b7', '#e8e4e5'],
    green: ['#096b72', '#e8e8e4'],
    brown: ['#916548', '#ece8e2'],
    spring: ['#2b72b2', '#f5e9d9'],
    summer: ['#096b72', '#f4dce0'],
    autumn: ['#65442d', '#f4e4db'],
    winter: ['#583e8e', '#dbe8f4'],
  };
  const img = document.querySelector('.themes img');
  const swatches = document.getElementById('swatches'), mode = document.getElementById('mode');
  let theme = 'blue', dark = false, ticket = 0;

  async function show() {
    const mine = ++ticket;
    for (const b of swatches.children) b.setAttribute('aria-pressed', b.dataset.theme === theme);
    mode.setAttribute('aria-checked', dark);
    const path = `img/toby/${theme}-${dark ? 'dark' : 'light'}`;
    const next = new Image();
    next.sizes = img.sizes;
    next.srcset = `${path}-1200.webp 1200w, ${path}.webp 2400w`;
    await next.decode().catch(() => {});
    if (mine !== ticket) return;
    img.srcset = next.srcset; img.src = path + '.webp';
    img.alt = `The Toby 2.0 dashboard in the ${dark ? 'dark ' : ''}${theme} theme.`;
  }
  for (const name of Object.keys(themes)) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.theme = name; b.setAttribute('aria-label', name);
    b.setAttribute('aria-pressed', name === theme);
    b.style.setProperty('--c', themes[name][0]);
    b.style.setProperty('--d', themes[name][1]);
    b.onclick = () => { theme = name; show(); };
    swatches.append(b);
  }
  mode.onclick = () => { dark = !dark; show(); };
})();
