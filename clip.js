// A clip of the product in a case study. It runs while it's on screen, a line under it
// shows how far along it is, and pressing it pauses it, with a button over the top.
document.querySelectorAll('body > main .reel').forEach(reel => {
  const clip = reel.querySelector('video'), button = reel.querySelector('button'), line = reel.parentNode.querySelector('.track > b'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let held = still, seen = false;
  const tell = () => { reel.classList.toggle('held', clip.paused); button.setAttribute('aria-label', clip.paused ? 'Play the clip' : 'Pause the clip'); };
  const play = () => clip.play().catch(() => tell());
  const walk = () => { if (clip.duration) line.style.transform = `scaleX(${clip.currentTime / clip.duration})`; if (!clip.paused) requestAnimationFrame(walk); };
  clip.addEventListener('playing', () => { reel.classList.add('on'); tell(); walk(); });
  clip.addEventListener('pause', () => { if (seen) tell(); });
  button.addEventListener('click', () => { held = !clip.paused; held ? clip.pause() : play(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) clip.pause(); else if (!held) play(); else tell(); }, { threshold: .5 }).observe(reel);
});
