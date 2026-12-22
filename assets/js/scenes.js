// Scény řízené rolováním: řeka, telefony ClubOrg, posun stránky kempu, stavba webu, seznam služeb.
import { onScroll, range, lerp, inOut, outCubic } from './scroll.js';

export function initScenes() {
  river();
  club();
  camp();
  build();
  services();
}

function river() {
  const el = document.querySelector('[data-river]');
  const paths = el.querySelectorAll('path');
  onScroll(el, 'view', (p) => {
    for (const path of paths) path.style.strokeDashoffset = String(1 - range(p, 0.12, 0.72));
  });
}

function club() {
  const el = document.querySelector('[data-club]');
  const track = el.querySelector('[data-club-track]');
  let far = 0;
  const measure = () => (far = Math.max(0, track.scrollWidth - innerWidth));
  new ResizeObserver(measure).observe(track);
  addEventListener('resize', measure);
  measure();
  onScroll(el, 'pin', (p) => {
    track.style.transform = `translate3d(${-far * range(p, 0.04, 0.95)}px, 0, 0)`;
  });
  // Klávesnice: při přesunu fokusu nesmí prohlížeč sám posunout přišpendlený pruh.
  const view = el.querySelector('[data-club-view]');
  view.addEventListener('scroll', () => (view.scrollLeft = 0));
}

function camp() {
  const el = document.querySelector('[data-camp]');
  const scroller = el.querySelector('[data-scroller]');
  const img = scroller.querySelector('img');
  onScroll(el, 'view', (p) => {
    const far = Math.max(0, img.offsetHeight - scroller.clientHeight);
    img.style.transform = `translate3d(0, ${-far * range(p, 0.25, 0.85)}px, 0)`;
  });
}

function build() {
  const el = document.querySelector('[data-process]');
  const steps = [...el.querySelectorAll('.step')];
  const brief = el.querySelector('[data-brief]');
  const wires = [...el.querySelectorAll('[data-wire] path')];
  const real = el.querySelector('[data-real]');
  const edge = el.querySelector('[data-edge]');
  const url = el.querySelector('[data-url]');
  const phone = el.querySelector('[data-build-phone]');
  const address = url.textContent;

  // Zadání se vypisuje po slovech.
  const words = brief.textContent.trim().split(' ');
  brief.innerHTML = '';
  const spans = words.map((word) => {
    const s = document.createElement('span');
    s.textContent = word;
    brief.append(s, ' ');
    return s;
  });

  onScroll(el, 'pin', (p) => {
    const now = p < 0.24 ? 0 : p < 0.5 ? 1 : p < 0.77 ? 2 : 3;
    steps.forEach((s, i) => s.classList.toggle('is-on', i === now));

    const said = range(p, 0, 0.17) * (spans.length + 2) + 2;
    spans.forEach((s, i) => (s.style.opacity = i < said ? 1 : 0));
    brief.style.transform = `translateY(${-inOut(range(p, 0.21, 0.28)) * 160}%)`;

    const drawn = range(p, 0.26, 0.48);
    wires.forEach((w, i) => {
      const a = (i / wires.length) * 0.7;
      const t = range(drawn, a, a + 0.3);
      w.style.strokeDashoffset = String(1 - t);
      w.style.opacity = t > 0 ? 1 : 0;
    });

    const built = inOut(range(p, 0.52, 0.74));
    real.style.clipPath = `inset(0 ${(1 - built) * 100}% 0 0)`;
    edge.style.left = `${built * 100}%`;
    edge.style.opacity = built > 0 && built < 1 ? 1 : 0;

    url.textContent = address.slice(0, Math.round(range(p, 0.77, 0.85) * address.length)) || '\u00a0';
    phone.style.transform = `translateY(${lerp(130, 0, outCubic(range(p, 0.82, 0.94)))}vh)`;
  });
}

function services() {
  const list = document.querySelector('[data-services]');
  const rows = [...list.children];
  const set = (row) => rows.forEach((r) => r.classList.toggle('is-on', r === row));
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    rows.forEach((r) => r.addEventListener('pointerenter', () => set(r)));
    list.addEventListener('pointerleave', () => set(null));
    return;
  }
  // Na dotyku se roztáhne ten řádek, který je zrovna uprostřed obrazovky.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) set(e.target);
  }, { rootMargin: '-48% 0px -48% 0px' });
  rows.forEach((r) => io.observe(r));
}
