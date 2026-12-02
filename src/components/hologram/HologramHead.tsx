"use client";

import { ParticleScene } from "./ParticleScene";
import { headScene } from "./scenes";

export default function HologramHead({ className }: { className?: string }) {
  return <ParticleScene setup={headScene} className={className} />;
}
