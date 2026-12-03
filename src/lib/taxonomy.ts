// Categories, metals and stones. Kept apart from products.ts so the admin studio can use them
// without bundling data/catalog.json (which it rewrites while it runs).

export type Category = "rings" | "earrings" | "necklaces" | "bracelets";

export type Metal = "sterling-silver" | "gold-vermeil" | "solid-gold";
export type Stone = "set-stones" | "pearl" | "none";

export type OptionSet = {
  label: string; // "Size", "Length"
  values: string[];
};

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "rings", label: "Rings" },
  { id: "earrings", label: "Earrings" },
  { id: "necklaces", label: "Necklaces" },
  { id: "bracelets", label: "Bracelets" },
];

export const METALS: { id: Metal; label: string }[] = [
  { id: "sterling-silver", label: "Sterling silver" },
  { id: "gold-vermeil", label: "Gold vermeil" },
  { id: "solid-gold", label: "Solid gold" },
];

export const STONES: { id: Stone; label: string }[] = [
  { id: "set-stones", label: "Moissanite" },
  { id: "pearl", label: "Pearl" },
  { id: "none", label: "Plain metal" },
];
