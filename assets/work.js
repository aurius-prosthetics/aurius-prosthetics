/* Work page: each ear can be turned by dragging or with the arrow keys, and shown in a few finishes. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LOOKS = { Print: { col: [.93, .69, .55], layers: .6, gloss: .25 }, CAD: { facet: 1, wire: .4, flat: .75 }, Mesh: { col: [.92, .925, .935], wire: .5, flat: .5 }, Blue: { col: [.1, .33, .78], layers: .4 }, Yellow: { col: [.97, .79, .13], layers: .4 }, White: { col: [.97, .97, .96], layers: .4 } };
  document.querySelectorAll('.view').forEach(view => {
    const c = view.querySelector('canvas'), bar = view.querySelector('.looks'); let look = view.dataset.look, yaw = +view.dataset.yaw, pitch = -.14, spin = !calm, ear, raf = 0, seen = false, was = 0, vy = 0;
    const draw = t => { raf = 0; const dt = Math.min(.05, (t - was) / 1000); was = t; if (spin) yaw += dt * .32; else if (Math.abs(vy) > .02) { yaw += vy * dt; vy *= Math.exp(-dt * 4); } ear?.draw({ ...LOOKS[look], yaw, pitch, size: .86, y: .06 }); if (seen && !document.hidden && (spin || Math.abs(vy) > .02)) go(); }, go = () => { raf ||= requestAnimationFrame(draw); };
    for (const k in LOOKS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.setAttribute('aria-pressed', k === look); b.onclick = () => { look = k; [...bar.children].forEach(x => x.setAttribute('aria-pressed', x === b)); go(); }; bar.append(b); }
    let drag = null; c.onpointerdown = e => { drag = [e.clientX, e.clientY, e.timeStamp]; spin = false; vy = 0; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag[0], dt = Math.max(1, e.timeStamp - drag[2]); yaw += dx * .009; vy = calm ? 0 : dx * .009 / dt * 1000; if (e.pointerType === 'mouse') pitch = Math.max(-1.3, Math.min(1.1, pitch + (e.clientY - drag[1]) * .008)); drag = [e.clientX, e.clientY, e.timeStamp]; go(); };
    c.onpointerup = c.onpointercancel = () => { drag = null; go(); };
    c.onkeydown = e => { const k = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key]; if (!k) return; e.preventDefault(); spin = false; vy = 0; yaw += k[0]; pitch = Math.max(-1.3, Math.min(1.1, pitch + k[1])); go(); };
    addEventListener('resize', go); document.addEventListener('visibilitychange', go);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; ear ||= Ear(c, [`assets/${view.dataset.ear}.bin`]).then(x => { ear = x; view.classList.add('drawn'); go(); }).catch(e => { ear = { draw() { } }; bar.remove(); console.warn('The 3D ear needs WebGL2:', e.message); }) && { draw() { } }; go(); }, { rootMargin: '200px' }).observe(view);
  });
})();
