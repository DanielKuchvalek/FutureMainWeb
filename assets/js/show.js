// Úvodní scéna: rolování jen přepne z loga na projekty a pustí stránku dál.
// Projekty se střídají samy, klikem v liště, šipkami nebo přejetím prstu.
// Bez WebGL nebo s omezeným pohybem zůstane obyčejná stránka s projekty pod sebou.

export async function initShow() {
  const root = document.documentElement;
  initDrift();
  if (!root.classList.contains('gl')) return;

  const show = document.querySelector('[data-show]');
  const pin = show.querySelector('[data-pin]');
  const panels = [...show.querySelectorAll('[data-panel]')];
  const rail = show.querySelector('[data-rail]');
  const tabs = [...rail.querySelectorAll('[data-go]')];
  const hold = show.querySelector('[data-hold]');
  const canvas = show.querySelector('canvas');
  const theme = document.querySelector('meta[name="theme-color"]');
  const count = panels.length - 1;

  let scene;
  try {
    const { createScene } = await import('./scene.js');
    window.intro?.step(0.8);
    scene = await createScene(canvas, panels.slice(1).map((p) => p.dataset.panel));
  } catch (err) {
    console.warn('3D scéna se nespustila, zůstává jednoduchá verze.', err);
    window.intro?.skip?.();
    root.classList.remove('gl', 'dark');
    return;
  }
  await window.intro?.open();
  root.classList.add('is-ready');

  // ---------- stav: 0 = logo, 1…n = projekt ----------
  let state = 0, project = 1;
  const range = () => show.offsetHeight - pin.offsetHeight;
  const set = (next, turn = 0) => {
    if (next === state) return;
    state = next;
    if (state) project = state;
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
    scene.go(state, turn);
  };
  const read = () => set(scrollY - show.offsetTop < range() * 0.3 ? 0 : project);
  addEventListener('scroll', read, { passive: true });

  // ---------- automatické střídání ----------
  const auto = (on) => {
    root.classList.toggle('is-auto', on);
    hold.setAttribute('aria-pressed', String(!on));
    hold.setAttribute('aria-label', on ? 'Zastavit střídání projektů' : 'Spustit střídání projektů');
  };
  auto(true);
  const next = (d) => set(((state - 1 + d + count) % count) + 1, d);
  rail.addEventListener('animationend', () => { if (state) next(1); });
  hold.addEventListener('click', () => auto(!root.classList.contains('is-auto')));
  const text = (e) => e.target.closest?.('.panel__text, .rail');
  pin.addEventListener('pointerover', (e) => root.classList.toggle('is-held', e.pointerType === 'mouse' && !!text(e)));
  pin.addEventListener('pointerleave', () => root.classList.remove('is-held'));
  pin.addEventListener('focusin', (e) => root.classList.toggle('is-held', !!text(e)));
  pin.addEventListener('focusout', () => root.classList.remove('is-held'));

  // ---------- ovládání ----------
  const jump = (i) => {
    if (i) { auto(false); project = i; set(i); }
    scrollTo({ top: i ? show.offsetTop + range() * 0.5 : 0, behavior: i || scrollY < innerHeight * 2 ? 'instant' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]');
    if (!a) return;
    e.preventDefault();
    jump(+a.dataset.go);
    history.replaceState(null, '', a.getAttribute('href'));
  });
  addEventListener('keydown', (e) => {
    if (!state || !pinned || !/^Arrow(Left|Right)$/.test(e.key) || e.target.closest('input, textarea')) return;
    auto(false);
    next(e.key === 'ArrowRight' ? 1 : -1);
  });
  let touch = null;
  pin.addEventListener('touchstart', (e) => { touch = e.target.closest('.rail') || e.touches.length > 1 ? null : e.touches[0]; }, { passive: true });
  pin.addEventListener('touchend', (e) => {
    if (!touch || !state) return;
    const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { auto(false); next(dx < 0 ? 1 : -1); }
    touch = null;
  }, { passive: true });
  const fromHash = () => {
    const i = panels.findIndex((p) => `#${p.dataset.panel}` === location.hash);
    if (i > 0) jump(i);
  };
  addEventListener('hashchange', fromHash);
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => scene.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
  }

  // ---------- kreslí se jen to, co je vidět ----------
  let pinned = true, prev = 0, raf = 0;
  const loop = (now) => {
    raf = 0;
    if (!pinned) return;
    scene.frame(Math.min(0.05, Math.max(0, now - prev) / 1000 || 0.016));
    prev = now;
    raf = requestAnimationFrame(loop);
  };
  const place = () => {
    root.classList.toggle('is-out', !pinned);
    if (pinned && !raf) { prev = performance.now(); raf = requestAnimationFrame(loop); }
  };
  new IntersectionObserver(([e]) => { pinned = e.isIntersecting; place(); }, { rootMargin: '10% 0px' }).observe(pin);
  new ResizeObserver(() => scene.resize()).observe(canvas);
  place();

  fromHash();
  read();
}

