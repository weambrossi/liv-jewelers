"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  METALS,
  PRODUCTS,
  STONES,
  type Product,
} from "@/lib/products";
import { ProductCard } from "./ProductCard";
import { Reveal } from "./Reveal";

type GroupId = "category" | "metal" | "stone" | "price" | "availability";
type Option = { id: string; label: string; test: (p: Product) => boolean };
type Group = { id: GroupId; label: string; options: Option[] };

const forSale = (p: Product) => !p.upcoming;

const GROUPS: Group[] = [
  {
    id: "category",
    label: "Jewelry",
    options: CATEGORIES.map((c) => ({ id: c.id, label: c.label, test: (p) => p.category === c.id })),
  },
  {
    id: "metal",
    label: "Metal",
    options: METALS.map((m) => ({ id: m.id, label: m.label, test: (p) => p.metal === m.id })),
  },
  {
    id: "stone",
    label: "Stone",
    options: STONES.map((s) => ({ id: s.id, label: s.label, test: (p) => p.stones.includes(s.id) })),
  },
  {
    id: "price",
    label: "Price",
    options: [
      { id: "under-200", label: "Under $200", test: (p) => forSale(p) && p.price < 200 },
      { id: "200-300", label: "$200 – $300", test: (p) => forSale(p) && p.price >= 200 && p.price <= 300 },
      { id: "over-300", label: "Over $300", test: (p) => forSale(p) && p.price > 300 },
    ],
  },
  {
    id: "availability",
    label: "Availability",
    options: [
      { id: "in-stock", label: "In stock", test: (p) => forSale(p) && !p.soldOut },
      { id: "coming-soon", label: "Coming soon", test: (p) => !!p.upcoming },
    ],
  },
];

type Sort = "featured" | "price-asc" | "price-desc" | "newest";
const SORTS: { id: Sort; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

type Selected = Record<GroupId, string[]>;
const EMPTY: Selected = { category: [], metal: [], stone: [], price: [], availability: [] };

// Within a group, options are OR'd; across groups, AND'd.
function matches(p: Product, sel: Selected, skip?: GroupId) {
  return GROUPS.every((g) => {
    if (g.id === skip || sel[g.id].length === 0) return true;
    return g.options.some((o) => sel[g.id].includes(o.id) && o.test(p));
  });
}

function sortProducts(list: Product[], sort: Sort) {
  if (sort === "featured") return list;
  if (sort === "newest") return [...list].sort((a, b) => b.number - a.number);
  // Unpriced open slots always sit at the end.
  const dir = sort === "price-asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    if (a.upcoming !== b.upcoming) return a.upcoming ? 1 : -1;
    return (a.price - b.price) * dir;
  });
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className="fbar-chev"
      width="9"
      height="6"
      viewBox="0 0 9 6"
      aria-hidden="true"
      style={{ transform: open ? "rotate(180deg)" : undefined }}
    >
      <path d="M.5 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function ShopGrid() {
  const [sel, setSel] = useState<Selected>(EMPTY);
  const [sort, setSort] = useState<Sort>("featured");
  const [open, setOpen] = useState<GroupId | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  // Close the open panel on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = useMemo(
    () => sortProducts(PRODUCTS.filter((p) => matches(p, sel)), sort),
    [sel, sort],
  );

  const toggle = (g: GroupId, id: string) =>
    setSel((s) => ({ ...s, [g]: s[g].includes(id) ? s[g].filter((x) => x !== id) : [...s[g], id] }));

  const active = GROUPS.flatMap((g) =>
    g.options.filter((o) => sel[g.id].includes(o.id)).map((o) => ({ group: g.id, ...o })),
  );
  const openGroup = GROUPS.find((g) => g.id === open);

  return (
    <>
      <div className="fbar" ref={barRef}>
        <div className="fbar-row">
          <div className="fbar-groups" role="group" aria-label="Filter pieces">
            {GROUPS.map((g) => {
              const n = sel[g.id].length;
              return (
                <button
                  key={g.id}
                  type="button"
                  className="fbar-btn t-label"
                  aria-expanded={open === g.id}
                  aria-controls="fbar-panel"
                  data-active={n > 0 || undefined}
                  onClick={() => setOpen(open === g.id ? null : g.id)}
                >
                  {g.label}
                  {n > 0 && <span className="fbar-n">{n}</span>}
                  <Chevron open={open === g.id} />
                </button>
              );
            })}
          </div>
          <div className="fbar-right">
            <span className="t-ui muted" aria-live="polite">
              {items.length} {items.length === 1 ? "piece" : "pieces"}
            </span>
            <label className="fbar-sort t-label">
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <Chevron open={false} />
            </label>
          </div>
        </div>

        {openGroup && (
          <div className="fbar-panel" id="fbar-panel" role="group" aria-label={openGroup.label}>
            {/* Options no piece has yet (e.g. a metal not in the catalog) stay hidden. */}
            {openGroup.options.filter((o) => PRODUCTS.some(o.test)).map((o) => {
              // Count what this option would show alongside the other groups' choices.
              const count = PRODUCTS.filter((p) => o.test(p) && matches(p, sel, openGroup.id)).length;
              const on = sel[openGroup.id].includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  className="fbar-opt t-ui"
                  aria-pressed={on}
                  disabled={count === 0 && !on}
                  onClick={() => toggle(openGroup.id, o.id)}
                >
                  <span className="fbar-box" aria-hidden="true" />
                  {o.label}
                  <span className="muted">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {active.length > 0 && (
          <div className="fbar-chips">
            {active.map((a) => (
              <button
                key={`${a.group}-${a.id}`}
                type="button"
                className="fbar-chip t-ui"
                onClick={() => toggle(a.group, a.id)}
                aria-label={`Remove ${a.label}`}
              >
                {a.label}
                <span aria-hidden="true">×</span>
              </button>
            ))}
            <button type="button" className="t-label link" onClick={() => setSel(EMPTY)}>
              Clear all
            </button>
          </div>
        )}
      </div>

      {items.length > 0 ? (
        <div className="shop-grid">
          {items.map((p, i) => (
            <Reveal key={p.slug} delay={(i % 3) * 80}>
              <ProductCard product={p} shaped sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="fbar-empty">
          <p className="t-ui muted" style={{ margin: "0 0 16px" }}>
            No pieces match these filters.
          </p>
          <button type="button" className="t-label link" onClick={() => setSel(EMPTY)}>
            Clear all
          </button>
        </div>
      )}
    </>
  );
}
