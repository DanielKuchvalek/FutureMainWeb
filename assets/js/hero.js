// Úvod: mozaika naší práce je vidět skrz logo. Po načtení se dlaždice s U promění v R,
// při rolování do něj pohled vletí, až mozaika zaplní celou obrazovku.
import { onScroll, clamp, lerp, range, inOut } from './scroll.js';
import { bodyPath, uPath, uWidth } from './mark.js';

const INK = '#0e2230';
const FOCUS = { x: 18.5, y: 68 }; // místo v noze R, kterým se vlétá dovnitř

const springy = (t) => 1 - Math.exp(-6 * t) * Math.cos(7.5 * t); // lehký překmit

export function initHero(motion) {
  const canvas = document.querySelector('[data-canvas]');
  const slot = document.querySelector('[data-slot]');
  const slab = document.querySelector('[data-slab]');
  const hero = document.querySelector('[data-hero]');
  const ctx = canvas.getContext('2d');
  const strips = [];

  let w = 0, h = 0, dpr = 1;
  let box = { x: 0, y: 0, s: 1 };
  let zoom = 0;
  let visible = true;
  let start = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const resize = () => {
    const pin = canvas.parentElement.getBoundingClientRect();
    const r = slot.getBoundingClientRect();
    w = pin.width; h = pin.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const size = Math.min(r.width, r.height);
    box = { x: r.left - pin.left + (r.width - size) / 2, y: r.top - pin.top + (r.height - size) / 2, s: size / 100 };
    if (!motion) draw(0);
  };

  function draw(now) {
    const t = motion ? (now - start) / 1000 : 9;
    const grow = motion ? clamp(springy(clamp((t - 0.1) / 1.1)), 0, 1.2) : 1;
    const m = motion ? clamp(springy(clamp((t - 1.25) / 1.2)), 0, 1.12) : 1;

    pointer.x += (pointer.tx - pointer.x) * 0.07;
    pointer.y += (pointer.ty - pointer.y) * 0.07;

    // ---- měřítko a poloha loga ----
    const z = inOut(range(zoom, 0, 0.72));
    const full = Math.max(w / 33, h / 40);
    const s = box.s * grow * Math.pow(full / box.s, z);
    const k = clamp((s - box.s) / (full - box.s)) ** 0.35;
    const cx = box.x + 50 * box.s, cy = box.y + 50 * box.s;
    const ax = cx + (FOCUS.x - 50) * box.s * grow, ay = cy + (FOCUS.y - 50) * box.s * grow;
    const ox = lerp(ax, w / 2, k) - FOCUS.x * s;
    const oy = lerp(ay, h / 2, k) - FOCUS.y * s;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // ---- mozaika ----
    const open = z >= 1;
    const x0 = open ? -10 : Math.max(-10, ox), x1 = open ? w + 10 : Math.min(w + 10, ox + 100 * s);
    const span = Math.max(x1 - x0, h * 0.9 * z); // mozaika vyplní viditelnou část loga
    const left = (x0 + x1 - span) / 2;
    const cw = span / 4;
    const y0 = open ? 0 : Math.max(0, oy), y1 = open ? h : Math.min(h, oy + 100 * s);
    ctx.fillStyle = INK;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < 4; i++) {
      const img = strips[i];
      if (!img?.ready) continue;
      const ih = (img.naturalHeight * cw) / img.naturalWidth;
      const dir = i % 2 ? -1 : 1;
      const drift = (motion ? t * 16 * (cw / 150) : 0) + zoom * cw * 1.6 + i * cw * 0.9;
      let y = ((dir * drift) % ih) - ih + y0 + pointer.y * (6 + i * 5);
      const x = left + i * cw + pointer.x * 8;
      for (; y < y1; y += ih) if (y + ih > y0) ctx.drawImage(img, x, y, cw + 0.8, ih);
    }

    // ---- výřez podle loga ----
    if (!open) {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(s, s);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fill(new Path2D(bodyPath(m)));
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = uWidth(m);
      ctx.lineCap = 'round';
      ctx.stroke(new Path2D(uPath(m)));
      ctx.restore();
    }
  }

  const loop = (now) => {
    if (!visible) return;
    draw(now);
    requestAnimationFrame(loop);
  };

  addEventListener('resize', resize);
  document.fonts?.ready.then(resize);

  const load = [1, 2, 3, 4].map((n, i) => new Promise((done) => {
    const img = new Image();
    strips[i] = img;
    img.onload = () => { img.ready = true; if (!motion) draw(0); done(); };
    img.onerror = done;
    img.src = `assets/img/hero/col-${n}.webp`;
  }));
  resize();
  if (!motion) return;

  Promise.race([Promise.all(load), new Promise((r) => setTimeout(r, 1200))]).then(() => {
    resize();
    start = performance.now();
    requestAnimationFrame(loop);
    new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) requestAnimationFrame(loop);
    }).observe(hero);
  });

  if (matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / innerWidth - 0.5) * -2;
      pointer.ty = (e.clientY / innerHeight - 0.5) * -2;
    });
  }

  onScroll(hero, 'pin', (p) => {
    zoom = p;
    slab.style.transform = `translateY(${(1 - inOut(range(p, 0.7, 0.88))) * 101}%)`;
  });
}

// Malé logo v hlavičce: pod myší se vrátí na U a zase zpátky na R.
export function initBrand(motion) {
  const brand = document.querySelector('[data-brand]');
  const u = brand.querySelector('[data-mark-u]');
  const r = brand.querySelector('[data-mark-r]');
  let m = 1, target = 1, raf = 0;
  const tick = () => {
    m += (target - m) * 0.2;
    if (Math.abs(target - m) < 0.004) m = target;
    r.setAttribute('d', bodyPath(m));
    u.setAttribute('d', uPath(m));
    raf = m === target ? 0 : requestAnimationFrame(tick);
  };
  if (!motion || !matchMedia('(hover: hover)').matches) return;
  const to = (v) => () => { target = v; raf ||= requestAnimationFrame(tick); };
  brand.addEventListener('pointerenter', to(0));
  brand.addEventListener('pointerleave', to(1));
}
