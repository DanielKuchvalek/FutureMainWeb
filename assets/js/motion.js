// Pohyb mimo úvodní scénu: nadpisy, texty panelů, karty, kroky a odlesk na ceduli.
// Bez tohoto skriptu nebo s omezeným pohybem je všechno rovnou vidět.

export function initMotion() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('fx');

  // ---------- nadpisy vyjíždějí po slovech ----------
  for (const h of document.querySelectorAll('.work > h2, .services > h2, .contact h2, .scene h3')) {
    let i = 0;
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 1) { walk(n); continue; }
        const parts = n.textContent.split(/( +)/).filter(Boolean).map((s) => {
          if (!s.trim()) return document.createTextNode(s);
          const out = document.createElement('span'), inn = document.createElement('span');
          out.className = 'w';
          inn.textContent = s;
          inn.style.setProperty('--i', i++);
          out.append(inn);
          return out;
        });
        n.replaceWith(...parts);
      }
    };
    walk(h);
  }
  const order = (list) => list.forEach((el, i) => el.style.setProperty('--i', i));
  for (const s of document.querySelectorAll('.scene__text')) order([...s.querySelectorAll('p, li, .btn')]);
  order([...document.querySelectorAll('.services li')]);
  order([...document.querySelectorAll('.contact__intro li')]);

  // ---------- co se objeví v okně, rozehraje se jednou ----------
  const parts = document.querySelectorAll('.work > h2, .scene__text, .services > h2, .services li, .contact__intro, .contact__card, .site-footer__info');
  const show = (el) => { el.classList.add('is-seen'); io.unobserve(el); };
  const io = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) show(e.target); }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  for (const el of parts) { el.classList.add('fx-part'); io.observe(el); }
  document.addEventListener('focusin', (e) => { const p = e.target.closest('.fx-part:not(.is-seen)'); if (p) show(p); });

  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  // ---------- štítek u kurzoru nad fotkou projektu, klik otevře web ----------
  const tag = document.createElement('div');
  tag.className = 'tag';
  tag.setAttribute('aria-hidden', 'true');
  tag.innerHTML = '<span>Otevřít web</span>';
  document.body.append(tag);
  let on = null, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const glide = () => {
    x += (tx - x) * 0.2;
    y += (ty - y) * 0.2;
    tag.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    raf = on || Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(glide) : 0;
  };
  const over = (shot) => { on = shot; tag.classList.toggle('is-on', !!shot); };
  document.addEventListener('pointermove', (e) => {
    const shot = e.pointerType === 'mouse' ? e.target.closest?.('.scene__shot') : null;
    tx = e.clientX;
    ty = e.clientY;
    if (shot && !on && !raf) { x = tx; y = ty; }
    if (shot !== on) over(shot);
    if (on && !raf) raf = requestAnimationFrame(glide);
  }, { passive: true });
  addEventListener('scroll', () => { if (on && !document.elementFromPoint(tx, ty)?.closest('.scene__shot')) over(null); }, { passive: true });
  for (const shot of document.querySelectorAll('.scene__shot')) {
    shot.addEventListener('click', () => shot.closest('.scene').querySelector('.btn').click());
  }

  // ---------- odlesk na kovové ceduli jde za myší ----------
  const sign = document.querySelector('[data-rise]');
  sign?.addEventListener('pointermove', (e) => {
    const r = sign.getBoundingClientRect();
    sign.classList.add('is-lit');
    sign.style.setProperty('--gx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
  }, { passive: true });
  sign?.addEventListener('pointerleave', () => sign.classList.remove('is-lit'));
}
