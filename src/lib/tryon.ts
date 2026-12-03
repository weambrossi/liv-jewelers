// Shared by the admin studio (client) and its API routes (server): the image models, the
// placements and scenes, the prompt, and the shape of data/catalog.json. No Node APIs here.

import type { Category, Metal, OptionSet, Stone } from "./taxonomy";

export type ImageModel = {
  id: string; // OpenRouter model id
  label: string;
  note: string;
  // Gemini models answer with text and images; Flux and GPT Image are image-only.
  modalities: ("image" | "text")[];
};

export const IMAGE_MODELS: ImageModel[] = [
  {
    id: "google/gemini-nano-banana-2.1",
    label: "Nano Banana 2.1",
    note: "Fast, good at keeping the piece intact",
    modalities: ["image", "text"],
  },
  {
    id: "google/gemini-3-pro-image",
    label: "Nano Banana Pro",
    note: "Slower and pricier, best fine detail",
    modalities: ["image", "text"],
  },
  {
    id: "black-forest-labs/flux-3-image",
    label: "Flux 3",
    note: "Most photographic skin and light",
    modalities: ["image"],
  },
  {
    id: "black-forest-labs/flux.2-pro",
    label: "Flux 2 Pro",
    note: "Cheapest per image",
    modalities: ["image"],
  },
  {
    id: "openai/gpt-image-2",
    label: "GPT Image 2",
    note: "Strong scenes, may redraw small details",
    modalities: ["image"],
  },
];

export type Placement = "hand" | "ear" | "neck" | "wrist" | "studio";

export const PLACEMENTS: { id: Placement; label: string; prompt: string }[] = [
  {
    id: "hand",
    label: "Hand",
    prompt:
      "worn on the ring finger of a woman's hand. Close-up of the hand in a relaxed, graceful pose, fingers softly curved, natural short manicured nails. The ring wraps around the finger correctly, with the band passing behind it.",
  },
  {
    id: "ear",
    label: "Ear",
    prompt:
      "worn on a woman's earlobe. Close-up three-quarter profile of the ear and jawline, hair tucked behind the ear. The earring sits on the lobe at a natural angle.",
  },
  {
    id: "neck",
    label: "Neck",
    prompt:
      "worn around a woman's neck. Close-up of the neck, collarbones and upper chest with a simple open neckline. The chain drapes naturally with gravity and the pendant rests on the skin.",
  },
  {
    id: "wrist",
    label: "Wrist",
    prompt:
      "worn on a woman's wrist. Close-up of the wrist and hand resting gracefully, the bracelet sitting naturally around the wrist.",
  },
  {
    id: "studio",
    label: "Studio still",
    prompt:
      "as a clean product still life, centered on a seamless pure white background, no person, soft even light with a faint natural contact shadow.",
  },
];

export const PLACEMENT_FOR: Record<Category, Placement> = {
  rings: "hand",
  earrings: "ear",
  necklaces: "neck",
  bracelets: "wrist",
};

export const SCENES: { id: string; label: string; prompt: string }[] = [
  {
    id: "ivory",
    label: "Warm ivory",
    prompt: "Seamless warm ivory backdrop (#f4efdf), soft diffused studio light, gentle shadows.",
  },
  {
    id: "forest",
    label: "Forest green (brand)",
    prompt: "Deep forest green backdrop (#092c21), soft warm key light, elegant low-key mood.",
  },
  {
    id: "daylight",
    label: "Natural daylight",
    prompt: "Soft natural window daylight, neutral linen and skin tones, airy and relaxed.",
  },
  {
    id: "editorial",
    label: "Editorial",
    prompt: "High-fashion editorial lighting, a single directional light, rich deep shadows, dark neutral background.",
  },
];

export const SKIN_TONES: { id: string; label: string }[] = [
  { id: "any", label: "Any" },
  { id: "fair", label: "Fair" },
  { id: "light", label: "Light" },
  { id: "medium", label: "Medium" },
  { id: "olive", label: "Olive" },
  { id: "tan", label: "Tan" },
  { id: "deep", label: "Deep" },
];

const FIDELITY =
  "The jewelry piece in the reference photo must be reproduced exactly: same metal colour and finish, the same number, shape, cut, size and arrangement of stones, the same setting, prongs, links and proportions. Do not redesign, simplify, add or remove any stone or detail. Scale it realistically to the body. It is the only jewelry visible.";

const STYLE =
  "Photorealistic luxury jewelry campaign photograph, macro lens, shallow depth of field, the jewelry in crisp sharp focus, true-to-life skin texture. No text, no watermark, no logo. Vertical 4:5 portrait framing.";

export function buildPrompt(opts: {
  placement: Placement;
  scene: string;
  skin: string;
  pieceType?: string;
  notes?: string;
}) {
  const placement = PLACEMENTS.find((p) => p.id === opts.placement) ?? PLACEMENTS[0];
  const scene = SCENES.find((s) => s.id === opts.scene) ?? SCENES[0];
  const piece = opts.pieceType ? `the ${opts.pieceType} from the reference photo` : "the jewelry piece from the reference photo";
  const parts = [
    `Photograph ${piece} ${placement.prompt}`,
    FIDELITY,
    opts.placement === "studio" ? "" : scene.prompt,
    opts.placement !== "studio" && opts.skin !== "any" ? `The model has ${opts.skin} skin.` : "",
    STYLE,
    opts.notes?.trim() ? `Additional direction: ${opts.notes.trim()}` : "",
  ];
  return parts.filter(Boolean).join("\n\n");
}

// ---------- data/catalog.json ----------

export type ShotStatus = "review" | "approved" | "rejected";

export type Shot = {
  id: string;
  file: string; // public path, e.g. /images/generated/<entry>/<shot>.png
  model: string;
  placement: Placement;
  scene: string;
  skin: string;
  prompt: string;
  status: ShotStatus;
  cost?: number; // USD, as reported by OpenRouter
  createdAt: string;
};

// Product fields the admin edits. Mirrors Product minus what the store fills in.
export type DraftProduct = {
  slug: string;
  name: string;
  type: string;
  tone: "silver" | "gold";
  category: Category;
  metal: Metal;
  stones: Stone[];
  price: number;
  description: string;
  details: string[];
  options?: OptionSet;
};

export type Entry = {
  id: string;
  // "new" becomes a product of its own; "existing" adds on-body shots to a catalog piece.
  mode: "new" | "existing";
  targetSlug?: string;
  status: "draft" | "published";
  source: string; // the uploaded photo, public path
  cover?: string; // shot id shown as the product's main image (new pieces); defaults to the source photo
  product: DraftProduct;
  shots: Shot[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
};

export type Catalog = { entries: Entry[] };

export function emptyProduct(): DraftProduct {
  return {
    slug: "",
    name: "",
    type: "",
    tone: "silver",
    category: "rings",
    metal: "sterling-silver",
    stones: ["set-stones"],
    price: 0,
    description: "",
    details: [],
  };
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

export function modelLabel(id: string) {
  return IMAGE_MODELS.find((m) => m.id === id)?.label ?? id;
}
