// Míče z proballu: padají, odrážejí se a dají se házet myší. Na dotyku je klepnutí vykopne.
const G = 2600;        // px/s²
const BOUNCE = 0.62;
const FRICTION = 0.995;

export function initBalls() {
  const area = document.querySelector('[data-balls]');
  const nodes = [...area.querySelectorAll('.ball')];
  let w = 0, h = 0, running = false, last = 0, dropped = false, held = null;

  const balls = nodes.map((el) => ({ el, k: +el.dataset.r, x: 0, y: -9999, vx: 0, vy: 0, a: Math.random() * 6, r: 60 }));

  const resize = () => {
    const pw = w;
    w = area.clientWidth;
    h = area.clientHeight;
    const base = Math.min(150, Math.max(66, w * 0.092));
    for (const b of balls) {
      b.r = base * b.k;
      b.el.style.setProperty('--s', `${b.r * 2}px`);
      if (dropped) { b.x *= w / (pw || w); b.y = Math.min(b.y, h - b.r); }
      place(b);
    }
  };
  const place = (b) => {
    b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0) rotate(${b.a}rad)`;
  };

  const drop = () => {
    dropped = true;
    balls.forEach((b, i) => {
      b.x = w * (0.1 + 0.8 * ((i * 0.37 + 0.15) % 1));
      b.y = h * 0.35 - i * b.r * 1.7 - b.r;
      b.vx = (i % 2 ? -1 : 1) * (120 + i * 40);
      b.vy = 0;
    });
  };

  const step = (dt) => {
    for (const b of balls) {
      if (b === held) continue;
      b.vy += G * dt;
      b.vx *= FRICTION;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > h - b.r) {
        b.y = h - b.r;
        b.vy = Math.abs(b.vy) < 90 ? 0 : -b.vy * BOUNCE;
        b.vx *= 0.985;
      }
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * BOUNCE; }
      if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * BOUNCE; }
      b.a += (b.vx * dt) / b.r;
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const ma = a === held ? 0 : 1 / (a.r * a.r), mb = b === held ? 0 : 1 / (b.r * b.r), sum = ma + mb;
      const push = (min - d) / sum;
      a.x -= nx * push * ma; a.y -= ny * push * ma;
      b.x += nx * push * mb; b.y += ny * push * mb;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel > 0) continue;
      const imp = (-(1 + (rel < -80 ? BOUNCE : 0)) * rel) / sum;
      a.vx -= imp * nx * ma; a.vy -= imp * ny * ma;
      b.vx += imp * nx * mb; b.vy += imp * ny * mb;
    }
    for (const b of balls) {
      b.x = Math.min(w - b.r, Math.max(b.r, b.x));
      b.y = Math.min(h - b.r, b.y);
    }
  };

  const loop = (now) => {
    if (!running) return;
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    for (let i = 0; i < 3; i++) step(dt / 3);
    balls.forEach(place);
    requestAnimationFrame(loop);
  };

  const local = (e) => {
    const r = area.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  for (const b of balls) {
    b.el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      e.preventDefault();
      b.el.setPointerCapture(e.pointerId);
      b.el.classList.add('is-held');
      held = b;
      const p = local(e);
      b.grab = { dx: b.x - p.x, dy: b.y - p.y, t: e.timeStamp };
      b.vx = b.vy = 0;
    });
    b.el.addEventListener('pointermove', (e) => {
      if (held !== b) return;
      const p = local(e);
      const nx = Math.min(w - b.r, Math.max(b.r, p.x + b.grab.dx));
      const ny = Math.min(h - b.r, p.y + b.grab.dy);
      const dt = Math.max(0.008, (e.timeStamp - b.grab.t) / 1000);
      b.vx = b.vx * 0.5 + ((nx - b.x) / dt) * 0.5;
      b.vy = b.vy * 0.5 + ((ny - b.y) / dt) * 0.5;
      b.grab.t = e.timeStamp;
      b.x = nx; b.y = ny;
    });
    const release = (e) => {
      if (held !== b) return;
      held = null;
      b.el.classList.remove('is-held');
      if (e.timeStamp - b.grab.t > 90) b.vx = b.vy = 0; // chvíli v klidu = jen pustit
      b.vx = Math.max(-2600, Math.min(2600, b.vx));
      b.vy = Math.max(-2600, Math.min(2600, b.vy));
    };
    b.el.addEventListener('pointerup', release);
    b.el.addEventListener('pointercancel', release);
    b.el.addEventListener('click', (e) => {
      if (e.pointerType === 'mouse') return;
      b.vy = -1500;
      b.vx = (b.x - local(e).x) * 14 + (Math.random() - 0.5) * 300;
    });
  }

  new ResizeObserver(resize).observe(area);
  resize();
  new IntersectionObserver(([e]) => {
    const on = e.isIntersecting;
    if (on && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    } else if (!on) running = false;
  }).observe(area);
  // Spadnou, až když je vidět spodní část sekce.
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { drop(); io.disconnect(); }
  }, { rootMargin: '0px 0px -10% 0px' }).observe(area.querySelector('.btn'));
}
