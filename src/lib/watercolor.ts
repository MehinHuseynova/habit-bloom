// Hand-made looking shapes, drawn from a seed so the same day always gets the same blob.

export function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);

/** A wobbly closed shape around (cx, cy) made of smooth curves through n jittered points. */
function blob(r: () => number, cx: number, cy: number, R: number, n: number) {
  const q: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.35;
    const d = R * (0.8 + r() * 0.32);
    q.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
  }
  const mid = (u: number[], v: number[]) => f1((u[0] + v[0]) / 2) + ' ' + f1((u[1] + v[1]) / 2);
  let p = 'M' + mid(q[n - 1], q[0]);
  for (let i = 0; i < n; i++) p += ' Q' + f1(q[i][0]) + ' ' + f1(q[i][1]) + ' ' + mid(q[i], q[(i + 1) % n]);
  return p + 'Z';
}

/** Three layered blobs (a wash, a darker pool, a small drop) in a 100 x 100 box. */
export function wash(seed: string): [string, string, string] {
  const r = rng(seed);
  return [
    blob(r, 47 + r() * 6, 47 + r() * 6, 45, 9),
    blob(r, 40 + r() * 18, 40 + r() * 18, 27, 7),
    blob(r, 36 + r() * 26, 36 + r() * 26, 11, 6),
  ];
}

export type Leaf = { cx: number; cy: number; rot: number };
export type Vine = {
  color: string;
  stem: string;
  leaves: Leaf[];
  flower: { x: number; y: number; scale: number; petals: number[] };
};

/**
 * A vine growing down month column m from day a to day b (in cell units),
 * with a five-petal flower on the newest day. Longer streaks grow bigger flowers.
 */
export function vine(seed: string, m: number, a: number, b: number, color: string): Vine {
  const r = rng(seed);
  const x = m + 0.5;
  let stem = 'M' + f2(x) + ' ' + f2(a - 0.5);
  for (let d = a + 1; d <= b; d++)
    stem += ' Q' + f2(x + (r() - 0.5) * 0.55) + ' ' + f2(d - 1) + ' ' + f2(x + (r() - 0.5) * 0.12) + ' ' + f2(d - 0.5);
  const leaves: Leaf[] = [];
  for (let d = a, i = 0; d < b; d++, i++) {
    const side = i % 2 ? 1 : -1;
    leaves.push({ cx: x + side * 0.34, cy: d + (r() - 0.5) * 0.2, rot: side * -32 + (r() - 0.5) * 16 });
  }
  const len = b - a + 1;
  const turn = r() * 72;
  const petals = [0, 1, 2, 3, 4].map((i) => turn + i * 72 + (r() - 0.5) * 12);
  return { color, stem, leaves, flower: { x, y: b - 0.5, scale: Math.min(1.6, 1 + (len - 3) * 0.06), petals } };
}
