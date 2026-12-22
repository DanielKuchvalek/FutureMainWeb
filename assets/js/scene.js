// Jedna 3D scéna přes celou stránku: chromové logo ve tmě -> přistane na víku notebooku
// -> rozsvítí se studio a notebook se otevře. Mezi projekty se zavře, otočí a otevře s dalším.
import * as T from './vendor/three.js';
import { studio, loadMark, makeLaptop, makePhone } from './models.js';

const DEPTH = 12, FOV = 28, TAU = Math.PI * 2;
const OPEN = -1.88;

const ease = {
  io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 4,
  in: (t) => t ** 3,
};
const mix = (a, b, t) => a + (b - a) * t;

export async function createScene(canvas, projects) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const day = studio(renderer, 'day');
  const night = studio(renderer, 'night');

  let accent = null; // světlo pro kontakt, spočítá se až je potřeba

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.z = DEPTH;

  const markGeo = loadMark();
  const chrome = new T.MeshPhysicalMaterial({ color: 0xf4f6f9, metalness: 1, roughness: 0.035, envMap: night });
  const badgeMat = chrome.clone();
  badgeMat.envMap = day;
  const mark = new T.Mesh(markGeo, chrome);
  scene.add(mark);

  const laptop = makeLaptop(day, badgeMat, markGeo);
  const phone = makePhone(day);
  scene.add(laptop.root, phone.root);

  // materiály, které se rozsvěcejí spolu se studiem
  const lit = new Map();
  for (const root of [laptop.root, phone.root]) root.traverse((o) => {
    if (o.material?.envMap) lit.set(o.material, o.material.envMapIntensity);
  });

  // stín pod notebookem
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(4.9, 4, 1);
  shadow.position.y = -0.03;
  laptop.root.add(shadow);

  // ---------- textury ----------
  const loader = new T.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = (url) => loader.loadAsync(url).then((t) => {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = aniso;
    renderer.initTexture(t);
    return t;
  });
  const tex = projects.map(() => null);
  const need = (i) => (tex[i] ||= Promise.all([load(`assets/img/laptop/${projects[i]}.webp`), load(`assets/img/phone/${projects[i]}.webp`)]).then(([a, b]) => {
    const view = Math.min(1, (b.image.width * phone.ratio) / b.image.height);
    b.repeat.y = view;
    b.offset.y = 1 - view;
    return { a, b, view };
  }));
  let shown = null, shownAt = 0, shownIndex = -1, lamp = 0;
  const put = async (i) => {
    const t = await need(i);
    if (i !== want) return;
    laptop.screen.material.map = t.a;
    phone.screen.material.map = t.b;
    laptop.screen.material.needsUpdate = phone.screen.material.needsUpdate = true;
    shown = t;
    shownIndex = i;
    shownAt = clock;
  };

  // ---------- rozměry a kompozice ----------
  let W = 1, H = 1, tall = false, L = {};
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    H = 2 * DEPTH * Math.tan((FOV * Math.PI) / 360);
    W = H * camera.aspect;
    tall = camera.aspect < 0.95;
    L = tall
      ? { ls: Math.min(W * 0.236, H * 0.17), lx: -W * 0.015, ly: H * 0.075, ps: Math.min(W * 0.3, H * 0.18), px: W * 0.285, py: H * 0.055, pz: 1.4, ms: Math.min(W * 0.36, H * 0.2), mx: 0, my: H * 0.13 }
      : { ls: Math.min(W * 0.16, H * 0.262), lx: W * 0.115, ly: -H * 0.2, ps: Math.min(W * 0.11, H * 0.177), px: W * 0.312, py: -H * 0.128, pz: 3, ms: Math.min(W * 0.2, H * 0.335), mx: W * 0.235, my: H * 0.055 };
    if (!tall && h < 520) { L.ls *= 0.84; L.ps *= 0.9; L.ms *= 0.82; L.my = H * 0.01; L.px = W * 0.33; }
  };

  // ---------- drobný plánovač přechodů ----------
  const P = { land: 0, light: 0, ly: -1.25, rx: 1.38, ry: Math.PI, open: 0, py: -1.3, pry: 0, glow: 0, born: 0 };
  const goal = { ry: Math.PI, pry: 0 };
  let tweens = [], clock = 0;
  const to = (key, value, dur, delay = 0, e = ease.io) => {
    tweens = tweens.filter((t) => t.key !== key || t.start < clock + delay);
    tweens.push({ key, value, dur, start: clock + delay, e, from: null });
  };
  const only = (...keys) => (tweens = tweens.filter((t) => !keys.includes(t.key)));
  const run = () => {
    for (const t of tweens) {
      if (clock < t.start) continue;
      t.from ??= P[t.key];
      P[t.key] = mix(t.from, t.value, t.e(Math.min(1, (clock - t.start) / t.dur)));
    }
    tweens = tweens.filter((t) => clock < t.start + t.dur);
  };

  // ---------- stavy: 0 = úvod, 1…n = projekty ----------
  let state = 0, want = 0, swapAt = Infinity;
  const go = (next, turn = 0) => {
    if (next === state) return;
    const from = state;
    state = next;
    if (next === 0) {
      only('land', 'light', 'ly', 'rx', 'open', 'py', 'glow');
      to('open', 0, 0.7);
      to('glow', 0, 0.4);
      to('rx', 1.38, 0.9);
      goal.ry = Math.round((P.ry - Math.PI) / TAU) * TAU + Math.PI;
      to('ry', goal.ry, 0.9);
      to('land', 0, 1.2, 0.35);
      to('light', 0, 0.9, 0.2);
      to('ly', -1.25, 0.9, 0.45, ease.in);
      to('py', -1.3, 0.7, 0, ease.in);
      return;
    }
    want = next - 1;
    if (from === 0) {
      only('land', 'light', 'ly', 'rx', 'open', 'py', 'glow', 'ry');
      put(want);
      swapAt = Infinity;
      if (P.land < 0.5) { P.rx = 1.38; P.ry = goal.ry = Math.PI; P.open = 0; }
      to('ly', 0, 1.15, 0, ease.out);
      to('land', 1, 1.15);
      to('light', 1, 1.1, 0.75);
      goal.ry = Math.PI * 2 + Math.round((P.ry - Math.PI) / TAU) * TAU;
      to('ry', goal.ry, 1.5, 1.0);
      to('rx', 0, 1.4, 1.0);
      to('open', 1, 1.3, 1.25);
      to('glow', 1, 0.6, 1.5);
      to('py', 0, 1.2, 1.55, ease.out);
      return;
    }
    // projekt -> projekt: přivřít, otočit dokola, za zády vyměnit obrazovku, otevřít
    const dir = turn || (next > from ? 1 : -1);
    goal.ry += TAU * dir;
    goal.pry += TAU * dir;
    only('open', 'glow');
    to('ry', goal.ry, 1.45);
    to('pry', goal.pry, 1.45, 0.08);
    to('rx', 0, 0.8);
    to('ly', 0, 0.8, 0, ease.out);
    to('py', 0, 0.9, 0, ease.out);
    to('land', 1, 0.8);
    to('light', 1, 0.6);
    to('open', 0.42, 0.6);
    to('open', 1, 0.85, 0.62);
    to('glow', 1, 0.5, 0.5);
    swapAt = clock + 0.72;
    need(want);
  };

  // ---------- snímek ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const vA = new T.Vector3(), vB = new T.Vector3(), sB = new T.Vector3(), qB = new T.Quaternion(), qA = new T.Quaternion(), eA = new T.Euler();

  // závěr stránky: jen logo v barevném světle
  let finale = false, kick = 0, turnY = 0, prog = 0;
  const frameFinale = (dt) => {
    kick *= Math.exp(-dt * 1.1);
    turnY += kick * dt;
    if (kick < 0.4) turnY += (Math.round(turnY / TAU) * TAU - turnY) * (1 - Math.exp(-dt * 2.2));
    const s = Math.min(W * 0.37, H * 0.36);
    laptop.root.visible = phone.root.visible = false;
    mark.visible = true;
    mark.position.set(0, Math.sin(clock * 0.8) * 0.06, 0);
    mark.rotation.set(0.1 + pointer.y * 0.3 + Math.sin(clock * 0.5) * 0.06, -0.38 + pointer.x * 0.6 + Math.sin(clock * 0.6) * 0.14 + (prog - 0.5) * -1.5 + turnY, -0.07);
    mark.scale.setScalar(s);
    chrome.envMapIntensity = 1;
    renderer.render(scene, camera);
  };
  const setFinale = (on) => {
    if (on === finale) return;
    finale = on;
    if (on) accent ||= studio(renderer, 'accent');
    chrome.envMap = on ? accent : night;
    resize();
  };

  const frame = (dt) => {
    clock += dt;
    run();
    if (clock >= swapAt) { swapAt = Infinity; put(want); }
    const k = 1 - Math.exp(-dt * 4);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    if (finale) return frameFinale(dt);
    const sway = Math.sin(clock * 0.7), bob = Math.sin(clock * 0.9);

    for (const [m, v] of lit) m.envMapIntensity = v * mix(0.1, 1, P.light);
    chrome.envMapIntensity = P.born;
    // dokud není načtený správný projekt, obrazovky zůstanou zhasnuté
    const ready = shownIndex === want || clock < swapAt && swapAt !== Infinity;
    lamp += ((ready ? 1 : 0) - lamp) * (1 - Math.exp(-dt * 9));
    laptop.screen.material.color.setScalar(P.glow * lamp);
    phone.screen.material.color.setScalar(lamp);
    shadow.material.opacity = P.light * Math.max(0, 1 - Math.abs(P.rx) * 1.4) * 0.85;

    const lt = laptop.root;
    lt.scale.setScalar(L.ls);
    lt.position.set(mix(L.mx * 0.6, L.lx, Math.min(1, P.open * 1.2)), mix(tall ? H * 0.1 : H * 0.02, L.ly, Math.min(1, P.open * 1.2)) + P.ly * H + bob * 0.02, 0);
    lt.rotation.set(P.rx + 0.17 + pointer.y * 0.05, P.ry - (tall ? 0.2 : 0.3) * P.open + pointer.x * 0.12, 0);
    laptop.lid.rotation.x = OPEN * P.open;

    const ph = phone.root;
    ph.scale.setScalar(L.ps);
    ph.position.set(L.px + pointer.x * 0.08, L.py + P.py * H + Math.sin(clock * 0.9 + 1.4) * 0.045, L.pz);
    ph.rotation.set(0.04 + pointer.y * 0.06, P.pry - 0.24 + pointer.x * 0.2 + sway * 0.03, 0.02);

    if (shown && shown.view < 1) {
      const t = Math.max(0, clock - shownAt - 2.2);
      const s = 0.5 - 0.5 * Math.cos(Math.min(t, 1e6) * 0.26);
      shown.b.offset.y = (1 - shown.view) * (1 - s);
    }

    // logo: volně ve vzduchu <-> usazené na víku
    lt.updateMatrixWorld(true);
    laptop.badge.matrixWorld.decompose(vB, qB, sB);
    const b = P.land;
    mark.visible = b < 0.999;
    laptop.badge.visible = !mark.visible;
    if (mark.visible) {
      const born = ease.out(Math.min(1, P.born));
      vA.set(L.mx, L.my + bob * 0.05, 0);
      eA.set(0.06 + pointer.y * 0.28 + Math.sin(clock * 0.5) * 0.05, -0.32 + sway * 0.16 + pointer.x * 0.55 - (1 - born) * 1.5, 0);
      qA.setFromEuler(eA);
      mark.position.lerpVectors(vA, vB, b);
      mark.position.z += Math.sin(b * Math.PI) * 1.4;
      mark.quaternion.slerpQuaternions(qA, qB, b);
      const s = L.ms * mix(0.86, 1, born);
      mark.scale.set(mix(s, sB.x, b), mix(s, sB.y, b), mix(s, sB.z, b));
    }
    lt.visible = P.ly > -1.24;
    ph.visible = P.py > -1.29;
    renderer.render(scene, camera);
  };

  resize();
  to('born', 1, 1.9, 0.1, ease.io);
  need(0).then(() => projects.forEach((_, i) => need(i)));

  return {
    go, frame, resize, setFinale,
    spin: () => { kick = 13; },
    progress: (v) => { prog = v; },
    point: (x, y) => { pointer.tx = x; pointer.ty = y; },
  };
}

function blob() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.filter = 'blur(26px)';
  g.fillStyle = 'rgba(20,24,32,.62)';
  g.fillRect(52, 62, 152, 132);
  const t = new T.CanvasTexture(c);
  return t;
}
