// Point clouds for the hologram scenes.
//
// The subject (hand, head) comes from a photo, pre-processed by
// scripts/hologram/make_map.py into a PNG: R = brightness, G = soft depth,
// A = silhouette. Dots are scattered more densely where the photo is brighter
// and along the outline, and pushed forward where the silhouette is thickest,
// so the flat photo gains a little relief when it tilts.
//
// Jewelry is generated here as small 3D shapes in gold and stone.

import { BufferGeometry, Float32BufferAttribute } from "three";

export const KIND = { skin: 0, gold: 1, stone: 2, dust: 3 } as const;

/** Scene height in world units; the photo is scaled to fill it. */
export const SCENE_H = 4.6;

type Vec3 = [number, number, number];

export class CloudBuilder {
  position: number[] = [];
  kind: number[] = [];
  seed: number[] = [];
  shade: number[] = [];
  swing: number[] = [];

  add(p: Vec3, kind: number, shade = 1, swing = 0) {
    this.position.push(p[0], p[1], p[2]);
    this.kind.push(kind);
    this.seed.push(Math.random());
    this.shade.push(shade);
    this.swing.push(swing);
  }

  toGeometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.position, 3));
    g.setAttribute("aKind", new Float32BufferAttribute(this.kind, 1));
    g.setAttribute("aSeed", new Float32BufferAttribute(this.seed, 1));
    g.setAttribute("aShade", new Float32BufferAttribute(this.shade, 1));
    g.setAttribute("aSwing", new Float32BufferAttribute(this.swing, 1));
    return g;
  }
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

/** Uniform random point on a unit sphere. */
function onSphere(): Vec3 {
  const z = Math.random() * 2 - 1;
  const a = Math.random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
}

/** An ellipsoid of dots centred at c. */
export function addBlob(b: CloudBuilder, c: Vec3, r: Vec3, count: number, kind: number, swing = 0) {
  for (let i = 0; i < count; i++) {
    const s = onSphere();
    // Stones get uneven brightness so they read as faceted, not as a flat disc.
    const shade = kind === KIND.stone ? 0.3 + 0.7 * Math.random() : 1;
    b.add([c[0] + s[0] * r[0], c[1] + s[1] * r[1], c[2] + s[2] * r[2]], kind, shade, swing);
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
