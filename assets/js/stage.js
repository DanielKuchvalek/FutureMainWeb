// První obrazovka: seznam projektů a jeden list, který se při změně odlepí a odletí,
// zatímco zespodu přistane nový. Kresleno ve WebGL; bez něj se jen vymění obrázek.

const COLS = 48, ROWS = 28;
const CYCLE = 4200;   // samo přepíná, dokud se návštěvník nezapojí
const FLIGHT = 1050;

const VERT = `
attribute vec2 a;
uniform vec2 res, size, mid, tilt;
uniform float t, wind, dir, lift;
varying vec2 uv; varying float shade;
const float PI = 3.14159265;
// t: 0 = leží na místě, 1 = úplně pryč; dir: -1 odlétá nahoru, 1 přilétá zdola
vec3 bend(vec2 p) {
  float edge = dir < 0. ? 1. - p.y : p.y;
  float k = t * t * (3. - 2. * t);
  vec3 q = vec3((p - .5) * size, 0.);
  float curl = sin(min(1., edge * .75 + .25) * PI * .5 * min(1., t * 2.2));
  q.z += curl * size.y * .62 * min(1., t * 1.8) * edge;
  q.y += dir * k * res.y * 1.25 - dir * curl * size.y * .1 * t;
  q.x += k * size.x * .12 * (p.y - .3);
  q.z += sin(p.x * 4.2 + p.y * 2.1 + wind * 1.1) * (5. + 60. * t * (1. - t) * 2.);
  q.z += sin(p.x * 2.3 - p.y * 3.4 - wind * .8) * 4.;
  float ry = tilt.x * .11 + dir * t * .25, rx = tilt.y * .09 - dir * t * .5;
  q.xz = mat2(cos(ry), -sin(ry), sin(ry), cos(ry)) * q.xz;
  q.yz = mat2(cos(rx), sin(rx), -sin(rx), cos(rx)) * q.yz;
  return q;
}
void main() {
  vec3 q = bend(a);
  vec3 dx = bend(a + vec2(.01, 0.)) - q, dy = bend(a + vec2(0., .01)) - q;
  vec3 n = normalize(cross(dx, dy));
  shade = dot(n, normalize(vec3(-.35, -.5, 1.)));
  uv = a;
  if (lift > 0.) { q.xy += vec2(.0, 26. + q.z * .12); q.xy *= 1. + lift * .02; q.z = 0.; }
  float w = 1600. / (1600. - q.z);
  vec2 c = mid + q.xy * w;
  gl_Position = vec4((c.x / res.x * 2. - 1.), 1. - c.y / res.y * 2., 0., 1.);
}`;
const FRAG = `
precision highp float;
uniform sampler2D tex; uniform vec2 size; uniform float lift, t, ready;
varying vec2 uv; varying float shade;
float box(vec2 p, float r) { vec2 d = abs(p) - size * .5 + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
void main() {
  if (lift > 0.) {
    float d = box((uv - .5) * size * 1., 40.);
    gl_FragColor = vec4(.055, .133, .188, 1.) * smoothstep(0., -60., d) * .17 * (1. - t);
    return;
  }
  float d = box((uv - .5) * size, 14.);
  float mask = 1. - smoothstep(-1.2, 0., d);
  vec3 c = mix(vec3(1.), texture2D(tex, uv).rgb, ready);
  float flat_ = .815;
  c *= clamp(1. + (shade - flat_) * .55, .7, 1.12);
  gl_FragColor = vec4(c, 1.) * mask;
}`;

export function initStage(motion) {
  const stage = document.querySelector('[data-stage]');
  const links = [...document.querySelectorAll('[data-project]')];
  const sheet = document.querySelector('[data-sheet]');
  const img = sheet.querySelector('img');
  const theme = document.querySelector('meta[name="theme-color"]');
  const gl = motion ? initSheet(stage, sheet) : null;

  let current = 0, timer = 0, free = true;

  const show = (i) => {
    if (i === current) return;
    const forward = i > current || (current === links.length - 1 && i === 0);
    current = i;
    const a = links[i];
    links.forEach((l) => l.classList.toggle('is-on', l === a));
    stage.style.setProperty('--tint', a.dataset.tint);
    theme.content = a.dataset.tint;
    sheet.href = a.getAttribute('href');
    sheet.setAttribute('aria-label', `Otevřít projekt ${a.querySelector('.name').textContent}`);
    img.src = a.dataset.img;
    gl?.go(a.dataset.img, forward);
  };

  const stop = () => { free = false; clearInterval(timer); };
  links.forEach((a, i) => {
    // krátká prodleva, ať přejezd myší přes seznam nespustí všechny listy naráz
    let wait = 0;
    a.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      stop();
      wait = setTimeout(() => show(i), 90);
    });
    a.addEventListener('pointerleave', () => clearTimeout(wait));
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { stop(); show(i); } });
    // na dotyku první klepnutí projekt ukáže, druhé otevře
    a.addEventListener('click', (e) => {
      stop();
      if (i !== current) { e.preventDefault(); e.stopPropagation(); show(i); }
    });
  });

  // přejetí prstem po listu = další / předchozí
  let sx = 0, sy = 0;
  sheet.addEventListener('touchstart', (e) => { stop(); sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    e.preventDefault();
    show((current + (dx < 0 ? 1 : links.length - 1)) % links.length);
  });
  ['keydown', 'wheel', 'touchmove'].forEach((n) => addEventListener(n, stop, { once: true, passive: true }));
  sheet.addEventListener('pointerenter', stop);

  return {
    arrive() {
      gl?.arrive();
      links.slice(1).forEach((a) => gl ? gl.preload(a.dataset.img) : (new Image().src = a.dataset.img));
      if (motion && free) {
        timer = setInterval(() => {
          if (!document.hidden && !document.querySelector('dialog[open]') && scrollY < 100) show((current + 1) % links.length);
        }, CYCLE);
      }
    },
  };
}

