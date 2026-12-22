// Projekty: každý má vlastní plochu, která se rozehrává podle rolování (proměnná --t, 0 → 1).
// K tomu natočené ukázky v telefonech, mapa turnajů a docházka na vyzkoušení.

export function initCases() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cases = [...document.querySelectorAll('[data-case]')].map((el) => ({ el, t: 0, on: false, marks: [...el.querySelectorAll('[data-at]')] }));
  initFilms(still);
  initMap(cases);
  initPoll(still);

  // klávesnice: zaostřený prvek si svou plochu vždy vytáhne celou do okna
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest?.('[data-case]');
    if (!el || !e.target.matches(':focus-visible')) return;
    const r = el.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + Math.max(0, r.height - innerHeight) * 0.6, behavior: 'instant' });
  });
  if (still || !('IntersectionObserver' in window)) return;

  // ---------- průběh scény, plynule dobíhá za kolečkem ----------
  let raf = 0, last = 0;
  const target = (c) => {
    const r = c.el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (innerHeight - r.top) / r.height));
  };
  const put = (c) => {
    c.el.style.setProperty('--t', c.t.toFixed(4));
    for (const m of c.marks) m.classList.toggle('is-in', c.t > +m.dataset.at);
  };
  const tick = (now) => {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000 || 0.016) * 11);
    last = now;
    let busy = false;
    for (const c of cases) {
      if (!c.on) continue;
      const d = target(c) - c.t;
      c.t = Math.abs(d) < 0.0004 ? c.t + d : c.t + d * k;
      if (Math.abs(d) >= 0.0004) busy = true;
      put(c);
    }
    if (busy) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver((list) => {
    for (const e of list) {
      const c = cases.find((x) => x.el === e.target);
      if (e.isIntersecting && !c.on) { c.t = target(c); put(c); }
      c.on = e.isIntersecting;
      c.el.classList.toggle('is-near', c.on);
    }
    wake();
  }, { rootMargin: '15% 0px' });
  for (const c of cases) io.observe(c.el);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
}

// Ukázky se přehrávají jen v okně a dají se zastavit tlačítkem.
function initFilms(still) {
  const films = [...document.querySelectorAll('[data-film]')];
  for (const f of films) {
    const video = f.querySelector('video'), hold = f.querySelector('button');
    let wanted = !still, seen = false;
    const run = () => {
      if (wanted && seen) video.play().catch(() => {}); else video.pause();
      hold.setAttribute('aria-pressed', String(!wanted));
      hold.setAttribute('aria-label', wanted ? 'Zastavit ukázku' : 'Přehrát ukázku');
    };
    hold.addEventListener('click', () => { wanted = !wanted; run(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: 0.25 }).observe(f);
    else seen = true;
    run();
  }
}

// Kraje se zvednou, když na ně dopadne turnaj, nebo pod myší.
function initMap(cases) {
  const map = document.querySelector('.mapa');
  if (!map) return;
  const areas = new Map([...map.querySelectorAll('g[data-kraj]')].map((g) => [g.dataset.kraj, g]));
  const tags = [...map.querySelectorAll('li[data-kraj]')];
  const sync = () => { for (const t of tags) areas.get(t.dataset.kraj).classList.toggle('is-up', t.classList.contains('is-in')); };
  const mo = new MutationObserver(sync);
  for (const t of tags) mo.observe(t, { attributes: true, attributeFilter: ['class'] });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) for (const t of tags) t.classList.add('is-in');
  map.addEventListener('pointerover', (e) => {
    const id = e.target.closest?.('[data-kraj]')?.dataset.kraj;
    for (const [k, g] of areas) g.classList.toggle('is-over', k === id);
    for (const t of tags) t.classList.toggle('is-over', t.dataset.kraj === id);
  });
  map.addEventListener('pointerleave', () => { for (const x of [...areas.values(), ...tags]) x.classList.remove('is-over'); });
}

// Docházka z ClubOrg: odpověď za Tomáše se hned propíše do přehledu.
function initPoll(still) {
  const poll = document.querySelector('[data-poll]');
  if (!poll) return;
  const sum = poll.querySelector('[data-sum]'), me = poll.querySelector('[data-me]'), ella = poll.querySelector('[data-ella]');
  const votes = [...poll.querySelectorAll('[data-vote]')];
  let mine = 0, other = 0, timer = 0;
  const draw = () => {
    const n = 10 + mine + other;
    sum.textContent = n;
    poll.style.setProperty('--n', n / 16);
  };
  for (const b of votes) b.addEventListener('click', () => {
    mine = +b.dataset.vote;
    for (const v of votes) v.setAttribute('aria-pressed', String(v === b));
    me.textContent = mine ? 'Přijde' : 'Omluven';
    me.className = mine ? 'ok' : 'no';
    draw();
    clearTimeout(timer);
    timer = setTimeout(() => { other = 1; ella.textContent = 'Přijde'; ella.className = 'ok'; draw(); }, still ? 0 : 1300);
  });
  draw();
}
