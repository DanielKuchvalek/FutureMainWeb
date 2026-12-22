// Značka: zaoblená dlaždice s vyříznutým U (m = 0) se dvěma zářezy změní v R (m = 1).
// Obě siluety mají stejné příkazy, takže mezi nimi jde plynule přecházet.
const lerp = (a, b, t) => a + (b - a) * t;

const CMD = ['M', 'L', 'C', 'C', 'L', 'C', 'L', 'C', 'L', 'L', 'L', 'C', 'L', 'C', 'L', 'C'];
const TILE = [
  [28, 0], [72, 0], [90, 0, 100, 10, 100, 28], [100, 40, 100, 52, 100, 60], [100, 72],
  [100, 90, 90, 100, 72, 100], [66, 100], [64, 100, 62, 100, 60, 100], [52, 100], [42, 100], [40, 100],
  [38, 100, 34, 100, 30, 100], [28, 100], [10, 100, 0, 90, 0, 72], [0, 28], [0, 10, 10, 0, 28, 0],
];
const LETTER = [
  [28, 0], [66, 0], [87, 0, 98, 12, 98, 31], [98, 46, 91, 56, 79, 61], [98, 89],
  [102, 95, 99, 100, 92, 100], [73, 100], [68, 100, 65, 98, 62, 94], [48, 73], [37, 73], [37, 90],
  [37, 97, 34, 100, 27, 100], [10, 100], [3, 100, 0, 97, 0, 90], [0, 28], [0, 10, 10, 0, 28, 0],
];

export function bodyPath(m) {
  let d = '';
  for (let i = 0; i < CMD.length; i++) {
    d += CMD[i] + TILE[i].map((v, k) => lerp(v, LETTER[i][k], m).toFixed(2)).join(' ');
  }
  return `${d}Z`;
}

export function uPath(m) {
  const x0 = lerp(32, 34, m);
  const r = lerp(18, 15, m);
  const top = lerp(27, 21, m);
  const arc = lerp(55, 35, m);
  return `M${x0} ${top}V${arc}a${r} ${r} 0 0 0 ${2 * r} 0V${top}`;
}

export const uWidth = (m) => lerp(14, 12.5, m);

// Nastaví tvar konkrétnímu logu na stránce.
export function shape(svg, m) {
  svg.querySelector('[data-mark-r]').setAttribute('d', bodyPath(m));
  const u = svg.querySelector('[data-mark-u]');
  u.setAttribute('d', uPath(m));
  u.setAttribute('stroke-width', uWidth(m));
}
