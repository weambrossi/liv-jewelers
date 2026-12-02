import Link from "next/link";

const LINKS = [
  { href: "/pieces", label: "Pieces" },
  { href: "/atelier", label: "Atelier" },
  { href: "/care", label: "Care" },
  { href: "/care#shipping", label: "Shipping & returns" },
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
          Hologram images adapted from{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Hand,_fingers_-_back.jpg" className="link-quiet">
            a photo by Genusfotografen (Tomas Gunnarsson)
          </a>
          ,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0" className="link-quiet">
            CC BY-SA 4.0
          </a>
          , and the{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Portrait_Head_of_Julia_Titi,_left_profile_-_Getty_Museum_(58.AA.1).jpg" className="link-quiet">
            Portrait Head of Julia Titi
          </a>
          , J. Paul Getty Museum Open Content.
        </p>
      </div>
    </footer>
  );
}
