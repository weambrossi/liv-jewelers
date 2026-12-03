"use client";

import { ParticleScene, type Hotspot } from "./ParticleScene";
import { heroScene } from "./scenes";

// Annotations on the bust's jewelry, linking to the matching categories.
const HOTSPOTS: Hotspot[] = [
  { anchor: "earring", href: "/pieces?c=earrings", label: "Earrings", side: "right" },
  { anchor: "necklace", href: "/pieces?c=necklaces", label: "Necklaces", side: "left", reach: 140 },
];

export default function HologramHand({ className }: { className?: string }) {
  return <ParticleScene setup={heroScene} className={className} hotspots={HOTSPOTS} />;
}
