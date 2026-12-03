// The hologram scenes: the hero, where the hand turns into the bust and back,
// and the earrings section, where the profile holds still. Jewelry
// positions are in photo coordinates (0–1 from the top left), matched to the
// photos in public/hologram.

import {
  CloudBuilder,
  KIND,
  addBand,
  addBlob,
  addCushionStud,
  addOvalStone,
  addDust,
  addSpill,
  addFigaroChain,
  addPhoto,
  loadPhotoMap,
  morphGeometry,
} from "./cloud";
import type { Anchors, SceneSetup } from "./ParticleScene";

/** The hand, with two rings and a bead bracelet. */
async function handCloud(density: number) {
  const map = await loadPhotoMap("/hologram/hand.png");
  const b = new CloudBuilder();
  addPhoto(b, map, Math.round(62000 * density), { relief: 0.45 });
  // The forearm breaks into falling dots instead of stopping at the photo's edge.
  addSpill(b, map, Math.round(2600 * density), 0.74, 0.45);

  const at = (u: number, v: number, z = 0.3): [number, number, number] => [...map.toWorld(u, v), z];

  // Ring finger: slim gold band where the photo's ring sits.
  addBand(b, at(0.333, 0.381), 0.28, 0.18, 0.09, 0.07, Math.round(3000 * density));
  // Middle finger: band with an oval stone set on top.
  // Centred on the finger's base (between the white gap lines in hand.png) and
  // tilted to match it; the finger leans right toward its tip.
  addBand(b, at(0.444, 0.366), 0.32, 0.17, 0.09, 0.06, Math.round(2600 * density));
  addOvalStone(b, at(0.446, 0.358, 0.44), [0.085, 0.11], 0.32, Math.max(density, 0.7));
  // Wrist: a fine bracelet of small beads.
  const [cx, cy] = map.toWorld(0.29, 0.775);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const x = cx + Math.cos(a) * 0.5;
    const y = cy + Math.cos(a) * 0.06 + Math.sin(a) * 0.04;
    const z = 0.3 + Math.sin(a) * 0.22;
    addBlob(b, [x, y, z], [0.035, 0.035, 0.035], Math.round(70 * density), KIND.gold);
  }
  return b;
}

// Her earlobe in head.png (576 x 720).
const LOBE: [number, number] = [0.6, 0.535];
const HEAD_RELIEF = 0.6;

/** The profile, wearing a baguette cushion stud. */
async function headCloud(density: number) {
  const map = await loadPhotoMap("/hologram/head.png");
  const b = new CloudBuilder();
  addPhoto(b, map, Math.round(70000 * density), { relief: HEAD_RELIEF, contrast: 1.6, outline: 1.3 });

  // Sit the stud just in front of the lobe.
  const px = Math.round(LOBE[0] * map.width);
  const py = Math.round(LOBE[1] * map.height);
  const depth = map.data[(py * map.width + px) * 4 + 1] / 255;
  const z = Math.sqrt(depth) * HEAD_RELIEF + 0.06;
  addCushionStud(b, [...map.toWorld(LOBE[0], LOBE[1]), z], 0.15, Math.max(density, 0.75));
  return b;
}

// Front-facing bust in bust.png (627 x 720).
const BUST_RELIEF = 0.7;
const BUST_LOBES: [number, number][] = [
  [0.333, 0.378],
  [0.679, 0.372],
];

/** The bust, wearing two figaro chains, one with an oval drop, and a stud in each ear.
 *  Also returns where the jewelry sits, for the hero's hotspots. */
