"use client";

import dynamic from "next/dynamic";

// three.js only runs in the browser; load each scene in its own chunk after the page.
const HologramHand = dynamic(() => import("./HologramHand"), { ssr: false });
const HologramHead = dynamic(() => import("./HologramHead"), { ssr: false });

export function HologramHandLazy({ className }: { className?: string }) {
  return <HologramHand className={className} />;
}

export function HologramHeadLazy({ className }: { className?: string }) {
  return <HologramHead className={className} />;
}
