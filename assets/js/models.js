// 3D modely: logo z leštěného kovu, notebook a telefon. Všechno je vymodelované v kódu.
import * as T from './vendor/three.js';
import shape from './logo-shape.js';

// ---------- světlo: malé fotostudio, které se odráží v kovu ----------
export const ACCENT = '#ff4a0a';

export function studio(renderer, kind) {
  const scene = new T.Scene();
  const tint = (c, v) => new T.Color(c).multiplyScalar(v);
  const add = (w, h, x, y, z, v, c = '#fff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: tint(c, v), side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  const room = { day: 0.55, night: 0.035, finale: 0.42 }[kind];
  scene.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: tint('#fff', room), side: T.BackSide })));
  add(16, 9, 0, 14, 3, 5);                 // strop
  add(4, 16, -14, 2, 5, 4);                // levý panel
  add(2.2, 16, 15, 3, 2, 6);               // pravý pruh
  add(12, 3, 2, 5, 15, 1.6);               // čelní světlo
  if (kind === 'day') add(30, 8, 0, -15, 0, 0.14);  // podlaha
  if (kind !== 'night') {                  // tmavé plochy dávají kovu hloubku
    add(6, 14, -7, 0, -14, 0.02);
    add(5, 18, 9, 0, 13, 0.015);
    add(5, 18, -9, -2, 13, 0.02);
  }
  if (kind === 'finale') { add(24, 6, 0, -14, 6, 0.01); add(9, 5, -8, -9, 11, 1.1, ACCENT); add(16, 12, 9, 13, -13, 1.5); add(16, 10, -13, 11, -12, 0.95); add(26, 9, 0, -9, -16, 0.1); }
  if (kind === 'night') {
    add(0.5, 14, -6, 3, 12, 7);            // tenké lišty kreslí ve tmě obrys
    add(0.35, 14, -4.4, 3, 12.6, 3);
    add(9, 16, 13, -5, 9, 2.4, ACCENT);    // barevné světlo zprava zespodu
    add(20, 7, -3, -13, 7, 1.8, ACCENT);
    add(14, 0.5, 6, -7, 11, 4, ACCENT);
    add(9, 1.2, 3, 9, -10, 5);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.012, 0.1, 100, { size: 512 }).texture;
  pmrem.dispose();
  return tex;
}

// ---------- logo ----------
// Vyklenutý tvar je předpočítaný (logo-shape.js): počet vrcholů, počet indexů, pozice, normály, indexy.
export function loadMark() {
  const buf = Uint8Array.from(atob(shape), (c) => c.charCodeAt(0)).buffer;
  const [n, m] = new Uint32Array(buf, 0, 2);
  const pos = new Float32Array(new Int16Array(buf, 8, n * 3)).map((v) => (v / 32767) * 1.1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(new Int16Array(buf, 8 + n * 6, n * 3), 3, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf, 8 + n * 12, m), 1));
  return g;
}

