import Lenis from './vendor/lenis.js';
import { initUI } from './ui.js';
import { initStretch } from './stretch.js';
import { initHero, initBrand } from './hero.js';
import { initBalls } from './balls.js';
import { initScore, initFilter, initVideos } from './demos.js';
import { initScenes } from './scenes.js';

const motion = document.documentElement.classList.contains('motion');

initUI();
initBrand(motion);
initFilter();
initScore(motion);
initVideos(motion);
initHero(motion);
initStretch(motion);

if (motion) {
  // Plynulé rolování jen pro myš; na dotyku zůstává nativní.
  const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
  document.documentElement.addEventListener('menu', (e) => (e.detail ? lenis.stop() : lenis.start()));
  initScenes();
  initBalls();
}
