import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { PieceImage } from "@/components/PieceImage";
import { Placeholder } from "@/components/Placeholder";
import { Reveal } from "@/components/Reveal";
import { ShopGrid } from "@/components/ShopGrid";
import { HologramHandLazy, HologramHeadLazy } from "@/components/hologram/Lazy";
import {
  CATEGORIES,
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

function Arrow({ long = false }: { long?: boolean }) {
  const w = long ? 44 : 20;
  return (
    <svg className="hh-arrow" width={w} height="10" viewBox={`0 0 ${w} 10`} aria-hidden="true">
      <path d={`M0 5h${w - 1}M${w - 6} 1l5 4-5 4`} fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export default function Home() {
  const spotlight = getProduct(SPOTLIGHT_SLUG)!;

  return (
    <>
      {/* Hero: an editorial campaign spread around the particle bust */}
      <section className="hh">
        {/* Wordmark sits behind the bust so the particles are never covered. */}
        <h1 className="hh-mark" aria-label="House of Livvy">
          <span className="hh-house" aria-hidden="true">House</span>
          <span className="hh-of" aria-hidden="true">of</span>
          <span className="hh-livvy" aria-hidden="true">Livvy</span>
        </h1>
        <svg className="hh-curves" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
          <path d="M440 228C300 210 150 260 168 360c12 70 90 120 170 150" />
          <path d="M760 650c180-40 300-150 470-170 90-10 160 0 210 16" />
        </svg>
        <HologramHandLazy className="hh-hand" />

        <p className="hh-tagline">
          Fine jewelry
          <br />
          <span>made to be worn.</span>
        </p>

        <div className="hh-intro">
          <p className="hh-eyebrow">The 2026 Edit</p>
          {/* Placeholder copy until the brand story is written. */}
          <p className="hh-lede">
            Twelve pieces
            <br />
            in gold and stone.
          </p>
          <Link href="/pieces" className="hh-link">
            Explore the collection <Arrow long />
          </Link>
        </div>

        <nav className="hh-cats" aria-label="Shop by category">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/pieces?c=${c.id}`}>
              <span>{c.label}</span>
              <Arrow />
            </Link>
          ))}
        </nav>
      </section>

      {/* Products: every piece, straight after the hero */}
      <section className="section">
        <div className="shop-wrap">
          <div className="section-head">
            <h2 className="t-title">The pieces</h2>
          </div>
          <ShopGrid />
        </div>
      </section>

      {/* Earrings: hologram head with a swinging earring */}
      <section className="hh-ear">
        <HologramHeadLazy className="hh-ear-head" />
        <div className="hh-ear-text">
          <p className="t-label" style={{ margin: "0 0 20px" }}>
            Earrings
          </p>
          <h2 className="hh-heading">
            Made
            <br />
            to move
          </h2>
          {/* Placeholder copy until the brand story is written. */}
          <p className="hh-body">Drops, studs and pavé that catch the light with every turn of the head.</p>
          <Link href="/pieces?c=earrings" className="hh-link">
            Shop earrings <Arrow long />
          </Link>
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
