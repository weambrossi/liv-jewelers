"use client";

import { ParticleScene, type Hotspot } from "./ParticleScene";
import { heroScene } from "./scenes";

// Annotations on the bust's jewelry; numbered to match the collection below the hero.
const HOTSPOTS: Hotspot[] = [
  { anchor: "earring", href: "/pieces?c=earrings", label: "Earrings", number: "02", side: "right" },
  { anchor: "necklace", href: "/pieces?c=necklaces", label: "Necklaces", number: "03", side: "left", reach: 140 },
];

export default function HologramHand({ className }: { className?: string }) {
  return <ParticleScene setup={heroScene} className={className} hotspots={HOTSPOTS} />;
}
