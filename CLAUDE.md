# CLAUDE.md — orientation for a future Claude Code session

This file exists to get an AI agent picking this project back up cold to a working
mental model in under a minute. If you're that agent: read this before touching code.

## What this project is

**E-Commerce Order Automation Hub** — a portfolio-demo Next.js app that simulates a
unified order + inventory pipeline for a merchant selling across Shopify, Lazada,
TikTok Shop, and Facebook Shop. There are no real platform integrations (see
"Mock vs. real" below) — the point being demonstrated is the normalization /
inventory / analytics architecture, not live API wiring.

Repo: `C:\Users\gadia\Documents\Claude\ecommerce-hub\`
Pushed to: `https://github.com/victor-7-ops/ecommerce-hub` (branch `master`)

## Stack

- Next.js 14, App Router, TypeScript, strict mode
- Tailwind CSS
- Recharts (analytics charts)
- Supabase (`@supabase/supabase-js`) as the intended production database — **optional**,
  see mock-mode section
- Resend for transactional email — optional, no-ops to console log without an API key
- Lucide icons

## Folder structure

```
app/
  api/
    webhooks/[platform]/         POST — receives + normalizes one platform's order payload
    simulator/generate-order/    POST — generates a fake payload, POSTs it to the webhook above
    orders/                      GET (list, filter, paginate), [id]/ GET, [id]/status PATCH,
                                  [id]/packing-slip GET (HTML)
    products/                    GET (list), [id]/adjust-stock POST, low-stock GET
    analytics/summary/           GET — aggregated dashboard metrics
  dashboard/                     Orders table+filters, order detail, inventory, analytics,
                                  simulator — all client components that `fetch()` the API
                                  routes above (no direct Supabase calls from the browser)
  page.tsx                       Static landing page
lib/
  platformSimulator.ts           generateFakeOrder() — realistic per-platform fake payloads
                                  (Shopify/Lazada/TikTok/Facebook each have distinct field
                                  names/nesting on purpose). Also exports DEMO_PRODUCTS, the
                                  18-SKU phone-accessories catalog used everywhere.
  normalizeOrder.ts               normalizeOrder() — maps each platform's raw payload shape
                                  into one canonical NormalizedOrder (lib/types.ts). This is
                                  the architectural core of the app.
  orderService.ts                 processIncomingOrder() — shared intake pipeline used by
                                  BOTH the real webhook route and the simulator: create order
                                  + items, deduct inventory, flag oversells, send/mock a
                                  confirmation email. One code path for "real" and "demo".
  supabaseClient.ts                getServiceClient() — see "Mock vs. real" below. Every API
                                  route calls this and only this to get a DB handle.
  mockDb.ts                        The in-memory mock database. See below — do not delete or
                                  bypass this without reading its file header first.
  mailer.ts                        Resend wrapper; no-ops to console.log without RESEND_API_KEY.
  types.ts                         Domain types: Platform, Product, Order, OrderItem,
                                  NormalizedOrder, PlatformName, OrderStatus.
  utils.ts                         formatCurrency/formatDate, status/platform color+label maps.
components/
  Sidebar.tsx, PlatformBadge.tsx, StatusBadge.tsx, ui/{Card,Button,Badge}.tsx
supabase/
  schema.sql                       Full Postgres schema + seed platform rows. Run this in a
                                  real Supabase project's SQL editor when you provision one.
scripts/
  seed.ts                          Seeds a REAL Supabase project with 18 products + 65
                                  historical orders. Requires real env vars — see below, this
                                  is unrelated to mock-mode seeding, which is automatic.
```

## Mock-mode vs. real Supabase — READ THIS BEFORE "FIXING" `supabaseClient.ts`

This is the single most important architectural fact about this codebase, and the
most likely thing a future agent could accidentally break.

**`lib/supabaseClient.ts` → `getServiceClient()`** returns one of two things:

- If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are both set →
  a real `@supabase/supabase-js` client, using `SUPABASE_SERVICE_ROLE_KEY` if present.
- If either is missing → `lib/mockDb.ts`'s in-memory mock client.

