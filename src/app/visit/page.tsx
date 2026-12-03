import type { Metadata } from "next";
import Link from "next/link";
import { Placeholder } from "@/components/Placeholder";
import { directionsUrl, STUDIO } from "@/lib/studio";

export const metadata: Metadata = {
  title: "Visit",
  description: "Visit the House of Livvy studio, by appointment.",
};

export default function VisitPage() {
  return (
    <div className="wrap">
      <div className="page-head">
        <h1 className="t-display">Visit the studio</h1>
        <p className="lede">See and try every piece in person. Visits are by appointment, so we can give you our full attention.</p>
      </div>

      <div className="visit">
        <div className="visit-info">
          <section>
            <h2 className="t-label muted">Address</h2>
            <address className="visit-address">
              {STUDIO.address.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
            <a href={directionsUrl} className="link t-ui" target="_blank" rel="noreferrer">
              Get directions
            </a>
          </section>

          <section>
            <h2 className="t-label muted">Hours</h2>
            <dl className="hours t-ui">
              {STUDIO.hours.map(([day, time]) => (
                <div key={day}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="visit-actions">
            <Link href="/contact?topic=visit" className="btn btn-primary">
              Book an appointment
            </Link>
            <p className="t-ui muted" style={{ margin: 0 }}>
              Or call <a href={STUDIO.phone.href} className="link">{STUDIO.phone.label}</a>
            </p>
          </div>
        </div>

        <Placeholder label="Map / studio photo" ratio="4 / 3" />
      </div>
    </div>
  );
}
