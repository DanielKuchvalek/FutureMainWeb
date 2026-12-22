import { initUI } from './ui.js';
import { initStage } from './stage.js';
import { initCases } from './cases.js';
import { initLogo } from './logo.js';

const motion = document.documentElement.classList.contains('motion');

initUI();
initCases(motion);
const stage = initStage(motion);
initLogo(motion, () => stage.arrive());
