import { BufferAttribute, BufferGeometry } from 'three';

const ALONG = 30;
const ARC = 12;

// One soft fold: two layers of cloth joined by a round edge at the front (+z).
// w = width, d = depth, t = thickness of one layer, all in inches. UVs are inches too, so the pile keeps its scale.
export function foldGeometry(w, d, t) {
  const profile = [];
  const back = -d / 2 + t;
  const front = d / 2 - t;
  const flat = 6;
  for (let i = 0; i <= flat; i++) profile.push([back + ((front - back) * i) / flat, 0]);
  for (let i = 1; i < ARC; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / ARC;
    profile.push([front + Math.cos(a) * t, t + Math.sin(a) * t]);
  }
  for (let i = 0; i <= flat; i++) profile.push([front - ((front - back) * i) / flat, 2 * t]);
  for (let i = 1; i < ARC; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / ARC;
    profile.push([back + Math.cos(a) * t, t + Math.sin(a) * t]);
  }

  const n = profile.length;
  const edge = Math.min(t * 1.1, w * 0.06);
  const position = [];
  const uv = [];
  const index = [];
  for (let i = 0; i <= ALONG; i++) {
    const k = i / ALONG;
    // Extra rings near both ends round off the hem.
    const x = (0.5 - 0.5 * Math.cos(Math.PI * k)) * w - w / 2;
    const fromEnd = Math.min(x + w / 2, w / 2 - x);
    const shrink = fromEnd < edge ? Math.sqrt(1 - (1 - fromEnd / edge) ** 2) : 1;
    const s = 0.5 + 0.5 * shrink;
    let run = 0;
    profile.forEach(([z, y], j) => {
      const wave = Math.sin(x * 0.55 + z * 0.3) * t * 0.05;
      if (j) run += Math.hypot(z - profile[j - 1][0], y - profile[j - 1][1]);
      position.push(x, t + (y - t) * s + wave, z);
      uv.push(x, run);
      if (i < ALONG) {
        const a = i * n + j;
        const b = i * n + ((j + 1) % n);
        index.push(a, b, a + n, b, b + n, a + n);
      }
    });
  }
  [0, ALONG].forEach((i) => {
    const center = position.length / 3;
    position.push(i ? w / 2 : -w / 2, t, 0);
    uv.push(0, 0);
    for (let j = 0; j < n; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      if (i) index.push(center, a, b); else index.push(center, b, a);
    }
  });

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
