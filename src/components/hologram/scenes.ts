// The two hologram scenes: the hand in the hero, and the head with a swinging
// earring. Jewelry positions are in photo coordinates (0–1 from the top left),
// matched to the photos in public/hologram.

import { CloudBuilder, KIND, addBand, addBlob, addDust, addPhoto, loadPhotoMap } from "./cloud";
import type { SceneSetup } from "./ParticleScene";

export const handScene: SceneSetup = {
  camera: { z: 8.2, y: 0.15 },
  fade: [-2.4, -1.2],
  rest: [0.02, -0.12],
  reach: [0.06, 0.22],
  async build(density) {
    const map = await loadPhotoMap("/hologram/hand.png");
    const b = new CloudBuilder();
    addPhoto(b, map, Math.round(62000 * density), { relief: 0.45 });

    const at = (u: number, v: number, z = 0.3): [number, number, number] => [...map.toWorld(u, v), z];

    // Ring finger: slim gold band where the photo's ring sits.
    addBand(b, at(0.333, 0.381), 0.28, 0.18, 0.09, 0.07, Math.round(3000 * density));
    // Middle finger: gold band with an oval stone in a gold rim.
    addBand(b, at(0.486, 0.36), 0.22, 0.17, 0.09, 0.06, Math.round(2600 * density));
    addBlob(b, at(0.488, 0.352, 0.42), [0.085, 0.11, 0.05], Math.round(1300 * density), KIND.stone);
    addBand(b, at(0.488, 0.352, 0.4), 0.22, 0.1, 0.03, 0.03, Math.round(900 * density));
    // Wrist: a fine bracelet of small beads.
    const [cx, cy] = map.toWorld(0.29, 0.775);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const x = cx + Math.cos(a) * 0.5;
      const y = cy + Math.cos(a) * 0.06 + Math.sin(a) * 0.04;
      const z = 0.3 + Math.sin(a) * 0.22;
      addBlob(b, [x, y, z], [0.035, 0.035, 0.035], Math.round(70 * density), KIND.gold);
    }

    addDust(b, Math.round(1400 * density));
    return b.toGeometry();
  },
};

// Where the earring hangs, in world units. Kept in sync with the photo below.
const LOBE: [number, number] = [0.47, 0.72];

function headWorld(u: number, v: number, aspect: number): [number, number] {
  return [(u - 0.5) * 4.6 * aspect, (0.5 - v) * 4.6];
}

// head.png is 754 x 720.
const HEAD_ASPECT = 754 / 720;
const [px, py] = headWorld(LOBE[0], LOBE[1], HEAD_ASPECT);
const PIVOT: [number, number, number] = [px, py, 0.55];

export const headScene: SceneSetup = {
  camera: { z: 11.5, y: 0 },
  fade: [-2.3, -1.6],
  rest: [0, 0.08],
  reach: [0.05, 0.18],
  pivot: PIVOT,
  async build(density) {
    const map = await loadPhotoMap("/hologram/head.png");
    const b = new CloudBuilder();
    addPhoto(b, map, Math.round(70000 * density), { relief: 0.6, contrast: 2.4, outline: 1.6 });

    // Earring: a small stud, a fine chain of links, and a pear-shaped drop.
    const [x, y, z] = PIVOT;
    const swing = 1;
    const n = (c: number) => Math.round(c * density);
    for (let i = 0; i < n(500); i++) {
      const s = Math.random() * Math.PI * 2;
      b.add([x + Math.cos(s) * 0.04 * Math.random(), y + Math.sin(s) * 0.04 * Math.random(), z + 0.02], KIND.gold, 1, swing);
    }
    const links = 9;
    const chain = 0.5;
    for (let k = 0; k < links; k++) {
      const ly = y - 0.06 - (k + 0.5) * (chain / links);
      const turned = k % 2 === 1;
      for (let i = 0; i < n(110); i++) {
        const a = Math.random() * Math.PI * 2;
        const rx = 0.016;
        const ry = chain / links / 1.6;
        const ox = Math.cos(a) * rx;
        const oy = Math.sin(a) * ry;
        b.add(turned ? [x, ly + oy, z + ox] : [x + ox, ly + oy, z], KIND.gold, 1, swing);
      }
    }
    // Pear drop: a stone, rounder at the bottom, held in a gold cap.
    const dropY = y - 0.06 - chain - 0.13;
    for (let i = 0; i < n(1300); i++) {
      const zz = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - zz * zz);
      // Narrow toward the top.
      const taper = 0.55 + 0.45 * (1 - zz) * 0.5 + 0.2;
      b.add([x + r * Math.cos(a) * 0.085 * taper, dropY - zz * 0.13, z + r * Math.sin(a) * 0.07 * taper], KIND.stone, 0.3 + 0.7 * Math.random(), swing);
    }
    for (let i = 0; i < n(700); i++) {
      const a = Math.random() * Math.PI * 2;
      const h = Math.random();
      b.add([x + Math.cos(a) * 0.05 * (1 - h * 0.6), dropY + 0.1 + h * 0.05, z + Math.sin(a) * 0.045 * (1 - h * 0.6)], KIND.gold, 1, swing);
    }

    addDust(b, Math.round(1200 * density), 2.8);
    return b.toGeometry();
  },
};
