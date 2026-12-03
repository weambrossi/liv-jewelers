// Point clouds for the hologram scenes.
//
// The subject (hand, head) comes from a photo, pre-processed by
// scripts/hologram/make_map.py into a PNG: R = brightness, G = soft depth,
// A = silhouette. Dots are scattered more densely where the photo is brighter
// and along the outline, and pushed forward where the silhouette is thickest,
// so the flat photo gains a little relief when it tilts.
//
// Jewelry is generated here as small 3D shapes in gold and stone, and two
// subjects can be paired dot for dot so one turns into the other.

import { BufferGeometry, Float32BufferAttribute } from "three";

// spill: loose dots that fall away from the subject's dissolving lower edge.
export const KIND = { skin: 0, gold: 1, stone: 2, dust: 3, spill: 4 } as const;

/** Scene height in world units; the photo is scaled to fill it. */
export const SCENE_H = 4.6;

type Vec3 = [number, number, number];

export class CloudBuilder {
  position: number[] = [];
  kind: number[] = [];
  shade: number[] = [];

  add(p: Vec3, kind: number, shade = 1) {
    this.position.push(p[0], p[1], p[2]);
    this.kind.push(kind);
    this.shade.push(shade);
  }

  /** Drop every dot for which `test(x, y, z)` is true. */
  removeWhere(test: (x: number, y: number, z: number) => boolean) {
    const keep = new CloudBuilder();
    for (let i = 0; i < this.length; i++) {
      const [x, y, z] = this.position.slice(i * 3, i * 3 + 3);
      if (!test(x, y, z)) keep.add([x, y, z], this.kind[i], this.shade[i]);
    }
    this.position = keep.position;
    this.kind = keep.kind;
    this.shade = keep.shade;
  }

  /** Scale the cloud about the origin, then move it. */
  transform(scale: number, dx = 0, dy = 0) {
    for (let i = 0; i < this.position.length; i += 3) {
      this.position[i] = this.position[i] * scale + dx;
      this.position[i + 1] = this.position[i + 1] * scale + dy;
      this.position[i + 2] *= scale;
    }
    return this;
  }

  get length() {
    return this.kind.length;
  }

  /** A cloud that holds still: both morph states are the same. */
  toGeometry(): BufferGeometry {
    return morphGeometry(this, this);
  }
}

/**
 * One cloud that can turn from subject `a` into subject `b`. Every dot gets a
 * position, kind and shade in both states. The dots of each subject are sorted
 * top to bottom before pairing, so they travel across rather than up and down.
 * The smaller subject reuses some dots, hidden in that state. `extra` (dust) is
 * the same in both.
 */
export function morphGeometry(a: CloudBuilder, b: CloudBuilder, extra?: CloudBuilder): BufferGeometry {
  const sorted = (c: CloudBuilder) => {
    if (c === a && a === b) return [...Array(c.length).keys()];
    const key = Array.from({ length: c.length }, (_, i) => c.position[i * 3 + 1] + (Math.random() - 0.5) * 0.4);
    return [...Array(c.length).keys()].sort((i, j) => key[j] - key[i]);
  };
  const ia = sorted(a);
  const ib = a === b ? ia : sorted(b);
  const n = Math.max(ia.length, ib.length);
  const total = n + (extra?.length ?? 0);

  const posA = new Float32Array(total * 3);
  const posB = new Float32Array(total * 3);
  const kindA = new Float32Array(total);
  const kindB = new Float32Array(total);
  const shadeA = new Float32Array(total);
  const shadeB = new Float32Array(total);
  const vis = new Float32Array(total * 2);
  const seed = new Float32Array(total);

  const put = (k: number, src: CloudBuilder, i: number, pos: Float32Array, kind: Float32Array, shade: Float32Array) => {
    pos[k * 3] = src.position[i * 3];
    pos[k * 3 + 1] = src.position[i * 3 + 1];
    pos[k * 3 + 2] = src.position[i * 3 + 2];
    kind[k] = src.kind[i];
    shade[k] = src.shade[i];
  };

  for (let k = 0; k < n; k++) {
    // Spread the smaller cloud's dots evenly over the larger one; repeats are hidden.
    const sa = Math.floor((k * ia.length) / n);
    const sb = Math.floor((k * ib.length) / n);
    put(k, a, ia[sa], posA, kindA, shadeA);
    put(k, b, ib[sb], posB, kindB, shadeB);
    vis[k * 2] = k > 0 && sa === Math.floor(((k - 1) * ia.length) / n) ? 0 : 1;
    vis[k * 2 + 1] = k > 0 && sb === Math.floor(((k - 1) * ib.length) / n) ? 0 : 1;
    seed[k] = Math.random();
  }
  for (let i = 0; extra && i < extra.length; i++) {
    const k = n + i;
    put(k, extra, i, posA, kindA, shadeA);
    put(k, extra, i, posB, kindB, shadeB);
    vis[k * 2] = vis[k * 2 + 1] = 1;
    seed[k] = Math.random();
  }

  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(posA, 3));
  g.setAttribute("aPosB", new Float32BufferAttribute(posB, 3));
  g.setAttribute("aKind", new Float32BufferAttribute(kindA, 1));
  g.setAttribute("aKindB", new Float32BufferAttribute(kindB, 1));
  g.setAttribute("aShade", new Float32BufferAttribute(shadeA, 1));
  g.setAttribute("aShadeB", new Float32BufferAttribute(shadeB, 1));
  g.setAttribute("aVis", new Float32BufferAttribute(vis, 2));
  g.setAttribute("aSeed", new Float32BufferAttribute(seed, 1));
  return g;
}

