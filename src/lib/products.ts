// The catalog: every piece posted on @houseoflivylux. Prices are placeholders until confirmed.

import catalog from "../../data/catalog.json";
import type { Catalog, Entry } from "./tryon";

export * from "./taxonomy";
import type { Category, Metal, OptionSet, Stone } from "./taxonomy";

export type Product = {
  number: number; // catalog order
  slug: string;
  name: string;
  type: string; // what the piece is, shown under the name
  tone: "silver" | "gold";
  category: Category;
  metal: Metal; // placeholder until materials are confirmed per piece
  stones: Stone[];
  price: number; // USD, whole dollars
  description: string;
  details: string[];
  image?: string; // retouched still life in /public/images/pieces
  cutout?: string; // same still with the white field removed, for the coloured shapes on the home grid
  options?: OptionSet;
  soldOut?: boolean;
  upcoming?: boolean; // open slot: no photo, not for sale yet
  instagram?: string; // the post this piece comes from
  worn?: string[]; // on-body shots made in the admin studio (/admin), approved and published
  generated?: boolean; // added through the admin studio rather than written here
  imageStyled?: boolean; // the main image is AI-generated, not a photograph
};

const size = (...values: string[]): OptionSet => ({ label: "Size", values });
const IG = "https://www.instagram.com/p/";

