"use client";

import { useState } from "react";
import { formatPrice, PRODUCTS, pieceNumber } from "@/lib/products";
import { PieceImage } from "./PieceImage";
import { Placeholder } from "./Placeholder";

// Not connected to email yet; shows the sent state locally.
export function RequestForm({ piece, option }: { piece?: string; option?: string }) {
  const [sent, setSent] = useState(false);
  const [slug, setSlug] = useState(PRODUCTS.some((p) => p.slug === piece) ? piece! : "");
  const product = PRODUCTS.find((p) => p.slug === slug);

  return (
    <div className="request">
      <aside className="request-piece" aria-live="polite">
        {product ? (
          <>
            <PieceImage product={product} label={pieceNumber(product.number)} sizes="(max-width: 860px) 100vw, 360px" />
            <p className="t-label muted" style={{ margin: "16px 0 4px" }}>
              {pieceNumber(product.number)}
            </p>
            <p className="t-name" style={{ margin: 0 }}>
              {product.name}
            </p>
            <p className="t-ui muted" style={{ margin: "4px 0 0" }}>
              {product.type} · from {formatPrice(product.price)}
            </p>
          </>
        ) : (
          <>
            <Placeholder label="Something of your own" />
            <p className="t-ui muted" style={{ margin: "16px 0 0" }}>
              Describe it, or share a photo of something you love on Instagram and mention it here.
            </p>
          </>
        )}
      </aside>

      {sent ? (
        <p className="t-ui">
          Request received. We reply within two business days with availability, sizing and price.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <label className="field">
            <span className="t-label">Piece</span>
            <select className="input t-ui" name="piece" value={slug} onChange={(e) => setSlug(e.target.value)}>
              <option value="">Something custom</option>
              {PRODUCTS.filter((p) => !p.upcoming).map((p) => (
                <option key={p.slug} value={p.slug}>
                  {pieceNumber(p.number)} {p.name}
                </option>
              ))}
            </select>
          </label>
          {product?.options && (
            <label className="field">
              <span className="t-label">{product.options.label}</span>
              <select className="input t-ui" name="option" defaultValue={option ?? ""} key={product.slug}>
                <option value="">Not sure yet</option>
                {product.options.values.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          )}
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
          <label className="field">
            <span className="t-label">{product ? "Notes (optional)" : "Tell us what you have in mind"}</span>
            <textarea className="input t-ui" name="message" required={!product} />
          </label>
          <button className="btn btn-primary" type="submit">
            Send request
          </button>
        </form>
      )}
    </div>
  );
}
