import { initUI } from './ui.js';
import { initShow } from './show.js';
import { initMotion } from './motion.js';

window.intro?.step(0.45);
initUI();
initMotion();
initShow();
