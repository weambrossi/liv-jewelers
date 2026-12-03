import Image from "next/image";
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

// Fills for the organic shapes on the home grid: greens a few steps brighter than the
// page so each shape pops, rotated per piece. Cut-out stills sit on them in true colour.
const BLOB_GREENS = ["#2f7a56", "#4c8f5e", "#1f6f66", "#5e8a3e", "#3a8571", "#2b6a49"];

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
        className={`card-media${shape ? " card-blob" : ""}${shape && hasPhoto && !product.cutout ? " card-framed" : ""}`}
        style={
          shape
            ? ({
                maskImage: shape.mask,
                WebkitMaskImage: shape.mask,
                "--shape": shape.mask,
                "--zoom": shape.zoom,
                "--blob": BLOB_GREENS[(product.number - 1) % BLOB_GREENS.length],
              } as React.CSSProperties)
            : undefined
        }
      >
        {shape && product.cutout ? (
          <div className="photo">
            <Image src={product.cutout} alt={product.type} width={1200} height={1500} sizes={sizes} />
          </div>
        ) : (
          <PieceImage product={product} label={`${num} · Still life`} sizes={sizes} />
        )}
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