// From @houseoflivylux (Instagram), newest first. Names, descriptions and details are taken
// from each post's caption. Prices are placeholders: the posts say "DM for inquiries".
// Every piece has a retouched still on white and a cut-out for the home grid's green shapes:
// eight from the studio shoot (scripts/photos/process.py), the rest from the Instagram photos
// (scripts/photos/instagram.py; originals and captions in photos/raw/instagram).
export const BASE_PRODUCTS: Product[] = [
  {
    number: 1,
    slug: "solitaire-studs",
    name: "Round Solitaire Studs",
    type: "0.25ct moissanite studs",
    tone: "gold",
    category: "earrings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 190,
    description: "Classic round-cut moissanite studs in a delicate four-prong setting.",
    details: ["Moissanite, 0.25ct, round brilliant", "925 sterling silver", "Sterling silver or gold vermeil finish", "Push backs"],
    image: "/images/pieces/solitaire-studs.webp",
    cutout: "/images/pieces-cut/solitaire-studs-cut.webp",
    options: { label: "Finish", values: ["Sterling silver", "Gold vermeil"] },
    instagram: IG + "DfSaxA3StKS/",
  },
  {
    number: 2,
    slug: "emerald-cut-studs",
    name: "Asscher Cut Studs",
    type: "1.5ct moissanite studs",
    tone: "silver",
    category: "earrings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 260,
    description:
      "A square shape with step-cut facets, set in four prongs: sophisticated brilliance and timeless luxury.",
    details: ["Genuine moissanite, Asscher cut", "1.5ct total weight (0.75ct each)", "Solid 925 sterling silver", "Screw backs"],
    image: "/images/pieces/emerald-cut-studs.webp",
    cutout: "/images/pieces-cut/emerald-cut-studs-cut.webp",
    instagram: IG + "DfSZcbpyiK2/",
  },
  {
    number: 3,
    slug: "flower-cluster-studs",
    name: "Asscher Flower Studs",
    type: "0.50ct moissanite cluster studs",
    tone: "silver",
    category: "earrings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 220,
    description:
      "An Asscher-cut center stone surrounded by sparkling round stones in a delicate floral design.",
    details: ["Moissanite, 0.50ct", "Asscher-cut center, floral cluster halo", "925 sterling silver", "Prong setting", "Screw backs"],
    image: "/images/pieces/flower-cluster-studs.webp",
    cutout: "/images/pieces-cut/flower-cluster-studs-cut.webp",
    instagram: IG + "DfRKJghSvFO/",
  },
  {
    number: 4,
    slug: "heart-pave-studs",
    name: "Heart Studs",
    type: "0.75ct moissanite pavé studs",
    tone: "silver",
    category: "earrings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 240,
    description:
      "A double-heart design with shimmering pavé stones, for everyday elegance or special occasions.",
    details: ["Moissanite, 0.75ct", "Double heart, pavé setting", "925 sterling silver", "Screw backs"],
    image: "/images/pieces/heart-pave-studs.webp",
    cutout: "/images/pieces-cut/heart-pave-studs-cut.webp",
    instagram: IG + "DfRIRQcy61K/",
  },
  {
    number: 5,
    slug: "curb-chain",
    name: "Diamond-Cut Curb Chain",
    type: '18" curb link chain',
    tone: "silver",
    category: "necklaces",
    metal: "sterling-silver",
    stones: ["none"],
    price: 160,
    description:
      "Diamond-cut curb links in 925 sterling silver with a polished rhodium finish that catches the light from every angle.",
    details: ["925 sterling silver", "Rhodium finish", "Diamond-cut curb links", '18" length'],
    image: "/images/pieces/curb-chain.webp",
    cutout: "/images/pieces-cut/curb-chain-cut.webp",
    instagram: IG + "DfMDOynlSJm/",
  },
  {
    number: 6,
    slug: "cross-necklace",
    name: "Moissanite Cross Necklace",
    type: "2ct tennis-style cross",
    tone: "silver",
    category: "necklaces",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 260,
    description:
      "Round-cut moissanite set in a classic tennis-style cross, with a hidden bail so the stones take center stage.",
    details: [
      "Genuine moissanite, 2ct total, VVS1, D colour",
      "925 sterling silver, rhodium finish",
      "Hidden bail",
      'Chain included, 16–18" adjustable',
    ],
    image: "/images/pieces/cross-necklace.webp",
    cutout: "/images/pieces-cut/cross-necklace-cut.webp",
    instagram: IG + "DfMCr4vFZZx/",
  },
  {
    number: 7,
    slug: "cross-pendant",
    name: "Tennis Cross Pendant",
    type: "1ct moissanite pendant",
    tone: "silver",
    category: "necklaces",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 190,
    description:
      "Round-cut moissanite in a classic tennis-style cross, with exceptional brilliance and a diamond-like sparkle.",
    details: ["Genuine moissanite, 1ct total, VVS1, D colour", "Round brilliant cut", "925 sterling silver, rhodium finish", "Pendant only"],
    image: "/images/pieces/cross-pendant.webp",
    cutout: "/images/pieces-cut/cross-pendant-cut.webp",
    instagram: IG + "DfL7oiglcpl/",
  },
  {
    number: 8,
    slug: "heart-solitaire-ring",
    name: "Heart Solitaire Ring",
    type: "2ct heart, twisted rope band",
    tone: "gold",
    category: "rings",
    metal: "gold-vermeil",
    stones: ["set-stones"],
    price: 240,
    description:
      "A heart-shaped moissanite in a classic prong setting on a twisted rope-style band. Romantic and timeless.",
    details: ["Moissanite, 2ct heart, VVS1, D colour", "925 sterling silver, gold vermeil finish", "Twisted rope band"],
    image: "/images/pieces/heart-solitaire-ring.webp",
    cutout: "/images/pieces-cut/heart-solitaire-ring-cut.webp",
    options: size("7"),
    instagram: IG + "DfL3mP8lZGf/",
  },
  {
    number: 9,
    slug: "double-halo-ring",
    name: "Double Halo Ring",
    type: "Round moissanite, double halo",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 260,
    description:
      "A round center inside a double halo of accent stones, made to catch the light from every angle.",
    details: ["Moissanite, VVS1, D colour", "Round center, double halo", "Genuine 925 sterling silver"],
    image: "/images/pieces/double-halo-ring.webp",
    cutout: "/images/pieces-cut/double-halo-ring-cut.webp",
    options: size("7"),
    instagram: IG + "De4qKIFlbTO/",
  },
  {
    number: 10,
    slug: "figaro-chain",
    name: "Italian Figaro Chain",
    type: '22" figaro chain, 3mm',
    tone: "silver",
    category: "necklaces",
    metal: "sterling-silver",
    stones: ["none"],
    price: 180,
    description:
      "Classic figaro links, alternating short and long, with a diamond-cut finish. Made in Italy.",
    details: ["Genuine 925 sterling silver", "Made in Italy", "Diamond-cut, high polish", '22" length, 3mm wide'],
    image: "/images/pieces/figaro-chain.webp",
    cutout: "/images/pieces-cut/figaro-chain-cut.webp",
    instagram: IG + "De4pZ7ZyLiv/",
  },
  {
    number: 11,
    slug: "charm-bracelet",
    name: "Celestial Charm Bracelet",
    type: "Charm bracelet",
    tone: "silver",
    category: "bracelets",
    metal: "sterling-silver",
    stones: ["pearl", "set-stones"],
    price: 150,
    description:
      "A delicate chain with dangling charms: a cross, a star, a crescent moon, a polished heart, pearl accents and sparkling stones.",
    details: ["925 sterling silver", "VVS1 D moissanite charms", "Adjustable chain, lobster clasp"],
    image: "/images/pieces/charm-bracelet.webp",
    cutout: "/images/pieces-cut/charm-bracelet-cut.webp",
    instagram: IG + "De4pHINlfGk/",
  },
  {
    number: 12,
    slug: "tennis-bracelet",
    name: "Tennis Bracelet",
    type: '3mm moissanite, 7"',
    tone: "silver",
    category: "bracelets",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 280,
    description:
      "Moissanite set continuously along a sleek sterling silver line, with fire and shine from every angle.",
    details: ["Moissanite, VVS1, D colour", "3mm stones", '7" length', "Solid 925 sterling silver", "Secure clasp"],
    image: "/images/pieces/tennis-bracelet.webp",
    cutout: "/images/pieces-cut/tennis-bracelet-cut.webp",
    instagram: IG + "De4oOShlXq_/",
  },
  {
    number: 13,
    slug: "cushion-halo-ring",
    name: "Cushion Halo Ring",
    type: "2ct cushion cut, halo",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 300,
    description:
      "A cushion-cut center inside a sparkling halo, with accent stones along the band. An engagement-style setting.",
    details: ["Moissanite, 2ct cushion cut, VVS1, D colour", "Halo and accent stones on the band", "925 sterling silver"],
    image: "/images/pieces/cushion-halo-ring.webp",
    cutout: "/images/pieces-cut/cushion-halo-ring-cut.webp",
    options: size("8"),
    instagram: IG + "De4nmR_FZ-R/",
  },
  {
    number: 14,
    slug: "halo-ring",
    name: "Princess Cut Ring",
    type: "1ct princess cut, halo",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 320,
    description:
      "A square princess-cut moissanite, D colour and VVS1 clarity, with exceptional brilliance, fire and sparkle.",
    details: ["Genuine moissanite, 1ct princess cut", "D colour (colourless), VVS1", "Solid 925 sterling silver"],
    image: "/images/pieces/halo-ring.webp",
    cutout: "/images/pieces-cut/halo-ring-cut.webp",
    options: size("8"),
    instagram: IG + "De4nTx1FbBl/",
  },
  {
    number: 15,
    slug: "pave-eternity-ring",
    name: "Pavé Eternity Ring",
    type: "Moissanite eternity band",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 220,
    description:
      "Moissanite set all the way around: continuous sparkle for infinite love, endless beauty and forever.",
    details: [
      "Moissanite, VVS1, D colour",
      "Sterling silver, rhodium finish",
      "Tarnish-resistant with proper care",
      "Made for stacking or wearing alone",
    ],
    image: "/images/pieces/pave-eternity-ring.webp",
    cutout: "/images/pieces-cut/pave-eternity-ring-cut.webp",
    options: size("7"),
    instagram: IG + "De4m8G2lcsI/",
  },
  {
    number: 16,
    slug: "radiant-halo-ring",
    name: "Radiant Halo Ring",
    type: "2ct radiant cut, halo",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 320,
    description:
      "An elongated radiant-cut center surrounded by a sparkling halo, with brilliance, fire and a luxurious look.",
    details: ["Moissanite, 2ct radiant cut, VVS1, D colour", "Halo setting", "Sterling silver"],
    image: "/images/pieces/radiant-halo-ring.webp",
    cutout: "/images/pieces-cut/radiant-halo-ring-cut.webp",
    options: size("8"),
    instagram: IG + "De4mV4jlcGX/",
  },
  {
    number: 17,
    slug: "baguette-cushion-studs",
    name: "Baguette Cushion Studs",
    type: "Gold vermeil statement studs",
    tone: "gold",
    category: "earrings",
    metal: "gold-vermeil",
    stones: ["set-stones"],
    price: 340,
    description:
      "Cushion-square statement studs with baguette and round moissanite that catch the light from every angle.",
    details: ["Moissanite, VVS1, D colour", "Baguette and round cut", "Gold vermeil", "Screw backs", "Sold as a pair"],
    image: "/images/pieces/baguette-cushion-studs.webp",
    cutout: "/images/pieces-cut/baguette-cushion-studs-cut.webp",
    instagram: IG + "De4l4cNFT5E/",
  },
  {
    number: 18,
    slug: "heart-eternity-band",
    name: "Eternity Band",
    type: "Moissanite eternity band",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 280,
    description:
      "Brilliant moissanite set in 925 sterling silver for a diamond-like shine from every angle. Several styles, each sold separately.",
    details: ["Moissanite, VVS1, D colour", "Genuine 925 sterling silver", "Made for stacking", "Sold separately"],
    image: "/images/pieces/heart-eternity-band.webp",
    cutout: "/images/pieces-cut/heart-eternity-band-cut.webp",
    options: size("7", "9"),
    instagram: IG + "De4k2lWFXqV/",
  },
  {
    number: 19,
    slug: "marquise-ring",
    name: "Marquise Ring",
    type: "3ct marquise cut",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 360,
    description: "A 3ct marquise-cut moissanite on a pavé band, made for maximum brilliance and an elegant, elongated look.",
    details: ["Moissanite, 3ct marquise cut, VVS1, D colour", "Pavé band", "925 sterling silver"],
    image: "/images/pieces/marquise-ring.webp",
    cutout: "/images/pieces-cut/marquise-ring-cut.webp",
    options: size("6"),
    instagram: IG + "De4j2FMleFQ/",
  },
];

