// Soft organic outlines for product images on the home grid. Paths are in a
// 0–1 box and stretch to the card, so they work at any size. Every shape is
// full across the middle band, where the photos place the jewelry.

const PATHS = {
  bump: "M0.08,0.30 C0.14,0.16 0.32,0.20 0.50,0.10 C0.66,0.01 0.86,0.00 0.94,0.22 C1.02,0.44 0.98,0.70 0.86,0.85 C0.72,1.00 0.40,1.02 0.20,0.90 C0.02,0.78 -0.01,0.50 0.08,0.30 Z",
  pinch: "M0.04,0.36 C0.02,0.12 0.30,0.02 0.56,0.03 C0.82,0.04 0.99,0.18 0.98,0.42 C0.97,0.70 0.86,0.98 0.58,0.98 C0.40,0.98 0.34,0.86 0.28,0.76 C0.22,0.64 0.06,0.60 0.04,0.36 Z",
  bean: "M0.02,0.40 C0.02,0.22 0.20,0.20 0.38,0.18 C0.56,0.16 0.66,0.02 0.84,0.04 C0.98,0.06 1.00,0.30 0.99,0.50 C0.98,0.80 0.78,1.00 0.50,0.99 C0.22,0.98 0.02,0.70 0.02,0.40 Z",
  pebble: "M0.06,0.56 C0.02,0.30 0.28,0.06 0.58,0.04 C0.86,0.02 0.98,0.24 0.98,0.50 C0.98,0.78 0.90,0.98 0.56,0.98 C0.24,0.98 0.10,0.84 0.06,0.56 Z",
  cloud: "M0.10,0.20 C0.20,0.04 0.38,0.10 0.50,0.08 C0.64,0.04 0.90,0.00 0.96,0.20 C1.00,0.36 0.88,0.46 0.94,0.62 C1.00,0.82 0.84,0.98 0.58,0.97 C0.34,0.96 0.04,0.90 0.02,0.62 C0.00,0.44 0.04,0.32 0.10,0.20 Z",
  egg: "M0.16,0.14 C0.32,-0.02 0.70,0.02 0.86,0.16 C1.00,0.30 0.98,0.56 0.90,0.74 C0.80,0.96 0.56,1.00 0.36,0.96 C0.12,0.90 0.00,0.70 0.02,0.46 C0.03,0.32 0.08,0.22 0.16,0.14 Z",
} as const;

export type ShapeName = keyof typeof PATHS;

// Picked per piece so nothing gets cut off: the tall chain needs a full top
// (egg), the long bracelet a wide middle (cloud). `zoom` enlarges small studs
// and rings so they read at card size; below 1 pulls long pieces in from the edge.
const BY_SLUG: Record<string, { shape: ShapeName; zoom: number }> = {
  "figaro-chain": { shape: "egg", zoom: 0.9 },
  "charm-bracelet": { shape: "cloud", zoom: 0.92 },
  "halo-ring": { shape: "bump", zoom: 1.35 },
  "heart-pave-studs": { shape: "bean", zoom: 1.25 },
  "heart-eternity-band": { shape: "pinch", zoom: 1.25 },
  "emerald-cut-studs": { shape: "pebble", zoom: 1.25 },
  "baguette-cushion-studs": { shape: "cloud", zoom: 1.2 },
  "solitaire-studs": { shape: "bump", zoom: 1.35 },
};

const ORDER = Object.keys(PATHS) as ShapeName[];

function maskUrl(d: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${d}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** A shape's CSS mask by name. */
export function shapeMask(name: ShapeName) {
  return maskUrl(PATHS[name]);
}

export function pieceShape(slug: string, number: number) {
  const pick = BY_SLUG[slug] ?? { shape: ORDER[(number - 1) % ORDER.length], zoom: 1 };
  return { mask: maskUrl(PATHS[pick.shape]), zoom: pick.zoom };
}
