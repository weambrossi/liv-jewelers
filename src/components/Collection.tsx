import Image from "next/image";
import Link from "next/link";
import { shapeMask, type ShapeName } from "@/lib/shapes";
import { Reveal } from "./Reveal";

// Quick way into the four categories, straight under the hero: one photographed
// piece each, cropped to an organic shape, on a lighter green band.
// zoom: the stills are shot small in a white field; bring each piece closer.
// tint: the shape's accent. The photos are cut out of their white field
// (public/images/categories), so the metal keeps its true colour on the tint.
const ROOMS: { id: string; label: string; slug: string; shape: ShapeName; zoom: number; tint: string }[] = [
  { id: "rings", label: "Rings", slug: "halo-ring", shape: "pebble", zoom: 1.6, tint: "#e2c48f" }, // champagne
  { id: "earrings", label: "Earrings", slug: "baguette-cushion-studs", shape: "bump", zoom: 1.35, tint: "#a9dcc7" }, // jade
  { id: "necklaces", label: "Necklaces", slug: "figaro-chain", shape: "egg", zoom: 0.95, tint: "#bccb93" }, // olive
  { id: "bracelets", label: "Bracelets", slug: "charm-bracelet", shape: "cloud", zoom: 1.1, tint: "#ebc4b3" }, // blush
];

export function Collection() {
  return (
    <nav id="collection" className="coll" aria-label="Shop by category">
      <ol className="coll-list">
        {ROOMS.map((room, i) => {
          const mask = shapeMask(room.shape);
          return (
            <Reveal as="li" key={room.id} className="coll-item" delay={i * 90}>
              <Link href={`/pieces?c=${room.id}`} className="coll-link">
                <span
                  className="coll-img"
                  style={
                    { maskImage: mask, WebkitMaskImage: mask, "--zoom": room.zoom, "--coll-frame": room.tint } as React.CSSProperties
                  }
                >
                  <Image src={`/images/categories/${room.slug}-cut.webp`} alt="" fill sizes="(max-width: 640px) 45vw, 22vw" />
                </span>
                <span className="coll-meta">
                  <span className="coll-name">{room.label}</span>
                  <span className="coll-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ol>
    </nav>
  );
}
