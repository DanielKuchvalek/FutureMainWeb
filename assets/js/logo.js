// Logo: při příchodu se dlaždice s U uprostřed obrazovky promění v R a odletí do hlavičky.
import { shape } from './mark.js';

const clamp = (t) => Math.min(1, Math.max(0, t));
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const spring = (t) => 1 - Math.exp(-6 * t) * Math.cos(7.5 * t);

export function initLogo(motion, onLand) {
  const root = document.documentElement;
  const brand = document.querySelector('[data-brand]');
  if (root.classList.contains('intro')) intro(brand.querySelector('svg'), root, onLand);
  else onLand();
  if (!motion) return;
  hover(brand, brand.querySelector('svg'));
  const foot = document.querySelector('[data-foot]');
  hover(foot, foot.querySelector('svg'));
}

function intro(svg, root, onLand) {
  const r = svg.getBoundingClientRect();
  const big = Math.min(innerWidth * 0.5, innerHeight * 0.46);
  const s0 = big / r.width;
  const x0 = innerWidth / 2 - (r.left + r.width / 2);
  const y0 = innerHeight / 2 - (r.top + r.height / 2);
  let t0 = 0, landed = false;
  shape(svg, 0);
  const frame = (now) => {
    t0 ||= now;
    const t = (now - t0) / 1000;
    const grow = spring(clamp(t / 0.7));
    const fly = inOut(clamp((t - 1.35) / 0.75));
    shape(svg, spring(clamp((t - 0.55) / 0.8)));
    const s = (s0 + (1 - s0) * fly) * (fly > 0 ? 1 : grow);
    svg.style.transform = `translate(${x0 * (1 - fly)}px, ${y0 * (1 - fly)}px) scale(${s})`;
    if (!landed && t > 1.6) {
      landed = true;
      root.classList.remove('intro');
      onLand();
    }
    if (fly < 1) requestAnimationFrame(frame);
    else {
      svg.style.transform = '';
      shape(svg, 1);
    }
  };
  requestAnimationFrame(frame);
}

// Pod myší se vrátí na U a zase zpátky na R.
function hover(el, svg) {
  if (!matchMedia('(hover: hover)').matches) return;
  let m = 1, v = 0, target = 1, raf = 0;
  const tick = () => {
    v = (v + (target - m) * 0.09) * 0.76;
    m += v;
    if (Math.abs(target - m) < 0.002 && Math.abs(v) < 0.002) { m = target; v = 0; }
    shape(svg, m);
    raf = m === target && v === 0 ? 0 : requestAnimationFrame(tick);
  };
  const to = (x) => () => { target = x; raf ||= requestAnimationFrame(tick); };
  el.addEventListener('pointerenter', to(0));
  el.addEventListener('pointerleave', to(1));
}
