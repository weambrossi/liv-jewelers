import { hasKey } from "@/lib/admin/openrouter";
import { adminEnabled, mutate, newId, readCatalog, saveImage } from "@/lib/admin/store";
import { BASE_PRODUCTS } from "@/lib/products";
import { emptyProduct, type Entry } from "@/lib/tryon";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 15 * 1024 * 1024;

// Everything the studio needs on load: entries, the catalog pieces to add shots to, key status.
export async function GET() {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const { entries } = await readCatalog();
  const pieces = BASE_PRODUCTS.filter((p) => !p.upcoming).map((p) => ({
    slug: p.slug,
    name: p.name,
    number: p.number,
    category: p.category,
    type: p.type,
    image: p.image,
  }));
  return Response.json({ entries, pieces, hasKey: hasKey() });
}

// Upload a photo of a piece and start a draft.
export async function POST(request: Request) {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const form = await request.formData();
  const file = form.get("file");
  const mode = form.get("mode") === "existing" ? "existing" : "new";
  const targetSlug = typeof form.get("targetSlug") === "string" ? (form.get("targetSlug") as string) : undefined;

  if (!(file instanceof File)) return Response.json({ error: "Choose a photo." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Use a JPG, PNG or WebP photo (iPhone HEIC photos: export as JPG)." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Photo is over 15 MB." }, { status: 400 });

  const target = mode === "existing" ? BASE_PRODUCTS.find((p) => p.slug === targetSlug) : undefined;
  if (mode === "existing" && !target) return Response.json({ error: "Pick the catalog piece." }, { status: 400 });

  const id = newId();
  const source = await saveImage(id, "source", Buffer.from(await file.arrayBuffer()), ext);
  const now = new Date().toISOString();
  const product = target
    ? {
        ...emptyProduct(),
        slug: target.slug,
        name: target.name,
        type: target.type,
        tone: target.tone,
        category: target.category,
        metal: target.metal,
        stones: target.stones,
        price: target.price,
        description: target.description,
        details: target.details,
      }
    : emptyProduct();

  const entry: Entry = {
    id,
    mode,
    targetSlug: target?.slug,
    status: "draft",
    source,
    product,
    shots: [],
    createdAt: now,
    updatedAt: now,
  };
  await mutate((c) => {
    c.entries.unshift(entry);
  });
  return Response.json({ entry });
}
