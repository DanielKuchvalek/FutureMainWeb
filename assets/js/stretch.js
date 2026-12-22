// Velké názvy: vejdou se přesně na šířku sloupce a při rolování se roztáhnou
// z úzkého řezu do širokého (osa wdth proměnného písma Anybody).
import { onScroll, lerp, range, outCubic } from './scroll.js';

const WIDE = 120;
const NARROW = 50;

export function initStretch(motion) {
  const els = [...document.querySelectorAll('[data-stretch]')];

  const fit = () => {
    for (const el of els) {
      const cs = getComputedStyle(el.parentElement);
      const room = el.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const keep = el.style.fontStretch;
      el.style.cssText = `font-size:100px;font-stretch:${WIDE}%;width:max-content`;
      const natural = el.getBoundingClientRect().width;
      const cap = el.dataset.cap ? innerHeight * (innerHeight < 520 ? 0.2 : el.dataset.cap) : Infinity;
      el.style.cssText = `font-size:${Math.min((room / natural) * 99, cap).toFixed(2)}px`;
      el.style.fontStretch = keep || `${motion ? NARROW : WIDE}%`;
    }
  };

  let width = 0;
  const onResize = () => {
    if (innerWidth === width) return;
    width = innerWidth;
    fit();
  };
  addEventListener('resize', onResize);
  onResize();
  document.fonts?.ready.then(fit);

  if (!motion) return;
  for (const el of els) {
    onScroll(el, 'view', (p) => {
      // Podpis v patičce je na konci stránky, proto se řídí zbývající vzdáleností.
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const t = outCubic(el.closest('footer') ? 1 - range(rest, 0, innerHeight * 0.5) : range(p, 0.05, 0.55));
      el.style.fontStretch = `${lerp(NARROW, WIDE, t).toFixed(1)}%`;
    });
  }
}
