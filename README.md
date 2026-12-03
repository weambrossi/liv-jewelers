# Liv

Storefront for a 12-piece jewelry collection. Next.js 16, no other dependencies.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Where things live

| What | File |
|---|---|
| The 12 pieces (names, prices, materials, sizes, descriptions) | `src/lib/products.ts` |
| Which piece is spotlighted, which 4 show on the homepage | `SPOTLIGHT_SLUG`, `HOME_SELECTION` in `src/lib/products.ts` |
| Colors, type sizes, spacing | `:root` and type classes at the top of `src/app/globals.css` |
| Fonts | `src/app/layout.tsx` (Cormorant Garamond + Hanken Grotesk) |
| Image slots | `src/components/Placeholder.tsx`, labelled with the shot that belongs there |

## Placeholders still in the site

- **Photos:** pieces 01–08 have retouched still lifes (`public/images/pieces/`, made with `scripts/photos/`). Other shots (on body, detail, hero, atelier) and pieces 09–12 are labelled placeholder boxes.
- **Names:** every piece shows `[Name]`. Details in [brackets] (metal, stone, size) are also placeholders.
- **Copy in [brackets]:** brand story on Home and Atelier, founder name, contact email and Instagram.
- **Policies:** free shipping, 30-day returns and ship times (Home trust strip, product page, Care page).
- **Catalog:** prices and measurements. Pieces 09–12 show "Coming soon".
- **Checkout:** `/checkout` is a stub that shows the order flow. Connect Shopify (or Stripe) and point the bag's Checkout button at it.
- **Forms:** newsletter, contact and "Notify me" show a confirmation but don't send anything yet.

## Admin studio (`/admin`)

Upload a photo of a piece, generate on-body images (hand, ear, neck, wrist or a studio still) through OpenRouter, approve them, and publish as a new product or as extra shots for an existing one.

1. Put your key in `.env.local`: `OPENROUTER_API_KEY=sk-or-...` (optional: `OPENROUTER_COPY_MODEL` for the "Draft with AI" copy).
2. `npm run dev` and open http://localhost:3000/admin. The studio only exists in dev.
3. Published work is saved to `data/catalog.json` and `public/images/generated/`. Commit both and deploy to put it live.

Models, placements, scenes and the prompt live in `src/lib/tryon.ts`.

## Docs

- `docs/design-brief.md`: research, structure, chosen direction
- `docs/visual-identity.md`: colors, type, photo rules, layout specs
- `docs/references/`: Sophie Buhai and AGMES breakdowns