async function bustCloud(density: number) {
  const map = await loadPhotoMap("/hologram/bust.png");
  const b = new CloudBuilder();
  // Moderate contrast: the features still read, without dark gaps around the eyes.
  addPhoto(b, map, Math.round(80000 * density), { relief: BUST_RELIEF, contrast: 1.25, outline: 1.1 });
  // The shoulders break into falling dots instead of stopping at the photo's edge.
  addSpill(b, map, Math.round(4200 * density), 0.8, BUST_RELIEF);

  // Height of the bust's surface at a point in the photo, so jewelry sits on it.
  const surface = (u: number, v: number) => {
    const px = Math.min(map.width - 1, Math.round(u * map.width));
    const py = Math.min(map.height - 1, Math.round(v * map.height));
    return Math.sqrt(map.data[(py * map.width + px) * 4 + 1] / 255) * BUST_RELIEF;
  };
  const on = (u: number, v: number, lift: number): [number, number, number] => [
    ...map.toWorld(u, v),
    surface(u, v) + lift,
  ];

  // Oval drop at the bottom of the chain. Placed first: it clears the dots
  // behind it, and the chain then runs into its bail.
  const drop: [number, number] = [0.5, 0.858];
  addOvalStone(b, on(drop[0], drop[1], 0.1), [0.055, 0.075], 0, Math.max(density, 0.7));

  // The chain: from where the neck meets the shoulders, down onto the chest.
  // It starts just inside the outline, so it reads as going round the back.
  const top = 0.728;
  const sag = drop[1] - 0.035 - top;
  const strand = (spread: number, depth: number) => (t: number) => {
    const x = (t - 0.5) * 2; // -1 … 1
    const u = 0.5 + x * spread;
    const v = top + depth * (1 - x * x) ** 0.85;
    return on(u, v, 0.05);
  };
  // A short inner strand and the longer one carrying the drop, layered.
  const chains = [strand(0.132, sag * 0.62), strand(0.142, sag)];
  // Clear a thin line of skin under each chain so the gold stands out.
  const line = chains.flatMap((c) => Array.from({ length: 160 }, (_, i) => c(i / 159)));
  b.removeWhere((x, y, z) => z < 0.9 && line.some((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 < 0.045 ** 2));
  for (const c of chains) addFigaroChain(b, c, { link: 0.058, width: 0.024, density: Math.max(density, 0.7) * 2.4 });

  // Small, demure studs. Fewer points too, so the smaller stud is not denser and brighter.
  for (const [u, v] of BUST_LOBES) addCushionStud(b, on(u, v, 0.1), 0.06, Math.max(density, 0.75) * 0.5);

  // The stud on her left ear (right of the photo) and the oval drop.
  const jewelry = { earring: on(...BUST_LOBES[1], 0.1), necklace: on(drop[0], drop[1], 0.1) };
  return { b, jewelry };
}

function dust(count: number, spread?: number) {
  const b = new CloudBuilder();
  addDust(b, count, spread);
  return b;
}

/** Hero: the hand, then the bust, then the hand again, on a loop. */
export const heroScene: SceneSetup = {
  camera: { z: 8.2, y: 0.15 },
  // On phones, smaller and higher, so the necklace clears the text below.
  narrow: { z: 14.2, y: 0.5 },
  fade: [-2.4, -1.2],
  fadeB: [-1.8, -1.0],
  rest: [0.02, -0.12],
  reach: [0.06, 0.22],
  morph: { hold: 5, duration: 2.4 },
  async build(density) {
    const [hand, { b: bust, jewelry }] = await Promise.all([handCloud(density), bustCloud(density)]);
    // Fills the hero like a campaign portrait; the necklace still clears the fold.
    const [scale, dx, dy] = [0.8, 0, 0.12];
    bust.transform(scale, dx, dy);
    // Move the jewelry anchors the same way; they belong to the second subject.
    const anchors: Anchors = {};
    for (const [id, [x, y, z]] of Object.entries(jewelry)) {
      anchors[id] = { position: [x * scale + dx, y * scale + dy, z * scale], state: "b" };
    }
    return { geometry: morphGeometry(hand, bust, dust(Math.round(2200 * density))), anchors };
  },
};

/** Earrings section: the profile on its own. */
export const headScene: SceneSetup = {
  camera: { z: 10.5, y: 0 },
  fade: [-2.3, -1.6],
  rest: [0, 0.08],
  reach: [0.05, 0.18],
  async build(density) {
    // Nudge right so the face, which looks left, has room on narrow screens.
    const head = (await headCloud(density)).transform(1, 0.25, 0);
    return { geometry: morphGeometry(head, head, dust(Math.round(1200 * density), 2.8)) };
  },
};
