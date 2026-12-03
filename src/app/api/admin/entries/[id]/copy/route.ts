import { draftCopy } from "@/lib/admin/openrouter";
import { adminEnabled, asDataUrl, getEntry } from "@/lib/admin/store";

type Params = { params: Promise<{ id: string }> };

// Drafts name, type line, description and details from the uploaded photo. Nothing is saved:
// the studio fills the form and the admin edits before saving.
export async function POST(_request: Request, { params }: Params) {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) return Response.json({ error: "That draft no longer exists." }, { status: 404 });
  try {
    return Response.json({ draft: await draftCopy(await asDataUrl(entry.source)) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not draft copy." }, { status: 502 });
  }
}
