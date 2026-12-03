import Link from "next/link";

const LINKS = [
  { href: "/pieces", label: "Pieces" },
  { href: "/atelier", label: "Atelier" },
  { href: "/care", label: "Care" },
  { href: "/care#shipping", label: "Shipping & returns" },
  { href: "/request", label: "Request a piece" },
  { href: "/visit", label: "Visit" },
  { href: "/contact", label: "Contact" },
  { href: "https://instagram.com", label: "Instagram" },
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <nav className="footer-links t-ui" aria-label="Footer">
          {LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="link-quiet">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="t-ui muted" style={{ margin: 0 }}>
          © {new Date().getFullYear()} House of Livvy
        </p>
        <p className="t-ui muted footer-credits">
          Hand hologram adapted from{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Hand,_fingers_-_back.jpg" className="link-quiet">
            a photo by Genusfotografen (Tomas Gunnarsson)
          </a>
          ,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0" className="link-quiet">
            CC BY-SA 4.0
          </a>
          . {/* Profile photo credit goes here once its source is confirmed. */}
        </p>
      </div>
    </footer>
  );
}
