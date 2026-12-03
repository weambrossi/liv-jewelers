import type { Metadata } from "next";
import { RequestForm } from "@/components/RequestForm";

export const metadata: Metadata = { title: "Request a piece" };

type Props = { searchParams: Promise<{ piece?: string | string[]; option?: string | string[] }> };

const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

const STEPS = [
  ["Tell us the piece", "Choose one from the collection, or describe something of your own."],
  ["We reply with the details", "Availability, sizing, price and timing, within two business days."],
  ["Confirm and we make it", "Nothing is charged until you say yes."],
];

export default async function RequestPage({ searchParams }: Props) {
  const { piece, option } = await searchParams;

  return (
    <div className="wrap">
      <div className="page-head">
        <h1 className="t-display">Request a piece</h1>
        <p className="lede">Every piece is made to order. Here is how it works.</p>
      </div>

      <ol className="steps">
        {STEPS.map(([title, body], i) => (
          <li key={title}>
            <span className="step-n">{String(i + 1).padStart(2, "0")}</span>
            <span className="step-title">{title}</span>
            <span className="t-ui muted">{body}</span>
          </li>
        ))}
      </ol>

      <RequestForm piece={first(piece)} option={first(option)} />
    </div>
  );
}