function initSheet(stage, slot) {
  const canvas = document.querySelector('[data-canvas]');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  document.documentElement.classList.add('has-gl');

  const pts = [], idx = [];
  for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) pts.push(x / COLS, y / ROWS);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const i = y * (COLS + 1) + x;
    idx.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = Object.fromEntries(['res', 'size', 'mid', 'tilt', 't', 'wind', 'dir', 'lift', 'ready'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  const textures = new Map();
  const load = (src) => {
    if (textures.has(src)) return textures.get(src);
    const item = { tex: gl.createTexture(), ready: 0 };
    textures.set(src, item);
    const im = new Image();
    im.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, item.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      item.ready = 1;
    };
    im.src = src;
    return item;
  };

  let w = 0, h = 0, dpr = 1, size = [1, 1], mid = [0, 0];
  const resize = () => {
    const s = stage.getBoundingClientRect(), r = slot.getBoundingClientRect();
    w = s.width; h = s.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    size = [r.width, r.height];
    mid = [r.left - s.left + r.width / 2, r.top - s.top + r.height / 2];
  };
  new ResizeObserver(resize).observe(stage);
  new ResizeObserver(resize).observe(slot);
  document.fonts?.ready.then(resize);
  resize();

  // listy na scéně: { item, from, to, start, dir }
  let sheets = [];
  const first = load(slot.querySelector('img').getAttribute('src'));
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer: fine)').matches) {
    stage.addEventListener('pointermove', (e) => {
      tilt.tx = (e.clientX - mid[0]) / w * 1.6;
      tilt.ty = (e.clientY - mid[1]) / h * 1.6;
    });
    stage.addEventListener('pointerleave', () => { tilt.tx = tilt.ty = 0; });
  }

  const draw = (s, t, wind, shadow) => {
    gl.uniform1f(U.t, t);
    gl.uniform1f(U.dir, s.dir);
    gl.uniform1f(U.lift, shadow ? 1 : 0);
    gl.uniform1f(U.ready, s.item.ready);
    gl.uniform1f(U.wind, wind);
    gl.bindTexture(gl.TEXTURE_2D, s.item.tex);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  };

  let visible = true;
  const loop = (now) => {
    if (!visible) return;
    tilt.x += (tilt.tx - tilt.x) * 0.06;
    tilt.y += (tilt.ty - tilt.y) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, w, h);
    gl.uniform2f(U.size, ...size);
    gl.uniform2f(U.mid, ...mid);
    gl.uniform2f(U.tilt, tilt.x, tilt.y);
    sheets = sheets.filter((s) => !(s.leaving && now - s.start > FLIGHT));
    // odlétající list je vždy nahoře
    for (const s of [...sheets].sort((a, b) => a.leaving - b.leaving)) {
      const k = Math.min(1, Math.max(0, (now - s.start) / FLIGHT));
      const t = s.leaving ? s.t0 + (1 - s.t0) * k ** 1.25 : (1 - k) ** 3;
      s.t = t;
      draw(s, t, now / 1000, true);
      draw(s, t, now / 1000, false);
    }
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !was) requestAnimationFrame(loop);
  }).observe(stage);
  requestAnimationFrame(loop);

  const add = (item, dir, delay = 0) => sheets.push({ item, dir, leaving: false, start: performance.now() + delay, t: 1, t0: 0 });

  return {
    preload: load,
    arrive: () => add(first, 1),
    go(src, forward) {
      const now = performance.now();
      for (const s of sheets) if (!s.leaving) {
        s.leaving = true;
        s.t0 = s.dir === (forward ? -1 : 1) ? s.t : s.t < 0.5 ? 0 : s.t;
        s.dir = s.t > 0.5 ? s.dir : forward ? -1 : 1;
        s.start = now;
      }
      add(load(src), forward ? 1 : -1, 120);
    },
  };
}
