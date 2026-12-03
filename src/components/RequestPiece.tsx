"use client";

import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/lib/products";

// Orders are by request: pick an option if the piece has one, then go to the request form.
export function RequestPiece({ product }: { product: Product }) {
  const [option, setOption] = useState<string | undefined>();

  if (product.upcoming) {
    return (
      <div className="pdp-buy">
        <button className="btn btn-primary" disabled>
          Coming soon
        </button>
      </div>
    );
  }

  const query = new URLSearchParams({ piece: product.slug });
  if (option) query.set("option", option);

  return (
    <>
      {product.options && (
        <div style={{ marginTop: 32 }}>
          <p className="t-label" style={{ margin: "0 0 12px" }}>
            {product.options.label}
            {option && <span className="muted"> · {option}</span>}
          </p>
          <div className="options t-ui" role="group" aria-label={product.options.label}>
            {product.options.values.map((v) => (
              <button key={v} className="opt" aria-pressed={option === v} onClick={() => setOption(v)}>
                {v}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="pdp-buy">
        {product.soldOut && (
          <p className="t-ui muted" style={{ margin: "0 0 12px" }}>
            Sold out. We can make it again on request.
          </p>
        )}
        <Link className="btn btn-primary" href={`/request?${query}`}>
          Request this piece
        </Link>
      </div>
    </>
  );
}