export type PhotoMap = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  /** Map a point in the photo (0–1 from the top left) to world space. */
  toWorld: (u: number, v: number) => [number, number];
};

export async function loadPhotoMap(src: string): Promise<PhotoMap> {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const aspect = canvas.width / canvas.height;
  return {
    width: canvas.width,
    height: canvas.height,
    data,
    toWorld: (u, v) => [(u - 0.5) * SCENE_H * aspect, (0.5 - v) * SCENE_H],
  };
}

/** Scatter `count` dots over the photo's subject. */
export function addPhoto(
  b: CloudBuilder,
  map: PhotoMap,
  count: number,
  { relief = 0.5, contrast = 1.3, outline = 0.9 }: { relief?: number; contrast?: number; outline?: number } = {},
) {
  const { width: w, height: h, data } = map;
  let placed = 0;
  let tries = 0;
  while (placed < count && tries < count * 40) {
    tries++;
    const x = Math.random() * w;
    const y = Math.random() * h;
    const i = ((y | 0) * w + (x | 0)) * 4;
    const alpha = data[i + 3] / 255;
    if (alpha < 0.5) continue;
    const lum = data[i] / 255;
    const depth = data[i + 1] / 255;
    // Brighter areas and the outline get more dots. The blurred silhouette is
    // about 0.5 right at the edge, so a narrow band around that traces the outline.
    const edge = Math.max(0, 1 - Math.abs(depth - 0.55) / 0.18);
    const weight = 0.08 + 0.92 * Math.pow(lum, contrast) + edge * outline;
    if (Math.random() * 1.9 > weight) continue;
    const [wx, wy] = map.toWorld(x / w, y / h);
    const z = Math.sqrt(depth) * relief + (lum - 0.5) * 0.06;
    b.add([wx, wy, z], KIND.skin, Math.min(1, 0.25 + lum * 0.8 + edge * 0.6));
    placed++;
  }
}

/**
 * Loose dots that break off the subject's lower part (photo rows `fromV`…1) and
 * fall in the shader, so the bottom dissolves instead of ending on the photo's edge.
 */
export function addSpill(b: CloudBuilder, map: PhotoMap, count: number, fromV: number, relief = 0.5) {
  const { width: w, height: h, data } = map;
  let placed = 0;
  for (let tries = 0; placed < count && tries < count * 30; tries++) {
    // Weighted toward the bottom, where the subject is already thinning out.
    const v = fromV + (1 - fromV) * Math.sqrt(Math.random());
    const u = Math.random();
    const i = ((Math.min(h - 1, (v * h) | 0) * w + ((u * w) | 0)) * 4);
    if (data[i + 3] < 80) continue;
    const [x, y] = map.toWorld(u, v);
    const z = Math.sqrt(data[i + 1] / 255) * relief + (Math.random() - 0.5) * 0.3;
    b.add([x, y, z], KIND.spill, Math.random());
    placed++;
  }
}

/** Uniform random point on a unit sphere. */
function onSphere(): Vec3 {
  const z = Math.random() * 2 - 1;
  const a = Math.random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
}

/** An ellipsoid of dots centred at c. */
export function addBlob(b: CloudBuilder, c: Vec3, r: Vec3, count: number, kind: number) {
  for (let i = 0; i < count; i++) {
    const s = onSphere();
    // Stones get uneven brightness so they read as faceted, not as a flat disc.
    const shade = kind === KIND.stone ? 0.3 + 0.7 * Math.random() : 1;
    b.add([c[0] + s[0] * r[0], c[1] + s[1] * r[1], c[2] + s[2] * r[2]], kind, shade);
  }
}

