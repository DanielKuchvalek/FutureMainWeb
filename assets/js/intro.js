// Načítání: logo se plní podle toho, jak se web skutečně načítá, a pak se proletí výřezem U na stránku.
// Klasický skript hned za svým prvkem v HTML, aby se rozběhl dřív než 3D knihovna.
(function () {
  var root = document.documentElement;
  var el = document.querySelector('[data-intro]');
  var done = { step: function () {}, open: function () { return Promise.resolve(); } };
  window.intro = done;
  if (!el) return;
  if (!root.classList.contains('gl') || location.hash.length > 1) { el.remove(); return; }

  var seen = false;
  try { seen = !!sessionStorage.getItem('uvod'); sessionStorage.setItem('uvod', '1'); } catch (e) {}

  var c = el.querySelector('canvas'), x = c.getContext('2d');
  var R = new Path2D('M28 0H66C87 0 98 12 98 31C98 46 91 56 79 61L98 89C102 95 99 100 92 100H73C68 100 65 98 62 94L48 73H37V90C37 97 34 100 27 100H10C3 100 0 97 0 90V28C0 10 10 0 28 0Z');
  var U = new Path2D('M34 21V35a15 15 0 0 0 30 0V21');
  var w, h, dpr, base;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    base = Math.min(w, h) * 0.26 / 100;
  }
  size();
  addEventListener('resize', size);

  var goal = 0.18, level = 0, wave = 1, flight = -1, last = 0, landed;
  function draw(now) {
    var dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    level += (goal - level) * (1 - Math.exp(-dt * (goal === 1 ? 6.5 : 2.4)));
    if (goal === 1 && level > 0.985) level = 1;
    if (landed && flight < 0 && level === 1) { flight = 0; landed(); landed = null; }
    if (flight >= 0) flight = Math.min(1, flight + dt / 1.25);

    var f = Math.max(0, flight);
    // nejdřív se logo nadechne, pak se rozletí proti divákovi
    var pull = Math.sin(Math.min(1, f / 0.22) * Math.PI) * 0.07;
    var t = Math.max(0, (f - 0.12) / 0.88);
    var need = Math.hypot(w, h) / 2 / 6.2 * 1.15;
    var zoom = base * (1 - pull) * Math.pow(need / base, t * t * (3 - 2 * t) * 0.35 + t * t * t * 0.65);

    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#f2f3f5';
    x.fillRect(0, 0, c.width, c.height);
    // střed letu je v oblouku písmene U
    x.setTransform(zoom * dpr, 0, 0, zoom * dpr, (w / 2 - 49 * zoom) * dpr, (h / 2 - 50 * zoom) * dpr);
    x.fillStyle = '#d9dce1';
    x.fill(R);
    if (level === 1) { x.fillStyle = '#ff4a0a'; x.fill(R); }
    else {
      x.save();
      x.clip(R);
      x.fillStyle = '#ff4a0a';
      x.beginPath();
      x.moveTo(-5, 105);
      for (var i = -5; i <= 105; i += 5) {
        x.lineTo(i, 103 - level * 108 + Math.sin(i * 0.075 + now * 0.0042) * 2.6 * wave + Math.sin(i * 0.13 - now * 0.003) * 1.3 * wave);
      }
      x.lineTo(105, 105);
      x.fill();
      x.restore();
    }
    x.lineCap = 'round';
    x.lineWidth = 12.5;
    x.strokeStyle = '#f2f3f5';
    x.stroke(U);
    if (f > 0) {
      x.globalCompositeOperation = 'destination-out';
      x.strokeStyle = 'rgba(0,0,0,' + Math.min(1, f / 0.16) + ')';
      x.stroke(U);
    }
    if (f < 1) requestAnimationFrame(draw);
    else { removeEventListener('resize', size); el.remove(); }
  }
  requestAnimationFrame(draw);

  window.intro = {
    step: function (v) { goal = Math.max(goal, v); },
    // doplní logo, počká na nejkratší dobu a splní se v okamžiku, kdy začíná průlet
    open: function () {
      return new Promise(function (ok) {
        var start = function () { landed = ok; goal = 1; };
        setTimeout(start, seen ? 0 : Math.max(0, 900 - performance.now()));
      });
    },
    skip: function () { el.remove(); }
  };
})();
