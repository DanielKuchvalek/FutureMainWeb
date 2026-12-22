// Společná smyčka pro animace řízené rolováním.
// Pozice prvků se měří jen při změně rozměrů, ne při každém snímku.

const items = new Set();
let queued = false;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const outCubic = (t) => 1 - (1 - t) ** 3;

function measure(item) {
  const r = item.el.getBoundingClientRect();
  item.top = r.top + scrollY;
  item.height = r.height;
}

function run() {
  queued = false;
  const y = scrollY;
  const vh = innerHeight;
  for (const item of items) {
    const p = item.mode === 'pin'
      ? (y - item.top) / Math.max(1, item.height - vh)   // 0 = přišpendleno, 1 = konec
      : (y + vh - item.top) / (vh + item.height);        // 0 = vjíždí zdola, 1 = zmizel nahoře
    if (p < -0.2 && item.last < -0.2) continue;
    if (p > 1.2 && item.last > 1.2) continue;
    item.last = p;
    item.fn(clamp(p), p);
  }
}

export function request() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(run);
  }
}

function refresh() {
  for (const item of items) {
    measure(item);
    item.last = NaN;
  }
  request();
}

export function onScroll(el, mode, fn) {
  const item = { el, mode, fn, last: NaN, top: 0, height: 0 };
  measure(item);
  items.add(item);
  request();
}

addEventListener('scroll', request, { passive: true });
addEventListener('resize', refresh);
addEventListener('load', refresh);
new ResizeObserver(refresh).observe(document.body);
document.fonts?.ready.then(refresh);
