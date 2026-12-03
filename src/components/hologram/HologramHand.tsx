"use client";

import { ParticleScene } from "./ParticleScene";
import { heroScene } from "./scenes";

export default function HologramHand({ className }: { className?: string }) {
  return <ParticleScene setup={heroScene} className={className} />;
}
