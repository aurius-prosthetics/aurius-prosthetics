/* The process page: one frame stays put while each picture wipes up over the last, tied to the scroll both ways. */
(() => {
  const ms = [...document.querySelectorAll('.m')], st = [...document.querySelectorAll('.st')], video = document.querySelector('.m video');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, ease = t => t * t * (3 - 2 * t);
  let cur = -1, raf = 0, last = 0;
  // 0 = first step, 1 = second... The wipe runs over a stretch of the scroll around each step's arrival.
  const goal = () => {
    const frame = document.querySelector('.frame').getBoundingClientRect(), phone = innerWidth <= 820, a = phone ? frame.bottom : 0, span = innerHeight * (phone ? .3 : .6);
    return st.slice(1).reduce((p, e) => p + Math.min(1, Math.max(0, (a + span - e.getBoundingClientRect().top) / span)), 0);
  };
  const draw = () => {
    ms.forEach((m, i) => {
      const t = calm ? +(cur > i - .5) : ease(Math.min(1, Math.max(0, cur - i + 1))), out = calm ? 0 : ease(Math.min(1, Math.max(0, cur - i)));
      if (i) m.style.clipPath = `inset(${((1 - t) * 100).toFixed(2)}% 0 0)`;
      m.firstElementChild.style.transform = calm ? '' : `translateY(${((1 - t) * 9 - out * 9).toFixed(2)}%)`;
    });
    const on = cur > 1.02 && cur < 2.98; // the timelapse runs only while it can be seen
    if (!on) video.pause(); else if (!calm && video.paused) video.play().catch(() => { });
  };
  const tick = now => {
    const g = goal(), k = 1 - Math.exp(-Math.min(50, now - last) / 90); last = now;
    cur = cur < 0 || calm || Math.abs(g - cur) < .001 ? g : cur + (g - cur) * k;
    draw(); raf = cur === g ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); wake();
})();
