// Propojení rolování, textů a 3D scény. Bez WebGL nebo s omezeným pohybem
// zůstane obyčejná stránka s projekty pod sebou.

export async function initShow() {
  const root = document.documentElement;
  const show = document.querySelector('[data-show]');
  if (!root.classList.contains('gl')) return;

  const panels = [...show.querySelectorAll('[data-panel]')];
  const tabs = [...show.querySelectorAll('[data-go]')];
  const rail = show.querySelector('[data-rail]');
  const pin = show.querySelector('[data-pin]');
  const canvas = show.querySelector('canvas');
  const theme = document.querySelector('meta[name="theme-color"]');

  let scene;
  try {
    const { createScene } = await import('./scene.js');
    scene = await createScene(canvas, panels.slice(1).map((p) => p.dataset.panel));
  } catch (err) {
    console.warn('3D scéna se nespustila, zůstává jednoduchá verze.', err);
    root.classList.remove('gl', 'dark');
    return;
  }
  root.classList.add('is-ready');

  let state = 0;
  const last = panels.length - 1;
  const step = () => (show.offsetHeight - innerHeight) / last;
  const topOf = (i) => show.offsetTop + step() * i;

  const set = (next) => {
    if (next === state) return;
    state = next;
    panels.forEach((p, i) => p.classList.toggle('is-on', i === state));
    tabs.forEach((t) => {
      const on = +t.dataset.go === state;
      t.classList.toggle('is-on', on);
      if (on) {
        t.setAttribute('aria-current', 'true');
        rail.scrollTo({ left: t.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
      } else t.removeAttribute('aria-current');
    });
    root.classList.toggle('dark', state === 0);
    root.classList.toggle('in-work', state > 0);
    theme.content = state === 0 ? '#08080a' : '#dfe1e4';
    scene.go(state);
  };
  const read = () => set(Math.max(0, Math.min(last, Math.round((scrollY - show.offsetTop) / step()))));
  addEventListener('scroll', read, { passive: true });

  // Skok na projekt: stránka se přesune hned, plynulost obstará scéna.
  const jump = (i) => scrollTo({ top: topOf(i), behavior: 'instant' });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]');
    if (!a) return;
    e.preventDefault();
    jump(+a.dataset.go);
    history.replaceState(null, '', a.getAttribute('href'));
  });
  const fromHash = () => {
    const i = panels.findIndex((p) => `#${p.dataset.panel}` === location.hash);
    if (i > 0) jump(i);
  };
  addEventListener('hashchange', fromHash);

  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => scene.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  }
  new ResizeObserver(() => scene.resize()).observe(canvas);

  let visible = true, prev = 0;
  const loop = (now) => {
    if (!visible) return;
    scene.frame(Math.min(0.05, (now - prev) / 1000 || 0.016));
    prev = now;
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) { prev = performance.now(); requestAnimationFrame(loop); }
  }).observe(pin);
  requestAnimationFrame(loop);

  fromHash();
  read();
}
