// OpenRouter calls for the admin studio. Server only: reads OPENROUTER_API_KEY from .env.local.

import { IMAGE_MODELS, type DraftProduct } from "../tryon";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
// Vision model that drafts names and descriptions from the photo. Override in .env.local.
const COPY_MODEL = process.env.OPENROUTER_COPY_MODEL || "google/gemini-3.5-flash";

export function hasKey() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

type ChatResponse = {
  choices?: {
    message?: {
      content?: string | null;
      images?: { image_url?: { url?: string } }[];
    };
  }[];
  usage?: { cost?: number };
  error?: { message?: string };
};

async function chat(body: Record<string, unknown>): Promise<ChatResponse> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set. Add it to .env.local and restart the dev server.");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, usage: { include: true } }),
  });
  const json = (await res.json().catch(() => ({}))) as ChatResponse;
  if (!res.ok || json.error) {
    throw new Error(json.error?.message || `OpenRouter answered ${res.status}`);
  }
  return json;
}

export async function generateImage(opts: { model: string; prompt: string; reference: string }) {
  const model = IMAGE_MODELS.find((m) => m.id === opts.model);
  if (!model) throw new Error(`Unknown model ${opts.model}`);

  const json = await chat({
    model: model.id,
    modalities: model.modalities,
    image_config: { aspect_ratio: "4:5" },
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: opts.prompt },
          { type: "image_url", image_url: { url: opts.reference } },
        ],
      },
    ],
  });

  const url = json.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!url) {
    const said = json.choices?.[0]?.message?.content;
    throw new Error(said ? `No image returned. The model said: ${said.slice(0, 300)}` : "No image returned.");
  }
  return { image: await toBuffer(url), cost: json.usage?.cost };
}

async function toBuffer(url: string) {
  const m = url.match(/^data:image\/(\w+);base64,(.+)$/);
  if (m) return { buffer: Buffer.from(m[2], "base64"), ext: m[1] === "jpeg" ? "jpg" : m[1] };
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download the generated image (${res.status})`);
  const type = res.headers.get("content-type") ?? "image/png";
  const ext = type.includes("jpeg") ? "jpg" : type.includes("webp") ? "webp" : "png";
  return { buffer: Buffer.from(await res.arrayBuffer()), ext };
}

export async function draftCopy(reference: string): Promise<Partial<DraftProduct> & { cost?: number }> {
  const json = await chat({
    model: COPY_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You write product copy for House of Livvy, a small fine-jewelry brand selling moissanite pieces in 925 sterling silver and gold vermeil. Tone: quiet, precise, elegant, no hype, no emoji. Describe only what is visible; never invent carat weights or certifications.",
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Look at this jewelry photo and answer with JSON only, using these keys:
{
  "name": "short product name, 2-4 words, e.g. Oval Halo Ring",
  "type": "one line describing the piece, e.g. moissanite halo ring",
  "category": "rings" | "earrings" | "necklaces" | "bracelets",
  "tone": "silver" | "gold",
  "stones": array of "set-stones" | "pearl" | "none",
  "description": "one or two sentences",
  "details": ["3 to 5 short facts visible in the photo: stone shape, setting, metal colour, chain style"]
}`,
          },
          { type: "image_url", image_url: { url: reference } },
        ],
      },
    ],
  });

  const text = json.choices?.[0]?.message?.content ?? "";
  const body = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new Error("The copy model did not answer with JSON. Try again.");
  }

  const out: Partial<DraftProduct> & { cost?: number } = { cost: json.usage?.cost };
  if (typeof parsed.name === "string") out.name = parsed.name;
  if (typeof parsed.type === "string") out.type = parsed.type;
  if (typeof parsed.description === "string") out.description = parsed.description;
  if (["rings", "earrings", "necklaces", "bracelets"].includes(parsed.category as string))
    out.category = parsed.category as DraftProduct["category"];
  if (parsed.tone === "silver" || parsed.tone === "gold") out.tone = parsed.tone;
  if (Array.isArray(parsed.details)) out.details = parsed.details.filter((d): d is string => typeof d === "string");
  if (Array.isArray(parsed.stones)) {
    const stones = parsed.stones.filter((s): s is DraftProduct["stones"][number] =>
      ["set-stones", "pearl", "none"].includes(s as string),
    );
    if (stones.length) out.stones = stones;
  }
  return out;
}