**Every API route calls only `getServiceClient()`** and chains `.from(table).select(...)`
etc. exactly like real supabase-js. `lib/mockDb.ts` implements a small hand-rolled
query builder (`.select/.eq/.neq/.ilike/.order/.range/.insert/.update/.single/
.maybeSingle`, plus `{count:"exact"}`/`{head:true}`) — just the subset this codebase
actually uses — backed by plain in-memory arrays for `platforms`, `products`, `orders`,
`order_items`, `inventory_log`, `notification_log`. On first import it seeds 4 platforms,
18 demo products, and 65 fake historical orders (mirroring `scripts/seed.ts`'s logic),
so the dashboard is populated immediately with zero configuration.

**Why this exists:** originally, `getServiceClient()` always built a real Supabase client
pointed at a placeholder URL when unconfigured — which meant every API route, including
the simulator (the demo centerpiece), failed at runtime with no `.env.local` present, despite
comments/README claiming the app was fully mock-mode-capable. This was fixed by adding the
mock DB and branching on `isSupabaseConfigured`. **Do not "fix" this by making
`getServiceClient()` always require real credentials** — that regresses the app back to
non-functional-out-of-the-box. Real credentials, when present, always take priority and
the mock path is never touched.

**Mock DB state lives on `globalThis`**, not as plain module-level variables. This matters:
Next.js dev server disposes and re-evaluates inactive route module instances ("on-demand
entries") every ~25s of inactivity on a given route, which would otherwise silently wipe the
in-memory arrays between requests. `globalThis` survives that. If you ever see simulated
orders "disappearing" after being idle on a page, that's the symptom of this exact class of
bug re-appearing — check `lib/mockDb.ts`'s `globalForMockDb` pattern is intact.

**Mock DB state does NOT survive a `next dev` process restart** or a fresh `next build && next
start`. That's expected/fine for a portfolio demo.

## How to run

```bash
npm install
npm run dev      # http://localhost:3000 — works immediately, no .env.local needed
```

`npm run build` also succeeds cold. Both were verified against a from-scratch checkout with
no environment configuration during the last polish pass (see git log).

To exercise the demo: open `/dashboard/simulator`, click any "Simulate X Order" button or
"Simulate Bulk 10x". You'll see the order appear immediately in `/dashboard` (sorted newest
first), inventory deducted (visible in `/dashboard/inventory`), and analytics updated
(`/dashboard/analytics`). Order detail (`/dashboard/[id]`) supports status updates, tracking
number/courier entry, and a print-ready packing slip (`/api/orders/[id]/packing-slip`,
opened in a new tab).

## How to test against a REAL Supabase project (optional, not required for the demo)

1. Create a project at supabase.com, run `supabase/schema.sql` in its SQL editor.
2. `cp .env.example .env.local`, fill in the 3 Supabase vars from Project Settings → API.
3. `npx tsx scripts/seed.ts` — seeds products + 65 historical orders into the real DB.
4. `npm run dev` — `isSupabaseConfigured` flips true, every route now uses the real client
   instead of the mock. No code changes needed for this switch.

## Known not-yet-done (portfolio-readiness gaps)

See `PLAN.md` at the project root for the full checklist. Summary: no real Supabase project
is provisioned yet, nothing is deployed (Vercel target), no screenshots or demo video have
been captured, and the README's "Case study" section is a template, not filled in.

## Gotchas for future changes

- Do not add any code path in `app/` or `components/` that imports `@supabase/supabase-js`
  directly — always go through `getServiceClient()` so the mock path keeps working.
- `lib/mockDb.ts`'s query builder only supports the exact method chains currently used by
  the API routes. If you add a new Supabase call (e.g. `.gt()`, `.in()`, `.contains()`), add
  the corresponding method to `MockQueryBuilder` in the same change, or that route will throw
  in mock mode.
- `lib/normalizeOrder.ts` and `lib/platformSimulator.ts` are the two files to touch when
  adding a 5th platform: add a case to `generateFakeOrder()`'s switch, a case to
  `normalizeOrder()`'s switch, and the platform name to `lib/types.ts`'s `PlatformName` union
  and to `supabase/schema.sql`'s seed rows (and `lib/mockDb.ts`'s `PLATFORM_SEED`, if you want
  it to also show up in mock mode).
