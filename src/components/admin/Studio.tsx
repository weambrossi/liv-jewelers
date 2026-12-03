"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, METALS, STONES, type Category } from "@/lib/taxonomy";
import {
  IMAGE_MODELS,
  modelLabel,
  PLACEMENT_FOR,
  PLACEMENTS,
  SCENES,
  SKIN_TONES,
  slugify,
  type DraftProduct,
  type Entry,
  type Placement,
  type Shot,
  type ShotStatus,
} from "@/lib/tryon";

type Piece = { slug: string; name: string; number: number; category: Category; type: string; image?: string };
type Data = { entries: Entry[]; pieces: Piece[]; hasKey: boolean };

const usd = (n: number) => `$${n.toFixed(n < 1 ? 3 : 2)}`;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

export function Studio() {
  const [data, setData] = useState<Data | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api<Data>("/api/admin/entries");
      setData(d);
      setSelected((s) => s ?? d.entries[0]?.id ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (entry: Entry) =>
    setData((d) => d && { ...d, entries: d.entries.map((e) => (e.id === entry.id ? entry : e)) });

  const entry = data?.entries.find((e) => e.id === selected) ?? null;

  return (
    <div className="adm">
      <header className="adm-top">
        <div>
          <p className="t-label muted">House of Livvy</p>
          <h1 className="adm-h1">Studio</h1>
        </div>
        <p className="adm-small muted">
          Upload a piece, try it on, approve the images, publish. Runs on <code>npm run dev</code> only.
        </p>
      </header>

      {data && !data.hasKey && (
        <div className="adm-alert">
          Add <code>OPENROUTER_API_KEY=…</code> to <code>.env.local</code> in the project folder, then restart{" "}
          <code>npm run dev</code>. Uploading and editing work without it; generating does not.
        </div>
      )}
      {error && (
        <div className="adm-alert" role="alert">
          {error}{" "}
          <button className="adm-link" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="adm-layout">
        <aside className="adm-side">
          <Upload
            pieces={data?.pieces ?? []}
            onCreated={(e) => {
              setData((d) => d && { ...d, entries: [e, ...d.entries] });
              setSelected(e.id);
            }}
            onError={setError}
          />
          <ul className="adm-list">
            {data?.entries.map((e) => (
              <li key={e.id}>
                <button className={`adm-item${e.id === selected ? " is-on" : ""}`} onClick={() => setSelected(e.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.source} alt="" />
                  <span>
                    <strong>{entryTitle(e, data.pieces)}</strong>
                    <span className="adm-small muted">
                      {e.mode === "existing" ? "On-body shots" : "New piece"} · {e.shots.length} image
                      {e.shots.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className={`adm-badge is-${e.status}`}>{e.status}</span>
                </button>
              </li>
            ))}
            {data && !data.entries.length && <li className="adm-small muted">No drafts yet. Upload a photo above.</li>}
          </ul>
        </aside>

        <section className="adm-main">
          {entry && data ? (
            <Editor
              key={entry.id}
              entry={entry}
              pieces={data.pieces}
              hasKey={data.hasKey}
              onChange={replace}
              onDeleted={() => {
                setData((d) => d && { ...d, entries: d.entries.filter((e) => e.id !== entry.id) });
                setSelected(null);
              }}
              onError={setError}
            />
          ) : (
            <div className="adm-empty muted">{data ? "Upload a photo of a piece to start." : "Loading…"}</div>
          )}
        </section>
      </div>
    </div>
  );
}

function entryTitle(e: Entry, pieces: Piece[]) {
  if (e.mode === "existing") return pieces.find((p) => p.slug === e.targetSlug)?.name ?? e.targetSlug ?? "Piece";
  return e.product.name || "Untitled piece";
}

// ---------- Upload ----------

function Upload({
  pieces,
  onCreated,
  onError,
}: {
  pieces: Piece[];
  onCreated: (e: Entry) => void;
  onError: (m: string) => void;
}) {
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = async (file: File) => {
    if (mode === "existing" && !target) return onError("Pick which catalog piece the photo shows.");
    setBusy(true);
    const form = new FormData();
    form.set("file", file);
    form.set("mode", mode);
    if (mode === "existing") form.set("targetSlug", target);
    try {
      const { entry } = await api<{ entry: Entry }>("/api/admin/entries", { method: "POST", body: form });
      onCreated(entry);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="adm-upload">
      <div className="adm-seg" role="tablist">
        <button role="tab" aria-selected={mode === "new"} onClick={() => setMode("new")}>
          New piece
        </button>
        <button role="tab" aria-selected={mode === "existing"} onClick={() => setMode("existing")}>
          Existing piece
        </button>
      </div>
      {mode === "existing" && (
        <select className="input adm-input" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">Choose the piece…</option>
          {pieces.map((p) => (
            <option key={p.slug} value={p.slug}>
              {String(p.number).padStart(2, "0")} · {p.name}
            </option>
          ))}
        </select>
      )}
      <label
        className={`adm-drop${over ? " is-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f) send(f);
        }}
      >
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => e.target.files?.[0] && send(e.target.files[0])}
        />
        <strong>{busy ? "Uploading…" : "Drop a photo of the piece"}</strong>
        <span className="adm-small muted">or click to choose · JPG, PNG, WebP · piece alone, well lit, in focus</span>
      </label>
    </div>
  );
}

// ---------- Editor ----------

function Editor({
  entry,
  pieces,
  hasKey,
  onChange,
  onDeleted,
  onError,
}: {
  entry: Entry;
  pieces: Piece[];
  hasKey: boolean;
  onChange: (e: Entry) => void;
  onDeleted: () => void;
  onError: (m: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ShotStatus>("all");
  const [compare, setCompare] = useState<Shot | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [form, setForm] = useState<DraftProduct>(entry.product);
  const [dirty, setDirty] = useState(false);

  const category = entry.product.category;
  const [placement, setPlacement] = useState<Placement>(PLACEMENT_FOR[category]);
  const [models, setModels] = useState<string[]>([IMAGE_MODELS[0].id]);
  const [scene, setScene] = useState(SCENES[0].id);
  const [skin, setSkin] = useState("any");
  const [count, setCount] = useState(2);
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(0);

  const patch = async (body: Record<string, unknown>) => {
    const { entry: next } = await api<{ entry: Entry }>(`/api/admin/entries/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    onChange(next);
    return next;
  };

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const set = <K extends keyof DraftProduct>(k: K, v: DraftProduct[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };

  const save = () =>
    run("save", async () => {
      await patch({ product: { ...form, slug: slugify(form.slug || form.name) } });
      setDirty(false);
    });

  const generate = () =>
    run("generate", async () => {
      setPending(models.length * count);
      try {
        const { entry: next, errors } = await api<{ entry: Entry; errors: string[] }>(
          `/api/admin/entries/${entry.id}/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ placement, models, scene, skin, count, notes }),
          },
        );
        onChange(next);
        setFilter("all");
        if (errors.length) onError(`Some images failed. ${errors.join(" · ")}`);
      } finally {
        setPending(0);
      }
    });

  const draft = () =>
    run("copy", async () => {
      const { draft } = await api<{ draft: Partial<DraftProduct> & { cost?: number } }>(
        `/api/admin/entries/${entry.id}/copy`,
        { method: "POST" },
      );
      const { cost, ...fields } = draft;
      setForm((f) => ({ ...f, ...fields, slug: f.slug || slugify(fields.name ?? "") }));
      setDirty(true);
      if (fields.category) setPlacement(PLACEMENT_FOR[fields.category]);
      setNotice(`Drafted from the photo${cost ? ` (${usd(cost)})` : ""}. Check it, then save.`);
    });

  const shot = (s: Shot, change: { status?: ShotStatus; remove?: boolean }) =>
    run(`shot-${s.id}`, () => patch({ shots: [{ id: s.id, ...change }] }));

  const publish = (status: "draft" | "published") =>
    run("publish", async () => {
      if (dirty && entry.mode === "new") {
        await patch({ product: { ...form, slug: slugify(form.slug || form.name) } });
        setDirty(false);
      }
      await patch({ status });
      setNotice(
        status === "published"
          ? "Published. It shows on the site now in dev. Commit data/catalog.json and public/images/generated to put it live."
          : "Back to draft. It no longer shows on the site.",
      );
    });

  const remove = () =>
    run("delete", async () => {
      if (!confirm("Delete this draft and all its images? This can't be undone.")) return;
      await api(`/api/admin/entries/${entry.id}`, { method: "DELETE" });
      onDeleted();
    });

  const shots = useMemo(
    () => [...entry.shots].reverse().filter((s) => filter === "all" || s.status === filter),
    [entry.shots, filter],
  );
  const spent = entry.shots.reduce((n, s) => n + (s.cost ?? 0), 0);
  const approved = entry.shots.filter((s) => s.status === "approved");
  const counts = {
    review: entry.shots.filter((s) => s.status === "review").length,
    approved: approved.length,
    rejected: entry.shots.filter((s) => s.status === "rejected").length,
  };
  const target = pieces.find((p) => p.slug === entry.targetSlug);
  const siteSlug = entry.mode === "existing" ? entry.targetSlug : entry.product.slug;

  return (
    <div className="adm-editor">
      <div className="adm-head">
        <div>
          <p className="t-label muted">
            {entry.mode === "existing" ? `On-body shots for No. ${String(target?.number ?? 0).padStart(2, "0")}` : "New piece"}
          </p>
          <h2 className="adm-h2">{entryTitle(entry, pieces)}</h2>
          <p className="adm-small muted">
            {entry.shots.length} generated · {counts.approved} approved · spent {usd(spent)}
          </p>
        </div>
        <div className="adm-actions">
          {entry.status === "published" && siteSlug && (
            <a className="adm-btn" href={`/pieces/${siteSlug}`} target="_blank" rel="noreferrer">
              View on site
            </a>
          )}
          <button className="adm-btn is-danger" onClick={remove} disabled={!!busy}>
            Delete
          </button>
        </div>
      </div>

      {notice && <div className="adm-note">{notice}</div>}

      {/* Generate */}
      <div className="adm-panel adm-gen">
        <figure className="adm-source">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={entry.source} alt="Uploaded photo of the piece" />
          <figcaption className="adm-small muted">Reference photo</figcaption>
        </figure>

        <div className="adm-gen-controls">
          <Group label="Placement">
            <div className="adm-chips">
              {PLACEMENTS.map((p) => (
                <button key={p.id} className={`adm-chip${placement === p.id ? " is-on" : ""}`} onClick={() => setPlacement(p.id)}>
                  {p.label}
                  {PLACEMENT_FOR[category] === p.id && <span className="adm-dot" title="Suggested for this category" />}
                </button>
              ))}
            </div>
          </Group>

          <Group label="Models (pick several to compare)">
            <div className="adm-models">
              {IMAGE_MODELS.map((m) => (
                <label key={m.id} className={`adm-model${models.includes(m.id) ? " is-on" : ""}`}>
                  <input
                    type="checkbox"
                    checked={models.includes(m.id)}
                    onChange={(e) =>
                      setModels((ms) => (e.target.checked ? [...ms, m.id] : ms.filter((x) => x !== m.id)))
                    }
                  />
                  <span>
                    <strong>{m.label}</strong>
                    <span className="adm-small muted">{m.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </Group>

          <div className="adm-row3">
            <Group label="Scene">
              <select className="input adm-input" value={scene} onChange={(e) => setScene(e.target.value)} disabled={placement === "studio"}>
                {SCENES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Group>
            <Group label="Skin tone">
              <select className="input adm-input" value={skin} onChange={(e) => setSkin(e.target.value)} disabled={placement === "studio"}>
                {SKIN_TONES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Group>
            <Group label="Per model">
              <select className="input adm-input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} image{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </Group>
          </div>

          <Group label="Extra direction (optional)">
            <input
              className="input adm-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. hand resting on cream silk, warm sunset light"
            />
          </Group>

          <button
            className="btn btn-primary"
            onClick={generate}
            disabled={!hasKey || !models.length || busy === "generate"}
          >
            {busy === "generate"
              ? `Generating ${pending} image${pending === 1 ? "" : "s"}… (up to a minute)`
              : `Generate ${models.length * count} image${models.length * count === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="adm-panel">
        <div className="adm-panel-head">
          <h3 className="t-label">Images</h3>
          <div className="adm-seg is-small">
            {(["all", "review", "approved", "rejected"] as const).map((f) => (
              <button key={f} aria-selected={filter === f} onClick={() => setFilter(f)}>
                {f === "all" ? `All ${entry.shots.length}` : `${f} ${counts[f]}`}
              </button>
            ))}
          </div>
        </div>
        <p className="adm-small muted adm-hint">
          Models can change stone counts, prongs and links. Open each image next to the reference before approving.
        </p>
        <div className="adm-grid">
          {Array.from({ length: pending }, (_, i) => (
            <div key={`p${i}`} className="adm-shot is-pending">
              <div className="adm-shot-img" />
            </div>
          ))}
          {shots.map((s) => (
            <div key={s.id} className={`adm-shot is-${s.status}`}>
              <button className="adm-shot-img" onClick={() => setCompare(s)} title="Compare with the reference">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.file} alt={`${s.placement} shot by ${modelLabel(s.model)}`} loading="lazy" />
                {entry.cover === s.id && <span className="adm-cover">Cover</span>}
              </button>
              <div className="adm-shot-meta adm-small">
                <span>{modelLabel(s.model)}</span>
                <span className="muted">
                  {PLACEMENTS.find((p) => p.id === s.placement)?.label}
                  {s.cost ? ` · ${usd(s.cost)}` : ""}
                </span>
              </div>
              <div className="adm-shot-actions">
                <button
                  className={s.status === "approved" ? "is-on" : ""}
                  onClick={() => shot(s, { status: s.status === "approved" ? "review" : "approved" })}
                  disabled={busy === `shot-${s.id}`}
                >
                  {s.status === "approved" ? "Approved" : "Approve"}
                </button>
                <button
                  className={s.status === "rejected" ? "is-on" : ""}
                  onClick={() => shot(s, { status: s.status === "rejected" ? "review" : "rejected" })}
                  disabled={busy === `shot-${s.id}`}
                >
                  {s.status === "rejected" ? "Rejected" : "Reject"}
                </button>
                {entry.mode === "new" && s.status === "approved" && (
                  <button
                    className={entry.cover === s.id ? "is-on" : ""}
                    onClick={() => run("cover", () => patch({ cover: entry.cover === s.id ? null : s.id }))}
                  >
                    {entry.cover === s.id ? "Cover ✓" : "Make cover"}
                  </button>
                )}
                <a href={s.file} download>
                  Save
                </a>
                <button onClick={() => shot(s, { remove: true })} aria-label="Delete image">
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
        {!entry.shots.length && !pending && (
          <p className="adm-small muted">No images yet. Pick a placement and model above.</p>
        )}
      </div>

      {/* Product details */}
      {entry.mode === "new" && (
        <div className="adm-panel">
          <div className="adm-panel-head">
            <h3 className="t-label">Product details</h3>
            <button className="adm-btn" onClick={draft} disabled={!hasKey || busy === "copy"}>
              {busy === "copy" ? "Reading the photo…" : "Draft with AI"}
            </button>
          </div>
          <div className="adm-form">
            <Field label="Name">
              <input className="input adm-input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Oval Halo Ring" />
            </Field>
            <Field label={`URL · /pieces/${slugify(form.slug || form.name) || "…"}`}>
              <input
                className="input adm-input"
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                placeholder={slugify(form.name) || "oval-halo-ring"}
              />
            </Field>
            <Field label="Type line" wide>
              <input className="input adm-input" value={form.type} onChange={(e) => set("type", e.target.value)} placeholder="2ct moissanite halo ring" />
            </Field>
            <Field label="Category">
              <select
                className="input adm-input"
                value={form.category}
                onChange={(e) => {
                  const c = e.target.value as Category;
                  set("category", c);
                  setPlacement(PLACEMENT_FOR[c]);
                }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Price (USD)">
              <input
                className="input adm-input"
                type="number"
                min={0}
                value={form.price || ""}
                onChange={(e) => set("price", Math.round(Number(e.target.value)))}
              />
            </Field>
            <Field label="Metal">
              <select className="input adm-input" value={form.metal} onChange={(e) => set("metal", e.target.value as DraftProduct["metal"])}>
                {METALS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tone">
              <select className="input adm-input" value={form.tone} onChange={(e) => set("tone", e.target.value as DraftProduct["tone"])}>
                <option value="silver">Silver</option>
                <option value="gold">Gold</option>
              </select>
            </Field>
            <Field label="Stones" wide>
              <div className="adm-chips">
                {STONES.map((s) => (
                  <label key={s.id} className={`adm-chip${form.stones.includes(s.id) ? " is-on" : ""}`}>
                    <input
                      type="checkbox"
                      hidden
                      checked={form.stones.includes(s.id)}
                      onChange={(e) =>
                        set("stones", e.target.checked ? [...form.stones, s.id] : form.stones.filter((x) => x !== s.id))
                      }
                    />
                    {s.label}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Description" wide>
              <textarea className="input adm-input" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Field label="Details (one per line)" wide>
              <textarea
                className="input adm-input"
                rows={4}
                value={form.details.join("\n")}
                onChange={(e) => set("details", e.target.value.split("\n"))}
              />
            </Field>
            <Field label="Option name (e.g. Size, Length)">
              <input
                className="input adm-input"
                value={form.options?.label ?? ""}
                onChange={(e) =>
                  set("options", e.target.value ? { label: e.target.value, values: form.options?.values ?? [] } : undefined)
                }
              />
            </Field>
            <Field label="Option values (comma separated)">
              <input
                className="input adm-input"
                value={form.options?.values.join(", ") ?? ""}
                disabled={!form.options}
                onChange={(e) =>
                  form.options &&
                  set("options", { ...form.options, values: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) })
                }
                placeholder="5, 6, 7, 8"
              />
            </Field>
          </div>
          <button className="adm-btn" onClick={save} disabled={!dirty || busy === "save"}>
            {busy === "save" ? "Saving…" : dirty ? "Save details" : "Saved"}
          </button>
        </div>
      )}

      {/* Publish */}
      <div className="adm-panel adm-publish">
        <ul className="adm-checks adm-small">
          <Check ok={approved.length > 0}>
            At least one approved image ({approved.length}){entry.mode === "new" ? " (optional: the uploaded photo can stand alone)" : ""}
          </Check>
          {entry.mode === "new" && (
            <>
              <Check ok={!!form.name.trim() && !!form.type.trim() && !!form.description.trim()}>Name, type line and description</Check>
              <Check ok={form.price > 0}>Price</Check>
              <Check ok={!!entry.cover}>
                Cover image {entry.cover ? "" : "(optional: without one, the uploaded photo is used)"}
              </Check>
            </>
          )}
        </ul>
        {entry.status === "draft" ? (
          <>
            <label className="adm-confirm adm-small">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I compared every
              approved image with the real piece: same stones, setting, metal and proportions.
            </label>
            <button className="btn btn-primary" onClick={() => publish("published")} disabled={!confirmed || busy === "publish"}>
              {busy === "publish" ? "Publishing…" : entry.mode === "new" ? "Publish as a new product" : "Add images to the product page"}
            </button>
          </>
        ) : (
          <button className="adm-btn" onClick={() => publish("draft")} disabled={busy === "publish"}>
            Unpublish
          </button>
        )}
      </div>

      {compare && (
        <div className="adm-modal" role="dialog" aria-modal="true" onClick={() => setCompare(null)}>
          <div className="adm-compare" onClick={(e) => e.stopPropagation()}>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={entry.source} alt="Reference" />
              <figcaption className="adm-small muted">Reference</figcaption>
            </figure>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={compare.file} alt="Generated" />
              <figcaption className="adm-small muted">
                {modelLabel(compare.model)} · {compare.placement}
              </figcaption>
            </figure>
            <div className="adm-compare-bar">
              <button
                className="adm-btn"
                onClick={() => shot(compare, { status: "approved" }).then(() => setCompare(null))}
              >
                Approve
              </button>
              <button className="adm-btn" onClick={() => shot(compare, { status: "rejected" }).then(() => setCompare(null))}>
                Reject
              </button>
              <details className="adm-small">
                <summary>Prompt</summary>
                <pre>{compare.prompt}</pre>
              </details>
              <button className="adm-btn" onClick={() => setCompare(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="adm-group">
      <span className="t-label muted">{label}</span>
      {children}
    </div>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`adm-field${wide ? " is-wide" : ""}`}>
      <span className="t-label muted">{label}</span>
      {children}
    </label>
  );
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <li className={ok ? "is-ok" : ""}>{children}</li>;
}