// Pieces and on-body shots published from the admin studio live in data/catalog.json.
export const PRODUCTS: Product[] = applyCatalog(BASE_PRODUCTS, catalog as unknown as Catalog);

function applyCatalog(base: Product[], { entries }: Catalog): Product[] {
  const published = entries.filter((e) => e.status === "published");
  const worn = (e: Entry) => e.shots.filter((s) => s.status === "approved" && s.id !== e.cover).map((s) => s.file);

  const merged = base.map((p) => {
    const extra = published.filter((e) => e.mode === "existing" && e.targetSlug === p.slug).flatMap(worn);
    return extra.length ? { ...p, worn: [...(p.worn ?? []), ...extra] } : p;
  });

  let number = Math.max(0, ...base.map((p) => p.number));
  const added = published
    .filter((e) => e.mode === "new")
    .sort((a, b) => (a.publishedAt ?? "").localeCompare(b.publishedAt ?? ""))
    .map((e): Product => {
      const cover = e.shots.find((s) => s.id === e.cover);
      return { ...e.product, number: ++number, image: cover?.file ?? e.source, imageStyled: !!cover, worn: worn(e), generated: true };
    });

  return [...merged, ...added];
}

export const SPOTLIGHT_SLUG = "halo-ring";

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function pieceNumber(n: number) {
  return `No. ${String(n).padStart(2, "0")}`;
}

export function formatPrice(n: number) {
  return `$${n.toLocaleString("en-US")}`;
}

// Three photographed pieces from other categories, in catalog order after this one.
export function relatedTo(product: Product, count = 3) {
  const others = PRODUCTS.filter((p) => p.category !== product.category && p.image);
  const start = others.findIndex((p) => p.number > product.number);
  const rotated = start === -1 ? others : [...others.slice(start), ...others.slice(0, start)];
  return rotated.slice(0, count);
}
