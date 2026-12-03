"use client";

import { useState } from "react";
import { TOPICS, type Topic } from "@/lib/studio";

// Not connected to email yet; shows the sent state locally.
export function ContactForm({ topic: initial }: { topic?: Topic }) {
  const [sent, setSent] = useState(false);
  const [topic, setTopic] = useState<Topic>(initial ?? "other");

  if (sent) {
    return <p className="t-ui">Sent. We reply within two business days.</p>;
  }

  return (
    <form
      style={{ maxWidth: 560 }}
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <fieldset className="field" style={{ border: 0, padding: 0, margin: "0 0 20px" }}>
        <legend className="t-label" style={{ padding: 0, marginBottom: 10 }}>
          What&apos;s it about?
        </legend>
        <div className="options t-ui">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="opt"
              aria-pressed={topic === t.id}
              onClick={() => setTopic(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input type="hidden" name="topic" value={topic} />
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span className="t-label">Name</span>
          <input className="input t-ui" name="name" required autoComplete="name" />
        </label>
        <label className="field">
          <span className="t-label">Email</span>
          <input className="input t-ui" name="email" type="email" required autoComplete="email" />
        </label>
      </div>
      {topic === "order" && (
        <label className="field">
          <span className="t-label">Order number (optional)</span>
          <input className="input t-ui" name="order" />
        </label>
      )}
      <label className="field">
        <span className="t-label">{topic === "visit" ? "Preferred days and times" : "Message"}</span>
        <textarea className="input t-ui" name="message" required />
      </label>
      <button className="btn btn-outline" type="submit">
        Send message
      </button>
    </form>
  );
}
