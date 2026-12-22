// Malé živé ukázky u projektů: výsledková tabule, filtr turnajů, videa.

// Výsledky z lionshandball.cz (4. 10. 2026)
const RESULTS = [
  ['Muži', 'Baník Most', 33, 27, 'LIONS'],
  ['Ženy', 'LIONS', 37, 23, 'Sokol Kobylisy II'],
  ['Mladší dorostenky', 'LIONS', 50, 18, 'Házená Mělník'],
  ['Starší žáci', 'Sparta Kutná Hora', 29, 37, 'LIONS'],
  ['Starší žákyně', 'LIONS', 23, 19, 'HC Kolín'],
  ['Starší žáci', 'Spartak Příbram', 26, 55, 'LIONS'],
];

export function initScore(motion) {
  const el = document.querySelector('[data-score]');
  const $ = (s) => el.querySelector(s);
  const digits = $('[data-digits]');
  const reel = `<span>${[...'0123456789'].map((n) => `<i>${n}</i>`).join('')}</span>`;
  digits.innerHTML = [0, 1, ':', 2, 3]
    .map((d) => (d === ':' ? '<span class="score__colon">:</span>' : `<span class="digit">${reel}</span>`)).join('');
  const reels = [...digits.querySelectorAll('.digit > span')];

  let i = 0, timer = 0;
  const show = (announce) => {
    const [league, home, a, b, away] = RESULTS[i];
    [...`${a}${b}`].forEach((n, k) => {
      reels[k].style.transitionDelay = `${k * 70}ms`;
      reels[k].style.transform = `translateY(${-n}em)`;
    });
    $('[data-home]').textContent = home;
    $('[data-away]').textContent = away;
    $('[data-league]').textContent = league;
    $('[data-score-text]').textContent = `${league}: ${home} ${a}, ${away} ${b}`;
    $('[data-score-text]').setAttribute('aria-live', announce ? 'polite' : 'off');
  };
  const next = (announce) => { i = (i + 1) % RESULTS.length; show(announce); };

  let manual = false;
  $('[data-next]').addEventListener('click', () => {
    manual = true;               // kdo si listuje sám, tomu už tabule neutíká
    clearInterval(timer);
    next(true);
  });
  if (!motion) return show(false);
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (!e.isIntersecting) return;
    show(false);
    if (!manual) timer = setInterval(() => next(false), 3600);
  }, { threshold: 0.4 }).observe(digits);
}

export function initFilter() {
  const el = document.querySelector('[data-filter]');
  const rows = [...el.querySelectorAll('.t-row')];
  el.addEventListener('change', (e) => {
    const cat = e.target.value;
    rows.forEach((r) => r.classList.toggle('is-out', cat !== 'all' && r.dataset.cat !== cat));
  });
}

export function initVideos(motion) {
  for (const video of document.querySelectorAll('[data-autoplay]')) {
    const btn = video.parentElement.querySelector('[data-video-toggle]');
    let stopped = !motion;
    const sync = () => (btn.textContent = video.paused ? 'Pustit' : 'Zastavit');
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    btn.addEventListener('click', () => {
      stopped = !video.paused;
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) video.pause();
      else if (!stopped) video.play().catch(() => {});
    }, { threshold: 0.35 }).observe(video);
  }
}
