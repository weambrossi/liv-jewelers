import { generateImage } from "@/lib/admin/openrouter";
import { adminEnabled, asDataUrl, getEntry, mutate, newId, saveImage } from "@/lib/admin/store";
import { buildPrompt, IMAGE_MODELS, PLACEMENTS, type Placement, type Shot } from "@/lib/tryon";

type Params = { params: Promise<{ id: string }> };

type Body = {
  placement: Placement;
  models: string[];
  scene: string;
  skin: string;
  count: number; // per model
  notes?: string;
};

// Image models can take a minute, and several run at once.
export const maxDuration = 300;

export async function POST(request: Request, { params }: Params) {
  if (!adminEnabled()) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const body = (await request.json()) as Body;
  const entry = await getEntry(id);
  if (!entry) return Response.json({ error: "That draft no longer exists." }, { status: 404 });

  const models = body.models.filter((m) => IMAGE_MODELS.some((x) => x.id === m));
  if (!models.length) return Response.json({ error: "Pick at least one model." }, { status: 400 });
  if (!PLACEMENTS.some((p) => p.id === body.placement)) return Response.json({ error: "Pick a placement." }, { status: 400 });
  const count = Math.min(4, Math.max(1, Math.round(body.count || 1)));

  const prompt = buildPrompt({
    placement: body.placement,
    scene: body.scene,
    skin: body.skin,
    pieceType: entry.product.type || undefined,
    notes: body.notes,
  });
  const reference = await asDataUrl(entry.source);

  const jobs = models.flatMap((model) => Array.from({ length: count }, () => model));
  const results = await Promise.allSettled(
    jobs.map(async (model) => {
      const { image, cost } = await generateImage({ model, prompt, reference });
      const shotId = newId();
      const file = await saveImage(id, shotId, image.buffer, image.ext);
      const shot: Shot = {
        id: shotId,
        file,
        model,
        placement: body.placement,
        scene: body.scene,
        skin: body.skin,
        prompt,
        status: "review",
        cost,
        createdAt: new Date().toISOString(),
      };
      await mutate((c) => {
        const e = c.entries.find((x) => x.id === id);
        if (e) {
          e.shots.push(shot);
          e.updatedAt = shot.createdAt;
        }
      });
      return shot;
    }),
  );

  const errors = results.flatMap((r, i) =>
    r.status === "rejected" ? [`${jobs[i]}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`] : [],
  );
  return Response.json({ entry: await getEntry(id), errors });
}