// ---------- pomocné tvary ----------
function round(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function slab(w, h, r, t, bevel) {
  const g = new T.ExtrudeGeometry(round(w, h, r), {
    depth: t - bevel * 2, curveSegments: 14, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5,
  });
  g.translate(0, 0, bevel);
  return g;
}
function face(w, h, r) {
  const g = new T.ShapeGeometry(round(w, h, r), 14);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
const LIE = -Math.PI / 2;

function glare(env, k) {
  return new T.MeshPhysicalMaterial({ color: 0, roughness: 0.04, metalness: 0, envMap: env, envMapIntensity: k, transparent: true, blending: 2, depthWrite: false });
}

// ---------- notebook ----------
export function makeLaptop(env, chrome, markGeo) {
  const W = 3.4, D = 2.3, BASE = 0.1, LID = 0.05;
  const root = new T.Group();
  const alu = new T.MeshStandardMaterial({ color: 0xc4c7cc, metalness: 1, roughness: 0.34, envMap: env });
  const dark = new T.MeshStandardMaterial({ color: 0x0c0d0f, metalness: 0.2, roughness: 0.55, envMap: env });

  const base = new T.Mesh(slab(W, D, 0.13, BASE, 0.022), alu);
  base.rotation.x = LIE;
  root.add(base);

  const well = new T.Mesh(face(2.86, 1.12, 0.04), dark);
  well.rotation.x = LIE;
  well.position.set(0, BASE + 0.0012, -0.38);
  root.add(well);

  const keyMat = new T.MeshStandardMaterial({ color: 0x17191c, metalness: 0.1, roughness: 0.6, envMap: env });
  const rows = [14, 14, 13, 12, 9], keys = [];
  rows.forEach((n, r) => {
    const room = 2.8, gap = 0.028, kh = 0.19;
    const wide = r === 4 ? 5 : 1; // mezerník
    const unit = (room - gap * (n - 1)) / (n - 1 + wide);
    let x = -room / 2;
    for (let k = 0; k < n; k++) {
      const w = r === 4 && k === 4 ? unit * wide : unit;
      keys.push([x + w / 2, -0.38 - 0.56 + 0.12 + r * (kh + gap), w, kh]);
      x += w + gap;
    }
  });
  const km = new T.InstancedMesh(slab(1, 1, 0.12, 0.016, 0.004), keyMat, keys.length);
  const o = new T.Object3D();
  keys.forEach(([x, z, w, h], i) => {
    o.position.set(x, BASE + 0.001, z);
    o.rotation.x = LIE;
    o.scale.set(w, h, 1);
    o.updateMatrix();
    km.setMatrixAt(i, o.matrix);
  });
  root.add(km);

  const pad = new T.Mesh(face(1.24, 0.74, 0.05), new T.MeshStandardMaterial({ color: 0xb4b7bc, metalness: 0.9, roughness: 0.26, envMap: env }));
  pad.rotation.x = LIE;
  pad.position.set(0, BASE + 0.0012, 0.66);
  root.add(pad);

  const lid = new T.Group();
  lid.position.set(0, BASE + 0.004, -D / 2 + 0.03);
  root.add(lid);
  const shell = new T.Mesh(slab(W, D, 0.13, LID, 0.018), alu);
  shell.rotation.x = LIE;
  shell.position.set(0, 0, D / 2 - 0.03);
  lid.add(shell);

  const under = (g, m, y, z) => {
    const mesh = new T.Mesh(g, m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0, y, D / 2 - 0.03 + z);
    lid.add(mesh);
    return mesh;
  };
  under(face(W - 0.05, D - 0.05, 0.11), new T.MeshStandardMaterial({ color: 0x050506, metalness: 0, roughness: 0.25, envMap: env, envMapIntensity: 0.6 }), -0.0015, 0);
  const SW = 3.22;
  const screen = under(face(SW, SW * 0.625, 0.05), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), -0.003, 0.03);
  under(face(SW, SW * 0.625, 0.05), glare(env, 0.3), -0.0045, 0.03);

  const badge = new T.Mesh(markGeo, chrome);
  badge.scale.set(0.34, 0.34, 0.16);
  badge.rotation.set(LIE, 0, Math.PI);
  badge.position.set(0, LID - 0.004, D / 2 - 0.03);
  lid.add(badge);

  return { root, lid, screen, badge };
}

// ---------- telefon ----------
export function makePhone(env) {
  const W = 0.74, H = 1.56, t = 0.078;
  const root = new T.Group();
  const frame = new T.Mesh(slab(W, H, 0.125, t, 0.02), new T.MeshStandardMaterial({ color: 0x8f949b, metalness: 1, roughness: 0.24, envMap: env }));
  frame.position.z = -t / 2;
  root.add(frame);
  const glass = new T.Mesh(face(W - 0.018, H - 0.018, 0.118), new T.MeshStandardMaterial({ color: 0x040405, roughness: 0.12, envMap: env, envMapIntensity: 0.5 }));
  glass.position.z = t / 2 + 0.001;
  root.add(glass);
  const sw = W - 0.056, sh = H - 0.056;
  const screen = new T.Mesh(face(sw, sh, 0.1), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  screen.position.z = t / 2 + 0.002;
  root.add(screen);
  const shine = new T.Mesh(face(sw, sh, 0.1), glare(env, 0.28));
  shine.position.z = t / 2 + 0.003;
  root.add(shine);
  const back = new T.Mesh(face(W - 0.03, H - 0.03, 0.11), new T.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.4, roughness: 0.35, envMap: env }));
  back.rotation.y = Math.PI;
  back.position.z = -t / 2 - 0.001;
  root.add(back);
  return { root, screen, ratio: sh / sw };
}