/**
 * A band wrapped around a finger or wrist, seen roughly front-on.
 * `axis` is the direction of the finger in the picture plane (radians from up),
 * `rx` the half-width across the finger, `rz` the depth, `w` the band width.
 */
export function addBand(
  b: CloudBuilder,
  c: Vec3,
  axis: number,
  rx: number,
  rz: number,
  w: number,
  count: number,
  kind: number = KIND.gold,
) {
  const ax = Math.sin(axis);
  const ay = Math.cos(axis);
  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2;
    // The band is tilted slightly toward the viewer, so its front edge curves.
    const along = (Math.random() - 0.5) * w + Math.sin(t) * rz * 0.35;
    const across = Math.cos(t) * rx;
    const depth = Math.sin(t) * rz;
    // Across the finger is perpendicular to the axis: (ay, -ax).
    b.add(
      [c[0] + ay * across + ax * along, c[1] - ax * across + ay * along, c[2] + depth],
      kind,
      depth >= 0 ? 1 : 0.35,
    );
  }
}

/** Loose dust drifting around the subject. */
export function addDust(b: CloudBuilder, count: number, spread = 2.4) {
  for (let i = 0; i < count; i++) {
    const r = 0.5 + Math.random() * spread;
    const a = Math.random() * Math.PI * 2;
    b.add([Math.cos(a) * r, -2.4 + Math.random() * 4.8, Math.sin(a) * r * 0.5 - 0.3], KIND.dust, 1);
  }
}

/**
 * A cushion stud seen face-on, after the baguette cushion studs (No. 07): a
 * rounded-square gold plate in a border of round stones, with rows of round
 * stones and baguettes inside. `c` is the centre, `s` the half-width.
 */
export function addCushionStud(b: CloudBuilder, c: Vec3, s: number, density = 1) {
  const n = (count: number) => Math.max(1, Math.round(count * density));
  // A point on the cushion outline (a superellipse) at angle t.
  const cushion = (t: number): [number, number] => {
    const x = Math.cos(t);
    const y = Math.sin(t);
    return [Math.sign(x) * Math.abs(x) ** 0.5, Math.sign(y) * Math.abs(y) ** 0.5];
  };
  const [cx, cy, cz] = c;

  // Gold plate and its raised rim.
  for (let i = 0; i < n(900); i++) {
    const [x, y] = cushion(Math.random() * Math.PI * 2);
    const r = Math.sqrt(Math.random());
    b.add([cx + x * r * s, cy + y * r * s, cz - 0.02], KIND.gold, 0.45);
  }
  for (let i = 0; i < n(700); i++) {
    const [x, y] = cushion(Math.random() * Math.PI * 2);
    const r = 0.96 + Math.random() * 0.06;
    b.add([cx + x * r * s, cy + y * r * s, cz], KIND.gold, 1);
  }

  // Border of round stones.
  const border = 22;
  for (let k = 0; k < border; k++) {
    const [x, y] = cushion((k / border) * Math.PI * 2);
    addBlob(b, [cx + x * 0.82 * s, cy + y * 0.82 * s, cz + 0.01], [s * 0.075, s * 0.075, s * 0.04], n(45), KIND.stone);
  }

  // Inside: round, baguette, round, baguette, round, divided by thin gold rails.
  const h = s * 0.6;
  const rows = [0.8, 0.4, 0, -0.4, -0.8];
  rows.forEach((ry, row) => {
    const y = cy + ry * h;
    if (row % 2 === 0) {
      const count = row === 2 ? 7 : 6;
      for (let k = 0; k < count; k++) {
        const x = cx + (-0.75 + (1.5 * (k + 0.5)) / count) * h;
        addBlob(b, [x, y, cz + 0.01], [s * 0.065, s * 0.065, s * 0.035], n(40), KIND.stone);
      }
    } else {
      const count = 8;
      const bw = ((1.6 * h) / count) * 0.72;
      const bh = h * 0.3;
      for (let k = 0; k < count; k++) {
        const x = cx + (-0.8 + (1.6 * (k + 0.5)) / count) * h;
        // Each baguette catches the light a little differently.
        const tone = 0.4 + Math.random() * 0.6;
        for (let i = 0; i < n(45); i++) {
          b.add([x + (Math.random() - 0.5) * bw, y + (Math.random() - 0.5) * bh, cz + 0.015], KIND.stone, tone * (0.7 + Math.random() * 0.3));
        }
      }
    }
  });
  for (const ry of [0.6, 0.2, -0.2, -0.6]) {
    for (let i = 0; i < n(90); i++) {
      b.add([cx + (Math.random() - 0.5) * 1.7 * h, cy + ry * h, cz + 0.005], KIND.gold, 0.8);
    }
  }
}

