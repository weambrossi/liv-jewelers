import Link from "next/link";
import { formatPrice, pieceNumber, type Product } from "@/lib/products";
import { PieceImage } from "./PieceImage";
import { Placeholder } from "./Placeholder";
import { pieceShape } from "@/lib/shapes";

export function priceLabel(product: Product) {
  if (product.upcoming) return "Coming soon";
  if (product.soldOut) return "Sold out";
  return formatPrice(product.price);
}

// Still life first. The on-body shot fades in on hover once it exists;
// until then, photographed pieces zoom in slightly instead.
// `shaped` crops the media to an organic outline (home grid).
export function ProductCard({ product, shaped, sizes }: { product: Product; shaped?: boolean; sizes?: string }) {
  const num = pieceNumber(product.number);
  const hasPhoto = !!product.image;
  const shape = shaped ? pieceShape(product.slug, product.number) : null;
  return (
    <Link
      href={`/pieces/${product.slug}`}
      className={`card${hasPhoto ? " card-photo" : ""}`}
      aria-label={`${num} ${product.name}, ${product.type}`}
    >
      <div
        className={`card-media${shape ? " card-blob" : ""}`}
        style={
          shape
            ? ({ maskImage: shape.mask, WebkitMaskImage: shape.mask, "--zoom": shape.zoom } as React.CSSProperties)
            : undefined
        }
      >
        <PieceImage product={product} label={`${num} · Still life`} sizes={sizes} />
        {!hasPhoto && <Placeholder label={`${num} · On body`} alt />}
      </div>
      <div className="card-meta">
        <div className="card-row">
          <div className="card-title">
            <span className="t-label muted">{num}</span>
            <span className="t-name">{product.name}</span>
          </div>
          <span className={`t-ui${product.soldOut || product.upcoming ? " muted" : ""}`}>{priceLabel(product)}</span>
        </div>
        <p className="t-ui muted" style={{ margin: "2px 0 0" }}>
          {product.type}
        </p>
      </div>
    </Link>
  );
}
