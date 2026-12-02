# ivhu — skincare from the earth

Online store with a built-in admin panel. Next.js 16 (App Router), Tailwind CSS v4, Supabase.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

- Store: http://localhost:3000
- Admin: http://localhost:3000/admin

Until Supabase is connected, the store shows the built-in starter catalog and the admin panel shows setup steps.

## Connect Supabase (one-time)

1. Create a free project at https://supabase.com.
2. **SQL Editor → New query**: paste `supabase/schema.sql` and click **Run**. This creates the tables and the `media` image bucket.
3. **Project Settings → API**: copy the Project URL and the `service_role` key into `.env.local`:
   ```
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
4. Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (generate with `openssl rand -hex 32`).
5. Restart `npm run dev`, sign in at `/admin` and click **Import starter catalog** (or add products yourself).

When deploying (e.g. Vercel), add the same four variables to the host's environment settings.

## What the admin can do

| Page | What it does |
| --- | --- |
| Dashboard | Stock and catalog overview, items needing attention, one-click starter import |
| Products | Add / edit / delete products; edit prices inline; toggle live, in stock, best seller and new; bulk price changes by % with rounding |
| Product editor | Name, URL, category, size, price and sale price, descriptions, ingredients, photo upload, illustration colours, live preview |
| Categories | Add / rename / reorder / delete; cover photos for the homepage category cards |
| Homepage & settings | Hero text, rotating hero products and their photos (add, remove, reorder), free-delivery threshold |

Changes appear on the store immediately.

## How it fits together

| What | Where |
| --- | --- |
| Database schema | `supabase/schema.sql` |
| Data reads (cached for the store, fresh for the admin) | `src/lib/data.ts` |
| Admin actions (save, upload, reprice, …) | `src/app/admin/actions.ts` |
| Admin login / sessions | `src/lib/auth.ts`, `src/lib/session.ts`, `src/proxy.ts` |
| Admin pages / components | `src/app/admin`, `src/components/admin` |
| Store pages | `src/app/(store)` |
| Starter catalog | `src/lib/products.ts` |
| Colours & fonts | `src/app/globals.css` (`@theme`) |

**Security:** the database has Row Level Security turned on with no public access. Only the server reads and writes it, using the service role key, and only after the admin password check. Every admin action re-checks the session. Never put the service role key in client code or commit `.env.local`.

## Before launch

- Replace the placeholder reviews and brand claims on the homepage ("98% naturally derived", "dermatologist tested", etc.) with the client's real, verified information.
- Connect checkout (e.g. Stripe or Paystack). The Checkout button is a placeholder, so there are no orders to manage yet.
- Connect the newsletter form to an email provider.
- Use a strong `ADMIN_PASSWORD` in production.
