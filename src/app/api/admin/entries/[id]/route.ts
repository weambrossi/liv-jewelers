import { adminEnabled, mutate, removeEntryFiles, removeImage } from "@/lib/admin/store";
import { BASE_PRODUCTS } from "@/lib/products";
import { slugify, type DraftProduct, type Entry, type ShotStatus } from "@/lib/tryon";

type Params = { params: Promise<{ id: string }> };

type Patch = {
  product?: Partial<DraftProduct>;
  cover?: string | null;
  shots?: { id: string; status?: ShotStatus; remove?: boolean }[];
  status?: "draft" | "published";
};

class Problem extends Error {}

export async function PATCH(request: Request, { params }: Params) {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const patch = (await request.json()) as Patch;
  const removed: string[] = [];

  try {
    const entry = await mutate((c) => {
      const entry = c.entries.find((e) => e.id === id);
      if (!entry) throw new Problem("That draft no longer exists.");

      if (patch.product && entry.mode === "new") {
        entry.product = { ...entry.product, ...patch.product };
      }
      if (patch.cover !== undefined) entry.cover = patch.cover ?? undefined;
      for (const change of patch.shots ?? []) {
        const shot = entry.shots.find((s) => s.id === change.id);
        if (!shot) continue;
        if (change.remove) {
          entry.shots = entry.shots.filter((s) => s.id !== shot.id);
          if (entry.cover === shot.id) entry.cover = undefined;
          removed.push(shot.file);
        } else if (change.status) {
          shot.status = change.status;
        }
      }
      if (patch.status === "published") {
        checkPublishable(entry, c.entries);
        entry.publishedAt ??= new Date().toISOString();
      }
      if (patch.status) entry.status = patch.status;
      entry.updatedAt = new Date().toISOString();
      return entry;
    });
    await Promise.all(removed.map(removeImage));
    return Response.json({ entry });
  } catch (e) {
    if (e instanceof Problem) return Response.json({ error: e.message }, { status: 400 });
    throw e;
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const { id } = await params;
  await mutate((c) => {
    c.entries = c.entries.filter((e) => e.id !== id);
  });
  await removeEntryFiles(id);
  return Response.json({ ok: true });
}

function checkPublishable(entry: Entry, all: Entry[]) {
  const approved = entry.shots.filter((s) => s.status === "approved");
  if (entry.mode === "existing") {
    if (!approved.length) throw new Problem("Approve at least one image first.");
    return;
  }
  const p = entry.product;
  const missing = [
    !p.name.trim() && "name",
    !p.type.trim() && "type line",
    !p.description.trim() && "description",
    !(p.price > 0) && "price",
  ].filter(Boolean);
  if (missing.length) throw new Problem(`Fill in the ${missing.join(", ")} before publishing.`);

  const slug = slugify(p.slug || p.name);
  if (!slug) throw new Problem("The piece needs a URL slug.");
  const taken =
    BASE_PRODUCTS.some((b) => b.slug === slug) ||
    all.some((e) => e.id !== entry.id && e.mode === "new" && e.status === "published" && e.product.slug === slug);
  if (taken) throw new Problem(`Another piece already uses /pieces/${slug}. Change the slug.`);
  entry.product.slug = slug;

  if (entry.cover && !approved.some((s) => s.id === entry.cover)) {
    throw new Problem("The cover image has to be an approved image.");
  }
}
