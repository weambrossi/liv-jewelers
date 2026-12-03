import Image from "next/image";
import Link from "next/link";
import { getProduct } from "@/lib/products";
import { shapeMask, type ShapeName } from "@/lib/shapes";
import { Reveal } from "./Reveal";

// Quick way into the four categories, straight under the hero: one photographed
// piece each, cropped to an organic shape. The numbers match the hotspots on the bust.
// zoom: the stills are shot small in a white field; bring each piece closer.
const ROOMS: { id: string; label: string; slug: string; shape: ShapeName; zoom: number }[] = [
  { id: "rings", label: "Rings", slug: "halo-ring", shape: "pebble", zoom: 1.6 },
  { id: "earrings", label: "Earrings", slug: "baguette-cushion-studs", shape: "bump", zoom: 1.35 },
  { id: "necklaces", label: "Necklaces", slug: "figaro-chain", shape: "egg", zoom: 0.95 },
  { id: "bracelets", label: "Bracelets", slug: "charm-bracelet", shape: "cloud", zoom: 1.1 },
];

export function Collection() {
  return (
    <nav id="collection" className="coll" aria-label="Shop by category">
      <ol className="coll-list">
        {ROOMS.map((room, i) => {
          const piece = getProduct(room.slug);
          const mask = shapeMask(room.shape);
          return (
            <Reveal as="li" key={room.id} className="coll-item" delay={i * 90}>
              <Link href={`/pieces?c=${room.id}`} className="coll-link">
                <span
                  className="coll-img"
                  style={{ maskImage: mask, WebkitMaskImage: mask, "--zoom": room.zoom } as React.CSSProperties}
                >
                  {piece?.image && <Image src={piece.image} alt="" fill sizes="(max-width: 640px) 45vw, 22vw" />}
                </span>
                <span className="coll-meta">
                  <span className="coll-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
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
