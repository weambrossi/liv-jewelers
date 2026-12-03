import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { STUDIO, TOPICS, type Topic } from "@/lib/studio";

export const metadata: Metadata = { title: "Contact" };

type Props = { searchParams: Promise<{ topic?: string | string[] }> };

const CHANNELS = [
  {
    label: "Instagram",
    value: STUDIO.instagram.label,
    href: STUDIO.instagram.href,
    note: "Fastest. Send us a DM.",
  },
  { label: "Email", value: STUDIO.email.label, href: STUDIO.email.href, note: `Reply ${STUDIO.replyTime}.` },
  { label: "Phone or text", value: STUDIO.phone.label, href: STUDIO.phone.href, note: "During studio hours." },
];

export default async function ContactPage({ searchParams }: Props) {
  const raw = (await searchParams).topic;
  const topic = TOPICS.find((t) => t.id === (Array.isArray(raw) ? raw[0] : raw))?.id as Topic | undefined;

  return (
    <div className="wrap">
      <div className="page-head">
        <h1 className="t-display">Contact</h1>
        <p className="lede">Questions about a piece, an order, sizing or a repair. We answer every message ourselves.</p>
      </div>

      <ul className="channels">
        {CHANNELS.map((c) => (
          <li key={c.label}>
            <a href={c.href} className="channel" target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              <span className="t-label muted">{c.label}</span>
              <span className="channel-value">{c.value}</span>
              <span className="t-ui muted">{c.note}</span>
            </a>
          </li>
        ))}
      </ul>

      <div className="two-col">
        <div className="t-ui contact-side">
          <h2 className="t-title" style={{ margin: "0 0 16px" }}>
            Send a message
          </h2>
          <div className="route-card">
            <p style={{ margin: "0 0 4px" }}>Want to order a piece?</p>
            <Link href="/request" className="link">
              Request a piece instead
            </Link>
          </div>
          <p className="muted" style={{ margin: "24px 0 0" }}>
            Sizing, care and shipping are answered on the <Link href="/care" className="link">Care</Link> page.
          </p>
        </div>
        <ContactForm topic={topic} />
      </div>
    </div>
  );
}