// Scény projektů: jemné přiblížení při rolování a živý obsah na displejích telefonů.
function initDrift() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shots = [...document.querySelectorAll('[data-shot]')].map((el) => ({ el, box: el.firstElementChild, live: el.querySelector('[data-live]'), scene: el.closest('.scene'), next: el.closest('.scene').nextElementSibling, on: false }));
  const rise = document.querySelector('[data-rise]');

  // displej: obdélník ve velikosti telefonu na snímku se perspektivně napne přesně do čtyř rohů na snímku
  const fit = (s) => {
    if (!s.live || still) return;
    const img = s.live.firstElementChild;
    const photo = s.box.firstElementChild, w = s.box.offsetWidth, h = s.box.offsetHeight;
    if (!w || !img.naturalWidth || !photo.complete || !photo.naturalWidth) return;
    const q = JSON.parse(s.live.dataset.live).map(([x, y]) => [x * w, y * h]);
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const W = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.08), H = Math.round(W * 2.199);
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    s.live.style.cssText = `width:${W}px;height:${H}px;border-radius:${(W * 0.146).toFixed(1)}px`;
    s.live.style.transform = `matrix3d(${[a / W, d / W, 0, g / W, b / H, e / H, 0, k / H, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
    s.live.style.setProperty('--end', `${-(img.naturalHeight / img.naturalWidth * W - H).toFixed(0)}px`);
    s.live.hidden = false;
  };
  const move = () => {
    if (still) return;
    const f = rise.getBoundingClientRect();
    if (f.top < innerHeight) rise.firstElementChild.style.transform = `translate3d(0, ${(((innerHeight - f.top) / (innerHeight + f.height) - 0.5) * -9).toFixed(2)}%, 0)`;
    for (const s of shots) {
      if (!s.on) continue;
      // kolik panelu už zakryl následující projekt
      const over = s.next && getComputedStyle(s.next).position === 'sticky' ? Math.max(0, Math.min(1, 1 - s.next.getBoundingClientRect().top / innerHeight)) : 0;
      s.live?.classList.toggle('is-live', over < 0.95);
      if (over === 1) { s.scene.style.setProperty('--over', 1); continue; }
      const r = s.el.getBoundingClientRect();
      const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      // fotka se při příjezdu rozevře do celé plochy, odjíždějící panel potemní pod dalším
      const near = Math.max(0, t);
      s.el.style.clipPath = near > 0.002 ? `inset(${(near * 16).toFixed(2)}% ${(near * 13).toFixed(2)}% round ${(near * 60).toFixed(0)}px)` : '';
      s.scene.style.setProperty('--over', over.toFixed(3));
      s.box.style.transform = `translate3d(0, ${(t * -3).toFixed(2)}%, 0) scale(${(1 + near * 0.16 + over * 0.06).toFixed(4)})`;
    }
  };
  const io = new IntersectionObserver((list) => {
    for (const e of list) {
      const s = shots.find((x) => x.el === e.target);
      s.on = e.isIntersecting;
      s.live?.classList.toggle('is-live', s.on);
      if (s.on && s.live) s.live.firstElementChild.loading = 'eager';
      if (s.on) fit(s);
    }
    move();
  }, { rootMargin: '40% 0px' });
  const ro = new ResizeObserver((list) => { for (const e of list) fit(shots.find((x) => x.el === e.target)); });
  for (const s of shots) {
    io.observe(s.el);
    ro.observe(s.el);
    if (s.live) { const img = s.live.firstElementChild; for (const el of [img, s.box.firstElementChild]) el.addEventListener('load', () => fit(s)); }
  }
  addEventListener('scroll', move, { passive: true });
  move();

  // klávesnice: odkaz v zakrytém panelu si svůj panel vytáhne zpátky nahoru
  const work = document.querySelector('.work');
  const scenes = [...work.querySelectorAll('.scene')];
  work.addEventListener('focusin', (e) => {
    const i = scenes.indexOf(e.target.closest('.scene'));
    if (i < 0 || !e.target.matches(':focus-visible') || getComputedStyle(scenes[i]).position !== 'sticky') return;
    scrollTo({ top: work.offsetTop + scenes[0].previousElementSibling.offsetHeight + i * scenes[i].offsetHeight });
  });
}
