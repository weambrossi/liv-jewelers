import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { PieceImage } from "@/components/PieceImage";
import { Placeholder } from "@/components/Placeholder";
import { Reveal } from "@/components/Reveal";
import { Collection } from "@/components/Collection";
import { ShopGrid } from "@/components/ShopGrid";
import { HologramHandLazy } from "@/components/hologram/Lazy";
import {
  formatPrice,
  getProduct,
  pieceNumber,
  SPOTLIGHT_SLUG,
} from "@/lib/products";

const TRUST = [
  // Placeholder policies until shipping and returns are confirmed.
  { title: "Gold vermeil and solid gold", body: "Materials and weight listed on every piece." },
  { title: "Free shipping", body: "On every order, insured." },
  { title: "30-day returns", body: "Unworn pieces, in original packaging." },
];

export default function Home() {
  const spotlight = getProduct(SPOTLIGHT_SLUG)!;

  return (
    <>
      {/* Hero: an editorial campaign spread around the particle bust */}
      <section className="hh">
        {/* Wordmark sits beside the bust, behind the canvas, so the particles are never covered. */}
        <h1 className="hh-mark" aria-label="House of Livvy">
          <span className="hh-house" aria-hidden="true">House</span>
          <span className="hh-of" aria-hidden="true">of</span>
          <span className="hh-livvy" aria-hidden="true">Livvy</span>
        </h1>
        <svg className="hh-curves" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
          <path d="M585 318C420 322 290 380 282 470c-6 80 110 140 245 160" />
          <path d="M880 640c110-30 210-75 330-82" />
        </svg>
        <HologramHandLazy className="hh-hand" />
      </section>

      <Collection />

      {/* Products: every piece, straight after the hero */}
      <section className="section">
        <div className="shop-wrap">
          <div className="section-head">
            <h2 className="t-title">The pieces</h2>
          </div>
          <ShopGrid />
        </div>
      </section>

      {/* Spotlight: one piece */}
      <section className="section">
        <div className="wrap spotlight">
          <Reveal>
            <Link href={`/pieces/${spotlight.slug}`}>
              <PieceImage
                product={spotlight}
                label={`${pieceNumber(spotlight.number)} · Still life`}
                sizes="(max-width: 860px) 100vw, 640px"
              />
            </Link>
          </Reveal>
          <Reveal className="spotlight-info" delay={120}>
            <p className="t-label muted" style={{ margin: "0 0 12px" }}>
              {pieceNumber(spotlight.number)}
            </p>
            <h2 className="t-display">{spotlight.name}</h2>
            <p className="t-ui muted" style={{ margin: "16px 0 0" }}>
              {spotlight.type} · {formatPrice(spotlight.price)}
            </p>
            <p style={{ margin: "24px 0 32px", maxWidth: 360 }}>{spotlight.description}</p>
            <Link href={`/pieces/${spotlight.slug}`} className="t-label link">
              View piece
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Atelier strip */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap atelier-strip">
          <Reveal>
            <Placeholder label="Atelier · Hands at the bench" ratio="3 / 4" />
          </Reveal>
          <Reveal className="atelier-strip-text" delay={120}>
            <p className="t-label muted" style={{ margin: "0 0 16px" }}>
              Atelier
            </p>
            <p className="t-title" style={{ maxWidth: 420 }}>
              [Who makes the pieces, where, and since when.]
            </p>
            <Link href="/atelier" className="t-label link" style={{ display: "inline-block", marginTop: 32 }}>
              About the atelier
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Trust strip */}
      <section className="trust">
        <div className="wrap trust-grid">
          {TRUST.map((t) => (
            <div key={t.title}>
              <p className="t-label" style={{ margin: "0 0 8px" }}>
                {t.title}
              </p>
              <p className="t-ui muted" style={{ margin: 0 }}>
                {t.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="section">
        <div className="wrap newsletter">
          <div>
            <p className="t-label" style={{ margin: "0 0 8px" }}>
              Newsletter
            </p>
            <p className="t-ui muted" style={{ margin: 0 }}>
              New pieces, before they are listed.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
