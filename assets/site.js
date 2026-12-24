/* Shared by every page: the phone menu, sections easing in, and the video that plays only while you can see it. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, bar = document.querySelector('.bar'), b = bar.querySelector('button');
  const open = on => { bar.classList.toggle('open', on); b.setAttribute('aria-expanded', on); b.textContent = on ? 'Close' : 'Menu'; document.documentElement.style.overflow = on ? 'hidden' : ''; };
  b.onclick = () => open(!bar.classList.contains('open')); addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { open(false); b.focus(); } });
  matchMedia('(min-width:821px)').addEventListener('change', () => open(false)); addEventListener('pageshow', () => open(false));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rise').forEach(e => io.observe(e));
  const vo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (!on) v.pause(); else if (!calm) v.play().catch(() => { }); }), { threshold: .3 });
  document.querySelectorAll('video').forEach(v => vo.observe(v));
})();