/**
 * An oval stone seen from above in a thin bezel. The dots behind it are cleared
 * first, so the stone reads as solid rather than see-through. `r` are the
 * half-width and half-height, `axis` the tilt in the picture plane.
 */
export function addOvalStone(b: CloudBuilder, c: Vec3, r: [number, number], axis: number, density = 1) {
  const [cx, cy, cz] = c;
  const ca = Math.cos(axis);
  const sa = Math.sin(axis);
  // Into the stone's own frame: u across, v along.
  const local = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    return [(dx * ca - dy * sa) / r[0], (dx * sa + dy * ca) / r[1]];
  };
  b.removeWhere((x, y) => {
    const [u, v] = local(x, y);
    return u * u + v * v < 1.25;
  });
  const place = (u: number, v: number, z: number, kind: number, shade: number) => {
    const x = u * r[0];
    const y = v * r[1];
    b.add([cx + x * ca + y * sa, cy - x * sa + y * ca, z], kind, shade);
  };

  // The stone: a low dome cut into facets, with a brighter flat table in the middle.
  const facets = 10;
  const facetShade = Array.from({ length: facets }, () => 0.45 + Math.random() * 0.4);
  for (let i = 0; i < Math.round(2600 * density); i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random());
    const table = rr < 0.45;
    const shade = table ? 0.95 : facetShade[Math.floor((a / (Math.PI * 2)) * facets)] * (1 - rr * 0.25);
    place(Math.cos(a) * rr, Math.sin(a) * rr, cz + (1 - rr * rr) * 0.05, KIND.stone, shade);
  }
  // The bezel around it.
  for (let i = 0; i < Math.round(900 * density); i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = 1.0 + Math.random() * 0.14;
    place(Math.cos(a) * rr, Math.sin(a) * rr, cz - 0.005, KIND.gold, 0.9);
  }
}

/**
 * A figaro chain (No. 01: three short links, then one long) laid along a path.
 * `path(t)` gives the point for t in 0–1. Each link is a flat oval of dots,
 * turned along the chain, alternating face-on and edge-on like real links.
 */
export function addFigaroChain(
  b: CloudBuilder,
  path: (t: number) => Vec3,
  { link = 0.05, width = 0.018, density = 1 }: { link?: number; width?: number; density?: number } = {},
) {
  // Arc length, so links are evenly sized however the path bends.
  const steps = 400;
  const pts = Array.from({ length: steps + 1 }, (_, i) => path(i / steps));
  const along = [0];
  for (let i = 1; i <= steps; i++) {
    const [a, c] = [pts[i - 1], pts[i]];
    along.push(along[i - 1] + Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
  }
  const total = along[steps];
  const at = (s: number): Vec3 => {
    let i = along.findIndex((v) => v >= s);
    if (i <= 0) return pts[Math.max(0, i)];
    const f = (s - along[i - 1]) / (along[i] - along[i - 1] || 1);
    const [a, c] = [pts[i - 1], pts[i]];
    return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f];
  };

  const n = (count: number) => Math.max(4, Math.round(count * density));
  let s = 0;
  let k = 0;
  while (s < total) {
    const len = k % 4 === 3 ? link * 2.2 : link;
    const mid = at(Math.min(total, s + len / 2));
    const a = at(s);
    const c = at(Math.min(total, s + len));
    let tx = c[0] - a[0];
    let ty = c[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    // Face-on links show their full width; edge-on ones are a thin bar.
    const w = k % 2 === 0 ? width : width * 0.35;
    const count = n(len > link ? 70 : 38);
    for (let i = 0; i < count; i++) {
      const q = Math.random() * Math.PI * 2;
      const u = (Math.cos(q) * len) / 2 * 0.92;
      const v = Math.sin(q) * w;
      b.add([mid[0] + tx * u - ty * v, mid[1] + ty * u + tx * v, mid[2] + 0.01], KIND.gold, 0.55 + 0.45 * Math.abs(Math.sin(q)));
    }
    s += len * 0.96;
    k++;
  }
}
