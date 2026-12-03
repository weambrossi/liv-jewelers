"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Orders are by request, so the header only carries the three things a visitor
// needs: where to find the studio, how to get in touch, and how to request a piece.
export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      // On the homepage the header sits over the hero until the hero scrolls away.
      setPastHero(window.scrollY > window.innerHeight * 0.85);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const overHero = pathname === "/" && !pastHero;
  const current = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <header className={`header${overHero ? " is-over-hero" : scrolled ? " is-scrolled" : ""}`}>
      <div className="header-inner">
        <nav className="header-nav t-label" aria-label="Main">
          <Link href="/visit" className="link-quiet" aria-current={current("/visit")}>
            Visit
          </Link>
        </nav>

        <Link href="/" className="header-logo" aria-label="House of Livvy, home">
          House of Livvy
        </Link>

        <div className="header-right t-label">
          <Link href="/contact" className="link-quiet header-contact" aria-current={current("/contact")}>
            Contact
          </Link>
          <Link href="/request" className="header-cta" aria-current={current("/request")}>
            Request<span className="header-cta-more"> a piece</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
