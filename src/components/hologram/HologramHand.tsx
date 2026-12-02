"use client";

import { ParticleScene } from "./ParticleScene";
import { handScene } from "./scenes";

export default function HologramHand({ className }: { className?: string }) {
  return <ParticleScene setup={handScene} className={className} />;
}
