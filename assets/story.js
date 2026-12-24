/* Front page: one ear goes from scan to print as you scroll. `keys` are its poses; p is how many steps have gone by. */
(() => {
  const old = { '#about': 'about.html', '#gallery': 'work.html', '#contact': 'contact.html' }[location.hash]; if (old) return location.replace(old); // links to the old one-page site
  const story = document.querySelector('.story'), stage = story.querySelector('.stage'), canvas = stage.querySelector('canvas'), caps = [...stage.querySelectorAll('.cap')], rail = [...stage.querySelectorAll('.rail button')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), part = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const show = [[-1, .34], [.62, 1.3], [1.5, 2.36], [2.56, 3.6], [3.76, 4.64], [4.92, 5.66], [5.84, 9]], stops = [0, 1, 2.1, 3.06, 4.12, 5.35, 6];
  const keys = [ // [p, turn, tip, lean, size, side]
    [0, .5, -.9, .6, 1.02, 1], [.6, .1, -.12, .04, 1, 1], [1.2, -.45, -.1, 0, 1, 1], [1.5, -.35, -.2, 0, 1, 1], [2.2, .42, -.72, .5, 1.02, 1], [2.6, .3, -.3, .1, 1.02, 1], [3.05, -.4, -.12, .04, 1.02, 1], [3.6, .3, -.14, -.04, 1.02, 1], [4.6, -.5, -.08, .03, 1.04, 1], [4.95, -.1, -1.08, .5, .6, 1], [5.68, .1, -1.12, .72, .64, 1], [6, .3, -.12, -.05, 1.1, 1]];
  const colors = [[.9, .905, .915], [.1, .33, .78], [.95, .95, .94], [.97, .79, .13], [.93, .69, .55]], skin = colors[4];
  const pose = p => { let i = 0; while (i < keys.length - 2 && keys[i + 1][0] < p) i++; const a = keys[i], b = keys[i + 1], t = ease(clamp((p - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); };
  const state = (p, now) => {
    const [, yaw, pitch, roll, size] = pose(p), wide = innerWidth > 820, sway = calm ? 0 : Math.sin(now * .55) * .07, s = { yaw: yaw + sway, pitch, roll, time: calm ? p * 3 : now };
    s.x = wide ? .44 : 0; const short = !wide && innerHeight < 720; s.y = wide ? .02 : short ? .42 : .36; s.size = size * (wide ? .86 : short ? .44 : .56); if (wide && innerHeight > innerWidth * .8) s.size *= .8;
    const cad = 1 - part(p, .3, .55); // the colored CAD facets it opens with
    s.facet = Math.max(cad, part(p, 2.3, 2.5) * (1 - part(p, 3.6, 3.78))); s.wire = Math.max(cad * .42, part(p, 1.3, 1.5) * .42 * (1 - part(p, 3.6, 3.78))); s.flat = Math.max(cad * .75, p > 1 ? .75 * (1 - part(p, 3.6, 3.8)) : 0);
    s.grid = Math.max(1 - part(p, .16, .5), part(p, 1.45, 2) * (1 - part(p, 2.5, 2.8))); s.shadow = Math.max(1 - part(p, .1, .3), part(p, 1.9, 2.2) * (1 - part(p, 2.4, 2.6)), part(p, 4.98, 5.1) * (1 - part(p, 5.66, 5.76)));
    s.points = part(p, .24, .46) * (1 - part(p, 1.9, 2.05)); s.scatter = p < 1 ? Math.sin(Math.PI * clamp((p - .24) / .5)) * .34 : 0;
    if (p < 1.34) { s.reveal = 1.02 * (1 - part(p, .26, .52)); s.scan = p < .5 ? 9 : 1.12 - 1.24 * part(p, .62, 1.24); if (p < .56) s.scan = 9; } else { s.reveal = 2; s.scan = p < 2 ? -.12 + 1.26 * part(p, 1.4, 1.95) : 9; }
    s.morph = part(p, 2.6, 2.98) + part(p, 3.16, 3.52);
    const q = clamp((p - 3.72) / .82) * 4, k = Math.min(3, Math.floor(q)); s.col = colors[k]; s.col2 = colors[k + 1]; s.wipe = p < 3.72 ? -1 : k === 3 && q >= 4 ? 9 : -.02 + 1.04 * ease(clamp((q - k) * 1.35)); if (p > 4.6) { s.col = s.col2 = skin; }
    s.bed = part(p, 4.72, 4.92) * (1 - part(p, 5.7, 5.86)); s.nozzle = part(p, 4.9, 5.04) * (1 - part(p, 5.66, 5.78)); s.clip = p < 4.66 || p > 5.66 ? 1 : p < 4.98 ? 1 - part(p, 4.68, 4.9) : clamp((p - 5) / .64); if (p >= 4.9 && p < 5) s.clip = 0;
    s.layers = part(p, 4.85, 5) * (p > 5.7 ? 1 - .45 * part(p, 5.7, 6) : 1); s.gloss = .5 - .25 * part(p, 4.8, 5);
    return s;
  };
  const target = () => clamp((scrollY - story.offsetTop) / ((story.offsetHeight - stage.offsetHeight) / 6), 0, 6);
  const mark = p => { caps.forEach((c, i) => c.classList.toggle('on', p >= show[i][0] && p < show[i][1])); rail.forEach((b, i) => { b.classList.toggle('on', p >= show[i + 1][0] && p < show[i + 1][1]); b.style.setProperty('--f', clamp((p - (i ? show[i + 1][0] : .4)) / ((i < 5 ? show[i + 2][0] : 6) - (i ? show[i + 1][0] : .4))).toFixed(3)); }); };
  rail.forEach((b, i) => b.onclick = () => scrollTo({ top: story.offsetTop + stops[i + 1] * (story.offsetHeight - stage.offsetHeight) / 6, behavior: calm ? 'auto' : 'smooth' }));
  let p = target(), ear = null, raf = 0, near = true, was = performance.now(); mark(p); story.classList.add('live');
  const frame = t => { raf = 0; const g = target(), dt = Math.min(.05, (t - was) / 1000); was = t; p = calm || Math.abs(g - p) < .0004 ? g : p + (g - p) * (1 - Math.exp(-dt * 11)); mark(p); ear?.draw(state(p, t / 1000)); if (near && !document.hidden && (!calm || p !== g)) go(); };
  const go = () => { raf ||= requestAnimationFrame(frame); };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); document.addEventListener('visibilitychange', go);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) go(); }).observe(stage); go();
  Ear(canvas, [1, 2, 3].map(i => `assets/ear${i}.bin`)).then(e => { ear = e; window.earState = state; e.draw(state(p, 0)); stage.classList.add('drawn'); go(); }).catch(e => console.warn('The 3D ear needs WebGL2:', e.message)); // the still picture stays
})();
