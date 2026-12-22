import { initUI } from './ui.js';
import { initShow } from './show.js';
import { initMotion } from './motion.js';
import { initCases } from './cases.js';

window.intro?.step(0.45);
initUI();
initMotion();
initCases();
initShow();
